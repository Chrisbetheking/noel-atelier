import { describe, expect, it } from 'vitest';
import { copyPresets, defaultFaces, facePhotos, validateFaces } from '../src/lib/customization';
import { defaultSettings, validateSettings } from '../src/lib/model';

describe('tree customization', () => {
  it('keeps sides independent and assigns automatic photos by side', () => {
    const designs = defaultFaces();
    const ids = Array.from({ length: 9 }, (_, i) => 'p' + i);
    expect(facePhotos('front', designs.front, ids)).toHaveLength(7);
    expect(facePhotos('right', designs.right, ids)[0]).toBe('p2');
    designs.right.ornaments = [];
    expect(designs.front.ornaments.length).toBeGreaterThan(0);
    designs.back.photoIds = ['p8', 'missing', 'p0'];
    expect(facePhotos('back', designs.back, ids)).toEqual(['p8', 'p0']);
  });
  it('validates saved designs and migrates older settings', () => {
    const result = validateSettings({
      treeType: 'crystal', topper: 'bow',
      faces: { left: { layout: 'minimal', tone: 'ruby', ornaments: ['bell', 'bad', 'bell'], photoIds: ['x', 'x'] } },
      copy: { en: { recipient: 'Alex', signature: 'Sam', preset: 'friends' } },
    });
    expect(result.treeType).toBe('crystal');
    expect(result.topper).toBe('bow');
    expect(result.faces.left).toEqual({ layout: 'minimal', tone: 'ruby', ornaments: ['bell'], photoIds: ['x'] });
    expect(result.copy.en.recipient).toBe('Alex');
    expect(result.copy.en.preset).toBe('friends');
    expect(validateFaces(null)).toEqual(defaultFaces());
    expect(validateSettings({ treeType: 'bad', topper: 'bad' }).treeType).toBe(defaultSettings().treeType);
  });
  it('provides unique bilingual templates', () => {
    expect(new Set(copyPresets.map(p => p.id)).size).toBe(copyPresets.length);
    for (const preset of copyPresets) {
      expect(preset.zh).toHaveLength(3);
      expect(preset.en).toHaveLength(3);
    }
  });
});
