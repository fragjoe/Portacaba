// Liquid bulk vessels for Kijing/Curah Cair chains: 4,500 t CPO barge (CC Finger) and 15,000 DWT chemical/product tanker (CC Umum).
// @scale real (metres), origin at design waterline (y = 0), bow toward +x, starboard toward +z.
import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, sphere} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, hullText, sternText} from './fittings.js';
import {lifeboat} from './deck-fittings.js';
import {deckCrane} from './crane.js';
import {SHIP_COLORS} from './colors.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SC = SHIP_COLORS;
const paint = (c, r = 0.52) => toyMat(c, {paint: true, rough: r});

const PAL = {
  bargeHull: '#2a3447', // structure: dark marine hull
  bargeDeck: '#7d4a3a', // deck: oxide-red/brown CPO deck
  pipe: '#d8dce4', // structure: cargo piping
  tankerHull: '#243a4d', // livery: chemical/product tanker hull
  tankerDeck: SC.deckGreen, // deck: green tanker deck
  manifold: TOY.orange, // signal: manifold & crane accent
};

/**
 * CPO / PKO / POME tank barge (75 x 20 x 4.0 m, ~4,500 t class) for Curah Cair Finger piers.
 * @scale real
 * @returns {{group: THREE.Group, bob: Function, setLoad: Function, draft: number, length: number, beam: number, freeboard: number, cls: string, hull: object}}
 */
export function buildToyCPOBarge({name = 'CPO 4501', load = 0.85, hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const L = 75;
  const B = 20;
  const T = 4.0;
  const F = 1.6;
  const H = hullForm({
    L, B, T, F,
    bow: 0.16, stern: 0.16, rake: 0.14, bilge: 0.08, deadrise: 0.0,
    transom: 0.96, rise: 0.25, flare: 0.35, entry: 0.45, sheer: 0.25, sheerLen: 0.16,
    smoothSheer: false, bulb: false, ...hull,
  });

  tpl(`cpo-barge|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.42, color: SC.antifoul}, {color: PAL.bargeHull}], deck: PAL.bargeDeck, prop: 0});
    const pipe = paint(PAL.pipe, 0.45);
    const acc = paint(PAL.manifold, 0.5);
    const rub = toyMat(SC.rubber, {rough: 0.88});

    // Raised cargo tank trunk & longitudinal piping
    P.add(paint('#5a6372', 0.6), rb(48, 1.1, 14.2, 0.25), -2, F + 0.55, 0);
    for (const sz of [-2.2, 0, 2.2]) P.cyl(pipe, 0.22, 0.22, 44, -2, F + 1.32, sz, 'x', 10);
    // Midships manifold & small hose derrick
    P.add(acc, rb(2.4, 0.9, 16.2, 0.1), 0, F + 1.45, 0);
    P.cyl(acc, 0.25, 0.3, 4.2, 0, F + 3.2, -5.5, 'y', 10);
    P.bar(acc, [0, F + 5.0, -5.5], [0, F + 4.4, -10.2], 0.16);
    // Aft pump house
    P.add(M.white, rb(6.5, 2.4, 7.6, 0.2), -29, F + 1.2, 0);
    P.add(acc, rb(6.7, 0.25, 7.8, 0.08), -29, F + 2.45, 0);
    // Bollards & tire fenders
    for (const sd of [-1, 1]) {
      bollard(P, H.xf - 4.5, F, sd * 8.6);
      bollard(P, 0, F, sd * 9.2);
      bollard(P, H.xa + 4.5, F, sd * 8.6);
      for (let x = -28; x <= 28; x += 9) P.add(rub, new THREE.TorusGeometry(0.5, 0.18, 8, 12), x, F - 0.5, sd * (B * 0.5 + 0.1), 0, PI / 2, 0);
    }
    hullText(P, H, name, 0, F - 0.85, 1.2);
    sternText(P, H, name, 'PONTIANAK');
  }, body);

  const setLoad = (v) => {
    const k = clamp(v, 0, 1);
    body.position.y = (1 - k) * 0.45 * T;
    body.rotation.z = -(1 - k) * 0.01;
  };
  setLoad(load);
  const bob = (t) => { group.rotation.x = 0.009 * Math.sin(t * 1.2); };
  return {group, bob, setLoad, draft: T, length: L, beam: B, freeboard: F, cls: 'cpoBarge', hull: H};
}

/**
 * Small chemical / product / CPO tanker (145 x 23 x 8.5 m, ~15,000 DWT) for Curah Cair Umum.
 * @scale real
 * @returns {{group: THREE.Group, bob: Function, setLoad: Function, draft: number, length: number, beam: number, freeboard: number, cls: string, hull: object}}
 */
export function buildToySmallTanker({name = 'KESTREL PALM', load = 0.88, hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const L = 145;
  const B = 23;
  const T = 8.5;
  const F = 4.2;
  const H = hullForm({
    L, B, T, F,
    bow: 0.28, stern: 0.24, rake: 0.2, bilge: 0.18, deadrise: 0.05,
    transom: 0.65, rise: 0.48, flare: 1.4, entry: 1.35, sheer: 1.2, sheerLen: 0.25,
    smoothSheer: true, bulb: true, ...hull,
  });

  tpl(`small-tanker|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.42, color: SC.antifoul}, {color: PAL.tankerHull}], deck: PAL.tankerDeck, prop: 1});
    const pipe = paint(PAL.pipe, 0.42);
    const acc = paint(PAL.manifold, 0.5);
    const steel = paint('#4c5566', 0.58);

    // Longitudinal cargo pipe rack & catwalk
    for (const sz of [-2.4, -1.2, 1.2, 2.4]) P.cyl(pipe, 0.24, 0.24, 78, 2, F + 0.55, sz, 'x', 10);
    P.add(steel, rb(78, 0.22, 1.6, 0.04), 2, F + 1.2, 0);
    // Midships manifold & hose crane
    P.add(acc, rb(3.5, 0.9, 17.5, 0.1), 2, F + 0.65, 0);
    deckCrane(P, -4, F, -5.5, {reach: 12, color: PAL.manifold, ry: -PI / 2});

    // Aft 4-tier accommodation house & funnel
    const hx = -52;
    P.add(M.white, rb(16, 4.2, 16, 0.35), hx, F + 2.1, 0);
    P.add(M.white, rb(13, 3.6, 14, 0.3), hx - 1, F + 6.0, 0);
    P.add(M.white, rb(9, 3.2, 15.5, 0.25), hx + 0.5, F + 9.4, 0);
    P.add(M.glass, rb(9.12, 1.2, 15.62, 0.1), hx + 0.55, F + 9.7, 0);
    P.cyl(paint(PAL.tankerHull), 1.4, 1.8, 5.2, hx - 7.5, F + 8.5, 0, 'y', 14);
    P.cyl(acc, 1.42, 1.42, 1.1, hx - 7.5, F + 10.2, 0, 'y', 14);
    // Mast & lifeboat
    P.cyl(M.white, 0.1, 0.16, 6.5, hx + 0.5, F + 14.2, 0, 'y', 8);
    P.add(M.white, sphere(0.2), hx + 0.5, F + 17.5, 0);
    lifeboat(P, hx - 7.5, F + 4.4, 0, {len: 5.5, freefall: true, ry: PI, deckY: F, gantryAft: hx - 9.5});

    for (const sd of [-1, 1]) {
      bollard(P, H.xf - 8, F, sd * 6.5);
      bollard(P, 20, F, sd * 10.6);
      bollard(P, -24, F, sd * 10.6);
      bollard(P, H.xa + 6, F, sd * 8.2);
    }
    hullText(P, H, name, 28, F - 1.4, 1.4);
    hullText(P, H, 'KESTREL', -16, F - 1.8, 2.0);
    sternText(P, H, name, 'PONTIANAK');
  }, body);

  const setLoad = (v) => {
    const k = clamp(v, 0, 1);
    body.position.y = (1 - k) * 0.42 * T;
    body.rotation.z = -(1 - k) * 0.01;
  };
  setLoad(load);
  const bob = (t) => { group.rotation.x = 0.006 * Math.sin(t * 1.05); };
  return {group, bob, setLoad, draft: T, length: L, beam: B, freeboard: F, cls: 'smallTanker', hull: H};
}
