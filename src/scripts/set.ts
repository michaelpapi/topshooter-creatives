// The film set. One long stage along x; the camera dollies from set-up to
// set-up as the page scrolls. Everything here reacts to the page through
// window events, so the page itself works without WebGL.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { progressAt, measure } from './track';

type GradeId = 'clean' | 'log' | 'teal' | 'film' | 'mono';

const INK = new THREE.Color('#0E1417');
const TUNGSTEN = new THREE.Color('#F2A65A');
const TEAL = new THREE.Color('#2F7F86');
const MAGENTA = new THREE.Color('#C8456E');
const SLATE = '#E9E4DA';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

/* ------------------------------------------------------------------ */
/* set-ups and camera keys                                              */

const SET_X = [0, 10, 20, 30, 40, 50, 60, 70];
/** the single-column layout; keep in step with global.css */
const STACKED = '(max-width: 900px), (max-aspect-ratio: 13/10)';
/** for checking the intro frame by frame: ?intro=0.1 plays it at a tenth of the speed */
const INTRO_SPEED = Number(new URLSearchParams(location.search).get('intro')) || 1;
/** one key per [data-shot] on the page, in order */
interface Key { set: number; dx: number; pdx?: number; pty?: number; y: number; z: number; ty: number; fov: number; side: 'left' | 'right' | 'centre' }
const KEYS: Key[] = [
  { set: 0, dx: -1.6, pdx: 1.3, pty: -0.35, y: 1.65, z: 7.6, ty: 1.55, fov: 38, side: 'right' }, // hero: subject right of the title
  { set: 1, dx: 2.2, y: 1.7, z: 7.4, ty: 1.6, fov: 38, side: 'left' }, // AI prompt engineer
  { set: 2, dx: 2.3, y: 1.6, z: 7.2, ty: 1.35, fov: 38, side: 'left' }, // music
  { set: 3, dx: 2.2, y: 1.7, z: 7.0, ty: 1.45, fov: 38, side: 'left' }, // commercials & AI
  { set: 4, dx: 2.4, y: 1.65, z: 7.4, ty: 1.4, fov: 38, side: 'left' }, // photography
  { set: 5, dx: 2.0, y: 1.75, z: 6.8, ty: 1.3, fov: 38, side: 'left' }, // post
  { set: 6, dx: 2.3, y: 1.65, z: 7.2, ty: 1.45, fov: 38, side: 'left' }, // A&R
  { set: 7, dx: 2.3, y: 1.6, z: 7.2, ty: 1.25, fov: 38, side: 'left' }, // about
  { set: 7, dx: 1.9, pdx: 0.6, pty: -0.35, y: 1.35, z: 5.0, ty: 0.85, fov: 36, side: 'left' }, // book: close on the clapperboard
];

/* ------------------------------------------------------------------ */
/* helpers                                                              */

const mat = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...o });

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  me.position.set(x, y, z);
  return me;
}
function cyl(rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 16) {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  me.position.set(x, y, z);
  return me;
}

const black = mat('#15181a', { roughness: 0.45, metalness: 0.5 });
const steel = mat('#8a8f8c', { roughness: 0.3, metalness: 0.85 });

/** A light stand: three legs and a pole, `h` tall. */
function lightStand(h: number, m = black) {
  const g = new THREE.Group();
  g.add(cyl(0.018, 0.022, h, m, 0, h / 2, 0, 8));
  for (let i = 0; i < 3; i++) {
    const leg = cyl(0.012, 0.012, 0.75, m, 0, 0, 0, 6);
    const a = (i / 3) * Math.PI * 2 + 0.4;
    leg.position.set(Math.cos(a) * 0.26, 0.26, Math.sin(a) * 0.26);
    leg.rotation.set(0, 0, 0);
    leg.lookAt(0, 0.62, 0);
    leg.rotateX(Math.PI / 2);
    g.add(leg);
  }
  return g;
}

/** A canvas you can draw into, wrapped as a texture. */
function canvasTex(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { c, ctx, tex };
}

const screenMat = (tex: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });

/** A soft volumetric cone: tip at the origin, opening along -y. */
function beam(radius: number, length: number, color: THREE.Color, strength = 0.22) {
  const geo = new THREE.ConeGeometry(radius, length, 40, 1, true);
  geo.translate(0, -length / 2, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: color.clone() }, uStrength: { value: strength }, uOn: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float vK; varying vec3 vN; varying vec3 vV;
      void main(){
        vK = uv.y;
        vec4 wp = modelMatrix * vec4(position,1.);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uStrength; uniform float uOn;
      varying float vK; varying vec3 vN; varying vec3 vV;
      void main(){
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
        float a = pow(vK, 1.8) * edge * uStrength * uOn;
        gl_FragColor = vec4(uColor * a, 1.);
      }`,
  });
  const me = new THREE.Mesh(geo, m);
  me.renderOrder = 5;
  return me;
}

/** rotY that turns a model whose front is +x (the softbox) to face a point on the floor plan. */
function faceToward(x: number, z: number, tx: number, tz: number) {
  return Math.atan2(-(tz - z), tx - x);
}

/** Point a beam (or anything whose forward is -y) from `from` toward `to`. */
function aim(o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  o.position.copy(from);
  const dir = to.clone().sub(from).normalize();
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
}

/* ------------------------------------------------------------------ */
/* the colour grade                                                     */

interface Grade { lift: number[]; gamma: number[]; gain: number[]; sat: number; contrast: number; split: number; grain: number; vignette: number }
const GRADES: Record<GradeId, Grade> = {
  clean: { lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], sat: 1, contrast: 1, split: 0, grain: 0.025, vignette: 0.35 },
  log: { lift: [0.1, 0.11, 0.11], gamma: [1.18, 1.2, 1.18], gain: [0.86, 0.88, 0.86], sat: 0.5, contrast: 0.72, split: 0, grain: 0.03, vignette: 0.15 },
  teal: { lift: [0, 0.01, 0.02], gamma: [1, 1, 1.02], gain: [1.04, 1, 0.96], sat: 1.08, contrast: 1.1, split: 0.55, grain: 0.035, vignette: 0.55 },
  film: { lift: [0.035, 0.02, 0.0], gamma: [1.05, 1.0, 0.94], gain: [1.08, 0.99, 0.86], sat: 0.88, contrast: 1.06, split: 0.12, grain: 0.07, vignette: 0.6 },
  mono: { lift: [0.01, 0.01, 0.01], gamma: [1, 1, 1], gain: [1.05, 1.05, 1.05], sat: 0, contrast: 1.25, split: 0, grain: 0.06, vignette: 0.6 },
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    lift: { value: new THREE.Vector3() },
    gamma: { value: new THREE.Vector3(1, 1, 1) },
    gain: { value: new THREE.Vector3(1, 1, 1) },
    sat: { value: 1 },
    contrast: { value: 1 },
    split: { value: 0 },
    grain: { value: 0.03 },
    vignette: { value: 0.4 },
    blur: { value: 0 },
    flash: { value: 0 },
    time: { value: 0 },
    res: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform vec3 lift; uniform vec3 gamma; uniform vec3 gain;
    uniform float sat; uniform float contrast; uniform float split; uniform float grain;
    uniform float vignette; uniform float blur; uniform float flash; uniform float time; uniform vec2 res;
    varying vec2 vUv;
    float rand(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (blur > 0.2) {
        // a cheap focus pull: four diagonal taps that widen while the dolly moves
        vec2 px = 3.0 * blur / res;
        vec3 acc = c * 2.0;
        acc += texture2D(tDiffuse, vUv + vec2( px.x,  px.y)).rgb;
        acc += texture2D(tDiffuse, vUv + vec2(-px.x,  px.y)).rgb;
        acc += texture2D(tDiffuse, vUv + vec2( px.x, -px.y)).rgb;
        acc += texture2D(tDiffuse, vUv + vec2(-px.x, -px.y)).rgb;
        c = acc / 6.0;
      }
      c = gain * (c + lift * (1.0 - c));
      c = pow(max(c, 0.0), 1.0 / gamma);
      c = (c - 0.5) * contrast + 0.5;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, sat);
      vec3 shadows = vec3(-0.05, 0.035, 0.07);
      vec3 highs = vec3(0.085, 0.025, -0.055);
      c += split * mix(shadows, highs, smoothstep(0.12, 0.7, l));
      vec2 d = vUv - 0.5; d.x *= res.x / res.y;
      c *= 1.0 - vignette * smoothstep(0.38, 1.05, length(d));
      c += (rand(vUv * res + fract(time) * 91.7) - 0.5) * grain;
      c = mix(c, vec3(1.0), flash);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

/* ------------------------------------------------------------------ */
/* models                                                               */

interface Slot {
  file: string;
  set: number;
  at: [number, number, number];
  size: number;
  fit?: 'h' | 'w' | 'max';
  rotY?: number;
  hide?: RegExp;
  tap?: string;
  done?: (o: THREE.Group, s: Stage) => void;
}

let blobMat: THREE.MeshBasicMaterial | null = null;
function shadowMat() {
  if (blobMat) return blobMat;
  const { c, ctx, tex } = canvasTex(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.75)');
  g.addColorStop(0.55, 'rgba(0,0,0,.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  tex.needsUpdate = true;
  blobMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  return blobMat;
}

/** Run `fn` with the object put back at the origin, so boxes come out in its own frame. */
function inOwnFrame<T>(o: THREE.Object3D, fn: () => T): T {
  const p = o.position.clone();
  const r = o.rotation.clone();
  o.position.set(0, 0, 0);
  o.rotation.set(0, 0, 0);
  const parent = o.parent;
  parent?.remove(o);
  o.updateMatrixWorld(true);
  try {
    return fn();
  } finally {
    o.position.copy(p);
    o.rotation.copy(r);
    parent?.add(o);
    o.updateMatrixWorld(true);
  }
}

function visibleBox(obj: THREE.Object3D) {
  obj.updateMatrixWorld(true);
  const box3 = new THREE.Box3();
  const tmp = new THREE.Box3();
  obj.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    tmp.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
    box3.union(tmp);
  });
  return box3;
}

/** Scale a loaded model to `size`, stand it on the floor and centre it. */
function fit(slot: Slot, scene: THREE.Object3D, lowPower: boolean) {
  if (slot.hide) {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      if (mats.some((x) => slot.hide!.test(x.name)) || slot.hide!.test(m.name)) m.visible = false;
    });
  }
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((x: any) => {
      if (x.map) x.map.anisotropy = 4;
      x.envMapIntensity = 0.6;
    });
  });
  const inner = new THREE.Group();
  inner.add(scene);
  const b = visibleBox(inner);
  const sz = b.getSize(new THREE.Vector3());
  const dim = slot.fit === 'w' ? Math.max(sz.x, sz.z) : slot.fit === 'max' ? Math.max(sz.x, sz.y, sz.z) : sz.y;
  const k = slot.size / (dim || 1);
  scene.scale.multiplyScalar(k);
  const b2 = visibleBox(inner);
  const c = b2.getCenter(new THREE.Vector3());
  scene.position.x -= c.x;
  scene.position.z -= c.z;
  scene.position.y -= b2.min.y;
  const outer = new THREE.Group();
  outer.add(inner);
  if (slot.at[1] === 0) {
    const r = Math.max(sz.x, sz.z) * k * 0.75;
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), shadowMat());
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.004;
    blob.renderOrder = 1;
    inner.add(blob);
  }
  outer.rotation.y = slot.rotY ?? 0;
  outer.position.set(SET_X[slot.set] + slot.at[0], slot.at[1], slot.at[2]);
  if (slot.tap) outer.traverse((o) => (o.userData.tap = slot.tap));
  return outer;
}

/* ------------------------------------------------------------------ */
/* the stage                                                            */

interface Light { light: THREE.Light; base: number; order: number; beam?: THREE.Mesh; glow?: THREE.Material & { opacity: number } }

interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  composer: EffectComposer;
  grade: ShaderPass;
  sets: THREE.Group[];
  lights: Light[];
  lowPower: boolean;
  urls: Record<string, string>;
  /** 0..1: how far the intro has switched the lights on */
  lightsOn: number;
  /** t: the intro's own clock in ms. It only moves while armed, and never by more than a few frames at once. */
  intro: { start: number; t: number; done: boolean; started?: boolean; armed?: boolean; clapped?: boolean; out?: boolean };
  /** every real light with the set it belongs to, plus unlit stand-ins that keep the light count constant */
  pool: { light: THREE.Light; set: number }[];
  padSpots: THREE.SpotLight[];
  padPoints: THREE.PointLight[];
  gradeNow: Grade;
  gradeTarget: Grade;
  gradeId: GradeId;
  cam: { x: number; y: number; z: number; tx: number; ty: number; fov: number };
  pointer: THREE.Vector2;
  parallax: THREE.Vector2;
  taps: THREE.Object3D[];
  updaters: ((t: number, dt: number, near: (set: number) => boolean) => void)[];
  strobe: { at: number; light?: THREE.PointLight; print?: THREE.Mesh; prints: THREE.Texture[]; idx: number; soft?: THREE.MeshBasicMaterial };
  holo?: { next: () => void };
  gels?: { next: () => void };
  prompt?: { next: () => void };
  shine?: { pulse: () => void };
  clap: { at: number; flaps: { pivot: THREE.Object3D; at: number }[] };
}

function buildFloor(s: Stage) {
  const floorMat = mat('#1a2225', { roughness: 0.82, metalness: 0.05 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(30, 0, -6);
  s.scene.add(floor);

  // the dolly track runs the length of the stage, in shot along the bottom of the frame
  const rail = mat('#9aa09c', { roughness: 0.25, metalness: 0.9 });
  const sleeperMat = mat('#2a2622', { roughness: 0.9 });
  const track = new THREE.Group();
  const len = 80;
  for (const z of [2.05, 2.65]) {
    const r = cyl(0.025, 0.025, len, rail, 30, 0.09, z, 10);
    r.rotation.z = Math.PI / 2;
    track.add(r);
  }
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.06, 0.9), sleeperMat, 160);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 160; i++) {
    m4.makeTranslation(-10 + i * 0.5, 0.03, 2.35);
    sleepers.setMatrixAt(i, m4);
  }
  track.add(sleepers);
  s.scene.add(track);

  // gaffer-tape marks at each set-up
  const tapeA = new THREE.MeshBasicMaterial({ color: TUNGSTEN, toneMapped: false });
  const tapeB = new THREE.MeshBasicMaterial({ color: TEAL.clone().multiplyScalar(1.4), toneMapped: false });
  SET_X.forEach((x, i) => {
    const t = new THREE.Group();
    const m = i % 2 ? tapeB : tapeA;
    t.add(box(0.5, 0.004, 0.05, m, 0, 0.003, 0), box(0.05, 0.004, 0.3, m, 0, 0.003, 0.17));
    t.position.set(x - 0.2, 0, 1.15);
    t.rotation.y = 0.1 * (i % 3 - 1);
    s.scene.add(t);
  });

  // the lighting grid overhead, with lamps along it
  const truss = new THREE.Group();
  for (const z of [-0.6, 0.0]) {
    const b = box(80, 0.06, 0.06, black, 30, 5.4, z);
    truss.add(b);
  }
  const lampGlow = new THREE.MeshBasicMaterial({ color: TUNGSTEN.clone().multiplyScalar(1.6), toneMapped: false });
  for (let x = -8; x <= 68; x += 4) {
    const lamp = new THREE.Group();
    lamp.add(cyl(0.16, 0.2, 0.34, black, 0, 0, 0, 12), cyl(0.01, 0.01, 0.4, black, 0, 0.3, 0, 4));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), lampGlow);
    lens.rotation.x = Math.PI / 2;
    lens.position.y = -0.171;
    lamp.add(lens);
    lamp.position.set(x, 5.05, -0.3);
    lamp.rotation.x = 0.35;
    truss.add(lamp);
  }
  s.scene.add(truss);

  // out-of-focus practicals far behind the sets
  const n = s.lowPower ? 40 : 70;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const palette = [TUNGSTEN, TEAL.clone().multiplyScalar(1.5), new THREE.Color('#ffd9a8'), MAGENTA];
  for (let i = 0; i < n; i++) {
    pos[i * 3] = -14 + Math.random() * 90;
    pos[i * 3 + 1] = 0.5 + Math.random() * 5;
    pos[i * 3 + 2] = -10 - Math.random() * 10;
    const c = palette[i % 7 === 0 ? 3 : i % 3];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const bokeh = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: { uOn: { value: 0 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        uniform float uScale; varying vec3 vC;
        void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = uScale * 1100. / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `
        uniform float uOn; varying vec3 vC;
        void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .1, d) * (.6 + .4*smoothstep(.5,.42,d)); gl_FragColor = vec4(vC * a * .09 * uOn, 1.); }`,
    }),
  );
  bokeh.userData.bokeh = true;
  s.scene.add(bokeh);
  s.updaters.push(() => {
    (bokeh.material as THREE.ShaderMaterial).uniforms.uOn.value = s.lightsOn;
    (bokeh.material as THREE.ShaderMaterial).uniforms.uScale.value = s.renderer.getPixelRatio();
  });
}

/** A key light for a set: a spot plus a visible beam from a lamp head. */
function keyLight(s: Stage, set: number, from: [number, number, number], to: [number, number, number], color: THREE.Color, intensity: number, order: number, beamR = 1.3) {
  const x = SET_X[set];
  const spot = new THREE.SpotLight(color, 0, 18, 0.6, 0.65, 1.6);
  spot.position.set(x + from[0], from[1], from[2]);
  spot.target.position.set(x + to[0], to[1], to[2]);
  s.scene.add(spot, spot.target);
  s.pool.push({ light: spot, set });
  const b = beam(beamR, 4.2, color, 0.11);
  aim(b, new THREE.Vector3(...from), new THREE.Vector3(...to));
  s.sets[set].add(b);
  s.lights.push({ light: spot, base: intensity, order, beam: b });
  return spot;
}

/** A fresnel head on a stand, aimed at a point. The model drops in when it loads. */
function fresnelRig(s: Stage, set: number, at: [number, number], height: number, aimAt: [number, number, number]) {
  const stand = lightStand(height);
  stand.position.set(at[0], 0, at[1]);
  s.sets[set].add(stand);
  const dx = aimAt[0] - at[0];
  const dz = aimAt[2] - at[1];
  return { pos: [at[0], height, at[1]] as [number, number, number], rotY: Math.atan2(dx, dz) };
}

/* ---- set 0: hero ---- */
async function buildHero(s: Stage, slots: Slot[]) {
  const g = s.sets[0];
  // neon sign
  await document.fonts.load('800 200px "Big Shoulders Display Variable"').catch(() => {});
  const { c, ctx, tex } = canvasTex(2048, 420);
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = '800 300px "Big Shoulders Display Variable", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) (ctx as any).letterSpacing = '18px';
  const draw = (blur: number, width: number, color: string, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#F2A65A';
    ctx.shadowBlur = blur;
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.strokeText('TOPSHOOTER', c.width / 2, c.height / 2 + 10);
    ctx.restore();
  };
  draw(60, 16, '#F2A65A', 0.9);
  draw(24, 10, '#FFB86E', 1);
  draw(0, 4, '#FFF1DC', 1);
  tex.needsUpdate = true;
  const neonMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.94), neonMat);
  neon.position.set(1.7, 3.25, -2.8);
  const board = box(4.45, 0.8, 0.06, mat('#0b0f11', { roughness: 0.9 }), 1.7, 3.25, -2.86);
  g.add(board, neon);
  const neonLight = new THREE.PointLight(TUNGSTEN, 0, 9, 1.6);
  neonLight.position.set(1.7, 3.0, -2.2);
  g.add(neonLight);
  s.pool.push({ light: neonLight, set: 0 });
  s.lights.push({ light: neonLight, base: 9, order: 6, glow: neonMat });

  keyLight(s, 0, [-2.4, 3.4, 3.4], [1.1, 1.0, 1.4], TUNGSTEN, 70, 1);
  keyLight(s, 0, [3.8, 3.0, -0.4], [1.1, 1.2, 1.4], TEAL.clone().multiplyScalar(1.6), 40, 3, 1.0);
  const r1 = fresnelRig(s, 0, [-2.6, 1.2], 1.75, [1.1, 1.2, 1.4]);
  const r2 = fresnelRig(s, 0, [3.6, -0.2], 1.9, [1.1, 1.2, 1.4]);
  slots.push(
    // the lens points at the neon sign (its front is +x, like the lights)
    { file: 'cinema-camera', set: 0, at: [1.1, 0, 1.6], size: 2.0, rotY: faceToward(1.1, 1.6, 1.7, -2.8), tap: 'rec' },
    { file: 'fresnel-light', set: 0, at: r1.pos, size: 0.55, rotY: r1.rotY },
    { file: 'fresnel-light', set: 0, at: r2.pos, size: 0.55, rotY: r2.rotY },
    { file: 'c-stand', set: 0, at: [-0.4, 0, -1.6], size: 2.7, rotY: 0.6 },
  );
}

/* ---- set 1: AI prompt engineer ---- */
const FLOWS = [
  { name: 'MUSIC VIDEO', nodes: ['BRIEF', 'TREATMENT', 'STORYBOARD', 'GENERATE', 'EDIT'] },
  { name: 'AD CAMPAIGN', nodes: ['BRIEF', 'SCRIPT', 'SHOT LIST', 'GENERATE', 'REVIEW'] },
  { name: 'AI CHARACTER', nodes: ['REFERENCES', 'CHARACTER', 'SCENES', 'ANIMATE', 'GRADE'] },
];
const PROMPTS = [
  ['> role: creative director', '> task: turn the brief into a', '  treatment and a shot list', '> rule: keep the look the same', '> output: json', '> run'],
  ['> role: copywriter agent', '> task: three scripts, 30 seconds', '  each, one idea per script', '> rule: no claims we cannot back', '> output: markdown', '> run'],
  ['> role: continuity checker', '> task: compare each shot with', '  the character sheet', '> rule: flag any drift', '> output: pass or retry', '> run'],
];

/** A curved screen that hugs a monitor model's black panel (worked out in the model's own frame). */
function fitMonitorScreen(o: THREE.Object3D, m: THREE.Material) {
  o.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
  const b = new THREE.Box3();
  const tmp = new THREE.Box3();
  o.traverseVisible((n) => {
    const me = n as THREE.Mesh;
    if (!me.isMesh) return;
    if (!me.geometry.boundingBox) me.geometry.computeBoundingBox();
    tmp.copy(me.geometry.boundingBox!).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, me.matrixWorld));
    b.union(tmp);
  });
  const bw = b.max.x - b.min.x;
  const w = bw * 0.92;
  const h = w * 0.4;
  const yMid = b.max.y - bw * 0.03 - h / 2;
  const cx = (b.min.x + b.max.x) / 2;
  const geo = new THREE.PlaneGeometry(w, h, 24, 6);
  const ray = new THREE.Raycaster();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const dir = new THREE.Vector3(0, 0, -1).transformDirection(o.matrixWorld);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const lx = cx + pos.getX(i);
    const ly = yMid + pos.getY(i);
    v.set(lx, ly, b.max.z + 1);
    o.localToWorld(v);
    ray.set(v, dir);
    const hit = ray.intersectObject(o, true)[0];
    const lp = hit ? o.worldToLocal(hit.point.clone()) : new THREE.Vector3(lx, ly, b.max.z);
    pos.setXYZ(i, lx, ly, lp.z + 0.012);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const screen = new THREE.Mesh(geo, m);
  o.add(screen);
  return screen;
}

function buildPrompt(s: Stage, slots: Slot[]) {
  const g = s.sets[1];
  const DX = -0.55;
  // the wall display: an agent workflow running
  const W = 3.2;
  const H = 1.8;
  const WX = 0.6;
  const wall = canvasTex(960, 540);
  const frame = box(W + 0.16, H + 0.16, 0.05, black, WX, 3.15, -2.6);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), screenMat(wall.tex));
  screen.position.set(WX, 3.15, -2.57);
  screen.userData.tap = 'prompt';
  const legs = [cyl(0.02, 0.02, 2.25, black, WX - W / 2 + 0.2, 1.12, -2.62), cyl(0.02, 0.02, 2.25, black, WX + W / 2 - 0.2, 1.12, -2.62)];
  g.add(frame, screen, ...legs);
  s.taps.push(screen);

  // the desk monitor: a prompt being typed
  const term = canvasTex(640, 256);
  const termMat = screenMat(term.tex);

  const deskTop = 1.43;
  slots.push(
    { file: 'desk', set: 1, at: [DX, 0, -0.35], size: 2.2, fit: 'w', rotY: -Math.PI / 2, tap: 'prompt' },
    {
      file: 'monitor', set: 1, at: [DX, deskTop, -0.5], size: 1.5, fit: 'w', rotY: 0, tap: 'prompt',
      done: (o) => {
        const sc = fitMonitorScreen(o, termMat);
        sc.userData.tap = 'prompt';
      },
    },
    { file: 'keyboard', set: 1, at: [DX - 0.05, deskTop, 0.0], size: 0.8, fit: 'w', rotY: 0, tap: 'prompt' },
    { file: 'mouse', set: 1, at: [DX + 0.65, deskTop, 0.02], size: 0.2, fit: 'w', rotY: Math.PI, tap: 'prompt' },
    { file: 'chair', set: 1, at: [DX + 0.1, 0, 0.8], size: 1.6, rotY: Math.PI / 2 + 0.12, tap: 'prompt' },
  );

  let flow = 0;
  let t0 = performance.now();
  s.prompt = {
    next: () => {
      flow = (flow + 1) % FLOWS.length;
      t0 = performance.now();
    },
  };

  const drawWall = (now: number) => {
    const { ctx, c, tex } = wall;
    const w = c.width;
    const h = c.height;
    const f = FLOWS[flow];
    const el = (now - t0) / 1000;
    ctx.fillStyle = '#0a1114';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(233,228,218,.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#F2A65A';
    ctx.font = '500 20px "Martian Mono Variable", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('AGENT WORKFLOW', 40, 58);
    ctx.fillStyle = SLATE;
    ctx.font = '800 72px "Big Shoulders Display Variable", Impact, sans-serif';
    ctx.fillText(f.name, 40, 130);
    // nodes
    const n = f.nodes.length;
    const nw = 142;
    const nh = 92;
    const gap = (w - 80 - n * nw) / (n - 1);
    const y = 250;
    const active = Math.floor(el / 1.3) % n;
    const centres: number[] = [];
    for (let i = 0; i < n; i++) centres.push(40 + nw / 2 + i * (nw + gap));
    // links with a moving packet
    for (let i = 0; i < n - 1; i++) {
      const x1 = centres[i] + nw / 2;
      const x2 = centres[i + 1] - nw / 2;
      ctx.strokeStyle = 'rgba(233,228,218,.3)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1, y + nh / 2);
      ctx.lineTo(x2, y + nh / 2);
      ctx.stroke();
      const k = (el / 1.3 - i) % n;
      const p = k >= 0 && k < 1 ? k : -1;
      if (p >= 0 && i === active) {
        ctx.fillStyle = '#F2A65A';
        ctx.beginPath();
        ctx.arc(x1 + (x2 - x1) * p, y + nh / 2, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < n; i++) {
      const x = centres[i] - nw / 2;
      const on = i <= active;
      ctx.fillStyle = i === active ? 'rgba(242,166,90,.2)' : 'rgba(233,228,218,.05)';
      ctx.strokeStyle = on ? '#F2A65A' : 'rgba(233,228,218,.3)';
      ctx.lineWidth = i === active ? 4 : 2;
      ctx.beginPath();
      ctx.roundRect(x, y, nw, nh, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = on ? SLATE : 'rgba(233,228,218,.5)';
      ctx.font = '700 22px "Martian Mono Variable", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(f.nodes[i], centres[i], y + nh / 2 + 8);
      ctx.fillStyle = 'rgba(233,228,218,.45)';
      ctx.font = '500 15px "Martian Mono Variable", monospace';
      ctx.fillText(i === 0 || i === n - 1 ? 'PERSON' : 'AGENT ' + i, centres[i], y + nh + 28);
    }
    // review bar
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(233,228,218,.55)';
    ctx.font = '500 17px "Martian Mono Variable", monospace';
    ctx.fillText('PERSON APPROVES EVERY STEP', 40, 456);
    ctx.fillStyle = 'rgba(233,228,218,.14)';
    ctx.fillRect(40, 474, w - 80, 8);
    ctx.fillStyle = '#2F7F86';
    ctx.fillRect(40, 474, ((w - 80) * (active + ((el / 1.3) % 1))) / n, 8);
    tex.needsUpdate = true;
  };

  const drawTerm = (now: number) => {
    const { ctx, c, tex } = term;
    const lines = PROMPTS[flow];
    ctx.fillStyle = '#0b1215';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.font = '600 27px "Martian Mono Variable", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const total = lines.reduce((a, l) => a + l.length, 0);
    let shown = Math.floor(((now - t0) / 1000) * 30);
    for (let i = 0; i < lines.length; i++) {
      const part = lines[i].slice(0, Math.max(0, shown));
      shown -= lines[i].length;
      ctx.fillStyle = i === lines.length - 1 ? '#F2A65A' : i % 2 ? '#7fc4ca' : SLATE;
      ctx.fillText(part, 26, 42 + i * 39);
      if (shown < 0) {
        if (Math.floor(now / 450) % 2 === 0) ctx.fillRect(26 + ctx.measureText(part).width + 3, 42 + i * 39 - 24, 14, 29);
        break;
      }
    }
    // start over once it has run for a while
    if ((now - t0) / 1000 > total / 30 + 3.5) t0 = now;
    tex.needsUpdate = true;
  };

  let last = 0;
  s.updaters.push((t, _dt, near) => {
    if (!near(1)) return;
    if (t - last > 1000 / 20) {
      last = t;
      drawWall(t);
      drawTerm(t);
    }
  });
  drawWall(performance.now());
  drawTerm(performance.now());

  keyLight(s, 1, [-3.0, 3.6, 3.0], [-0.5, 1.2, 0.2], TUNGSTEN, 30, 1, 1.0);
  keyLight(s, 1, [3.2, 3.4, 2.2], [0.8, 1.8, -1.2], TEAL.clone().multiplyScalar(1.3), 22, 3, 0.9);
}

/* ---- set 2: music videos ---- */
function buildMusic(s: Stage, slots: Slot[]) {
  const g = s.sets[2];
  // a mic stand: round base and a pole, with the vintage mic on top
  g.add(cyl(0.16, 0.18, 0.03, steel, -0.1, 0.015, 0.55, 24), cyl(0.012, 0.012, 1.28, steel, -0.1, 0.65, 0.55, 8));
  slots.push(
    { file: 'vintage_microphone', set: 2, at: [-0.1, 1.27, 0.55], size: 0.34, rotY: 0.2, tap: 'gels' },
    { file: 'pa-speaker', set: 2, at: [-2.5, 0, -0.9], size: 1.7, rotY: Math.PI + 0.35, tap: 'gels' },
    { file: 'pa-speaker', set: 2, at: [2.4, 0, -1.1], size: 1.7, rotY: Math.PI - 0.35, tap: 'gels' },
  );

  // the LED wall behind: a grid of soft cells that pulse in time
  const cols = 14;
  const rows = 6;
  const cell = new THREE.PlaneGeometry(0.34, 0.34);
  const cellMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const wall = new THREE.InstancedMesh(cell, cellMat, cols * rows);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < cols * rows; i++) {
    const cx = (i % cols) - cols / 2 + 0.5;
    const cy = Math.floor(i / cols);
    m4.makeTranslation(cx * 0.38, 0.8 + cy * 0.38, -3.2);
    wall.setMatrixAt(i, m4);
    wall.setColorAt(i, new THREE.Color(0, 0, 0));
  }
  g.add(wall);

  // gel lights, magenta and teal, swapping as the beat goes
  const gels = [MAGENTA.clone(), TEAL.clone().multiplyScalar(1.5), TUNGSTEN.clone()];
  let offset = 0;
  s.gels = { next: () => (offset = (offset + 1) % gels.length) };
  const rigs = [
    fresnelRig(s, 2, [-1.6, 1.4], 2.1, [-0.1, 1.2, 0.5]),
    fresnelRig(s, 2, [1.5, 1.5], 2.1, [-0.1, 1.2, 0.5]),
  ];
  rigs.forEach((r) => slots.push({ file: 'fresnel-light', set: 2, at: r.pos, size: 0.5, rotY: r.rotY }));
  const spots = [
    keyLight(s, 2, [-1.6, 2.3, 1.4], [-0.1, 0.9, 0.3], gels[0], 55, 1, 1.1),
    keyLight(s, 2, [1.5, 2.3, 1.5], [-0.1, 0.9, 0.3], gels[1], 55, 2, 1.1),
  ];
  const beams = s.lights.slice(-2);
  keyLight(s, 2, [0.2, 4.6, -1.2], [-0.1, 0, 0.4], TUNGSTEN, 22, 5, 0.9);

  // the playback monitor on a stand
  const mon = new THREE.Group();
  mon.add(box(0.62, 0.4, 0.05, black, 0, 0, 0));
  const { c, ctx, tex } = canvasTex(320, 200);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.34), screenMat(tex));
  scr.position.z = 0.027;
  mon.add(scr);
  mon.position.set(1.05, 1.25, 0.9);
  mon.rotation.y = -0.35;
  const mStand = lightStand(1.05);
  mStand.position.set(1.05, 0, 0.9);
  g.add(mon, mStand);

  const tmp = new THREE.Color();
  let last = 0;
  s.updaters.push((t, _dt, near) => {
    if (!near(2)) return;
    const beat = t / 500;
    const phase = Math.floor(beat / 4) + offset;
    spots.forEach((sp, i) => {
      const col = gels[(phase + i) % gels.length];
      sp.color.lerp(col, 0.08);
      ((beams[i].beam!.material as THREE.ShaderMaterial).uniforms.uColor.value as THREE.Color).copy(sp.color);
    });
    const pulse = Math.pow(1 - (beat % 1), 3);
    for (let i = 0; i < cols * rows; i++) {
      const cx = i % cols;
      const cy = Math.floor(i / cols);
      const wave = Math.sin(cx * 0.55 - t / 420) * 0.5 + 0.5;
      const bar = cy < (Math.sin(cx * 1.7 + t / 260) * 0.5 + 0.5) * rows ? 1 : 0.15;
      tmp.copy(spots[(cx + phase) % 2].color).multiplyScalar((0.15 + wave * 0.5 * bar + pulse * 0.25) * s.lightsOn);
      wall.setColorAt(i, tmp);
    }
    wall.instanceColor!.needsUpdate = true;
    if (t - last > 60) {
      last = t;
      ctx.fillStyle = '#0b0e10';
      ctx.fillRect(0, 0, c.width, c.height);
      const bars = 28;
      for (let i = 0; i < bars; i++) {
        const hh = (Math.sin(i * 0.9 + t / 180) * 0.5 + 0.5) * (Math.sin(i * 0.31 + t / 470) * 0.5 + 0.5) * 140 + 8;
        ctx.fillStyle = i % 2 ? '#C8456E' : '#F2A65A';
        ctx.fillRect(12 + i * 10.6, 170 - hh, 7, hh);
      }
      ctx.fillStyle = '#E9E4DA';
      ctx.font = '600 16px "Martian Mono Variable", monospace';
      ctx.fillText('PLAYBACK', 12, 24);
      ctx.fillStyle = '#e5484d';
      ctx.beginPath();
      ctx.arc(c.width - 20, 18, 6, 0, Math.PI * 2);
      ctx.fill();
      tex.needsUpdate = true;
    }
  });
}

/* ---- set 3: commercials & AI ---- */
const MORPH_MS = 2200;

function buildAI(s: Stage, slots: Slot[]) {
  const g = s.sets[3];
  // the plinth and its ring
  g.add(cyl(0.75, 0.82, 0.32, mat('#11171a', { roughness: 0.4, metalness: 0.6 }), 0, 0.16, 0, 48));
  const ringMat = new THREE.MeshBasicMaterial({ color: TEAL.clone().multiplyScalar(2.2), toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.012, 8, 96), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.33;
  g.add(ring);

  // the hologram: points that morph between shapes
  const N = s.lowPower ? 2600 : 4800;
  const shapes = holoShapes(N);
  const geo = new THREE.BufferGeometry();
  const from = new Float32Array(shapes[0]);
  const to = new Float32Array(shapes[0]);
  const rnd = new Float32Array(N);
  for (let i = 0; i < N; i++) rnd[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(from, 3));
  geo.setAttribute('aTo', new THREE.BufferAttribute(to, 3));
  geo.setAttribute('aR', new THREE.BufferAttribute(rnd, 1));
  const hm = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uMix: { value: 0 }, uTime: { value: 0 }, uOn: { value: 0 }, uPx: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec3 aTo; attribute float aR; uniform float uMix; uniform float uTime; uniform float uPx;
      varying float vH; varying float vR;
      void main(){
        float m = smoothstep(aR*.35, aR*.35 + .65, uMix);
        vec3 p = mix(position, aTo, m);
        p.y += sin(m*3.14159) * .18 * aR;
        vH = p.y; vR = aR;
        vec4 mv = modelViewMatrix * vec4(p,1.);
        // keep every point at least ~2.5px so it doesn't shimmer as it moves
        gl_PointSize = max(2.5 * uPx, uPx * (2.4 + aR*1.4) * 10. / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOn; uniform float uTime; varying float vH; varying float vR;
      void main(){
        float d = length(gl_PointCoord - .5);
        float a = smoothstep(.5, .15, d);
        vec3 teal = vec3(.29,.78,.82); vec3 warm = vec3(1., .68, .38);
        vec3 c = mix(teal, warm, smoothstep(-.7, .9, vH));
        // a slow, soft scan band rather than fast lines
        float scan = .88 + .12*smoothstep(.0, .2, .2 - abs(fract(vH*.35 - uTime*.12) - .5));
        gl_FragColor = vec4(c * a * .36 * scan * uOn, 1.);
      }`,
  });
  const holo = new THREE.Points(geo, hm);
  holo.position.set(0, 1.45, 0);
  holo.userData.tap = 'holo';
  g.add(holo);
  // a cone of light from the plinth up into the shape
  const up = beam(0.8, 1.4, TEAL.clone().multiplyScalar(1.4), 0.3);
  up.position.set(0, 0.32, 0);
  up.rotation.set(Math.PI, 0, 0);
  g.add(up);
  s.lights.push({ light: new THREE.PointLight(TEAL, 0, 5, 1.5), base: 6, order: 2, beam: up });
  const hl = s.lights[s.lights.length - 1].light;
  hl.position.set(SET_X[3], 1.4, 0.4);
  s.pool.push({ light: hl, set: 3 });
  s.scene.add(hl);
  // a hit target for taps (points are hard to hit)
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.copy(holo.position);
  hit.userData.tap = 'holo';
  g.add(hit);
  s.taps.push(hit);

  let shape = 0;
  let mixStart = performance.now();
  const next = (now: number = performance.now()) => {
    const cur = geo.getAttribute('position') as THREE.BufferAttribute;
    const tgt = geo.getAttribute('aTo') as THREE.BufferAttribute;
    // freeze the current blend into `from`
    // (per point, the same way the shader blends, so nothing jumps)
    const lin = clamp((now - mixStart) / MORPH_MS, 0, 1);
    for (let i = 0; i < N; i++) {
      const r0 = rnd[i] * 0.35;
      const x = clamp((lin - r0) / 0.65, 0, 1);
      const m = x * x * (3 - 2 * x);
      for (let k = 0; k < 3; k++) cur.array[i * 3 + k] = lerp(cur.array[i * 3 + k] as number, tgt.array[i * 3 + k] as number, m);
      (cur.array as Float32Array)[i * 3 + 1] += Math.sin(m * Math.PI) * 0.18 * rnd[i];
    }
    shape = (shape + 1) % shapes.length;
    (tgt.array as Float32Array).set(shapes[shape]);
    cur.needsUpdate = true;
    tgt.needsUpdate = true;
    mixStart = now;
  };
  s.holo = { next };
  let auto = performance.now();
  s.updaters.push((t, _dt, near) => {
    if (!near(3)) return;
    // start the next shape first, so this frame already uses the new blend
    // (starting it after writing uMix drew one frame of the finished new shape)
    if (!reduceMotion() && t - auto > 6500 && t - mixStart > 6500) {
      auto = t;
      next(t);
    }
    hm.uniforms.uTime.value = t / 1000;
    hm.uniforms.uOn.value = s.lightsOn;
    hm.uniforms.uPx.value = s.renderer.domElement.height / 1000;
    hm.uniforms.uMix.value = clamp((t - mixStart) / MORPH_MS, 0, 1);
    // a slow sway, so the shapes stay readable instead of turning edge-on
    holo.rotation.y = reduceMotion() ? 0 : Math.sin(t / 2600) * 0.45;
    ring.material.color.copy(TEAL).multiplyScalar(1.9);
  });

  keyLight(s, 3, [-3.2, 3.6, 2.4], [0, 1.0, 0], TUNGSTEN, 34, 1, 1.0);
  const r = fresnelRig(s, 3, [1.4, 1.5], 1.9, [0, 1.2, 0]);
  slots.push(
    { file: 'fresnel-light', set: 3, at: r.pos, size: 0.55, rotY: r.rotY },
    { file: 'c-stand', set: 3, at: [1.5, 0, -2.2], size: 2.8, rotY: -0.8 },
    { file: 'softbox-light', set: 3, at: [-2.3, 0, 0.9], size: 2.2, rotY: faceToward(-2.3, 0.9, 0, 0) },
  );
}

/** Point clouds for the hologram: a badge, a camera and an AK-47. */
function holoShapes(N: number): Float32Array[] {
  return [holoBadge(N), holoCamera(N), holoRifle(N)];
}

/**
 * Sample N points from a shape drawn on a canvas. Edges are drawn brighter, so
 * more points land on them and the outline reads clearly. The shape is given
 * a little depth and scaled to `width` (or `height`) units, centred.
 */
function sampleDrawing(N: number, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, size: { width?: number; height?: number }, depth = 0.08) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const data = ctx.getImageData(0, 0, w, h).data;
  const px: number[] = [];
  const wt: number[] = [];
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const a = data[(y * w + x) * 4 + 3];
      if (a < 20) continue;
      px.push(x, y);
      wt.push(a / 255);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  const cum: number[] = [];
  let tot = 0;
  for (const v of wt) cum.push((tot += v));
  const k = size.width ? size.width / (maxX - minX || 1) : size.height! / (maxY - minY || 1);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = Math.random() * tot;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const x = px[lo * 2] + Math.random() * 2;
    const y = px[lo * 2 + 1] + Math.random() * 2;
    const edge = wt[lo] > 0.9;
    out.set([(x - cx) * k, -(y - cy) * k, (edge ? (Math.random() < 0.5 ? -1 : 1) : Math.random() * 2 - 1) * depth], i * 3);
  }
  return out;
}

function holoBadge(N: number) {
  return sampleDrawing(N, 400, 460, (ctx) => {
    // a shield with a five-pointed star
    const shield = new Path2D();
    shield.moveTo(200, 20);
    shield.bezierCurveTo(260, 55, 320, 62, 375, 58);
    shield.bezierCurveTo(382, 220, 330, 360, 200, 440);
    shield.bezierCurveTo(70, 360, 18, 220, 25, 58);
    shield.bezierCurveTo(80, 62, 140, 55, 200, 20);
    shield.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fill(shield);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 12;
    ctx.stroke(shield);
    ctx.lineWidth = 5;
    ctx.save();
    ctx.translate(200, 225);
    ctx.scale(0.8, 0.8);
    ctx.translate(-200, -225);
    ctx.stroke(shield);
    ctx.restore();
    const star = new Path2D();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 42 : 100;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = 200 + Math.cos(a) * r;
      const y = 225 + Math.sin(a) * r;
      if (i) star.lineTo(x, y);
      else star.moveTo(x, y);
    }
    star.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.fill(star);
    ctx.lineWidth = 6;
    ctx.stroke(star);
  }, { height: 1.55 }, 0.07);
}

/** A stills camera, sampled over the surfaces of a few solids so it reads in 3D. */
function holoCamera(N: number) {
  const out = new Float32Array(N * 3);
  const parts: { w: number; area: number; sample: () => [number, number, number] }[] = [];
  const boxPart = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) => {
    const area = 2 * (sx * sy + sy * sz + sx * sz);
    parts.push({
      w: 0, area,
      sample: () => {
        // a point on the surface, with extra weight on the edges
        const f = Math.floor(Math.random() * 3);
        const u = Math.random() < 0.3 ? (Math.random() < 0.5 ? 0 : 1) : Math.random();
        const v = Math.random() < 0.3 ? (Math.random() < 0.5 ? 0 : 1) : Math.random();
        const side = Math.random() < 0.5 ? -0.5 : 0.5;
        const p = f === 0 ? [side, u - 0.5, v - 0.5] : f === 1 ? [u - 0.5, side, v - 0.5] : [u - 0.5, v - 0.5, side];
        return [cx + p[0] * sx, cy + p[1] * sy, cz + p[2] * sz];
      },
    });
  };
  const cylPart = (cx: number, cy: number, cz: number, r: number, len: number) => {
    parts.push({
      w: 0, area: 2 * Math.PI * r * len + 2 * Math.PI * r * r,
      sample: () => {
        const a = Math.random() * Math.PI * 2;
        if (Math.random() < 0.7) return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + Math.random() * len];
        // the front glass: rings
        const rr = r * (Math.random() < 0.5 ? 1 : Math.random() < 0.5 ? 0.62 : Math.sqrt(Math.random()));
        return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, cz + len];
      },
    });
  };
  boxPart(0, 0, 0, 1.3, 0.78, 0.42); // body
  boxPart(0.0, 0.5, -0.02, 0.42, 0.24, 0.34); // viewfinder hump
  boxPart(-0.5, -0.02, 0.27, 0.24, 0.7, 0.14); // grip
  boxPart(0.4, 0.47, 0.0, 0.2, 0.1, 0.2); // dial
  cylPart(0.08, -0.03, 0.21, 0.29, 0.5); // lens
  const tot = parts.reduce((a, p) => a + p.area, 0);
  for (let i = 0; i < N; i++) {
    let r = Math.random() * tot;
    let part = parts[0];
    for (const p of parts) {
      if ((r -= p.area) <= 0) {
        part = p;
        break;
      }
    }
    out.set(part.sample(), i * 3);
  }
  return out;
}

/** An AK-47 in profile. */
function holoRifle(N: number) {
  return sampleDrawing(N, 640, 240, (ctx) => {
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    const shape = (path: Path2D) => {
      ctx.fill(path);
      ctx.stroke(path);
    };
    const poly = (pts: number[][]) => {
      const p = new Path2D();
      pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
      return p;
    };
    shape(poly([[18, 96], [160, 82], [160, 118], [34, 160], [14, 150]])); // stock
    shape(poly([[160, 74], [336, 74], [340, 116], [160, 118]])); // receiver
    shape(poly([[166, 74], [180, 64], [300, 64], [312, 74]])); // top cover
    shape(poly([[226, 116], [252, 116], [236, 182], [208, 176]])); // grip
    shape(poly([[250, 116], [262, 132], [276, 132], [282, 116]])); // trigger guard
    const mag = new Path2D();
    mag.moveTo(282, 116);
    mag.lineTo(320, 116);
    mag.quadraticCurveTo(330, 166, 362, 204);
    mag.lineTo(330, 220);
    mag.quadraticCurveTo(296, 176, 282, 116);
    mag.closePath();
    shape(mag); // curved magazine
    shape(poly([[336, 80], [446, 82], [446, 110], [340, 112]])); // handguard
    shape(poly([[336, 64], [486, 66], [486, 76], [336, 76]])); // gas tube
    shape(poly([[446, 88], [596, 88], [596, 98], [446, 100]])); // barrel
    shape(poly([[540, 62], [550, 62], [552, 88], [538, 88]])); // front sight
    shape(poly([[596, 84], [622, 84], [622, 102], [596, 102]])); // muzzle
  }, { width: 1.9 }, 0.06);
}

/* ---- set 4: photography ---- */
function buildPhoto(s: Stage, slots: Slot[]) {
  const g = s.sets[4];
  // a paper sweep: wall, curve, floor
  const W = 4.6;
  const pts: THREE.Vector2[] = [];
  const R = 0.9;
  pts.push(new THREE.Vector2(-2.8, 3.4)); // (z, y) top of the wall
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * (Math.PI / 2);
    pts.push(new THREE.Vector2(-2.8 + R + Math.cos(a) * R, R + Math.sin(a) * R));
  }
  pts.push(new THREE.Vector2(0.6, 0));
  const positions: number[] = [];
  const idx: number[] = [];
  pts.forEach((p, i) => {
    positions.push(-W / 2, p.y + 0.002, p.x, W / 2, p.y + 0.002, p.x);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const sweepGeo = new THREE.BufferGeometry();
  sweepGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sweepGeo.setIndex(idx);
  sweepGeo.computeVertexNormals();
  const sweep = new THREE.Mesh(sweepGeo, mat('#a9a59c', { roughness: 0.95, side: THREE.DoubleSide }));
  g.add(sweep);
  // crossbar and stands holding the roll
  g.add(cyl(0.05, 0.05, W + 0.4, mat('#cfcac0'), 0, 3.42, -2.82, 16).rotateZ(Math.PI / 2));
  for (const sx of [-W / 2 - 0.2, W / 2 + 0.2]) {
    const st = lightStand(3.45);
    st.position.set(sx, 0, -2.82);
    g.add(st);
  }

  // the print that appears on the backdrop after each frame
  const printMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });
  const print = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), printMat);
  print.position.set(0.1, 1.85, -2.77);
  const border = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 2.02), new THREE.MeshBasicMaterial({ color: '#f4f1ea', transparent: true, opacity: 0, toneMapped: false }));
  border.position.set(0.1, 1.85, -2.775);
  g.add(border, print);
  s.strobe.print = print;
  print.userData.border = border;

  // strobe light
  const strobe = new THREE.PointLight('#ffffff', 0, 9, 1.2);
  strobe.position.set(SET_X[4] - 0.3, 1.8, 0.2);
  s.pool.push({ light: strobe, set: 4 });
  s.scene.add(strobe);
  s.strobe.light = strobe;

  keyLight(s, 4, [-2.0, 3.2, 1.5], [0.1, 1.2, -2.6], new THREE.Color('#ffe3c4'), 20, 1, 1.4);
  keyLight(s, 4, [2.8, 3.4, 0.8], [0.1, 1.6, -2.6], TEAL.clone().multiplyScalar(1.3), 22, 4, 1.0);

  // a camera on a tripod facing the backdrop, with a lens built in code
  const tri = new THREE.Group();
  const head = 1.25;
  tri.add(cyl(0.02, 0.03, 0.4, black, 0, head - 0.2, 0, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const leg = cyl(0.014, 0.02, 1.15, black, 0, 0, 0, 6);
    leg.position.set(Math.cos(a) * 0.22, 0.52, Math.sin(a) * 0.22);
    leg.rotation.z = Math.cos(a) * 0.36;
    leg.rotation.x = -Math.sin(a) * 0.36;
    tri.add(leg);
  }
  tri.position.set(SET_X[4] + 0.9, 0, 2.05);
  s.scene.add(tri);
  s.sets[4].userData.tripod = tri;
  slots.push(
    {
      file: 'mirroless-camera', set: 4, at: [0.9, head, 2.05], size: 0.2, fit: 'w', rotY: Math.PI - 0.12, tap: 'strobe',
      done: (o) => {
        // add a lens on the mount (the model's front is +z, and it has no lens)
        const inner = o.children[0];
        const b = inOwnFrame(o, () => visibleBox(o));
        const sz = b.getSize(new THREE.Vector3());
        const h = sz.y;
        const lens = new THREE.Group();
        const barrel = cyl(h * 0.33, h * 0.31, h * 0.9, mat('#121416', { roughness: 0.35, metalness: 0.4 }), 0, 0, 0, 28);
        barrel.rotation.x = Math.PI / 2;
        const band = cyl(h * 0.34, h * 0.34, h * 0.1, mat('#b3112a', { roughness: 0.5 }), 0, 0, h * 0.32, 28);
        band.rotation.x = Math.PI / 2;
        const glass = new THREE.Mesh(new THREE.CircleGeometry(h * 0.27, 28), mat('#1a2a35', { roughness: 0.05, metalness: 0.9 }));
        glass.position.z = h * 0.451;
        lens.add(barrel, band, glass);
        lens.position.set((b.min.x + b.max.x) / 2, b.min.y + h * 0.47, b.max.z + h * 0.43);
        lens.traverse((m) => (m.userData.tap = 'strobe'));
        inner.add(lens);
      },
    },
    {
      file: 'softbox-light', set: 4, at: [-0.55, 0, 0.75], size: 2.1, rotY: faceToward(-0.55, 0.75, 0.1, -2.6), tap: 'strobe',
      done: (o, st) => {
        // make its diffuser glow when the strobe fires
        o.traverse((m: any) => {
          if (!m.isMesh) return;
          const mm = Array.isArray(m.material) ? m.material[0] : m.material;
          if (mm && 'emissive' in mm) {
            const lum = mm.color ? mm.color.r + mm.color.g + mm.color.b : 0;
            if (lum > 2.2) st.strobe.soft = mm;
          }
        });
      },
    },
  );
}

/** A print for the backdrop when there are no photos yet. */
function placeholderPrint(i: number) {
  const { c, ctx, tex } = canvasTex(600, 760);
  const hues = [['#2F7F86', '#F2A65A'], ['#C8456E', '#F2A65A'], ['#0E1417', '#2F7F86'], ['#8A8F8C', '#E9E4DA']][i % 4];
  const g = ctx.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, hues[0]);
  g.addColorStop(1, hues[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  // a light leak and a figure-like silhouette of light
  const r = ctx.createRadialGradient(c.width * 0.7, c.height * 0.3, 10, c.width * 0.7, c.height * 0.3, 420);
  r.addColorStop(0, 'rgba(255,240,220,.85)');
  r.addColorStop(1, 'rgba(255,240,220,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(14,20,23,.82)';
  ctx.beginPath();
  ctx.ellipse(c.width * 0.42, c.height * 0.38, 70, 88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(c.width * 0.12, c.height);
  ctx.quadraticCurveTo(c.width * 0.42, c.height * 0.42, c.width * 0.74, c.height);
  ctx.fill();
  ctx.fillStyle = 'rgba(233,228,218,.8)';
  ctx.font = '600 22px "Martian Mono Variable", monospace';
  ctx.fillText(`TOPSHOOTER  ${String(i + 1).padStart(2, '0')}`, 28, c.height - 30);
  tex.needsUpdate = true;
  return tex;
}

/* ---- set 5: post ---- */
function buildPost(s: Stage, slots: Slot[]) {
  const g = s.sets[5];
  slots.push({ file: 'video-editing-desk', set: 5, at: [-0.4, 0, -0.6], size: 2.0, fit: 'w', rotY: Math.PI, hide: /wood_floor|knitted|Material\.013/i });

  // reference monitor showing colour bars, so the grade reads at a glance
  const { c, ctx, tex } = canvasTex(512, 288);
  const bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
  bars.forEach((b, i) => {
    ctx.fillStyle = b;
    ctx.fillRect((i * c.width) / 7, 0, c.width / 7 + 1, c.height * 0.68);
  });
  const grad = ctx.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0, '#000');
  grad.addColorStop(1, '#fff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, c.height * 0.68, c.width, c.height * 0.14);
  // a skin-tone swatch strip
  ['#3b2219', '#5a3424', '#8d5a3f', '#b47b5a', '#d9a47f', '#f0c8a8'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect((i * c.width) / 6, c.height * 0.82, c.width / 6 + 1, c.height * 0.18);
  });
  tex.needsUpdate = true;
  const ref = new THREE.Group();
  ref.add(box(1.5, 0.88, 0.06, black, 0, 0, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.8), screenMat(tex));
  scr.position.z = 0.031;
  ref.add(scr);
  ref.position.set(1.55, 1.85, -1.4);
  ref.rotation.y = -0.4;
  const st = lightStand(1.45);
  st.position.set(1.55, 0, -1.4);
  g.add(ref, st);
  const refLight = new THREE.PointLight('#dfe8ff', 0, 3, 1.5);
  refLight.position.set(SET_X[5] + 1.4, 1.8, -0.9);
  s.pool.push({ light: refLight, set: 5 });
  s.scene.add(refLight);
  s.lights.push({ light: refLight, base: 2.5, order: 3 });

  // a grading panel: three trackballs and rings on a small console
  const panel = new THREE.Group();
  const bodyM = mat('#1d2226', { roughness: 0.5, metalness: 0.3 });
  panel.add(box(1.0, 0.1, 0.42, bodyM, 0, 0, 0));
  const ballCols = ['#3a3f44', '#3a3f44', '#3a3f44'];
  const balls: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 32), steel);
    ringM.rotation.x = Math.PI / 2;
    ringM.position.set(-0.3 + i * 0.3, 0.06, 0.02);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), mat(ballCols[i], { roughness: 0.15, metalness: 0.2 }));
    ball.position.set(-0.3 + i * 0.3, 0.07, 0.02);
    panel.add(ringM, ball);
    balls.push(ball);
  }
  const leds = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.02), new THREE.MeshBasicMaterial({ color: TUNGSTEN, toneMapped: false }));
  leds.rotation.x = -Math.PI / 2;
  leds.position.set(0, 0.051, -0.16);
  panel.add(leds);
  panel.rotation.x = 0.25;
  panel.position.set(1.0, 0.95, 0.95);
  panel.rotation.y = -0.15;
  const cart = new THREE.Group();
  cart.add(box(1.1, 0.04, 0.55, bodyM, 0, 0.86, 0));
  for (const [lx, lz] of [[-0.5, -0.22], [0.5, -0.22], [-0.5, 0.22], [0.5, 0.22]]) cart.add(cyl(0.018, 0.018, 0.86, steel, lx, 0.43, lz, 6));
  cart.position.set(1.0, 0, 0.95);
  cart.rotation.y = -0.15;
  g.add(cart, panel);
  panel.traverse((o) => (o.userData.tap = 'grade'));
  s.taps.push(panel);
  s.updaters.push((t, _dt, near) => {
    if (!near(5)) return;
    balls.forEach((b, i) => (b.rotation.y = t / (1400 + i * 300)));
  });
  keyLight(s, 5, [-2.6, 3.4, 2.4], [-0.4, 0.9, -0.5], new THREE.Color('#ffd7ae'), 30, 1, 1.1);
  keyLight(s, 5, [3, 3, 2], [1, 0.9, 0.9], TEAL.clone().multiplyScalar(1.3), 18, 4, 0.8);
}

/* ---- set 6: A&R, talent manager and music exec ---- */
function buildAR(s: Stage, slots: Slot[]) {
  const g = s.sets[6];
  // the wall: a neon A&R sign and the project, shining
  const W = 3.9;
  const H = 2.2;
  const wall = canvasTex(1024, 578);
  g.add(box(W + 0.16, H + 0.16, 0.05, black, 0, 2.45, -2.9));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), screenMat(wall.tex));
  screen.position.set(0, 2.45, -2.87);
  screen.userData.tap = 'shine';
  g.add(screen, cyl(0.02, 0.02, 1.35, black, -W / 2 + 0.2, 0.68, -2.92), cyl(0.02, 0.02, 1.35, black, W / 2 - 0.2, 0.68, -2.92));
  s.taps.push(screen);

  let boost = 0; // 0..1, set by a tap and fading out
  let boostAt = 0;
  s.shine = {
    pulse: () => {
      boostAt = performance.now();
      boost = 1;
    },
  };
  let fontReady = false;
  document.fonts.load('400 120px "Pinyon Script"').then(() => { fontReady = true; }).catch(() => {});
  const drawWall = (now: number, flick: boolean) => {
    const { ctx, c, tex } = wall;
    const w = c.width;
    const h = c.height;
    ctx.fillStyle = '#0b1013';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(233,228,218,.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    // neon sign
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '800 190px "Big Shoulders Display Variable", Impact, sans-serif';
    ctx.shadowColor = '#F2A65A';
    ctx.shadowBlur = flick ? 18 : 42;
    ctx.fillStyle = flick ? '#c98a4d' : '#ffd9a8';
    ctx.fillText('A&R', 56, 232);
    ctx.restore();
    ctx.fillStyle = 'rgba(233,228,218,.6)';
    ctx.font = '500 19px "Martian Mono Variable", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TALENT MANAGER / MUSIC EXEC', 62, 280);
    // the project, in a script face, glowing and slowly breathing
    const breathe = 0.5 + 0.5 * Math.sin(now / 900);
    const k = Math.min(1, 0.55 + 0.45 * breathe + boost * 0.9);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `400 ${fontReady ? 170 : 120}px "Pinyon Script", "Snell Roundhand", cursive`;
    for (const [blur, a] of [[70, 0.5], [34, 0.7], [12, 1]] as const) {
      ctx.shadowColor = `rgba(255,120,170,${a * k})`;
      ctx.shadowBlur = blur * (0.6 + 0.6 * k);
      ctx.fillStyle = `rgba(255,${200 + 40 * k},${215 + 30 * k},${0.35 + 0.65 * k})`;
      ctx.fillText('Foreplay', w * 0.4 + 20, 455);
    }
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = SLATE;
    ctx.font = '700 19px "Martian Mono Variable", monospace';
    ctx.fillText('CREATIVE PRODUCER / EXECUTIVE PRODUCER / DIRECTOR', w * 0.4 + 20, 520);
    tex.needsUpdate = true;
  };

  // a mixing console: cabinet, sloped top, faders and a row of level lights
  const wood = mat('#2b2420', { roughness: 0.7 });
  const consoleG = new THREE.Group();
  consoleG.add(box(2.1, 0.8, 0.72, wood, 0, 0.4, 0));
  const top = box(2.2, 0.1, 0.8, black, 0, 0.85, 0);
  top.rotation.x = 0.18;
  consoleG.add(top);
  const knobM = mat('#c9c3b6', { roughness: 0.4, metalness: 0.6 });
  const faderM = mat('#e9e4da', { roughness: 0.5 });
  for (let i = 0; i < 12; i++) {
    const x = -0.93 + i * 0.169;
    const slot = box(0.025, 0.012, 0.3, mat('#050607'), x, 0.909, 0.08);
    slot.rotation.x = 0.18;
    consoleG.add(slot);
    const cap = box(0.06, 0.03, 0.05, faderM, x, 0.925, 0.03 + (i % 5) * 0.045);
    cap.rotation.x = 0.18;
    consoleG.add(cap);
    const knob = cyl(0.026, 0.026, 0.03, knobM, x, 0.945, -0.22, 10);
    knob.rotation.x = 0.18;
    consoleG.add(knob);
  }
  const meterM = new THREE.MeshBasicMaterial({ color: '#F2A65A', toneMapped: false });
  const meters: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.012), meterM);
    m.position.set(-0.93 + i * 0.169, 0.99, -0.34);
    m.rotation.x = 0.18;
    m.geometry.translate(0, 0.05, 0);
    consoleG.add(m);
    meters.push(m);
  }
  consoleG.position.set(0, 0, 0.35);
  consoleG.traverse((o) => (o.userData.tap = 'shine'));
  g.add(consoleG);
  s.taps.push(consoleG);

  // a mic on a stand beside the console
  g.add(cyl(0.16, 0.18, 0.03, steel, 1.55, 0.015, 0.95, 24), cyl(0.012, 0.012, 1.28, steel, 1.55, 0.65, 0.95, 8));
  slots.push(
    { file: 'vintage_microphone', set: 6, at: [1.55, 1.27, 0.95], size: 0.34, rotY: -0.3, tap: 'shine' },
    { file: 'pa-speaker', set: 6, at: [-2.5, 0, -1.0], size: 1.6, rotY: Math.PI + 0.3, tap: 'shine' },
    { file: 'pa-speaker', set: 6, at: [2.5, 0, -1.1], size: 1.6, rotY: Math.PI - 0.3, tap: 'shine' },
  );

  const glow = new THREE.PointLight('#ffb45e', 0, 5, 1.6);
  glow.position.set(SET_X[6], 2.3, -2.0);
  s.scene.add(glow);
  s.pool.push({ light: glow, set: 6 });
  s.lights.push({ light: glow, base: 4, order: 3 });
  keyLight(s, 6, [-2.8, 3.4, 2.6], [0, 1.0, 0.3], TUNGSTEN, 34, 1, 1.1);
  keyLight(s, 6, [2.8, 3.2, 2.2], [0.4, 0.9, 0.3], TEAL.clone().multiplyScalar(1.3), 22, 2, 0.9);

  let lastFlick = false;
  let last = 0;
  s.updaters.push((t, _dt, near) => {
    if (!near(6)) return;
    boost = Math.max(0, 1 - (t - boostAt) / 1600) * (boostAt ? 1 : 0);
    meters.forEach((m, i) => (m.scale.y = 0.25 + 0.75 * Math.abs(Math.sin(t / (260 + i * 40) + i))));
    const flick = Math.sin(t / 110) > 0.992;
    if (t - last > 60 || flick !== lastFlick) {
      last = t;
      lastFlick = flick;
      drawWall(t, flick);
    }
  });
  drawWall(performance.now(), false);
}

/* ---- set 7: about and booking ---- */
function buildAbout(s: Stage, slots: Slot[]) {
  const g = s.sets[7];
  // an apple box with the clapperboard leaning on it
  const apple = mat('#8a6a48', { roughness: 0.8 });
  g.add(box(0.5, 0.2, 0.3, apple, 0.85, 0.1, 0.75));
  // a field monitor on a stand, showing the call sheet
  const { c, ctx, tex } = canvasTex(480, 300);
  ctx.fillStyle = '#0E1417';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = 'rgba(233,228,218,.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);
  ctx.fillStyle = SLATE;
  ctx.font = '800 64px "Big Shoulders Display Variable", Impact, sans-serif';
  ctx.fillText('CALL SHEET', 40, 104);
  ctx.font = '500 18px "Martian Mono Variable", monospace';
  ctx.fillStyle = '#F2A65A';
  ctx.fillText('TOPSHOOTER CREATIVES', 40, 150);
  ctx.fillStyle = 'rgba(233,228,218,.75)';
  ctx.fillText('WORLDWIDE', 40, 184);
  ctx.fillText('BOOKING OPEN', 40, 218);
  ctx.fillStyle = '#e5484d';
  ctx.beginPath();
  ctx.arc(c.width - 52, 52, 9, 0, Math.PI * 2);
  ctx.fill();
  tex.needsUpdate = true;
  const mon = new THREE.Group();
  mon.add(box(0.78, 0.5, 0.06, black, 0, 0, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.45), screenMat(tex));
  scr.position.z = 0.031;
  mon.add(scr);
  mon.position.set(2.05, 1.45, -0.5);
  mon.rotation.y = -0.45;
  const st = lightStand(1.2);
  st.position.set(2.05, 0, -0.5);
  g.add(mon, st);

  keyLight(s, 7, [-2.8, 3.4, 2.4], [-0.4, 0.6, 0.3], TUNGSTEN, 40, 1, 1.2);
  keyLight(s, 7, [2.8, 3.6, 1.8], [0.9, 0.3, 0.7], new THREE.Color('#ffe9cf'), 24, 2, 0.8);
  const r = fresnelRig(s, 7, [-2.6, 1.8], 1.8, [-0.4, 0.8, 0.3]);
  slots.push(
    { file: 'director-chair', set: 7, at: [-0.4, 0, 0.2], size: 1.25, rotY: 0.32, tap: 'clap' },
    { file: 'fresnel-light', set: 7, at: r.pos, size: 0.55, rotY: r.rotY },
    { file: 'c-stand', set: 7, at: [-2.0, 0, -1.6], size: 2.6, rotY: 1.2 },
    {
      file: 'clapperboard', set: 7, at: [0.85, 0.2, 0.86], size: 0.55, fit: 'w', rotY: -0.25, tap: 'clap',
      done: (o, st2) => {
        o.rotation.x = -0.18;
        const pivot = hingeFlap(o);
        if (pivot) st2.clap.flaps.push({ pivot, at: -1 });
      },
    },
  );
}

/** Wrap the clapperboard's flap in a pivot at its hinge so it can snap shut. */
function hingeFlap(o: THREE.Group): THREE.Object3D | null {
  let flap: THREE.Object3D | null = null;
  o.traverse((m) => {
    if (/flap/i.test(m.name) && (m as THREE.Mesh).isMesh && !flap) flap = m;
  });
  if (!flap) return null;
  const f = flap as THREE.Object3D;
  const inner = o.children[0];
  return inOwnFrame(o, () => {
    // hinge: the flap's bottom-left corner; with `o` at the origin, world = inner's frame
    const fb = new THREE.Box3().setFromObject(f);
    const pivot = new THREE.Object3D();
    pivot.position.set(fb.min.x, fb.min.y, (fb.min.z + fb.max.z) / 2);
    inner.add(pivot);
    pivot.updateMatrixWorld(true);
    pivot.attach(f);
    return pivot;
  });
}

/* ------------------------------------------------------------------ */
/* the intro: the slate claps, then the lights come up one by one       */

function lightsOnAt(t: number, order: number) {
  // each light comes on at its own moment, with a quick flicker
  const start = 700 + order * 170;
  const k = clamp((t - start) / 380, 0, 1);
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const flick = Math.sin(k * 40) > 0.2 ? 1 : 0.25;
  return easeOut(k) * flick;
}

/* ------------------------------------------------------------------ */
/* lights: only the two sets nearest the camera are lit                 */

// Every lit pixel loops over every light in the scene, and a change in the
// number of lights recompiles every material. So the scene always holds the
// same number of lights: the real ones for the two nearest sets, topped up
// with unlit stand-ins.
const SPOT_SLOTS = 5;
const POINT_SLOTS = 2;
function applyLightWindow(s: Stage, camX: number) {
  const near = SET_X.map((x, i) => [Math.abs(x - camX), i]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((v) => v[1]);
  let spots = 0;
  let points = 0;
  for (const p of s.pool) {
    const on = near.includes(p.set);
    p.light.visible = on;
    if (on) (p.light as THREE.SpotLight).isSpotLight ? spots++ : points++;
  }
  s.padSpots.forEach((d, k) => (d.visible = k < SPOT_SLOTS - spots));
  s.padPoints.forEach((d, k) => (d.visible = k < POINT_SLOTS - points));
}

/* ------------------------------------------------------------------ */
/* boot                                                                 */

export async function startSet(canvas: HTMLCanvasElement, opts: { skipIntro: boolean; startShot: number }) {
  performance.mark('ts-start');
  const lowPower = window.matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, powerPreference: 'high-performance' });
  } catch {
    document.documentElement.classList.add('no-webgl');
    window.dispatchEvent(new CustomEvent('ts:intro-done'));
    return;
  }
  // Pixel cost is the biggest lever on weak GPUs. Start at a sensible cap and
  // let the loop below trade resolution for frame rate if it has to.
  const prCap = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.5);
  const prFloor = 0.7;
  renderer.setPixelRatio(prCap);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = INK.clone();
  scene.fog = new THREE.FogExp2(INK.getHex(), 0.045);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);

  const urlsEl = document.getElementById('model-urls');
  const urls: Record<string, string> = urlsEl ? JSON.parse(urlsEl.textContent || '{}') : {};

  const s: Stage = {
    renderer, scene, camera, composer, grade, lowPower, urls,
    sets: SET_X.map((x) => {
      const g = new THREE.Group();
      g.userData.x = x;
      scene.add(g);
      return g;
    }),
    lights: [],
    lightsOn: 0,
    intro: { start: performance.now(), t: 0, done: false },
    pool: [],
    padSpots: [],
    padPoints: [],
    gradeNow: { ...GRADES.teal, lift: [...GRADES.teal.lift], gamma: [...GRADES.teal.gamma], gain: [...GRADES.teal.gain] },
    gradeTarget: GRADES.teal,
    gradeId: 'teal',
    cam: { x: 0, y: 1.7, z: 7.5, tx: 0, ty: 1.5, fov: 38 },
    pointer: new THREE.Vector2(9, 9),
    parallax: new THREE.Vector2(),
    taps: [],
    updaters: [],
    strobe: { at: -1e9, prints: [], idx: 0 },
    clap: { at: -1e9, flaps: [] },
  };
  // sets are placed in world space: move their contents along x
  s.sets.forEach((g, i) => g.position.set(SET_X[i], 0, 0));

  scene.add(new THREE.HemisphereLight('#3a6a70', '#0b0f11', 0.35));
  const fill = new THREE.DirectionalLight('#9fc3c8', 0.25);
  fill.position.set(10, 8, 10);
  scene.add(fill);

  const slots: Slot[] = [];
  buildFloor(s);
  await buildHero(s, slots);
  buildPrompt(s, slots);
  buildMusic(s, slots);
  buildAI(s, slots);
  buildPhoto(s, slots);
  buildPost(s, slots);
  buildAR(s, slots);
  buildAbout(s, slots);

  // stand-in lights: unlit, they only keep the light count constant
  for (let i = 0; i < SPOT_SLOTS; i++) {
    const d = new THREE.SpotLight('#000000', 0);
    scene.add(d);
    s.padSpots.push(d);
  }
  for (let i = 0; i < POINT_SLOTS; i++) {
    const d = new THREE.PointLight('#000000', 0);
    scene.add(d);
    s.padPoints.push(d);
  }
  applyLightWindow(s, 0);

  // the photos for the backdrop (placeholders until real ones are added).
  // Small prints, no mipmaps: they sit on one backdrop and are never seen small.
  const printEl = document.getElementById('print-urls');
  const printUrls: string[] = printEl ? JSON.parse(printEl.textContent || '[]') : [];
  const printLoader = new THREE.TextureLoader();
  s.strobe.prints = printUrls.length ? printUrls.map((u) => {
    const t = printLoader.load(u);
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    return t;
  }) : [0, 1, 2, 3].map(placeholderPrint);
  // put them on the GPU one at a time while the page is idle, so the first
  // flash doesn't have to upload anything
  const warm = [...s.strobe.prints];
  const warmNext = () => {
    const t = warm.shift();
    if (!t) return;
    if (t.image) renderer.initTexture(t);
    setTimeout(warmNext, 220);
  };
  // after the intro, so it never competes with the entrance
  window.addEventListener(opts.skipIntro || reduceMotion() ? 'ts:models-ready' : 'ts:intro-done', () => setTimeout(warmNext, 1500), { once: true });

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const urlFor = (f: string) => urls[f] ?? `/models/${f}.glb`;
  const cache = new Map<string, Promise<THREE.Group>>();
  const load = (f: string) => {
    if (!cache.has(f)) cache.set(f, loader.loadAsync(urlFor(f)).then((g) => g.scene));
    return cache.get(f)!.then((sc) => sc.clone(true));
  };

  const skipIntro = opts.skipIntro || reduceMotion();
  if (!skipIntro) {
    // the slate is plain page markup, drawn from the first paint; the set waits behind it
    s.intro.start = performance.now();
  } else {
    s.intro.done = true;
    s.lightsOn = 1;
    // no slate this time: keep the stage dark until the props are in, then fade it up
    const rootEl = document.documentElement;
    rootEl.classList.add('stage-wait');
    const show = () => rootEl.classList.remove('stage-wait');
    window.addEventListener('ts:models-ready', show, { once: true });
    setTimeout(show, 6000);
  }

  /* ---- props, in stages: only the set on screen gates the entrance ---- */
  const loadSet = (set: number) =>
    Promise.allSettled(
      slots
        .filter((slot) => slot.set === set)
        .map(async (slot) => {
          const sc = await load(slot.file);
          const o = fit(slot, sc, lowPower);
          o.position.x -= SET_X[slot.set];
          s.sets[slot.set].add(o);
          if (slot.tap) s.taps.push(o);
          slot.done?.(o, s);
        }),
    );
  /** compile a set's materials and draw it once, so its first real frame is cheap */
  const readySet = async (set: number) => {
    s.sets.forEach((g, k) => (g.visible = k === set));
    applyLightWindow(s, SET_X[set]);
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      /* older drivers: compile on first draw instead */
    }
    performance.mark('ts-compiled-' + set);
    await prewarm([set]);
  };
  const breathe = () => new Promise<void>((r) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 60)));
  // sets come in one at a time; one the camera reaches early jumps the queue
  const requested = new Map<number, Promise<void>>();
  let chain: Promise<void> = Promise.resolve();
  const bringIn = (i: number) => {
    if (!requested.has(i)) {
      chain = chain
        .then(async () => {
          await loadSet(i);
          await breathe();
          await readySet(i);
          await breathe();
        })
        .catch(() => {});
      requested.set(i, chain);
    }
    return requested.get(i)!;
  };
  const startSetIdx = KEYS[Math.min(opts.startShot, KEYS.length - 1)].set;
  const order = SET_X.map((_, i) => i).sort((a, b) => Math.abs(a - startSetIdx) - Math.abs(b - startSetIdx));
  (async () => {
    requested.set(order[0], Promise.resolve());
    performance.mark('ts-loading-first');
    await loadSet(order[0]);
    performance.mark('ts-first-loaded');
    await readySet(order[0]);
    performance.mark('ts-first-ready');
    arm();
    window.dispatchEvent(new CustomEvent('ts:models-ready'));
    // while the entrance plays, only fetch the other files (no decoding yet)
    const rest = [...new Set(slots.filter((slot) => slot.set !== order[0]).map((slot) => slot.file))];
    rest.forEach((f) => fetch(urlFor(f)).catch(() => {}));
    // then, once the entrance is over, bring the other sets in one at a time
    await new Promise<void>((resolve) => {
      if (skipIntro) setTimeout(resolve, 500);
      else {
        window.addEventListener('ts:intro-done', () => setTimeout(resolve, 600), { once: true });
        setTimeout(resolve, 20000);
      }
    });
    for (const i of order.slice(1)) await bringIn(i);
  })();
  /** Draw each set once into a tiny target while the slate is held, so geometry
   *  and textures are already on the GPU when the camera first reaches them.
   *  One set at a time, with a breath in between. */
  async function prewarm(which: number[]) {
    try {
      const rt = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType });
      const was = s.sets.map((g) => g.visible);
      for (const i of which) {
        s.sets.forEach((g, k) => (g.visible = k === i));
        const culled: THREE.Object3D[] = [];
        s.sets[i].traverse((o) => {
          if (o.frustumCulled && ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints)) {
            o.frustumCulled = false;
            culled.push(o);
          }
        });
        applyLightWindow(s, SET_X[i]);
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        culled.forEach((o) => (o.frustumCulled = true));
        await new Promise((r) => setTimeout(r, 24));
      }
      s.sets.forEach((g, k) => (g.visible = was[k]));
      rt.dispose();
    } catch {
      /* it is only a warm-up */
    }
  }
  // hold the slate until the set is ready, but never for long
  function arm() {
    if (s.intro.armed) return;
    s.intro.armed = true;
  }
  // the slate is held until the set is ready; on a very slow machine, go anyway
  setTimeout(arm, 6000);

  // apply a fixed camera at the starting shot
  measure();
  const start = KEYS[Math.min(opts.startShot, KEYS.length - 1)];
  const c0 = camFor(start, start, 0);
  Object.assign(s.cam, c0);

  /* ---- events from the page ---- */
  window.addEventListener('ts:grade', (e) => setGrade(s, (e as CustomEvent).detail as GradeId));
  window.addEventListener('ts:strobe', () => fireStrobe(s));
  window.addEventListener('pointermove', (e) => {
    s.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    s.parallax.set(s.pointer.x, s.pointer.y);
    const hit = hitAt(s, e.clientX, e.clientY, e.target);
    document.documentElement.classList.toggle('over-prop', !!hit);
  }, { passive: true });
  window.addEventListener('click', (e) => {
    const hit = hitAt(s, e.clientX, e.clientY, e.target);
    if (hit) tap(s, hit);
  });

  const resize = () => {
    const w = innerWidth;
    const h = innerHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    grade.uniforms.res.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
  };
  resize();
  window.addEventListener('resize', resize);

  /* ---- the loop ---- */
  let last = performance.now();
  let prevX = s.cam.x;
  let blur = 0;
  let visible = true;
  document.addEventListener('visibilitychange', () => (visible = !document.hidden));
  const root = document.documentElement;
  let ema = 16.7;
  let level = 0;
  let sinceCheck = 0;
  let lastChange = performance.now() + 3500; // leave the intro alone
  const LEVELS = [1, 0.85, 0.72, 0.6];
  const applyLevel = () => {
    renderer.setPixelRatio(Math.max(prFloor, prCap * LEVELS[level]));
    resize();
    lastChange = performance.now();
  };
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    // a full-screen video or the viewer covers the set: let the video have the GPU
    if (!visible || root.classList.contains('hold-render')) {
      last = now;
      return;
    }
    // nothing is on screen yet (the slate or a dark stage covers the canvas): don't spend the
    // main thread drawing, it is needed to load and compile the set
    if (!s.intro.done && !s.intro.armed) {
      last = now;
      return;
    }
    if (root.classList.contains('stage-wait')) {
      last = now;
      return;
    }
    const rawMs = now - last;
    const dt = Math.min(rawMs / 1000, 0.1);
    last = now;

    // keep the frame rate up by trading resolution, a step at a time
    if (rawMs > 0) ema += (Math.min(rawMs, 600) - ema) * 0.1;
    if (++sinceCheck >= 24 && now - lastChange > 1600) {
      sinceCheck = 0;
      if (ema > 23 && level < LEVELS.length - 1) {
        level = Math.min(LEVELS.length - 1, level + (ema > 55 ? 2 : 1));
        applyLevel();
      } else if (ema < 14.5 && level > 0 && now - lastChange > 6000) {
        level--;
        applyLevel();
      }
    }

    runIntro(s, rawMs);

    // where the dolly should be
    const p = progressAt(window.scrollY);
    const i = Math.floor(p);
    const f = p - i;
    const a = KEYS[clamp(i, 0, KEYS.length - 1)];
    const b = KEYS[clamp(i + 1, 0, KEYS.length - 1)];
    const target = camFor(a, b, f);
    const k = reduceMotion() ? 1 : 1 - Math.exp(-dt * 6.5);
    s.cam.x = lerp(s.cam.x, target.x, k);
    s.cam.y = lerp(s.cam.y, target.y, k);
    s.cam.z = lerp(s.cam.z, target.z, k);
    s.cam.tx = lerp(s.cam.tx, target.tx, k);
    s.cam.ty = lerp(s.cam.ty, target.ty, k);
    s.cam.fov = lerp(s.cam.fov, target.fov, k);
    const px = reduceMotion() ? 0 : s.parallax.x * 0.18;
    const py = reduceMotion() ? 0 : s.parallax.y * 0.1;
    camera.position.set(s.cam.x + px, s.cam.y + py, s.cam.z);
    camera.lookAt(s.cam.tx + px * 0.3, s.cam.ty, 0);
    if (Math.abs(camera.fov - s.cam.fov) > 0.01) {
      camera.fov = s.cam.fov;
      camera.updateProjectionMatrix();
    }

    // focus pull while moving
    const speed = Math.abs(s.cam.x - prevX) / Math.max(dt, 0.001);
    prevX = s.cam.x;
    blur = lerp(blur, reduceMotion() ? 0 : clamp(speed * 0.18, 0, 1.6), 0.15);
    grade.uniforms.blur.value = blur;

    // only draw the sets near the camera
    const near = (set: number) => Math.abs(SET_X[set] - s.cam.x) < 16;
    // until the lights come up, only the slate is on screen: props that finish
    // loading early would otherwise show up lit by the lens light alone
    const lit = s.intro.done || s.intro.t > 650;
    s.sets.forEach((g, idx) => (g.visible = lit && near(idx)));
    if (s.intro.done && s.intro.armed) s.sets.forEach((_, idx) => near(idx) && !requested.has(idx) && bringIn(idx));
    applyLightWindow(s, s.cam.x);

    // lights
    const t = s.intro.t;
    s.lights.forEach((l) => {
      const on = s.intro.done ? 1 : lightsOnAt(t, l.order);
      const flick = l.glow ? (Math.sin(now / 90) > 0.985 ? 0.6 : 1) : 1;
      l.light.intensity = l.base * on * flick;
      if (l.beam) (l.beam.material as THREE.ShaderMaterial).uniforms.uOn.value = on;
      if (l.glow) l.glow.opacity = on * flick;
    });

    s.updaters.forEach((u) => u(now, dt, near));
    runStrobe(s, now);
    runClaps(s, now);
    blendGrade(s, dt);
    grade.uniforms.time.value = now / 1000;

    composer.render(dt);
  };
  requestAnimationFrame(frame);
}

function camFor(a: Key, b: Key, f: number) {
  const aspect = innerWidth / innerHeight;
  const stacked = matchMedia(STACKED).matches;
  const ease = easeInOut(f);
  const sideOf = (k: Key) => (stacked ? k.pdx ?? 0 : k.dx);
  // single column: pull back so the whole set-up fits the width, and frame it high
  const pullOf = () => (stacked ? Math.max(0, 1.35 - aspect) * 5.2 + 1.2 : aspect < 1.45 ? 1.2 : 0);
  const tyOf = (k: Key) => k.ty + (stacked ? k.pty ?? -0.55 : 0);
  const x = lerp(SET_X[a.set] + sideOf(a), SET_X[b.set] + sideOf(b), ease);
  const crane = Math.sin(Math.PI * f) * (a.set !== b.set ? 0.45 : 0);
  const fov = lerp(a.fov, b.fov, ease) + (stacked ? 4 : 0);
  let z = lerp(a.z, b.z, ease) + pullOf();
  let scale = 1;
  if (stacked) {
    // a tall, narrow screen only sees a slice of the set: back off until the
    // lights and speakers at the edges of the set fit the width
    const half = (k: Key) => 3.25 + Math.abs(sideOf(k)) * 0.6;
    const need = lerp(half(a), half(b), ease) / (Math.tan((fov * Math.PI) / 360) * aspect);
    if (need > z) {
      scale = need / z;
      z = need;
    }
  }
  return {
    x,
    // the set sits in the upper part of the screen above the text; keep it there when we back off
    y: lerp(a.y, b.y, ease) + crane + (stacked ? 0.45 * scale : 0),
    z,
    tx: x,
    ty: stacked
      ? lerp(a.ty, b.ty, ease) + lerp(a.pty ?? -0.55, b.pty ?? -0.55, ease) * scale - (scale > 1 ? 0.07 * 2 * z * Math.tan((fov * Math.PI) / 360) : 0)
      : lerp(tyOf(a), tyOf(b), ease),
    fov,
  };
}

function runIntro(s: Stage, dtMs: number) {
  if (s.intro.done) return;
  // the clock only runs once the set is ready, and a hitch can never fast-forward
  // it: at most a few frames pass at once
  if (s.intro.armed) s.intro.t += Math.min(dtMs, 48) * INTRO_SPEED;
  const t = s.intro.t;
  const fire = (name: string) => window.dispatchEvent(new CustomEvent(name));
  // the slate is page markup: clap, then it drops away while the lights come up
  if (t >= 300 && !s.intro.clapped) {
    s.intro.clapped = true;
    fire('ts:clap');
  }
  if (t >= 520 && !s.intro.out) {
    s.intro.out = true;
    fire('ts:slate-out');
  }
  const lastOn = 700 + 7 * 170 + 400;
  s.lightsOn = clamp((t - 700) / 900, 0, 1);
  if (t > 1250 && !s.intro.started) {
    s.intro.started = true;
    fire('ts:intro-done');
  }
  if (t > lastOn) {
    s.intro.done = true;
    s.lightsOn = 1;
  }
}

/** How far the model's flap is already open, so shutting closes it flat. */
function flapOpenAngle(pivot: THREE.Object3D) {
  if (pivot.userData.openAngle !== undefined) return pivot.userData.openAngle as number;
  const mesh = pivot.children[0] as THREE.Mesh;
  const pos = mesh.geometry.getAttribute('position');
  // vertices in the pivot's frame (the flap's own transform relative to it)
  mesh.updateMatrix();
  const v = new THREE.Vector3();
  const pts: THREE.Vector3[] = [];
  let maxX = 0;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix);
    pts.push(v.clone());
    maxX = Math.max(maxX, v.x);
  }
  // the lowest point near the far end gives the slope of the flap's underside
  let lowY = Infinity;
  for (const p of pts) if (p.x > maxX * 0.85) lowY = Math.min(lowY, p.y);
  const ang = Math.atan2(lowY, maxX);
  pivot.userData.openAngle = clamp(ang, 0, 0.8);
  return pivot.userData.openAngle;
}

function runClaps(s: Stage, now: number) {
  s.clap.flaps.forEach((f) => {
    if (f.at < 0) return;
    const t = now - f.at;
    const open = flapOpenAngle(f.pivot);
    let ang = 0;
    if (t < 220) ang = easeOut(t / 220) * 0.25;
    else if (t < 330) ang = 0.25 - easeOut((t - 220) / 110) * (0.25 + open);
    else if (t < 900) ang = -open;
    else if (t < 1300) ang = -open + easeInOut((t - 900) / 400) * open;
    else f.at = -1;
    f.pivot.rotation.z = ang;
  });
}

/* ---- taps ---- */
const ray = new THREE.Raycaster();
function hitAt(s: Stage, x: number, y: number, target: EventTarget | null) {
  // only when the pointer is on the stage, not on the page's text
  if (!(target instanceof Element) || !target.closest('[data-stage-hit]')) return null;
  ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), s.camera);
  const objs = s.taps.filter((o) => {
    let p: THREE.Object3D | null = o;
    while (p && p.parent && p.parent !== s.scene) p = p.parent;
    return p ? p.visible : true;
  });
  const hits = ray.intersectObjects(objs, true);
  for (const h of hits) {
    let o: THREE.Object3D | null = h.object;
    while (o && !o.userData.tap) o = o.parent;
    if (o) return o.userData.tap as string;
  }
  return null;
}

function tap(s: Stage, what: string) {
  if (what === 'strobe') fireStrobe(s);
  if (what === 'holo') s.holo?.next();
  if (what === 'gels') s.gels?.next();
  if (what === 'prompt') s.prompt?.next();
  if (what === 'shine') s.shine?.pulse();
  if (what === 'grade') {
    const order: GradeId[] = ['teal', 'film', 'mono', 'log', 'clean'];
    const next = order[(order.indexOf(s.gradeId) + 1) % order.length];
    setGrade(s, next);
    window.dispatchEvent(new CustomEvent('ts:grade-changed', { detail: next }));
  }
  if (what === 'clap') s.clap.flaps.forEach((f) => (f.at = performance.now()));
  if (what === 'rec') window.dispatchEvent(new CustomEvent('ts:rec'));
}

function fireStrobe(s: Stage) {
  if (performance.now() - s.strobe.at < 700) return;
  s.strobe.at = performance.now();
  s.strobe.idx = (s.strobe.idx + 1) % s.strobe.prints.length;
  const print = s.strobe.print;
  if (print) {
    const m = print.material as THREE.MeshBasicMaterial;
    m.map = s.strobe.prints[s.strobe.idx];
    m.needsUpdate = true;
  }
  window.dispatchEvent(new CustomEvent('ts:flash'));
}

function runStrobe(s: Stage, now: number) {
  const t = now - s.strobe.at;
  const flash = t < 0 ? 0 : Math.exp(-t / 90);
  if (s.strobe.light) s.strobe.light.intensity = flash * 60;
  if (s.strobe.soft) {
    (s.strobe.soft as any).emissive?.setScalar(flash * 2);
  }
  s.grade.uniforms.flash.value = reduceMotion() ? 0 : flash * 0.55 * (Math.abs(s.cam.x - SET_X[4]) < 6 ? 1 : 0);
  const print = s.strobe.print;
  if (print) {
    const k = clamp((t - 120) / 900, 0, 1);
    const o = s.strobe.at < 0 ? 0 : easeOut(k);
    (print.material as THREE.MeshBasicMaterial).opacity = o;
    ((print.userData.border as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = o;
  }
}

function setGrade(s: Stage, id: GradeId) {
  if (!GRADES[id]) return;
  s.gradeId = id;
  s.gradeTarget = GRADES[id];
}

function blendGrade(s: Stage, dt: number) {
  const k = 1 - Math.exp(-dt * 6);
  const n = s.gradeNow;
  const g = s.gradeTarget;
  for (const key of ['lift', 'gamma', 'gain'] as const) for (let i = 0; i < 3; i++) n[key][i] = lerp(n[key][i], g[key][i], k);
  for (const key of ['sat', 'contrast', 'split', 'grain', 'vignette'] as const) n[key] = lerp(n[key], g[key], k);
  const u = s.grade.uniforms;
  u.lift.value.fromArray(n.lift);
  u.gamma.value.fromArray(n.gamma);
  u.gain.value.fromArray(n.gain);
  u.sat.value = n.sat;
  u.contrast.value = n.contrast;
  u.split.value = n.split;
  u.grain.value = n.grain;
  u.vignette.value = n.vignette;
}
