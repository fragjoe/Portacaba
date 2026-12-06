// Feeder 1,000 TEU container ship and Livestock Carrier for Portline's multi-terminal fleet.
// @scale real (metres), origin at design waterline (y = 0), bow toward +x, starboard toward +z.
import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, sphere} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, hullText, sternText} from './fittings.js';
import {lifeboat} from './deck-fittings.js';
import {SHIP_COLORS} from './colors.js';

const PI = Math.PI;
const SC = SHIP_COLORS;
const paint = (c, r = 0.52) => toyMat(c, {paint: true, rough: r});

/**
 * 1,000 TEU Feeder container vessel (140 x 23 x 7.5 m) sized for Kijing/Pier B feeder berths.
 * @scale real
 * @returns {{group: THREE.Group, draft: number, length: number, beam: number, freeboard: number, cls: string, hull: object}}
 */
export function buildToyFeeder1000({name = 'KESTREL FEEDER', hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const L = 140;
  const B = 23;
  const T = 7.5;
  const F = 5.4;
  const H = hullForm({
    L, B, T, F,
    bow: 0.28, stern: 0.24, rake: 0.22, bilge: 0.16, deadrise: 0.06,
    transom: 0.72, rise: 0.52, flare: 1.5, entry: 1.35, sheer: 1.2, sheerLen: 0.25,
    smoothSheer: true, bulb: true, ...hull,
  });

  tpl(`feeder-1000|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.42, color: SC.antifoul}, {color: TOY.teal}], deck: SC.deckGrey, prop: 1});
    const hatch = paint(SC.hatch, 0.58);
    // 4 cargo hatch covers
    for (const x of [-28, -8, 12, 32]) P.add(hatch, rb(17, 1.2, 16.5, 0.15), x, F + 0.6, 0);
    // Aft 4-tier bridge house
    const hx = -52;
    P.add(M.white, rb(14, 11.5, 16, 0.35), hx, F + 5.75, 0);
    P.add(M.white, rb(9, 3.0, 17.5, 0.25), hx + 1, F + 12.8, 0);
    P.add(M.glass, rb(9.12, 1.1, 17.62, 0.1), hx + 1.05, F + 13.0, 0);
    P.cyl(paint(TOY.teal), 1.3, 1.6, 4.8, hx - 7.2, F + 11.5, 0, 'y', 14);
    P.cyl(M.white, 0.1, 0.15, 5.5, hx + 1, F + 17.0, 0, 'y', 8);
    P.add(M.white, sphere(0.18), hx + 1, F + 19.8, 0);
    lifeboat(P, hx - 6.8, F + 4.2, 0, {len: 5.2, freefall: true, ry: PI, deckY: F, gantryAft: hx - 8.8});
    for (const sd of [-1, 1]) {
      bollard(P, H.xf - 8, F, sd * 6.5);
      bollard(P, H.xa + 6, F, sd * 7.8);
    }
    hullText(P, H, name, 24, F - 1.5, 1.4);
    sternText(P, H, name, 'PONTIANAK');
  }, group);

  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'feeder', hull: H};
}

/**
 * Livestock carrier (120 x 20 x 6.5 m) with ventilated multi-tier cattle pens and stern/side ramp.
 * @scale real
 * @returns {{group: THREE.Group, draft: number, length: number, beam: number, freeboard: number, cls: string, hull: object}}
 */
export function buildToyLivestockCarrier({name = 'NUSANTARA TERNAK', hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const L = 120;
  const B = 20;
  const T = 6.5;
  const F = 5.2;
  const H = hullForm({
    L, B, T, F,
    bow: 0.26, stern: 0.22, rake: 0.2, bilge: 0.16, deadrise: 0.05,
    transom: 0.78, rise: 0.45, flare: 1.2, entry: 1.2, sheer: 1.0, sheerLen: 0.24,
    smoothSheer: true, bulb: true, ...hull,
  });

  tpl(`livestock|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.42, color: SC.antifoul}, {color: '#2c4c3e'}], deck: '#c8b89a', prop: 1});
    const pen = paint('#e8e4d8', 0.62);
    const roof = paint('#3d6654', 0.54);
    const steel = paint('#6f7785', 0.6);
    // 3-tier ventilated livestock superstructure
    for (let t = 0; t < 3; t++) {
      P.add(pen, rb(72, 2.4, 16.8, 0.15), -4, F + 1.4 + t * 2.8, 0);
      P.add(steel, rb(72.4, 0.35, 17.1, 0.05), -4, F + 2.7 + t * 2.8, 0);
    }
    P.add(roof, rb(73, 0.6, 17.4, 0.12), -4, F + 10.1, 0);
    // Forward bridge house seated squarely on superstructure roof (F + 10.1)
    P.add(M.white, rb(12, 4.6, 15.2, 0.3), 26, F + 12.4, 0);
    P.add(M.glass, rb(12.12, 1.3, 15.32, 0.1), 26.06, F + 13.4, 0);
    // Feed silos & stowed cattle ramp gate on starboard
    for (const sx of [-18, -8]) P.cyl(M.white, 2.1, 2.1, 6.5, sx, F + 13.4, 0, 'y', 14);
    P.add(steel, rb(5.5, 2.6, 0.35, 0.05), 14, F + 1.4, 10.05);
    hullText(P, H, name, 18, F - 1.2, 1.3);
    sternText(P, H, name, 'PONTIANAK');
  }, group);

  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'livestock', hull: H};
}
