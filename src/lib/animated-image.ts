import { ascii, concat, view } from './binary';

function little24(target: Uint8Array, offset: number, value: number): void {
  target[offset] = value & 255; target[offset + 1] = value >> 8 & 255; target[offset + 2] = value >> 16 & 255;
}
function chunk(name: string, body: Uint8Array): Uint8Array<ArrayBuffer> {
  const header = new Uint8Array(8);
  header.set(ascii(name)); view(header).setUint32(4, body.length, true);
  return concat(header, body, new Uint8Array(body.length % 2));
}

/** Assemble full-frame WebP images into a looping RIFF animation. */
export function animatedWebp(frames: Uint8Array[], width: number, height: number, frameMs: number): Uint8Array<ArrayBuffer> {
  if (!frames.length || width < 1 || height < 1 || width > 16383 || height > 16383) throw new Error('Invalid animation');
  const extended = new Uint8Array(10);
  extended[0] = 2; little24(extended, 4, width - 1); little24(extended, 7, height - 1);
  const parts: Uint8Array[] = [chunk('VP8X', extended), chunk('ANIM', new Uint8Array(6))];
  for (const frame of frames) {
    if (String.fromCharCode(...frame.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...frame.subarray(8, 12)) !== 'WEBP') {
      throw new Error('WebP encoding unavailable');
    }
    const data = view(frame), pixels: Uint8Array[] = [];
    for (let p = 12; p + 8 <= frame.length;) {
      const name = String.fromCharCode(...frame.subarray(p, p + 4));
      const size = data.getUint32(p + 4, true), end = p + 8 + size + size % 2;
      if (end > frame.length) throw new Error('Invalid WebP');
      if (name === 'VP8 ' || name === 'VP8L' || name === 'ALPH') pixels.push(frame.subarray(p, end));
      p = end;
    }
    if (!pixels.length) throw new Error('Missing WebP frame');
    const header = new Uint8Array(16);
    little24(header, 6, width - 1); little24(header, 9, height - 1);
    little24(header, 12, frameMs); header[15] = 2;
    parts.push(chunk('ANMF', concat(header, ...pixels)));
  }
  const body = concat(ascii('WEBP'), ...parts);
  const riff = new Uint8Array(8);
  riff.set(ascii('RIFF')); view(riff).setUint32(4, body.length, true);
  return concat(riff, body);
}

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob || blob.type !== type) reject(new Error('Image encoding unavailable'));
    else resolve(blob);
  }, type, quality));
}
