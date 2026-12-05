// The forklift and the follow-me car the port parks on its map and in its first scenario (toy metres, y up, nose +x).
// @scale real (shrunk 0.73-0.75x from the old build on real pages). Returns {group, roll(d), ...} like every vehicle.

import * as THREE from 'three';
import {TOY} from '../../core/style.js';
import {mats, tpl, cg, extrude, profile, rb, axle, roller, steerer, canvasTex, decalMat, GSE_COLORS, rescale} from '../../core/parts.js';
import {SCALE} from '../../core/scale.js';

const C = GSE_COLORS;
const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const FONT = 'Inter, "Segoe UI", system-ui, sans-serif';

// ================================================================ the reference's forklift
function forkliftRaw() {
  const M = mats();
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.x = -0.45; // origin at the middle of the whole length, forks included
  group.add(body);
  tpl('forklift', (P) => {
    // the blue chassis with the front arch, the yellow counterweight body with the rear arch
    // the reference's split: the blue body is the front half and nearly as tall as the yellow counterweight behind it
    P.add(M.blue, extrude('fl-base', () => profile(-0.6, 1.02, 0.3, 1.48, {arches: [[0.62, 0.5, 0.56]], rc: [0.1, 0.24, 0.28, 0.1]}, 0.14), 1.74, 0.14));
    P.add(M.yellow, extrude('fl-cw', () => profile(-1.82, -0.32, 0.28, 1.7, {arches: [[-1.12, 0.4, 0.46]], rc: [0.2, 0.12, 0.34, 0.52]}, 0.2), 1.86, 0.2));
    // the yellow cowl along the front top of the body
    P.ext(M.yellow, 0.3, 1.08, 1.4, 1.58, -0.89, 0.89, 0.08);
    // dash, steering column and wheel
    P.ext(M.ink, 0.6, 0.98, 1.52, 1.96, -0.46, 0.46, 0.1);
    P.rod(M.ink, [0.66, 1.9, 0], [0.38, 2.22, 0], 0.06);
    P.add(M.ink, cg('fl-wheel', () => new THREE.TorusGeometry(0.22, 0.045, 10, 28).rotateX(PI / 2).rotateZ(0.55)), 0.36, 2.24, 0);
    // the seat over the seam between body and counterweight
    P.ext(M.ink, -0.95, -0.22, 1.66, 1.88, -0.44, 0.44, 0.1);
    P.add(M.ink, rb(0.18, 0.78, 0.84, 0.08), -0.95, 2.18, 0, 0, 0, 0.14);
    // the overhead guard: 4 posts, a frame and 5 slats across
    const t = 0.14;
    const gy = 3.12;
    const rx = -1.02;
    for (const s of [-1, 1]) {
      P.bar(M.ink, [rx, 1.6, s * 0.8], [rx, gy, s * 0.8], t);
      P.bar(M.ink, [0.94, 1.5, s * 0.8], [0.66, gy, s * 0.8], t);
      P.ext(M.ink, rx - 0.12, 0.78, gy - 0.08, gy + 0.08, s * 0.8 - 0.08, s * 0.8 + 0.08, 0.05);
    }
    for (const x of [rx - 0.05, 0.72]) P.ext(M.ink, x - 0.08, x + 0.08, gy - 0.08, gy + 0.08, -0.88, 0.88, 0.05);
    for (const z of [-0.48, -0.16, 0.16, 0.48]) P.ext(M.ink, rx - 0.05, 0.72, gy - 0.05, gy + 0.06, z - 0.07, z + 0.07, 0.035);
    P.beacon(rx + 0.05, gy + 0.08, 0, 0.11);
    // the mast: 2 uprights, cross bars, tilt rams
    for (const s of [-1, 1]) {
      P.ext(M.ink, 1.12, 1.3, 0.22, 3.38, s * 0.5 - 0.09, s * 0.5 + 0.09, 0.05);
      P.rod(M.ink, [0.78, 1.05, s * 0.58], [1.13, 1.5, s * 0.52], 0.055);
    }
    P.ext(M.ink, 1.1, 1.32, 3.2, 3.36, -0.6, 0.6, 0.05);
    P.ext(M.ink, 1.1, 1.32, 0.34, 0.52, -0.6, 0.6, 0.05);
    P.ext(M.ink, 1.12, 1.3, 1.72, 1.84, -0.5, 0.5, 0.04);
    // rear lamps on the counterweight
    for (const s of [-1, 1]) P.ext(M.tail, -1.86, -1.8, 1.2, 1.36, s * 0.66 - 0.1, s * 0.66 + 0.1, 0.03);
  }, body);
  // the carriage: plate, load backrest, 2 forks
  const carriage = new THREE.Group();
  body.add(carriage);
  tpl('forklift-carriage', (P) => {
    P.ext(M.ink, 1.31, 1.47, 0.14, 1.02, -0.64, 0.64, 0.06);
    for (const z of [-0.5, 0.5]) P.ext(M.ink, 1.34, 1.44, 1.0, 1.42, z - 0.05, z + 0.05, 0.02);
    P.ext(M.ink, 1.33, 1.45, 1.36, 1.46, -0.6, 0.6, 0.03);
    for (const s of [-1, 1]) {
      P.ext(M.ink, 1.44, 1.54, 0.04, 0.78, s * 0.36 - 0.09, s * 0.36 + 0.09, 0.03);
      P.ext(M.ink, 1.44, 2.72, 0.02, 0.12, s * 0.36 - 0.09, s * 0.36 + 0.09, 0.035);
    }
  }, carriage);
  const wheels = [];
  axle(body, wheels, 0.5, 0.44, 0.62, 0.74);
  axle(body, wheels, 0.4, 0.38, -1.12, 0.74);
  const setForks = (h) => {
    carriage.position.y = clamp(h, 0, 2.4);
  };
  setForks(0);
  return {group, roll: roller(wheels), setForks, length: 4.6};
}

// ================================================================ follow-me car
function followMeRaw() {
  const M = mats();
  const group = new THREE.Group();
  const W = 2.8;
  const R = 0.56;
  tpl('followme', (P) => {
    P.add(M.white, extrude('fm-body', () => profile(-3.1, 3.1, 0.36, 1.62, {arches: [[1.95, R, R + 0.12], [-1.95, R, R + 0.12]], rc: [0.25, 0.3, 0.5, 0.4]}, 0.2), W, 0.2));
    // the greenhouse: glass all round, white pillars and roof
    P.ext(M.glass, -2.55, 0.95, 1.52, 2.42, -1.24, 1.24, 0.2);
    for (const x of [-2.5, -0.85, 0.9]) for (const s of [-1, 1]) P.ext(M.white, x - 0.09, x + 0.09, 1.55, 2.42, s * 1.24 - 0.06, s * 1.24 + 0.06, 0.03);
    P.ext(M.white, -2.68, 1.02, 2.36, 2.62, -1.32, 1.32, 0.22);
    // blue check band on the doors
    const chk = canvasTex('fm-check', 1024, 64, (g, w, h) => {
      for (let i = 0; i < 32; i++)
        for (const j of [0, 1]) {
          g.fillStyle = (i + j) % 2 ? TOY.blue : '#ffffff';
          g.fillRect(i * 32, j * 32, 32, 32);
        }
    });
    for (const s of [-1, 1]) P.print(decalMat(chk, {opaque: true}), 2.4, 0.19, -0.35, 1.25, s * (W / 2 + 0.004), s > 0 ? 0 : PI);
    // the FOLLOW ME box on the roof
    P.ext(M.yellow, -1.75, 0.15, 2.66, 3.22, -1.05, 1.05, 0.1);
    const sign = canvasTex('fm-sign', 1024, 256, (g, w, h) => {
      g.fillStyle = TOY.yellow;
      g.fillRect(0, 0, w, h);
      g.fillStyle = C.text;
      g.font = `900 ${h * 0.5}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('FOLLOW ME', w / 2, h / 2 + 6);
    });
    const sm = decalMat(sign, {opaque: true});
    P.print(sm, 1.9, 0.46, 0.155, 2.94, 0, PI / 2);
    P.print(sm, 1.9, 0.46, -1.755, 2.94, 0, -PI / 2);
    for (const s of [-1, 1]) P.print(sm, 1.75, 0.42, -0.8, 2.94, s * 1.055, s > 0 ? 0 : PI);
    for (const s of [-1, 1]) P.beacon(-0.8, 3.22, s * 0.7, 0.13);
    for (const s of [-1, 1]) P.ext(M.lamp, 3.04, 3.1, 1.1, 1.3, s * 0.95 - 0.22, s * 0.95 + 0.22, 0.04);
    for (const s of [-1, 1]) P.ext(M.tail, -3.1, -3.04, 1.1, 1.3, s * 0.95 - 0.2, s * 0.95 + 0.2, 0.04);
  }, group);
  const wheels = [];
  const steer = [];
  axle(group, wheels, R, 0.5, 1.95, 1.15, steer);
  axle(group, wheels, R, 0.5, -1.95, 1.15);
  return {group, roll: roller(wheels), setSteer: steerer(steer), length: 6.2};
}



/** buildToyForklift at the page's scale (real size shrinks the 1.35x-built model by 0.73) */
export function buildToyForklift(o = {}) {
  const r = forkliftRaw(o);
  return SCALE.legacy ? r : rescale(r, 0.73, {args: {setForks: [0]}});
}

/** buildToyFollowMe at the page's scale (real size shrinks the 1.35x-built model by 0.73) */
export function buildToyFollowMe(o = {}) {
  const r = followMeRaw(o);
  return SCALE.legacy ? r : rescale(r, 0.75);
}
