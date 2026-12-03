// Portline's Mobile Harbor Crane (MHC, Liebherr LHM 550 / Konecranes Gottwald ESP.7 class).
// @scale real (1 unit = 1 m), origin at quay surface y = 0, forward/boom toward +x, starboard +z.
//
//   buildToyMobileHarborCrane(opts) -> {group, anchors, groups, setSlew, setLuff, setHoist, setRotator,
//                                       setSpreaderMode, setOutriggers, setSteer, roll, setPendulum, update}
import * as THREE from 'three';
import {PORT, TOY, toyMat} from '../kit/style.js';
import {tpl, mats, rb, cylG, canvasTex, decalMat} from '../kit/parts.js';
import {
  buildSpreaderAttachment,
  buildHookAttachment,
  buildClamshellAttachment,
  buildOrangePeelAttachment,
} from './mhc-attachments.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});

const PAL = {
  body: '#d6a22c', // signal: MHC yellow/ochre
  chassis: '#2d3b55', // structure: undercarriage dark slate
  house: '#e4e5ea', // structure: machinery house & cabin shell
  steel: PORT.structure.steel, // structure: lattice & catwalks
  steelDark: PORT.structure.steelDark, // structure: dark steel fittings
  wire: PORT.structure.wire, // structure: hoist wire ropes
  rubber: PORT.ground.rubber, // ground: tyres & pads
  signal: PORT.signal.work, // signal: safety yellow
  beacon: PORT.signal.beacon, // signal: aviation warning red
};

export const MHC_SPEC = {
  undercarriage: {
    chassisL: 18.6,
    totalL: 19.2,
    chassisW: 6.4,
    stowedW: 7.8,
    clearance: 0.8,
    deckY: 2.6,
    axleLines: 8,
    axleXs: [7.175, 5.125, 3.075, 1.025, -1.025, -3.075, -5.125, -7.175],
    trackW: 5.0,
    wheelR: 0.76,
    tireW: 0.42,
    dualGap: 0.12,
  },
  outrigger: {
    hingeX: 2.2,
    hingeY: 2.15,
    hingeZ: 3.55,
    armL: 6.0,
    deployAngle: Math.atan2(3.45, 4.8), // pads at z = +-7.00, x = +-7.00 (14.0 x 14.0 m)
    jackStroke: 1.65,
    padSize: 2.4,
    padH: 0.25,
  },
  superstructure: {
    slewY: 3.6,
    slewR: 2.3,
    tailR: 8.2,
    towerX: -1.0,
    towerTopY: 36.4,
    upperCabY: 23.4,
    lowerCabY: 4.2,
  },
  boom: {
    footX: 2.5,
    footY: 18.0,
    length: 52.3,
    alphaMin: (13.0 * PI) / 180,
    alphaMax: (81.3 * PI) / 180,
    cylTowerX: 4.0,
    cylTowerY: 8.0,
    cylZ: 1.25,
    cylBoomS: 13.5,
    cylBoomN: -0.95,
  },
  hoist: {
    sheaveR: 0.6,
    ropeGap2: 1.4,
    ropeGap4Out: 1.8,
    ropeGap4In: 0.6,
    lRopeMin: 4.5,
    lRopeMax: 75.0,
    spreaderTeleZ: {20: 0.0, 40: 3.066, 45: 3.828},
  },
  kinematics: {
    hoistMaxSpeed: 2.0,
    slewMaxSpeed: 0.168,
    luffMaxSpeed: 0.038,
    travelMaxSpeed: 1.39,
    rotatorMaxSpeed: 0.188,
    zetaPassive: 0.03,
    zetaActive: 0.45,
    swayClampRad: (12.0 * PI) / 180,
  },
};

function chevronTex() {
  return canvasTex('mhc-chevron', 256, 64, (g, w, h) => {
    g.fillStyle = PAL.signal;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d2026';
    for (let x = -h; x < w + h; x += 32) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 16, h);
      g.lineTo(x + 16 + h, 0);
      g.lineTo(x + h, 0);
      g.closePath();
      g.fill();
    }
  }, {repeat: true});
}

function placardTex(text, bg = '#1d2026', fg = '#f2b33a') {
  return canvasTex(`mhc-placard|${text}|${bg}|${fg}`, 512, 96, (g, w, h) => {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(0, 0, w, h, 10);
    g.fill();
    g.strokeStyle = fg;
    g.lineWidth = 5;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = fg;
    g.font = '800 42px Inter, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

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

/**
 * Full-spec Mobile Harbor Crane (Liebherr LHM 550 / Gottwald ESP.7 class).
 * @scale real
 */
export function buildToyMobileHarborCrane({
  color = PAL.body,
  number = '01',
  spreaderMode = 40,
  ropeMode = 2,
  outriggersDeployed = true,
  slew = 0,
  luff = 0.72,
  hoist = 16.0,
  rotator = 0,
} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const darkMat = paint(PAL.steelDark, 0.6);
  const steelMat = paint(PAL.steel, 0.55);
  const chromeMat = toyMat('#cfd6e3', {rough: 0.25, metal: 0.65});
  const accMat = paint(color, 0.5);
  const tireMat = toyMat(PAL.rubber, {rough: 0.86});
  const wireMat = toyMat(PAL.wire, {rough: 0.45, metal: 0.45});
  const sigMat = paint(PAL.signal, 0.5);

  // 1. Undercarriage
  const undercarriageGroup = new THREE.Group();
  group.add(undercarriageGroup);
  tpl(`mhc-chassis|${color}`, (P) => buildChassisStatic(P, M, color), undercarriageGroup);

  // 16 steerable bogies (8 axle lines x 2 sides)
  const bogieSteerGroups = [];
  const wheelSpinGroups = [];
  const {axleXs, trackW, wheelR, tireW, dualGap} = MHC_SPEC.undercarriage;
  const halfTrack = trackW * 0.5;
  for (const ax of axleXs) {
    for (const sz of [-1, 1]) {
      const steerG = new THREE.Group();
      steerG.position.set(ax, wheelR, sz * halfTrack);
      undercarriageGroup.add(steerG);
      const spinG = new THREE.Group();
      steerG.add(spinG);
      tpl('mhc-bogie-wheels', (P) => {
        const off = (tireW + dualGap) * 0.5;
        for (const dz of [-off, off]) {
          P.cyl(tireMat, wheelR, wheelR, tireW, 0, 0, dz, 'z', 18);
          P.cyl(steelMat, wheelR * 0.5, wheelR * 0.5, tireW + 0.03, 0, 0, dz, 'z', 14);
          P.cyl(darkMat, wheelR * 0.22, wheelR * 0.22, tireW + 0.07, 0, 0, dz, 'z', 10);
        }
        P.cyl(darkMat, 0.16, 0.16, tireW * 2 + dualGap + 0.12, 0, 0, 0, 'z', 10);
      }, spinG);
      bogieSteerGroups.push(steerG);
      wheelSpinGroups.push(spinG);
    }
  }

  // 4 swing-out X-outriggers + vertical jacks + support pads
  const outriggerArmGroups = [];
  const outriggerJackGroups = [];
  const {hingeX, hingeY, hingeZ, armL, deployAngle, jackStroke, padSize, padH} = MHC_SPEC.outrigger;
  const outriggerConfigs = [
    {sx: 1, sz: 1, sign: -1}, // FR
    {sx: 1, sz: -1, sign: 1}, // FL
    {sx: -1, sz: 1, sign: 1}, // RR
    {sx: -1, sz: -1, sign: -1}, // RL
  ];
  for (const cfg of outriggerConfigs) {
    const armG = new THREE.Group();
    armG.position.set(cfg.sx * hingeX, hingeY, cfg.sz * hingeZ);
    armG.userData = cfg;
    undercarriageGroup.add(armG);
    tpl(`mhc-outrigger-arm|${cfg.sx}`, (P) => {
      const xEnd = cfg.sx * armL;
      P.bar(steelMat, [0, 0, 0], [xEnd, 0, 0], 0.72);
      // Cleanly collared vertical jack housing (top flange above arm bevel, no overlap glitch)
      P.cyl(darkMat, 0.34, 0.34, 1.38, xEnd, -0.27, 0, 'y', 16);
      P.cyl(steelMat, 0.4, 0.4, 0.1, xEnd, 0.43, 0, 'y', 16);
      P.cyl(darkMat, 0.38, 0.38, 0.12, 0, 0.38, 0, 'y', 14); // hinge pivot cap
    }, armG);
    const jackG = new THREE.Group();
    jackG.position.set(cfg.sx * armL, -0.25, 0);
    armG.add(jackG);
    tpl('mhc-outrigger-pad', (P) => {
      P.ext(sigMat, -padSize * 0.5, padSize * 0.5, -padH, 0, -padSize * 0.5, padSize * 0.5, 0.06);
      P.ext(darkMat, -0.45, 0.45, 0, 0.14, -0.45, 0.45, 0.04); // ball-joint pad collar
    }, jackG);
    const rodMesh = new THREE.Mesh(cylG(0.18, 0.18, 1, 12), chromeMat);
    jackG.add(rodMesh);
    jackG.userData.rodMesh = rodMesh;
    outriggerArmGroups.push(armG);
    outriggerJackGroups.push(jackG);
  }

  // 2. Superstructure
  const superstructureGroup = new THREE.Group();
  superstructureGroup.position.set(0, MHC_SPEC.superstructure.slewY, 0);
  group.add(superstructureGroup);
  tpl(`mhc-super|${color}|${number}`, (P) => buildSuperstructureStatic(P, M, color, number), superstructureGroup);

  // Tower apex deflector sheaves (visible above crosshead, spinning with hoist)
  const apexSheaves = [-0.7, 0.7].map((sz) => {
    const g = new THREE.Group();
    g.position.set(-0.2, 32.85, sz);
    const wheel = new THREE.Mesh(cylG(0.65, 0.65, 0.18, 20), steelMat);
    wheel.rotation.x = PI / 2;
    const hub = new THREE.Mesh(cylG(0.22, 0.22, 0.24, 12), darkMat);
    hub.rotation.x = PI / 2;
    g.add(wheel, hub);
    superstructureGroup.add(g);
    return g;
  });

  // 3. Boom
  const boomGroup = new THREE.Group();
  boomGroup.position.set(MHC_SPEC.boom.footX, MHC_SPEC.boom.footY - MHC_SPEC.superstructure.slewY, 0);
  superstructureGroup.add(boomGroup);
  tpl(`mhc-boom|${color}`, (P) => buildBoomStatic(P, M, color), boomGroup);

  // Boom tip sheaves (visible grooved wheels protruding from cheek plates)
  const tipSheaves = [-0.7, 0.7].map((sz) => {
    const g = new THREE.Group();
    g.position.set(MHC_SPEC.boom.length, 0, sz);
    const wheel = new THREE.Mesh(cylG(0.6, 0.6, 0.18, 20), steelMat);
    wheel.rotation.x = PI / 2;
    const hub = new THREE.Mesh(cylG(0.2, 0.2, 0.24, 12), darkMat);
    hub.rotation.x = PI / 2;
    g.add(wheel, hub);
    boomGroup.add(g);
    return g;
  });

  // Twin hydraulic luffing cylinders (lookAt pair along +Z)
  const cylPairs = [];
  for (const sz of [-MHC_SPEC.boom.cylZ, MHC_SPEC.boom.cylZ]) {
    const barrelG = new THREE.Group();
    barrelG.position.set(MHC_SPEC.boom.cylTowerX, MHC_SPEC.boom.cylTowerY - MHC_SPEC.superstructure.slewY, sz);
    superstructureGroup.add(barrelG);
    const barrelMesh = new THREE.Mesh(cylG(0.23, 0.23, 14.8, 14), darkMat);
    barrelMesh.rotation.x = PI / 2;
    barrelMesh.position.z = 7.4;
    barrelG.add(barrelMesh);

    const rodG = new THREE.Group();
    rodG.position.set(MHC_SPEC.boom.cylBoomS, MHC_SPEC.boom.cylBoomN, sz);
    boomGroup.add(rodG);
    const rodMesh = new THREE.Mesh(cylG(0.14, 0.14, 10.5, 12), chromeMat);
    rodMesh.rotation.x = PI / 2;
    rodMesh.position.z = 5.25;
    rodG.add(rodMesh);
    cylPairs.push({barrelG, rodG});
  }

  // Dynamic hoist wire ropes: (1) winch drum -> tower apex sheaves, (2) tower apex sheaves -> boom tip sheaves
  const winchRopes = [-0.7, 0.7].map((sz) => {
    const m = new THREE.Mesh(cylG(0.032, 0.032, 1, 8), wireMat);
    m.userData = {sz};
    superstructureGroup.add(m);
    return m;
  });
  const apexRopes = [-0.7, 0.7].map((sz) => {
    const m = new THREE.Mesh(cylG(0.032, 0.032, 1, 8), wireMat);
    m.userData = {sz};
    superstructureGroup.add(m);
    return m;
  });

  // 4. Hoist Rig + Pendulum + Headblock + Telescopic Spreader
  const hoistRigGroup = new THREE.Group();
  superstructureGroup.add(hoistRigGroup);
  const pendulumGroup = new THREE.Group();
  pendulumGroup.rotation.order = 'ZXY';
  hoistRigGroup.add(pendulumGroup);

  // 4-rope capable drop ropes: outer 2 always visible (holding), inner 2 visible in 4-rope grab mode (closing)
  const dropRopes = [];
  const ropeOffsets = [-0.9, -0.3, 0.3, 0.9];
  for (let i = 0; i < ropeOffsets.length; i++) {
    const geo = cylG(0.025, 0.025, 1, 8).clone();
    geo.translate(0, -0.5, 0);
    const m = new THREE.Mesh(geo, wireMat);
    m.position.set(0, 0, ropeOffsets[i]);
    m.userData = {isClosing: i === 1 || i === 2};
    pendulumGroup.add(m);
    dropRopes.push(m);
  }

  const headblockGroup = new THREE.Group();
  pendulumGroup.add(headblockGroup);
  tpl('mhc-headblock', (P) => {
    P.ext(darkMat, -0.8, 0.8, -1.1, 0, -0.95, 0.95, 0.12);
    for (const sz of [-0.7, 0.7]) P.cyl(steelMat, 0.45, 0.45, 0.16, 0, 0, sz, 'z', 14);
  }, headblockGroup);

  // Master Quick-Change Rotator + Coupling Interface
  const spreaderRotatorGroup = new THREE.Group();
  spreaderRotatorGroup.position.set(0, -1.1, 0);
  headblockGroup.add(spreaderRotatorGroup);
  tpl('mhc-master-rotator', (P) => {
    P.cyl(darkMat, 0.75, 0.75, 0.65, 0, -0.325, 0, 'y', 18);
    P.ext(steelMat, -0.95, 0.95, -0.75, -0.62, -0.95, 0.95, 0.04); // master coupling plate
  }, spreaderRotatorGroup);

  // Status LED on headblock front (+x)
  const ledMat = new THREE.MeshStandardMaterial({color: '#2ee66b', emissive: '#2ee66b', emissiveIntensity: 1.2, roughness: 0.3});
  const statusBeaconLED = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), ledMat);
  statusBeaconLED.position.set(0.84, -0.55, 0);
  headblockGroup.add(statusBeaconLED);

  // 4 Landing pins + 4 Coupling Twistlocks + Autoconnector Plate
  const landingPins = [];
  const couplingLocks = [];
  for (const sx of [-0.65, 0.65]) {
    for (const sz of [-0.65, 0.65]) {
      const lp = new THREE.Mesh(cylG(0.04, 0.04, 0.22, 8), chromeMat);
      lp.position.set(sx * 1.15, -0.78, sz * 1.15);
      spreaderRotatorGroup.add(lp);
      landingPins.push(lp);

      const tl = new THREE.Mesh(rb(0.14, 0.22, 0.08, 0.02), sigMat);
      tl.position.set(sx, -0.82, sz);
      spreaderRotatorGroup.add(tl);
      couplingLocks.push(tl);
    }
  }
  const autoConnectorPlate = new THREE.Mesh(rb(0.36, 0.12, 0.26, 0.02), sigMat);
  autoConnectorPlate.position.set(0, -0.72, 0);
  spreaderRotatorGroup.add(autoConnectorPlate);

  // Active Attachment Slot at y = -0.75 below rotator
  const activeAttachmentSlot = new THREE.Group();
  activeAttachmentSlot.position.set(0, -0.75, 0);
  spreaderRotatorGroup.add(activeAttachmentSlot);

  const attachments = {
    spreader: buildSpreaderAttachment({color}),
    hook: buildHookAttachment(),
    clamshell: buildClamshellAttachment({color}),
    orangePeel: buildOrangePeelAttachment({color}),
  };
  let activeKind = 'spreader';
  activeAttachmentSlot.add(attachments[activeKind].group);

  // 5. Integration Anchors
  const fpvUpperCabinEye = new THREE.Object3D();
  fpvUpperCabinEye.position.set(1.45, 21.1, 2.5);
  superstructureGroup.add(fpvUpperCabinEye);

  const fpvLowerCabinEye = new THREE.Object3D();
  fpvLowerCabinEye.position.set(2.95, 1.9, 2.4);
  superstructureGroup.add(fpvLowerCabinEye);

  const spreaderDownCam = new THREE.Object3D();
  spreaderDownCam.position.set(MHC_SPEC.boom.length, -0.95, 0);
  boomGroup.add(spreaderDownCam);

  const attachedCargoAnchor = new THREE.Object3D();
  attachedCargoAnchor.position.set(0, -1.9, 0);
  spreaderRotatorGroup.add(attachedCargoAnchor);

  // State & Controllers
  const state = {
    slew, luff, hoist, rotator, spreaderMode,
    ropeMode: ropeMode === 4 ? 4 : 2,
    swingT: outriggersDeployed ? 1 : 0,
    jackT: outriggersDeployed ? 1 : 0,
    landed: 0, locked: 1, plugged: 1,
  };
  const _wBarrel = V3();
  const _wRod = V3();
  const _a = V3();
  const _b = V3();

  const syncGeometry = () => {
    superstructureGroup.rotation.y = state.slew;
    boomGroup.rotation.z = state.luff;
    const tipX = boomGroup.position.x + MHC_SPEC.boom.length * Math.cos(state.luff) + MHC_SPEC.hoist.sheaveR;
    const tipY = boomGroup.position.y + MHC_SPEC.boom.length * Math.sin(state.luff);
    hoistRigGroup.position.set(tipX, tipY, 0);

    headblockGroup.position.y = -state.hoist;
    for (const r of dropRopes) {
      r.visible = !r.userData.isClosing || state.ropeMode === 4;
      r.scale.y = state.hoist;
      if (!r.userData.isClosing) r.position.z = (r.position.z < 0 ? -1 : 1) * (state.ropeMode === 4 ? 0.9 : 0.7);
    }
    spreaderRotatorGroup.rotation.y = state.rotator;
    attachments.spreader.setMode(state.spreaderMode);

    // Quick-coupling visual indicators
    for (const lp of landingPins) lp.position.y = -0.78 + 0.12 * state.landed;
    for (const tl of couplingLocks) tl.rotation.y = (PI / 2) * state.locked;
    autoConnectorPlate.position.y = -0.72 + 0.18 * (1 - state.plugged);
    const ledHex = state.locked > 0.5 ? '#2ee66b' : state.landed > 0.5 ? '#f2b33a' : '#ff2b2b';
    ledMat.color.set(ledHex);
    ledMat.emissive.set(ledHex);

    undercarriageGroup.position.y = state.jackT > 0.85 ? 0.1 * ((state.jackT - 0.85) / 0.15) : 0;
    for (const armG of outriggerArmGroups) {
      armG.rotation.y = armG.userData.sign * deployAngle * state.swingT;
    }
    for (const jackG of outriggerJackGroups) {
      // Stowed: y = -0.25 (pad bottom at y = 2.15 - 0.25 - 0.25 = 1.65 m > 1.52 m tire top)
      // Deployed: y = -0.25 - 1.65 = -1.90 (pad bottom at y = 2.15 - 1.90 - 0.25 = 0.00 m on quay)
      jackG.position.y = -0.25 - jackStroke * state.jackT;
      const rodH = 0.25 + jackStroke * state.jackT;
      jackG.userData.rodMesh.scale.y = rodH;
      jackG.userData.rodMesh.position.y = rodH * 0.5;
    }

    // Update world matrices for cylinder lookAt and apex-to-tip ropes
    group.updateMatrixWorld(true);
    for (const {barrelG, rodG} of cylPairs) {
      barrelG.getWorldPosition(_wBarrel);
      rodG.getWorldPosition(_wRod);
      barrelG.lookAt(_wRod);
      rodG.lookAt(_wBarrel);
    }
    for (const rope of winchRopes) {
      _a.set(-2.8, 2.3, rope.userData.sz);
      _b.set(-0.75, 32.85, rope.userData.sz);
      const d = _b.clone().sub(_a);
      rope.position.copy(_a).addScaledVector(d, 0.5);
      rope.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
      rope.scale.set(1, Math.max(0.1, d.length()), 1);
    }
    for (const rope of apexRopes) {
      _a.set(-0.2, 33.48, rope.userData.sz);
      _b.set(tipX - MHC_SPEC.hoist.sheaveR, tipY + 0.58, rope.userData.sz);
      const d = _b.clone().sub(_a);
      rope.position.copy(_a).addScaledVector(d, 0.5);
      rope.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
      rope.scale.set(1, Math.max(0.1, d.length()), 1);
    }
    const sheaveSpin = -state.hoist / MHC_SPEC.hoist.sheaveR;
    for (const sh of apexSheaves) sh.rotation.z = sheaveSpin;
    for (const sh of tipSheaves) sh.rotation.z = sheaveSpin;
  };

  const setSlew = (rad) => { state.slew = rad; syncGeometry(); };
  const setLuff = (rad) => { state.luff = clamp(rad, MHC_SPEC.boom.alphaMin, MHC_SPEC.boom.alphaMax); syncGeometry(); };
  const setHoist = (len) => { state.hoist = clamp(len, MHC_SPEC.hoist.lRopeMin, MHC_SPEC.hoist.lRopeMax); syncGeometry(); };
  const setRotator = (rad) => { state.rotator = clamp(rad, -1.5 * PI, 1.5 * PI); syncGeometry(); };
  const setSpreaderMode = (ft) => { if (ft in MHC_SPEC.hoist.spreaderTeleZ) { state.spreaderMode = ft; syncGeometry(); } };
  const setAttachment = (kind) => {
    if (!attachments[kind] || kind === activeKind) return;
    activeAttachmentSlot.remove(attachments[activeKind].group);
    activeKind = kind;
    activeAttachmentSlot.add(attachments[kind].group);
    state.ropeMode = attachments[kind].ropeMode;
    syncGeometry();
  };
  const setQuickCoupling = ({landed, locked, plugged} = {}) => {
    if (landed !== undefined) state.landed = clamp(landed, 0, 1);
    if (locked !== undefined) state.locked = clamp(locked, 0, 1);
    if (plugged !== undefined) state.plugged = clamp(plugged, 0, 1);
    syncGeometry();
  };
  const setGrabOpen = (k) => {
    attachments.clamshell.setOpen(k);
    attachments.orangePeel.setOpen(k);
  };
  const setHookSwivel = (rad) => attachments.hook.setSwivel(rad);
  const setOutriggers = (swingT, jackT) => {
    state.swingT = clamp(swingT, 0, 1);
    state.jackT = clamp(jackT, 0, 1);
    syncGeometry();
  };
  const setSteer = (modeOrAngles, crabAngle = 0) => {
    if (Array.isArray(modeOrAngles)) {
      bogieSteerGroups.forEach((g, i) => { g.rotation.y = clamp(modeOrAngles[i] ?? 0, -PI / 2, PI / 2); });
    } else if (modeOrAngles === 'crab') {
      bogieSteerGroups.forEach((g) => { g.rotation.y = clamp(crabAngle, -PI / 2, PI / 2); });
    } else if (modeOrAngles === 'carousel') {
      bogieSteerGroups.forEach((g) => { g.rotation.y = Math.atan2(g.position.x, -g.position.z); });
    } else {
      bogieSteerGroups.forEach((g) => { g.rotation.y = 0; });
    }
  };
  const roll = (dist) => {
    const dRot = dist / MHC_SPEC.undercarriage.wheelR;
    for (const g of wheelSpinGroups) g.rotation.z -= dRot;
  };
  const setPendulum = (thetaR, thetaT) => {
    const lim = MHC_SPEC.kinematics.swayClampRad;
    pendulumGroup.rotation.z = clamp(thetaR, -lim, lim);
    pendulumGroup.rotation.x = clamp(thetaT, -lim, lim);
  };

  syncGeometry();

  return {
    group,
    anchors: {fpvUpperCabinEye, fpvLowerCabinEye, spreaderDownCam, attachedCargoAnchor},
    groups: {
      undercarriageGroup,
      superstructureGroup,
      boomGroup,
      hoistRigGroup,
      pendulumGroup,
      headblockGroup,
      spreaderRotatorGroup,
      bogieSteerGroups,
      wheelSpinGroups,
      outriggerArmGroups,
      outriggerJackGroups,
    },
    setSlew,
    setLuff,
    setHoist,
    setRotator,
    setSpreaderMode,
    setAttachment,
    setQuickCoupling,
    setGrabOpen,
    setHookSwivel,
    setOutriggers,
    setSteer,
    roll,
    setPendulum,
    update: syncGeometry,
  };
}
