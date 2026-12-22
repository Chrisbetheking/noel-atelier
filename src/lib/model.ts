import { defaultFaces, validateFaces, treeTypes, toppers, getPreset, type TreeType, type Topper, type Face, type FaceDesign } from './customization';
export type Locale = 'zh' | 'en';
export type DecorationMode = 'mixed' | 'photos' | 'ornaments';
export type Aspect = 'landscape' | 'portrait' | 'square';
export type VideoFormat = 'mp4' | 'webm';
export type CameraMotion = 'drift' | 'turntable' | 'still';

export interface Palette {
  id: string;
  name: Record<Locale, string>;
  light: string;
  ribbon: string;
  atmosphere: string;
}

export interface SceneCopy {
  title: string;
  subtitle: string;
  edition: string;
  recipient: string;
  signature: string;
  preset: string;
}

export interface SceneSettings {
  version: 1;
  locale: Locale;
  paletteId: string;
  light: string;
  ribbon: string;
  atmosphere: string;
  mode: DecorationMode;
  density: number;
  speed: number;
  ribbonWidth: number;
  cameraMotion: CameraMotion;
  photoIds: string[];
  treeType: TreeType;
  topper: Topper;
  faces: Record<Face, FaceDesign>;
  copy: Record<Locale, SceneCopy>;
}

export interface PhotoRecord {
  id: string;
  name: string;
  url: string;
  sample: boolean;
}

export const palettes: Palette[] = [
  { id: 'rose', name: { zh: '玫瑰香槟', en: 'Rose champagne' }, light: '#f8c8dc', ribbon: '#e7b98c', atmosphere: '#392338' },
  { id: 'frost', name: { zh: '冰川月白', en: 'Glacier blue' }, light: '#a7e4ff', ribbon: '#a5c8f2', atmosphere: '#162d49' },
  { id: 'forest', name: { zh: '翡翠松林', en: 'Emerald pine' }, light: '#92e6ba', ribbon: '#e6c68c', atmosphere: '#17372e' },
  { id: 'amethyst', name: { zh: '暮色紫晶', en: 'Amethyst dusk' }, light: '#cfb0ff', ribbon: '#d9b1ee', atmosphere: '#302044' },
  { id: 'amber', name: { zh: '琥珀烛光', en: 'Amber candlelight' }, light: '#ffd298', ribbon: '#e6a05f', atmosphere: '#402820' },
  { id: 'silver', name: { zh: '银霜星河', en: 'Silver starlight' }, light: '#e0edff', ribbon: '#b9c8de', atmosphere: '#242b3c' },
  { id: 'berry', name: { zh: '莓果绯红', en: 'Mulberry' }, light: '#ff9ab5', ribbon: '#efb3bb', atmosphere: '#401c32' },
  { id: 'aurora', name: { zh: '极光薄荷', en: 'Mint aurora' }, light: '#a3f4e5', ribbon: '#a8bafb', atmosphere: '#173741' },
];

export function defaultSettings(): SceneSettings {
  const p = palettes[0];
  return {
    version: 1, locale: 'zh', paletteId: p.id,
    light: p.light, ribbon: p.ribbon, atmosphere: p.atmosphere,
    mode: 'mixed', density: 75, speed: 50, ribbonWidth: 55, cameraMotion: 'drift',
    treeType: 'starlight', topper: 'star', faces: defaultFaces(),
    photoIds: ['sample-0', 'sample-1', 'sample-2', 'sample-3', 'sample-4', 'sample-5', 'sample-6'],
    copy: {
      zh: { title: 'Merry Christmas', subtitle: '把这一年的闪光时刻，挂在树上。', edition: 'DECEMBER 25', recipient: '', signature: '', preset: 'classic' },
      en: { title: 'Merry Christmas', subtitle: 'A tree of moments worth keeping.', edition: 'DECEMBER 25', recipient: '', signature: '', preset: 'classic' },
    },
  };
}

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

export function applyPalette(settings: SceneSettings, id: string): SceneSettings {
  const p = palettes.find(item => item.id === id);
  if (!p) return settings;
  return { ...settings, paletteId: p.id, light: p.light, ribbon: p.ribbon, atmosphere: p.atmosphere };
}

export function validateSettings(raw: unknown): SceneSettings {
  const base = defaultSettings();
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as Partial<SceneSettings>;
  const number = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : fallback;
  const copy = structuredClone(base.copy);
  for (const locale of ['zh', 'en'] as const) {
    for (const key of ['title', 'subtitle', 'edition', 'recipient', 'signature'] as const) {
      const value = data.copy?.[locale]?.[key];
      if (typeof value === 'string') copy[locale][key] = value.slice(0, key === 'subtitle' ? 120 : 48);
    }
    const savedPreset = data.copy?.[locale]?.preset;
    copy[locale].preset = typeof savedPreset === 'string' && getPreset(savedPreset) ? savedPreset : 'custom';
  }
  return {
    ...base,
    locale: data.locale === 'en' ? 'en' : 'zh',
    paletteId: typeof data.paletteId === 'string' && palettes.some(p => p.id === data.paletteId) ? data.paletteId : 'custom',
    light: isHexColor(data.light) ? data.light : base.light,
    ribbon: isHexColor(data.ribbon) ? data.ribbon : base.ribbon,
    atmosphere: isHexColor(data.atmosphere) ? data.atmosphere : base.atmosphere,
    cameraMotion: data.cameraMotion === 'turntable' || data.cameraMotion === 'still' ? data.cameraMotion : 'drift',
    mode: data.mode === 'photos' || data.mode === 'ornaments' ? data.mode : 'mixed',
    density: number(data.density, base.density), speed: number(data.speed, base.speed),
    ribbonWidth: number(data.ribbonWidth, base.ribbonWidth),
    photoIds: Array.isArray(data.photoIds) ? data.photoIds.filter((id): id is string => typeof id === 'string').slice(0, 12) : base.photoIds,
    treeType: treeTypes.includes(data.treeType as TreeType) ? data.treeType! : base.treeType,
    topper: toppers.includes(data.topper as Topper) ? data.topper! : base.topper,
    faces: validateFaces(data.faces),
    copy,
  };
}
