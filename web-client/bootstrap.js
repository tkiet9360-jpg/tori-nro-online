// Client bootstrap payloads verified against Controller.messageNotLogin().
function writeModifiedUtf8(value) {
  const text = String(value);
  const bytes = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0x0001 && code <= 0x007f) {
      bytes.push(code);
    } else if (code <= 0x07ff) {
      bytes.push(0xc0 | ((code >> 6) & 0x1f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xe0 | ((code >> 12) & 0x0f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  if (bytes.length > 0xffff) throw new RangeError("Java modified-UTF value exceeds 65535 bytes");
  return bytes;
}

function appendUtf(output, value) {
  const bytes = writeModifiedUtf8(value);
  output.push((bytes.length >>> 8) & 0xff, bytes.length & 0xff, ...bytes);
}

function appendInt32(output, value) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < -0x80000000 || number > 0x7fffffff) {
    throw new RangeError("Expected a signed 32-bit integer");
  }
  output.push((number >>> 24) & 0xff, (number >>> 16) & 0xff, (number >>> 8) & 0xff, number & 0xff);
}

/**
 * Payload for server command -29, subcommand 2.
 * Keep client type and zoom level explicit: the server accepts zoom levels 1..4.
 */
export function buildClientInfoPayload({
  typeClient,
  zoomLevel,
  isBigEndian = false,
  width,
  height,
  isQwerty = false,
  isTouch = true,
  version
}) {
  for (const [name, value] of [["typeClient", typeClient], ["zoomLevel", zoomLevel]]) {
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new RangeError(`${name} must be an unsigned byte`);
    }
  }
  if (zoomLevel < 1 || zoomLevel > 4) throw new RangeError("zoomLevel must be between 1 and 4");
  const output = [2, typeClient, zoomLevel, isBigEndian ? 1 : 0];
  appendInt32(output, width);
  appendInt32(output, height);
  output.push(isQwerty ? 1 : 0, isTouch ? 1 : 0);
  appendUtf(output, version);
  return Uint8Array.from(output);
}

/**
 * Payload for server command -29, subcommand 0.
 * Call only after the server has accepted client metadata and the account form is secure.
 */
export function buildLoginPayload({ username, password, version, type }) {
  const output = [0];
  appendUtf(output, username);
  appendUtf(output, password);
  appendUtf(output, version);
  if (!Number.isInteger(type) || type < 0 || type > 255) {
    throw new RangeError("type must be an unsigned byte");
  }
  output.push(type);
  return Uint8Array.from(output);
}

export function sendClientInfo(protocol, sendBytes, options) {
  protocol.send(-29, buildClientInfoPayload(options), sendBytes);
}

export function sendLogin(protocol, sendBytes, credentials) {
  protocol.send(-29, buildLoginPayload(credentials), sendBytes);
}

/** Request the server's post-login character-selection or in-game bootstrap. */
export function sendCharacterSelectionRequest(protocol, sendBytes) {
  protocol.send(-28, Uint8Array.of(13), sendBytes);
}


/**
 * Payload for server command -28, subcommand 2 (create character).
 * Controller.messageNotMap() reads UTF name, gender byte, and hair byte.
 */
export function buildCreateCharacterPayload({ name, gender, hair }) {
  const normalizedName = String(name ?? "").trim();
  if (!/^[A-Za-z0-9]{5,10}$/.test(normalizedName)) {
    throw new RangeError("Tên nhân vật phải có 5–10 ký tự chữ hoặc số ASCII");
  }
  if (!Number.isInteger(gender) || ![0, 1, 2].includes(gender)) {
    throw new RangeError("gender phải là 0, 1 hoặc 2");
  }
  if (!Number.isInteger(hair) || hair < 0 || hair > 255) {
    throw new RangeError("hair phải là số byte từ 0 đến 255");
  }
  const output = [2];
  appendUtf(output, normalizedName);
  output.push(gender, hair);
  return Uint8Array.from(output);
}

export function sendCreateCharacter(protocol, sendBytes, character) {
  protocol.send(-28, buildCreateCharacterPayload(character), sendBytes);
}

/**
 * Payload for Controller.messageNotMap() command -7:
 * movement type byte, target X short, target Y short.
 * The original server reads Y optionally, but this client sends both coordinates.
 */
export function buildMovePayload({ type = 0, x, y }) {
  for (const [name, value] of [["type", type], ["x", x], ["y", y]]) {
    if (!Number.isInteger(value)) throw new TypeError(name + " must be an integer");
  }
  if (type < 0 || type > 255) throw new RangeError("type must be an unsigned byte");
  for (const [name, value] of [["x", x], ["y", y]]) {
    if (value < -32768 || value > 32767) throw new RangeError(name + " must fit a signed 16-bit coordinate");
  }
  return Uint8Array.of(type, (x >> 8) & 255, x & 255, (y >> 8) & 255, y & 255);
}

export function sendMove(protocol, sendBytes, position) {
  protocol.send(-7, buildMovePayload(position), sendBytes);
}
