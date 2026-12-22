import { aspectSize } from './math';
import type { Aspect, SceneSettings, VideoFormat } from './model';
import type { TreeScene } from '../scene/tree';

export interface ExportOptions {
  aspect: Aspect;
  resolution: 720 | 1080;
  fps: 24 | 30;
  duration: 8 | 12 | 16;
  format: VideoFormat;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const aborted = () => new DOMException('Export cancelled', 'AbortError');
const yieldToBrowser = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/**
 * Render a deterministic timeline. WebCodecs is used when the requested codec
 * is available; MediaRecorder provides a real-time fallback for supported MIME types.
 */
export async function exportVideo(
  scene: TreeScene, settings: SceneSettings, options: ExportOptions,
  signal: AbortSignal, onProgress: (fraction: number) => void,
): Promise<Blob> {
  const [width, height] = aspectSize(options.aspect, options.resolution);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const media = await import('mediabunny');
  if (signal.aborted) throw aborted();
  const codec = options.format === 'mp4' ? 'avc' : 'vp9';
  const quality = new media.Quality({ bitrate: options.resolution === 1080 ? 12_000_000 : 7_000_000 });
  const supported = await media.canEncodeVideo(codec, { width, height, frameRate: options.fps, quality }).catch(() => false);
  if (!supported) return recordFallback(scene, canvas, settings, options, signal, onProgress);

  const target = new media.BufferTarget();
  const output = new media.Output({
    format: options.format === 'mp4' ? new media.Mp4OutputFormat({ fastStart: 'in-memory' }) : new media.WebMOutputFormat(),
    target,
  });
  const source = new media.CanvasSource(canvas, { codec, quality, keyFrameInterval: 2 });
  output.addVideoTrack(source, { frameRate: options.fps });
  const cancel = () => { void output.cancel().catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    await output.start();
    const frames = options.duration * options.fps;
    for (let frame = 0; frame < frames; frame++) {
      if (signal.aborted) throw aborted();
      scene.render(canvas, frame / frames * 12, settings);
      await source.add(frame / options.fps, 1 / options.fps, frame % (options.fps * 2) === 0 ? { keyFrame: true } : undefined);
      onProgress((frame + 1) / frames);
      if (frame % 4 === 0) await yieldToBrowser();
    }
    if (signal.aborted) throw aborted();
    await output.finalize();
    if (!target.buffer) throw new Error('encoder');
    return new Blob([target.buffer], { type: options.format === 'mp4' ? 'video/mp4' : 'video/webm' });
  } catch (error) {
    await output.cancel().catch(() => {});
    if (signal.aborted) throw aborted();
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}

async function recordFallback(
  scene: TreeScene, canvas: HTMLCanvasElement, settings: SceneSettings, options: ExportOptions,
  signal: AbortSignal, onProgress: (fraction: number) => void,
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) throw new Error('unsupported');
  const types = options.format === 'mp4'
    ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = types.find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType) throw new Error('unsupported');
  const stream = canvas.captureStream(options.fps);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: options.resolution === 1080 ? 12_000_000 : 7_000_000 });
  const chunks: Blob[] = [];
  let raf = 0;
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach(track => track.stop());
      signal.removeEventListener('abort', cancel);
    };
    const cancel = () => {
      if (recorder.state !== 'inactive') recorder.stop();
      cleanup(); reject(aborted());
    };
    signal.addEventListener('abort', cancel, { once: true });
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => { cleanup(); reject(new Error('encoder')); };
    recorder.onstop = () => {
      cleanup();
      if (!signal.aborted) resolve(new Blob(chunks, { type: options.format === 'mp4' ? 'video/mp4' : 'video/webm' }));
    };
    if (signal.aborted) { cancel(); return; }
    scene.render(canvas, 0, settings);
    recorder.start(250);
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const progress = Math.min(1, elapsed / options.duration);
      scene.render(canvas, progress * 12, settings);
      onProgress(progress);
      if (progress >= 1) recorder.stop();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
}
