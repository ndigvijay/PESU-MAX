// Builds a zip out of Blobs without copying the files into one big buffer.
//
// Every file is stored uncompressed (PDFs and Office files are already compressed).
// The finished zip is a Blob made of the files' own Blobs plus small headers, so the
// browser keeps the data in its blob store (Chrome moves large blob data to disk)
// instead of in JavaScript memory. That is what lets a whole semester (2 GB or so)
// become one zip. Sizes and offsets past 4 GB use the zip64 format.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

const CRC_SLICE_BYTES = 8 * 1024 * 1024;
const MAX_32 = 0xffffffff;
const MAX_16 = 0xffff;
const UTF8_NAMES = 0x0800;
const textEncoder = new TextEncoder();

export async function crc32OfBlob(blob) {
  let crc = 0xffffffff;
  for (let offset = 0; offset < blob.size; offset += CRC_SLICE_BYTES) {
    const bytes = new Uint8Array(await blob.slice(offset, offset + CRC_SLICE_BYTES).arrayBuffer());
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
  const year = Math.max(1980, date.getFullYear());
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  };
}

// Little-endian writer over a fixed-size buffer.
function bytesWriter(length) {
  const bytes = new Uint8Array(length);
  const view = new DataView(bytes.buffer);
  let at = 0;
  return {
    bytes,
    u16(value) { view.setUint16(at, value, true); at += 2; },
    u32(value) { view.setUint32(at, value, true); at += 4; },
    u64(value) { view.setBigUint64(at, BigInt(value), true); at += 8; },
    raw(data) { bytes.set(data, at); at += data.length; }
  };
}

export function createZipWriter({ now = new Date() } = {}) {
  const parts = [];
  const entries = [];
  const names = new Set();
  const stamp = dosDateTime(now);
  let offset = 0;

  const push = (part, size) => {
    parts.push(part);
    offset += size;
  };

  // Adds one file. Paths use "/" separators; a path that is already in the zip is skipped
  // (returns false). Safe to call from several async tasks at once.
  async function add(path, blob) {
    const name = String(path).replace(/^\/+/, '');
    if (!name || names.has(name)) return false;
    names.add(name);

    const crc = await crc32OfBlob(blob);
    const nameBytes = textEncoder.encode(name);
    const size = blob.size;
    const big = size >= MAX_32 || offset >= MAX_32;

    // Everything below runs without awaiting, so entries can't interleave.
    const headerOffset = offset;
    const header = bytesWriter(30 + nameBytes.length + (big ? 20 : 0));
    header.u32(0x04034b50);
    header.u16(big ? 45 : 20);
    header.u16(UTF8_NAMES);
    header.u16(0); // stored
    header.u16(stamp.time);
    header.u16(stamp.date);
    header.u32(crc);
    header.u32(big ? MAX_32 : size);
    header.u32(big ? MAX_32 : size);
    header.u16(nameBytes.length);
    header.u16(big ? 20 : 0);
    header.raw(nameBytes);
    if (big) {
      header.u16(0x0001);
      header.u16(16);
      header.u64(size);
      header.u64(size);
    }

    push(header.bytes, header.bytes.length);
    push(blob, size);
    entries.push({ nameBytes, crc, size, headerOffset });
    return true;
  }

  function centralEntry({ nameBytes, crc, size, headerOffset }) {
    const bigSize = size >= MAX_32;
    const bigOffset = headerOffset >= MAX_32;
    const extraLength = (bigSize || bigOffset) ? 4 + (bigSize ? 16 : 0) + (bigOffset ? 8 : 0) : 0;
    const entry = bytesWriter(46 + nameBytes.length + extraLength);
    entry.u32(0x02014b50);
    entry.u16(extraLength ? 45 : 20); // made by
    entry.u16(extraLength ? 45 : 20); // needed
    entry.u16(UTF8_NAMES);
    entry.u16(0);
    entry.u16(stamp.time);
    entry.u16(stamp.date);
    entry.u32(crc);
    entry.u32(bigSize ? MAX_32 : size);
    entry.u32(bigSize ? MAX_32 : size);
    entry.u16(nameBytes.length);
    entry.u16(extraLength);
    entry.u16(0); // comment
    entry.u16(0); // disk
    entry.u16(0); // internal attributes
    entry.u32(0); // external attributes
    entry.u32(bigOffset ? MAX_32 : headerOffset);
    entry.raw(nameBytes);
    if (extraLength) {
      entry.u16(0x0001);
      entry.u16(extraLength - 4);
      if (bigSize) {
        entry.u64(size);
        entry.u64(size);
      }
      if (bigOffset) entry.u64(headerOffset);
    }
    return entry.bytes;
  }

  // Returns the finished zip. Call once, after every add() has resolved.
  function finish(type = 'application/zip') {
    const directoryOffset = offset;
    const directory = entries.map(centralEntry);
    const directorySize = directory.reduce((sum, entry) => sum + entry.length, 0);
    directory.forEach((entry) => push(entry, entry.length));

    const needs64 = entries.length >= MAX_16 || directoryOffset >= MAX_32 || directorySize >= MAX_32;
    if (needs64) {
      const record64Offset = offset;
      const record = bytesWriter(56);
      record.u32(0x06064b50);
      record.u64(44);
      record.u16(45);
      record.u16(45);
      record.u32(0);
      record.u32(0);
      record.u64(entries.length);
      record.u64(entries.length);
      record.u64(directorySize);
      record.u64(directoryOffset);
      push(record.bytes, 56);

      const locator = bytesWriter(20);
      locator.u32(0x07064b50);
      locator.u32(0);
      locator.u64(record64Offset);
      locator.u32(1);
      push(locator.bytes, 20);
    }

    const end = bytesWriter(22);
    end.u32(0x06054b50);
    end.u16(0);
    end.u16(0);
    end.u16(needs64 ? MAX_16 : entries.length);
    end.u16(needs64 ? MAX_16 : entries.length);
    end.u32(needs64 ? MAX_32 : directorySize);
    end.u32(needs64 ? MAX_32 : directoryOffset);
    end.u16(0);
    push(end.bytes, 22);

    return new Blob(parts, { type });
  }

  return {
    add,
    finish,
    has: (path) => names.has(String(path).replace(/^\/+/, '')),
    get fileCount() { return entries.length; },
    get size() { return offset; }
  };
}
