export function randomGenerator(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export function smoothstep(a: number, b: number, value: number): number {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
export function hexRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
export function aspectSize(aspect: 'landscape' | 'portrait' | 'square', short: number): [number, number] {
  const even = (n: number) => Math.round(n / 2) * 2;
  if (aspect === 'portrait') return [even(short), even(short * 16 / 9)];
  if (aspect === 'landscape') return [even(short * 16 / 9), even(short)];
  return [even(short), even(short)];
}
