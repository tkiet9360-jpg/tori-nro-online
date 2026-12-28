import test from "node:test";
import assert from "node:assert/strict";
import { ToriProtocol } from "./protocol.js";

const KEY = new TextEncoder().encode("rose");

function xorFrame(command, payload, { special = false, cursor = 0 } = {}) {
  const bytes = [];
  let at = cursor;
  const encode = (value) => {
    const result = KEY[at] ^ (value & 255);
    at = (at + 1) % KEY.length;
    return result;
  };
  bytes.push(encode(command));
  if (special) {
    const size = payload.length;
    for (const value of [size & 255, (size >>> 8) & 255, (size >>> 16) & 255]) {
      bytes.push((encode(value) - 128) & 255);
    }
  } else {
    bytes.push(encode((payload.length >>> 8) & 255));
    bytes.push(encode(payload.length & 255));
  }
  for (const value of payload) bytes.push(encode(value));
  return { bytes: new Uint8Array(bytes), next: at };
}

function handshakeFrame() {
  const key = [...KEY];
  const delta = key.map((value, i) => i === 0 ? value : value ^ key[i - 1]);
  const username = new TextEncoder().encode("username");
  const payload = new Uint8Array(1 + key.length + 2 + username.length + 4 + 1);
  let offset = 0;
  payload[offset++] = key.length;
  payload.set(delta, offset);
  offset += delta.length;
  payload[offset++] = 0;
  payload[offset++] = username.length;
  payload.set(username, offset);
  offset += username.length;
  new DataView(payload.buffer).setInt32(offset, 14445, false);
  offset += 4;
  payload[offset] = 0;
  return new Uint8Array([0xe5, payload.length >>> 8, payload.length & 255, ...payload]);
}

test("requests the original server key using command -27", () => {
  const protocol = new ToriProtocol();
  let sent;
  protocol.requestKey((bytes) => { sent = bytes; });
  assert.deepEqual([...sent], [0xe5, 0, 0]);
});

test("decodes the key handshake even when fragmented", () => {
  let keyReady = false;
  let serverInfo = null;
  const protocol = new ToriProtocol({ onKey: (ready, key, info) => { keyReady = ready; serverInfo = info; } });
  const frame = handshakeFrame();
  protocol.feed(frame.slice(0, 1));
  protocol.feed(frame.slice(1, 3));
  assert.equal(keyReady, false);
  protocol.feed(frame.slice(3));
  assert.equal(keyReady, true);
  assert.deepEqual([...protocol.key], [...KEY]);
  assert.deepEqual(serverInfo, { username: "username", port: 14445, isConnect: false });
});

test("decodes multiple ordinary packets with a continuous read cursor", () => {
  const packets = [];
  const protocol = new ToriProtocol({ onPacket: (packet) => packets.push(packet) });
  protocol.feed(handshakeFrame());
  const first = xorFrame(1, new Uint8Array([10, 20, 30]));
  const second = xorFrame(2, new Uint8Array([40, 50]), { cursor: first.next });
  const combined = new Uint8Array(first.bytes.length + second.bytes.length);
  combined.set(first.bytes);
  combined.set(second.bytes, first.bytes.length);
  protocol.feed(combined);
  assert.deepEqual(packets.map((p) => p.command), [-27, 1, 2]);
  assert.deepEqual([...packets[1].payload], [10, 20, 30]);
  assert.deepEqual([...packets[2].payload], [40, 50]);
});

test("decodes legacy three-byte server packet lengths", () => {
  const packets = [];
  const errors = [];
  const protocol = new ToriProtocol({
    onPacket: (packet) => packets.push(packet),
    onError: (error) => errors.push(error.message)
  });
  protocol.feed(handshakeFrame());
  const payload = Uint8Array.from({ length: 260 }, (_, i) => i & 255);
  const frame = xorFrame(-32, payload, { special: true });
  protocol.feed(frame.bytes);
  assert.deepEqual(errors, []);
  assert.equal(packets.length, 2, `Expected handshake and special packet; errors: ${errors.join(", ")}; remaining=${protocol.buffer.length}; readIndex=${protocol.readIndex}; frameBytes=${frame.bytes.length}; head=${[...frame.bytes.slice(0, 4)]}`);
  assert.equal(packets[1].command, -32);
  assert.deepEqual(packets[1].payload, payload);
});

test("encodes client packets using a separate write cursor", () => {
  const protocol = new ToriProtocol();
  protocol.feed(handshakeFrame());
  let sent;
  protocol.send(7, new Uint8Array([1, 2, 3]), (bytes) => { sent = bytes; });
  const expected = xorFrame(7, new Uint8Array([1, 2, 3]));
  assert.deepEqual(sent, expected.bytes);
});


test("encodes background image requests with the server's special 24-bit header", () => {
  const protocol = new ToriProtocol();
  protocol.feed(handshakeFrame());
  let sent;
  const request = new Uint8Array([0x01, 0x2c]);
  protocol.send(-32, request, (bytes) => { sent = bytes; });
  const expected = xorFrame(-32, request, { special: true });
  assert.deepEqual(sent, expected.bytes);
  assert.equal(sent.length, 6);
});

test("encodes special-length client payloads larger than 65535 bytes", () => {
  const protocol = new ToriProtocol();
  protocol.feed(handshakeFrame());
  let sent;
  const payload = new Uint8Array(70000).fill(0x5a);
  protocol.send(-74, payload, (bytes) => { sent = bytes; });
  const expected = xorFrame(-74, payload, { special: true });
  assert.deepEqual(sent, expected.bytes);
});
