/** Small binary helpers for the image and QuickTime containers used by exports. */
export const ascii = (text: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(text);
export function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const result = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}
export function view(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}
export function box(type: string, ...payload: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const body = concat(...payload), header = new Uint8Array(8);
  view(header).setUint32(0, body.length + 8);
  header.set(ascii(type), 4);
  return concat(header, body);
}
export interface Box { type: string; start: number; size: number; data: number; end: number }
export function boxes(bytes: Uint8Array, start = 0, end = bytes.length): Box[] {
  const result: Box[] = [], data = view(bytes);
  while (start + 8 <= end) {
    const size = data.getUint32(start);
    if (size < 8 || start + size > end) throw new Error('Invalid container');
    const type = String.fromCharCode(...bytes.subarray(start + 4, start + 8));
    result.push({ type, start, size, data: start + 8, end: start + size });
    start += size;
  }
  if (start !== end) throw new Error('Invalid container length');
  return result;
}
export function child(bytes: Uint8Array, parent: Box, type: string): Box {
  const found = boxes(bytes, parent.data, parent.end).find(item => item.type === type);
  if (!found) throw new Error('Missing ' + type);
  return found;
}
