import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  optimizeDeps: { include: ['three', 'three/addons/utils/BufferGeometryUtils.js', 'mediabunny'] },
  build: { target: 'es2022', sourcemap: false },
  test: { include: ['tests/**/*.test.ts'] },
});
