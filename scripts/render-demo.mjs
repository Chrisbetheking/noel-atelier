import { chromium } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';

if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) throw new Error('Install ffmpeg to render the demo');

const output = resolve(process.argv[2] || 'noel-atelier-demo.mp4');
const port = 5190;
const fps = 24;
const frames = 8 * fps;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
let browser;
let encoder;
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error('Vite could not start');
    try { ready = (await fetch('http://127.0.0.1:' + port + '/@vite/client')).ok; } catch { /* Starting */ }
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  if (!ready) throw new Error('Vite startup timed out');
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    headless: true,
    args: ['--enable-webgl'],
  });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + port + '/@vite/client');
  await page.evaluate(async () => {
    const treePath = '/src/scene/tree.ts';
    const modelPath = '/src/lib/model.ts';
    const artPath = '/src/lib/artwork.ts';
    const [{ TreeScene }, { defaultSettings }, { makeArtwork }] = await Promise.all([
      import(treePath), import(modelPath), import(artPath),
    ]);
    const scene = new TreeScene();
    const settings = defaultSettings();
    settings.copy.zh = {
      title: '圣诞星愿', subtitle: '愿所有美好，都在这个冬夜闪闪发光。',
      edition: 'DECEMBER 25', recipient: '', signature: '', preset: 'custom',
    };
    settings.faces.front.photoIds = settings.photoIds.slice(0, 5);
    const photos = settings.photoIds.map((id, i) => ({
      id, name: id, sample: true, url: makeArtwork(i).toDataURL('image/webp', .86),
    }));
    await scene.setPhotos(photos, settings.faces);
    const canvas = document.createElement('canvas');
    canvas.width = 720; canvas.height = 1280;
    window.renderDemoFrame = fraction => {
      scene.render(canvas, fraction * 12, settings);
      return canvas.toDataURL('image/jpeg', .94).split(',')[1];
    };
  });
  encoder = spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg',
    '-framerate', String(fps), '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'medium',
    '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output,
  ], { stdio: ['pipe', 'ignore', 'inherit'] });
  const finished = once(encoder, 'exit');
  for (let frame = 0; frame < frames; frame++) {
    const jpeg = await page.evaluate(fraction => window.renderDemoFrame(fraction), frame / frames);
    if (!encoder.stdin.write(Buffer.from(jpeg, 'base64'))) await once(encoder.stdin, 'drain');
    if ((frame + 1) % fps === 0) process.stdout.write('Rendered ' + (frame + 1) + '/' + frames + ' frames\n');
  }
  encoder.stdin.end();
  const [code] = await finished;
  if (code !== 0) throw new Error('ffmpeg exited with code ' + code);
  process.stdout.write('Saved ' + output + '\n');
} finally {
  encoder?.stdin?.destroy();
  await browser?.close();
  server.kill();
}
