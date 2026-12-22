import { expect, test } from '@playwright/test';

test('encodes a playable local video and honors cancellation', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const treePath = '/src/scene/tree.ts';
    const videoPath = '/src/lib/video.ts';
    const modelPath = '/src/lib/model.ts';
    const { TreeScene } = await import(/* @vite-ignore */ treePath);
    const { exportVideo } = await import(/* @vite-ignore */ videoPath);
    const { defaultSettings } = await import(/* @vite-ignore */ modelPath);
    const scene = new TreeScene();
    const settings = defaultSettings();
    const options = { aspect: 'square', resolution: 128, fps: 2, duration: 1, format: 'webm' };
    const progress: number[] = [];
    const blob = await exportVideo(scene, settings, options, new AbortController().signal, (n: number) => progress.push(n));
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.src = url;
    const dimensions = await new Promise<number[]>((resolve, reject) => {
      video.onloadedmetadata = () => resolve([video.videoWidth, video.videoHeight]);
      video.onerror = () => reject(new Error('Video could not be decoded'));
    });
    URL.revokeObjectURL(url);
    const controller = new AbortController();
    controller.abort();
    let cancelled = false;
    try { await exportVideo(scene, settings, options, controller.signal, () => {}); }
    catch (error) { cancelled = error instanceof DOMException && error.name === 'AbortError'; }
    return { size: blob.size, type: blob.type, dimensions, progress, cancelled };
  });
  expect(result.size).toBeGreaterThan(100);
  expect(result.type).toBe('video/webm');
  expect(result.dimensions).toEqual([128, 128]);
  expect(result.progress.at(-1)).toBe(1);
  expect(result.cancelled).toBe(true);
});
