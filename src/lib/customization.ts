export const treeTypes = ['starlight', 'fir', 'snow', 'crystal'] as const;
export const toppers = ['star', 'snowflake', 'bow', 'none'] as const;
export const faces = ['front', 'right', 'back', 'left'] as const;
export const layouts = ['gallery', 'balanced', 'festive', 'minimal'] as const;
export const ornamentKinds = ['bauble', 'gift', 'star', 'bell', 'snowflake'] as const;
export const tones = ['palette', 'gold', 'silver', 'ruby', 'evergreen'] as const;
export type TreeType = typeof treeTypes[number];
export type Topper = typeof toppers[number];
export type Face = typeof faces[number];
export type Layout = typeof layouts[number];
export type Ornament = typeof ornamentKinds[number];
export type Tone = typeof tones[number];
export interface FaceDesign {
  layout: Layout;
  ornaments: Ornament[];
  tone: Tone;
  photoIds: string[] | null;
}
export function defaultFaces(): Record<Face, FaceDesign> {
  return Object.fromEntries(faces.map((face, i) => [face, {
    layout: i === 0 ? 'gallery' : 'balanced',
    ornaments: ['bauble', 'gift', 'star'],
    tone: 'palette',
    photoIds: null,
  }])) as Record<Face, FaceDesign>;
}
export function validateFaces(raw: unknown): Record<Face, FaceDesign> {
  const result = defaultFaces();
  if (!raw || typeof raw !== 'object') return result;
  for (const face of faces) {
    const value = (raw as Record<string, Partial<FaceDesign>>)[face];
    if (!value || typeof value !== 'object') continue;
    const target = result[face];
    if (layouts.includes(value.layout as Layout)) target.layout = value.layout!;
    if (tones.includes(value.tone as Tone)) target.tone = value.tone!;
    if (Array.isArray(value.ornaments)) target.ornaments = [...new Set(value.ornaments.filter((v): v is Ornament => ornamentKinds.includes(v)))];
    if (Array.isArray(value.photoIds)) target.photoIds = [...new Set(value.photoIds.filter((v): v is string => typeof v === 'string'))].slice(0, 7);
  }
  return result;
}
export function facePhotos(face: Face, design: FaceDesign, available: string[]): string[] {
  if (design.photoIds !== null) return design.photoIds.filter(id => available.includes(id)).slice(0, 7);
  if (!available.length) return [];
  const count = { gallery: 7, balanced: 4, festive: 2, minimal: 1 }[design.layout];
  const offset = { front: 0, right: 2, back: 3, left: 1 }[face] % available.length;
  return Array.from({ length: Math.min(count, available.length) }, (_, i) => available[(offset + i) % available.length]);
}

export const copyPresets = [
  { id: 'classic', name: { zh: '经典圣诞', en: 'Classic Christmas' }, zh: ['Merry Christmas', '把这一年的闪光时刻，挂在树上。', 'DECEMBER 25'], en: ['Merry Christmas', 'A tree of moments worth keeping.', 'DECEMBER 25'] },
  { id: 'friends', name: { zh: '送给朋友', en: 'For friends' }, zh: ['圣诞快乐', '愿我们的快乐，像星光一样闪亮。', '冬日来信'], en: ['Merry Christmas', 'Here’s to more bright moments together.', 'A WINTER NOTE'] },
  { id: 'family', name: { zh: '温暖团聚', en: 'Family gathering' }, zh: ['团圆的冬夜', '有你们在的地方，就是最温暖的家。', '家庭相簿'], en: ['Home for Christmas', 'Home is wherever we are together.', 'FAMILY ALBUM'] },
  { id: 'love', name: { zh: '心动情书', en: 'Love letter' }, zh: ['冬日与你', '愿每一个冬天，都有你在身边。', 'WITH LOVE'], en: ['Winter with you', 'May every winter bring us closer.', 'WITH LOVE'] },
  { id: 'team', name: { zh: '团队祝福', en: 'Team greeting' }, zh: ['一路闪耀', '感谢这一年的同行，祝来年精彩继续。', '年终致意'], en: ['Season’s greetings', 'Thank you for a wonderful year together.', 'YEAR END'] },
  { id: 'newyear', name: { zh: '迎接新年', en: 'New Year' }, zh: ['新年见', '把祝福装满，向新的星光出发。', '新岁序章'], en: ['Hello, New Year', 'A fresh chapter filled with possibility.', 'THE NEW YEAR'] },
] as const;
export type PresetId = typeof copyPresets[number]['id'];
export function getPreset(id: string) { return copyPresets.find(preset => preset.id === id); }
