import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats} from '../../core/parts.js';
import {BOX} from '../props.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, fairlead, hullText, hullLogo, sternText} from './fittings.js';
import {house} from './superstructure.js';
import {funnel, lifeboat, sternRails, sideDeckRails, poopDeckFittings, radarMast} from './deck-fittings.js';
import {forecastle, bitts} from './forecastle.js';
import {SHIP_COLORS} from './colors.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SC = SHIP_COLORS;


// ================================================================ 2 · container ship
/** the film's container ship: a fine, flared hull with a bulbous bow, hatch covers per bay with lashing bridges, a
 *  forecastle with a breakwater, the deckhouse aft with full-width bridge wings, the funnel behind it, a freefall
 *  lifeboat off the stern. The deck cargo is placed by the world (it is instanced with the yard); shipLoad() gives a
 *  full load for the bench. */
export const SHIP = {L: 214, B: 32, deck: 7.6, hatch: 8.3, x0: -100, x1: 114, bayL: 17, draft: 9};
export function buildToyShip({name = 'AURORA MERIDIAN', port = 'NORTHBAY', hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const {B, L, deck, hatch, x0, x1, bayL, draft} = SHIP;
  const H = hullForm({L, B, T: draft, F: deck, xa: x0, bow: 0.24, stern: 0.21, rake: 0.105, bilge: 0.13, deadrise: 0.11, transom: 0.86, rise: 0.8, flare: 1.55, entry: 1.18, sheer: 3.2, sheerLen: 0.115, bulb: 0.034, bulbB: 0.132, bulbZ: 0.43, ...hull});
  const hb = B / 2;
  const bays = [];
  // the loop's upper bound is clamped to H.breakX too: a bay built past the forecastle break would still use the
  // flat main-deck height (SHIP.deck), which now sits well below the stepped-up forecastle deck there, so it would
  // float under the windlass/breakwater instead of sitting on deck — this keeps a clear walkway behind the bulkhead
  for (let x = x0 + 34; x + bayL / 2 < Math.min(x1 - 22, H.breakX - 8); x += bayL + 1) bays.push(x + bayL / 2);
  const rows = Array.from({length: 9}, (_, i) => (i - 4) * 3.5);
  let quay = [];
  tpl(`ship2|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.7, color: SC.antifoul}, {color: SC.black}], blades: 5});
    // hatch covers per bay, lashing bridges between the bays, cell guides at the ends
    for (const bx of bays) {
      const w = Math.min(hb - 1.6, H.w(bx + bayL / 2, deck) - 1.4);
      P.ext(toyMat(SC.hatch, {rough: 0.6}), bx - bayL / 2 + 0.3, bx + bayL / 2 - 0.3, deck, hatch, -w, w, 0.2);
      for (const z of [-w / 3, w / 3]) P.ext(toyMat('#4f5e8e', {rough: 0.6}), bx - bayL / 2 + 0.3, bx + bayL / 2 - 0.3, hatch - 0.02, hatch + 0.03, z - 0.08, z + 0.08, 0.01);
      const lx = bx + bayL / 2 + 0.5;
      for (const z of [-w, -w / 2, 0, w / 2, w]) P.bar(M.white, [lx, deck, z], [lx, deck + 3.8, z], 0.28);
      P.ext(M.white, lx - 0.25, lx + 0.25, deck + 3.6, deck + 3.9, -w, w, 0.06);
      P.ext(toyMat(SC.deckGrey, {rough: 0.8}), lx - 0.6, lx + 0.6, deck, deck + 0.5, -w, w, 0.1);
    }
    const fy = forecastle(P, H, {h: 2.6});
    void fy;
    // the deckhouse aft: stepped accommodation tiers, lower Funnel Deck terrace + raked funnel, T-bridge + monkey
    // island + main mast, elevated freefall lifeboat gantry, poop deck mooring winches + fairleads + full rails
    const ax0 = x0 + 13.0;
    const ax1 = x0 + 26.5;
    const fdExt = 6.2;
    const fdAft = ax0 - fdExt;
    const hw = hb * 0.52;
    const miY = house(P, {
      x0: ax0, x1: ax1, y0: deck, tiers: 6, th: 2.85, hw, wing: hb + 0.4, aftStep: 0.9,
      funnelDeck: {tiers: 2, aftExt: fdExt}, monkeyIsland: true,
    });
    radarMast(P, ax1 - 4.5, miY, 7.2, 3.2);
    funnel(P, {x: (fdAft + ax0) / 2, y: deck + 2 * 2.85, h: 12.6, l: 5.2, w: 4.8, color: TOY.blue, band: TOY.white, mark: 'aurora', raked: true});
    lifeboat(P, fdAft - 2.2, deck + 4.8, 0, {len: 6.2, freefall: true, ry: PI, deckY: deck, gantryAft: fdAft});
    poopDeckFittings(P, H, {hw, xWinch: x0 + 2.8, chuteGap: 2.2, k: 0.9, hatchX: x0 + 3.2});
    sternRails(P, H, ax1, 2.2, hw, [-80.1, -78.1]);
    sideDeckRails(P, H, ax1, H.breakX - 0.60);
    const sx = x0 + 25.4;
    const sz = H.w(sx, deck) - 1.6;
    for (const sd of [-1, 1]) {
      bollard(P, sx, deck, sd * sz, 0.9);
      fairlead(P, sx, deck + 0.29, sd * (H.w(sx, deck + 0.29) + 0.02), sd > 0 ? 0 : PI, 0.9);
    }
    // the line's name along the side, the ship's name at the bow, name and port on the transom, draught marks
    hullLogo(P, H, 'white', -10, deck - 3.6, 3.6);
    hullText(P, H, name, x1 - 24, deck - 2.3, 1.5);
    sternText(P, H, name, port);
    for (const x of [0, x0 + 4]) for (let k = 0; k < 4; k++) hullText(P, H, `${2 * k + 4}`, x, -draft + 4 + 2 * k, 0.5);
  }, group);
  const bxAft = H.breakX + 2.2;
  const byAft = H.deckY(bxAft);
  const bzAft = Math.max(0.8, H.w(bxAft, byAft) - 1.6);
  const bxFwd = H.xf - Math.max(3, L * 0.025);
  const byFwd = H.deckY(bxFwd);
  const bzFwd = Math.max(0.8, H.w(bxFwd, byFwd) - 1.6);
  const fcLen = H.xf - 0.5 - H.breakX;
  const farX = H.breakX + Math.max(0.9, fcLen * 0.05);
  const wFc = H.w(H.breakX, deck) - 0.5;
  const wingReach = Math.min(wFc * 0.44, fcLen * 0.26) * Math.SQRT1_2;
  const apexX = farX + wingReach;
  const wxFc = clamp(Math.max(apexX + 3.4, lerp(H.breakX, H.xf - 0.5, 0.45)), H.breakX + 3, H.xf - 6.5);
  const mxW = clamp(apexX + 1.4, H.breakX + 2.8, wxFc - 1.8);
  const mwy = H.deckY(mxW);
  const mwz = Math.max(2.4, H.w(mxW, mwy) - 2.6);
  const sxSp = x0 + 25.4;
  const szSp = H.w(sxSp, deck) - 1.6;
  const aftBx = H.xa + 1.8;
  const aftBy = H.deckY(aftBx);
  const aftBz = Math.max(2.2 + 0.8 * 0.9, H.w(aftBx, aftBy) - 1.45 * 0.9);
  const wx = x0 + 2.8;
  const hw = hb * 0.52;
  const wz = Math.min(hw * 0.9, H.w(wx, deck) - 2.2 * 0.9);
  const fullBitts = [
    V3(bxFwd, byFwd + 0.55, bzFwd),
    V3(bxAft, byAft + 0.55, bzAft),
    V3(sxSp, deck + 0.5, szSp),
    V3(aftBx, aftBy + 0.5, aftBz),
  ];
  const mooring = [
    {winch: V3(mxW, mwy + 0.6, mwz + 0.6), bitt: V3(bxFwd, byFwd + 0.42, bzFwd), baseY: byFwd + 0.25, dx: 0.3, rp: 0.22, tube: 0.06, chockX: bxFwd, chockY: byFwd + 0.32, turnsBitt: 3, turnsQuay: 4},
    {winch: V3(mxW, mwy + 0.6, mwz - 0.6), bitt: V3(bxAft, byAft + 0.4, bzAft), baseY: byAft + 0.25, dx: 0.3, rp: 0.22, tube: 0.06, chockX: bxAft, chockY: byAft + 0.32, turnsBitt: 2, turnsQuay: 2},
    {winch: V3(aftBx, aftBy + 0.42, aftBz), bitt: V3(sxSp, deck + 0.4, szSp), baseY: deck + 0.23, dx: 0.27, rp: 0.198, tube: 0.055, chockX: sxSp, chockY: deck + 0.29, turnsBitt: 2, turnsQuay: 2},
    {winch: V3(wx, deck + 0.63, wz + 0.63), bitt: V3(aftBx, aftBy + 0.42, aftBz), baseY: aftBy + 0.23, dx: 0.27, rp: 0.198, tube: 0.055, chockX: wx, chockY: H.deckY(wx) + 0.29, turnsBitt: 3, turnsQuay: 4},
  ];
  return {group, deckY: deck, hatchY: hatch, bays, rows, bitts: fullBitts, mooring, draft, length: L, beam: B, freeboard: deck, cls: 'panamax', hull: H};
}

/** a full deck load for the container ship on the bench: stacks per bay, lower toward the bow, a mix of lines.
 *  Returns the list for buildContainerField, in ship-local coordinates. maxTiers caps how high it stacks; it
 *  defaults from the ship's own length, so a smaller hull (the geared ship) naturally carries fewer tiers than the
 *  214 m AURORA MERIDIAN without this needing a per-ship call. */
export function shipLoad(ship, {seed = 3, maxTiers = Math.max(2, Math.round(ship.length / 36))} = {}) {
  const cols = ['#8c3b32', '#2f486d', '#2d5a4c', '#c46d36', '#7a8086', '#d8d6cf', '#25354d', '#8c3b32', '#2f486d', '#7a8086'];
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const list = [];
  ship.bays.forEach((bx, i) => {
    const n = ship.bays.length;
    const tiers = Math.min(maxTiers, i === n - 1 ? 3 : i === n - 2 ? 4 : i === 0 ? 5 : 6);
    for (const z of ship.rows) {
      const tz = Math.abs(z) > 12 ? tiers - 1 : tiers;
      const t = Math.max(1, tz - (rnd() < 0.15 ? 1 : 0));
      for (let k = 0; k < t; k++) list.push({x: bx, y: ship.hatchY + k * BOX.H, z, len: BOX.L40, color: cols[Math.floor(rnd() * cols.length)]});
    }
  });
  return list;
}
