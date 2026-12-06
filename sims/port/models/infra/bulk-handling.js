// Dry-bulk handling infrastructure for Kijing/Pier A1: level-luffing portal crane with grab & buffer hopper,
// covered/trough belt conveyor, transfer tower, and coal/mineral stockpile prism.
// @scale real (interacts directly with real-scale barge/bulker holds; AGENTS.md §1b & Aturan §5.2).
import * as THREE from 'three';
import {TOY, PORT, toyMat} from '../../core/style.js';
import {tpl, mats, rb, cylG, canvasTex} from '../../core/parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});

const PAL = {
  portal: '#354866', // structure: portal frame
  boom: PORT.signal.yellow, // signal: crane boom & cab accent
  house: '#dcdcd8', // structure: machinery house
  steel: PORT.structure.steelMid, // structure: hopper & tower steel
  hood: '#9aa3b2', // structure: conveyor hood
  coal: '#2f333b', // cargo
  limestone: '#b8b4a8', // cargo
  bauxite: '#a86744', // cargo
};

function bulkTex(kind, seed) {
  const base = kind === 'limestone' ? [175, 171, 160] : kind === 'bauxite' ? [164, 100, 66] : [48, 52, 60];
  return canvasTex(`bulk-grain|${kind}|${seed}`, 256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
    g.fillRect(0, 0, w, h);
    let s = seed;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 4500; i++) {
      const d = Math.floor((rnd() - 0.5) * 34);
      g.fillStyle = `rgb(${clamp(base[0] + d, 10, 240)},${clamp(base[1] + d, 10, 240)},${clamp(base[2] + d, 10, 240)})`;
      g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3);
    }
  }, {repeat: true});
}

/**
 * Level-luffing portal crane with 16 CBM clamshell grab and quay-side buffer hopper.
 * Origin at ground/rail centre (y = 0); waterside boom extends toward -z.
 * @scale real
 * @returns {{group: THREE.Group, setSlew: Function, setLuff: Function, setHoist: Function, setGrab: Function, railGauge: number, outreach: number}}
 */
export function buildToyLevelLuffingCrane({color = PAL.boom, railGauge = 10, outreach = 32} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const half = railGauge * 0.5;
  const legX = 5.5;
  const deckY = 8.2;

  tpl(`ll-crane|${color}|${railGauge}|${outreach}`, (P) => {
    const portal = paint(PAL.portal, 0.56);
    const steel = paint(PAL.steel, 0.62);
    const dark = toyMat('#252a34', {rough: 0.7});
    // Bogies & sill beams along quay rails (x)
    for (const z of [-half, half]) {
      P.add(portal, rb(14.5, 1.1, 1.3, 0.15), 0, 1.0, z);
      for (const x of [-legX, legX]) {
        P.add(dark, rb(2.8, 0.7, 1.1, 0.1), x, 0.35, z);
        P.cyl(dark, 0.35, 0.35, 0.8, x - 0.8, 0.35, z, 'z', 10);
        P.cyl(dark, 0.35, 0.35, 0.8, x + 0.8, 0.35, z, 'z', 10);
      }
    }
    // 4 portal legs + crossbeams (clearance under portal for conveyor)
    for (const x of [-legX, legX]) {
      for (const z of [-half, half]) {
        P.bar(portal, [x, 1.4, z], [x * 0.72, deckY, z * 0.72], 0.75);
      }
    }
    P.add(portal, rb(9.4, 1.2, railGauge * 0.78, 0.2), 0, deckY, 0);
    P.cyl(steel, 2.4, 2.6, 1.1, 0, deckY + 1.0, 0, 'y', 20);

    // Quay-side buffer hopper integrated beside the portal (waterside -z)
    const hx = 0;
    const hz = -half - 3.6;
    P.add(steel, rb(6.4, 0.4, 5.4, 0.08), hx, 4.4, hz);
    for (const sx of [-2.8, 2.8]) for (const sz of [-2.2, 2.2]) P.bar(steel, [hx + sx, 0, hz + sz], [hx + sx, 4.4, hz + sz], 0.35);
    P.cyl(steel, 3.2, 1.1, 3.6, hx, 6.2, hz, 'y', 4, PI / 4);
  }, group);

  // Rotating upper structure (slew)
  const slew = new THREE.Group();
  slew.position.set(0, deckY + 1.5, 0);
  group.add(slew);

  tpl(`ll-slew|${color}`, (P) => {
    const house = paint(PAL.house, 0.52);
    const accent = paint(color, 0.5);
    const dark = toyMat('#2a303c', {rough: 0.7});
    // Machinery house & counterweight
    P.add(house, rb(5.4, 4.2, 7.6, 0.35), 0, 2.1, 1.2);
    P.add(accent, rb(5.6, 1.1, 7.8, 0.2), 0, 0.55, 1.2);
    P.add(dark, rb(4.6, 2.4, 2.8, 0.2), 0, 1.8, 5.6);
    // A-frame kingpost
    for (const sx of [-1.8, 1.8]) {
      P.bar(accent, [sx, 3.8, -1.6], [sx * 0.65, 11.5, 0.4], 0.45);
      P.bar(accent, [sx, 3.8, 3.2], [sx * 0.65, 11.5, 0.4], 0.35);
    }
    P.add(accent, rb(3.0, 0.6, 0.8, 0.1), 0, 11.5, 0.4);
    // Elevated operator cab on forward right (+x, -z)
    P.add(house, rb(2.4, 2.6, 2.8, 0.25), 3.4, 4.6, -2.6);
    P.add(M.glass, rb(2.5, 1.3, 2.9, 0.12), 3.4, 4.8, -2.6);
  }, slew);

  // Luffing boom + level-luffing jib nose
  const luff = new THREE.Group();
  luff.position.set(0, 3.4, -2.6);
  slew.add(luff);
  const boomLen = outreach;
  tpl(`ll-boom|${color}|${boomLen}`, (P) => {
    const accent = paint(color, 0.5);
    for (const sx of [-1.2, 1.2]) {
      P.bar(accent, [sx, 0, 0], [sx * 0.6, 0, -boomLen], 0.38);
      P.bar(accent, [sx, 1.3, 0], [sx * 0.6, 0.8, -boomLen], 0.24);
    }
    for (let d = 3; d < boomLen - 2; d += 4.5) {
      P.add(accent, rb(1.8, 0.2, 0.2, 0.04), 0, 0.9, -d);
    }
  }, luff);

  // Clamshell grab suspended from boom tip
  const hoist = new THREE.Group();
  slew.add(hoist);
  const rope = new THREE.Mesh(cylG(0.08, 0.08, 1, 'y', 8), toyMat('#22262e', {rough: 0.8}));
  hoist.add(rope);
  const grab = new THREE.Group();
  hoist.add(grab);
  const jawL = new THREE.Group();
  const jawR = new THREE.Group();
  grab.add(jawL, jawR);
  tpl('ll-grab', (P) => {
    const gMat = paint('#d49a2a', 0.55);
    P.add(gMat, rb(1.6, 0.9, 1.6, 0.15), 0, 1.5, 0);
  }, grab);
  for (const [j, sd] of [[jawL, -1], [jawR, 1]]) {
    tpl(`ll-jaw|${sd}`, (P) => {
      const gMat = paint('#b87d1e', 0.58);
      P.add(gMat, rb(2.8, 1.5, 1.4, 0.2), 0, -0.7, sd * 0.7);
    }, j);
    j.position.set(0, 1.1, 0);
  }

  let angle = 0.65;
  let hoistY = 6;
  const syncCable = () => {
    const tipY = luff.position.y + Math.sin(angle) * boomLen;
    const tipZ = luff.position.z - Math.cos(angle) * boomLen;
    hoist.position.set(0, 0, tipZ);
    const len = Math.max(1, tipY - (hoistY - deckY - 1.5));
    rope.scale.set(1, len, 1);
    rope.position.y = tipY - len * 0.5;
    grab.position.y = tipY - len;
  };
  const setSlew = (rad) => { slew.rotation.y = rad; };
  const setLuff = (rad) => { angle = clamp(rad, 0.25, 1.15); luff.rotation.x = angle; syncCable(); };
  const setHoist = (y) => { hoistY = y; syncCable(); };
  const setGrab = (open) => {
    const a = clamp(open, 0, 1) * 0.55;
    jawL.rotation.x = -a;
    jawR.rotation.x = a;
  };
  setLuff(0.65);
  setGrab(0.35);

  return {group, setSlew, setLuff, setHoist, setGrab, railGauge, outreach};
}

/**
 * Belt conveyor gallery (covered or open) on steel trestle bents. Origin at start (x = 0, y = 0, z = 0), runs along +x.
 * @scale real
 * @returns {{group: THREE.Group, length: number, height: number}}
 */
export function buildToyConveyor({length = 60, width = 1.6, height = 6.5, covered = true, angle = 0} = {}) {
  const group = new THREE.Group();
  tpl(`conv|${length}|${width}|${height}|${covered}|${angle}`, (P) => {
    const steel = paint(PAL.steel, 0.62);
    const dark = toyMat('#252a34', {rough: 0.7});
    const safety = paint(PORT.signal.work, 0.5);
    const belt = toyMat('#1f232b', {rough: 0.9});
    const hood = paint(PAL.hood, 0.52);
    const L = length / Math.cos(angle);
    const midY = height + Math.sin(angle) * L * 0.5;
    // Steel gallery frame + belt + corrugated hood with stiffening bands + side maintenance walkway
    P.add(steel, rb(L, 0.45, width + 0.5, 0.06), length * 0.5, midY, 0, 0, 0, angle);
    P.add(belt, rb(L, 0.14, width, 0.02), length * 0.5, midY + 0.3, 0, 0, 0, angle);
    if (covered) {
      P.cyl(hood, width * 0.58, width * 0.58, L, length * 0.5, midY + 0.55, 0, 'x', 12, 0, 0, angle);
      for (let rx = 4; rx < length - 2; rx += 6) {
        const ry = height + rx * Math.tan(angle) + 0.55;
        P.cyl(dark, width * 0.62, width * 0.62, 0.16, rx, ry, 0, 'x', 12, 0, 0, angle);
      }
    }
    // Side maintenance catwalk + yellow handrail
    const cwZ = width * 0.5 + 0.65;
    P.add(steel, rb(L, 0.08, 0.8, 0.02), length * 0.5, midY + 0.05, cwZ, 0, 0, angle);
    P.bar(safety, [0, height + 1.05, cwZ + 0.35], [length, height + Math.tan(angle) * length + 1.05, cwZ + 0.35], 0.035);
    // Support trestle bents every 15 m with diagonal cross-bracing
    for (let x = 3; x <= length - 2; x += 15) {
      const yTop = height + x * Math.tan(angle) - 0.2;
      for (const sd of [-1, 1]) P.bar(steel, [x, 0, sd * (width * 0.6)], [x, yTop, sd * (width * 0.45)], 0.24);
      P.bar(steel, [x, 0.5, -width * 0.55], [x, yTop - 0.4, width * 0.42], 0.12);
      P.bar(steel, [x, 0.5, width * 0.55], [x, yTop - 0.4, -width * 0.42], 0.12);
      P.add(steel, rb(0.3, 0.25, width * 1.1, 0.04), x, yTop, 0);
    }
  }, group);
  return {group, length, height};
}

/**
 * Conveyor transfer tower (diverter house at conveyor corners/crossings).
 * @scale real
 * @returns {{group: THREE.Group, height: number, width: number}}
 */
export function buildToyTransferTower({height = 18, width = 6.5} = {}) {
  const group = new THREE.Group();
  tpl(`tx-tower|${height}|${width}`, (P) => {
    const steel = paint(PAL.steel, 0.6);
    const dark = toyMat('#252a34', {rough: 0.7});
    const safety = paint(PORT.signal.work, 0.5);
    const clad = paint(PAL.house, 0.55);
    const h = width * 0.5 - 0.3;
    for (const sx of [-h, h]) for (const sz of [-h, h]) P.bar(steel, [sx, 0, sz], [sx, height, sz], 0.34);
    // Intermediate platforms + yellow handrails + diagonal X-bracing per bay
    let prevY = 0;
    for (let y = 5; y < height - 3; y += 5) {
      P.add(steel, rb(width, 0.26, width, 0.04), 0, y, 0);
      for (const s of [-1, 1]) {
        P.bar(safety, [-h, y + 1.05, s * h], [h, y + 1.05, s * h], 0.035);
        P.bar(safety, [s * h, y + 1.05, -h], [s * h, y + 1.05, h], 0.035);
        P.bar(steel, [-h, prevY, s * h], [h, y, s * h], 0.14);
        P.bar(steel, [s * h, prevY, -h], [s * h, y, h], 0.14);
      }
      prevY = y;
    }
    // Diverter headhouse + enclosed vertical transfer chute (y = 5.6..height) so incoming conveyors terminate cleanly
    P.add(clad, rb(width + 0.4, 5.2, width + 0.4, 0.18), 0, height - 2.6, 0);
    P.add(steel, rb(3.6, 5.6, 3.6, 0.08), 0, 8.4, 0);
    P.add(dark, rb(width + 0.7, 0.32, width + 0.7, 0.06), 0, height + 0.12, 0);
    P.add(dark, rb(0.1, 1.5, 2.6, 0.02), (width + 0.4) * 0.5 + 0.04, height - 2.2, 0);
    // External caged vertical access ladder on +x face (0.30 m rung pitch + 3 vertical spine bars)
    const lx = h + 0.45;
    for (const dz of [-0.25, 0.25]) P.bar(dark, [lx, 0, dz], [lx, height - 4.8, dz], 0.04);
    for (let ry = 0.3; ry <= height - 4.8; ry += 0.3) P.bar(safety, [lx, ry, -0.25], [lx, ry, 0.25], 0.03);
    for (let cy = 2.6; cy <= height - 4.8; cy += 2.2) {
      P.bar(dark, [lx, cy, -0.38], [lx + 0.7, cy, -0.38], 0.03);
      P.bar(dark, [lx, cy, 0.38], [lx + 0.7, cy, 0.38], 0.03);
      P.bar(dark, [lx + 0.7, cy, -0.38], [lx + 0.7, cy, 0.38], 0.03);
    }
    for (const oz of [-0.38, 0, 0.38]) P.bar(dark, [lx + 0.7, 2.6, oz], [lx + 0.7, height - 4.8, oz], 0.028);
  }, group);
  return {group, height, width};
}

/**
 * Triangular prism dry-bulk stockpile (coal, limestone, or bauxite).
 * @scale real
 * @returns {{group: THREE.Group, length: number, width: number, height: number}}
 */
export function buildToyStockpile({length = 80, width = 24, height = 6, material = 'coal'} = {}) {
  const group = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.18, 1, 1, 4, 1);
  geo.rotateY(PI / 4);
  const mat = new THREE.MeshStandardMaterial({
    color: PAL[material] ?? PAL.coal,
    map: bulkTex(material, 3109),
    roughness: 0.96,
  });
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(length * 0.71, height, width * 0.71);
  m.position.y = height * 0.5;
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return {group, length, width, height};
}

/**
 * Rail-mounted bucket-wheel stacker-reclaimer for dry-bulk stockyards (rail gauge 10 m, boom 42 m).
 * @scale real
 * @returns {{group: THREE.Group, setSlew: Function, setLuff: Function, setWheel: Function, railGauge: number, boomLength: number}}
 */
export function buildToyStackerReclaimer({color = PAL.boom, railGauge = 10, boomLength = 42} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const half = railGauge * 0.5;
  const deckY = 6.2;

  tpl(`stacker-reclaimer|${color}|${railGauge}`, (P) => {
    const portal = paint(PAL.portal, 0.56);
    const steel = paint(PAL.steel, 0.62);
    const dark = toyMat('#252a34', {rough: 0.72});
    for (const z of [-half, half]) {
      P.add(portal, rb(12.0, 0.9, 1.2, 0.12), 0, 0.9, z);
      for (const x of [-4.2, 4.2]) {
        P.add(dark, rb(2.6, 0.6, 1.0, 0.1), x, 0.3, z);
      }
    }
    for (const x of [-4.2, 4.2]) {
      for (const z of [-half, half]) P.bar(portal, [x, 1.2, z], [x * 0.72, deckY, z * 0.72], 0.65);
    }
    P.add(portal, rb(8.2, 1.1, railGauge * 0.76, 0.18), 0, deckY, 0);
    P.cyl(steel, 2.2, 2.4, 1.0, 0, deckY + 0.9, 0, 'y', 18);
  }, group);

  const slew = new THREE.Group();
  slew.position.set(0, deckY + 1.4, 0);
  group.add(slew);

  tpl(`sr-slew|${color}`, (P) => {
    const house = paint(PAL.house, 0.52);
    const accent = paint(color, 0.5);
    const dark = toyMat('#2a303c', {rough: 0.7});
    P.add(house, rb(4.6, 3.4, 6.4, 0.3), 0, 1.7, 0.8);
    // Counterweight truss & ballast box toward +z
    P.bar(accent, [-1.5, 2.8, 2.2], [-1.5, 4.2, 14.0], 0.35);
    P.bar(accent, [1.5, 2.8, 2.2], [1.5, 4.2, 14.0], 0.35);
    P.add(dark, rb(4.8, 2.6, 4.0, 0.2), 0, 4.0, 14.5);
    // A-frame mast
    for (const sx of [-1.5, 1.5]) {
      P.bar(accent, [sx, 3.2, -1.2], [sx * 0.65, 13.5, 0.8], 0.4);
      P.bar(accent, [sx, 3.2, 3.0], [sx * 0.65, 13.5, 0.8], 0.32);
    }
    // Operator cab on boom side
    P.add(house, rb(2.1, 2.2, 2.4, 0.2), 2.8, 3.8, -2.4);
    P.add(M.glass, rb(2.2, 1.1, 2.5, 0.1), 2.8, 4.0, -2.4);
  }, slew);

  const luff = new THREE.Group();
  luff.position.set(0, 2.4, -2.2);
  slew.add(luff);
  tpl(`sr-boom|${color}|${boomLength}`, (P) => {
    const accent = paint(color, 0.5);
    const belt = toyMat('#1f232b', {rough: 0.9});
    for (const sx of [-1.05, 1.05]) {
      P.bar(accent, [sx, 0, 0], [sx * 0.7, 0, -boomLength], 0.34);
      P.bar(accent, [sx, 1.5, 0], [sx * 0.7, 1.1, -boomLength], 0.22);
    }
    P.add(belt, rb(1.3, 0.18, boomLength - 2, 0.02), 0, 0.35, -boomLength * 0.5);
  }, luff);

  // Bucket wheel at boom tip
  const wheel = new THREE.Group();
  wheel.position.set(0, 0.3, -boomLength - 1.2);
  luff.add(wheel);
  tpl(`sr-wheel|${color}`, (P) => {
    const steel = paint(PAL.steel, 0.55);
    const bucket = paint(color, 0.5);
    P.cyl(steel, 3.2, 3.2, 1.1, 0, 0, 0, 'x', 20);
    P.cyl(toyMat('#252a34', {rough: 0.75}), 1.6, 1.6, 1.3, 0, 0, 0, 'x', 14);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      P.add(bucket, rb(1.2, 0.85, 0.95, 0.1), 0, Math.cos(a) * 3.35, Math.sin(a) * 3.35, a, 0, 0);
    }
  }, wheel);

  const setSlew = (rad) => { slew.rotation.y = rad; };
  const setLuff = (rad) => { luff.rotation.x = clamp(rad, -0.25, 0.45); };
  const setWheel = (rad) => { wheel.rotation.x = rad; };
  setLuff(0.18);

  return {group, setSlew, setLuff, setWheel, railGauge, boomLength};
}

