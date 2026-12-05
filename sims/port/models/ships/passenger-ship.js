import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, sphere} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, fairlead, hullText, sternText} from './fittings.js';
import {aftStair} from './superstructure.js';
import {funnel, lifeboat, sternRails, radarMast} from './deck-fittings.js';
import {SHIP_COLORS} from './colors.js';

const PI = Math.PI;
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const SC = SHIP_COLORS;


// ================================================================ 7 · passenger ship
/** a cruise / passenger ship: a white hull with a blue boot-top, a superstructure of ten decks stepping down at the
 *  bow and the stern, balcony glass on every deck, a row of orange lifeboats in davits each side, a pool deck aft, the
 *  bridge forward with wings, the funnel aft. 230 m. */
export function buildToyPassengerShip({name = 'AURORA STAR', port = 'NORTHBAY', hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const L = 230;
  const B = 30;
  const T = 7.5;
  const F = 9;
  const H = hullForm({L, B, T, F, bow: 0.22, stern: 0.22, rake: 0.08, bilge: 0.11, deadrise: 0.08, transom: 0.8, rise: 0.8, flare: 1.4, entry: 2.0, sheer: 1.2, sheerLen: 0.1, bulb: 0.03, bulbB: 0.16, bulbZ: 0.5, ...hull});
  tpl(`cruise|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: -0.4, color: SC.navy}, {to: 1.4, color: TOY.blue}, {color: SC.white}], deck: '#e2e7f6', twin: true, blades: 5});
    // hull windows
    for (const y of [2.6, 5.2]) for (const s of [-1, 1]) P.ext(M.glass, H.xsb + 4, H.xb - 4, y, y + 0.9, s * H.hb - 0.06, s * H.hb + 0.06, 0.1);
    const wall = paint(SC.white, 0.5);
    const deckH = 3;
    const decks = 10;
    const x0 = H.xa + 18;
    const x1 = H.xf - 46;
    for (let k = 0; k < decks; k++) {
      const y = F + k * deckH;
      const a = x0 + Math.max(0, k - 6) * 6;
      const b = x1 - Math.max(0, k - 3) * 3.5;
      const w = B / 2 - 0.6 - (k > 7 ? 2 : 0);
      P.ext(wall, a, b, y, y + deckH + 0.05, -w, w, 0.5);
      P.ext(M.glass, a + 2, b - 2, y + 1.0, y + 2.3, w - 0.06, w + 0.06, 0.1);
      P.ext(M.glass, a + 2, b - 2, y + 1.0, y + 2.3, -w - 0.06, -w + 0.06, 0.1);
      P.ext(M.glass, b - 0.06, b + 0.06, y + 1.0, y + 2.3, -w * 0.8, w * 0.8, 0.1);
    }
    // the rounded front of the superstructure and the bridge with wings
    const by = F + 6 * deckH;
    P.ext(wall, x1 - 3.5 * 3, x1 - 3.5 * 3 + 6, by, by + 3.6, -B / 2 - 0.4, B / 2 + 0.4, 0.4);
    P.ext(M.glass, x1 - 3.5 * 3 + 5.9, x1 - 3.5 * 3 + 6.06, by + 1.2, by + 3, -B / 2, B / 2, 0.08);
    // lifeboats in davits along deck 2 each side
    for (let x = x0 + 14; x < x1 - 12; x += 10) for (const s of [-1, 1]) lifeboat(P, x, F + 4.5, s * (B / 2 + 0.8), {len: 8.5, passenger: true});
    // the pool deck aft: blue pool, a sun deck
    const py = F + decks * deckH;
    P.ext(toyMat('#e2e7f6', {rough: 0.8}), x0 + 24, x1 - 40, py, py + 0.3, -B / 2 + 3, B / 2 - 3, 0.1);
    P.ext(toyMat('#5fc3f0', {rough: 0.2}), x0 + 36, x0 + 50, py + 0.2, py + 0.4, -4, 4, 0.4);
    // aft lido terrace / poopdeck: coping-rimmed pool, sun loungers, aft access stairs, mooring bollards & stern rails
    const teak = toyMat('#d6be9c', {rough: 0.85});
    P.ext(teak, H.xa + 5.2, H.xa + 14.8, F, F + 0.18, -5.8, 5.8, 0.15);
    P.ext(M.white, H.xa + 5.6, H.xa + 14.4, F + 0.16, F + 0.34, -5.4, 5.4, 0.12);
    P.ext(toyMat('#5fc3f0', {rough: 0.2}), H.xa + 6.1, H.xa + 13.9, F + 0.18, F + 0.37, -4.9, 4.9, 0.25);
    for (const sd of [-1, 1]) {
      for (const lx of [H.xa + 6.8, H.xa + 9.4, H.xa + 12.0]) {
        P.ext(M.white, lx - 0.9, lx + 0.9, F + 0.08, F + 0.28, sd * 8.2 - 0.38, sd * 8.2 + 0.38, 0.08);
        P.add(paint(TOY.blue), rb(0.65, 0.14, 0.65, 0.05), lx - 0.55, F + 0.42, sd * 8.2, 0, 0, -0.48);
      }
      aftStair(P, x0 - 2.6, F, x0 + 0.1, F + deckH, sd * 7.2);
      bollard(P, H.xa + 2.4, F, sd * (H.w(H.xa + 2.4, F) - 1.5), 0.82);
      fairlead(P, H.xa + 2.4, F + 0.3, sd * (H.w(H.xa + 2.4, F) - 0.12), sd > 0 ? 0 : PI, 0.8);
      P.cyl(M.ink, 0.42, 0.48, 0.85, H.xa + 3.2, F + 0.42, sd * 4.2, 'y', 14);
      fairlead(P, H.xa + 0.32, F + 0.3, sd * 3.8, -PI / 2, 0.78);
    }
    sternRails(P, H, x0, 0, B / 2 - 0.6);
    P.cyl(M.white, 0.05, 0.08, 3.2, H.xa + 0.45, F + 1.6, 0, 'y', 8);
    P.add(M.white, sphere(0.11), H.xa + 0.45, F + 3.25, 0);
    funnel(P, {x: x0 + 22, y: py, h: 10, l: 12, w: 7, color: SC.white, band: TOY.blue, mark: 'aurora'});
    radarMast(P, x1 - 18, py, 7, 4);
    hullText(P, H, name, H.xf - 30, F - 1.6, 1.8, SC.navy);
    hullText(P, H, 'AURORA CRUISES', -10, 0.5 + F * 0.12, 1.8, SC.white);
    sternText(P, H, name, port, SC.navy);
  }, group);
  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'cruise', hull: H};
}
