const SPECIAL_LENGTH_COMMANDS = new Set([-32, -66, 11, -67, -74, -87, 66]);

function signedByte(value) {
  return value > 127 ? value - 256 : value;
}

export class ToriProtocol {
  constructor({ onPacket = () => {}, onKey = () => {}, onError = () => {} } = {}) {
    this.onPacket = onPacket;
    this.onKey = onKey;
    this.onError = onError;
    this.buffer = new Uint8Array(0);
    this.key = null;
    this.readIndex = 0;
    this.writeIndex = 0;
  }

  reset() {
    this.buffer = new Uint8Array(0);
    this.key = null;
    this.readIndex = 0;
    this.writeIndex = 0;
    this.onKey(false, null);
  }

  requestKey(sendBytes) {
    // The original Java server expects command -27 with an empty payload.
    sendBytes(new Uint8Array([0xe5, 0x00, 0x00]));
  }

  feed(input) {
    const chunk = input instanceof Uint8Array ? input : new Uint8Array(input);
    const merged = new Uint8Array(this.buffer.length + chunk.length);
    merged.set(this.buffer, 0);
    merged.set(chunk, this.buffer.length);
    this.buffer = merged;

    while (this.#readOne()) {
      // Keep parsing: one TCP chunk may contain several complete packets.
    }
  }

  #readOne() {
    if (this.buffer.length < 3) return false;

    let cursor = this.readIndex;
    let command;
    let headerLength;
    let payloadLength;

    if (!this.key) {
      command = signedByte(this.buffer[0]);
      headerLength = 3;
      payloadLength = (this.buffer[1] << 8) | this.buffer[2];
    } else {
      const decodedCommand = this.#decodeByte(this.buffer[0], cursor);
      cursor = decodedCommand.next;
      command = signedByte(decodedCommand.value);

      if (SPECIAL_LENGTH_COMMANDS.has(command)) {
        headerLength = 4;
        if (this.buffer.length < headerLength) return false;
        const low = this.#decodeByte((this.buffer[1] + 128) & 255, cursor);
        const mid = this.#decodeByte((this.buffer[2] + 128) & 255, low.next);
        const high = this.#decodeByte((this.buffer[3] + 128) & 255, mid.next);
        cursor = high.next;
        payloadLength = low.value | (mid.value << 8) | (high.value << 16);
      } else {
        headerLength = 3;
        const high = this.#decodeByte(this.buffer[1], cursor);
        const low = this.#decodeByte(this.buffer[2], high.next);
        cursor = low.next;
        payloadLength = (high.value << 8) | low.value;
      }
    }

    if (!Number.isSafeInteger(payloadLength) || payloadLength < 0 || payloadLength > 1024 * 1024) {
      this.onError(new Error(`Invalid TORI packet length: ${payloadLength}`));
      this.reset();
      return false;
    }

    const totalLength = headerLength + payloadLength;
    if (this.buffer.length < totalLength) return false;

    let payload = this.buffer.slice(headerLength, totalLength);
    if (this.key) {
      const decoded = new Uint8Array(payload.length);
      for (let i = 0; i < payload.length; i++) {
        const item = this.#decodeByte(payload[i], cursor);
        decoded[i] = item.value;
        cursor = item.next;
      }
      payload = decoded;
      this.readIndex = cursor;
    }

    this.buffer = this.buffer.slice(totalLength);
    const packet = { command, payload };
    if (command === -27 && !this.key) this.#acceptKey(payload);
    this.onPacket(packet);
    return true;
  }

  #decodeByte(value, index) {
    const decoded = (this.key[index % this.key.length] ^ value) & 255;
    return { value: decoded, next: (index + 1) % this.key.length };
  }

  #acceptKey(payload) {
    if (payload.length < 1) {
      this.onError(new Error("Empty TORI key handshake"));
      return;
    }
    const length = payload[0];
    if (length < 1 || payload.length < 1 + length) {
      this.onError(new Error("Invalid TORI key handshake"));
      return;
    }
    const key = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      const delta = payload[i + 1];
      key[i] = i === 0 ? delta : (delta ^ key[i - 1]);
    }
    const metadataOffset = 1 + length;
    let serverInfo = null;
    if (payload.length >= metadataOffset + 2) {
      const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
      const usernameLength = view.getUint16(metadataOffset, false);
      const usernameStart = metadataOffset + 2;
      const usernameEnd = usernameStart + usernameLength;
      if (usernameEnd + 5 <= payload.length) {
        const usernameBytes = payload.slice(usernameStart, usernameEnd);
        const username = new TextDecoder().decode(usernameBytes);
        const port = view.getInt32(usernameEnd, false);
        const isConnect = payload[usernameEnd + 4] !== 0;
        serverInfo = { username, port, isConnect };
      }
    }
    this.key = key;
    this.serverInfo = serverInfo;
    this.readIndex = 0;
    this.writeIndex = 0;
    this.onKey(true, key, serverInfo);
  }

  send(command, payload, sendBytes) {
    if (!this.key) throw new Error("TORI key handshake is not complete");
    const data = payload instanceof Uint8Array ? payload : new Uint8Array(payload || 0);
    const specialLength = SPECIAL_LENGTH_COMMANDS.has(command);
    const maxLength = specialLength ? 0xffffff : 65535;
    if (data.length > maxLength) throw new Error(`Client packet exceeds ${maxLength} bytes`);

    // Session_ME.doSendMessage() uses a 24-bit little-endian length for
    // these commands, XOR-encoded and then offset by -128 on the wire.
    const headerLength = specialLength ? 4 : 3;
    const frame = new Uint8Array(headerLength + data.length);
    let cursor = this.writeIndex;
    const encode = (value) => {
      const result = (this.key[cursor] ^ (value & 255)) & 255;
      cursor = (cursor + 1) % this.key.length;
      return result;
    };

    frame[0] = encode(command);
    if (specialLength) {
      frame[1] = (encode(data.length & 255) - 128) & 255;
      frame[2] = (encode((data.length >>> 8) & 255) - 128) & 255;
      frame[3] = (encode((data.length >>> 16) & 255) - 128) & 255;
    } else {
      frame[1] = encode((data.length >>> 8) & 255);
      frame[2] = encode(data.length & 255);
    }
    for (let i = 0; i < data.length; i++) frame[i + headerLength] = encode(data[i]);
    this.writeIndex = cursor;
    sendBytes(frame);
  }
}
