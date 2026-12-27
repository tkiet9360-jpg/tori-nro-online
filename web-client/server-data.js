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
