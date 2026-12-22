import { expect, test } from '@playwright/test';

test('exports animated WebP and paired Live Photo resources', async ({ page }) => {
  await page.goto('/tests/fixtures/blank.html');
  const result = await page.evaluate(async () => {
    const exportPath = '/src/lib/motion-export.ts', modelPath = '/src/lib/model.ts';
    const { exportMotionImage } = await import(/* @vite-ignore */ exportPath);
    const { defaultSettings } = await import(/* @vite-ignore */ modelPath);
    const scene = { render(canvas: HTMLCanvasElement, time: number) {
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#251629'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f8c8dc'; ctx.fillRect(time * 3, 10, 20, 30);
    } };
    const options = { aspect: 'square', resolution: 128, fps: 24, duration: 8, format: 'mp4' };
    const webp = await exportMotionImage(scene, defaultSettings(), options, 'webp', new AbortController().signal, () => {});
    const image = new Uint8Array(await webp.arrayBuffer());
    const text = new TextDecoder('latin1');
    let live: { type: string; hasJpeg: boolean; hasMovie: boolean; hasId: boolean; hasMarker: boolean } | null = null;
    try {
      const zip = await exportMotionImage(scene, defaultSettings(), options, 'live', new AbortController().signal, () => {});
      const bytes = new Uint8Array(await zip.arrayBuffer());
      const contents = text.decode(bytes);
      const id = contents.match(/[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}/)?.[0];
      live = { type: zip.type, hasJpeg: contents.includes('IMG_0001.JPG'), hasMovie: contents.includes('IMG_0001.MOV'),
        hasId: !!id && contents.indexOf(id) !== contents.lastIndexOf(id), hasMarker: contents.includes('mebx') };
      if (!contents.includes('com.apple.quicktime.content.identifier')) throw new Error('Missing movie identifier');
      const binaryPath = '/src/lib/binary.ts';
      const { boxes, child } = await import(/* @vite-ignore */ binaryPath);
      const dv = new DataView(bytes.buffer);
      const jpegSize = dv.getUint32(18, true);
      const movieHeader = 30 + dv.getUint16(26, true) + jpegSize;
      const movieStart = movieHeader + 30 + dv.getUint16(movieHeader + 26, true);
      const movie = bytes.subarray(movieStart, movieStart + dv.getUint32(movieHeader + 18, true));
      if (!child(movie, boxes(movie).find((b: { type: string }) => b.type === 'moov'), 'meta')) {
        throw new Error('Movie metadata is not at the QuickTime movie level');
      }
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'unsupported') throw error;
    }
    return { webpType: webp.type, header: text.decode(image.subarray(0, 12)), frames: (text.decode(image).match(/ANMF/g) ?? []).length, live };
  });
  expect(result.webpType).toBe('image/webp');
  expect(result.header).toMatch(/^RIFF....WEBP$/s);
  expect(result.frames).toBe(36);
  if (result.live) {
    expect(result.live).toEqual({ type: 'application/zip', hasJpeg: true, hasMovie: true, hasId: true, hasMarker: true });
  }
});

test('offers image export and camera motion controls', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-camera-motion="turntable"]').click();
  await expect(page.locator('[data-camera-motion="turntable"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-action="export"]').click();
  await page.locator('[data-kind="webp"]').click();
  await expect(page.locator('[data-kind="webp"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-kind="live"]').click();
  await expect(page.locator('.export-note')).toContainText('实验');
});
