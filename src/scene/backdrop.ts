import { hexRgb, randomGenerator, rgba } from '../lib/math';

/** Cached, resolution-aware sky painting shared by the preview and video renderer. */
export class Backdrop {
  private surface = document.createElement('canvas');
  private key = '';

  paint(ctx: CanvasRenderingContext2D, width: number, height: number, atmosphere: string, light: string): void {
    const key = `${width}x${height}:${atmosphere}:${light}`;
    if (key !== this.key) {
      this.key = key;
      this.surface.width = width;
      this.surface.height = height;
      const c = this.surface.getContext('2d')!;
      const random = randomGenerator(8143);
      const unit = Math.min(width, height);
      const base = c.createLinearGradient(0, 0, width, height);
      base.addColorStop(0, '#100e19');
      base.addColorStop(.52, '#100d17');
      base.addColorStop(1, '#0c0b13');
      c.fillStyle = base;
      c.fillRect(0, 0, width, height);
      const glow = c.createRadialGradient(width * .60, height * .54, 0, width * .60, height * .54, unit * .67);
      glow.addColorStop(0, rgba(atmosphere, .95));
      glow.addColorStop(.47, rgba(atmosphere, .45));
      glow.addColorStop(1, rgba(atmosphere, 0));
      c.fillStyle = glow;
      c.fillRect(0, 0, width, height);

      // Diffuse, overlapping ribbons of light form the distant nebula.
      for (let i = 0; i < 145; i++) {
        const t = random();
        const x = width * (-.12 + t * 1.24);
        const y = height * (.46 + .12 * Math.sin(t * 7.1 + .6) - .19 * t + (random() - .5) * .045);
        const radius = unit * (.035 + random() * .09);
        const mist = c.createRadialGradient(x, y, 0, x, y, radius);
        mist.addColorStop(0, rgba(light, .018 + random() * .018));
        mist.addColorStop(.38, rgba(atmosphere, .11));
        mist.addColorStop(1, rgba(atmosphere, 0));
        c.fillStyle = mist;
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      for (let i = 0; i < Math.round(width * height / 540); i++) {
        const x = random() * width;
        const y = random() * height;
        const r = (.22 + Math.pow(random(), 3) * 1.15) * Math.max(.75, unit / 700);
        c.fillStyle = `rgba(235,224,238,${.12 + random() * .52})`;
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        if (i % 87 === 0) {
          c.strokeStyle = rgba(light, .55);
          c.lineWidth = Math.max(.5, unit / 1500);
          c.beginPath();
          c.moveTo(x - r * 4, y); c.lineTo(x + r * 4, y);
          c.moveTo(x, y - r * 4); c.lineTo(x, y + r * 4); c.stroke();
        }
      }
      const vignette = c.createRadialGradient(width * .54, height * .45, unit * .25, width * .54, height * .45, Math.max(width, height) * .74);
      vignette.addColorStop(0, 'rgba(6,5,10,0)');
      vignette.addColorStop(1, 'rgba(6,5,10,.62)');
      c.fillStyle = vignette;
      c.fillRect(0, 0, width, height);
    }
    ctx.drawImage(this.surface, 0, 0, width, height);
  }
}

export function colorChannels(hex: string): string {
  return hexRgb(hex).join(' ');
}
