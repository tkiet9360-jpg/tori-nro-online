import test from "node:test";
import { buildMovePayload } from "./bootstrap.js";
import assert from "node:assert/strict";
import { ToriReader, parseMapCatalog, parseMapScene, parseTileSet, parseBgTemplateLayer, parseBgTemplateImage, planBgImagePlacements, parseServerDialog, parseSelfCharacterHeader, parseMapInfo } from "./server-data.js";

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

test("parses the original map scene packet including mobs and NPCs", () => {
  const bytes = [
    1, 1, 9, // 1x1 map and tile
    ...i16(120), ...i16(240),
    1, ...i16(1), ...i16(2), ...i16(30), ...i16(40), 1, 0, ...utf("Cổng"),
    1, // mob count
    0, 0, 0, 0, 0, 2, 1, ...i32(500), 3, ...i32(900), ...i16(300), ...i16(240), 1, 0, 0,
    0, // reserved entity count
    1, 1, ...i16(400), ...i16(240), 2, ...i16(77), // NPC
    0, // items
    0, 0, // background items
    0, 0, // effects
    4, 2, 0 // bg type, teleport type, not double
  ];
  const scene = parseMapScene(Uint8Array.from(bytes));
  assert.equal(scene.width, 1);
  assert.deepEqual(scene.tiles, [9]);
  assert.deepEqual(scene.player, { x: 120, y: 240 });
  assert.equal(scene.waypoints[0].name, "Cổng");
  assert.equal(scene.mobs[0].maxHp, 900);
  assert.equal(scene.npcs[0].templateId, 2);
  assert.equal(scene.backgroundType, 4);
  assert.equal(scene.doubleMap, false);
});

test("parses command -24 map identity, zone and live entities", () => {
  const bytes = [
    12, 1, 3, 4, 2, ...utf("Thung lũng"), 7,
    ...i16(180), ...i16(360),
    1, ...i16(10), ...i16(20), ...i16(300), ...i16(320), 1, 0, ...utf("Lối ra"),
    0, // mobs
    0, // reserved entities
    1, 2, ...i16(420), ...i16(240), 5, ...i16(88), // NPC
    0, // items
    0, 1, ...i16(9), ...i16(48), ...i16(72), // short background-item count and item
    0, 0, // short effect count
    6, 1, 0 // background type, teleport type, not double
  ];
  const map = parseMapInfo(Uint8Array.from(bytes));
  assert.equal(map.mapTemplateId, 12);
  assert.equal(map.mapName, "Thung lũng");
  assert.equal(map.zoneId, 7);
  assert.deepEqual(map.player, { x: 180, y: 360 });
  assert.equal(map.waypoints[0].name, "Lối ra");
  assert.equal(map.npcs[0].templateId, 5);
  assert.deepEqual(map.backgroundItems, [{ id: 9, x: 48, y: 72 }]);
  assert.equal(map.backgroundType, 6);
  assert.throws(() => parseMapInfo(Uint8Array.from([12])), /truncated/i);
});

test("parses tile collision/type lookup tables", () => {
  const bytes = [1, 1, ...i32(4096), 3, 0, 2, 255];
  assert.deepEqual(parseTileSet(Uint8Array.from(bytes)), [[{ type: 4096, indices: [0, 2, 255] }]]);
});

test("rejects truncated map scene and tile-set packets", () => {
  assert.throws(() => parseMapScene(Uint8Array.from([1, 1, 0])), /truncated/i);
  assert.throws(() => parseTileSet(Uint8Array.from([1, 1, 0])), /truncated/i);
});

test("parses original background image layer placements", () => {
  const bytes = [
    0, 1, // one background image placement
    ...i16(23), 2, ...i16(-4), ...i16(12),
    2, 1, 3, 255, 4 // two tile coordinate pairs
  ];
  assert.deepEqual(parseBgTemplateLayer(Uint8Array.from(bytes)), [{
    imageId: 23, layer: 2, dx: -4, dy: 12,
    tiles: [{ x: 1, y: 3 }, { x: -1, y: 4 }]
  }]);
  assert.throws(() => parseBgTemplateLayer(Uint8Array.from([0, 1, 0])), /truncated/i);
});

test("expands original background layer tiles into ordered pixel placements", () => {
  const layers = [
    { imageId: 7, layer: 2, dx: -3, dy: 5, tiles: [{ x: 1, y: 2 }, { x: -1, y: 0 }] },
    { imageId: 4, layer: 0, dx: 0, dy: -2, tiles: [{ x: 0, y: 1 }] }
  ];
  assert.deepEqual(planBgImagePlacements(layers), [
    { imageId: 4, layer: 0, x: 0, y: 22, order: 1 },
    { imageId: 7, layer: 2, x: 21, y: 53, order: 0 },
    { imageId: 7, layer: 2, x: -27, y: 5, order: 0 }
  ]);
  assert.throws(() => planBgImagePlacements([], 0), /tile size/i);
});


test("parses original background image response bytes", () => {
  const pngHeader = [137, 80, 78, 71, 13, 10, 26, 10];
  const payload = [...i16(23), ...i32(pngHeader.length), ...pngHeader];
  const image = parseBgTemplateImage(Uint8Array.from(payload));
  assert.equal(image.imageId, 23);
  assert.deepEqual([...image.bytes], pngHeader);
  assert.throws(() => parseBgTemplateImage(Uint8Array.from([...i16(23), ...i32(9), 1])), /truncated/i);
  assert.throws(() => parseBgTemplateImage(Uint8Array.from([...i16(23), ...i32(-1)])), /byte length/i);
});

test("decodes server OK-dialog strings using Java modified UTF", () => {
  assert.equal(parseServerDialog(Uint8Array.from(utf("Sai tài khoản hoặc mật khẩu"))), "Sai tài khoản hoặc mật khẩu");
  assert.throws(() => parseServerDialog(Uint8Array.from([0, 4, 65])), /truncated/i);
});

test("builds the original -7 movement payload with signed short coordinates", () => {
  assert.deepEqual([...buildMovePayload({ type: 0, x: 180, y: 384 })], [0, 0, 180, 1, 128]);
  assert.deepEqual([...buildMovePayload({ type: 1, x: -1, y: -32768 })], [1, 255, 255, 128, 0]);
  assert.throws(() => buildMovePayload({ type: 0, x: 32768, y: 0 }), /signed 16-bit/);
});


test("parses the stable leading fields of the authenticated character packet", () => {
  const utfBytes = utf("Kiet123");
  const bytes = [
    0, // Service.meLoadAll subcommand
    ...i32(12345), 2, 1, ...i16(77), ...utfBytes,
    0, 0, // pk and pk type
    0, 0, 0, 0, 0, 0, 4, 176, // power = 1200L
    ...i16(5), ...i16(6), 1, // buffs and class
    2, ...i16(10), ...i16(11), // skills
    99 // remaining bootstrap bytes are intentionally not decoded here
  ];
  assert.deepEqual(parseSelfCharacterHeader(Uint8Array.from(bytes)), {
    subcommand: 0, charId: 12345, taskId: 2, gender: 1, head: 77,
    name: "Kiet123", pk: 0, pkType: 0, power: 1200n,
    hpBuff: 5, mpBuff: 6, classId: 1, skillIds: [10, 11]
  });
  assert.throws(() => parseSelfCharacterHeader(Uint8Array.from([1])), /subcommand 0/);
});


test("parses command -24 mob, owned item radius and effect metadata", () => {
  const bytes = [
    3, 1, 2, 4, 5, ...utf("Rừng đá"), 9,
    ...i16(210), ...i16(390),
    0, // waypoints
    1, // mob
    1, 0, 1, 0, 1, // disabled, dontMove, fire, ice, wind
    7, 2, ...i32(1500), 8, ...i32(3000),
    ...i16(480), ...i16(264), 3, 4, 1,
    0, // reserved entities (confirmed as literal zero by Service.loadInfoMap)
    0, // NPCs
    1, // item maps
    ...i16(21), ...i16(32), ...i16(120), ...i16(144),
    ...i32(-2), ...i16(96), // owner -2 carries an extra radius
    0, 0, // background items
    0, 1, ...utf("spark"), ...utf("blue"), // one effect pair
    6, 2, 1 // background type, teleport type, double map
  ];
  const map = parseMapInfo(Uint8Array.from(bytes));
  assert.deepEqual(map.mobs, [{
    disabled: true, dontMove: false, fire: true, ice: false, wind: true,
    templateId: 7, system: 2, hp: 1500, level: 8, maxHp: 3000,
    x: 480, y: 264, status: 3, bossLevel: 4, boss: true
  }]);
  assert.deepEqual(map.items, [{
    id: 21, templateId: 32, x: 120, y: 144, ownerId: -2, radius: 96
  }]);
  assert.deepEqual(map.effects, [{ first: "spark", second: "blue" }]);
  assert.equal(map.doubleMap, true);
});
