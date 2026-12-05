import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, sphere} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, fairlead, hullText, sternText} from './fittings.js';
import {house} from './superstructure.js';
import {funnel, lifeboat, sternRails, sideDeckRails, poopDeckFittings, radarMast} from './deck-fittings.js';
import {forecastle} from './forecastle.js';
import {SHIP_COLORS} from './colors.js';

const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SC = SHIP_COLORS;


/** Crude Oil Tanker centerline catwalk: dark-green flanged cargo pipes, red fire main, silver steam lines, portal racks, railed catwalk w/ inclined stairs & yellow foam monitors */
function tankerCatwalk(P, H, {F, a, b}) {
  const M = mats();
  const pipeGreen = paint('#1f5939', 0.52);
  const pipeRed = paint('#a8352e', 0.5);
  const pipeSilver = toyMat('#b8c2d2', {rough: 0.42, metal: 0.35});
  const rackGrey = toyMat('#6b7485', {rough: 0.65});
  const walkGrey = toyMat('#9ea7b8', {rough: 0.8});
  const railDark = toyMat('#232830', {rough: 0.6});
  const foamYellow = paint('#e0b728', 0.45);
  const nozzleRed = paint('#c9382e', 0.45);
  const len = b - a;
  const xMid = (a + b) / 2;

  // 4 main dark-green cargo pipes + white flange collars, red fire main & silver steam/inert lines
  for (const z of [-5.6, -3.4, 3.6, 5.8]) {
    P.cyl(pipeGreen, 0.44, 0.44, len, xMid, F + 0.92, z, 'x', 12);
    for (let x = a + 8; x < b - 4; x += 16) P.cyl(M.white, 0.52, 0.52, 0.16, x, F + 0.92, z, 'x', 12);
  }
  P.cyl(pipeRed, 0.24, 0.24, len, xMid, F + 1.55, -1.55, 'x', 10);
  for (const [zs, yp] of [[1.38, F + 1.05], [1.78, F + 0.9]]) P.cyl(pipeSilver, 0.16, 0.16, len, xMid, yp, zs, 'x', 8);

  // steel portal pipe-rack frames & raised catwalk deck
  const yCat = F + 2.75;
  P.ext(walkGrey, a, b, yCat, yCat + 0.22, -1.08, 1.08, 0.04);
  for (let x = a + 2; x <= b - 2; x += 10) {
    P.ext(rackGrey, x - 0.18, x + 0.18, F + 0.35, F + 0.58, -6.4, 6.4, 0.03);
    P.ext(rackGrey, x - 0.16, x + 0.16, yCat - 0.24, yCat, -1.16, 1.16, 0.03);
    for (const sz of [-6.0, -1.05, 1.05, 6.0]) P.ext(rackGrey, x - 0.14, x + 0.14, F, Math.abs(sz) < 2 ? yCat : F + 0.58, sz - 0.14, sz + 0.14, 0.02);
  }
  // dark perimeter handrails along both sides of catwalk + two inclined stairs in clean corridor (z = +2.55)
  for (const sd of [-1, 1]) {
    for (const ry of [0.46, 0.92]) P.rod(railDark, [a, yCat + 0.2 + ry, sd * 1.02], [b, yCat + 0.2 + ry, sd * 1.02], 0.036, 6);
    for (let x = a; x <= b; x += 2.6) P.rod(railDark, [x, yCat + 0.2, sd * 1.02], [x, yCat + 1.12, sd * 1.02], 0.034, 6);
  }
  for (const [sx0, sx1] of [[-58, -52], [58, 52]]) {
    const steps = 8;
    const zSt = 2.55;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      P.ext(rackGrey, lerp(sx0, sx1, t) - 0.16, lerp(sx0, sx1, t) + 0.16, lerp(F, yCat + 0.1, t) - 0.04, lerp(F, yCat + 0.1, t) + 0.04, zSt - 0.38, zSt + 0.38, 0.01);
    }
    for (const dz of [-0.4, 0.4]) {
      P.bar(rackGrey, [sx0, F, zSt + dz], [sx1, yCat + 0.1, zSt + dz], 0.055);
      P.rod(railDark, [sx0, F + 0.9, zSt + dz], [sx1, yCat + 1.0, zSt + dz], 0.034, 6);
      P.rod(railDark, [sx0, F, zSt + dz], [sx0, F + 0.9, zSt + dz], 0.034, 6);
    }
    P.ext(walkGrey, sx1 - 0.5, sx1 + 0.5, yCat, yCat + 0.2, 1.05, zSt + 0.42, 0.03);
  }
  // 5 bright yellow fire-fighting foam monitors on side platforms along catwalk
  for (const fx of [-56, -28, 0, 28, 56]) {
    const fz = -1.75;
    P.ext(rackGrey, fx - 0.55, fx + 0.55, yCat - 0.05, yCat + 0.18, fz - 0.55, 1.0, 0.03);
    P.cyl(foamYellow, 0.16, 0.2, yCat + 1.45 - F, fx, F + (yCat + 1.45 - F) / 2, fz, 'y', 10);
    P.add(foamYellow, sphere(0.32), fx, yCat + 1.55, fz);
    P.cyl(foamYellow, 0.26, 0.26, 0.1, fx + 0.22, yCat + 1.32, fz, 'x', 12);
    P.bar(foamYellow, [fx, yCat + 1.55, fz], [fx + 0.55, yCat + 2.35, fz - 0.55], 0.13);
    P.bar(nozzleRed, [fx + 0.55, yCat + 2.35, fz - 0.55], [fx + 0.78, yCat + 2.55, fz - 0.78], 0.09);
  }
}

/** Crude Oil Tanker midship cargo manifold, dark drip trays, cross steps & twin tapered white hydraulic hose cranes */
function tankerManifoldAndCranes(P, H, {F, mx}) {
  const M = mats();
  const pipeGreen = paint('#1f5939', 0.52);
  const hoseWhite = paint(TOY.white, 0.48);
  const nozzleRed = paint('#c9382e', 0.45);
  const trayDark = toyMat('#242930', {rough: 0.78});
  const creamStep = toyMat('#d9d7c3', {rough: 0.75});
  // tapered hydraulic boom profile for hose cranes (facing aft -x over manifold)
  const jibSh = new THREE.Shape();
  jibSh.moveTo(0.9, 0.1);
  jibSh.lineTo(0.9, 1.65);
  jibSh.lineTo(-10.8, 3.85);
  jibSh.lineTo(-11.2, 2.75);
  jibSh.lineTo(-0.5, 0.05);
  jibSh.closePath();
  const jibGeo = new THREE.ExtrudeGeometry(jibSh, {depth: 0.95, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2});
  jibGeo.translate(0, 0, -0.475);

  for (const s of [-1, 1]) {
    // 4 heavy green manifold branches + valve arches + flanged ends
    for (let k = 0; k < 4; k++) {
      const kx = mx - 3.6 + k * 2.4;
      P.cyl(pipeGreen, 0.38, 0.38, 12.2, kx, F + 1.45, s * 11.4, 'z', 10);
      P.cyl(pipeGreen, 0.42, 0.42, 0.9, kx, F + 0.95, s * 5.6, 'y', 10);
      P.cyl(nozzleRed, 0.3, 0.3, 0.18, kx, F + 1.45, s * 17.55, 'z', 10);
      P.cyl(trayDark, 0.24, 0.24, 0.12, kx, F + 2.0, s * 15.2, 'x', 10);
    }
    // spill-containment drip tray under manifold valves + small access bridge stairs
    P.ext(trayDark, mx - 5.2, mx + 5.2, F, F + 0.45, Math.min(s * 15.8, s * 18.6), Math.max(s * 15.8, s * 18.6), 0.05);
    P.ext(creamStep, mx - 6.6, mx - 5.4, F, F + 0.55, Math.min(s * 15.8, s * 18.2), Math.max(s * 15.8, s * 18.2), 0.05);
    // white conical pedestal hose crane with tapered hydraulic jib, cylinder, ladder & hook block
    const crX = mx + 9.2;
    const crZ = s * 14.5;
    P.cyl(hoseWhite, 1.32, 1.32, 2.8, crX, F + 1.4, crZ, 'y', 18);
    P.cyl(hoseWhite, 0.85, 1.28, 3.4, crX, F + 4.4, crZ, 'y', 18);
    P.cyl(hoseWhite, 1.45, 1.45, 0.28, crX, F + 2.85, crZ, 'y', 18);
    P.add(hoseWhite, jibGeo, crX, F + 5.85, crZ);
    P.bar(M.steel, [crX - 1.1, F + 4.6, crZ], [crX - 4.2, F + 7.2, crZ], 0.16);
    P.rod(M.ink, [crX - 10.6, F + 8.6, crZ], [crX - 10.6, F + 2.4, crZ], 0.04, 6);
    P.cyl(hoseWhite, 0.34, 0.34, 0.75, crX - 10.6, F + 2.1, crZ, 'y', 10);
    for (const lz of [-0.2, 0.2]) P.rod(M.steel, [crX + 1.4, F + 0.1, crZ + lz], [crX + 1.2, F + 5.2, crZ + lz], 0.03, 6);
  }
}

/** Crude Oil Tanker green deck fittings: flared PV risers, cargo hatches, winches, black 3-roller fairleads, hose racks, store & gangway */
function tankerDeckGear(P, H, {F, a, b, mx}) {
  const M = mats();
  const gearGreen = paint('#236140', 0.55);
  const rackGreen = paint('#2a6d48', 0.52);
  const fairBlack = toyMat('#1e2229', {rough: 0.65});
  const buoyMat = paint(TOY.orange, 0.45);
  const yellow = toyMat('#d9b232', {rough: 0.5});

  // 6 tall flared green PV risers / vent masts along port & starboard inner deck
  for (const px of [-46, -12, 22, 52]) {
    if (Math.abs(px - mx) < 8) continue;
    for (const sd of [-1, 1]) {
      const pz = sd * 8.4;
      P.cyl(gearGreen, 0.52, 0.52, 4.4, px, F + 2.2, pz, 'y', 12);
      P.cyl(gearGreen, 0.98, 0.52, 1.05, px, F + 4.85, pz, 'y', 12);
    }
  }
  // circular cargo tank hatches / ullage domes w/ handwheels & bollards along deck
  for (let x = a + 12; x < b - 8; x += 22) {
    for (const sd of [-1, 1]) {
      P.cyl(gearGreen, 1.05, 1.05, 1.05, x, F + 0.52, sd * 11.4, 'y', 14);
      P.cyl(gearGreen, 1.15, 1.15, 0.16, x, F + 1.1, sd * 11.4, 'y', 14);
      P.cyl(gearGreen, 0.42, 0.42, 0.08, x, F + 1.42, sd * 11.4, 'y', 12);
      if (Math.abs(x - mx) > 10) bollard(P, x + 4.5, F, sd * 18.8, 0.78);
    }
  }
  // 4 green side-deck mooring winches + black 3-roller fairlead blocks at gunwale
  for (const wx of [-58, 56]) {
    for (const sd of [-1, 1]) {
      P.ext(gearGreen, wx - 1.4, wx + 1.4, F, F + 1.4, Math.min(sd * 13.8, sd * 16.4), Math.max(sd * 13.8, sd * 16.4), 0.1);
      P.cyl(M.white, 0.65, 0.65, 1.6, wx, F + 0.85, sd * 15.1, 'z', 14);
      const fz = sd * (H.w(wx, F) - 1.05);
      P.ext(fairBlack, wx - 2.2, wx + 2.2, F, F + 0.55, fz - 0.52, fz + 0.52, 0.06);
      for (const dx of [-1.2, 0, 1.2]) P.cyl(fairBlack, 0.42, 0.42, 0.42, wx + dx, F + 0.85, fz, 'z', 12);
    }
  }
  // arched green hose stowing racks + orange lifebuoys hung along side guard rails
  for (const [hx0, hx1] of [[-40, -24], [24, 40]]) {
    for (const sd of [-1, 1]) {
      const hz = sd * 18.5;
      P.ext(rackGreen, hx0, hx1, F, F + 1.35, hz - 0.75, hz + 0.75, 0.32);
    }
  }
  for (let x = a + 8; x <= b - 6; x += 26) {
    if (Math.abs(x - mx) < 6.0) continue;
    const rz = H.w(x, F) - 0.18;
    for (const sd of [-1, 1]) P.add(buoyMat, new THREE.TorusGeometry(0.42, 0.14, 8, 16), x, F + 0.68, sd * rz, 0, PI / 2, 0);
  }
  // starboard foredeck white bosun/store container & green crow's-nest mast + stowed starboard accommodation ladder
  P.ext(paint(SC.white), 64, 71, F, F + 2.85, 8.2, 11.4, 0.12);
  P.ext(M.ink, 63.9, 64.1, F + 0.2, F + 2.5, 8.6, 11.0, 0.03);
  P.cyl(gearGreen, 0.26, 0.34, 4.4, 75, F + 2.2, 9.6, 'y', 10);
  P.cyl(rackGreen, 1.25, 0.65, 1.1, 75, F + 4.4, 9.6, 'y', 12);
  const zHullG = H.w(-56, F - 0.6) + 0.14;
  P.ext(M.steel, -68, -46, F - 1.25, F - 0.45, zHullG - 0.1, zHullG + 0.28, 0.04);
  for (const [hx, hy] of [[-67, F - 0.8], [-47, F - 0.8]]) P.ext(yellow, hx - 0.25, hx + 0.25, hy - 0.25, hy + 0.25, zHullG, zHullG + 0.32, 0.02);
}

/** Two-platform tanker foremast on forecastle with A-frame upper truss & circular ring day-shape */
export function tankerForemast(P, H) {
  const M = mats();
  const railDark = toyMat('#232830', {rough: 0.6});
  const fx = H.breakX + 9.5;
  const fy = H.deckY(fx);
  P.cyl(M.white, 0.28, 0.42, 14.5, fx, fy + 7.25, 0, 'y', 12);
  for (const [ph, pw] of [[fy + 4.4, 1.55], [fy + 7.4, 1.95]]) {
    P.ext(M.white, fx - pw * 0.6, fx + pw * 0.6, ph, ph + 0.2, -pw, pw, 0.05);
    for (const [ax, az, bx, bz] of [[-pw * 0.6, -pw, pw * 0.6, -pw], [pw * 0.6, -pw, pw * 0.6, pw], [pw * 0.6, pw, -pw * 0.6, pw], [-pw * 0.6, pw, -pw * 0.6, -pw]]) {
      P.rod(railDark, [fx + ax, ph + 0.95, az], [fx + bx, ph + 0.95, bz], 0.035, 6);
      P.rod(railDark, [fx + ax, ph + 0.2, az], [fx + ax, ph + 0.95, az], 0.035, 6);
    }
  }
  for (const sd of [-1, 1]) P.bar(M.white, [fx, fy + 7.6, sd * 1.4], [fx, fy + 12.2, 0], 0.14);
  P.add(railDark, new THREE.TorusGeometry(0.62, 0.08, 8, 18), fx, fy + 13.6, 0, 0, PI / 2, 0);
  P.add(toyMat('#fff2c6', {emissive: '#ffd56a', rough: 0.3}), sphere(0.24), fx, fy + 14.65, 0);
}

// ================================================================ 5 · oil tanker
/** Crude Oil Tanker (230 x 42 m): darker green deck, flanged cargo/fire lines, railed catwalk w/ stairs & 5 yellow
 *  foam monitors, drip-tray manifold, tapered hydraulic hose cranes, PV risers, black roller fairleads & NO SMOKING house. */
export function buildToyOilTanker({name = 'AURORA PETREL', port = 'NORTHBAY', hull = {}} = {}) {
  const group = new THREE.Group();
  const L = 230;
  const B = 42;
  const T = 13;
  const F = 7;
  const H = hullForm({L, B, T, F, bow: 0.17, stern: 0.2, rake: 0.06, bilge: 0.11, deadrise: 0.095, transom: 0.84, rise: 0.78, flare: 1.25, entry: 1.22, sheer: 3.0, sheerLen: 0.105, bulb: 0.028, bulbB: 0.175, ...hull});
  tpl(`tanker|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.8, color: SC.antifoul}, {color: SC.black}], deck: '#38724c', blades: 5});
    const ax0 = H.xa + 14.0;
    const ax1 = H.xa + 29.0;
    const a = ax1 + 2.5;
    const b = H.breakX - 2.8;
    const mx = (a + b) / 2;
    tankerCatwalk(P, H, {F, a, b});
    tankerManifoldAndCranes(P, H, {F, mx});
    tankerDeckGear(P, H, {F, a, b, mx});
    forecastle(P, H, {h: 2.8, mast: false});
    tankerForemast(P, H);
    const fdExt = 6.0;
    const fdAft = ax0 - fdExt;
    const hw = B * 0.34;
    const miY = house(P, {
      x0: ax0, x1: ax1, y0: F, tiers: 6, th: 2.8, hw, wing: B / 2 + 0.3, aftStep: 0.9,
      funnelDeck: {tiers: 2, aftExt: fdExt}, monkeyIsland: true, noSmoking: true,
    });
    radarMast(P, ax1 - 4.5, miY, 7.0, 3.2);
    funnel(P, {x: (fdAft + ax0) / 2, y: F + 2 * 2.8, h: 12.6, l: 5.4, w: 5.0, color: SC.black, band: TOY.orange, raked: true});
    lifeboat(P, fdAft - 2.2, F + 4.6, 0, {len: 6.6, freefall: true, ry: PI, deckY: F, gantryAft: fdAft});
    poopDeckFittings(P, H, {hw, xWinch: H.xa + 3.5, chuteGap: 2.2, k: 0.95, hatchX: H.xa + 3.6});
    sternRails(P, H, ax1, 2.2, hw);
    sideDeckRails(P, H, ax1, H.breakX - 0.60, {gate: [mx - 5.5, mx + 5.5]});
    hullText(P, H, name, H.xf - 22, F - 2.2, 1.5);
    hullText(P, H, 'PETREL', -4, F - 2.8, 2.8);
    sternText(P, H, name, port);
  }, group);
  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'aframax', hull: H};
}
