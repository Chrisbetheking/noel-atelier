import { randomGenerator } from './math';

export const sampleNames = [
  { zh: '暮色雪峰', en: 'Alpine dusk' },
  { zh: '月照湖畔', en: 'Moonlit lake' },
  { zh: '极光山谷', en: 'Aurora valley' },
  { zh: '林间小屋', en: 'Forest cabin' },
  { zh: '金色日出', en: 'Golden sunrise' },
  { zh: '星夜松林', en: 'Starlit pines' },
  { zh: '冰原远山', en: 'Glacial peaks' },
];

const themes = [
  ['#17172d','#9b6479','#f0bc9e','#555271','#333954','#1e2941','#101a2d'],
  ['#101b35','#465779','#d5afbf','#585b80','#303f62','#213450','#12243c'],
  ['#102639','#34817d','#95d8b8','#375d71','#26465b','#183b48','#102a36'],
  ['#201a2a','#78546a','#df9987','#625064','#493c50','#2c3042','#192437'],
  ['#462b40','#cf756d','#ffd2a0','#a2646a','#77506a','#4b415c','#30324b'],
  ['#10172c','#3e466b','#a886a7','#545575','#343b59','#252e48','#172439'],
  ['#18334b','#6190a6','#c6e6df','#668399','#47667e','#2b4d66','#19354c'],
];

/** Original landscape studies, painted locally at the same resolution as the photo cards. */
export function makeArtwork(index: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  const random = randomGenerator(701 + index * 137);
  const colors = themes[index % themes.length];
  const sky = ctx.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, colors[0]);
  sky.addColorStop(.62, colors[1]);
  sky.addColorStop(1, colors[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 640);

  const sunX = 120 + random() * 280;
  const sunY = 110 + random() * 95;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, '#fff1d780');
  glow.addColorStop(.35, '#fbd7bd28');
  glow.addColorStop(1, '#fbd7bd00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 420);
  ctx.fillStyle = index === 1 || index === 5 ? '#f4dfd5' : '#ffe2bc';
  ctx.beginPath();
  ctx.arc(sunX, sunY, index === 5 ? 24 : 35, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 230; i++) {
    ctx.fillStyle = `rgba(255,241,219,${.12 + random() * .65})`;
    const r = .25 + random() * 1.2;
    ctx.beginPath();
    ctx.arc(random() * 512, random() * 275, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let layer = 0; layer < 4; layer++) {
    const base = 290 + layer * 48;
    const amplitude = 64 - layer * 7;
    const ridge = (x: number) => base
      + Math.sin(x * .015 + layer * 3.7 + index) * amplitude * .56
      + Math.sin(x * .031 + layer * 1.9) * amplitude * .30
      + Math.sin(x * .069 + layer * 4.3) * amplitude * .14;
    ctx.beginPath();
    ctx.moveTo(0, 640);
    for (let x = 0; x <= 516; x += 4) ctx.lineTo(x, ridge(x));
    ctx.lineTo(512, 640);
    ctx.closePath();
    ctx.fillStyle = colors[3 + layer];
    ctx.fill();
    if (layer < 3) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 4) {
        const y = ridge(x) + 3 + random() * (15 - layer * 3);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = 512; x >= 0; x -= 4) ctx.lineTo(x, ridge(x) + 2);
      ctx.closePath();
      ctx.fillStyle = `rgba(239,219,213,${.42 - layer * .09})`;
      ctx.fill();
    }
  }

  // Horizontal glints give the foreground the appearance of still water.
  for (let i = 0; i < 1700; i++) {
    const y = 490 + random() * 150;
    const x = random() * 512;
    const nearSun = Math.max(0, 1 - Math.abs(x - sunX) / 105);
    ctx.strokeStyle = `rgba(239,202,191,${random() * (.11 + nearSun * .24)})`;
    ctx.lineWidth = .5 + random() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2 + random() * (5 + nearSun * 24), y);
    ctx.stroke();
  }

  const pine = (x: number, y: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x - h * .025, y - h * .28, h * .05, h * .32);
    for (let k = 0; k < 5; k++) {
      const top = y - h + k * h * .15;
      const width = h * (.10 + k * .036);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x - width, top + h * .32);
      ctx.lineTo(x + width, top + h * .32);
      ctx.closePath();
      ctx.fill();
    }
  };
  for (let i = 0; i < 33; i++) {
    const x = random() < .5 ? random() * 100 : 412 + random() * 100;
    const y = 505 + random() * 85;
    pine(x, y, 24 + random() * 64, colors[6]);
  }
  if (index === 3) {
    ctx.fillStyle = '#302534';
    ctx.fillRect(238, 458, 49, 32);
    ctx.beginPath(); ctx.moveTo(231, 459); ctx.lineTo(261, 437); ctx.lineTo(294, 459); ctx.fill();
    ctx.fillStyle = '#ffcc87';
    ctx.fillRect(246, 468, 8, 9); ctx.fillRect(268, 468, 8, 9);
  }

  // A fine, deterministic print grain keeps the sample cards tactile.
  for (let i = 0; i < 22000; i++) {
    ctx.fillStyle = random() < .5 ? '#fff4e00c' : '#10112110';
    ctx.fillRect(random() * 512, random() * 640, 1, 1);
  }
  return canvas;
}
