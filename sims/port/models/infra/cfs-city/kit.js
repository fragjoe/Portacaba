// Shared helpers of the CFS kit: palette, materials, the Kit merger, brand marks, plates and decals, ribbed walls and roof sheets.

import * as THREE from 'three';
import {TOY, PORT, toyMat, rbox} from '../../../core/style.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const lerp = (a, b, t) => a + (b - a) * t;
const PI = Math.PI;
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = PI * 2;
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();

/** colours style.js does not carry, sampled from the reference frames */
const AIRSIDE = {
  wall: '#c9c7c0', // structure: warehouse cladding, warm light grey (was a lavender-white; large area stays quiet)
  interior: '#d3d9ee', // the lit inside of an open dock
  interiorDeep: '#bcc5e3',
  wing: '#dce2f3', // wings and fairings, a step down from the white fuselage
  hub: '#e8ecf6',
  post: '#98a3c6', // fence posts and rails
  pane: '#eef1fb', // translucent fence panels
  window: '#9cb2ef', // city block windows, periwinkle
  slat: '#dfe4f2', // roll-up shutters
  pallet: '#c99a62',
  tealLight: '#8fdcd2', // the kestrel cheatline
  tealDeep: '#178f83',
  steel: '#c3cbe3', // gear legs, exhaust cones
};

const LIVERY = {
  aurora: {name: 'AURORA', main: TOY.blue, light: TOY.blueLight, deep: TOY.blueDeep, reg: 'AU-NBA', mark: 'aurora'},
  kestrel: {name: 'KESTREL', main: TOY.teal, light: AIRSIDE.tealLight, deep: AIRSIDE.tealDeep, reg: 'KS-TRL', mark: 'kestrel'},
};

// ------------------------------------------------------------------------------------------------ materials
let MATS = null;
function mats() {
  if (MATS) return MATS;
  MATS = {
    white: toyMat(TOY.white),
    paintWhite: toyMat(TOY.white, {paint: true, rough: 0.5}),
    panel: toyMat(TOY.panel),
    wall: toyMat(AIRSIDE.wall, {rough: 0.72}),
    roof: toyMat(PORT.structure.hullLight, {rough: 0.62}), // structure: large area, steel blue-grey (was the bright toy roof blue)
    blue: toyMat(TOY.blue, {rough: 0.5}),
    blueDeep: toyMat(TOY.blueDeep, {rough: 0.5}),
    blueLight: toyMat(TOY.blueLight, {rough: 0.5}),
    navy: toyMat(TOY.navy, {rough: 0.7}),
    glass: toyMat(TOY.glass, {rough: 0.16}),
    shade: toyMat(TOY.shade, {rough: 0.6}),
    wing: toyMat(AIRSIDE.wing, {paint: true, rough: 0.5}),
    hub: toyMat(AIRSIDE.hub, {rough: 0.42}),
    steel: toyMat(AIRSIDE.steel, {rough: 0.45}),
    tyre: toyMat(TOY.navy, {rough: 0.82}),
    green: toyMat(PORT.vegetation.leaf[1], {rough: 0.72}),
    greenDeep: toyMat(PORT.vegetation.leaf[0], {rough: 0.72}),
    trunk: toyMat(PORT.vegetation.bark, {rough: 0.8}),
    post: toyMat(AIRSIDE.post, {rough: 0.45}),
    pane: toyMat(AIRSIDE.pane, {opacity: 0.55, rough: 0.3}),
    window: toyMat(AIRSIDE.window, {rough: 0.4}),
    cardboard: toyMat(TOY.cardboard, {rough: 0.82}),
    pallet: toyMat(AIRSIDE.pallet, {rough: 0.85}),
    slat: toyMat(AIRSIDE.slat, {rough: 0.6}),
    fan: toyMat('#2c3a5e', {rough: 0.5}),
    // the inside of openings: seen from inside (BackSide) and kept out of the shadow so it reads lit, like the reference's docks
    room: sideMat(AIRSIDE.interior, THREE.BackSide, 0.9),
    roomDeep: sideMat(AIRSIDE.interiorDeep, THREE.BackSide, 0.9),
    hold: sideMat('#9ba7cc', THREE.DoubleSide, 0.85),
  };
  return MATS;
}
const SIDE = new Map();
function sideMat(color, side, rough) {
  const key = `${color}|${side}|${rough}`;
  if (!SIDE.has(key)) SIDE.set(key, new THREE.MeshStandardMaterial({color, roughness: rough, side}));
  return SIDE.get(key);
}
const paint = (color) => toyMat(color, {paint: true, rough: 0.48});

// ------------------------------------------------------------------------------------------------ geometry kit
/** keep only position, normal, uv and drop the index, so anything merges with anything */
function clean(g) {
  const out = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(out.attributes)) if (!['position', 'normal', 'uv'].includes(k)) out.deleteAttribute(k);
  if (!out.attributes.normal) out.computeVertexNormals();
  if (!out.attributes.uv) out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  out.morphAttributes = {};
  out.clearGroups();
  return out;
}
/** a non-indexed geometry mirrored in z, its triangles turned so they still face out */
function mirrorZ(g) {
  const out = clean(g);
  out.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1));
  for (const a of Object.values(out.attributes)) {
    const n = a.itemSize;
    for (let t = 0; t < a.count; t += 3) {
      for (let c = 0; c < n; c++) {
        const i1 = (t + 1) * n + c;
        const i2 = (t + 2) * n + c;
        const tmp = a.array[i1];
        a.array[i1] = a.array[i2];
        a.array[i2] = tmp;
      }
    }
    a.needsUpdate = true;
  }
  return out;
}
/** a lathe with a rounded-rectangle profile: a cylinder (or a tapered one) with soft edges, axis y, centred */
const GEO = new Map();
const cached = (key, make) => {
  if (!GEO.has(key)) GEO.set(key, make());
  return GEO.get(key);
};
function rcyl(rb, rt, h, b = 0.12, seg = 32) {
  return cached(`rcyl|${rb}|${rt}|${h}|${b}|${seg}`, () => {
    const bb = Math.min(b, h / 2 - 1e-3, Math.min(rb, rt) - 1e-3);
    const pts = [new THREE.Vector2(1e-4, -h / 2)];
    const arc = (cx, cy, a0, a1) => {
      for (let k = 0; k <= 4; k++) {
        const a = lerp(a0, a1, k / 4);
        pts.push(new THREE.Vector2(cx + bb * Math.cos(a), cy + bb * Math.sin(a)));
      }
    };
    arc(rb - bb, -h / 2 + bb, -PI / 2, 0);
    arc(rt - bb, h / 2 - bb, 0, PI / 2);
    pts.push(new THREE.Vector2(1e-4, h / 2));
    return new THREE.LatheGeometry(pts, seg);
  });
}
/** a lathe from [r, a] pairs along y (a increasing = normals out) */
const lathe = (pairs, seg = 40) => new THREE.LatheGeometry(pairs.map(([r, a]) => new THREE.Vector2(r, a)), seg);

class Kit {
  constructor() {
    this.parts = new Map();
  }
  add(mat, geo, m) {
    const g = clean(geo);
    if (m) g.applyMatrix4(m);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  box(mat, w, h, d, x, y, z, r = null, rx = 0, ry = 0, rz = 0) {
    return this.add(mat, rbox(w, h, d, r ?? Math.min(w, h, d) * 0.2), mat4(x, y, z, rx, ry, rz));
  }
  /** a plain box for small repeated ribs (bevels under 5 cm never show) */
  flat(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    return this.add(mat, cached(`box|${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d)), mat4(x, y, z, rx, ry, rz));
  }
  /** a soft-edged cylinder; axis 'y' | 'x' | 'z' */
  cyl(mat, rb, rt, h, x, y, z, axis = 'y', b = 0.12, seg = 32) {
    const m = axis === 'x' ? mat4(x, y, z, 0, 0, -PI / 2) : axis === 'z' ? mat4(x, y, z, PI / 2, 0, 0) : mat4(x, y, z);
    return this.add(mat, rcyl(rb, rt, h, b, seg), m);
  }
  freeze() {
    return [...this.parts].map(([mat, list]) => ({mat, geo: mergeGeometries(list, false)}));
  }
  build() {
    return thaw(this.freeze());
  }
}
/** a Group from a frozen kit; geometry and materials are shared, not copied */
function thaw(frozen, group = new THREE.Group()) {
  for (const {geo, mat} of frozen) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !mat.transparent && mat.side !== THREE.BackSide;
    m.receiveShadow = !mat.userData.noShadow && mat.side !== THREE.BackSide;
    group.add(m);
  }
  return group;
}
/** a square bar between two points, built at its true length so the bevels never stretch */
function bar(K, mat, a, b, w, r = 0.06) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / len));
  K.add(mat, rbox(w, len, w, r, 1), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1)));
}
const once = (make) => {
  let v = null;
  return () => (v ??= make());
};

/**
 * a tapered slab (wings, fins, tailplanes): a rounded box chord x thickness x span, the span along +z from 0, the
 * chord centred on x = 0 at the root. Toward the tip the chord and the thickness shrink, the leading edge sweeps back
 * by `sweep` and the slab rises by `rise`. Normals follow the deformation, so the bevels stay soft.
 */
function taperedSlab({root, tip, span, tRoot, tTip, sweep, rise = 0, r = 0.45}) {
  const g = clean(rbox(root, tRoot, span, Math.min(tRoot * r, root * 0.3), 4));
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const ks = tip / root;
  const kt = tTip / tRoot;
  const shift = root / 2 - sweep - tip / 2; // the chord centre's x at the tip
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = z / span + 0.5;
    const s = lerp(1, ks, t);
    const q = lerp(1, kt, t);
    pos.setXYZ(i, x * s + shift * t, y * q + rise * t, t * span);
    // the normal goes through the inverse transpose of the deformation's jacobian
    const a = s;
    const b = q;
    const c = (x * (ks - 1) + shift) / span;
    const d = (y * (kt - 1) + rise) / span;
    const nx = nor.getX(i) / a;
    const ny = nor.getY(i) / b;
    const nz = -c * nx - d * ny + nor.getZ(i);
    const l = Math.hypot(nx, ny, nz) || 1;
    nor.setXYZ(i, nx / l, ny / l, nz / l);
  }
  return g;
}

// ------------------------------------------------------------------------------------------------ textures
const SRGB = THREE.SRGBColorSpace;
const FONT = (weight, px, italic = false) => `${italic ? 'italic ' : ''}${weight} ${px}px Inter, "Segoe UI", system-ui, sans-serif`;
function rr(g, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = SRGB;
  t.anisotropy = 8;
  return t;
}
const TEX = new Map();
/** text on a rounded plate (bg null = transparent); returns {tex, aspect} */
function plate(text, {bg = TOY.blue, fg = '#ffffff', px = 92, h = 150, padX = 0.42, radius = 0.26, weight = 800, italic = false} = {}) {
  const key = ['plate', text, bg, fg, px, h, padX, radius, weight, italic].join('|');
  if (TEX.has(key)) return TEX.get(key);
  const m = document.createElement('canvas').getContext('2d');
  m.font = FONT(weight, px, italic);
  const w = Math.ceil(m.measureText(text).width + 2 * h * padX);
  const tex = canvasTex(w, h, (g) => {
    if (bg) {
      rr(g, 1, 1, w - 2, h - 2, h * radius);
      g.fillStyle = bg;
      g.fill();
    }
    g.font = FONT(weight, px, italic);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + px * 0.04);
  });
  const out = {tex, aspect: w / h};
  TEX.set(key, out);
  return out;
}
/** the brand marks: 'aurora' (a rising sun of arcs), 'kestrel' (a gull wing), 'cube' (the cube mark) */
function drawMark(g, kind, cx, cy, s, color) {
  g.save();
  g.translate(cx, cy);
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineCap = 'round';
  if (kind === 'aurora') {
    g.lineWidth = s * 0.13;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.arc(0, s * 0.32, s * (0.36 + 0.24 * k), PI * 1.06, PI * 1.94);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, s * 0.32, s * 0.17, PI, TAU);
    g.closePath();
    g.fill();
  } else if (kind === 'kestrel') {
    g.beginPath();
    g.moveTo(-s * 0.95, -s * 0.12);
    g.quadraticCurveTo(-s * 0.42, -s * 0.62, s * 0.02, s * 0.12);
    g.quadraticCurveTo(s * 0.42, -s * 0.62, s * 0.95, -s * 0.12);
    g.quadraticCurveTo(s * 0.4, -s * 0.2, s * 0.02, s * 0.56);
    g.quadraticCurveTo(-s * 0.4, -s * 0.2, -s * 0.95, -s * 0.12);
    g.fill();
  } else {
    // an isometric cube, the reference's app-icon language
    const k = s * 0.62;
    const top = [
      [0, -k],
      [k * 0.87, -k * 0.5],
      [0, 0],
      [-k * 0.87, -k * 0.5],
    ];
    const poly = (pts, a) => {
      g.globalAlpha = a;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
    };
    poly(top, 0.62);
    poly([[-k * 0.87, -k * 0.5], [0, 0], [0, k], [-k * 0.87, k * 0.5]], 1);
    poly([[k * 0.87, -k * 0.5], [0, 0], [0, k], [k * 0.87, k * 0.5]], 0.82);
    g.globalAlpha = 1;
  }
  g.restore();
}
/** a mark on a transparent square, optionally in a filled disc; mirror = drawn flipped left-right */
function markTex(kind, {fg = '#ffffff', disc = null, mirror = false, size = 512} = {}) {
  const key = ['mark', kind, fg, disc, mirror, size].join('|');
  if (TEX.has(key)) return TEX.get(key);
  const tex = canvasTex(size, size, (g, w, h) => {
    if (mirror) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    if (disc) {
      g.fillStyle = disc;
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.48, 0, TAU);
      g.fill();
    }
    drawMark(g, kind, w / 2, h / 2, w * (disc ? 0.3 : 0.44), fg);
  });
  TEX.set(key, tex);
  return tex;
}
const DECAL = new Map();
function decalMat(tex) {
  if (!DECAL.has(tex)) {
    const m = new THREE.MeshStandardMaterial({map: tex, transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    m.depthWrite = false;
    DECAL.set(tex, m);
  }
  return DECAL.get(tex);
}
/** a flat decal facing +z, h tall */
function decal(tex, aspect, h) {
  const m = new THREE.Mesh(cached(`plane|${aspect.toFixed(4)}|${h}`, () => new THREE.PlaneGeometry(h * aspect, h)), decalMat(tex));
  m.receiveShadow = true;
  return m;
}


/**
 * vertical ribs on a wall, in the wall's own frame (x along it, y up, the face at z = 0, ribs out toward +z).
 * top(x) = the wall's height at x; gaps = [[x0, x1, yTop]] where ribs only run from yTop up.
 */
function ribs(K, mat, frame, x0, x1, top, {pitch = 0.78, w = 0.17, d = 0.07, gaps = [], y0 = 0} = {}) {
  const n = Math.floor((x1 - x0) / pitch);
  const off = (x1 - x0 - n * pitch) / 2;
  for (let k = 0; k <= n; k++) {
    const x = x0 + off + k * pitch;
    if (x < x0 + 0.25 || x > x1 - 0.25) continue;
    let yb = y0;
    for (const [a, b, yt] of gaps) if (x > a && x < b) yb = Math.max(yb, yt);
    const yt = top(x) - 0.05;
    if (yt - yb < 0.15) continue;
    K.add(mat, cached(`rib|${w}|${d}`, () => new THREE.BoxGeometry(w, 1, d)), frame.clone().multiply(mat4(x, (yb + yt) / 2, d / 2, 0, 0, 0, 1, yt - yb, 1)));
  }
}
/** a wall slab from an outline (x, y pairs in the wall frame) with rectangular holes [x0, y0, x1, y1], t thick behind z = 0 */
function wallSlab(outline, holes = [], t = 0.4) {
  const sh = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [a, b, c, d] of holes) {
    sh.holes.push(new THREE.Path([new THREE.Vector2(a, b), new THREE.Vector2(c, b), new THREE.Vector2(c, d), new THREE.Vector2(a, d)]));
  }
  const g = new THREE.ExtrudeGeometry(sh, {depth: t, bevelEnabled: false, curveSegments: 4});
  g.translate(0, 0, -t);
  return g;
}
/** a sloped roof sheet with ribs running down the slope: from (a: [x, y]) high edge to (b) low edge in the x-y plane,
 *  spanning z0..z1; the sheet's top faces up. Ribs every pitch along z. */
function roofSheet(K, matRoof, ax, ay, bx, by, z0, z1, {t = 0.32, pitch = 0.92, over = 0.55, frame = new THREE.Matrix4()} = {}) {
  const len = Math.hypot(bx - ax, by - ay);
  const ang = Math.atan2(by - ay, bx - ax);
  const cx = (ax + bx) / 2;
  const cy = (ay + by) / 2;
  const L = len + over * 2;
  const Z = z1 - z0 + over * 2;
  const m = frame.clone().multiply(mat4(cx, cy, (z0 + z1) / 2, 0, 0, ang));
  K.add(matRoof, rbox(L, t, Z, 0.12, 2), m);
  const n = Math.floor((Z - 0.6) / pitch);
  for (let k = 0; k <= n; k++) {
    const z = -Z / 2 + 0.3 + (Z - 0.6 - n * pitch) / 2 + k * pitch;
    K.add(matRoof, cached(`rrib|${L.toFixed(3)}`, () => new THREE.BoxGeometry(L - 0.2, 0.1, 0.2)), m.clone().multiply(mat4(0, t / 2 + 0.04, z)));
  }
  return m;
}


export {AIRSIDE, FONT, Kit, TEX, cached, canvasTex, clean, decal, drawMark, markTex, mats, once, plate, rcyl, ribs, roofSheet, rr, thaw, wallSlab};
