// Portline's look kit: colours, materials, rounded boxes and the stage for every port model.
// TOY is the original toy palette (livery, signal and map-overlay colours); PORT is the port's own palette grouped by what
// a colour is for. Rule of area: the larger the surface, the quieter the colour (see AGENTS.md section 2).
// Originally derived from the toy airport kit; it is now owned by the port and has no dependency on it.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createMapStage} from './stage.js';

export const TOY = {
  bg: '#dfe6fa', // beyond the map
  ground: '#d5def7', // the lavender lot
  groundDeep: '#c3cff3', // shaded strips, verges
  road: '#e6eaf8', // roads and the apron, a touch lighter than the lot
  lane: '#ffffff', // lane dashes
  bay: '#f2b33a', // parking and stand lines (the reference's yellow bay outlines)
  blue: '#3166ea', // the brand blue: cabs, frames
  roof: '#4a85f0', // the reference's roofs read lighter than the cabs
  blueDeep: '#2448c8',
  blueLight: '#8fb0f7', // light blue trims, hubs
  wall: '#7fa6f2', // the reference's light-blue warehouse walls
  white: '#f6f8fd',
  panel: '#e9edf8',
  shade: '#c9d1ea', // cool grey-lavender for undersides, fences
  navy: '#1a2440', // tyres, glass, the dark parts
  glass: '#22304f',
  yellow: '#f2b33a', // forklifts and work machines only
  teal: '#21b3a3', // the second livery
  orange: '#ff8a3d', // a third livery dot, sparingly
  green: '#7fdaa0', // tree crowns
  greenDeep: '#4fbf7d',
  trunk: '#b08a6a',
  red: '#e5484d', // beacons
  cardboard: '#e3b07a',
};

const matCache = new Map();
/**
 * The port's shared material (cached). Not limited to a toy finish: choose the finish the real surface has.
 *   matte (default)  rough 0.55, no coat: concrete, rubber, weathered paint, canvas
 *   paint: true      adds a clearcoat (default 0.35; pass clearcoat: 0.1 for satin, 0 for a dead-matte paint)
 *   metal            bare or painted steel: metal <= 0.5 with rough 0.35-0.7
 * Rules of thumb live in AGENTS.md section 2; any value outside them is allowed with one JSDoc line saying why.
 */
export function toyMat(color, {rough = 0.55, metal = 0, paint = false, clearcoat = 0.35, emissive = null, opacity = 1} = {}) {
  const key = [color, rough, metal, paint, paint ? clearcoat : 0, emissive, opacity].join('|');
  if (matCache.has(key)) return matCache.get(key);
  const m = paint
    ? new THREE.MeshPhysicalMaterial({color, roughness: rough, metalness: metal, clearcoat, clearcoatRoughness: 0.35})
    : new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal});
  if (emissive) {
    m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = 1;
  }
  if (opacity < 1) {
    m.transparent = true;
    m.opacity = opacity;
    m.depthWrite = false;
  }
  matCache.set(key, m);
  return m;
}

const geoCache = new Map();
/** a rounded box, cached by size; r is the bevel radius. Use the radius the real edge has: r = 0 (or < 0.006 via rb) is a
 *  sharp box, a generous r gives the chunky look. Neither is required. */
export function rbox(w, h, d, r = Math.min(w, h, d) * 0.12, segs = 3) {
  const key = [w, h, d, r, segs].map((v) => +v.toFixed(3)).join('|');
  if (!geoCache.has(key)) geoCache.set(key, new RoundedBoxGeometry(w, h, d, segs, Math.min(r, Math.min(w, h, d) / 2 - 1e-3)));
  return geoCache.get(key);
}

/** a mesh that casts and receives shadows */
export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** text or a logo on a transparent canvas texture, for liveries, signs and dock numbers (Inter, bold) */
export function labelTexture(text, {color = TOY.blue, bg = null, w = 1024, h = 256, font = 'italic 800 150px Inter, system-ui, sans-serif', align = 'center'} = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }
  g.fillStyle = color;
  g.font = font;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, align === 'center' ? w / 2 : 24, h / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * The port's stage. `look` picks the lighting and tone:
 *   'world'    (default) the map / film look: neutral tone mapping, soft lavender fill, wide soft shadows
 *   'neutral'  for judging colour and form (the bench): grey backdrop, white fill, no tint, so a colour reads as itself
 * `near` is the camera's near plane (5 m by default; use 0.5 for close-ups of small objects). `st.setShadowSpan(half)`
 * fits the shadow box to the scene.
 */
export function createPortStage(canvas, {fov = 28, near = 5, look = 'world'} = {}) {
  const neutral = look === 'neutral';
  const st = createMapStage(canvas, {bg: neutral ? NEUTRAL.bg : TOY.bg, fov, near});
  st.scene.fog.near = 700;
  st.scene.fog.far = 1400;
  st.renderer.toneMapping = THREE.NeutralToneMapping;
  st.renderer.toneMappingExposure = neutral ? 1.0 : 0.93;
  st.scene.traverse((o) => {
    if (o.isHemisphereLight) {
      o.color.set(neutral ? NEUTRAL.sky : '#f3f6ff');
      o.groundColor.set(neutral ? NEUTRAL.ground : '#c7d0ee');
      o.intensity = 1.0;
    }
  });
  st.sun.intensity = 2.2;
  st.sun.color.set('#ffffff');
  st.sun.shadow.radius = 6;
  st.gtao.blendIntensity = 0.75;
  return st;
}

/** the neutral look's backdrop and fill: no hue, so colours are judged as themselves */
const NEUTRAL = {bg: '#c9ccd1', sky: '#ffffff', ground: '#b4b7bc'};

export const PORT = {
  // ground & surfaces (largest areas, low saturation)
  ground: {concrete: '#aca9a2', kerb: '#9c9b95', rail: '#3d4149', rubber: '#1d2026'},
  // water (desaturated teal-navy, three depth layers)
  water: {surface: '#284554', deep: '#1f3542', floor: '#182934'},
  // structure (steel, walls, hulls' dark paint)
  structure: {steel: '#545d68', steelDark: '#353b44', wire: '#7d8794', hull: '#25354d', hullLight: '#2f486d'},
  // vegetation (natural muted greens, bark; accents only on small parts)
  vegetation: {leaf: ['#4b6938', '#587942', '#66894d'], pine: ['#446245', '#50704e'], bark: '#5e3e2f', barkRed: '#8a5138'},
  // signal & safety (saturated, small parts only)
  signal: {cope: '#d49b27', beacon: '#e5484d', work: '#f2b33a'},
};

/**
 * Scale classes and the person who fits each (toy metres). `k` is the class's size against the real thing, measured from
 * what the port already has: containers 3.6 m high vs ISO 2.59 m (k ~ 1.35), GSE ~ 1.5, cars/ships/houses ~ 1.
 * A person is built at 1.75 m and placed with scale = human/1.75; every human-facing feature is a fraction of the
 * human height (see AGENTS.md section 1b), so it stays right in any class.
 */
export const SCALE_CLASS = {
  terminal: {k: 1.35, human: 2.4}, // containers, chassis, terminal tractors, reach stackers, gates, quay cranes
  gse: {k: 1.5, human: 2.6}, // ground equipment (forklift, follow-me) in kit/parts.js
  real: {k: 1.0, human: 1.75}, // cars, police cruiser, ships' decks and houses, trees, fences
};
