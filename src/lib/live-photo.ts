import { ascii, box, boxes, child, concat, view } from './binary';

const markerUrl = new URL('../assets/still-marker.mov', import.meta.url).href;

/** Add the Apple ContentIdentifier maker note to a canvas JPEG. */
export function identifiedJpeg(jpeg: Uint8Array, identifier: string): Uint8Array<ArrayBuffer> {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('Invalid JPEG');
  const id = ascii(identifier + '\0');
  const note = new Uint8Array(32 + id.length);
  note.set(ascii('Apple iOS\0\0\x01MM'));
  const n = view(note);
  n.setUint16(14, 1); n.setUint16(16, 17); n.setUint16(18, 2);
  n.setUint32(20, id.length); n.setUint32(24, 32); note.set(id, 32);

  // TIFF IFD0 points to the EXIF IFD, which points to the maker note.
  const tiff = new Uint8Array(44 + note.length), t = view(tiff);
  tiff.set(ascii('MM')); t.setUint16(2, 42); t.setUint32(4, 8);
  t.setUint16(8, 1); t.setUint16(10, 0x8769); t.setUint16(12, 4);
  t.setUint32(14, 1); t.setUint32(18, 26);
  t.setUint16(26, 1); t.setUint16(28, 0x927c); t.setUint16(30, 7);
  t.setUint32(32, note.length); t.setUint32(36, 44); tiff.set(note, 44);
  const exif = concat(ascii('Exif\0\0'), tiff);
  const app = new Uint8Array(4);
  app[0] = 0xff; app[1] = 0xe1; view(app).setUint16(2, exif.length + 2);
  return concat(jpeg.subarray(0, 2), app, exif, jpeg.subarray(2));
}

function movieHeader(bytes: Uint8Array, moov: ReturnType<typeof boxes>[number]) {
  const header = child(bytes, moov, 'mvhd');
  const d = view(bytes), version = bytes[header.data];
  return { header, scale: d.getUint32(header.data + (version === 1 ? 20 : 12)) };
}

/**
 * Add a single AVFoundation-generated timed marker track to a non-fragmented MOV.
 * Existing media offsets stay valid by retaining the original moov as free space.
 */
export function pairMovie(movie: Uint8Array, marker: Uint8Array): Uint8Array<ArrayBuffer> {
  const original = movie.slice();
  const moov = boxes(original).find(item => item.type === 'moov');
  const template = boxes(marker).find(item => item.type === 'moov');
  if (!moov || !template) throw new Error('Missing movie header');
  const movieHeaderInfo = movieHeader(original, moov);
  const templateHeader = movieHeader(marker, template);
  const tracks = boxes(original, moov.data, moov.end).filter(item => item.type === 'trak');
  const d = view(original);
  const maxId = Math.max(0, ...tracks.map(track => {
    const h = child(original, track, 'tkhd');
    return d.getUint32(h.data + (original[h.data] === 1 ? 20 : 12));
  }));
  const markerTrack = child(marker, template, 'trak');
  const track = marker.slice(markerTrack.start, markerTrack.end);
  const root = boxes(track)[0], td = view(track);
  const tkhd = child(track, root, 'tkhd');
  if (track[tkhd.data] !== 0) throw new Error('Unsupported marker');
  td.setUint32(tkhd.data + 12, maxId + 1);
  const edit = child(track, child(track, root, 'edts'), 'elst');
  if (track[edit.data] !== 0 || td.getUint32(edit.data + 4) !== 2) throw new Error('Invalid marker edits');
  const ratio = movieHeaderInfo.scale / templateHeader.scale;
  const first = Math.round(td.getUint32(edit.data + 8) * ratio);
  const second = Math.max(1, Math.round(td.getUint32(edit.data + 20) * ratio));
  td.setUint32(edit.data + 8, first); td.setUint32(edit.data + 20, second);
  td.setUint32(tkhd.data + 20, first + second);

  const table = child(track, child(track, child(track, child(track, root, 'mdia'), 'minf'), 'stbl'), 'stco');
  const markerRoot = child(marker, markerTrack, 'mdia');
  const markerTable = child(marker, child(marker, markerRoot, 'minf'), 'stbl');
  const oldOffset = child(marker, markerTable, 'stco');
  const oldSize = child(marker, markerTable, 'stsz');
  const sampleOffset = view(marker).getUint32(oldOffset.data + 8);
  const sampleSize = view(marker).getUint32(oldSize.data + 4);
  if (!sampleSize || sampleOffset + sampleSize > marker.length) throw new Error('Invalid marker sample');
  td.setUint32(table.data + 8, original.length + 8);
  const sample = box('mdat', marker.subarray(sampleOffset, sampleOffset + sampleSize));
  const oldMoovBody = original.slice(moov.data, moov.end);
  const header = movieHeader(oldMoovBody, { ...moov, data: 0, end: oldMoovBody.length });
  view(oldMoovBody).setUint32(header.header.end - 4, maxId + 2);
  // AVFoundation reads QuickTime movie metadata from moov/meta. The muxer
  // writes it under udta/meta, so move that atom to the movie level.
  const atoms: Uint8Array[] = [], metadata: Uint8Array[] = [];
  for (const atom of boxes(oldMoovBody)) {
    if (atom.type !== 'udta') { atoms.push(oldMoovBody.subarray(atom.start, atom.end)); continue; }
    const remaining: Uint8Array[] = [];
    for (const entry of boxes(oldMoovBody, atom.data, atom.end)) {
      const bytes = oldMoovBody.subarray(entry.start, entry.end);
      (entry.type === 'meta' ? metadata : remaining).push(bytes);
    }
    if (remaining.length) atoms.push(box('udta', ...remaining));
  }
  original.set(ascii('free'), moov.start + 4);
  return concat(original, sample, box('moov', ...atoms, ...metadata, track));
}

export async function loadMarker(): Promise<Uint8Array> {
  const response = await fetch(markerUrl);
  if (!response.ok) throw new Error('Could not load photo marker');
  return new Uint8Array(await response.arrayBuffer());
}
