// Grab Ship Unloader: the fixed portal (static tpl) - A-leg legs, upper portal crown, twin box girder,
// apex A-frame + light mast, STS-style machinery house, counterweight, crane-hung buffer hopper (clear truck
// lane below), parallel grounded stair tower (clear of truck lane), sleek sloped-glass cabin + catwalk.
// All human-facing features (rail height, rung pitch, stair rise, door height) come from HUMAN (core/scale.js).
import * as THREE from 'three';
import {toyMat} from '../../../core/style.js';
import {mats, tpl, decalMat} from '../../../core/parts.js';
import {HUMAN} from '../../../core/scale.js';
import {louverTex, claddingTex} from '../sts-parts.js';
import {PAL, GSU_SPEC as S} from './spec.js';

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});

/** linear taper of the A-leg half-width in x between the base (y = 0) and the leg top (y = topY). */
const legX = (y, topY) => {
  const t = Math.min(1, Math.max(0, y / topY));
  return S.legBaseX + (S.legTopX - S.legBaseX) * t;
};

function addLeg(P, mat, sx, sz, topY) {
  const n = 6;
  const halfT = S.legHalfT;
  const yStart = 1.9; // socketed inside the leg collar (y = 1.6..2.25) so the leg never pierces the bogie beam
  for (let i = 0; i < n; i++) {
    const y0 = yStart + ((topY - yStart) * i) / n, y1 = yStart + ((topY - yStart) * (i + 1)) / n;
    const x0 = sx * legX(y0, topY), x1 = sx * legX(y1, topY);
    P.bar(mat, [x0, y0, sz], [x1, y1, sz], halfT * 2, 0);
  }
}

/** A handrail run (posts every ~1.2 m + top rail + mid rail) between (x0,z0,y0) and (x1,z1,y1). */
function handrail(P, mat, x0, z0, x1, z1, y0, y1 = y0) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = y0 + (y1 - y0) * t;
    P.bar(mat, [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, y + HUMAN.RAIL, z0 + (z1 - z0) * t], 0.045);
  }
  P.bar(mat, [x0, y0 + HUMAN.RAIL, z0], [x1, y1 + HUMAN.RAIL, z1], 0.04);
  P.bar(mat, [x0, y0 + HUMAN.RAIL * 0.52, z0], [x1, y1 + HUMAN.RAIL * 0.52, z1], 0.03);
}

/** Smooth 4-sided tapered steel frustum (open top & bottom) for the buffer hopper. */
function frustumGeo(tx, tz, bx, bz, h) {
  const corners = [
    [-bx, 0, -bz], [bx, 0, -bz], [bx, 0, bz], [-bx, 0, bz],
    [-tx, h, -tz], [tx, h, -tz], [tx, h, tz], [-tx, h, tz],
  ];
  const pos = [];
  const pushTri = (a, b, c) => pos.push(...corners[a], ...corners[b], ...corners[c]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushTri(i, j, 4 + j); pushTri(i, 4 + j, 4 + i);
    pushTri(i, 4 + j, j); pushTri(i, 4 + i, 4 + j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Upper switchback stair tower along Z (y = yBase..topY, x = 4.3..5.2, z = 1.0..6.2):
 * Starts at z1 = 6.2 at yBase = 14.06 (fed by the STS-style leg-hugging caged ladder below), so
 * flight 0 (y = 17.57) and flight 2 (y = 24.60) both land at z0 (1.0..2.1), feeding the cabin catwalk
 * and girder-top walkway. Supported from the y = 12 portal tie / A-leg with zero columns touching y = 0.
 */
function stairTower(P, steel, dark, rail, xC, width, z0, z1, yBase, topY) {
  const flights = 3; // 14.06 -> 17.57 (cabin) -> 21.09 -> 24.60 (girder)
  const dy = (topY - yBase) / flights;
  const steps = Math.max(6, Math.round(dy / HUMAN.RISE));
  const r = dy / steps;
  const xA = xC - width / 2, xB = xC + width / 2;
  const landL = 1.1;
  const fz0 = z0 + landL, fz1 = z1 - landL;

  // Upper corner posts: z1 posts start at yBase (14.06), z0 posts start at y = 17.57 (so no hanging tail below y = 17.57 landing!)
  const yCab = yBase + dy; // 17.57
  for (const cx of [xA - 0.06, xB + 0.06]) {
    P.bar(dark, [cx, yBase - 0.05, z1 - 0.05], [cx, topY, z1 - 0.05], 0.14, 0);
    P.bar(dark, [cx, yCab - 0.05, z0 + 0.05], [cx, topY, z0 + 0.05], 0.14, 0);
    P.bar(dark, [cx, yCab - 0.05, z0 + 0.05], [S.girderOuterX, S.girderBot + 0.2, z0 + 0.05], 0.12, 0);
    P.bar(dark, [cx, yBase - 0.05, z1 - 0.05], [5.65, 12.0, z1 - 0.05], 0.12, 0);
  }
  P.ext(steel, xA - 0.1, xB + 0.1, yBase - 0.06, yBase + 0.03, fz1, z1 + 0.1, 0.015); // entry landing at z1, yBase
  handrail(P, rail, xA, fz1, xA, z1, yBase);
  handrail(P, rail, xB, fz1, xB, z1, yBase);

  let y = yBase;
  let atZ0 = false; // start at z1 so flight 0 (17.57) and flight 2 (24.60) land at z0
  for (let f = 0; f < flights; f++) {
    const zStart = atZ0 ? fz0 : fz1, zEnd = atZ0 ? fz1 : fz0;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 1) / steps;
      P.sharp(steel, xA, xB, y + i * r, y + i * r + 0.04, Math.min(zStart + (zEnd - zStart) * t0, zStart + (zEnd - zStart) * t1), Math.max(zStart + (zEnd - zStart) * t0, zStart + (zEnd - zStart) * t1));
    }
    for (const x of [xA, xB]) {
      P.bar(steel, [x, y, zStart], [x, y + dy, zEnd], 0.09, 0);
      handrail(P, rail, x, zStart, x, zEnd, y, y + dy);
    }
    y += dy;
    const lz0 = atZ0 ? fz1 : z0;
    const lz1 = atZ0 ? z1 : fz0;
    P.ext(steel, xA - 0.08, xB + 0.08, y - 0.05, y + 0.03, lz0, lz1, 0.015);
    const outerZ = atZ0 ? lz1 : lz0;
    if (f !== 0) handrail(P, rail, xA, outerZ, xB, outerZ, y); // keep -z open at y = 17.57 for cabin catwalk
    if (f !== flights - 1) handrail(P, rail, xA, lz0, xA, lz1, y); // keep -x open at y = 24.60 for girder bridge
    handrail(P, rail, xB, lz0, xB, lz1, y);
    if (f === flights - 1) {
      P.ext(steel, 3.45, xA, y - 0.05, y + 0.03, lz0, lz1, 0.015);
      handrail(P, rail, 3.45, lz0, xA, lz0, y);
      handrail(P, rail, 3.45, lz1, xA, lz1, y);
    }
    atZ0 = !atZ0;
  }
}

/**
 * Static GSU frame: portal legs, upper portal crown, twin girder, apex, STS-style machinery house,
 * counterweight, crane-hung buffer hopper (open truck lane below), parallel stair tower (z = 1.0..6.2),
 * sleek sloped-glass cabin + catwalk.
 * @param {object} o {color, backreach} - both are part of the tpl cache key (geometry depends on them)
 * @returns {{group: THREE.Group, zGirderEnd: number, wsTopY: number, lsTopY: number}}
 */
export function buildFrame({color = PAL.body, backreach = 10} = {}) {
  const group = new THREE.Group();
  const M = mats();
  const body = paint(color, 0.55);
  const house = paint(PAL.house, 0.6);
  const steel = paint(PAL.steel, 0.55);
  const dark = paint(PAL.dark, 0.6);
  const rail = paint(PAL.rail, 0.5);
  const zWR = S.zWR, zLR = S.zLR;
  const zGirderEnd = zLR + backreach;
  const wsTopY = S.girderTop + 5.8;
  const lsTopY = S.girderTop - 0.25;

  tpl(`gsu-frame|${color}|${backreach}`, (P) => {
    // 1. A-leg portal: 4 tapered legs + sill beams + upper waterside portal crown + mid-height ties
    for (const sx of [-1, 1]) {
      addLeg(P, body, sx, zWR, wsTopY);
      addLeg(P, body, sx, zLR, lsTopY);
      P.ext(dark, sx * S.legBaseX - 1.4, sx * S.legBaseX + 1.4, 0.1, 0.5, zWR - 0.65, zWR + 0.65, 0.08);
      P.ext(dark, sx * S.legBaseX - 1.4, sx * S.legBaseX + 1.4, 0.1, 0.5, zLR - 0.65, zLR + 0.65, 0.08);
      P.ext(body, sx * S.legTopX - 0.85, sx * S.legTopX + 0.85, wsTopY - 0.25, wsTopY + 0.3, zWR - 0.55, zWR + 0.55, 0.05);
      P.ext(body, sx * S.legTopX - 0.85, sx * S.legTopX + 0.85, lsTopY - 0.25, lsTopY + 0.3, zLR - 0.55, zLR + 0.55, 0.05);
      P.bar(body, [sx * legX(19.0, wsTopY), 19.0, zWR], [sx * S.girderOuterX, S.girderBot + 0.3, zWR + 1.8], 0.32, 0);
      P.bar(body, [sx * legX(19.0, lsTopY), 19.0, zLR], [sx * S.girderOuterX, S.girderBot + 0.3, zLR - 1.8], 0.32, 0);
      P.bar(body, [sx * S.legTopX, wsTopY, zWR], [sx * S.apex.x, S.apex.y, S.apex.z], 0.3, 0);
      P.bar(body, [sx * legX(12, wsTopY), 12, zWR], [sx * legX(12, lsTopY), 12, zLR], 0.42, 0);
    }
    P.ext(body, -S.legTopX, S.legTopX, wsTopY - 0.3, wsTopY + 0.3, zWR - 0.4, zWR + 0.4, 0.05);

    // 2. Twin box girder, heavy boom hinge clevis lugs, underslung trolley rail, cantilevered top walkway
    for (const sx of [-1, 1]) {
      P.ext(body, Math.min(sx * S.girderOuterX, sx * S.girderInnerX), Math.max(sx * S.girderOuterX, sx * S.girderInnerX), S.girderBot, S.girderTop, zWR - 0.4, zGirderEnd, 0.08);
      // Double clevis ear plates wrapping the boom hinge pin (z = -7.6, y = 24.8)
      for (const dx of [-0.34, 0.34]) {
        P.ext(body, sx * 2.0 + dx - 0.1, sx * 2.0 + dx + 0.1, S.girderTop - 1.0, S.hinge.y + 0.45, S.hinge.z - 0.35, zWR - 0.2, 0.04);
      }
      P.cyl(dark, 0.22, 0.22, 0.95, sx * 2.0, S.hinge.y, S.hinge.z, 'x', 14);
      P.sharp(body, Math.min(sx * 1.22, sx * S.girderInnerX), Math.max(sx * 1.22, sx * S.girderInnerX), S.girderBot - 0.05, S.girderBot + 0.1, zWR - 0.4, 2.0);
      P.sharp(steel, Math.min(sx * 1.24, sx * 1.36), Math.max(sx * 1.24, sx * 1.36), S.girderBot + 0.1, S.trolleyRailY, zWR - 0.4, 2.0);
    }
    // Girder-top walkway placed OUTSIDE the apex A-frame (x = 2.55..3.45) and ending cleanly at mhZ0 = 6.0
    P.ext(steel, 2.55, 3.45, S.girderTop - 0.02, S.girderTop + 0.08, zWR + 0.2, 6.0, 0.02);
    for (let z = zWR + 1.0; z <= 5.5; z += 2.6) {
      P.bar(steel, [S.girderOuterX, S.girderTop - 0.6, z], [3.42, S.girderTop - 0.02, z], 0.1, 0);
    }
    handrail(P, rail, 2.58, zWR + 0.3, 2.58, 4.5, S.girderTop + 0.08);
    handrail(P, rail, 3.42, zWR + 0.3, 3.42, 1.0, S.girderTop + 0.08); // entry gap z = 1.0..2.1 for stair top
    handrail(P, rail, 3.42, 2.1, 3.42, 3.7, S.girderTop + 0.08); // entry gap z = 3.7..4.5 for roof ladder branch
    // Dedicated side landing (x = 3.45..4.15, z = 3.7..5.95) for roof ladder, completely clear of the door stair (z = 4.5..6.0)
    P.ext(steel, 3.45, 4.15, S.girderTop - 0.02, S.girderTop + 0.08, 3.7, 5.95, 0.02);
    handrail(P, rail, 3.45, 3.7, 4.12, 3.7, S.girderTop + 0.08);
    handrail(P, rail, 4.12, 3.7, 4.12, 5.95, S.girderTop + 0.08);
    handrail(P, rail, 3.45, 4.5, 3.45, 5.95, S.girderTop + 0.08);

    // 3. Apex A-frame + cross-beam + light mast (at x = +-2.0, completely clear of x = 2.55..3.45 walkway)
    for (const sx of [-1, 1]) {
      P.bar(body, [sx * S.apex.x, S.girderTop, -6.6], [sx * S.apex.x, S.apex.y, S.apex.z], 0.32, 0);
      P.bar(body, [sx * S.apex.x, S.girderTop, 5.0], [sx * S.apex.x, S.apex.y, S.apex.z], 0.28, 0);
    }
    P.ext(body, -S.boomHoistX - 0.35, S.boomHoistX + 0.35, S.apex.y - 0.28, S.apex.y + 0.28, S.apex.z - 0.28, S.apex.z + 0.28, 0.05);
    P.cyl(steel, 0.08, 0.05, S.lightMastY - S.apex.y, 0, (S.apex.y + S.lightMastY) / 2, S.apex.z, 'y', 10);
    P.beacon(0, S.lightMastY, S.apex.z);

    // 4. STS-style Machinery House (corrugated cladding, colored cornice, HVAC fans, resistor bank, monorail hoist)
    const mhY0 = S.girderTop, mhY1 = S.girderTop + 6.0;
    const mhZ0 = 6.0, mhZ1 = 16.0;
    const louver = decalMat(louverTex(), {opaque: true});
    const cladTex = claddingTex();
    cladTex.repeat.set(3, 1);
    const whiteClad = new THREE.MeshStandardMaterial({map: cladTex, roughness: 0.56});
    const floodMat = new THREE.MeshStandardMaterial({color: '#fff4d6', emissive: '#ffe7ad', emissiveIntensity: 1.4, roughness: 0.3});
    P.ext(dark, -4.08, 4.08, mhY0, mhY0 + 0.45, mhZ0 - 0.08, mhZ1 + 0.08, 0.06);
    P.ext(whiteClad, -4.0, 4.0, mhY0 + 0.4, mhY1 - 0.45, mhZ0, mhZ1, 0.28);
    P.ext(body, -4.16, 4.16, mhY1 - 0.5, mhY1, mhZ0 - 0.16, mhZ1 + 0.16, 0.14);
    P.ext(steel, -2.8, -0.5, mhY1 - 0.04, mhY1 + 0.85, mhZ0 + 1.2, mhZ0 + 4.8, 0.1);
    for (const fz of [mhZ0 + 2.1, mhZ0 + 3.9]) {
      P.cyl(dark, 0.55, 0.6, 0.24, -1.65, mhY1 + 0.94, fz, 'y', 16);
      P.cyl(M.ink, 0.46, 0.46, 0.06, -1.65, mhY1 + 1.05, fz, 'y', 16);
    }
    P.ext(steel, 0.5, 2.8, mhY1 - 0.04, mhY1 + 0.92, mhZ0 + 1.2, mhZ0 + 4.8, 0.1);
    P.print(louver, 3.2, 0.7, 2.82, mhY1 + 0.44, mhZ0 + 3.0, PI / 2);
    P.print(louver, 3.2, 0.7, 0.48, mhY1 + 0.44, mhZ0 + 3.0, -PI / 2);
    P.ext(dark, -1.12, 1.12, mhY1 - 0.02, mhY1 + 0.16, mhZ0 + 6.4, mhZ1 - 1.2, 0.04);
    P.ext(steel, -1.02, 1.02, mhY1 + 0.12, mhY1 + 0.24, mhZ0 + 6.5, mhZ1 - 1.3, 0.04);
    for (const mz of [mhZ0 + 6.2, mhZ1 - 0.4]) {
      for (const sx of [-1, 1]) P.ext(steel, sx * 1.25 - 0.12, sx * 1.25 + 0.12, mhY1 - 0.04, mhY1 + 1.85, mz - 0.14, mz + 0.14, 0.03);
      P.ext(steel, -1.38, 1.38, mhY1 + 1.72, mhY1 + 1.94, mz - 0.16, mz + 0.16, 0.04);
    }
    P.ext(dark, -0.22, 0.22, mhY1 + 1.35, mhY1 + 1.76, mhZ0 + 6.0, mhZ1 + 1.9, 0.05);
    P.ext(rail, -0.26, 0.26, mhY1 + 1.32, mhY1 + 1.8, mhZ1 + 1.85, mhZ1 + 1.98, 0.02);
    const hz = mhZ1 + 1.15;
    P.ext(rail, -0.34, 0.34, mhY1 + 0.92, mhY1 + 1.38, hz - 0.38, hz + 0.38, 0.05);
    P.cyl(M.ink, 0.03, 0.03, 0.45, 0, mhY1 + 0.7, hz, 'y', 8);
    P.ext(dark, -0.14, 0.14, mhY1 + 0.38, mhY1 + 0.56, hz - 0.12, hz + 0.12, 0.03);
    const hCurve = new THREE.CatmullRomCurve3([V3(0, mhY1 + 0.4, hz), V3(0, mhY1 + 0.2, hz + 0.14), V3(0, mhY1 + 0.04, hz + 0.02), V3(0, mhY1 + 0.12, hz - 0.16)]);
    P.add(steel, new THREE.TubeGeometry(hCurve, 10, 0.045, 8, false), 0, 0, 0);
    // Roof handrails with entry gap at x = 3.45..4.15 on front-right for the roof ladder (at x = 3.82, clear of door)
    handrail(P, rail, -3.8, mhZ0 + 0.15, 3.35, mhZ0 + 0.15, mhY1);
    handrail(P, rail, -3.8, mhZ0 + 0.15, -3.8, mhZ1 - 0.15, mhY1);
    handrail(P, rail, 3.8, mhZ0 + 0.35, 3.8, mhZ1 - 0.15, mhY1);
    handrail(P, rail, -3.8, mhZ1 - 0.15, 3.8, mhZ1 - 0.15, mhY1);
    const rlX = 3.82;
    for (const dx of [-0.22, 0.22]) P.bar(dark, [rlX + dx, S.girderTop + 0.08, mhZ0 - 0.16], [rlX + dx, mhY1 + HUMAN.RAIL, mhZ0 - 0.16], 0.045);
    for (let y = S.girderTop + 0.38; y <= mhY1 + 0.1; y += HUMAN.RUNG) P.bar(rail, [rlX - 0.22, y, mhZ0 - 0.16], [rlX + 0.22, y, mhZ0 - 0.16], 0.035);
    for (const fx of [-2.4, 2.4]) {
      P.ext(dark, fx - 0.25, fx + 0.25, mhY1 - 0.65, mhY1 - 0.42, mhZ1 - 0.02, mhZ1 + 0.18, 0.03);
      P.ext(floodMat, fx - 0.18, fx + 0.18, mhY1 - 0.62, mhY1 - 0.47, mhZ1 + 0.16, mhZ1 + 0.21, 0.01);
    }
    for (const sx of [-1, 1]) {
      for (const lz of [8.5, 13.5]) P.print(louver, 2.2, 2.0, sx * 4.02, mhY0 + 3.2, lz, (sx * PI) / 2);
    }
    P.ext(steel, -1.25, 1.25, mhY0 + 0.45, mhY0 + 3.0, mhZ1 - 0.05, mhZ1 + 0.05, 0.04);
    P.print(louver, 2.2, 2.2, 0, mhY0 + 1.72, mhZ1 + 0.06, 0);
    P.ext(M.glass, -3.2, -1.8, mhY0 + 3.6, mhY0 + 4.5, mhZ1 - 0.04, mhZ1 + 0.04, 0.03);
    P.ext(M.glass, 1.8, 3.2, mhY0 + 3.6, mhY0 + 4.5, mhZ1 - 0.04, mhZ1 + 0.04, 0.03);
    // Waterside access door aligned directly with the x = 2.55..3.45 walkway + clean 5-step stair
    P.sharp(steel, 2.55, 3.45, mhY0 + 0.96, mhY0 + 1.04 + HUMAN.DOOR, mhZ0 - 0.08, mhZ0 + 0.02);
    P.sharp(M.glass, 2.63, 3.37, mhY0 + 1.0, mhY0 + 1.0 + HUMAN.DOOR, mhZ0 - 0.12, mhZ0 - 0.06);
    P.ext(dark, -4.0, 4.0, S.girderBot + 2.0, mhY0, 15.0, Math.min(17.0, zGirderEnd), 0.08);
    {
      const doorSteps = 5, doorRise = 0.92 / doorSteps, doorTread = 0.3;
      const zStart = mhZ0 - doorSteps * doorTread;
      for (let i = 0; i < doorSteps; i++) {
        const y0 = S.girderTop + 0.08 + i * doorRise;
        P.sharp(steel, 2.58, 3.42, y0, y0 + 0.04, zStart + i * doorTread, zStart + (i + 1) * doorTread);
      }
      for (const x of [2.58, 3.42]) {
        P.bar(steel, [x, S.girderTop + 0.08, zStart], [x, S.girderTop + 1.0, mhZ0], 0.08, 0);
        handrail(P, rail, x, zStart, x, mhZ0, S.girderTop + 0.08, S.girderTop + 1.0);
      }
    }
    for (const sx of [-1, 1]) {
      P.cyl(steel, 0.22, 0.22, 0.4, sx * S.boomHoistX, 28.58, 6.0, 'z', 14);
      P.cyl(dark, 0.14, 0.14, 0.44, sx * S.boomHoistX, 28.58, 6.0, 'z', 10);
    }

    // 5. Real GSU Eco-Hopper: windscreen shroud, grizzly bars + flex-flap dust baffles, side dust-collector filters,
    //    stiffened tapered funnel, clamshell gate + telescopic bellows loading chute (clear above 3.51 m trucks)
    {
      const zc = S.zHopper;
      const topX = 4.0, topZ = 3.0, botX = 0.9, botZ = 0.9;
      const yTop = 13.5, yBot = 6.0;
      P.add(steel, frustumGeo(topX, topZ, botX, botZ, yTop - yBot), 0, yBot, zc);
      // Hollow perimeter frame + 1.05 m tall windscreen / splash shroud (y = 13.5..14.55, clear below grab at 14.82)
      P.ext(body, -topX - 0.2, topX + 0.2, yTop - 0.35, yTop + 0.25, zc - topZ - 0.2, zc - topZ + 0.2, 0.04);
      P.ext(body, -topX - 0.2, topX + 0.2, yTop - 0.35, yTop + 0.25, zc + topZ - 0.2, zc + topZ + 0.2, 0.04);
      P.ext(body, -topX - 0.2, -topX + 0.2, yTop - 0.35, yTop + 0.25, zc - topZ, zc + topZ, 0.04);
      P.ext(body, topX - 0.2, topX + 0.2, yTop - 0.35, yTop + 0.25, zc - topZ, zc + topZ, 0.04);
      // Windscreen shroud panels around top rim
      P.sharp(steel, -topX - 0.06, topX + 0.06, yTop + 0.2, yTop + 1.05, zc - topZ - 0.08, zc - topZ + 0.04);
      P.sharp(steel, -topX - 0.06, topX + 0.06, yTop + 0.2, yTop + 1.05, zc + topZ - 0.04, zc + topZ + 0.08);
      P.sharp(steel, -topX - 0.08, -topX + 0.04, yTop + 0.2, yTop + 1.05, zc - topZ, zc + topZ);
      P.sharp(steel, topX - 0.04, topX + 0.08, yTop + 0.2, yTop + 1.05, zc - topZ, zc + topZ);
      // Grizzly scalping bar grid + flex-flap dust baffle strips inside upper throat (y = 13.1)
      for (let gx = -3.0; gx <= 3.0; gx += 1.0) {
        P.sharp(dark, gx - 0.06, gx + 0.06, yTop - 0.45, yTop - 0.22, zc - topZ + 0.15, zc + topZ - 0.15);
      }
      for (const gz of [zc - 1.5, zc, zc + 1.5]) {
        P.sharp(dark, -topX + 0.15, topX - 0.15, yTop - 0.52, yTop - 0.35, gz - 0.08, gz + 0.08);
      }
      // Side-mounted reverse-jet dust collector filter housings + extraction ducts (waterside & landside faces)
      for (const sz of [-1, 1]) {
        const dz = zc + sz * (topZ + 0.55);
        P.ext(steel, -2.2, 2.2, yTop - 1.6, yTop + 0.1, dz - 0.45, dz + 0.45, 0.06);
        P.cyl(dark, 0.22, 0.22, 1.1, -1.5, yTop + 0.65, dz, 'y', 12); // exhaust stack
        P.cyl(dark, 0.22, 0.22, 1.1, 1.5, yTop + 0.65, dz, 'y', 12);
        for (const dx of [-1.2, 1.2]) P.bar(dark, [dx, yTop - 0.5, zc + sz * (topZ - 0.1)], [dx, yTop - 0.5, dz], 0.22, 0);
      }
      // Exterior sloped stiffener ribs + mid collar ring + hanger struts to twin girders & waterside A-legs
      P.ext(dark, -2.55, 2.55, 9.6, 9.95, zc - 2.05, zc + 2.05, 0.03);
      for (const sx of [-1, 1]) {
        P.bar(dark, [sx * topX, yTop - 0.2, zc], [sx * botX, yBot + 0.2, zc], 0.14, 0);
        for (const sz of [-1, 1]) {
          P.bar(dark, [sx * topX * 0.5, yTop - 0.2, zc + sz * topZ], [sx * botX * 0.5, yBot + 0.2, zc + sz * botZ], 0.12, 0);
          P.bar(body, [sx * topX, yTop, zc + sz * topZ], [sx * S.girderOuterX, S.girderBot + 0.2, zc + sz * topZ], 0.3, 0);
        }
        P.bar(body, [sx * topX, yTop, zc - topZ], [sx * legX(yTop, wsTopY), yTop, zWR], 0.3, 0);
      }
      // Vibrating feeder / clamshell gate housing (y = 5.4..6.1) + telescopic bellows loading chute (y = 4.65..5.4)
      P.ext(steel, -botX - 0.12, botX + 0.12, 5.45, yBot + 0.1, zc - botZ - 0.12, zc + botZ + 0.12, 0.04);
      for (const sx of [-1, 1]) P.cyl(rail, 0.08, 0.08, 0.65, sx * (botX + 0.18), 5.55, zc, 'y', 10); // gate actuators
      for (let k = 0; k < 3; k++) {
        const cy = 5.25 - k * 0.24;
        const cr = 0.62 - k * 0.05;
        P.cyl(dark, cr, cr + 0.04, 0.22, 0, cy, zc, 'y', 16);
      }
    }

    // 6. Sleek Reverse-Sloped Operator Cabin (ExtrudeGeometry side profile, zero gaps, slim overhead hangers)
    const cbX0 = 2.6, cbX1 = 4.8, cbY0 = 17.57, cbY1 = 20.37, cbZ0 = -10.3, cbZ1 = -7.8;
    // Compact overhead cantilever frame under girder + 4 slim hanger posts (no tall black roof blinders)
    P.ext(dark, 2.5, 4.7, S.girderBot - 0.22, S.girderBot + 0.04, cbZ0 + 0.3, zWR + 0.2, 0.04);
    for (const cx of [cbX0 + 0.14, cbX1 - 0.14]) {
      for (const cz of [cbZ0 + 0.45, cbZ1 - 0.18]) {
        P.bar(dark, [cx, cbY1 + 0.06, cz], [cx, S.girderBot - 0.1, cz], 0.12, 0);
      }
    }
    // Lower hull + rear wall + roof cap + reverse-sloped panoramic windshield (top overhangs forward for downward hold view)
    const cbZBot = -9.75; // bottom of front wall sits back 0.55 m from top brow cbZ0 (-10.3)
    P.ext(house, cbX0, cbX1, cbY0, cbY0 + 0.58, cbZBot, cbZ1, 0.05); // lower hull
    P.ext(house, cbX0, cbX1, cbY1 - 0.12, cbY1, cbZ0, cbZ1, 0.04); // roof
    P.ext(dark, cbX0 - 0.05, cbX1 + 0.05, cbY1, cbY1 + 0.09, cbZ0 - 0.05, cbZ1 + 0.05, 0.02); // slim roof cap
    // Side walls (trapezoidal ExtrudeGeometry matching the exact front slope)
    const sideShape = new THREE.Shape();
    sideShape.moveTo(cbZBot, cbY0 + 0.54);
    sideShape.lineTo(cbZ1, cbY0 + 0.54);
    sideShape.lineTo(cbZ1, cbY1 - 0.1);
    sideShape.lineTo(cbZ0, cbY1 - 0.1);
    sideShape.closePath();
    const sideGeo = new THREE.ExtrudeGeometry(sideShape, {depth: 0.04, bevelEnabled: false});
    sideGeo.rotateY(PI / 2); // local x -> z? Wait: Shape (x=z, y=y); rotateY(-PI/2) maps +x -> +z, +y -> +y, +z -> -x
    const sideGlassGeo = new THREE.ExtrudeGeometry(sideShape, {depth: 0.03, bevelEnabled: false});
    sideGlassGeo.rotateY(-PI / 2);
    // Use clean sloped front glass + corner mullions + trapezoidal side glass aligned with (-z, y)
    const frontSlopeLen = Math.hypot(cbZBot - cbZ0, (cbY1 - 0.1) - (cbY0 + 0.55));
    const frontSlopeAng = -Math.atan2(cbZBot - cbZ0, (cbY1 - 0.1) - (cbY0 + 0.55)); // tilts top forward (-z) & bottom back (+z)
    P.put(
      M.glass,
      new THREE.BoxGeometry(cbX1 - cbX0 - 0.14, frontSlopeLen, 0.05),
      new THREE.Matrix4().compose(
        V3((cbX0 + cbX1) / 2, (cbY0 + 0.55 + cbY1 - 0.1) / 2, (cbZ0 + cbZBot) / 2),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(frontSlopeAng, 0, 0)),
        V3(1, 1, 1),
      ),
    );
    // Side glass (solid rectangle back to cbZBot + sloped front triangle filled cleanly by sideShape)
    const sideWinShape = new THREE.Shape();
    sideWinShape.moveTo(-cbZBot, cbY0 + 0.55);
    sideWinShape.lineTo(-cbZ1 + 0.08, cbY0 + 0.55);
    sideWinShape.lineTo(-cbZ1 + 0.08, cbY1 - 0.12);
    sideWinShape.lineTo(-cbZ0, cbY1 - 0.12);
    sideWinShape.closePath();
    const swGeo = new THREE.ExtrudeGeometry(sideWinShape, {depth: 0.04, bevelEnabled: false});
    swGeo.rotateY(PI / 2); // maps shape +x (=-z) -> +z? No: rotateY(+PI/2) maps +x -> -z, so -cbZBot -> +cbZBot!
    P.add(M.glass, swGeo, cbX0, 0, 0);
    P.add(M.glass, swGeo, cbX1 - 0.04, 0, 0);
    for (const cx of [cbX0 + 0.05, cbX1 - 0.05]) {
      P.bar(steel, [cx, cbY0 + 0.55, cbZBot], [cx, cbY1 - 0.1, cbZ0], 0.08, 0);
      P.bar(steel, [cx, cbY0, cbZ1 - 0.05], [cx, cbY1 - 0.1, cbZ1 - 0.05], 0.08, 0);
    }
    P.sharp(house, cbX0, 2.8, cbY0, cbY1 - 0.08, cbZ1 - 0.08, cbZ1);
    P.sharp(house, 3.7, cbX1, cbY0, cbY1 - 0.08, cbZ1 - 0.08, cbZ1);
    P.sharp(steel, 2.8, 3.7, cbY0, cbY0 + HUMAN.DOOR, cbZ1 - 0.08, cbZ1 - 0.02);
    P.ext(steel, 3.1, 4.3, cbY1 + 0.09, cbY1 + 0.42, cbZ1 - 0.95, cbZ1 - 0.15, 0.04);
    // Catwalk from cabin door (z = -7.8) straight back to stair landing at z = 1.0 (y = 17.57)
    P.ext(steel, 2.8, 3.7, 17.5, 17.6, -7.8, 0.1, 0.02);
    P.ext(steel, 2.8, 5.2, 17.5, 17.6, 0.1, 1.0, 0.02);
    handrail(P, rail, 2.82, -7.7, 2.82, 1.0, 17.6);
    handrail(P, rail, 3.68, -7.7, 3.68, 0.1, 17.6);
    handrail(P, rail, 3.68, 0.1, 4.3, 0.1, 17.6);
    handrail(P, rail, 2.82, 1.0, 4.3, 1.0, 17.6);
    handrail(P, rail, 5.18, 0.1, 5.18, 1.0, 17.6);
    handrail(P, rail, 4.3, 0.1, 5.18, 0.1, 17.6);
  }, group);

  // 7. Bottom-half STS-style ground stair + leg-hugging caged ladder (y = 0 -> 14.06), feeding upper stair tower (14.06 -> 24.60)
  const stairs = new THREE.Group();
  group.add(stairs);
  tpl(`gsu-stairs|${color}`, (P) => {
    const steelMat = paint(PAL.steel, 0.55);
    const darkMat = paint(PAL.dark, 0.6);
    const railMat = paint(PAL.rail, 0.5);
    const yMid = 14.06;
    const sillY = 2.25;
    // Ground-to-sill inclined stair outside +x landside bogie collar (x = 9.0, z = 9.6 -> 7.8, y = 0 -> 2.25)
    const stX = S.legBaseX + 2.0, sz0 = zLR + 2.6, sz1 = zLR + 0.8;
    for (const dx of [-0.45, 0.45]) {
      P.bar(darkMat, [stX + dx, 0.05, sz0], [stX + dx, sillY, sz1], 0.065);
      P.bar(railMat, [stX + dx, 0.9, sz0], [stX + dx, sillY + HUMAN.RAIL, sz1], 0.045);
      P.bar(railMat, [stX + dx, 0.05, sz0], [stX + dx, 0.9, sz0], 0.045);
      P.bar(railMat, [stX + dx, sillY, sz1], [stX + dx, sillY + HUMAN.RAIL, sz1], 0.045);
    }
    const nStep = Math.round(sillY / HUMAN.RISE);
    for (let i = 1; i < nStep; i++) {
      const t = i / nStep;
      P.ext(steelMat, stX - 0.42, stX + 0.42, sillY * t - 0.03, sillY * t + 0.03, sz0 + (sz1 - sz0) * t - 0.15, sz0 + (sz1 - sz0) * t + 0.15, 0.015);
    }
    // Sill-top landing clear of the red leg collar (z = 6.7..7.8), open only at stair arrival (x = 8.55..9.45)
    const ladX = (y) => legX(y, lsTopY) + 0.65;
    P.ext(steelMat, ladX(sillY) - 0.15, stX + 0.48, sillY - 0.04, sillY + 0.04, zLR - 0.3, sz1 + 0.05, 0.02);
    handrail(P, railMat, stX + 0.45, sz1, stX + 0.45, zLR - 0.25, sillY);
    handrail(P, railMat, stX + 0.45, zLR - 0.25, ladX(sillY), zLR - 0.25, sillY);
    handrail(P, railMat, ladX(sillY), sz1, stX - 0.45, sz1, sillY);
    // Tapered surface-conforming caged ladder hugging the +x landside leg (y = 2.25 -> yMid = 14.06)
    for (const dz of [-0.28, 0.28]) {
      P.bar(darkMat, [ladX(sillY), sillY, zLR + dz], [ladX(yMid), yMid + HUMAN.RAIL, zLR + dz], 0.045);
    }
    for (let y = sillY + 0.3; y <= yMid; y += HUMAN.RUNG) {
      const lx = ladX(y);
      P.bar(railMat, [lx, y, zLR - 0.28], [lx, y, zLR + 0.28], 0.035);
      if (Math.round((y - sillY) / HUMAN.RUNG) % 6 === 0) {
        for (const dz of [-0.26, 0.26]) P.bar(darkMat, [legX(y, lsTopY) + 0.3, y, zLR + dz], [lx, y, zLR + dz], 0.04);
      }
    }
    // STS-style safety cage: hoops every 2.2 m + closing top hoop at yMid + 3 vertical spine bars
    const cageStartY = sillY + 2.4;
    const drawHoop = (y) => {
      const lx = ladX(y) + 0.4;
      P.bar(darkMat, [lx - 0.38, y, zLR - 0.42], [lx + 0.3, y, zLR - 0.42], 0.032);
      P.bar(darkMat, [lx - 0.38, y, zLR + 0.42], [lx + 0.3, y, zLR + 0.42], 0.032);
      P.bar(darkMat, [lx + 0.3, y, zLR - 0.42], [lx + 0.44, y, zLR], 0.032);
      P.bar(darkMat, [lx + 0.3, y, zLR + 0.42], [lx + 0.44, y, zLR], 0.032);
    };
    for (let y = cageStartY; y <= yMid; y += 2.2) drawHoop(y);
    drawHoop(yMid);
    for (const [ox, oz] of [[0.7, -0.42], [0.84, 0], [0.7, 0.42]]) {
      P.bar(darkMat, [ladX(cageStartY) + ox, cageStartY, zLR + oz], [ladX(yMid) + ox, yMid, zLR + oz], 0.028);
    }
    // Bridge landing at yMid = 14.06 from leg ladder (zLR) to upper stair tower entry (x = 4.3..5.2, z = 6.2)
    P.ext(steelMat, 4.25, ladX(yMid) + 0.35, yMid - 0.05, yMid + 0.03, 6.2, zLR + 0.4, 0.015);
    handrail(P, railMat, 4.28, zLR + 0.36, ladX(yMid) + 0.3, zLR + 0.36, yMid);
    handrail(P, railMat, 4.28, 6.2, 4.28, zLR + 0.36, yMid);
    handrail(P, railMat, ladX(yMid) + 0.3, 6.2, ladX(yMid) + 0.3, zLR - 0.3, yMid);
    handrail(P, railMat, 5.22, 6.2, ladX(yMid) + 0.3, 6.2, yMid); // leaves x = 4.3..5.2 open into upper stair flight
    stairTower(P, steelMat, darkMat, railMat, 4.75, 0.9, 1.0, 6.2, yMid, S.girderTop);
  }, stairs);

  return {group, zGirderEnd, wsTopY, lsTopY};
}
