import type { SceneCopy } from '../lib/model';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return [];
  const tokens = /\s/.test(text) ? text.split(/\s+/) : Array.from(text);
  const separator = /\s/.test(text) ? ' ' : '';
  const lines: string[] = [];
  let line = '';
  for (const token of tokens) {
    const next = line ? line + separator + token : token;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line); line = token;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function paintCopy(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  copy: SceneCopy, light: string, opacity: number,
): void {
  if (opacity <= 0) return;
  const portrait = width / height < 1.12;
  const unit = Math.min(width, height);
  const x = portrait ? width / 2 : width * .055;
  const maxWidth = portrait ? width * .86 : width * .315;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.textAlign = portrait ? 'center' : 'left';
  ctx.textBaseline = 'top';
  const titleSize = unit * (portrait ? .072 : .079);
  const subtitleSize = Math.max(unit * .023, 11 * width / 1000);
  ctx.font = `italic ${titleSize}px "Snell Roundhand", "Apple Chancery", "Baskerville", Georgia, "Songti SC", serif`;
  const titleLines = wrap(ctx, copy.title, maxWidth).slice(0, 3);
  const titleHeight = titleLines.length * titleSize * 1.10;
  ctx.font = `${subtitleSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
  const subtitleLines = wrap(ctx, copy.subtitle, maxWidth).slice(0, 3);
  const blockHeight = titleHeight + unit * (copy.edition ? .063 : .025) + subtitleLines.length * subtitleSize * 1.7;
  const y = portrait ? Math.min(height * .815, height * .965 - blockHeight) : height * .57;
  ctx.font = `italic ${titleSize}px "Snell Roundhand", "Apple Chancery", "Baskerville", Georgia, "Songti SC", serif`;
  ctx.fillStyle = light;
  ctx.shadowColor = light;
  ctx.shadowBlur = unit * .007;
  let cursor = y;
  for (const line of titleLines) {
    ctx.fillText(line, x, cursor, maxWidth);
    cursor += titleSize * 1.10;
  }
  ctx.shadowBlur = 0;
  if (copy.edition) {
    const ruleY = cursor + unit * .016;
    ctx.strokeStyle = light;
    ctx.globalAlpha = opacity * .58;
    ctx.lineWidth = Math.max(1, unit * .001);
    const start = portrait ? x - unit * .035 : x;
    ctx.beginPath(); ctx.moveTo(start, ruleY); ctx.lineTo(start + unit * .07, ruleY); ctx.stroke();
    ctx.globalAlpha = opacity;
    ctx.font = `500 ${unit * .014}px system-ui, sans-serif`;
    ctx.fillStyle = '#ddcbd7';
    ctx.fillText(copy.edition.toUpperCase(), x, ruleY + unit * .02, maxWidth);
    cursor = ruleY + unit * .047;
  } else cursor += unit * .025;
  ctx.font = `${subtitleSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
  ctx.fillStyle = '#d3c5d0';
  for (const line of subtitleLines) {
    ctx.fillText(line, x, cursor, maxWidth);
    cursor += subtitleSize * 1.7;
  }
  ctx.restore();
}
