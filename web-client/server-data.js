/**
 * Bounded reader for the Java DataInputStream wire format used by TORI.
 * Java writeUTF uses modified UTF-8 (not standard UTF-8).
 */
export class ToriReader {
  constructor(input) {
    this.bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    this.offset = 0;
  }

  get remaining() { return this.bytes.length - this.offset; }

  require(length) {
    if (!Number.isInteger(length) || length < 0 || length > this.remaining) {
      throw new RangeError(`TORI packet truncated at byte ${this.offset}; need ${length}, have ${this.remaining}`);
    }
  }

  readU8() { this.require(1); return this.bytes[this.offset++]; }
  readI8() { const value = this.readU8(); return value > 127 ? value - 256 : value; }
  readBool() { return this.readU8() !== 0; }

  readU16() {
    this.require(2);
    const value = (this.bytes[this.offset] << 8) | this.bytes[this.offset + 1];
    this.offset += 2;
    return value;
  }

  readI16() {
    const value = this.readU16();
    return value > 0x7fff ? value - 0x10000 : value;
  }

  readI32() {
    this.require(4);
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset + this.offset, 4);
    const value = view.getInt32(0, false);
    this.offset += 4;
    return value;
  }

  readI64() {
    this.require(8);
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset + this.offset, 8);
    const value = view.getBigInt64(0, false);
    this.offset += 8;
    return value;
  }

  readModifiedUtf() {
    const length = this.readU16();
    this.require(length);
    const end = this.offset + length;
    const units = [];
    while (this.offset < end) {
      const a = this.bytes[this.offset++];
      if ((a & 0x80) === 0) {
        if (a === 0) throw new Error("Invalid NUL byte in Java modified UTF-8");
        units.push(a);
      } else if ((a & 0xe0) === 0xc0) {
        if (this.offset >= end) throw new Error("Truncated two-byte modified UTF-8 sequence");
        const b = this.bytes[this.offset++];
        if ((b & 0xc0) !== 0x80) throw new Error("Invalid modified UTF-8 continuation byte");
        const value = ((a & 0x1f) << 6) | (b & 0x3f);
        if (value !== 0 && value < 0x80) throw new Error("Overlong modified UTF-8 sequence");
        units.push(value);
      } else if ((a & 0xf0) === 0xe0) {
        if (this.offset + 1 >= end) throw new Error("Truncated three-byte modified UTF-8 sequence");
        const b = this.bytes[this.offset++];
        const c = this.bytes[this.offset++];
        if ((b & 0xc0) !== 0x80 || (c & 0xc0) !== 0x80) {
          throw new Error("Invalid modified UTF-8 continuation byte");
        }
        const value = ((a & 0x0f) << 12) | ((b & 0x3f) << 6) | (c & 0x3f);
        if (value < 0x800) throw new Error("Overlong modified UTF-8 sequence");
        units.push(value);
      } else {
        throw new Error("Invalid leading byte in Java modified UTF-8");
      }
    }
    let result = "";
    for (let i = 0; i < units.length; i += 0x4000) {
      result += String.fromCharCode(...units.slice(i, i + 0x4000));
    }
    return result;
  }

  assertDone() {
    if (this.remaining !== 0) {
      throw new Error(`Unexpected ${this.remaining} trailing byte(s) in TORI packet`);
    }
  }
}

/** Decode Service.startOKDlg(): a single Java writeUTF string. */
export function parseServerDialog(payload) {
  const reader = new ToriReader(payload);
  const message = reader.readModifiedUtf();
  reader.assertDone();
  return message;
}

function readCount(reader, label) {
  const count = reader.readU8();
  if (count > 250) throw new RangeError(`Unreasonable ${label} count: ${count}`);
  return count;
}

/**
 * Parses the full payload of Service.updateMap(): command -28,
 * subcommand 6 followed by the map version and catalog fields.
 */
export function parseMapCatalog(payload) {
  const reader = new ToriReader(payload);
  const subcommand = reader.readU8();
  if (subcommand !== 6) throw new Error(`Expected TORI map-catalog subcommand 6, got ${subcommand}`);
  const version = reader.readU8();

  const mapCount = readCount(reader, "map");
  const mapNames = Array.from({ length: mapCount }, () => reader.readModifiedUtf());

  const npcCount = readCount(reader, "NPC template");
  const npcs = Array.from({ length: npcCount }, () => {
    const name = reader.readModifiedUtf();
    const headId = reader.readI16();
    const bodyId = reader.readI16();
    const legId = reader.readI16();
    const menuCount = readCount(reader, "NPC menu");
    const menus = Array.from({ length: menuCount }, () => {
      const optionCount = readCount(reader, "NPC menu option");
      return Array.from({ length: optionCount }, () => reader.readModifiedUtf());
    });
    return { name, headId, bodyId, legId, menus };
  });

  const mobCount = readCount(reader, "mob template");
  const mobs = Array.from({ length: mobCount }, () => ({
    type: reader.readI8(),
    name: reader.readModifiedUtf(),
    hp: reader.readI32(),
    rangeMove: reader.readI8(),
    speed: reader.readI8(),
    dartType: reader.readI8()
  }));

  reader.assertDone();
  return { version, mapNames, npcs, mobs };
}


function readShortCount(reader, label) {
  const count = reader.readU16();
  if (count > 10000) throw new RangeError(`Unreasonable ${label} count: ${count}`);
  return count;
}

/**
 * Parses Service.mapTemplate(): command 10. The returned map uses 24px
 * server tiles; entity coordinates are world pixels.
 */
export function parseMapScene(payload) {
  const reader = new ToriReader(payload);
  const width = reader.readU8();
  const height = reader.readU8();
  const tileCount = width * height;
  if (!width || !height || tileCount > 100000) throw new RangeError("Invalid TORI map dimensions");
  const tiles = Array.from({ length: tileCount }, () => reader.readU8());
  const player = { x: reader.readI16(), y: reader.readI16() };

  const waypointCount = readCount(reader, "waypoint");
  const waypoints = Array.from({ length: waypointCount }, () => ({
    minX: reader.readI16(), minY: reader.readI16(),
    maxX: reader.readI16(), maxY: reader.readI16(),
    isEnter: reader.readBool(), isOffline: reader.readBool(),
    name: reader.readModifiedUtf()
  }));

  const mobCount = readCount(reader, "map mob");
  const mobs = Array.from({ length: mobCount }, () => ({
    disabled: reader.readBool(), dontMove: reader.readBool(),
    fire: reader.readBool(), ice: reader.readBool(), wind: reader.readBool(),
    templateId: reader.readU8(), system: reader.readU8(),
    hp: reader.readI32(), level: reader.readU8(), maxHp: reader.readI32(),
    x: reader.readI16(), y: reader.readI16(),
    status: reader.readU8(), bossLevel: reader.readU8(), boss: reader.readBool()
  }));

  const unknownCount = readCount(reader, "reserved map entity");
  for (let i = 0; i < unknownCount; i++) throw new Error("Unsupported reserved map entity entry");

  const npcCount = readCount(reader, "map NPC");
  const npcs = Array.from({ length: npcCount }, () => ({
    status: reader.readU8(), x: reader.readI16(), y: reader.readI16(),
    templateId: reader.readU8(), avatar: reader.readI16()
  }));

  const itemCount = readCount(reader, "map item");
  const items = Array.from({ length: itemCount }, () => {
    const item = {
      id: reader.readI16(), templateId: reader.readI16(),
      x: reader.readI16(), y: reader.readI16(), ownerId: reader.readI32()
    };
    if (item.ownerId === -2) item.radius = reader.readI16();
    return item;
  });

  const bgCount = readShortCount(reader, "background item");
  const backgroundItems = Array.from({ length: bgCount }, () => ({
    id: reader.readI16(), x: reader.readI16(), y: reader.readI16()
  }));
  const effectCount = readShortCount(reader, "map effect");
  const effects = Array.from({ length: effectCount }, () => ({
    first: reader.readModifiedUtf(), second: reader.readModifiedUtf()
  }));
  const backgroundType = reader.readU8();
  const teleportType = reader.readU8();
  const doubleMap = reader.readBool();
  reader.assertDone();
  return { width, height, tileSize: 24, tiles, player, waypoints, mobs, npcs, items, backgroundItems, effects, backgroundType, teleportType, doubleMap };
}

/**
 * Parses Service.mapInfo(): command -24. Unlike command 10 this update
 * carries map identity and zone metadata but no tile grid.
 */
export function parseMapInfo(payload) {
  const reader = new ToriReader(payload);
  const map = {
    mapTemplateId: reader.readU8(),
    planetId: reader.readU8(),
    tileId: reader.readU8(),
    backgroundId: reader.readU8(),
    mapType: reader.readU8(),
    mapName: reader.readModifiedUtf(),
    zoneId: reader.readU8(),
    player: { x: reader.readI16(), y: reader.readI16() }
  };

  const waypointCount = readCount(reader, "waypoint");
  map.waypoints = Array.from({ length: waypointCount }, () => ({
    minX: reader.readI16(), minY: reader.readI16(),
    maxX: reader.readI16(), maxY: reader.readI16(),
    isEnter: reader.readBool(), isOffline: reader.readBool(),
    name: reader.readModifiedUtf()
  }));

  const mobCount = readCount(reader, "map mob");
  map.mobs = Array.from({ length: mobCount }, () => ({
    disabled: reader.readBool(), dontMove: reader.readBool(),
    fire: reader.readBool(), ice: reader.readBool(), wind: reader.readBool(),
    templateId: reader.readU8(), system: reader.readU8(),
    hp: reader.readI32(), level: reader.readU8(), maxHp: reader.readI32(),
    x: reader.readI16(), y: reader.readI16(),
    status: reader.readU8(), bossLevel: reader.readU8(), boss: reader.readBool()
  }));

  const reservedCount = readCount(reader, "reserved map entity");
  if (reservedCount !== 0) throw new Error("Unsupported reserved map entity entries");

  const npcCount = readCount(reader, "map NPC");
  map.npcs = Array.from({ length: npcCount }, () => ({
    status: reader.readU8(), x: reader.readI16(), y: reader.readI16(),
    templateId: reader.readU8(), avatar: reader.readI16()
  }));

  const itemCount = readCount(reader, "map item");
  map.items = Array.from({ length: itemCount }, () => {
    const item = {
      id: reader.readI16(), templateId: reader.readI16(),
      x: reader.readI16(), y: reader.readI16(), ownerId: reader.readI32()
    };
    if (item.ownerId === -2) item.radius = reader.readI16();
    return item;
  });

  const bgCount = readShortCount(reader, "background item");
  map.backgroundItems = Array.from({ length: bgCount }, () => ({
    id: reader.readI16(), x: reader.readI16(), y: reader.readI16()
  }));
  const effectCount = readShortCount(reader, "map effect");
  map.effects = Array.from({ length: effectCount }, () => ({
    first: reader.readModifiedUtf(), second: reader.readModifiedUtf()
  }));
  map.backgroundType = reader.readU8();
  map.teleportType = reader.readU8();
  map.doubleMap = reader.readBool();
  reader.assertDone();
  return map;
}

/** Parses Service.tileSet(): command -82 tile collision/type lookup tables. */
export function parseTileSet(payload) {
  const reader = new ToriReader(payload);
  const groupCount = readCount(reader, "tile group");
  const groups = Array.from({ length: groupCount }, () => {
    const typeCount = readCount(reader, "tile type");
    return Array.from({ length: typeCount }, () => {
      const type = reader.readI32();
      const indexCount = readCount(reader, "tile index");
      const indices = Array.from({ length: indexCount }, () => reader.readU8());
      return { type, indices };
    });
  });
  reader.assertDone();
  return groups;
}

/** Parses Service.getBgTemplateLayer(): command -31 original background image placements. */
export function parseBgTemplateLayer(payload) {
  const reader = new ToriReader(payload);
  const count = readShortCount(reader, "background template layer");
  const layers = Array.from({ length: count }, () => {
    const imageId = reader.readI16();
    const layer = reader.readI8();
    const dx = reader.readI16();
    const dy = reader.readI16();
    const tileCount = reader.readU8();
    const tiles = Array.from({ length: tileCount }, () => ({
      x: reader.readI8(),
      y: reader.readI8()
    }));
    return { imageId, layer, dx, dy, tiles };
  });
  reader.assertDone();
  return layers;
}


/** Expands global -31 background metadata into world-pixel image placements. */
export function planBgImagePlacements(layers, tileSize = 24) {
  if (!Number.isInteger(tileSize) || tileSize <= 0) throw new RangeError("Invalid background tile size");
  return layers.flatMap((entry, order) => entry.tiles.map((tile) => ({
    imageId: entry.imageId,
    layer: entry.layer,
    x: tile.x * tileSize + entry.dx,
    y: tile.y * tileSize + entry.dy,
    order
  }))).sort((a, b) => a.layer - b.layer || a.order - b.order);
}


/** Parses Service.getBgTemplate(): command -32 image bytes. */
export function parseBgTemplateImage(payload) {
  const reader = new ToriReader(payload);
  const imageId = reader.readI16();
  const byteLength = reader.readI32();
  if (byteLength < 0 || byteLength > 16 * 1024 * 1024) {
    throw new RangeError(`Invalid background image byte length: ${byteLength}`);
  }
  reader.require(byteLength);
  const bytes = reader.bytes.slice(reader.offset, reader.offset + byteLength);
  reader.offset += byteLength;
  reader.assertDone();
  return { imageId, bytes };
}


/**
 * Reads the stable leading fields of Service.meLoadAll(): command -30,
 * subcommand 0. This identifies the authenticated player's own character
 * without pretending to decode the rest of the large in-game bootstrap.
 */
export function parseSelfCharacterHeader(payload) {
  const reader = new ToriReader(payload);
  const subcommand = reader.readU8();
  if (subcommand !== 0) throw new Error(`Expected TORI self-character subcommand 0, got ${subcommand}`);
  const character = {
    subcommand,
    charId: reader.readI32(),
    taskId: reader.readU8(),
    gender: reader.readU8(),
    head: reader.readI16(),
    name: reader.readModifiedUtf(),
    pk: reader.readU8(),
    pkType: reader.readU8(),
    power: reader.readI64(),
    hpBuff: reader.readI16(),
    mpBuff: reader.readI16(),
    classId: reader.readU8()
  };
  const skillCount = reader.readU8();
  if (skillCount > 100) throw new RangeError(`Unreasonable self-character skill count: ${skillCount}`);
  character.skillIds = Array.from({ length: skillCount }, () => reader.readI16());
  return character;
}
