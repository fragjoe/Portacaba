// Jetty and liquid-bulk terminal kit: breasting/mooring dolphins, catwalk, marine loading arm, and flexible hose manifold.
// @scale real (metres), origin at quay/waterline reference as documented per builder.
import * as THREE from 'three';
import {TOY, PORT, toyMat} from '../../core/style.js';
import {tpl, rb} from '../../core/parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});

const PAL = {
  concrete: PORT.structure.concrete, // structure: dolphin caps & deck
  pile: '#58606d', // structure: steel piles
  fender: '#232832', // structure: cone/arch rubber fender
  steel: PORT.structure.steelMid, // structure: catwalk & manifold frame
  arm: TOY.orange, // signal: marine loading arm
  hose: '#2b303a', // structure: flexible hose
  pipe: '#d6dce6', // structure: tenant pipe
};

/**
 * Breasting dolphin with steel piles, concrete cap, and heavy cone fender (facing -z).
 * Origin at water/quay datum (cap top at y = 0).
 * @scale real
 * @returns {{group: THREE.Group, width: number, depth: number}}
 */
export function buildToyBreastingDolphin({width = 8, depth = 8, pileH = 10} = {}) {
  const group = new THREE.Group();
  tpl(`breasting-dolphin|${width}|${depth}|${pileH}`, (P) => {
    const cap = toyMat(PAL.concrete, {rough: 0.9});
    const pile = paint(PAL.pile, 0.65);
    const fen = toyMat(PAL.fender, {rough: 0.88});
    P.add(cap, rb(width, 1.8, depth, 0.2), 0, -0.9, 0);
    for (const sx of [-width * 0.34, width * 0.34]) {
      for (const sz of [-depth * 0.34, depth * 0.34]) {
        P.cyl(pile, 0.55, 0.55, pileH, sx, -1.8 - pileH * 0.5, sz, 'y', 12);
      }
    }
    // Cone fender + frontal steel/UHMWPE panel facing -z
    P.cyl(fen, 1.4, 1.9, 1.6, 0, -0.9, -depth * 0.5 - 0.8, 'z', 14);
    P.add(fen, rb(3.6, 2.4, 0.45, 0.1), 0, -0.9, -depth * 0.5 - 1.75);
  }, group);
  return {group, width, depth};
}

/**
 * Mooring dolphin with quick-release hook assembly. Origin at cap top (y = 0).
 * @scale real
 * @returns {{group: THREE.Group, width: number, depth: number}}
 */
export function buildToyMooringDolphin({width = 6, depth = 6, pileH = 10} = {}) {
  const group = new THREE.Group();
  tpl(`mooring-dolphin|${width}|${depth}|${pileH}`, (P) => {
    const cap = toyMat(PAL.concrete, {rough: 0.9});
    const pile = paint(PAL.pile, 0.65);
    const hook = paint(PAL.arm, 0.5);
    P.add(cap, rb(width, 1.6, depth, 0.2), 0, -0.8, 0);
    for (const sx of [-width * 0.32, width * 0.32]) {
      for (const sz of [-depth * 0.32, depth * 0.32]) {
        P.cyl(pile, 0.48, 0.48, pileH, sx, -1.6 - pileH * 0.5, sz, 'y', 12);
      }
    }
    P.add(hook, rb(1.8, 0.9, 1.4, 0.12), 0, 0.45, 0);
  }, group);
  return {group, width, depth};
}

/**
 * Steel truss catwalk with handrails connecting jetty platform and dolphins. Runs along +x.
 * @scale real
 * @returns {{group: THREE.Group, length: number, width: number}}
 */
export function buildToyCatwalk({length = 36, width = 1.4} = {}) {
  const group = new THREE.Group();
  tpl(`catwalk|${length}|${width}`, (P) => {
    const steel = paint(PAL.steel, 0.6);
    const rail = paint(PAL.arm, 0.55);
    P.add(steel, rb(length, 0.25, width, 0.04), length * 0.5, 0.12, 0);
    for (const sd of [-1, 1]) {
      const z = sd * (width * 0.5 - 0.06);
      P.add(rail, rb(length, 0.08, 0.08, 0.02), length * 0.5, 1.1, z);
      for (let x = 0; x <= length; x += 3) P.cyl(rail, 0.04, 0.04, 1.05, x, 0.55, z, 'y', 6);
    }
  }, group);
  return {group, length, width};
}

/**
 * Marine loading arm bank (2-3 articulated arms on jetty platform) for tanker/LNG berths.
 * @scale real
 * @returns {{group: THREE.Group, setReach: Function, arms: number}}
 */
export function buildToyLoadingArm({arms = 3, color = PAL.arm} = {}) {
  const group = new THREE.Group();
  const risers = [];
  const spacing = 2.8;

  tpl(`loading-arm-base|${arms}`, (P) => {
    const steel = paint(PAL.steel, 0.6);
    const pipe = paint(PAL.pipe, 0.45);
    P.add(steel, rb(arms * spacing + 2, 0.5, 4.2, 0.08), 0, 0.25, 0);
    for (let i = 0; i < arms; i++) {
      const x = (i - (arms - 1) * 0.5) * spacing;
      P.cyl(pipe, 0.28, 0.34, 4.2, x, 2.3, 0, 'y', 12);
    }
  }, group);

  for (let i = 0; i < arms; i++) {
    const x = (i - (arms - 1) * 0.5) * spacing;
    const arm = new THREE.Group();
    arm.position.set(x, 4.4, 0);
    group.add(arm);
    tpl(`loading-arm-boom|${color}`, (P) => {
      const c = paint(color, 0.48);
      const cw = paint('#2a303c', 0.65);
      P.bar(c, [0, 0, 0], [0, 4.6, -1.8], 0.26);
      P.bar(c, [0, 4.6, -1.8], [0, 2.6, -6.2], 0.22);
      P.add(cw, rb(0.85, 0.85, 1.1, 0.1), 0, 0.4, 1.2);
    }, arm);
    risers.push(arm);
  }

  const setReach = (k) => {
    const a = -clamp(k, 0, 1) * 0.42;
    for (const r of risers) r.rotation.x = a;
  };
  setReach(0.25);

  return {group, setReach, arms};
}

/**
 * Quay-side tenant pipe manifold & flexible hose rack for Curah Cair Finger (CPO barges).
 * @scale real
 * @returns {{group: THREE.Group, lines: number}}
 */
export function buildToyFlexibleHoseManifold({lines = 3} = {}) {
  const group = new THREE.Group();
  tpl(`flex-manifold|${lines}`, (P) => {
    const steel = paint(PAL.steel, 0.6);
    const pipe = paint(PAL.pipe, 0.45);
    const hose = toyMat(PAL.hose, {rough: 0.85});
    const acc = paint(PAL.arm, 0.5);
    const w = lines * 1.4 + 2;
    P.add(steel, rb(w, 0.35, 3.2, 0.06), 0, 0.18, 0);
    P.add(steel, rb(w - 0.6, 1.8, 0.35, 0.05), 0, 1.1, 0.8);
    for (let i = 0; i < lines; i++) {
      const x = (i - (lines - 1) * 0.5) * 1.4;
      P.cyl(pipe, 0.18, 0.18, 2.4, x, 1.0, 0.8, 'z', 10);
      P.cyl(acc, 0.24, 0.24, 0.22, x, 1.0, -0.4, 'z', 10);
      // Coiled flexible hose on rack
      P.add(hose, new THREE.TorusGeometry(0.65, 0.12, 8, 16), x, 0.9, -1.1, 0, PI / 2, 0);
    }
  }, group);
  return {group, lines};
}
