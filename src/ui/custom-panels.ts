import { copyPresets, faces, facePhotos, layouts, ornamentKinds, tones, toppers, treeTypes, type Face } from '../lib/customization';
import type { PhotoRecord, SceneSettings } from '../lib/model';
import { customLabel as label, nameSuggestions } from './custom-labels';
import { treeArt } from './tree-art';
import { icon } from './icons';

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const section = (title: string, body: string) => '<section class="setting-section"><div class="section-heading"><h2>' + title + '</h2></div>' + body + '</section>';
const button = (attribute: string, value: string, text: string, selected: boolean) =>
  '<button type="button" ' + attribute + '="' + value + '" class="' + (selected ? 'selected' : '') + '" aria-pressed="' + selected + '">' + text + '</button>';

export function treePanel(settings: SceneSettings): string {
  const l = (key: Parameters<typeof label>[1]) => label(settings.locale, key);
  return section(l('treeHeading'), '<p class="panel-hint">' + l('treeHint') + '</p><div class="tree-grid">' +
    treeTypes.map(type => '<button type="button" class="tree-tile ' + (settings.treeType === type ? 'selected' : '') +
      '" data-tree-type="' + type + '" aria-pressed="' + (settings.treeType === type) + '">' +
      treeArt(type) + '<span>' + l(type) + '</span></button>').join('') + '</div>') +
    section(l('topper'), '<div class="segmented wrap-segments">' +
      toppers.map(type => button('data-topper', type, l(type), settings.topper === type)).join('') + '</div>');
}

export function decorPanel(settings: SceneSettings, face: Face, photos: PhotoRecord[]): string {
  const l = (key: Parameters<typeof label>[1]) => label(settings.locale, key);
  const design = settings.faces[face];
  const selected = facePhotos(face, design, photos.map(p => p.id));
  return section(l('faceHeading'), '<p class="panel-hint">' + l('faceHint') + '</p><div class="face-selector">' +
    faces.map((item, i) => button('data-face', item, '<span class="face-direction dir-' + i + '">◆</span>' + l(item), face === item)).join('') + '</div>') +
    section(l('layout'), '<div class="choice-grid">' +
      layouts.map(item => button('data-layout', item, l(item), design.layout === item)).join('') + '</div>') +
    section(l('ornamentSelect'), '<div class="choice-grid">' +
      ornamentKinds.map(item => button('data-ornament', item, l(item), design.ornaments.includes(item))).join('') + '</div>') +
    section(l('tone'), '<div class="choice-grid">' +
      tones.map(item => button('data-tone', item, '<i class="tone-dot tone-' + item + '"></i>' + l(item), design.tone === item)).join('') + '</div>') +
    section(l('facePhoto'), '<div class="segmented">' +
      button('data-photo-assignment', 'auto', l('auto'), design.photoIds === null) +
      button('data-photo-assignment', 'manual', l('manual'), design.photoIds !== null) + '</div>' +
      '<p class="panel-hint">' + l('facePhotoHint') + '</p>' +
      (photos.length ? '<div class="face-photo-grid">' + photos.map(photo =>
        '<button type="button" data-face-photo="' + escape(photo.id) + '" class="' + (selected.includes(photo.id) ? 'selected' : '') +
        '" aria-pressed="' + selected.includes(photo.id) + '" aria-label="' + escape(photo.name) + '">' +
        '<img src="' + escape(photo.url) + '" alt="" /></button>').join('') + '</div>' : '') +
      '<button type="button" class="text-action" data-action="open-photos">' + l('openPhotos') + ' ' + icon('image', 14) + '</button>') +
    '<button type="button" class="secondary-button full-width" data-action="all-sides">' + l('allSides') + '</button>';
}

export function copyPanel(settings: SceneSettings): string {
  const l = (key: Parameters<typeof label>[1]) => label(settings.locale, key);
  const copy = settings.copy[settings.locale];
  const fields = (keys: readonly ('recipient' | 'title' | 'edition' | 'subtitle' | 'signature')[]) => keys.map(key => {
    const placeholder = key === 'recipient' ? l('recipientHint') : key === 'signature' ? l('signatureHint') : '';
    const input = key === 'subtitle'
      ? '<textarea data-copy="subtitle" maxlength="120" rows="3">' + escape(copy[key]) + '</textarea>'
      : '<input data-copy="' + key + '" maxlength="48" placeholder="' + escape(placeholder) + '" value="' + escape(copy[key]) + '" />';
    const values = key === 'recipient' || key === 'signature' ? nameSuggestions(settings.locale, key)
      : copyPresets.slice(0, 3).map(preset => preset[settings.locale][key === 'title' ? 0 : key === 'subtitle' ? 1 : 2]);
    const suggestions = '<div class="suggestions">' + [...new Set(values)].map(value =>
      '<button type="button" data-suggestion="' + escape(value) + '" data-field="' + key + '">' + escape(value) + '</button>').join('') + '</div>';
    return '<div class="copy-field"><label class="field-label">' + l(key === 'title' || key === 'edition' || key === 'subtitle' ? 'copyFields' : key) +
      (key === 'title' || key === 'edition' || key === 'subtitle' ? ' · ' + (settings.locale === 'zh'
        ? { title: '主标题', edition: '日期 / 小标题', subtitle: '祝福文字' }[key]
        : { title: 'Title', edition: 'Date / eyebrow', subtitle: 'Greeting' }[key]) : '') + input + '</label>' + suggestions + '</div>';
  }).join('');
  return section(l('presets'), '<div class="choice-grid preset-grid">' + copyPresets.map(preset =>
    button('data-copy-preset', preset.id, preset.name[settings.locale], copy.preset === preset.id)).join('') +
    '</div>') +
    section(l('names'), '<p class="panel-hint">' + l('nameHint') + '</p><div class="copy-fields">' + fields(['recipient', 'signature']) + '</div>') +
    section(l('copyFields'), '<div class="copy-fields">' + fields(['title', 'edition', 'subtitle']) + '</div>');
}
