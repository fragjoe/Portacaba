import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {mats, rb, sphere} from '../../airport-shared/gse.js';
import {bollard} from './fittings.js';
import {mooringWinch} from './superstructure.js';
import {SHIP_COLORS} from './colors.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});
const SC = SHIP_COLORS;


/** the forecastle's fittings, right at the break where the hull's own deck snaps up from the main/cargo deck to
 *  the forecastle deck (H.breakX): a solid bulkhead wall across the step with a ladder each side so the crew can
 *  actually get from one level to the other, a continuous V breakwater just forward of it, an anchor windlass with
 *  its chain run to the hawse pipes, mooring bollards paired with the fairleads, a store hatch, a vent cowl, and
 *  the foremast — all on the raised deck. */
export function forecastle(P, H, {h = 2.6, color = SC.black, breakwater = SC.white, mast = true} = {}) {
  const M = mats();
  const x1 = H.xf - 0.5;
  const x0 = H.breakX; // the same point the hull's own deckY steps up at, and bowFittings' rail starts from
  const fcLen = x1 - x0;
  const mainY = H.deckY(x0 - 1.0); // the lower main/cargo deck, just aft of the step
  const y = H.deckY(x0 + 1.0); // the raised forecastle deck proper, just forward of the step
  const w = H.w(x0, y) - 0.5;
  const k = clamp(H.B / 32, 0.45, 1.4); // the gear below scales with the ship, same factor bowFittings uses
  const iron = toyMat('#3c4a42', {rough: 0.55, metal: 0.25}); // windlass housing: dark olive-grey machinery
  const chainMat = toyMat('#262b30', {rough: 0.55, metal: 0.3});
  // --- the forecastle bulkhead: a solid transverse wall right at the break, facing aft, spanning the full step
  // from the main deck up to the forecastle deck — with a steel ladder each side and a safety rail along the top
  // edge (gapped at the ladders) so the step looks finished and nothing overhangs the drop
  const bulkW = H.w(x0, mainY) - 0.1;
  P.ext(paint(color, 0.5), x0 - 0.12, x0 + 0.12, mainY, y, -bulkW, bulkW, 0.06);
  const steps = Math.max(3, Math.round((y - mainY) / 0.3));
  for (const sd of [-1, 1]) {
    const lz = sd * bulkW * 0.6;
    for (let i = 0; i <= steps; i++) {
      const yy = lerp(mainY, y, i / steps);
      P.ext(M.steel, x0 - 0.35, x0 - 0.05, yy - 0.03, yy + 0.03, lz - 0.32, lz + 0.32, 0.02);
    }
    for (const rz of [-0.3, 0.3]) P.rod(M.steel, [x0 - 0.2, mainY, lz + rz], [x0 - 0.2, y, lz + rz], 0.035);
    // guard rail across the forecastle aft edge, from the centre to the ladder and from the ladder to the side rail
    const edgeZ = Math.max(0.4, H.w(x0 + 0.15, y) - 0.25);
    const gap = 0.48;
    const segs = [[0, Math.abs(lz) - gap], [Math.abs(lz) + gap, edgeZ]];
    for (const [za, zb] of segs) {
      if (zb - za < 0.4) continue;
      for (const hr of [0.55, 1.1]) P.rod(M.white, [x0 + 0.15, y + hr, sd * za], [x0 + 0.15, y + hr, sd * zb], 0.045);
      P.rod(M.white, [x0 + 0.15, y, sd * za], [x0 + 0.15, y + 1.1, sd * za], 0.045);
      P.rod(M.white, [x0 + 0.15, y, sd * zb], [x0 + 0.15, y + 1.1, sd * zb], 0.045);
    }
  }
  // --- the V breakwater: single seamless extruded V-wall on the raised forecastle deck (zero gap at the apex),
  // topped with a rolled wave-deflector lip and braced behind by triangular steel stiffener brackets
  const farX = x0 + Math.max(0.9, fcLen * 0.05);
  const wingLen = Math.min(w * 0.44, fcLen * 0.26);
  const wingReach = wingLen * Math.SQRT1_2;
  const apexX = farX + wingReach;
  const bwH = h * 0.82;
  const bwCol = paint(breakwater, 0.5);
  const makeBwGeo = (height, thick, pad = 0) => {
    const sh = new THREE.Shape();
    sh.moveTo(farX - pad, -wingReach - pad);
    sh.lineTo(apexX + pad, 0);
    sh.lineTo(farX - pad, wingReach + pad);
    sh.lineTo(farX - thick - pad, wingReach + pad);
    sh.lineTo(apexX - thick * 1.42 - pad, 0);
    sh.lineTo(farX - thick - pad, -wingReach - pad);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: height, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2});
    g.rotateX(-PI / 2);
    return g;
  };
  P.add(bwCol, makeBwGeo(bwH, 0.36), 0, y + 0.02, 0);
  P.add(M.white, makeBwGeo(0.14, 0.44, 0.08), 0, y + bwH - 0.04, 0);
  // aft stiffener gusset brackets bracing the V breakwater from behind
  for (const sd of [-1, 1]) {
    const dir = V3(-Math.SQRT1_2, 0, sd * Math.SQRT1_2);
    const perp = V3(-Math.SQRT1_2, 0, -sd * Math.SQRT1_2);
    for (const f of [0.25, 0.55, 0.85]) {
      const p = V3(apexX - 0.3, y, 0).addScaledVector(dir, wingLen * f);
      const b = p.clone().addScaledVector(perp, 0.65 * k);
      P.bar(bwCol, [p.x, y + bwH * 0.72, p.z], [b.x, y + 0.08, b.z], 0.11);
      P.bar(bwCol, [p.x, y + 0.08, p.z], [b.x, y + 0.08, b.z], 0.1);
    }
  }
  // --- a watertight store hatch and a vent cowl tucked cleanly on the raised deck inside the V pocket
  const hx = farX + Math.min(0.75 * k, wingReach * 0.35);
  const hs = 0.45 * k;
  P.ext(toyMat(SC.deckGrey, {rough: 0.7}), hx - hs, hx + hs, y, y + 0.35 * k, -hs, hs, 0.08 * k);
  P.ext(M.ink, hx - hs * 0.9, hx + hs * 0.9, y + 0.33 * k, y + 0.42 * k, -hs * 0.9, hs * 0.9, 0.05 * k);
  const vz = Math.min(0.8 * k, wingReach * 0.45);
  P.cyl(M.ink, 0.2 * k, 0.2 * k, 0.6 * k, hx, y + 0.3 * k, vz, 'y', 12);
  P.add(M.ink, rb(0.45 * k, 0.16 * k, 0.28 * k, 0.07 * k), hx, y + 0.62 * k, vz - 0.2 * k, 0.4, 0, 0);
  // --- the anchor windlass, well forward of the breakwater apex and well aft of the narrowing bow tip
  const wx = clamp(Math.max(apexX + 2.2 * k + 1.2, lerp(x0, x1, 0.45)), x0 + 3, x1 - 6.0 * k);
  const wy = H.deckY(wx);
  const spread = 1.7 * k;
  const drumR = spread + 0.9 * k;
  P.ext(iron, wx - 1.6 * k, wx + 1.6 * k, wy, wy + 0.3 * k, -drumR - 0.6 * k, drumR + 0.6 * k, 0.1);
  P.cyl(iron, 0.4 * k, 0.4 * k, (drumR + 0.6 * k) * 2, wx, wy + 0.9 * k, 0, 'z', 16);
  for (const sd of [-1, 1]) {
    P.cyl(M.ink, 0.8 * k, 0.8 * k, 0.6 * k, wx, wy + 0.9 * k, sd * spread, 'z', 16);
    P.cyl(iron, 0.55 * k, 0.55 * k, 0.8 * k, wx, wy + 0.9 * k, sd * drumR, 'z', 14);
  }
  P.ext(iron, wx - 0.5 * k, wx + 0.5 * k, wy - 0.25 * k, wy + 0.45 * k, -0.6 * k, 0.6 * k, 0.1);
  P.cyl(M.ink, 0.3 * k, 0.3 * k, 0.1 * k, wx - 0.8 * k, wy + 1.7 * k, 0.4 * k, 'x', 14);
  P.rod(M.ink, [wx - 0.8 * k, wy + 0.9 * k, -0.5 * k], [wx - 0.8 * k, wy + 1.3 * k, -0.75 * k], 0.045 * k);
  // --- the chain run: from the wildcat/gypsy across the chain stopper into a deck hawse pipe collar (kept inside
  // the forecastle rail so chains never pierce the hull edge)
  const hawseX = clamp(wx + 3.2 * k, wx + 1.8 * k, x1 - 3.2);
  const hawseY = H.deckY(hawseX);
  const hawseZ = clamp(spread + 0.8 * k, spread, Math.max(spread, H.w(hawseX, hawseY) - 1.4 * k));
  const linkGeo = new THREE.TorusGeometry(0.16 * k, 0.055 * k, 8, 14);
  for (const sd of [-1, 1]) {
    P.cyl(iron, 0.22 * k, 0.22 * k, 0.8 * k, wx, wy - 0.2, sd * spread, 'y', 12);
    P.cyl(M.ink, 0.34 * k, 0.38 * k, 0.26 * k, hawseX, hawseY + 0.13 * k, sd * hawseZ, 'y', 14);
    const stopX = lerp(wx, hawseX, 0.5);
    const stopY = H.deckY(stopX);
    const stopZ = lerp(spread, hawseZ, 0.5);
    P.ext(M.ink, stopX - 0.45 * k, stopX + 0.45 * k, stopY, stopY + 0.45 * k, sd * stopZ - 0.38 * k, sd * stopZ + 0.38 * k, 0.08);
    const start = V3(wx, wy + 0.18 * k, sd * spread);
    const end = V3(hawseX, hawseY + 0.18 * k, sd * hawseZ);
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const p = start.clone().lerp(end, i / n);
      P.add(chainMat, linkGeo, p.x, p.y, p.z, PI / 2, i % 2 ? PI / 2 : 0, 0);
    }
  }
  // --- mooring bollards paired with the fore and aft fairleads, plus twin forecastle mooring winches
  const bxFwd = lerp(x0 + 2.2, H.xf - Math.max(3, H.L * 0.025), 1);
  for (const t of [0, 1]) {
    const bx = lerp(x0 + 2.2, H.xf - Math.max(3, H.L * 0.025), t);
    const by = H.deckY(bx);
    const bz = Math.max(0.8, H.w(bx, by) - 1.6 * k);
    for (const sd of [-1, 1]) bollard(P, bx, by, sd * bz, k);
  }
  const mxW = clamp(apexX + 1.4 * k, x0 + 2.8, wx - 1.8 * k);
  const mwy = H.deckY(mxW);
  const mwz = Math.max(2.4 * k, H.w(mxW, mwy) - 2.6 * k);
  if (H.w(mxW, mwy) > 4.4 * k) {
    for (const sd of [-1, 1]) mooringWinch(P, mxW, mwy, sd * mwz, k * 0.85);
  }
  if (mast) {
    // realistic foremast: tapered mast with crow's-nest lookout platform, access ladder, braced yardarm,
    // forward masthead navigation light housing and top anchor light — plus a slender jackstaff at the stemhead
    const mx = Math.min(x1 - 4.4, Math.max(wx + 2.4 * k + 1.2, lerp(x0, x1, 0.72)));
    const my = H.deckY(mx);
    const mh = 9.4 * clamp(k, 0.78, 1.15);
    const platY = my + mh * 0.58;
    const yardY = my + mh * 0.76;
    const yardW = 1.85 * k;
    P.cyl(M.white, 0.18 * k, 0.34 * k, mh, mx, my + mh / 2, 0, 'y', 12);
    // lookout / lamp service platform with yellow deck and white safety rail
    P.ext(M.yellow, mx - 0.55 * k, mx + 0.85 * k, platY - 0.08, platY + 0.08, -0.75 * k, 0.75 * k, 0.06);
    for (const s of [-1, 1]) {
      P.rod(M.white, [mx - 0.5 * k, platY + 0.85 * k, s * 0.7 * k], [mx + 0.8 * k, platY + 0.85 * k, s * 0.7 * k], 0.035);
      P.rod(M.white, [mx - 0.5 * k, platY, s * 0.7 * k], [mx - 0.5 * k, platY + 0.85 * k, s * 0.7 * k], 0.035);
      P.rod(M.white, [mx + 0.8 * k, platY, s * 0.7 * k], [mx + 0.8 * k, platY + 0.85 * k, s * 0.7 * k], 0.035);
    }
    P.rod(M.white, [mx + 0.8 * k, platY + 0.85 * k, -0.7 * k], [mx + 0.8 * k, platY + 0.85 * k, 0.7 * k], 0.035);
    // vertical ladder on the aft face up to the crow's-nest platform
    const lSteps = Math.max(6, Math.round((platY - my) / 0.45));
    for (let i = 1; i <= lSteps; i++) {
      const ly = lerp(my, platY, i / lSteps);
      P.ext(M.steel, mx - 0.48 * k, mx - 0.36 * k, ly - 0.02, ly + 0.02, -0.22 * k, 0.22 * k, 0.01);
    }
    for (const rz of [-0.22 * k, 0.22 * k]) P.rod(M.steel, [mx - 0.42 * k, my, rz], [mx - 0.42 * k, platY + 0.85 * k, rz], 0.03);
    // braced yardarm with signal light tips & forward masthead navigation light shield
    P.ext(M.white, mx - 0.12 * k, mx + 0.12 * k, yardY - 0.1, yardY + 0.1, -yardW, yardW, 0.04);
    for (const s of [-1, 1]) {
      P.bar(M.white, [mx, platY + 0.3 * k, 0], [mx, yardY, s * yardW * 0.82], 0.06);
      P.add(M.yellow, sphere(0.14 * k), mx, yardY + 0.14 * k, s * (yardW - 0.08 * k));
    }
    P.ext(M.ink, mx + 0.2 * k, mx + 0.65 * k, my + mh * 0.42, my + mh * 0.47, -0.28 * k, 0.28 * k, 0.04);
    P.add(M.white, sphere(0.2 * k), mx + 0.45 * k, my + mh * 0.45, 0);
    P.add(M.white, sphere(0.24 * k), mx, my + mh + 0.18 * k, 0);
    // slender jackstaff right near the bow tip
    const jx = H.xf - 1.5;
    const jy = H.deckY(jx);
    P.cyl(M.white, 0.05, 0.08, 2.0, jx, jy + 1.0, 0, 'y', 8);
    P.add(M.white, sphere(0.1), jx, jy + 2.05, 0);
  }
  return H.deckY(x1);
}

/** mooring bitts on the deck at given x positions, both sides; returns the quay-side (+z) points */
export function bitts(P, H, list) {
  const M = mats();
  return list.map((x) => {
    const y = H.deckY(x);
    const z = H.w(x, y) - 1.2;
    for (const s of [-1, 1]) for (const dx of [-0.5, 0.5]) P.cyl(M.ink, 0.32, 0.32, 0.9, x + dx, y + 0.45, s * z, 'y', 12);
    return V3(x, y + 0.8, z);
  });
}
