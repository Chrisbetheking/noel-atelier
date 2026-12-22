import type { TreeType } from '../lib/customization';

export function treeArt(type: TreeType): string {
  const colors = {
    starlight: ['#f7c8de', '#ac7397', '#ebadcb'], fir: ['#b6e4c4', '#39745c', '#82ba95'],
    snow: ['#e9f4ff', '#6d9296', '#b9d3d6'], crystal: ['#e1ddff', '#737bc2', '#adafff'],
  }[type];
  const id = 'tree-' + type;
  let detail = '';
  for (let tier = 0; tier < 6; tier++) {
    const y = 18 + tier * 8, half = 3 + tier * 3.3;
    detail += '<path d="M' + (36 - half) + ' ' + (y + 8) + ' Q36 ' + (y + 3) + ' ' + (36 + half) + ' ' + (y + 8) + ' L36 ' + (y - 8) + 'Z" fill="url(#' + id + ')" opacity=".88"/>';
    if (type === 'crystal') {
      for (let j = -2; j <= 2; j++) {
        const x = 36 + j * half / 2.7;
        detail += '<path d="m' + x + ' ' + (y - 3) + ' 2 5 -2 5 -2 -5Z" fill="' + colors[0] + '" opacity=".8"/>';
      }
    } else {
      for (let j = -3; j <= 3; j++) {
        const x = 36 + j * half / 3.7;
        detail += '<circle cx="' + x + '" cy="' + (y + 5 + Math.abs(j) * .5) + '" r="' + (type === 'starlight' ? '.8' : '.6') + '" fill="' + colors[0] + '"/>';
      }
      if (type === 'snow') detail += '<path d="M' + (36 - half) + ' ' + (y + 7) + ' Q36 ' + (y + 2) + ' ' + (36 + half) + ' ' + (y + 7) + '" stroke="#edf6ff" stroke-width="1.5" fill="none"/>';
    }
  }
  return '<svg viewBox="0 0 72 76" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + colors[0] + '"/><stop offset=".5" stop-color="' + colors[2] + '"/><stop offset="1" stop-color="' + colors[1] + '"/></linearGradient></defs><ellipse cx="36" cy="70" rx="25" ry="3" fill="' + colors[1] + '" opacity=".26"/><path d="M34 63h4v6h-4z" fill="' + colors[1] + '"/>' + detail + '<path d="m36 2 1.4 4.4L42 8l-4.6 1.4L36 14l-1.4-4.6L30 8l4.6-1.6Z" fill="' + colors[0] + '"/></svg>';
}
