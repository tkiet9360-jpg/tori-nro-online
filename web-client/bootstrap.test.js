import test from "node:test";
import assert from "node:assert/strict";
import { buildClientInfoPayload, buildLoginPayload, buildCreateCharacterPayload, sendCharacterSelectionRequest } from "./bootstrap.js";

function readUtf(bytes, offset) {
  const length = (bytes[offset] << 8) | bytes[offset + 1];
  return { length, bytes: bytes.slice(offset + 2, offset + 2 + length), next: offset + 2 + length };
}

test("builds client metadata in the exact server field order", () => {
  const payload = buildClientInfoPayload({
    typeClient: 4, zoomLevel: 2, width: 390, height: 844,
    isQwerty: false, isTouch: true, version: "2.3.7"
  });
  assert.equal(payload[0], 2);
  assert.equal(payload[1], 4);
  assert.equal(payload[2], 2);
  assert.equal(payload[3], 0);
  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  assert.equal(view.getInt32(4, false), 390);
  assert.equal(view.getInt32(8, false), 844);
  assert.equal(payload[12], 0);
  assert.equal(payload[13], 1);
  const version = readUtf(payload, 14);
  assert.equal(new TextDecoder().decode(version.bytes), "2.3.7");
  assert.equal(version.next, payload.length);
});

test("builds login payload with Java modified UTF and subcommand zero", () => {
  const payload = buildLoginPayload({ username: "player1", password: "p@ss", version: "2.3.7", type: 1 });
  assert.equal(payload[0], 0);
  let field = readUtf(payload, 1);
  assert.equal(new TextDecoder().decode(field.bytes), "player1");
  field = readUtf(payload, field.next);
  assert.equal(new TextDecoder().decode(field.bytes), "p@ss");
  field = readUtf(payload, field.next);
  assert.equal(new TextDecoder().decode(field.bytes), "2.3.7");
  assert.equal(payload[field.next], 1);
  assert.equal(field.next + 1, payload.length);
});

test("encodes NUL using Java modified UTF-8", () => {
  const payload = buildLoginPayload({ username: "a\u0000b", password: "x", version: "v", type: 0 });
  const field = readUtf(payload, 1);
  assert.deepEqual([...field.bytes], [0x61, 0xc0, 0x80, 0x62]);
});

test("rejects unsupported zoom levels and oversized dimensions", () => {
  assert.throws(() => buildClientInfoPayload({
    typeClient: 1, zoomLevel: 0, width: 100, height: 100, version: "v"
  }), /zoomLevel/);
  assert.throws(() => buildClientInfoPayload({
    typeClient: 1, zoomLevel: 1, width: 0x80000000, height: 100, version: "v"
  }), /32-bit/);
});


test("builds create-character payload in the server's exact field order", () => {
  const payload = buildCreateCharacterPayload({ name: "Tori123", gender: 1, hair: 12 });
  assert.equal(payload[0], 2);
  const field = readUtf(payload, 1);
  assert.equal(new TextDecoder().decode(field.bytes), "Tori123");
  assert.deepEqual([...payload.slice(field.next)], [1, 12]);
  assert.equal(field.next + 2, payload.length);
});

test("rejects invalid character names and character options", () => {
  assert.throws(() => buildCreateCharacterPayload({ name: "abc", gender: 1, hair: 0 }), /5–10/);
  assert.throws(() => buildCreateCharacterPayload({ name: "bad name", gender: 1, hair: 0 }), /5–10/);
  assert.throws(() => buildCreateCharacterPayload({ name: "Tori123", gender: 3, hair: 0 }), /gender/);
  assert.throws(() => buildCreateCharacterPayload({ name: "Tori123", gender: 1, hair: 256 }), /hair/);
});

test("requests character selection with command -28 subcommand 13", () => {
  const calls = [];
  const protocol = { send: (...args) => calls.push(args) };
  const sendBytes = () => {};
  sendCharacterSelectionRequest(protocol, sendBytes);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], -28);
  assert.deepEqual([...calls[0][1]], [13]);
  assert.equal(calls[0][2], sendBytes);
});
