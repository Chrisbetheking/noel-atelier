import { describe, expect, it } from 'vitest';
import { applyPalette, defaultSettings, isHexColor, palettes, validateSettings } from '../src/lib/model';
import { aspectSize, clamp, hexRgb, randomGenerator, smoothstep } from '../src/lib/math';

describe('scene settings', () => {
  it('provides distinct bilingual palettes with valid colors', () => {
    expect(new Set(palettes.map(p => p.id)).size).toBe(palettes.length);
    expect(palettes.length).toBeGreaterThanOrEqual(8);
    for (const p of palettes) {
      expect(p.name.zh && p.name.en).toBeTruthy();
      expect([p.light, p.ribbon, p.atmosphere].every(isHexColor)).toBe(true);
    }
  });
  it('applies palettes without mutating the original settings', () => {
    const original = defaultSettings();
    const updated = applyPalette(original, 'frost');
    expect(updated.light).toBe(palettes[1].light);
    expect(original.paletteId).toBe('rose');
    expect(applyPalette(original, 'missing')).toBe(original);
  });
  it('sanitizes stored settings and bounds user input', () => {
    const result = validateSettings({
      locale: 'en', mode: 'invalid', light: 'red', ribbon: '#123abc',
      density: 400, speed: -9, ribbonWidth: NaN,
      photoIds: [42, ...Array.from({ length: 20 }, (_, i) => 'p' + i)],
      copy: { en: { title: 'x'.repeat(100), subtitle: 'y'.repeat(200) } },
    });
    expect(result.locale).toBe('en');
    expect(result.mode).toBe('mixed');
    expect(result.light).toBe(defaultSettings().light);
    expect(result.ribbon).toBe('#123abc');
    expect([result.density, result.speed, result.ribbonWidth]).toEqual([100, 0, 55]);
    expect(result.photoIds).toHaveLength(12);
    expect(result.copy.en.title).toHaveLength(48);
    expect(result.copy.en.subtitle).toHaveLength(120);
  });
  it('recovers from invalid stored values', () => {
    expect(validateSettings(null)).toEqual(defaultSettings());
    expect(isHexColor('#fff')).toBe(false);
  });
});

describe('scene math', () => {
  it('uses even video dimensions in every aspect ratio', () => {
    expect(aspectSize('portrait', 1080)).toEqual([1080, 1920]);
    expect(aspectSize('landscape', 720)).toEqual([1280, 720]);
    expect(aspectSize('square', 720)).toEqual([720, 720]);
  });
  it('provides repeatable randomness and bounded interpolation', () => {
    const a = randomGenerator(42), b = randomGenerator(42);
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b));
    expect(clamp(5, 0, 2)).toBe(2);
    expect(smoothstep(0, 1, .5)).toBe(.5);
    expect(hexRgb('#f8c8dc')).toEqual([248, 200, 220]);
  });
});
