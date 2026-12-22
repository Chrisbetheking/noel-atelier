import * as THREE from 'three';
import { clamp, randomGenerator, smoothstep } from '../lib/math';
import type { PhotoRecord, SceneSettings } from '../lib/model';
import { Backdrop } from './backdrop';
import { paintCopy } from './typography';
import { pineNeedles } from './needles';
import { makeFaceDecorations, makeToppers, makeTreeVariant, disposeGroup } from './custom-scene';
import { faces, facePhotos, type Face, type TreeType, type Topper, type FaceDesign } from '../lib/customization';

const HEIGHT = 8.25;
const RADIUS = 3.05;
const TAU = Math.PI * 2;
const TIERS = 7;

type Card = {
  id: string;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  image: HTMLImageElement;
  roll: number;
  angle: number;
};

function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(.08, 'rgba(255,255,255,.9)');
  g.addColorStop(.22, 'rgba(255,255,255,.35)');
  g.addColorStop(.55, 'rgba(255,255,255,.06)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function makePoints(): THREE.BufferGeometry {
  const random = randomGenerator(122525);
  const range = (a: number, b: number) => a + random() * (b - a);
  const positions: number[] = [], sizes: number[] = [], kinds: number[] = [], phases: number[] = [];
  const add = (x: number, y: number, z: number, size: number, kind: number) => {
    positions.push(x, y, z); sizes.push(size); kinds.push(kind); phases.push(random() * TAU);
  };
  const radius = (t: number) => RADIUS * Math.pow(Math.max(.003, 1 - t), .83);

  // The translucent skirts and their radiating sprays are separate populations.
  for (let i = 0; i < 125000; i++) {
    const t = 1 - Math.pow(1 - random(), .62);
    const tier = Math.min(TIERS - 1, Math.floor(t * TIERS));
    const f = t * TIERS - tier;
    const a = random() * TAU;
    const scallop = .07 * Math.cos(a * 7 + tier * 1.8) + .025 * Math.cos(a * 11 - tier);
    const skirt = 1 - .28 * smoothstep(.03, .98, f);
    const r = radius(t) * skirt * (1 + scallop) * (random() < .75 ? range(.87, 1.02) : range(.56, .91));
    const y = .18 + t * HEIGHT - (1 - f) * Math.pow(Math.max(0, Math.cos(a * 7 + tier * 1.8)), 3) * radius(t) * .055 + range(-.055, .055);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    add(x, y, z, range(.75, 1.7), random() < .009 ? 4 : 0);
    if (i % 28 === 0) add(x, y, z, range(9, 19), 5);
  }
  for (let tier = 0; tier < TIERS; tier++) {
    const r = radius(tier / TIERS);
    const count = Math.round(25 - tier * 1.6);
    for (let branch = 0; branch < count; branch++) {
      const az = branch / count * TAU + tier * 1.71 + range(-.06, .06);
      for (let k = 0; k < 260; k++) {
        const u = Math.pow(random(), .65);
        const a = az + range(-1, 1) * (.045 + .11 * u);
        const rr = r * u * range(.92, 1.035);
        const y = .18 + tier * HEIGHT / TIERS + (1 - u) * HEIGHT / TIERS * 1.12 - Math.sin(u * Math.PI) * .09 + range(-.07, .07);
        add(Math.cos(a) * rr, y, Math.sin(a) * rr, range(.85, 1.8), random() < .009 ? 4 : 0);
      }
    }
  }
  for (let i = 0; i < 17000; i++) {
    const t = random(), a = t * TAU * 4.15 + .3;
    const r = radius(t * .975) * (1.018 + range(-.018, .035));
    add(Math.cos(a) * r, .25 + t * HEIGHT + range(-.085, .085), Math.sin(a) * r, range(1, 2.2), 1);
    if (i % 12 === 0) add(Math.cos(a) * r, .25 + t * HEIGHT, Math.sin(a) * r, range(12, 25), 6);
  }
  for (let i = 0; i < 28000; i++) {
    const a = random() * TAU;
    const ring = Math.floor(random() * 3);
    const r = random() < .40 ? Math.pow(random(), .7) * RADIUS * 1.12 : RADIUS * (1.05 + ring * .24) + range(-.09, .09);
    add(Math.cos(a) * r, range(-.025, .035), Math.sin(a) * r, range(.65, 1.45), random() < .004 ? 4 : 2);
  }
  for (let i = 0; i < 1250; i++) {
    add(range(-12, 12), range(-1.8, 12), range(-9, 5), range(1, 3.5), random() < .04 ? 4 : 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  geometry.setAttribute('aKind', new THREE.Float32BufferAttribute(kinds, 1));
  geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  return geometry;
}

function makeFibers(): THREE.BufferGeometry {
  const random = randomGenerator(1912);
  const positions: number[] = [];
  const radius = (t: number) => RADIUS * Math.pow(Math.max(.01, 1 - t), .83);
  // Curved silk-like sprays follow each skirt without converging on its centre.
  for (let tier = 0; tier < TIERS; tier++) {
    const count = 31 - tier * 2;
    for (let b = 0; b < count; b++) {
      const az = b / count * TAU + tier * 1.71;
      for (let strand = 0; strand < 8; strand++) {
        const spread = (random() - .5) * .22;
        const radial = .90 + random() * .13;
        const sweep = .85 + random() * .65;
        let previous: number[] | null = null;
        for (let k = 0; k <= 17; k++) {
          const u = k / 17;
          const a = az + (1 - u) * sweep + spread * u + Math.sin(u * 5 + strand) * .025;
          const r = radius(tier / TIERS) * (.26 + .74 * u) * radial;
          const y = .18 + tier * HEIGHT / TIERS + (1 - u) * HEIGHT / TIERS * 1.12 - Math.sin(u * Math.PI) * .12;
          const point = [Math.cos(a) * r, y + (random() - .5) * .024, Math.sin(a) * r];
          if (previous) positions.push(...previous, ...point);
          previous = point;
        }
      }
    }
  }
  // Long, interleaved strands add a gentle twist across the whole canopy.
  for (let strand = 0; strand < 65; strand++) {
    let previous: number[] | null = null;
    const phase = strand / 65 * TAU;
    for (let k = 0; k <= 130; k++) {
      const t = k / 130 * .98;
      const a = phase + t * TAU * 2.1;
      const r = radius(t) * (.82 + Math.sin(phase * 7 + t * 24) * .065);
      const point = [Math.cos(a) * r, .18 + t * HEIGHT + Math.sin(phase * 3 + t * 32) * .06, Math.sin(a) * r];
      if (previous) positions.push(...previous, ...point);
      previous = point;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function makeRibbon(): THREE.BufferGeometry {
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  const segments = 900, across = 4;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, a = t * TAU * 4.15 + .3;
    const r = RADIUS * Math.pow(Math.max(.008, 1 - t * .975), .83) * 1.025;
    for (let j = 0; j <= across; j++) {
      const v = j / across, offset = (v - .5) * .085;
      const curl = Math.sin(a * 1.6) * offset * .32;
      positions.push(Math.cos(a) * (r + curl), .25 + t * HEIGHT + offset, Math.sin(a) * (r + curl));
      uvs.push(t, v);
      if (i < segments && j < across) {
        const n = i * (across + 1) + j;
        indices.push(n, n + across + 1, n + 1, n + 1, n + across + 1, n + across + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}



function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Image could not be decoded'));
    image.src = url;
  });
}

function cardTexture(image: HTMLImageElement): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320; canvas.height = 392;
  const ctx = canvas.getContext('2d')!;
  const border = ctx.createLinearGradient(0, 0, 320, 392);
  border.addColorStop(0, '#f2dec3'); border.addColorStop(.48, '#d2a986'); border.addColorStop(1, '#f1dbc1');
  ctx.fillStyle = border; ctx.fillRect(0, 0, 320, 392);
  ctx.fillStyle = '#f5e8d8'; ctx.fillRect(5, 5, 310, 382);
  const x = 14, y = 14, w = 292, h = 326;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const iw = image.naturalWidth * scale, ih = image.naturalHeight * scale;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); ctx.restore();
  ctx.fillStyle = '#927a6b'; ctx.font = 'italic 14px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('Winter album', 160, 372);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class TreeScene {
  private readonly sky = new Backdrop();
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  private readonly tree = new THREE.Group();
  private readonly decorations = new THREE.Group();
  private readonly photoGroup = new THREE.Group();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointMaterial: THREE.ShaderMaterial;
  private readonly fiberMaterial: THREE.LineBasicMaterial;
  private readonly needleMaterial: THREE.MeshStandardMaterial;
  private readonly ribbonMaterial: THREE.ShaderMaterial;
  private readonly ribbon: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly star: THREE.Group;
  private readonly topperModels: Record<Topper, THREE.Group>;
  private readonly originalCanopy = new THREE.Group();
  private readonly variants = new Map<Exclude<TreeType, 'starlight'>, THREE.Group>();
  private ornamentSignature = '';
  private loadedPhotos = new Map<string, HTMLImageElement>();
  private readonly ribbonBase: Float32Array;
  private ribbonWidth = 55;
  private readonly renderer: THREE.WebGLRenderer | null;
  private cards: Card[] = [];
  private photoVersion = 0;
  private readonly imageCache = new Map<string, Promise<HTMLImageElement>>();
  private readonly glow: THREE.CanvasTexture;
  private readonly key: THREE.DirectionalLight;
  private yaw = 0;
  private pitch = 0;
  private zoom = 1;
  private lastWidth = 0;
  private lastHeight = 0;
  private fallbackPoints = makePoints();
  private fallbackCanvas = document.createElement('canvas');

  constructor() {
    try {
      this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(1);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      this.renderer = null;
    }
    this.scene.add(this.tree);
    this.tree.add(this.decorations, this.photoGroup);
    this.glow = glowTexture();

    this.pointMaterial = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uLight: { value: new THREE.Color('#f8c8dc') }, uRibbon: { value: new THREE.Color('#e7b98c') },
        uTime: { value: 0 }, uReveal: { value: 1 }, uDensity: { value: .75 }, uScale: { value: 1 }, uCanopy: { value: 1 },
      },
      vertexShader: `
        attribute float aSize; attribute float aKind; attribute float aPhase;
        uniform float uTime, uReveal, uDensity, uScale, uCanopy;
        uniform vec3 uLight, uRibbon;
        varying vec3 vColor; varying float vAlpha, vKind;
        void main() {
          vec3 p = position;
          float alpha = 1.;
          if (aKind < .5 || (aKind > 3.5 && aKind < 5.5)) {
            float h = clamp(p.y / 8.5, 0., 1.);
            float g = smoothstep(h * .65, h * .65 + .35, uReveal);
            p.y *= g;
            p.xz *= mix(1.20, 1., g);
            alpha = g * (1. - smoothstep(uDensity * 6.283 - .15, uDensity * 6.283 + .15, aPhase));
            if (aKind > 4.5) alpha *= .15;
            alpha *= uCanopy;
          } else if (aKind < 1.5 || aKind > 5.5) {
            float h = clamp((p.y - .25) / 8.25, 0., 1.);
            alpha = (1. - smoothstep(uReveal - .025, uReveal + .025, h)) * smoothstep(0., .04, uReveal);
            if (aKind > 5.5) alpha *= .12;
          } else if (aKind < 2.5) {
            alpha = smoothstep(.30, .85, uReveal) * .75;
          } else {
            p.y = mod(p.y + 1.8 - uTime * (.065 + fract(aPhase) * .045), 13.8) - 1.8;
            p.x += sin(uTime * .3 + aPhase) * .16;
            alpha = .38;
          }
          float twinkle = .72 + .28 * sin(uTime * (1.2 + fract(aPhase) * 1.3) + aPhase * 7.);
          vec3 light = mix(uLight, vec3(1.), .035 + fract(aPhase * 4.) * .16);
          vColor = (aKind < 1.5 || aKind > 4.5) ? (aKind > .5 && aKind < 1.5 || aKind > 5.5 ? uRibbon : light) : light;
          vAlpha = alpha * twinkle * (.34 + fract(aPhase * 9.) * .44);
          vKind = aKind;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uScale * (17. / -mv.z), 1., 88.);
        }`,
      fragmentShader: `
        varying vec3 vColor; varying float vAlpha, vKind;
        void main() {
          vec2 p = gl_PointCoord * 2. - 1.;
          float r = length(p);
          if (r > 1.) discard;
          float a = 1. - smoothstep(.14, 1., r);
          if (vKind > 3.5 && vKind < 4.5) {
            float cross = exp(-abs(p.x) * 24. - abs(p.y) * 3.5) + exp(-abs(p.y) * 24. - abs(p.x) * 3.5);
            a = exp(-r*r*15.) + cross * .68;
          } else if (vKind > 4.5) a = exp(-r*r*4.5) * .85;
          gl_FragColor = vec4(vColor, min(1., a) * vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.tree.add(new THREE.Points(this.fallbackPoints, this.pointMaterial));

    this.fiberMaterial = new THREE.LineBasicMaterial({
      color: '#f8c8dc', transparent: true, opacity: .065, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.originalCanopy.add(new THREE.LineSegments(makeFibers(), this.fiberMaterial));
    this.needleMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true, transparent: true, opacity: .38, depthWrite: false,
      side: THREE.DoubleSide, roughness: .60, metalness: .18,
    });
    this.originalCanopy.add(new THREE.Mesh(pineNeedles(HEIGHT, RADIUS, TIERS), this.needleMaterial));
    this.tree.add(this.originalCanopy);
    this.ribbonMaterial = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#e7b98c') } },
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float across = sin(vUv.y * 3.14159);
          float sheen = .5 + .5 * sin(vUv.x * 73. + vUv.y * 2.);
          float weave = .96 + .04 * sin(vUv.x * 1800.);
          vec3 satin = mix(uColor * .64, mix(uColor, vec3(1.), .25), .30 + across * .36 + sheen * .25);
          float edge = smoothstep(0., .13, vUv.y) * smoothstep(0., .13, 1. - vUv.y);
          gl_FragColor = vec4(satin * weave, .42 + edge * .36);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.ribbon = new THREE.Mesh(makeRibbon(), this.ribbonMaterial);
    this.ribbonBase = new Float32Array(this.ribbon.geometry.getAttribute('position').array);
    this.ribbon.renderOrder = 2;
    this.tree.add(this.ribbon);

    this.scene.add(new THREE.HemisphereLight(0xffdbea, 0x9d849f, 2.1));
    this.key = new THREE.DirectionalLight(0xffe3cc, 3.2);
    this.key.position.set(4, 9, 7); this.scene.add(this.key);
    const rim = new THREE.DirectionalLight(0xd2c6ff, 1.7);
    rim.position.set(-5, 7, -4); this.scene.add(rim);
    const local = new THREE.PointLight(0xffb8da, 26, 11, 2);
    local.position.set(0, 2, 2); this.scene.add(local);

    this.star = new THREE.Group();
    this.star.position.y = HEIGHT + .58;
    this.topperModels = makeToppers();
    this.star.add(...Object.values(this.topperModels));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glow, color: '#ffd6ac', blending: THREE.AdditiveBlending, transparent: true, opacity: .85, depthWrite: false,
    }));
    halo.scale.set(2, 2, 1); this.star.add(halo);
    this.tree.add(this.star);

  }

  get accelerated(): boolean { return !!this.renderer; }

  private updateDesign(settings: SceneSettings): void {
    const type = settings.treeType;
    this.originalCanopy.visible = type === 'starlight';
    if (type !== 'starlight' && !this.variants.has(type)) {
      const variant = makeTreeVariant(type, HEIGHT, RADIUS);
      this.variants.set(type, variant); this.tree.add(variant);
    }
    for (const [key, group] of this.variants) group.visible = key === type;
    this.pointMaterial.uniforms.uCanopy.value = type === 'starlight' ? 1 : .10;
    for (const [key, model] of Object.entries(this.topperModels)) model.visible = key === settings.topper;
    const signature = JSON.stringify([settings.faces, settings.light, settings.ribbon]);
    if (signature !== this.ornamentSignature) {
      this.ornamentSignature = signature;
      for (const child of [...this.decorations.children]) {
        this.decorations.remove(child);
        if (child instanceof THREE.Group) disposeGroup(child);
      }
      this.decorations.add(makeFaceDecorations(settings.faces, HEIGHT, RADIUS, settings.light, settings.ribbon));
    }
  }

  resetCamera(): void { this.yaw = 0; this.pitch = 0; this.zoom = 1; }
  orbit(dx: number, dy: number): void {
    this.yaw += dx * .007;
    this.pitch = clamp(this.pitch + dy * .004, -.32, .32);
  }
  magnify(delta: number): void { this.zoom = clamp(this.zoom * Math.exp(delta * .001), .75, 1.45); }

  async setPhotos(photos: PhotoRecord[], designs: Record<Face, FaceDesign>): Promise<void> {
    const version = ++this.photoVersion;
    const activeUrls = new Set(photos.map(photo => photo.url));
    for (const url of this.imageCache.keys()) if (!activeUrls.has(url)) this.imageCache.delete(url);
    const images = await Promise.all(photos.map(async photo => {
      let promise = this.imageCache.get(photo.url);
      if (!promise) {
        promise = loadImage(photo.url);
        this.imageCache.set(photo.url, promise);
      }
      try { return { photo, image: await promise }; } catch { return null; }
    }));
    if (version !== this.photoVersion) return;
    this.loadedPhotos = new Map(images.filter(entry => entry !== null).map(entry => [entry.photo.id, entry.image]));
    this.setFacePhotos(designs);
  }

  setFacePhotos(designs: Record<Face, FaceDesign>): void {
    for (const card of this.cards) {
      this.photoGroup.remove(card.mesh);
      card.mesh.geometry.dispose(); card.mesh.material.map?.dispose(); card.mesh.material.dispose();
    }
    this.cards = [];
    const available = [...this.loadedPhotos.keys()];
    for (const [faceIndex, face] of faces.entries()) {
      const ids = facePhotos(face, designs[face], available);
      ids.forEach((id, i) => {
        const image = this.loadedPhotos.get(id);
        if (!image) return;
        const positions = {
          gallery: [[.14, -.45], [.24, .46], [.35, -.17], [.45, .57], [.55, -.51], [.65, .24], [.75, -.20]],
          balanced: [[.18, -.39], [.34, .39], [.51, -.34], [.68, .20]],
          festive: [[.25, -.26], [.54, .27]],
          minimal: [[.38, 0]],
        }[designs[face].layout];
        const slots = ids.length > positions.length
          ? [[.14, -.45], [.24, .46], [.35, -.17], [.45, .57], [.55, -.51], [.65, .24], [.75, -.20]]
          : positions;
        const [t, offset] = slots[i % slots.length];
        const a = faceIndex * Math.PI / 2 + offset;
        const r = RADIUS * Math.pow(1 - t, .83) * 1.065;
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(.75 * (1 - t * .22), .92 * (1 - t * .22)),
          new THREE.MeshBasicMaterial({ map: cardTexture(image), side: THREE.DoubleSide, transparent: true }),
        );
        mesh.position.set(Math.sin(a) * r, .25 + t * HEIGHT, Math.cos(a) * r);
        mesh.renderOrder = 5;
        this.photoGroup.add(mesh);
        this.cards.push({ id, mesh, image, roll: Math.sin(i * 4.2 + faceIndex) * .10, angle: a });
      });
    }
  }

  pickPhoto(x: number, y: number): string | null {
    if (!this.photoGroup.visible) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), this.camera);
    const hits = this.raycaster.intersectObjects(this.cards.filter(card => card.mesh.visible).map(card => card.mesh));
    return hits.length ? this.cards.find(card => card.mesh === hits[0].object)?.id ?? null : null;
  }

  render(target: HTMLCanvasElement, seconds: number, settings: SceneSettings, includeCopy = true, focus: Face | null = null): void {
    const width = target.width, height = target.height;
    if (!width || !height) return;
    const ctx = target.getContext('2d', { alpha: false })!;
    this.sky.paint(ctx, width, height, settings.atmosphere, settings.light);
    const aspect = width / height;
    const portrait = aspect < 1.12;
    const half = Math.tan(THREE.MathUtils.degToRad(19));
    const dist = Math.max((HEIGHT + 2.5) / (2 * half * (portrait ? .78 : .96)), (RADIUS * 2 + 1) / (2 * half * aspect)) * this.zoom;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(0, 4.25 + dist * (.085 + this.pitch), dist);
    this.camera.lookAt(0, 4.25, 0);
    const centerX = portrait ? .5 : .60;
    this.camera.projectionMatrix.elements[8] = -2 * (centerX - .5);
    this.camera.projectionMatrix.elements[9] = portrait ? -.12 : 0;
    this.camera.updateMatrixWorld();

    const t = seconds * (.55 + settings.speed / 100 * .9);
    const reveal = smoothstep(0, 3.35, t);
    const motion = settings.cameraMotion === 'turntable' ? (seconds - 3.5) / 8.5 * TAU
      : settings.cameraMotion === 'drift' ? Math.sin(t * .32) * .48 : 0;
    this.tree.rotation.y = this.yaw + (focus ? -faces.indexOf(focus) * Math.PI / 2 : motion);
    this.updateDesign(settings);
    for (const variant of this.variants.values()) variant.scale.y = Math.max(.001, reveal);
    this.pointMaterial.uniforms.uLight.value.set(settings.light);
    this.pointMaterial.uniforms.uRibbon.value.set(settings.ribbon);
    this.pointMaterial.uniforms.uTime.value = t;
    this.pointMaterial.uniforms.uReveal.value = reveal;
    this.pointMaterial.uniforms.uDensity.value = .32 + settings.density / 100 * .68;
    this.pointMaterial.uniforms.uScale.value = Math.max(.6, height / 700);
    this.needleMaterial.color.set(settings.light);
    this.needleMaterial.opacity = .30 * reveal * (.60 + settings.density / 100 * .50);
    this.fiberMaterial.color.set(settings.light);
    this.fiberMaterial.opacity = .07 * reveal * (.55 + settings.density / 100 * .6);
    this.ribbonMaterial.uniforms.uColor.value.set(settings.ribbon);
    this.ribbon.scale.set(1, 1, 1);
    const ribbonSteps = Math.floor(smoothstep(.03, .83, reveal) * 900);
    this.ribbon.geometry.setDrawRange(0, ribbonSteps * 4 * 6);
    this.ribbon.visible = settings.ribbonWidth > 0 && ribbonSteps > 0;
    if (this.ribbonWidth !== settings.ribbonWidth) {
      this.ribbonWidth = settings.ribbonWidth;
      const positions = this.ribbon.geometry.getAttribute('position') as THREE.BufferAttribute;
      const factor = .20 + settings.ribbonWidth / 55 * .80;
      for (let i = 0; i < positions.count; i++) {
        const row = Math.floor(i / 5), t = row / 900;
        const centerY = .25 + t * HEIGHT;
        const offset = this.ribbonBase[i * 3 + 1] - centerY;
        positions.setY(i, centerY + offset * factor);
      }
      positions.needsUpdate = true;
      this.ribbon.geometry.computeVertexNormals();
    }
    this.star.visible = reveal > .72 && settings.topper !== 'none';
    this.star.scale.setScalar(Math.max(.001, smoothstep(.72, 1, reveal)));
    this.decorations.visible = settings.mode !== 'photos' && reveal > .62;
    this.photoGroup.visible = settings.mode !== 'ornaments' && reveal > .76;
    const inverse = this.tree.quaternion.clone().invert();
    for (const card of this.cards) {
      const normal = new THREE.Vector3(Math.sin(card.angle), 0, Math.cos(card.angle)).applyQuaternion(this.tree.quaternion);
      const facing = normal.z;
      card.mesh.visible = facing > .36;
      card.mesh.material.opacity = smoothstep(.36, .78, facing);
      card.mesh.quaternion.copy(inverse).multiply(this.camera.quaternion)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), card.roll));
    }
    this.tree.updateMatrixWorld(true);

    if (this.renderer) {
      if (width !== this.lastWidth || height !== this.lastHeight) {
        this.renderer.setSize(width, height, false);
        this.lastWidth = width; this.lastHeight = height;
      }
      this.renderer.render(this.scene, this.camera);
      ctx.drawImage(this.renderer.domElement, 0, 0, width, height);
    } else this.paintFallback(ctx, width, height, settings, reveal);
    if (includeCopy) paintCopy(ctx, width, height, settings.copy[settings.locale], settings.light, smoothstep(.35, .90, reveal), settings.locale);
  }

  private paintFallback(ctx: CanvasRenderingContext2D, width: number, height: number, settings: SceneSettings, reveal: number): void {
    // A sampled projection keeps the studio usable on devices without WebGL.
    const attr = this.fallbackPoints.getAttribute('position');
    const kinds = this.fallbackPoints.getAttribute('aKind');
    const vector = new THREE.Vector3();
    const matrix = new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse).multiply(this.tree.matrixWorld);
    const pixel = (x: number, y: number, z: number): [number, number] => {
      vector.set(x, y, z).applyMatrix4(matrix);
      return [(vector.x + 1) * width / 2, (1 - vector.y) * height / 2];
    };
    this.fallbackCanvas.width = width; this.fallbackCanvas.height = height;
    const c = this.fallbackCanvas.getContext('2d')!;
    c.globalCompositeOperation = 'lighter'; c.fillStyle = settings.light;
    c.globalAlpha = .65 * reveal;
    for (let i = 0; i < attr.count; i += 3) {
      if (kinds.getX(i) < .5 && (attr.getY(i) / HEIGHT > reveal || settings.treeType !== 'starlight')) continue;
      const p = pixel(attr.getX(i), attr.getY(i), attr.getZ(i));
      c.fillRect(p[0], p[1], Math.max(1, height / 850), Math.max(1, height / 850));
    }
    c.globalCompositeOperation = 'source-over';
    const transform = new THREE.Matrix4(), position = new THREE.Vector3(), color = new THREE.Color();
    const drawInstances = (mesh: THREE.InstancedMesh, visit: (x: number, y: number, index: number) => void) => {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, transform); position.setFromMatrixPosition(transform);
        if (position.y / HEIGHT > reveal) continue;
        if (mesh.instanceColor) { mesh.getColorAt(i, color); c.fillStyle = color.getStyle(); c.strokeStyle = color.getStyle(); }
        const p = pixel(position.x, position.y, position.z); visit(p[0], p[1], i);
      }
    };
    if (settings.treeType !== 'starlight') {
      c.globalAlpha = .85;
      this.variants.get(settings.treeType)?.traverse(object => {
        if (!(object instanceof THREE.InstancedMesh)) return;
        if (!object.instanceColor) { c.fillStyle = '#dbe9ee'; c.strokeStyle = '#dbe9ee'; }
        drawInstances(object, (x, y, i) => {
          const s = height * .012;
          if (settings.treeType === 'crystal') {
            c.beginPath(); c.moveTo(x, y - s * 1.7); c.lineTo(x + s * .45, y);
            c.lineTo(x, y + s); c.lineTo(x - s * .45, y); c.closePath(); c.fill();
          } else {
            c.lineWidth = Math.max(1, height / 850);
            for (let k = -2; k <= 2; k++) {
              c.beginPath(); c.moveTo(x, y + s * .4);
              c.lineTo(x + k * s * .35, y - s * (.55 + ((i + k + 2) % 3) * .12)); c.stroke();
            }
          }
        });
      });
    }
    c.globalAlpha = reveal;
    if (settings.ribbonWidth > 0) {
      c.strokeStyle = settings.ribbon; c.lineWidth = Math.max(1, height * .004 * settings.ribbonWidth / 55);
      c.beginPath();
      for (let i = 0; i <= 400; i++) {
        const t = i / 400 * reveal, a = t * TAU * 4.15 + .3;
        const r = RADIUS * Math.pow(Math.max(.003, 1 - t), .83) * 1.02;
        const p = pixel(Math.cos(a) * r, .25 + t * HEIGHT, Math.sin(a) * r);
        if (!i) c.moveTo(...p); else c.lineTo(...p);
      }
      c.stroke();
    }
    if (settings.mode !== 'photos' && reveal > .62) this.decorations.traverse(object => {
      if (!(object instanceof THREE.InstancedMesh)) return;
      const kind = object.userData.kind as string | undefined;
      if (!kind) return;
      drawInstances(object, (x, y) => {
        const s = height * .012;
        c.beginPath();
        if (kind === 'gift') c.rect(x - s, y - s, s * 2, s * 2);
        else if (kind === 'star' || kind === 'snowflake') {
          for (let i = 0; i < 10; i++) {
            const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * .4 : s * 1.3;
            const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
            if (!i) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.closePath();
        } else if (kind === 'bell') {
          c.moveTo(x - s, y + s * .7); c.quadraticCurveTo(x - s * .6, y - s * 1.5, x, y - s);
          c.quadraticCurveTo(x + s * .6, y - s * 1.5, x + s, y + s * .7); c.closePath();
        } else c.arc(x, y, s, 0, TAU);
        c.fill();
      });
    });
    if (settings.topper !== 'none' && reveal > .72) {
      c.fillStyle = settings.ribbon; c.strokeStyle = settings.ribbon;
      const center = pixel(0, HEIGHT + .58, 0), s = height * .027;
      c.beginPath();
      if (settings.topper === 'bow') {
        c.ellipse(center[0] - s * .55, center[1], s * .55, s * .36, -.3, 0, TAU);
        c.ellipse(center[0] + s * .55, center[1], s * .55, s * .36, .3, 0, TAU); c.fill();
      } else if (settings.topper === 'snowflake') {
        c.lineWidth = Math.max(1, s * .12);
        for (let i = 0; i < 6; i++) {
          const a = i * TAU / 6;
          c.moveTo(...center); c.lineTo(center[0] + Math.cos(a) * s, center[1] + Math.sin(a) * s);
        }
        c.stroke();
      } else {
        for (let i = 0; i < 16; i++) {
          const a = Math.PI / 2 + i * Math.PI / 8, r = i % 2 ? s * .19 : i % 4 ? s * .56 : s;
          const x = center[0] + Math.cos(a) * r, y = center[1] + Math.sin(a) * r;
          if (!i) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.closePath(); c.fill();
      }
    }
    if (settings.mode !== 'ornaments' && reveal > .76) for (const card of this.cards) {
      if (!card.mesh.visible) continue;
      const p = pixel(card.mesh.position.x, card.mesh.position.y, card.mesh.position.z);
      const size = height * .055;
      c.globalAlpha = card.mesh.material.opacity;
      c.fillStyle = '#eedbc6'; c.fillRect(p[0] - size / 2, p[1] - size / 2, size, size * 1.23);
      c.drawImage(card.image, p[0] - size * .44, p[1] - size * .44, size * .88, size * .95);
    }
    c.globalAlpha = 1;
    ctx.drawImage(this.fallbackCanvas, 0, 0);
  }
}
