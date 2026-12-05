// Portline's container-lifting yard machines: reach stacker, straddle carrier, empty handler, RTG.
// Toy metres, y up, nose toward +x, origin on the ground at the vehicle's centre (or as noted).
//
//   buildToyReachStacker({number})     -> {group, roll, setSteer, reach(x, y), tip()} spreader bottom target (local)
//   buildToyStraddleCarrier({number})  -> {group, roll, setLift(y)}   spreader bottom y
//   buildToyEmptyHandler({number})     -> {group, roll, setLift(y)}   top-lift frame bottom y
//   buildToyRTG({number, span})        -> {group, roll, setTrolley(z), setHoist(y)}  spans local z +-span (11)
import * as THREE from 'three';
import {toyMat} from '../../core/style.js';
import {Parts, tpl, part, axle, roller, steerer, mats, extrude, profile, cylG, ram} from '../../core/parts.js';
import {BOX} from '../props.js';
import {pick} from '../../core/scale.js';

/** how far ahead of the empty handler's centre a 20 ft box hangs when it carries one */
export const EMPTY_HANDLER_CARRY = 5.1;
/** half the straddle carrier's leg-to-leg width (the layout of its blocks depends on it) */
export const straddleHalfWidth = () => 2.7 * pick(0.74, 1);
import {spreaderGeo} from './parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

// ================================================================ reach stacker
export const RS = {pivot: [-3.0, 5.0], hang: 1.6, minL: 9.5, maxL: 18.4};
/** the reach stacker: a long yellow body, twin front drive tyres, steering rear axle under a big counterweight, a cab
 *  set back under the boom, a telescopic boom pivoted at the rear top with a lift ram, a rotator and a 40 ft spreader
 *  hanging level at the boom head, lying across the machine. reach(x, y) puts the spreader's underside at local (x, y). */
export function buildToyReachStacker({number = '04'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const RF = 1.05;
  const RR = 0.88;
  const [px, py] = RS.pivot;
  tpl(`rs|${number}`, (P) => {
    // chassis, front axle housing, counterweight
    P.add(M.yellow, extrude('rs-body', () => profile(-5.6, 4.6, 0.55, 2.4, {arches: [[3.0, RF, RF + 0.16], [-3.6, RR, RR + 0.16]], rc: [0.3, 0.4, 0.5, 0.4]}, 0.2), 3.6, 0.2));
    P.ext(M.yellow, -6.0, -3.2, 1.6, 4.4, -1.85, 1.85, 0.4);
    P.ext(M.chassis, 2.5, 3.5, 0.9, 1.6, -2.3, 2.3, 0.1);
    // the cab, set back and raised, dark glass all round
    P.ext(M.ink, -1.4, 1.4, 2.35, 2.55, -1.3, 1.3, 0.06);
    P.ext(M.yellow, -1.3, 1.3, 2.5, 4.35, -1.2, 1.2, 0.2);
    P.ext(M.glass, -1.15, 1.37, 2.9, 4.15, -1.25, 1.25, 0.12);
    P.ext(M.yellow, -1.35, 1.35, 4.25, 4.45, -1.25, 1.25, 0.08);
    P.beacon(-0.4, 4.45, 0, 0.13);
    // the boom's pivot towers and the counterweight's grille, lamps, steps
    for (const s of [-1, 1]) P.ext(M.yellow, px - 0.7, px + 0.7, 3.6, py + 0.3, s * 1.0 - 0.18, s * 1.0 + 0.18, 0.08);
    P.cyl(M.steel, 0.28, 0.28, 2.5, px, py, 0, 'z', 16);
    P.ext(M.ink, -6.05, -5.98, 2.2, 3.8, -1.3, 1.3, 0.03);
    for (const s of [-1, 1]) {
      P.ext(M.tail, -6.08, -6.0, 1.7, 1.95, s * 1.4 - 0.18, s * 1.4 + 0.18, 0.03);
      P.ext(M.lamp, 4.55, 4.65, 1.5, 1.8, s * 1.4 - 0.2, s * 1.4 + 0.2, 0.04);
      P.ext(M.ink, 0.8, 1.6, 0.9, 1.0, s * 1.85 - 0.08, s * 1.85 + 0.08, 0.02);
    }
    P.text(`RS-${number}`, {fg: '#1d2748', px: 110}, 0.5, -4.4, 3.1, 1.87);
    P.text(`RS-${number}`, {fg: '#1d2748', px: 110}, 0.5, -4.4, 3.1, -1.87, PI);
  }, group);
  const wheels = [];
  // twin tyres on the front drive axle
  axle(group, wheels, RF, 0.62, 3.0, 1.55);
  axle(group, wheels, RF, 0.62, 3.0, 2.2);
  const steer = [];
  axle(group, wheels, RR, 0.62, -3.6, 1.5, steer);
  // the boom: an outer section on the pivot, an inner one sliding out of it
  const boom = new THREE.Group();
  boom.position.set(px, py, 0);
  group.add(boom);
  tpl('rs-boom', (P) => {
    P.ext(M.yellow, -0.6, 9.0, -0.6, 0.6, -0.65, 0.65, 0.18);
    P.ext(M.ink, 1.2, 8.4, 0.58, 0.66, -0.3, 0.3, 0.03);
    P.text('RS 45 t', {fg: '#1d2748', px: 90}, 0.42, 3.4, 0.0, 0.67);
    P.text('RS 45 t', {fg: '#1d2748', px: 90}, 0.42, 3.4, 0.0, -0.67, PI);
  }, boom);
  const inner = new THREE.Group();
  boom.add(inner);
  tpl('rs-inner', (P) => {
    P.ext(paint('#e8a72f', 0.5), -9.6, 0.2, -0.46, 0.46, -0.5, 0.5, 0.14);
    P.ext(M.yellow, -0.1, 0.7, -0.62, 0.62, -0.62, 0.62, 0.14);
    P.cyl(M.steel, 0.16, 0.16, 1.5, 0.35, -0.2, 0, 'z', 12);
  }, inner);
  // the head: rotator and spreader, hanging level
  const head = new THREE.Group();
  group.add(head);
  tpl('rs-head', (P) => {
    P.ext(M.ink, -0.35, 0.35, 0.8, RS.hang, -0.35, 0.35, 0.1);
    spreaderGeo(P, BOX.L40);
  }, head);
  const setRam = ram(group, 0.24, 2.6);
  const base = V3(1.6, 1.9, 0);
  const at = V3();
  const tipP = V3();
  const reach = (x, y) => {
    const hx = x;
    const hy = y + RS.hang;
    const dx = hx - px;
    const dy = hy - py;
    const Lb = clamp(Math.hypot(dx, dy), RS.minL, RS.maxL);
    const a = Math.atan2(dy, dx);
    boom.rotation.z = a;
    inner.position.x = Lb;
    head.position.set(px + Math.cos(a) * Lb, py + Math.sin(a) * Lb - RS.hang, 0);
    tipP.copy(head.position);
    at.set(px + Math.cos(a) * 4.6, py + Math.sin(a) * 4.6 - 0.6, 0);
    setRam(base, at);
  };
  reach(6.5, 1.0);
  return {group, roll: roller(wheels), setSteer: steerer(steer), reach, tip: () => tipP.clone(), head, length: 10.6};
}

// ================================================================ straddle carrier
/** the straddle carrier: two long side beams on 4 wheels each, 4 legs to a top frame, a cab high at the front,
 *  the engine house on top, a spreader inside the legs; it carries the box between its legs */
export function buildToyStraddleCarrier({number = '11'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const top = 12.6;
  const hw = 2.7;
  // real size: the frame is lengthened to straddle a 12.19 m box (legs 13.2 m apart) and narrowed to 4.9 m overall; the height
  // (a 1-over-4 carrier) and the members' thickness are kept. Legacy page: kx = kz = 1.
  const kx = pick(1.5, 1);
  const kz = pick(0.74, 1);
  tpl(`sc|${number}|${kx}`, (P) => {
    const ext = (mat, x0, x1, y0, y1, z0, z1, r) => P.ext(mat, x0 * kx, x1 * kx, y0, y1, z0 * kz, z1 * kz, r);
    const bar = (mat, p, q, t) => P.bar(mat, [p[0] * kx, p[1], p[2] * kz], [q[0] * kx, q[1], q[2] * kz], t);
    for (const s of [-1, 1]) {
      // the bottom beams with their wheel spats
      ext(M.yellow, -5.2, 5.2, 0.9, 1.9, s * hw - 0.45, s * hw + 0.45, 0.25);
      // legs: two per side, leaning in a touch
      for (const x of [-4.4, 4.4]) bar(M.yellow, [x, 1.6, s * hw], [x * 0.92, top - 0.6, s * (hw - 0.15)], 0.7);
      bar(M.yellow, [-4.4, 4.5, s * hw], [4.4, 4.5, s * hw], 0.32);
      ext(M.yellow, -4.6, 4.6, top - 1.0, top, s * (hw - 0.1) - 0.35, s * (hw - 0.1) + 0.35, 0.18);
    }
    for (const x of [-4.3, 4.3]) ext(M.yellow, x - 0.35, x + 0.35, top - 0.95, top - 0.1, -hw, hw, 0.15);
    // the engine house and the cab (front, right side, up high)
    ext(M.white, -4.0, 0.4, top, top + 1.6, -hw + 0.1, hw - 0.1, 0.3);
    ext(M.ink, -3.9, -3.6, top + 0.3, top + 1.3, -1.5, 1.5, 0.05);
    ext(M.yellow, 3.0, 5.2, top - 2.6, top + 0.6, hw - 1.2, hw + 0.6, 0.25);
    ext(M.glass, 4.0, 5.28, top - 2.2, top + 0.2, hw - 1.05, hw + 0.45, 0.1);
    P.beacon(-1.8 * kx, top + 1.6, 0, 0.16);
    // hoist sheaves
    for (const x of [-3.2, 3.2]) P.cyl(M.steel, 0.32, 0.32, 0.5, x, top - 0.5, 0, 'z', 16);
    P.text(`SC-${number}`, {fg: '#1d2748', px: 110}, 0.6, 0, 1.4, hw * kz + 0.47);
    P.text(`SC-${number}`, {fg: '#1d2748', px: 110}, 0.6, 0, 1.4, -hw * kz - 0.47, PI);
  }, group);
  const wheels = [];
  for (const x of [-4.2, -1.4, 1.4, 4.2]) axle(group, wheels, 0.65, 0.55, x * kx, hw * kz);
  // the spreader along x here (the box lies along the carrier)
  const spr = new THREE.Group();
  group.add(spr);
  tpl('sc-spr', (P) => {
    const sub = new Parts();
    spreaderGeo(sub, BOX.L40);
    for (const [mat, list] of sub.map) for (const g of list) P.put(mat, g, new THREE.Matrix4().makeRotationY(PI / 2));
  }, spr);
  const cables = [-3.2, 3.2].flatMap((x) => [-1.2, 1.2].map((z) => {
    const c = part(cylG(0.04, 0.04, 1, 6), M.ink, group);
    c.userData = {x, z};
    return c;
  }));
  const setLift = (y) => {
    spr.position.y = y;
    for (const c of cables) {
      const len = top - 0.6 - (y + 0.9);
      c.position.set(c.userData.x, y + 0.9 + len / 2, c.userData.z);
      c.scale.y = Math.max(0.05, len);
    }
  };
  setLift(5.6);
  return {group, roll: roller(wheels), setLift, length: 10.4 * kx};
}

// ================================================================ empty container handler
/** a big counterbalanced top-lift for empties: a tall duplex mast, a side-shift top-lift frame that grabs the box's
 *  top corners, a raised cab. The box hangs from the frame along local z. */
export function buildToyEmptyHandler({number = '02'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const RF = 0.95;
  tpl(`eh|${number}`, (P) => {
    P.add(M.yellow, extrude('eh-body', () => profile(-4.0, 2.4, 0.5, 2.2, {arches: [[1.4, RF, RF + 0.14], [-2.6, 0.8, 0.94]], rc: [0.3, 0.3, 0.4, 0.4]}, 0.2), 3.2, 0.2));
    P.ext(M.yellow, -4.4, -2.2, 1.5, 3.8, -1.6, 1.6, 0.35);
    P.ext(M.yellow, -1.4, 1.2, 2.2, 5.2, -1.2, 1.2, 0.2);
    P.ext(M.glass, -1.25, 1.27, 2.8, 4.9, -1.25, 1.25, 0.12);
    P.beacon(-0.2, 5.2, 0, 0.13);
    for (const s of [-1, 1]) {
      P.ext(M.ink, 2.6, 3.0, 0.4, 16.0, s * 1.1 - 0.2, s * 1.1 + 0.2, 0.08);
      P.ext(M.tail, -4.48, -4.4, 2.0, 2.3, s * 1.2 - 0.15, s * 1.2 + 0.15, 0.03);
    }
    for (const y of [3, 8, 12, 15.8]) P.ext(M.ink, 2.6, 3.0, y - 0.15, y + 0.15, -1.3, 1.3, 0.05);
    P.text(`EH-${number}`, {fg: '#1d2748', px: 110}, 0.45, -3.2, 2.9, 1.62);
  }, group);
  const wheels = [];
  axle(group, wheels, RF, 0.6, 1.4, 1.3);
  axle(group, wheels, RF, 0.6, 1.4, 1.95);
  axle(group, wheels, 0.8, 0.55, -2.6, 1.3);
  const frame = new THREE.Group();
  group.add(frame);
  tpl('eh-frame', (P) => {
    P.ext(M.ink, 3.0, 3.5, 0, 1.6, -1.2, 1.2, 0.08);
    P.ext(M.yellow, 3.4, 4.4, 0.0, 0.7, -BOX.L20 / 2, BOX.L20 / 2, 0.14);
    for (const s of [-1, 1]) P.ext(M.yellow, 3.0, 6.6, 0.0, 0.5, s * (BOX.L20 / 2 - 0.3) - 0.3, s * (BOX.L20 / 2 - 0.3) + 0.3, 0.1);
  }, frame);
  const setLift = (y) => (frame.position.y = clamp(y, 0.5, 15.0));
  setLift(4);
  return {group, roll: roller(wheels), setLift, length: 11};
}

// ================================================================ rubber-tyred gantry crane (RTG)
/** the RTG: two portal frames on 4 bogies of 2 tyres, spanning 6 rows and a truck lane along local z (+-11), a top
 *  girder each side, a trolley with the cab and hoist, a spreader hanging on 4 ropes. Travels along local x. */
export function buildToyRTG({number = '05', span: spanIn = 11} = {}) {
  const M = mats();
  const ylw = paint('#d49b27', 0.54);
  const offW = paint('#dcdcd8', 0.56);
  const group = new THREE.Group();
  // span: half the distance between the leg lines (11 = the film's RTG; wider leaves a roomier truck lane)
  const span = spanIn;
  const top = 17.5;
  const hx = 7.0;
  tpl(`rtg|${number}${span !== 11 ? '|' + span : ''}`, (P) => {
    for (const s of [-1, 1]) {
      // the sill beam along x with the two bogies and the diesel house on one side
      P.ext(ylw, -hx - 1.2, hx + 1.2, 1.1, 2.1, s * span - 0.6, s * span + 0.6, 0.25);
      for (const x of [-hx, hx]) {
        P.bar(ylw, [x, 2.0, s * span], [x, top - 0.6, s * span], 1.0);
        P.ext(M.ink, x - 1.2, x + 1.2, 0.6, 1.2, s * span - 0.45, s * span + 0.45, 0.1);
      }
      P.bar(ylw, [-hx, 2.4, s * span], [hx, top - 1.6, s * span], 0.4);
      P.ext(ylw, -hx - 0.8, hx + 0.8, top - 1.3, top, s * (span - 0.5) - 0.5, s * (span - 0.5) + 0.5, 0.2);
    }
    for (const x of [-hx, hx]) P.ext(ylw, x - 0.6, x + 0.6, top - 1.1, top - 0.1, -span, span, 0.2);
    P.ext(offW, -hx + 1.0, -hx + 4.6, 2.2, 5.2, span - 0.8, span + 1.6, 0.3);
    P.ext(M.ink, -hx + 4.55, -hx + 4.65, 2.8, 4.6, span - 0.4, span + 1.2, 0.03);
    P.text(`RTG ${number}`, {fg: '#22252a', px: 110}, 1.0, 0, top - 0.65, span + 0.02);
    P.text(`RTG ${number}`, {fg: '#22252a', px: 110}, 1.0, 0, top - 0.65, -span - 0.02, PI);
  }, group);
  const wheels = [];
  for (const x of [-hx - 0.6, -hx + 0.6, hx - 0.6, hx + 0.6]) for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(x, 0, s * span);
    group.add(w);
    const list = [];
    axle(w, list, 0.6, 0.5, 0, 0.0001);
    wheels.push(...list);
  }
  const trolley = new THREE.Group();
  trolley.position.y = top;
  group.add(trolley);
  tpl('rtg-trolley', (P) => {
    P.ext(offW, -3.2, 3.2, 0, 1.5, -1.8, 1.8, 0.25);
    P.ext(ylw, 3.0, 4.8, -2.8, 0.2, -1.2, 1.2, 0.2);
    P.ext(M.glass, 3.5, 4.88, -2.5, -0.2, -1.05, 1.05, 0.08);
  }, trolley);
  const spr = new THREE.Group();
  group.add(spr);
  tpl('rtg-spr', (P) => {
    const sub = new Parts();
    spreaderGeo(sub, BOX.L40);
    for (const [mat, list] of sub.map) for (const g of list) P.put(mat, g, new THREE.Matrix4().makeRotationY(PI / 2));
  }, spr);
  const ropes = [-2.6, 2.6].flatMap((x) => [-1.0, 1.0].map((z) => {
    const c = part(cylG(0.045, 0.045, 1, 6), M.ink, group);
    c.userData = {x, z};
    return c;
  }));
  let tz = 0;
  let hy = 10;
  const sync = () => {
    trolley.position.z = tz;
    spr.position.set(0, hy, tz);
    for (const c of ropes) {
      const len = top - (hy + 0.9);
      c.position.set(c.userData.x, hy + 0.9 + len / 2, tz + c.userData.z);
      c.scale.y = Math.max(0.05, len);
    }
  };
  const setTrolley = (z) => {
    tz = clamp(z, -span + 2, span - 2);
    sync();
  };
  const setHoist = (y) => {
    hy = clamp(y, 1, top - 3);
    sync();
  };
  sync();
  return {group, roll: (d) => {for (const w of wheels) w.rotation.z = -d / 0.6;}, setTrolley, setHoist, span, length: 2 * hx + 2.4};
}
