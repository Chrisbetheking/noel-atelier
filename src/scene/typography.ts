import type { Locale, SceneCopy } from '../lib/model';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return [];
  const tokens = /\s/.test(text) ? text.split(/\s+/) : Array.from(text);
  const separator = /\s/.test(text) ? ' ' : '';
  const lines: string[] = [];
  let line = '';
  for (const token of tokens) {
    const next = line ? line + separator + token : token;
    if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = token; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function paintCopy(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  copy: SceneCopy, light: string, opacity: number, locale: Locale,
): void {
  if (opacity <= 0) return;
  const portrait = width / height < 1.12;
  const unit = Math.min(width, height);
  const x = portrait ? width / 2 : width * .055;
  const maxWidth = portrait ? width * .86 : width * .315;
  const serif = '"Snell Roundhand", "Apple Chancery", "Baskerville", Georgia, "Songti SC", serif';
  const sans = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  const to = copy.recipient ? (locale === 'zh' ? '致 ' : 'To ') + copy.recipient : '';
  const from = copy.signature ? (locale === 'zh' ? '来自 ' : 'From ') + copy.signature : '';
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.textAlign = portrait ? 'center' : 'left';
  ctx.textBaseline = 'top';
  let scale = 1, titleSize = 0, bodySize = 0, smallSize = 0;
  let titleLines: string[] = [], bodyLines: string[] = [];
  let blockHeight = 0;
  for (let i = 0; i < 8; i++) {
    titleSize = unit * (portrait ? .072 : .079) * scale;
    bodySize = unit * .023 * scale;
    smallSize = unit * .016 * scale;
    ctx.font = 'italic ' + titleSize + 'px ' + serif;
    titleLines = wrap(ctx, copy.title, maxWidth).slice(0, 4);
    ctx.font = bodySize + 'px ' + sans;
    bodyLines = wrap(ctx, copy.subtitle, maxWidth).slice(0, 6);
    blockHeight = titleLines.length * titleSize * 1.10 + bodyLines.length * bodySize * 1.55
      + (copy.edition ? smallSize * 3.2 : smallSize * 1.4)
      + (to ? smallSize * 1.8 : 0) + (from ? smallSize * 2.2 : 0);
    if (blockHeight <= height * (portrait ? .28 : .39)) break;
    scale *= .86;
  }
  let cursor = portrait ? height * .965 - blockHeight : height * .95 - blockHeight;
  if (!portrait) cursor = Math.max(height * .51, Math.min(height * .57, cursor));
  ctx.fillStyle = '#ddcbd7';
  if (to) {
    ctx.font = smallSize + 'px ' + sans;
    ctx.fillText(to, x, cursor, maxWidth); cursor += smallSize * 1.8;
  }
  ctx.font = 'italic ' + titleSize + 'px ' + serif;
  ctx.fillStyle = light; ctx.shadowColor = light; ctx.shadowBlur = unit * .007;
  for (const line of titleLines) {
    ctx.fillText(line, x, cursor, maxWidth); cursor += titleSize * 1.10;
  }
  ctx.shadowBlur = 0;
  if (copy.edition) {
    const ruleY = cursor + smallSize * .65;
    const start = portrait ? x - unit * .035 : x;
    ctx.strokeStyle = light; ctx.globalAlpha = opacity * .58;
    ctx.lineWidth = Math.max(1, unit * .001);
    ctx.beginPath(); ctx.moveTo(start, ruleY); ctx.lineTo(start + unit * .07, ruleY); ctx.stroke();
    ctx.globalAlpha = opacity;
    ctx.font = '500 ' + smallSize + 'px ' + sans; ctx.fillStyle = '#ddcbd7';
    ctx.fillText(copy.edition.toUpperCase(), x, ruleY + smallSize * .7, maxWidth);
    cursor = ruleY + smallSize * 2.5;
  } else cursor += smallSize * 1.4;
  ctx.font = bodySize + 'px ' + sans; ctx.fillStyle = '#d3c5d0';
  for (const line of bodyLines) {
    ctx.fillText(line, x, cursor, maxWidth); cursor += bodySize * 1.55;
  }
  if (from) {
    ctx.font = 'italic ' + smallSize + 'px ' + serif; ctx.fillStyle = light;
    ctx.fillText(from, x, cursor + smallSize * .7, maxWidth);
  }
  ctx.restore();
}
