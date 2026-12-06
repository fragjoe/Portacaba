// Dry-bulk and general heavy vehicles for Portline: PC200-class excavator (barge hold trimming),
// wheel loader (stockpile/hopper), and 10-wheeler dump truck (bulk hauling).
// @scale real (metres), origin on ground (y = 0), facing +x.
import * as THREE from 'three';
import {PORT, toyMat} from '../../core/style.js';
import {tpl, mats, rb, cylG} from '../../core/parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const paint = (c, r = 0.52) => toyMat(c, {paint: true, rough: r});

const PAL = {
  yellow: PORT.signal.yellow, // signal: heavy equipment body
  orange: '#d87a24', // signal: cab/stripe accent
  dark: '#232832', // structure: tracks, tires, chassis
  steel: PORT.structure.steelMid, // structure: bucket, cylinders
  white: '#edeef2', // livery: dump truck cab
  coal: '#2f333b', // cargo
};

/**
 * Crawler excavator (PC200 class, ~9.5 m reach) for barge hold coal trimming and bulk cleanup.
 * @scale real
 * @returns {{group: THREE.Group, setSlew: Function, setBoom: Function, setStick: Function, setBucket: Function}}
 */
export function buildToyExcavator({color = PAL.yellow} = {}) {
  const M = mats();
  const group = new THREE.Group();

  tpl(`port-excavator-base`, (P) => {
    const dark = toyMat(PAL.dark, {rough: 0.85});
    const steel = paint(PAL.steel, 0.6);
    for (const sz of [-1.18, 1.18]) {
      P.add(dark, rb(4.1, 0.72, 0.62, 0.28), 0, 0.36, sz);
      P.cyl(steel, 0.34, 0.34, 0.66, -1.65, 0.36, sz, 'z', 12);
      P.cyl(steel, 0.34, 0.34, 0.66, 1.65, 0.36, sz, 'z', 12);
    }
    P.add(steel, rb(2.1, 0.36, 1.9, 0.08), 0, 0.56, 0);
    P.cyl(steel, 0.68, 0.72, 0.26, 0, 0.84, 0, 'y', 16);
  }, group);

  const slew = new THREE.Group();
  slew.position.set(0, 0.96, 0);
  group.add(slew);

  tpl(`port-excavator-body|${color}`, (P) => {
    const body = paint(color, 0.5);
    const dark = toyMat(PAL.dark, {rough: 0.78});
    P.add(body, rb(3.1, 1.15, 2.5, 0.22), -0.35, 0.62, 0);
    P.add(dark, rb(1.1, 1.05, 2.45, 0.2), -1.55, 0.62, 0);
    // Operator cab on left (+z is right, so cab at -z = left)
    P.add(body, rb(1.65, 1.75, 1.0, 0.16), 0.35, 1.4, -0.78);
    P.add(M.glass, rb(1.72, 0.95, 1.04, 0.08), 0.38, 1.55, -0.78);
    P.cyl(dark, 0.08, 0.09, 0.65, -1.1, 1.4, 0.65, 'y', 8);
  }, slew);

  const boom = new THREE.Group();
  boom.position.set(0.65, 0.8, 0.18);
  slew.add(boom);
  tpl(`port-excavator-boom|${color}`, (P) => {
    const body = paint(color, 0.5);
    P.bar(body, [0, 0, 0], [2.4, 2.3, 0], 0.42);
    P.bar(body, [2.4, 2.3, 0], [4.5, 2.1, 0], 0.38);
  }, boom);

  const stick = new THREE.Group();
  stick.position.set(4.5, 2.1, 0);
  boom.add(stick);
  tpl(`port-excavator-stick|${color}`, (P) => {
    P.bar(paint(color, 0.5), [0, 0, 0], [0.4, -2.3, 0], 0.3);
  }, stick);

  const bucket = new THREE.Group();
  bucket.position.set(0.4, -2.3, 0);
  stick.add(bucket);
  tpl('port-excavator-bucket', (P) => {
    const dark = toyMat(PAL.dark, {rough: 0.72});
    P.add(dark, rb(1.05, 0.78, 1.05, 0.16), 0.25, -0.25, 0);
  }, bucket);

  const setSlew = (rad) => { slew.rotation.y = rad; };
  const setBoom = (rad) => { boom.rotation.z = clamp(rad, -0.35, 0.65); };
  const setStick = (rad) => { stick.rotation.z = clamp(rad, -0.8, 0.7); };
  const setBucket = (rad) => { bucket.rotation.z = clamp(rad, -1.2, 0.8); };
  setBoom(0.15);
  setStick(-0.2);

  return {group, setSlew, setBoom, setStick, setBucket};
}

/**
 * Articulated wheel loader (2.5-3.4 CBM bucket) for bulk stockpile & hopper feeding.
 * @scale real
 * @returns {{group: THREE.Group, roll: Function, setLift: Function, setDump: Function}}
 */
export function buildToyWheelLoader({color = PAL.yellow} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const wheels = [];

  tpl(`port-wheel-loader|${color}`, (P) => {
    const body = paint(color, 0.5);
    const dark = toyMat(PAL.dark, {rough: 0.82});
    // Rear engine hood & cab
    P.add(body, rb(3.1, 1.35, 2.25, 0.22), -1.25, 1.5, 0);
    P.add(dark, rb(0.8, 1.1, 2.2, 0.18), -2.55, 1.45, 0);
    P.add(body, rb(1.55, 1.55, 1.75, 0.18), -0.35, 2.65, 0);
    P.add(M.glass, rb(1.62, 0.85, 1.82, 0.08), -0.32, 2.75, 0);
    // Front frame
    P.add(dark, rb(2.1, 0.65, 1.65, 0.1), 1.05, 1.15, 0);
  }, group);

  const wheelGeo = cylG(0.85, 0.85, 0.62, 'z', 18);
  const rimGeo = cylG(0.45, 0.45, 0.66, 'z', 12);
  const tireMat = toyMat(PAL.dark, {rough: 0.88});
  const rimMat = paint(color, 0.5);
  for (const [wx, wz] of [[-1.55, -1.12], [-1.55, 1.12], [1.45, -1.12], [1.45, 1.12]]) {
    const w = new THREE.Group();
    w.position.set(wx, 0.85, wz);
    w.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
    group.add(w);
    wheels.push(w);
  }

  const arm = new THREE.Group();
  arm.position.set(0.65, 1.55, 0);
  group.add(arm);
  tpl(`port-wl-arm|${color}`, (P) => {
    const body = paint(color, 0.5);
    for (const sz of [-0.62, 0.62]) P.bar(body, [0, 0, sz], [2.45, -0.55, sz], 0.26);
    P.add(body, rb(0.24, 0.24, 1.35, 0.04), 1.5, -0.32, 0);
  }, arm);

  const bucket = new THREE.Group();
  bucket.position.set(2.45, -0.55, 0);
  arm.add(bucket);
  tpl('port-wl-bucket', (P) => {
    const dark = toyMat(PAL.dark, {rough: 0.72});
    P.add(dark, rb(1.3, 1.05, 2.75, 0.16), 0.55, -0.25, 0);
  }, bucket);

  const setLift = (k) => { arm.rotation.z = clamp(k, 0, 1) * 0.72; };
  const setDump = (k) => { bucket.rotation.z = -clamp(k, 0, 1) * 0.85; };
  const roll = (d) => { for (const w of wheels) w.rotation.z -= d / 0.85; };
  setLift(0.18);

  return {group, roll, setLift, setDump};
}

/**
 * 10-wheeler bulk dump truck for coal, fertilizer, and dry-bulk haulage.
 * @scale real
 * @returns {{group: THREE.Group, roll: Function, setTip: Function}}
 */
export function buildToyDumpTruck({color = PAL.white} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const wheels = [];

  tpl(`port-dump-chassis|${color}`, (P) => {
    const cab = paint(color, 0.48);
    const dark = toyMat(PAL.dark, {rough: 0.85});
    const steel = paint(PAL.steel, 0.58);
    P.add(dark, rb(8.2, 0.42, 1.9, 0.06), 0, 0.92, 0);
    P.add(steel, rb(0.4, 0.48, 2.45, 0.1), 4.15, 0.82, 0);
    // Forward cab
    P.add(cab, rb(2.15, 2.2, 2.38, 0.22), 2.95, 2.05, 0);
    P.add(M.glass, rb(2.22, 0.88, 2.42, 0.08), 3.02, 2.42, 0);
    P.add(dark, rb(0.35, 0.65, 2.25, 0.06), 4.02, 1.55, 0);
  }, group);

  const wheelGeo = cylG(0.55, 0.55, 0.38, 'z', 16);
  const rimGeo = cylG(0.28, 0.28, 0.41, 'z', 10);
  const tireMat = toyMat(PAL.dark, {rough: 0.88});
  const rimMat = paint('#b8bec9', 0.55);
  for (const wx of [2.95, -1.85, -3.15]) {
    for (const wz of [-1.05, 1.05]) {
      const w = new THREE.Group();
      w.position.set(wx, 0.55, wz);
      w.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
      group.add(w);
      wheels.push(w);
    }
  }

  const bed = new THREE.Group();
  bed.position.set(-3.4, 1.18, 0);
  group.add(bed);
  tpl('port-dump-bed', (P) => {
    const steel = paint(PAL.orange, 0.54);
    const coal = toyMat(PAL.coal, {rough: 0.96});
    P.add(steel, rb(5.4, 1.45, 2.45, 0.12), 2.5, 0.75, 0);
    P.add(steel, rb(1.1, 0.28, 2.45, 0.06), 4.9, 1.58, 0);
    P.add(coal, rb(4.9, 0.45, 2.15, 0.2), 2.4, 1.48, 0);
  }, bed);

  const setTip = (k) => { bed.rotation.z = clamp(k, 0, 1) * 0.72; };
  const roll = (d) => { for (const w of wheels) w.rotation.z -= d / 0.55; };

  return {group, roll, setTip};
}
