import * as THREE from 'three';
import { randomGenerator } from '../lib/math';

/** Tapered, folded needles follow curved radial branches in seven canopy layers. */
export function pineNeedles(height: number, radius: number, tiers: number): THREE.BufferGeometry {
  const random = randomGenerator(314159);
  const vertices: number[] = [], colors: number[] = [];
  const point = (r: number, a: number, y: number) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  const triangle = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, shade: number) => {
    vertices.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 0; i < 3; i++) colors.push(shade, shade * .94, shade * .89);
  };
  for (let tier = 0; tier < tiers; tier++) {
    const r = radius * Math.pow(1 - tier / tiers, .83);
    const branches = Math.round(26 - tier * 1.8);
    for (let branch = 0; branch < branches; branch++) {
      const az = branch / branches * Math.PI * 2 + tier * 1.71 + random() * .06;
      for (let step = 1; step <= 17; step++) {
        const u = step / 17;
        const a = az + (1 - u) * .25;
        const y = .18 + tier * height / tiers + (1 - u) * height / tiers * 1.12 - Math.sin(u * Math.PI) * .10;
        const base = point(r * (.24 + .76 * u), a, y);
        for (const side of [-1, 1]) {
          const direction = a + side * (.62 + random() * .60);
          const length = (.10 + random() * .13) * (.72 + r / radius * .28);
          const tip = base.clone().add(point(length, direction, .025 + random() * .07));
          const across = point(.008 + random() * .006, direction + Math.PI / 2, 0);
          const left = base.clone().add(across), right = base.clone().sub(across);
          const ridge = base.clone().lerp(tip, .40); ridge.y += .012;
          const shade = .52 + random() * .48;
          triangle(left, ridge, tip, shade); triangle(ridge, right, tip, shade);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
