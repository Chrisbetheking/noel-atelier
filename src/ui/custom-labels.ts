import type { Locale } from '../lib/model';

const labels = {
  tree: ['树型', 'Tree'], decor: ['布置', 'Decor'],
  treeHeading: ['选择圣诞树', 'Tree collection'], treeHint: ['每种树型都有独立的枝叶与光影效果。', 'Each tree has its own foliage and lighting.'],
  starlight: ['星光粒子', 'Starlight'], fir: ['森林冷杉', 'Forest fir'], snow: ['雪覆松林', 'Snowy fir'], crystal: ['水晶幻树', 'Crystal'],
  topper: ['树顶装饰', 'Tree topper'], star: ['星星', 'Star'], snowflake: ['雪花', 'Snowflake'], bow: ['蝴蝶结', 'Bow'], none: ['无', 'None'],
  faceHeading: ['四面布置', 'Four sides'], faceHint: ['选择一面即可转向预览。每一面可独立布置。', 'Select a side to preview and edit it independently.'],
  front: ['正面', 'Front'], right: ['右侧', 'Right'], back: ['背面', 'Back'], left: ['左侧', 'Left'],
  layout: ['布置方式', 'Arrangement'], gallery: ['相片画廊', 'Photo gallery'], balanced: ['均衡点缀', 'Balanced'], festive: ['热闹满饰', 'Festive'], minimal: ['简约留白', 'Minimal'],
  ornamentSelect: ['选择装饰物', 'Ornaments'], bauble: ['彩球', 'Baubles'], gift: ['礼盒', 'Gifts'], bell: ['铃铛', 'Bells'],
  tone: ['装饰配色', 'Ornament colors'], palette: ['跟随色系', 'Match palette'], gold: ['暖金', 'Gold'], silver: ['银白', 'Silver'], ruby: ['宝石红', 'Ruby'], evergreen: ['松绿', 'Evergreen'],
  facePhoto: ['本面相片', 'Photos on this side'], auto: ['自动分配', 'Automatic'], manual: ['手动选择', 'Manual'], facePhotoHint: ['从图库已选相片中为这一面挑选，最多 7 张。', 'Choose up to 7 photos from the selected library.'],
  maxSidePhotos: ['每面最多选择 7 张相片。', 'Choose up to 7 photos per side.'],
  openPhotos: ['前往相片图库', 'Open photo library'], allSides: ['将本面布置应用到全部四面', 'Apply this design to all sides'],
  presets: ['祝福模板', 'Greeting templates'], customCopy: ['自定义', 'Custom'], names: ['称呼与署名', 'Names and signature'],
  recipient: ['收件人 / 称呼', 'Recipient / salutation'], signature: ['送出人 / 署名', 'Sender / signature'],
  recipientHint: ['例如：小林、亲爱的朋友', 'e.g. Alex, dear friend'], signatureHint: ['例如：小王、全体同事', 'e.g. Sam, the team'],
  copyFields: ['画面文案', 'Card text'], nameHint: ['点选常用称呼，或输入自己的名字。留空即可隐藏。', 'Choose a suggestion or enter a name. Leave blank to hide it.'],
} as const;
export type CustomLabel = keyof typeof labels;
export function customLabel(locale: Locale, key: CustomLabel): string {
  return labels[key][locale === 'zh' ? 0 : 1];
}
export function nameSuggestions(locale: Locale, field: 'recipient' | 'signature'): string[] {
  if (locale === 'zh') return field === 'recipient' ? ['亲爱的朋友', '家人们', '亲爱的你', '团队'] : ['你的朋友', '我们一家', '全体同事'];
  return field === 'recipient' ? ['Dear friend', 'Family', 'My love', 'The team'] : ['Your friend', 'Our family', 'The team'];
}
