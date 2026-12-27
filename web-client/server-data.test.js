import test from "node:test";
import assert from "node:assert/strict";
import { ToriReader, parseMapCatalog } from "./server-data.js";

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
function i16(n) { return [(n >> 8) & 255, n & 255]; }
function i32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }

test("reads Java modified UTF including NUL and supplementary characters", () => {
  const value = "Tori\u0000😀";
  const encoded = utf(value);
  const reader = new ToriReader(Uint8Array.from(encoded));
  assert.equal(reader.readModifiedUtf(), value);
  reader.assertDone();
});

test("parses the exact updateMap payload layout", () => {
  const bytes = [
    6, // command -28 subcommand
    7, // map version
    2, ...utf("Địa Cầu"), ...utf("Namek"),
    1, // NPC templates
    ...utf("Ông Gohan"), ...i16(101), ...i16(202), ...i16(303),
    1, // menus
    2, ...utf("Nói chuyện"), ...utf("Cửa hàng"),
    1, // mob templates
    3, ...utf("Sói xám"), ...i32(12500), 4, 6, 2
  ];
  assert.deepEqual(parseMapCatalog(Uint8Array.from(bytes)), {
    version: 7,
    mapNames: ["Địa Cầu", "Namek"],
    npcs: [{
      name: "Ông Gohan", headId: 101, bodyId: 202, legId: 303,
      menus: [["Nói chuyện", "Cửa hàng"]]
    }],
    mobs: [{ type: 3, name: "Sói xám", hp: 12500, rangeMove: 4, speed: 6, dartType: 2 }]
  });
});

test("rejects truncated and trailing map catalog bytes", () => {
  assert.throws(() => parseMapCatalog(Uint8Array.from([6, 1, 1, 0])), /truncated/i);
  assert.throws(() => parseMapCatalog(Uint8Array.from([6, 1, 0, 0, 0, 99])), /trailing/i);
});

test("rejects an unexpected map-catalog subcommand", () => {
  assert.throws(() => parseMapCatalog(Uint8Array.from([5, 1, 0, 0])), /subcommand 6/);
});

test("rejects malformed modified UTF", () => {
  const reader = new ToriReader(Uint8Array.from([0, 1, 0]));
  assert.throws(() => reader.readModifiedUtf(), /NUL byte/);
});
