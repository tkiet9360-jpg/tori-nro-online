import test from "node:test";
import assert from "node:assert/strict";
import {
  parseUpdateData,
  parseImageSourcePacket,
  buildImageSourceCountRequest,
  buildImageSourceDownloadRequest
} from "./resources.js";

function i16(value) { return [(value >> 8) & 255, value & 255]; }
function i32(value) { return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255]; }
function utf(value) {
  const bytes = [];
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c >= 1 && c <= 0x7f) bytes.push(c);
    else if (c <= 0x7ff) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return [bytes.length >> 8, bytes.length & 255, ...bytes];
}
function section(bytes) { return [...i32(bytes.length), ...bytes]; }

test("parses updateData small-image and character-part metadata", () => {
  const smallImages = [0, 1, 0, ...i16(10), ...i16(20), ...i16(30), ...i16(40)];
  const parts = [0, 1, 0, ...i16(7), 1, 2, ...i16(8), 3, 4, ...i16(9), 5, 6];
  const payload = [
    27,
    ...section([]), ...section([]), ...section([]),
    ...section(smallImages), ...section(parts), ...section([])
  ];
  const result = parseUpdateData(Uint8Array.from(payload));
  assert.equal(result.version, 27);
  assert.deepEqual(result.smallImages, [{
    index: 0, sourceIndex: 1, x: 10, y: 20, width: 30, height: 40
  }]);
  assert.deepEqual(result.parts, [{
    index: 0, type: 0, images: [
      { imageId: 7, dx: 1, dy: 2 },
      { imageId: 8, dx: 3, dy: 4 },
      { imageId: 9, dx: 5, dy: 6 }
    ]
  }]);
  assert.deepEqual(result.sectionBytes, { dart: 0, arrow: 0, effect: 0, skill: 0 });
});

test("rejects malformed updateData sections and unsupported part types", () => {
  assert.throws(() => parseUpdateData(Uint8Array.from([27, 0, 0, 0])), /truncated/i);
  const parts = [0, 1, 9];
  const payload = [27, ...section([]), ...section([]), ...section([]),
    ...section([0, 0]), ...section(parts), ...section([])];
  assert.throws(() => parseUpdateData(Uint8Array.from(payload)), /unsupported character-part type/i);
});

test("parses image-source version, count and file responses", () => {
  assert.deepEqual(parseImageSourcePacket(Uint8Array.from([0, ...i32(1234)])), { action: 0, version: 1234 });
  assert.deepEqual(parseImageSourcePacket(Uint8Array.from([1, ...i16(12)])), { action: 1, count: 12 });
  const bytes = [137, 80, 78, 71];
  assert.deepEqual(parseImageSourcePacket(Uint8Array.from([
    2, ...utf("sprites ; player.png"), ...i32(bytes.length), ...bytes
  ])), { action: 2, original: "sprites ; player.png", bytes: Uint8Array.from(bytes) });
  assert.deepEqual(parseImageSourcePacket(Uint8Array.from([3, ...i32(5678)])), { action: 3, version: 5678 });
});

test("builds verified image-source negotiation requests", () => {
  assert.deepEqual([...buildImageSourceCountRequest()], [1]);
  assert.deepEqual([...buildImageSourceDownloadRequest()], [2, 0, 0]);
});
