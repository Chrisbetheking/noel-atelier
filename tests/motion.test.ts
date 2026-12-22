import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { boxes, child, view } from '../src/lib/binary';
import { identifiedJpeg, pairMovie } from '../src/lib/live-photo';
import { mediaZip } from '../src/lib/archive';
import { animatedWebp } from '../src/lib/animated-image';

const marker = new Uint8Array(readFileSync(new URL('../src/assets/still-marker.mov', import.meta.url)));

describe('motion containers', () => {
  it('writes a JPEG maker note with the shared identifier', () => {
    const jpeg = identifiedJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), 'TEST-ID');
    expect([...jpeg.subarray(0, 4)]).toEqual([0xff, 0xd8, 0xff, 0xe1]);
    expect(new TextDecoder().decode(jpeg)).toContain('Apple iOS');
    expect(new TextDecoder().decode(jpeg)).toContain('TEST-ID');
  });
  it('relocates the timed marker without changing existing media offsets', () => {
    const paired = pairMovie(marker, marker);
    const root = boxes(paired);
    expect(root.some(b => b.type === 'free')).toBe(true);
    const moov = root.find(b => b.type === 'moov')!;
    const tracks = boxes(paired, moov.data, moov.end).filter(b => b.type === 'trak');
    expect(tracks).toHaveLength(2);
    const table = child(paired, child(paired, child(paired, tracks[1], 'mdia'), 'minf'), 'stbl');
    const offset = child(paired, table, 'stco');
    const sample = view(paired).getUint32(offset.data + 8);
    expect(root.some(b => b.type === 'mdat' && b.data === sample)).toBe(true);
  });
  it('writes a ZIP directory for the paired files', () => {
    const zip = mediaZip([{ name: 'IMG.JPG', bytes: new Uint8Array([1, 2]) }, { name: 'IMG.MOV', bytes: new Uint8Array([3]) }]);
    const data = view(zip);
    expect(data.getUint32(0, true)).toBe(0x04034b50);
    expect(data.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(data.getUint16(zip.length - 12, true)).toBe(2);
  });
  it('rejects invalid image frames', () => {
    expect(() => animatedWebp([new Uint8Array([1, 2, 3])], 2, 2, 83)).toThrow();
  });
});
