import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, sphere} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, fairlead, hullText, sternText} from './fittings.js';
import {aftStair, mooringWinch} from './superstructure.js';
import {funnel, lifeboat, sternRails, radarMast} from './deck-fittings.js';
import {SHIP_COLORS} from './colors.js';

const PI = Math.PI;
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const SC = SHIP_COLORS;


// ================================================================ 9 · ferry (Ro-Pax)
/** a Ro-Pax ferry: a green and white hull with the car deck inside, the bow doors shut, the stern door down as a ramp, three passenger decks with window bands, the bridge forward with wings, twin funnels
 *  aft, lifeboats in davits. 120 m. */
export function buildToyFerry({name = 'NORTHBAY EXPRESS', port = 'NORTHBAY', open = 1, hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const L = 120;
  const B = 21;
  const T = 5;
  const F = 9;
  const H = hullForm({L, B, T, F, bow: 0.2, stern: 0.2, rake: 0.06, bilge: 0.11, deadrise: 0.075, transom: 0.95, rise: 0.78, flare: 1.4, entry: 1.8, sheer: 0.8, sheerLen: 0.12, bulb: 0.026, bulbB: 0.17, bulbZ: 0.5, ...hull});
  tpl(`ferry|${name}|${open}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.5, color: SC.antifoul}, {to: 4.5, color: SC.ferryGreen}, {color: SC.white}], deck: '#e2e7f6', twin: true});
    // the car deck portal at the stern and the stern ramp folded down with side curbs, finger flaps & stays
    const portalMat = paint(SC.white);
    P.ext(M.ink, H.xa - 0.05, H.xa + 0.12, 1.6, 6.2, -5.8, 5.8, 0.1);
    P.ext(portalMat, H.xa - 0.35, H.xa + 0.15, 6.1, 6.65, -6.3, 6.3, 0.12);
    for (const sd of [-1, 1]) P.ext(portalMat, H.xa - 0.35, H.xa + 0.15, 1.5, 6.4, sd * 5.95 - 0.3, sd * 5.95 + 0.3, 0.1);
    const sl = 12;
    const sdAng = 0.15 + (1 - open) * 1.4;
    const rampSteel = toyMat('#8a93ad', {rough: 0.6});
    const rxC = H.xa - Math.cos(sdAng) * sl / 2;
    const ryC = 1.6 - Math.sin(sdAng) * sl / 2;
    P.add(rampSteel, rb(sl, 0.5, 11, 0.15), rxC, ryC, 0, 0, 0, sdAng);
    P.add(M.yellow, rb(1.8, 0.24, 10.6, 0.06), H.xa - Math.cos(sdAng) * (sl + 0.7), 1.6 - Math.sin(sdAng) * (sl + 0.7) - 0.08, 0, 0, 0, sdAng * 1.15);
    for (const s of [-1, 1]) {
      P.add(paint(SC.ferryGreen), rb(sl, 0.72, 0.38, 0.08), rxC, ryC + 0.25, s * 5.3, 0, 0, sdAng);
      P.rod(M.ink, [H.xa - 0.1, 6.3, s * 5.8], [H.xa - Math.cos(sdAng) * sl * 0.78, 1.6 - Math.sin(sdAng) * sl * 0.78 + 0.35, s * 5.3], 0.06, 8);
    }
    hullText(P, H, name, 0, 2.6, 1.6, SC.white);
    // passenger decks
    const wall = paint(SC.white, 0.5);
    const x0 = H.xa + 8;
    const x1 = H.xf - 26;
    for (let k = 0; k < 3; k++) {
      const y = F + k * 3;
      const a = x0 + k * 4;
      const b = x1 - k * 3;
      const w = B / 2 - 0.5 - k * 0.5;
      P.ext(wall, a, b, y, y + 3.05, -w, w, 0.45);
      for (const s of [-1, 1]) P.ext(M.glass, a + 2, b - 2, y + 1, y + 2.2, s * w - 0.06, s * w + 0.06, 0.1);
      P.ext(M.glass, b - 0.06, b + 0.06, y + 1, y + 2.2, -w * 0.85, w * 0.85, 0.1);
      P.ext(toyMat(SC.ferryGreen, {rough: 0.6}), a, b, y + 2.95, y + 3.1, -w - 0.05, w + 0.05, 0.05);
    }
    // the bridge forward with wings
    const by = F + 9;
    P.ext(wall, x1 - 12, x1 - 6, by, by + 3.4, -B / 2 - 0.3, B / 2 + 0.3, 0.35);
    P.ext(M.glass, x1 - 6.1, x1 - 5.94, by + 1.1, by + 2.9, -B / 2, B / 2, 0.08);
    P.ext(paint(SC.ferryGreen), x1 - 12.1, x1 - 5.9, by + 3.3, by + 3.7, -B / 2 - 0.4, B / 2 + 0.4, 0.12);
    radarMast(P, x1 - 9, by + 3.7, 4, 2.2);
    for (const s of [-1, 1]) funnel(P, {x: x0 + 8, y: by - 3, z: s * 3.4, h: 8, l: 4.4, w: 2.8, color: SC.white, band: SC.ferryGreen});
    for (let x = x0 + 8; x < x1 - 8; x += 9) for (const s of [-1, 1]) lifeboat(P, x, F + 4.3, s * (B / 2 + 0.4), {len: 6.5, passenger: true});
    // poopdeck fittings: stern rails, winches, bollards, fairleads, aft stair to passenger deck & flagstaff
    sternRails(P, H, x0, 0, B / 2 - 0.5);
    for (const s of [-1, 1]) {
      mooringWinch(P, H.xa + 2.8, F, s * 5.2, 0.72);
      bollard(P, H.xa + 1.8, F, s * (H.w(H.xa + 1.8, F) - 1.3), 0.7);
      fairlead(P, H.xa + 2.8, F + 0.28, s * (H.w(H.xa + 2.8, F) - 0.12), s > 0 ? 0 : PI, 0.68);
      fairlead(P, H.xa + 0.32, F + 0.28, s * 3.4, -PI / 2, 0.68);
      aftStair(P, x0 - 2.4, F, x0 + 0.1, F + 3, s * 5.6);
      P.cyl(M.white, 0.42, 0.42, 1.3, x0 - 1.8, F + 0.42, s * 8.2, 'x', 10);
    }
    P.cyl(M.white, 0.04, 0.07, 2.6, H.xa + 0.45, F + 1.3, 0, 'y', 8);
    P.add(M.white, sphere(0.09), H.xa + 0.45, F + 2.65, 0);
    sternText(P, H, name, port, SC.navy, {y: 8.15, scale: 0.92});
  }, group);
  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'ropax', hull: H};
}
