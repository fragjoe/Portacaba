// The MHC's static meshes, merged once per key: handrails, chassis, superstructure and boom.

import * as THREE from 'three';
import {toyMat} from '../../../core/style.js';
import {decalMat, cylG} from '../../../core/parts.js';
import {MHC_SPEC, PAL} from './spec.js';
import {chevronTex, placardTex} from './textures.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});
const PI = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function addHandrail(P, mat, pts, height = 1.1, postStep = 1.5) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = V3(...pts[i]);
    const b = V3(...pts[i + 1]);
    const segLen = a.distanceTo(b);
    const n = Math.max(1, Math.round(segLen / postStep));
    for (let k = 0; k <= n; k++) {
      if (i > 0 && k === 0) continue;
      const p = a.clone().lerp(b, k / n);
      P.cyl(mat, 0.025, 0.025, height, p.x, p.y + height * 0.5, p.z, 'y', 8);
    }
    P.rod(mat, [a.x, a.y + height, a.z], [b.x, b.y + height, b.z], 0.024, 8);
    P.rod(mat, [a.x, a.y + height * 0.5, a.z], [b.x, b.y + height * 0.5, b.z], 0.018, 8);
  }
}

function buildChassisStatic(P, M, color) {
  const {chassisL, totalL, chassisW, clearance, deckY} = MHC_SPEC.undercarriage;
  const chassisMat = paint(PAL.chassis, 0.56);
  const steel = paint(PAL.steel, 0.6);
  const dark = paint(PAL.steelDark, 0.62);
  const chev = decalMat(chevronTex(), {opaque: true});

  // Central spine & upper deck
  P.ext(chassisMat, -chassisL * 0.5, chassisL * 0.5, clearance, deckY, -1.9, 1.9, 0.18);
  P.ext(chassisMat, -chassisL * 0.5, chassisL * 0.5, 2.05, deckY, -chassisW * 0.5, chassisW * 0.5, 0.14);
  // Front & rear bumpers with safety chevron
  for (const sx of [-1, 1]) {
    const x0 = sx > 0 ? chassisL * 0.5 : -totalL * 0.5;
    const x1 = sx > 0 ? totalL * 0.5 : -chassisL * 0.5;
    P.ext(dark, x0, x1, 0.85, 1.75, -3.1, 3.1, 0.08);
    P.print(chev, 6.0, 0.48, sx * (totalL * 0.5 + 0.01), 1.3, 0, sx > 0 ? PI / 2 : -PI / 2);
    // Amber travel beacons on 4 corners
    for (const sz of [-1, 1]) P.beacon(sx * 9.2, 2.65, sz * 3.05, 0.12);
  }
  // Warning placards along chassis sides
  const warnMat = decalMat(placardTex('DANGER: TAIL SWING 8.2 m', '#1d2026', '#f2b33a'), {opaque: true});
  for (const sz of [-1, 1]) {
    P.print(warnMat, 4.4, 0.45, 0, 2.32, sz * (chassisW * 0.5 + 0.02), sz > 0 ? 0 : PI);
  }
  // Realistic side-mounted access stairs on BOTH sides (-z and +z) centered in the mid-chassis gap (x = -1.1..+1.1)
  const stX0 = -1.1, stX1 = 1.1;
  for (const side of [-1, 1]) {
    const szIn = side * 3.3;
    const szOut = side * 3.85;
    for (let s = 0; s < 10; s++) {
      const t = s / 9;
      const sy = 0.55 + t * 1.95;
      const sx = lerp(stX0, stX1, t);
      P.ext(steel, sx - 0.14, sx + 0.14, sy, sy + 0.05, Math.min(szIn, szOut), Math.max(szIn, szOut), 0.015);
    }
    for (const sz of [szIn, szOut]) {
      P.bar(dark, [stX0 - 0.15, 0.45, sz], [stX1 + 0.1, 2.55, sz], 0.09);
      P.rod(steel, [stX0 - 0.15, 1.45, sz], [stX1 + 0.1, 3.55, sz], 0.024, 8);
      P.rod(steel, [stX0 - 0.15, 0.45, sz], [stX0 - 0.15, 1.45, sz], 0.024, 8);
      P.rod(steel, [stX1 + 0.1, 2.55, sz], [stX1 + 0.1, 3.55, sz], 0.024, 8);
    }
    P.ext(steel, stX1 - 0.15, stX1 + 0.45, 2.52, 2.6, Math.min(szOut, side * 3.15), Math.max(szOut, side * 3.15), 0.02);
    // Chassis perimeter handrails with entry gap at top of each stair (x = 0.85..1.60)
    addHandrail(P, steel, [[-9.1, deckY, side * 3.05], [0.85, deckY, side * 3.05]], 0.95, 1.5);
    addHandrail(P, steel, [[1.6, deckY, side * 3.05], [9.1, deckY, side * 3.05]], 0.95, 1.5);
  }
  // Turntable pedestal ring on chassis (up to slewY = 3.60)
  P.cyl(dark, 2.35, 2.65, 1.0, 0, 3.1, 0, 'y', 28);
  // Head/tail lamps
  for (const sz of [-2.4, 2.4]) {
    P.ext(M.lamp, totalL * 0.5, totalL * 0.5 + 0.06, 1.35, 1.55, sz - 0.2, sz + 0.2, 0.02);
    P.ext(M.tail, -totalL * 0.5 - 0.06, -totalL * 0.5, 1.35, 1.55, sz - 0.2, sz + 0.2, 0.02);
  }
}

function buildSuperstructureStatic(P, M, color, number) {
  const acc = paint(color, 0.5);
  const house = paint(PAL.house, 0.52);
  const steel = paint(PAL.steel, 0.6);
  const dark = paint(PAL.steelDark, 0.62);
  const chev = decalMat(chevronTex(), {opaque: true});

  // Slewing ring (local y = 0..0.30 -> world y = 3.20..3.50)
  P.cyl(dark, 2.3, 2.3, 0.3, 0, 0.15, 0, 'y', 28);
  // Machinery house (world y = 3.90..7.80 -> local y = 0.30..4.20)
  P.ext(house, -7.8, 3.2, 0.3, 4.2, -2.6, 2.6, 0.28);
  P.ext(acc, -7.85, 3.25, 0.3, 1.15, -2.65, 2.65, 0.16);
  // Engine cooling louvers, roof exhaust stack & hydraulic tank detail
  P.ext(dark, -6.2, -3.6, 4.2, 4.75, -1.6, 1.6, 0.12); // roof radiator unit
  P.cyl(steel, 0.18, 0.2, 1.2, -5.6, 5.2, -1.2, 'y', 12); // exhaust stack
  for (const sz of [-2.62, 2.62]) {
    for (let lx = -6.8; lx <= -4.4; lx += 0.45) P.ext(dark, lx, lx + 0.22, 1.8, 3.4, sz - 0.03, sz + 0.03, 0.01);
  }
  // Machinery house access door (left side)
  P.ext(dark, 0.4, 1.3, 1.2, 3.3, -2.63, -2.58, 0.03);
  P.ext(M.glass, 0.65, 1.05, 2.4, 2.95, -2.65, -2.6, 0.01);
  // Counterweight curved tail (tail swing R = 8.20 m) + lifting lugs
  P.ext(dark, -8.2, -6.5, 0.35, 3.7, -2.55, 2.55, 0.45);
  for (const sz of [-1.8, 1.8]) P.ext(acc, -8.0, -7.4, 3.65, 4.05, sz - 0.15, sz + 0.15, 0.04);
  P.print(chev, 4.8, 0.4, -8.22, 0.85, 0, -PI / 2);
  // Winch drum inside open service bay top
  P.cyl(dark, 0.85, 0.85, 2.2, -2.8, 2.3, 0, 'z', 18);
  // Lower Cabin (front-right of machinery house, local y = 0.60..3.00)
  P.ext(house, 1.4, 3.6, 0.6, 3.0, 1.6, 3.2, 0.2);
  P.ext(M.glass, 3.52, 3.64, 1.1, 2.75, 1.72, 3.08, 0.05);
  P.ext(M.glass, 1.9, 3.5, 1.3, 2.75, 3.14, 3.24, 0.05);

  // Catwalks & handrails around machinery house roof
  addHandrail(P, steel, [[-7.6, 4.2, -2.45], [3.0, 4.2, -2.45], [3.0, 4.2, 2.45], [-7.6, 4.2, 2.45], [-7.6, 4.2, -2.45]], 1.1, 1.8);

  // Tower / Pedestal (x = -1.0, local y = 0.30..31.30 -> world y = 3.50..34.50, cleanly inside apex crosshead)
  // Smooth tapered 4-sided column: cylG(rTop=1.76, rBot=2.95) rotated 45 deg -> halfWidth = r / sqrt(2)
  P.add(acc, cylG(1.76, 2.95, 31.0, 4), -1.0, 15.8, 0, 0, PI / 4, 0);
  const towerHalfW = (y) => lerp(2.95, 1.76, clamp((y - 0.3) / 31.0, 0, 1)) * Math.SQRT1_2;
  // Tower apex crosshead + open cheek plates for visible deflector sheaves (center at [-0.2, 32.85, +-0.7])
  P.ext(dark, -2.2, 0.1, 31.2, 32.65, -1.35, 1.35, 0.12);
  for (const sz of [-0.92, -0.48, 0.48, 0.92]) P.ext(dark, -0.9, 0.45, 32.3, 33.4, sz - 0.06, sz + 0.06, 0.02);
  P.beacon(-1.5, 32.65, 0, 0.22);

  // Boom foot bracket on tower front (+x = 2.50, local y = 14.80)
  P.ext(dark, 0.6, 2.7, 13.8, 15.6, -1.3, 1.3, 0.15);
  P.cyl(steel, 0.24, 0.24, 2.8, 2.5, 14.8, 0, 'z', 14);
  // Luffing cylinder lower bracket (local [4.00, 4.80, +-1.25])
  P.ext(dark, 2.6, 4.2, 4.1, 5.4, -1.55, 1.55, 0.12);

  // Upper Cabin mounted on starboard (+z) side of tower (world y = 23.00..25.80 -> local y = 19.80..22.60)
  const cabZ0 = 1.35;
  const cabZ1 = 3.65;
  P.ext(steel, -0.9, 1.4, 19.55, 19.82, 0.9, cabZ0 + 0.3, 0.06); // support cantilever
  P.ext(house, -0.8, 2.0, 19.8, 22.6, cabZ0, cabZ1, 0.2);
  // Panoramic front/bottom/outer-side glass
  P.ext(M.glass, 1.92, 2.04, 20.1, 22.35, cabZ0 + 0.14, cabZ1 - 0.14, 0.04);
  P.ext(M.glass, -0.2, 1.9, 20.1, 22.35, cabZ1 - 0.04, cabZ1 + 0.04, 0.04);
  P.ext(M.glass, 0.4, 1.92, 19.76, 19.86, cabZ0 + 0.2, cabZ1 - 0.2, 0.02);
  // Upper cabin floodlights
  for (const sz of [cabZ0 + 0.35, cabZ1 - 0.35]) P.ext(M.lamp, 1.88, 2.06, 19.62, 19.78, sz - 0.14, sz + 0.14, 0.02);

  // Rear vertical caged ladder following the exact tower taper slope (from roof y=4.20 to y=31.20)
  const ladOff = 0.28;
  const ladX = (y) => -1.0 - towerHalfW(y) - ladOff;
  const xBot = ladX(4.2);
  const xTop = ladX(31.2);
  for (const sz of [-0.22, 0.22]) P.rod(steel, [xBot, 4.2, sz], [xTop, 31.2, sz], 0.025, 6);
  for (let y = 4.5; y <= 31.0; y += 0.32) {
    const lx = ladX(y);
    P.rod(steel, [lx, y, -0.22], [lx, y, 0.22], 0.018, 6);
    // Standoff brackets into tower every ~2.5 m
    if (Math.abs((y - 4.5) % 2.56) < 0.33) {
      for (const sz of [-0.22, 0.22]) P.rod(steel, [lx, y, sz], [lx + ladOff + 0.08, y, sz], 0.02, 6);
    }
    // Safety cage hoops above y = 6.5 m
    if (y > 6.5 && Math.abs((y - 6.5) % 1.28) < 0.33) {
      P.rod(steel, [lx, y, -0.22], [lx - 0.55, y, -0.34], 0.016, 6);
      P.rod(steel, [lx - 0.55, y, -0.34], [lx - 0.55, y, 0.34], 0.016, 6);
      P.rod(steel, [lx - 0.55, y, 0.34], [lx, y, 0.22], 0.016, 6);
    }
  }
  // Rest landings & wrap-around catwalk connecting ladder (y=19.80) directly to side Upper Cabin door
  for (const ly of [10.5, 15.2, 25.8, 31.2]) {
    const lx = ladX(ly);
    P.ext(steel, lx - 0.65, lx + ladOff, ly - 0.06, ly + 0.02, -0.65, 0.65, 0.02);
    addHandrail(P, steel, [[lx - 0.6, ly + 0.02, -0.6], [lx - 0.6, ly + 0.02, 0.6], [lx + ladOff, ly + 0.02, 0.6]], 1.05, 0.8);
  }
  const cabLandX = ladX(19.8);
  const hwCab = towerHalfW(19.8);
  P.ext(steel, cabLandX - 0.65, cabLandX + ladOff, 19.74, 19.82, -0.65, hwCab + 0.95, 0.02);
  P.ext(steel, cabLandX - 0.65, -0.75, 19.74, 19.82, hwCab + 0.05, hwCab + 0.95, 0.02);
  addHandrail(P, steel, [
    [cabLandX - 0.6, 19.82, -0.6],
    [cabLandX - 0.6, 19.82, hwCab + 0.9],
    [-0.8, 19.82, hwCab + 0.9],
  ], 1.1, 1.2);

  // Unit number & brand markings
  for (const sz of [-1, 1]) {
    const wNum = towerHalfW(12.5);
    P.text(`MHC ${number}`, {fg: '#1d2748', px: 110}, 1.2, -1.0, 12.5, sz * (wNum + 0.03), sz > 0 ? 0 : PI);
    P.text('PORTLINE', {fg: '#2d3b55', px: 90}, 0.9, -2.5, 2.6, sz * 2.62, sz > 0 ? 0 : PI);
  }
}

function buildBoomStatic(P, M, color) {
  const acc = paint(color, 0.5);
  const steel = paint(PAL.steel, 0.6);
  const dark = paint(PAL.steelDark, 0.62);
  const L = MHC_SPEC.boom.length; // 52.30 m
  const bay = 2.5;

  const profileAt = (s) => {
    if (s <= 6) {
      const t = s / 6;
      return {h: lerp(2.0, 2.4, t), w: lerp(3.4, 2.8, t)};
    }
    if (s <= 38) return {h: 2.4, w: 2.8};
    const t = (s - 38) / (L - 38);
    return {h: lerp(2.4, 1.4, t), w: lerp(2.8, 1.8, t)};
  };

  for (let s0 = 0; s0 < L; s0 += bay) {
    const s1 = Math.min(L, s0 + bay);
    const p0 = profileAt(s0);
    const p1 = profileAt(s1);
    const y0B = -p0.h * 0.42, y0T = p0.h * 0.58;
    const y1B = -p1.h * 0.42, y1T = p1.h * 0.58;
    for (const sz of [-1, 1]) {
      const z0 = sz * p0.w * 0.5;
      const z1 = sz * p1.w * 0.5;
      // Main chords
      P.rod(acc, [s0, y0B, z0], [s1, y1B, z1], 0.12, 8);
      P.rod(acc, [s0, y0T, z0], [s1, y1T, z1], 0.12, 8);
      // Side Warren bracing
      P.rod(acc, [s0, y0B, z0], [s1, y1T, z1], 0.055, 6);
      P.rod(acc, [s0, y0B, z0], [s0, y0T, z0], 0.055, 6);
    }
    // Top & bottom cross-ties
    P.rod(acc, [s0, y0T, -p0.w * 0.5], [s0, y0T, p0.w * 0.5], 0.06, 6);
    P.rod(acc, [s0, y0B, -p0.w * 0.5], [s0, y0B, p0.w * 0.5], 0.06, 6);
    P.rod(acc, [s0, y0T, -p0.w * 0.5], [s1, y1T, p1.w * 0.5], 0.045, 6);
  }
  // Internal inspection catwalk along bottom chord
  P.ext(steel, 1.0, L - 2.0, -1.05, -0.98, -0.32, 0.32, 0.01);
  // Mid-boom upper guide roller
  P.cyl(dark, 0.25, 0.25, 1.8, 26.0, 1.35, 0, 'z', 14);
  // Luffing cylinder upper bracket at [13.5, -0.95, +-1.25]
  P.ext(dark, 12.8, 14.2, -1.25, -0.65, -1.45, 1.45, 0.08);
  // Boom tip open cheek-plate sheave block (sheaves protrude cleanly at s = L, y = 0)
  P.ext(dark, L - 1.4, L - 0.35, -0.75, 0.75, -1.0, 1.0, 0.1);
  for (const sz of [-0.92, -0.48, 0.48, 0.92]) P.ext(dark, L - 0.45, L + 0.72, -0.65, 0.65, sz - 0.06, sz + 0.06, 0.03);
  P.beacon(L - 0.85, 0.75, 0, 0.18);
  // Mid-boom & tip floodlights
  for (const sz of [-1.2, 1.2]) P.ext(M.lamp, 25.8, 26.2, -1.38, -1.22, sz - 0.16, sz + 0.16, 0.02);
  for (const sz of [-0.8, 0.8]) P.ext(M.lamp, L - 0.7, L - 0.3, -0.92, -0.78, sz - 0.14, sz + 0.14, 0.02);
  // SWL placard on boom root
  const swlMat = decalMat(placardTex('SWL 144 t — MAX 54 m', '#1d2026', '#f2b33a'), {opaque: true});
  for (const sz of [-1, 1]) P.print(swlMat, 4.6, 0.72, 6.5, 0.15, sz * 1.46, sz > 0 ? 0 : PI);
}


export {buildBoomStatic, buildChassisStatic, buildSuperstructureStatic};
