import { ToriReader } from "./server-data.js";

const PART_IMAGE_COUNTS = new Map([[0, 3], [1, 17], [2, 14], [3, 2]]);

function readSection(reader, label) {
  const length = reader.readI32();
  if (length < 0 || length > 32 * 1024 * 1024) {
    throw new RangeError(`Invalid ${label} section length: ${length}`);
  }
  reader.require(length);
  const bytes = reader.bytes.slice(reader.offset, reader.offset + length);
  reader.offset += length;
  return new ToriReader(bytes);
}

function parseSmallImages(reader) {
  const count = reader.readU16();
  if (count > 30000) throw new RangeError(`Unreasonable small-image count: ${count}`);
  const images = Array.from({ length: count }, (_, index) => ({
    index,
    sourceIndex: reader.readU8(),
    x: reader.readI16(),
    y: reader.readI16(),
    width: reader.readI16(),
    height: reader.readI16()
  }));
  reader.assertDone();
  return images;
}

function parseParts(reader) {
  const count = reader.readU16();
  if (count > 10000) throw new RangeError(`Unreasonable character-part count: ${count}`);
  const parts = Array.from({ length: count }, (_, index) => {
    const type = reader.readU8();
    const imageCount = PART_IMAGE_COUNTS.get(type);
    if (imageCount === undefined) throw new Error(`Unsupported character-part type: ${type}`);
    const images = Array.from({ length: imageCount }, () => ({
      imageId: reader.readI16(),
      dx: reader.readI8(),
      dy: reader.readI8()
    }));
    return { index, type, images };
  });
  reader.assertDone();
  return parts;
}

/**
 * Parses Service.updateData() (command -87).
 * The six length-prefixed sections are dart, arrow, effect, small-image,
 * character-part and skill metadata. The first three and final section are
 * preserved as byte lengths until their renderers are implemented.
 */
export function parseUpdateData(payload) {
  const reader = new ToriReader(payload);
  const version = reader.readU8();
  const dart = readSection(reader, "dart");
  const arrow = readSection(reader, "arrow");
  const effect = readSection(reader, "effect");
  const smallImages = parseSmallImages(readSection(reader, "small-image"));
  const parts = parseParts(readSection(reader, "character-part"));
  const skill = readSection(reader, "skill");
  reader.assertDone();
  return {
    version,
    smallImages,
    parts,
    sectionBytes: {
      dart: dart.bytes.length,
      arrow: arrow.bytes.length,
      effect: effect.bytes.length,
      skill: skill.bytes.length
    }
  };
}

/** Decode one server response on command -74 (image-source negotiation). */
export function parseImageSourcePacket(payload) {
  const reader = new ToriReader(payload);
  const action = reader.readU8();
  if (action === 0 || action === 3) {
    const version = reader.readI32();
    reader.assertDone();
    return { action, version };
  }
  if (action === 1) {
    const count = reader.readU16();
    reader.assertDone();
    return { action, count };
  }
  if (action === 2) {
    const original = reader.readModifiedUtf();
    const byteLength = reader.readI32();
    if (byteLength < 0 || byteLength > 16 * 1024 * 1024) {
      throw new RangeError(`Invalid image-source byte length: ${byteLength}`);
    }
    reader.require(byteLength);
    const bytes = reader.bytes.slice(reader.offset, reader.offset + byteLength);
    reader.offset += byteLength;
    reader.assertDone();
    return { action, original, bytes };
  }
  throw new Error(`Unsupported image-source action: ${action}`);
}

/** Ask the server how many original image-source files it has. */
export function buildImageSourceCountRequest() {
  return Uint8Array.of(1);
}

/** Tell the server the browser has no cached files, requesting the full set. */
export function buildImageSourceDownloadRequest() {
  return Uint8Array.of(2, 0, 0);
}
