import { ascii, concat, view } from './binary';

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Store a small set of already-compressed media files in a standard ZIP. */
export function mediaZip(files: { name: string; bytes: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  const local: Uint8Array[] = [], directory: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = ascii(file.name), size = file.bytes.length, crc = crc32(file.bytes);
    const entry = new Uint8Array(30), e = view(entry);
    e.setUint32(0, 0x04034b50, true); e.setUint16(4, 20, true); e.setUint16(6, 0x800, true);
    e.setUint32(14, crc, true); e.setUint32(18, size, true); e.setUint32(22, size, true); e.setUint16(26, name.length, true);
    const central = new Uint8Array(46), c = view(central);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true);
    c.setUint32(16, crc, true); c.setUint32(20, size, true); c.setUint32(24, size, true);
    c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
    local.push(entry, name, file.bytes); directory.push(central, name);
    offset += entry.length + name.length + size;
  }
  const central = concat(...directory), end = new Uint8Array(22), e = view(end);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, central.length, true); e.setUint32(16, offset, true);
  return concat(...local, central, end);
}
