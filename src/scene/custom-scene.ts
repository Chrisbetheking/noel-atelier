import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { randomGenerator } from '../lib/math';
import { faces, type Face, type FaceDesign, type Ornament, type Tone, type TreeType, type Topper } from '../lib/customization';

const TAU = Math.PI * 2;
const radiusAt = (radius: number, t: number) => radius * Math.pow(Math.max(.003, 1 - t), .83);

function starShape(points: number, inner: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI / 2 + i * Math.PI / points;
    const r = i % 2 ? inner : 1;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (!i) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}
function cutout(points: number, inner: number): THREE.ExtrudeGeometry {
  return new THREE.ExtrudeGeometry(starShape(points, inner), {
    depth: .18, bevelEnabled: true, bevelThickness: .045, bevelSize: .045, bevelSegments: 2, steps: 1,
  }).translate(0, 0, -.09);
}
function snowflake(): THREE.Group {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: .65, roughness: .25 });
  const bar = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = i * TAU / 6;
    const stem = new THREE.Mesh(bar, material);
    stem.scale.set(.105, .94, .12); stem.position.y = .46; arm.add(stem);
    for (const side of [-1, 1]) {
      const twig = new THREE.Mesh(bar, material);
      twig.scale.set(.08, .37, .10); twig.rotation.z = -side * .77;
      twig.position.set(side * .14, .65, 0); arm.add(twig);
    }
    group.add(arm);
  }
  return group;
}

function snowflakeGeometry(): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const rotation = new THREE.Matrix4().makeRotationZ(i * TAU / 6);
    const stem = new THREE.BoxGeometry(.105, .94, .12).translate(0, .46, 0).applyMatrix4(rotation);
    pieces.push(stem);
    for (const side of [-1, 1]) {
      const twig = new THREE.BoxGeometry(.08, .37, .10).rotateZ(-side * .77)
        .translate(side * .14, .65, 0).applyMatrix4(rotation);
      pieces.push(twig);
    }
  }
  const merged = mergeGeometries(pieces)!;
  pieces.forEach(piece => piece.dispose());
  return merged;
}

function radiantStar(): THREE.BufferGeometry {
  const vertices: number[] = [];
  const edge = (i: number) => {
    const angle = Math.PI / 2 + i * Math.PI / 8;
    const radius = i % 2 ? .19 : i % 4 ? .56 : 1;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
  };
  for (let i = 0; i < 16; i++) {
    vertices.push(0, 0, .24, ...edge(i), ...edge(i + 1));
    vertices.push(0, 0, -.18, ...edge(i + 1), ...edge(i));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function makeToppers(): Record<Topper, THREE.Group> {
  const star = new THREE.Group();
  star.add(new THREE.Mesh(radiantStar(), new THREE.MeshStandardMaterial({
    color: '#ffe1a8', emissive: '#be7230', emissiveIntensity: .7, metalness: .5, roughness: .25,
  })));
  const flake = snowflake();
  const bow = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: '#d99aab', metalness: .45, roughness: .28, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(.34, .105, 10, 24), material);
    loop.scale.set(1.15, .70, .8); loop.position.x = side * .36; loop.rotation.z = side * .28; bow.add(loop);
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(.23, .65), material);
    tail.position.set(side * .20, -.37, -.04); tail.rotation.z = side * .37; bow.add(tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.19, 16, 12), material);
  bow.add(knot);
  for (const model of [star, flake, bow]) model.scale.setScalar(.49);
  return { star, snowflake: flake, bow, none: new THREE.Group() };
}

function firSpray(): THREE.BufferGeometry {
  const random = randomGenerator(418);
  const positions: number[] = [], colors: number[] = [];
  const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const triangle = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, shade: number) => {
    positions.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    for (let i = 0; i < 3; i++) colors.push(shade * .94, shade, shade * .96);
  };
  // Folded needles radiate from a slender central shoot.
  for (let step = 0; step < 12; step++) {
    const z = -.94 + step / 12 * 1.84;
    const spread = .42 * Math.sin((step / 12 * .76 + .16) * Math.PI);
    for (const side of [-1, 1]) for (let layer = 0; layer < 3; layer++) {
      const base = point(side * .025, 0, z);
      const tip = point(side * spread * (.78 + random() * .42), (layer - .6) * .14 + random() * .09, z + .22 + random() * .17);
      const mid = base.clone().lerp(tip, .52);
      const ridge = mid.clone().add(point(0, .038, 0));
      const a = mid.clone().add(point(0, 0, -.035));
      const b = mid.clone().add(point(0, 0, .035));
      const shade = .68 + random() * .32;
      triangle(base, a, ridge, shade); triangle(a, tip, ridge, shade);
      triangle(tip, b, ridge, shade); triangle(b, base, ridge, shade);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function makeTreeVariant(type: Exclude<TreeType, 'starlight'>, height: number, radius: number): THREE.Group {
  const group = new THREE.Group();
  const random = randomGenerator(type === 'fir' ? 711 : type === 'snow' ? 712 : 713);
  const dummy = new THREE.Object3D();
  const crystal = type === 'crystal';
  const count = crystal ? 2100 : 850;
  const geometry = crystal ? new THREE.OctahedronGeometry(1, 0) : firSpray();
  const material = new THREE.MeshStandardMaterial({
    color: '#ffffff', vertexColors: !crystal, side: THREE.DoubleSide, flatShading: true, metalness: crystal ? .74 : .12, roughness: crystal ? .20 : .72,
  });
  const branches = new THREE.InstancedMesh(geometry, material, count);
  const shades = crystal ? ['#aecdf4', '#d7e9ff', '#8b9cdb', '#e8d8ff']
    : type === 'snow' ? ['#678b80', '#9aafaa', '#79988b', '#b2c7c0'] : ['#326452', '#467a61', '#638a6c', '#2b5849'];
  for (let i = 0; i < count; i++) {
    const tier = Math.floor(random() * 9);
    const t = (tier + random() * .54) / 9;
    const a = random() * TAU;
    const r = radiusAt(radius, t) * (.25 + random() * .73);
    dummy.position.set(Math.sin(a) * r, .15 + t * height, Math.cos(a) * r);
    if (crystal) {
      const s = .10 + random() * .13;
      dummy.rotation.set(Math.cos(a) * .55, a, -Math.sin(a) * .55);
      dummy.scale.set(s * .65, s * (1.7 + random() * 2), s * .65);
    } else {
      const length = (.25 + random() * .27) * (1 - t * .55);
      dummy.rotation.set(.19 + random() * .20, a, (random() - .5) * .15, 'YXZ');
      dummy.scale.set(length * 1.25, length * .9, length * 1.5);
    }
    dummy.updateMatrix(); branches.setMatrixAt(i, dummy.matrix);
    branches.setColorAt(i, new THREE.Color(shades[Math.floor(random() * shades.length)]));
  }
  group.add(branches);
  if (type === 'snow') {
    const snow = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: '#e4edf3', roughness: .88 }), 420);
    for (let i = 0; i < 420; i++) {
      const t = random() * .95, a = random() * TAU, r = radiusAt(radius, t) * (.38 + random() * .59);
      dummy.position.set(Math.sin(a) * r, .23 + t * height, Math.cos(a) * r);
      dummy.rotation.set(0, a, 0);
      const s = .10 + random() * .12;
      dummy.scale.set(s * .85, s * .24, s * 1.9); dummy.updateMatrix(); snow.setMatrixAt(i, dummy.matrix);
    }
    group.add(snow);
  }
  return group;
}

const toneColors: Record<Exclude<Tone, 'palette'>, string[]> = {
  gold: ['#e9bd79', '#ffe0a0', '#b8844a'], silver: ['#d6e2ed', '#9eb6ce', '#f0f4ff'],
  ruby: ['#a92d49', '#e36370', '#f3a0a7'], evergreen: ['#31765c', '#73ac88', '#a8d1aa'],
};
export function makeFaceDecorations(designs: Record<Face, FaceDesign>, height: number, radius: number, light: string, ribbon: string): THREE.Group {
  const group = new THREE.Group();
  const random = randomGenerator(521);
  const dummy = new THREE.Object3D();
  const geometries: Record<Ornament, THREE.BufferGeometry> = {
    bauble: new THREE.SphereGeometry(1, 16, 12),
    gift: new THREE.BoxGeometry(1, 1, 1),
    star: cutout(5, .43),
    bell: new THREE.LatheGeometry([
      new THREE.Vector2(.12, 1), new THREE.Vector2(.44, .87), new THREE.Vector2(.53, .44),
      new THREE.Vector2(.62, -.22), new THREE.Vector2(.90, -.60), new THREE.Vector2(1, -.70),
      new THREE.Vector2(.91, -.80), new THREE.Vector2(.76, -.70),
    ], 20),
    snowflake: snowflakeGeometry(),
  };
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: .65, roughness: .25, side: THREE.DoubleSide });
  const placements = new Map<Ornament, { matrix: THREE.Matrix4; color: THREE.Color }[]>();
  const bands: THREE.Matrix4[] = [];
  for (const [faceIndex, face] of faces.entries()) {
    const design = designs[face];
    if (!design.ornaments.length) continue;
    const count = { gallery: 5, balanced: 8, festive: 12, minimal: 3 }[design.layout];
    const colors = design.tone === 'palette' ? [light, ribbon, '#e7c3a1', '#bf7395'] : toneColors[design.tone];
    for (let i = 0; i < count; i++) {
      const kind = design.ornaments[i % design.ornaments.length];
      const t = .09 + ((i + .4) / count) * .76;
      const a = faceIndex * Math.PI / 2 + Math.sin(i * 2.399 + faceIndex) * .69;
      const r = radiusAt(radius, t) * 1.045;
      dummy.position.set(Math.sin(a) * r, .18 + t * height, Math.cos(a) * r);
      dummy.rotation.set(0, a, (random() - .5) * .28, 'YXZ');
      const s = .105 + random() * .08;
      if (kind === 'gift') dummy.scale.set(s * 1.55, s * 1.35, s * 1.35);
      else dummy.scale.setScalar(s * (kind === 'star' || kind === 'snowflake' ? 1.25 : 1));
      dummy.updateMatrix();
      const items = placements.get(kind) ?? [];
      items.push({ matrix: dummy.matrix.clone(), color: new THREE.Color(colors[i % colors.length]) });
      placements.set(kind, items);
      if (kind === 'gift') {
        for (const bandScale of [[.20, 1.02, 1.02], [1.02, 1.02, .20]]) {
          dummy.scale.multiply(new THREE.Vector3(...bandScale as [number, number, number]));
          dummy.updateMatrix(); bands.push(dummy.matrix.clone());
          dummy.scale.set(s * 1.55, s * 1.35, s * 1.35);
        }
      }
    }
  }
  for (const [kind, items] of placements) {
    const mesh = new THREE.InstancedMesh(geometries[kind], material, items.length);
    mesh.userData.kind = kind;
    items.forEach((item, i) => { mesh.setMatrixAt(i, item.matrix); mesh.setColorAt(i, item.color); });
    group.add(mesh);
  }
  for (const kind of Object.keys(geometries) as Ornament[]) if (!placements.has(kind)) geometries[kind].dispose();
  if (bands.length) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: ribbon, metalness: .7, roughness: .24 }), bands.length);
    bands.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); group.add(mesh);
  }
  if (!placements.size) material.dispose();
  return group;
}

export function disposeGroup(group: THREE.Group): void {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  group.traverse(object => {
    if (object instanceof THREE.Mesh) {
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    }
  });
  geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
}
