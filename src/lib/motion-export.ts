import type { TreeScene } from '../scene/tree';
import type { SceneSettings } from './model';
import { aspectSize } from './math';
import { animatedWebp, canvasBlob } from './animated-image';
import { mediaZip } from './archive';
import { identifiedJpeg, loadMarker, pairMovie } from './live-photo';
import type { ExportOptions } from './video';

export type ImageExport = 'webp' | 'live';
const check = (signal: AbortSignal) => {
  if (signal.aborted) throw new DOMException('Export cancelled', 'AbortError');
};
const yieldFrame = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/** Both formats use the same three-second, smoothly looping camera timeline. */
export async function exportMotionImage(
  scene: TreeScene, settings: SceneSettings, options: ExportOptions, kind: ImageExport,
  signal: AbortSignal, progress: (fraction: number) => void,
): Promise<Blob> {
  const [width, height] = aspectSize(options.aspect, options.resolution);
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const fps = kind === 'webp' ? 12 : 24, frames = fps * 3;
  const draw = (frame: number) => {
    const phase = frame / frames * Math.PI * 2;
    scene.render(canvas, 4.2 + 5.5 * (1 - Math.cos(phase)) / 2, settings);
  };
  if (kind === 'webp') {
    const images: Uint8Array[] = [];
    for (let frame = 0; frame < frames; frame++) {
      check(signal); draw(frame);
      images.push(new Uint8Array(await (await canvasBlob(canvas, 'image/webp', .86)).arrayBuffer()));
      progress((frame + 1) / frames);
      if (frame % 4 === 0) await yieldFrame();
    }
    check(signal);
    return new Blob([animatedWebp(images, width, height, Math.round(1000 / fps)).buffer], { type: 'image/webp' });
  }

  const media = await import('mediabunny');
  const quality = new media.Quality({ bitrate: options.resolution === 1080 ? 12_000_000 : 7_000_000 });
  if (!await media.canEncodeVideo('avc', { width, height, frameRate: fps, quality }).catch(() => false)) {
    throw new Error('unsupported');
  }
  const marker = await loadMarker();
  check(signal);
  const id = crypto.randomUUID().toUpperCase(), target = new media.BufferTarget();
  const output = new media.Output({ format: new media.MovOutputFormat({ fastStart: 'in-memory', metadataFormat: 'mdta' }), target });
  output.setMetadataTags({ raw: { 'com.apple.quicktime.content.identifier': id } });
  const source = new media.CanvasSource(canvas, { codec: 'avc', quality, keyFrameInterval: 1 });
  output.addVideoTrack(source, { frameRate: fps });
  const cancel = () => { void output.cancel().catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  let cover: Uint8Array | null = null;
  try {
    await output.start();
    for (let frame = 0; frame < frames; frame++) {
      check(signal); draw(frame);
      if (frame === frames / 2) cover = new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', .94)).arrayBuffer());
      await source.add(frame / fps, 1 / fps);
      progress((frame + 1) / frames * .95);
      if (frame % 4 === 0) await yieldFrame();
    }
    check(signal); await output.finalize();
    if (!target.buffer || !cover) throw new Error('encoder');
    const still = identifiedJpeg(cover, id);
    const movie = pairMovie(new Uint8Array(target.buffer), marker);
    const archive = mediaZip([{ name: 'IMG_0001.JPG', bytes: still }, { name: 'IMG_0001.MOV', bytes: movie }]);
    progress(1);
    return new Blob([archive.buffer], { type: 'application/zip' });
  } catch (error) {
    await output.cancel().catch(() => {});
    if (signal.aborted) check(signal);
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}
