import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats} from '../../core/parts.js';
import {BOX} from '../props.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, hullText, sternText} from './fittings.js';
import {house} from './superstructure.js';
import {funnel, lifeboat, sternRails, sideDeckRails, poopDeckFittings, radarMast} from './deck-fittings.js';
import {deckCrane} from './crane.js';
import {forecastle, bitts} from './forecastle.js';
import {SHIP_COLORS} from './colors.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const PI = Math.PI;
const SC = SHIP_COLORS;


// ================================================================ 2b · geared container ship
/** a smaller, geared (self-loading) container ship: fully loaded with containers like buildToyShip, but it carries
 *  two shipboard cranes of its own on raised, railed pedestals amidships, so it can work a berth with no shore
 *  crane. The two bay slots nearest a third and two-thirds along go to the crane pedestals instead of hatches.
 *  shipLoad() fits it too (it only reads bays/rows/hatchY). 145 m, matching the reference asset's proportions. */
export const GEARED_SHIP = {L: 145, B: 27, deck: 6.6, hatch: 7.2, x0: -66, x1: 79, bayL: 14, draft: 8};
export function buildToyGearedContainerShip({name = 'KESTREL VANGUARD', port = 'NORTHBAY', hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const {B, L, deck, hatch, x0, x1, bayL, draft} = GEARED_SHIP;
  const H = hullForm({L, B, T: draft, F: deck, xa: x0, bow: 0.23, stern: 0.21, rake: 0.10, bilge: 0.13, deadrise: 0.11, transom: 0.84, rise: 0.8, flare: 1.45, entry: 1.22, sheer: 2.9, sheerLen: 0.12, bulb: 0.032, bulbB: 0.135, bulbZ: 0.43, ...hull});
  const hb = B / 2;
  const allBays = [];
  // same breakX clamp as buildToyShip: no bay past the forecastle break, so its hatch cover (built at the flat
  // SHIP.deck height) never floats under the stepped-up forecastle deck, windlass or breakwater
  for (let x = x0 + 30; x + bayL / 2 < Math.min(x1 - 20, H.breakX - 8); x += bayL + 1) allBays.push(x + bayL / 2);
  // two bay slots become crane pedestals instead of hatch covers, a third and two-thirds along the row of bays
  const craneBays = [allBays[Math.floor(allBays.length / 3)], allBays[Math.floor((allBays.length * 2) / 3)]];
  const bays = allBays.filter((bx) => !craneBays.includes(bx));
  const rows = Array.from({length: 7}, (_, i) => (i - 3) * BOX.W);
  let quay = [];
  tpl(`geared|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.65, color: SC.antifoul}, {color: SC.navy}]});
    // hatch covers and lashing bridges, as the container ship, but skipping the two crane bays
    for (const bx of bays) {
      const w = Math.min(hb - 1.6, H.w(bx + bayL / 2, deck) - 1.4);
      P.ext(toyMat(SC.hatch, {rough: 0.6}), bx - bayL / 2 + 0.3, bx + bayL / 2 - 0.3, deck, hatch, -w, w, 0.2);
      for (const z of [-w / 3, w / 3]) P.ext(toyMat('#4f5e8e', {rough: 0.6}), bx - bayL / 2 + 0.3, bx + bayL / 2 - 0.3, hatch - 0.02, hatch + 0.03, z - 0.08, z + 0.08, 0.01);
      const lx = bx + bayL / 2 + 0.5;
      for (const z of [-w, -w / 2, 0, w / 2, w]) P.bar(M.white, [lx, deck, z], [lx, deck + 3.4, z], 0.26);
      P.ext(M.white, lx - 0.25, lx + 0.25, deck + 3.2, deck + 3.5, -w, w, 0.06);
      P.ext(toyMat(SC.deckGrey, {rough: 0.8}), lx - 0.6, lx + 0.6, deck, deck + 0.5, -w, w, 0.1);
    }
    // the two gantry cranes: a raised plinth across the full width (crane rails), the crane itself slewed outboard
    for (const [i, cx] of craneBays.entries()) {
      const w = H.w(cx, deck) - 1.4;
      P.ext(toyMat(SC.deckGrey, {rough: 0.7}), cx - 2.4, cx + 2.4, deck, deck + 0.9, -w, w, 0.12);
      P.ext(M.ink, cx - 2.6, cx - 2.3, deck + 0.85, deck + 1.0, -w, w, 0.04);
      P.ext(M.ink, cx + 2.3, cx + 2.6, deck + 0.85, deck + 1.0, -w, w, 0.04);
      deckCrane(P, cx, deck + 0.9, 0, {jib: 20, lift: 0.95, slew: i === 0 ? 0.35 : -0.4, color: TOY.yellow, hookH: 16.5});
    }
    const fy = forecastle(P, H, {h: 2.5, color: SC.navy});
    void fy;
    const ax0 = x0 + 12.5;
    const ax1 = x0 + 24.5;
    const fdExt = 5.0;
    const fdAft = ax0 - fdExt;
    const hw = hb * 0.52;
    const miY = house(P, {
      x0: ax0, x1: ax1, y0: deck, tiers: 5, th: 2.75, hw, wing: hb + 0.4, aftStep: 0.8,
      funnelDeck: {tiers: 2, aftExt: fdExt}, color: SC.white, monkeyIsland: true,
    });
    radarMast(P, ax1 - 4, miY, 6.4, 2.8);
    funnel(P, {x: (fdAft + ax0) / 2, y: deck + 2 * 2.75, h: 10.2, l: 4.4, w: 4.0, color: SC.navy, band: TOY.white, mark: 'kestrel', raked: true});
    lifeboat(P, fdAft - 2.0, deck + 4.4, 0, {len: 5.6, freefall: true, ry: PI, deckY: deck, gantryAft: fdAft});
    poopDeckFittings(P, H, {hw, xWinch: x0 + 2.6, chuteGap: 2.0, k: 0.78, hatchX: x0 + 3.0});
    sternRails(P, H, ax1, 2.0, hw);
    sideDeckRails(P, H, ax1, H.breakX - 0.60);
    hullText(P, H, name, x1 - 22, deck - 2.1, 1.3);
    hullText(P, H, 'KESTREL', 6, deck - 3.1, 2.1);
    sternText(P, H, name, port);
    quay = bitts(P, H, [x1 - 10, H.breakX - 4.5, x0 + 24, x0 + 6]);
  }, group);
  if (!quay.length) quay = [x1 - 10, H.breakX - 4.5, x0 + 24, x0 + 6].map((x) => V3(x, H.deckY(x) + 0.8, H.w(x, H.deckY(x)) - 1.2));
  return {group, deckY: deck, hatchY: hatch, bays, rows, bitts: quay, draft, length: L, beam: B, freeboard: deck, cls: 'feedermax', hull: H};
}
