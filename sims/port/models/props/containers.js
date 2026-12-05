// Portline's ISO containers: the loose cargo prop carried by every mover and stacked on ship and yard. Toy metres,
// y up, origin at the bottom centre. Scale contract (shared with vehicles.js and infra.js): a 40 ft box is
// 16.0 x 3.6 x 3.4 (L x H x W), a 20 ft box 8.0.
//
//   buildToyContainer({len, color, id, line, logo, reefer}) -> {group, len, H, W}        origin: bottom centre;
//                                        logo: 'white' prints the Koneksea logo in place of the line's name
//   buildContainerField(list)                              -> {group, count, setVisible(i, on)}  instanced stacks
//   lineOf(key)                                             -> the shipping line's printed name for a livery key
import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {mats, tpl, rb, canvasTex} from '../../core/parts.js';
import {logoPlate} from '../../core/logos.js';
import {SCALE} from '../../core/scale.js';

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const ISO = {L40: 12.192, L20: 6.096, H: 2.591, W: 2.438}; // ISO 668
const LEGACY = {L40: 16.0, L20: 8.0, H: 3.6, W: 3.4}; // the old 1.35x box, for the film family only (core/scale.js)
const dims = () => (SCALE.legacy ? LEGACY : ISO);
/** the 40 / 20 ft container (L40, L20, H, W) and what follows from it; values follow the page's scale (core/scale.js) */
export const BOX = {
  get L40() {return dims().L40;},
  get L20() {return dims().L20;},
  get H() {return dims().H;},
  get W() {return dims().W;},
  /** chassis deck height: a loaded box sits on it */
  DECK: 1.5,
  /** the top of a box on a chassis (also where a spreader lands on it) */
  get ON_CHASSIS() {return this.DECK + this.H;},
  /** distance between rows of boxes in a stack or yard block: one box width */
  get ROW() {return this.W;},
};
export const CONTAINER_COLORS = {
  aurora: '#2f486d',
  kestrel: '#2d5a4c',
  white: '#d8d6cf',
  sky: '#4a6484',
  navy: '#25354d',
  orange: '#c46d36',
  lavender: '#8c3b32',
  steel: '#7a8086',
  rust: '#8c3b32',
};
const LINES = {aurora: 'AURORA LINE', kestrel: 'KESTREL', navy: 'NORTHBAY', white: '', sky: 'AURORA LINE', orange: 'CARGOVIVA', lavender: '', steel: ''};

// ================================================================ the container (a detailed one: the hero and the movers)
/** a corrugated ISO box: ribbed sides, top and bottom rails, 8 corner castings, doors with 4 lock rods at -x, the BIC
 *  code on the sides and doors, the line's name on the sides. reefer: a white machinery front with a grille at +x. */
export function buildToyContainer({len = BOX.L40, color = TOY.blue, id = 'AURU 482113 9', line = 'AURORA LINE', logo = null, reefer = false, type = 'dry'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const H = BOX.H;
  const W = BOX.W;
  const hl = len / 2;
  const hw = W / 2;
  const zk = hw / 1.7; // z positions below were drawn for the legacy 3.4 m width; they follow BOX.W
  const body = paint(color, 0.58);
  const deep = paint(new THREE.Color(color).multiplyScalar(0.78).getStyle(), 0.6);
  tpl(`box|${type}|${len}|${color}|${id}|${line}|${logo}|${reefer}`, (P) => {
    if (type === 'isoTank') {
      // 20/40 ft ISO tank frame + white cylindrical tank
      for (const s of [-1, 1]) {
        P.ext(deep, -hl, hl, 0.0, 0.26, s > 0 ? hw - 0.14 : -hw - 0.02, s > 0 ? hw + 0.02 : -hw + 0.14, 0.04);
        P.ext(deep, -hl, hl, H - 0.24, H, s > 0 ? hw - 0.14 : -hw - 0.02, s > 0 ? hw + 0.02 : -hw + 0.14, 0.04);
      }
      for (const xs of [-1, 1]) for (const s of [-1, 1]) P.ext(deep, xs > 0 ? hl - 0.28 : -hl, xs > 0 ? hl : -hl + 0.28, 0, H, s > 0 ? hw - 0.28 : -hw, s > 0 ? hw : -hw + 0.28, 0.04);
      P.cyl(M.white, hw * 0.86, hw * 0.86, len - 0.6, 0, H * 0.5, 0, 'x', 24);
      P.cyl(deep, hw * 0.89, hw * 0.89, 0.22, -hl * 0.45, H * 0.5, 0, 'x', 24);
      P.cyl(deep, hw * 0.89, hw * 0.89, 0.22, hl * 0.45, H * 0.5, 0, 'x', 24);
      return;
    }
    if (type === 'flatRack') {
      // Heavy-duty floor + 2 fixed/folding end bulkheads
      P.ext(deep, -hl, hl, 0.0, 0.46, -hw, hw, 0.06);
      for (const xs of [-1, 1]) {
        const x0 = xs > 0 ? hl - 0.36 : -hl;
        const x1 = xs > 0 ? hl : -hl + 0.36;
        P.ext(body, x0, x1, 0.46, H, -hw, hw, 0.05);
      }
      return;
    }
    P.ext(body, -hl + 0.12, hl - 0.12, 0.18, type === 'openTop' ? H - 0.28 : H - 0.14, -hw + 0.06, hw - 0.06, 0.08);
    // corrugation: vertical ribs proud of each side
    const n = Math.floor((len - 0.8) / 0.62);
    for (let i = 0; i < n; i++) {
      const x = -hl + 0.5 + (i + 0.5) * ((len - 1.0) / n);
      for (const s of [-1, 1]) P.ext(deep, x - 0.13, x + 0.13, 0.32, H - 0.3, s * hw - 0.03, s * hw + 0.03, 0.03);
    }
    for (let i = 0; i < Math.floor(len / 1.2); i++) {
      const x = -hl + 0.6 + i * 1.2;
      P.ext(deep, x - 0.2, x + 0.2, H - 0.16, H - 0.08, -hw + 0.2, hw - 0.2, 0.03);
    }
    // rails and corner posts
    // everything stays inside the ISO envelope (len x H x W): the stacks sit 0.1 apart
    const zin = (s, a, b) => (s > 0 ? [hw - a, hw + b] : [-hw - b, -hw + a]);
    const xin = (s, a, b) => (s > 0 ? [hl - a, hl + b] : [-hl - b, -hl + a]);
    for (const s of [-1, 1]) {
      P.ext(deep, -hl, hl, 0.0, 0.26, ...zin(s, 0.12, 0.02), 0.05);
      P.ext(deep, -hl, hl, H - 0.24, H, ...zin(s, 0.12, 0.02), 0.05);
    }
    for (const xs of [-1, 1]) for (const s of [-1, 1]) P.ext(deep, ...xin(xs, 0.34, 0.0), 0, H, ...zin(s, 0.34, 0.0), 0.05);
    for (const xs of [-1, 1]) for (const s of [-1, 1]) for (const y of [0.14, H - 0.14]) P.ext(M.chassis, ...xin(xs, 0.42, 0.02), y - 0.14, y + 0.14, ...zin(s, 0.42, 0.02), 0.04);
    // doors at -x: two leaves, 4 lock rods with handles
    P.ext(deep, -hl - 0.04, -hl + 0.1, 0.26, H - 0.24, -hw + 0.18, hw - 0.18, 0.04);
    for (const z of [-1.2, -0.42, 0.42, 1.2].map((v) => v * zk)) {
      P.cyl(M.steel, 0.05, 0.05, H - 0.6, -hl - 0.09, H / 2, z, 'y', 8);
      P.ext(M.steel, -hl - 0.14, -hl - 0.06, 1.25, 1.33, z - 0.02, z + 0.3 * zk, 0.02);
    }
    P.ext(M.chassis, -hl - 0.06, -hl + 0.05, 0.3, H - 0.3, -0.03, 0.03, 0.01);
    // the reefer's machinery end at +x
    if (reefer) {
      P.ext(M.white, hl - 0.1, hl + 0.06, 0.26, H - 0.24, -hw + 0.18, hw - 0.18, 0.05);
      P.ext(M.chassis, hl + 0.04, hl + 0.1, 1.9, 3.0, -1.2 * zk, 0.2 * zk, 0.06);
      P.ext(M.ink, hl + 0.04, hl + 0.1, 0.6, 1.5, -1.2 * zk, 1.2 * zk, 0.06);
      P.ext(toyMat('#22b35f', {emissive: '#22b35f'}), hl + 0.06, hl + 0.12, 2.3, 2.5, 0.6 * zk, 1.0 * zk, 0.03);
    }
    // prints: the line on both sides, the BIC code top right on the sides and on the doors
    if (logo) for (const s of [-1, 1]) logoPlate(P, logo, Math.min(0.75, len * 0.05), s > 0 ? -len * 0.08 : len * 0.08, H * 0.52, s * (hw + 0.035), s > 0 ? 0 : PI);
    else if (line) for (const s of [-1, 1]) P.text(line, {fg: '#ffffff', px: 110}, Math.min(0.9, len * 0.06), s > 0 ? -len * 0.08 : len * 0.08, H * 0.52, s * (hw + 0.035), s > 0 ? 0 : PI);
    for (const s of [-1, 1]) P.text(id, {fg: '#ffffff', px: 80}, 0.34, s > 0 ? hl - 2.0 : -hl + 2.0, H - 0.55, s * (hw + 0.035), s > 0 ? 0 : PI);
    P.text(id, {fg: '#ffffff', px: 80}, 0.3, -hl - 0.15, H - 0.6, 0.7 * zk, -PI / 2);
    P.text(reefer ? '45R1' : len > 10 ? '45G1' : '22G1', {fg: '#ffffff', px: 80}, 0.26, -hl - 0.15, H - 0.95, 0.7 * zk, -PI / 2);
  }, group);
  return {group, len, H, W, roll() {}};
}

/** many boxes, one InstancedMesh per length (the stacks on the ship and in the yard).
 *  list: [{x, y, z, len, ry, color}] with (x, y, z) the bottom centre */
export function buildContainerField(list) {
  const group = new THREE.Group();
  const ribTex = canvasTex('ribs-ind', 512, 64, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = (i + 0.5) * (w / 26);
      g.fillStyle = 'rgba(26,28,32,0.20)';
      g.fillRect(x - 4, 0, 8, h);
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.fillRect(x + 4, 0, 3, h);
    }
    g.fillStyle = 'rgba(24,26,30,0.26)';
    g.fillRect(0, 0, w, 5);
    g.fillRect(0, h - 5, w, 5);
  });
  const byLen = new Map();
  list.forEach((b, i) => {
    const k = b.len > 10 ? 40 : 20;
    if (!byLen.has(k)) byLen.set(k, []);
    byLen.get(k).push({...b, src: i});
  });
  // where each box of the list went: its instanced mesh and index, the rail mesh, its matrix (for setVisible)
  const where = new Array(list.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const col = new THREE.Color();
  for (const [k, items] of byLen) {
    const L = k === 40 ? BOX.L40 : BOX.L20;
    const geo = rb(L - 0.06, BOX.H - 0.04, BOX.W - 0.06, 0.1).clone();
    const mat = new THREE.MeshStandardMaterial({map: ribTex, roughness: 0.72});
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    im.castShadow = im.receiveShadow = true;
    items.forEach((b, i) => {
      e.set(0, b.ry ?? 0, 0);
      q.setFromEuler(e);
      m4.compose(V3(b.x, (b.y ?? 0) + BOX.H / 2, b.z), q, V3(1, 1, 1));
      im.setMatrixAt(i, m4);
      im.setColorAt(i, col.set(b.color ?? TOY.blue));
      where[b.src] = {im, i, m: m4.clone(), rails: []};
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    group.add(im);
    // the dark top and bottom side rails, so the stacks read as separate boxes
    const rail = new THREE.InstancedMesh(rb(L, 0.24, 0.2, 0.05), toyMat('#26292e', {rough: 0.76}), items.length * 4);
    rail.castShadow = false;
    rail.receiveShadow = true;
    const off = new THREE.Vector3();
    items.forEach((b, i) => {
      e.set(0, b.ry ?? 0, 0);
      q.setFromEuler(e);
      let k = 0;
      for (const y of [0.12, BOX.H - 0.12]) for (const s of [-1, 1]) {
        off.set(0, 0, s * (BOX.W / 2 - 0.06)).applyQuaternion(q);
        m4.compose(V3(b.x + off.x, (b.y ?? 0) + y, b.z + off.z), q, V3(1, 1, 1));
        rail.setMatrixAt(i * 4 + k, m4);
        where[b.src].rails.push({im: rail, i: i * 4 + k, m: m4.clone()});
        k++;
      }
    });
    rail.instanceMatrix.needsUpdate = true;
    group.add(rail);
  }
  // hide a box of the list (index into list) while a mover carries it, show it again when it is back
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const setVisible = (i, on) => {
    const w = where[i];
    if (!w) return;
    for (const p of [w, ...w.rails]) {
      p.im.setMatrixAt(p.i, on ? p.m : zero);
      p.im.instanceMatrix.needsUpdate = true;
    }
  };
  return {group, count: list.length, setVisible};
}
export const lineOf = (key) => LINES[key] ?? '';
