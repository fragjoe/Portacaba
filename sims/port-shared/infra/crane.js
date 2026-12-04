// Portline's ship-to-shore quay crane: fixed infrastructure on the quay rails.
//
//   buildToyQuayCrane({number, lift, railGauge}) -> {group, setTrolley(z), setHoist(y), setBoom(k), head, tip, cabCam, workCam}
//                                  local: y = 0 on rail top, legs at x +-9, landside rail z = +rail, waterside rail z = -rail, boom over -z
import * as THREE from 'three';
import {PORT, toyMat} from '../kit/style.js';
import {tpl, part, mats, cylG, rb, canvasTex, decalMat} from '../kit/parts.js';
import {buildToySTSSpreader} from './sts-spreader.js';
import {logoPlate} from '../logos.js';

function louverTex() {
  return canvasTex('sts-mh-louver', 128, 128, (g, w, h) => {
    g.fillStyle = '#3a414c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f242c';
    for (let y = 8; y < h; y += 14) g.fillRect(6, y, w - 12, 6);
    g.strokeStyle = '#656e7b';
    g.lineWidth = 6;
    g.strokeRect(3, 3, w - 6, h - 6);
  });
}

function claddingTex() {
  return canvasTex('sts-corrugated-clad', 128, 128, (g, w, h) => {
    g.fillStyle = PAL.body;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = 'rgba(40,48,60,0.08)';
      g.fillRect(x, 0, 6, h);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x + 6, 0, 3, h);
    }
  }, {repeat: true});
}

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});

const PAL = {
  body: '#dcdcd8', // structure (main painted steel)
  livery: PORT.structure.hullLight, // livery (sills, cab, roof band, boom tip)
  navy: '#233754', // livery (deep accent)
  steel: PORT.structure.steel, // structure (catwalks, stairs, machinery details)
  dark: PORT.structure.steelDark, // structure (bogie frames, stays, ladders)
  beacon: PORT.signal.beacon, // signal (bumpers, aviation beacons)
  safety: PORT.signal.work, // signal (handrails, safety accents)
};

export const QC = {top: 21, gird: 22.6, apex: 36, outreach: -56, back: 24, legX: 10.8, rail: 10};

// @scale terminal (H = 2.4 m): handrail = 1.44 m, catwalk = 1.2 m, door = 2.76 x 1.2 m, ladder rung = 0.4 m.
const H_TERM = 2.4;
const RAIL_H = 0.6 * H_TERM; // 1.44 m

/** Add a chamfered rectangular box-section beam from p0 to p1 with cross-section w x h. */
function addBoxBeam(P, mat, p0, p1, w, h, bevel = 0.1) {
  const a = V3(...p0), b = V3(...p1);
  const d = b.clone().sub(a);
  const len = d.length();
  if (len < 1e-3) return;
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
  const m = new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), q, V3(1, 1, 1));
  P.put(mat, rb(w, len, h, bevel), m);
}

/** Add an open-cheek-plate sheave assembly at (x, y, z) rotating around X (for Z-running ropes). */
function addSheave(P, steelMat, darkMat, x, y, z, r = 0.48, w = 0.28) {
  P.cyl(steelMat, r, r, w, x, y, z, 'x', 18);
  P.cyl(darkMat, 0.14, 0.14, w + 0.24, x, y, z, 'x', 10);
  for (const s of [-1, 1]) {
    P.ext(darkMat, x + s * (w * 0.5 + 0.04) - 0.04, x + s * (w * 0.5 + 0.04) + 0.04, y - r * 0.75, y + r * 0.85, z - r * 0.65, z + r * 0.65, 0.04);
  }
}

/** Add a handrail run between two 3D points (x0,y0,z0) -> (x1,y1,z1) at deck level. */
function addHandrailRun(P, railMat, x0, z0, x1, z1, deckY, h = RAIL_H) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 0.2) return;
  for (const ry of [deckY + h, deckY + h * 0.52]) {
    P.bar(railMat, [x0, ry, z0], [x1, ry, z1], 0.065);
  }
  const steps = Math.max(1, Math.round(len / 3));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = lerp(x0, x1, t), z = lerp(z0, z1, t);
    P.bar(railMat, [x, deckY, z], [x, deckY + h + 0.02, z], 0.065);
  }
}

/** Add a catwalk deck along Z from z0 to z1 at x0..x1, with optional entry gap [gapZ0, gapZ1] on outer rail. */
function addCatwalk(P, steelMat, railMat, x0, x1, deckY, z0, z1, outerSide, gap = null) {
  P.ext(steelMat, x0, x1, deckY - 0.08, deckY + 0.08, Math.min(z0, z1), Math.max(z0, z1), 0.02);
  const rx = outerSide < 0 ? x0 + 0.07 : x1 - 0.07;
  const a = Math.min(z0, z1), b = Math.max(z0, z1);
  if (gap && gap[0] > a && gap[1] < b) {
    addHandrailRun(P, railMat, rx, a, rx, gap[0], deckY);
    addHandrailRun(P, railMat, rx, gap[1], rx, b, deckY);
  } else {
    addHandrailRun(P, railMat, rx, a, rx, b, deckY);
  }
}

/**
 * ZPMC-style Box-Girder Ship-to-Shore (STS) Quay Crane (Post-Panamax, 65 t twin-lift class).
 * @scale terminal (H = 2.4 m)
 * @reference ZPMC 65t-50m Post-Panamax Box-Girder STS General Arrangement
 *
 * Dimensions: box-section legs at x +-9 m, rails at z +-railGauge/2 (default 20 m, supports 30.48 m),
 * outreach -56 m (-Z), backreach +24 m (+Z), girder y = 22.6 + lift, A-frame apex y = 36 + lift.
 * Origin at ground/rail top (y = 0) at crane centre, boom extending toward -Z.
 * Returns {group, setTrolley(z), setHoist(y), setBoom(k), head, tip, cabCam, workCam}.
 */
export function buildToyQuayCrane({number = '02', lift = 0, railGauge = QC.rail * 2} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const {outreach, back, legX} = QC;
  const rail = railGauge * 0.5;
  const top = QC.top + lift;
  const gird = QC.gird + lift;
  const apex = QC.apex + lift;

  const white = paint(PAL.body, 0.54);
  const blue = paint(PAL.livery, 0.5);
  const deep = paint(PAL.navy, 0.54);
  const steel = toyMat(PAL.steel, {rough: 0.65, metal: 0.35});
  const dark = toyMat(PAL.dark, {rough: 0.68, metal: 0.3});
  const safety = paint(PAL.safety, 0.5);
  const beacon = paint(PAL.beacon, 0.48);

  const legTopX = legX - 0.8;
  const mhZ0 = back - 11.2;
  const mhZ1 = back - 0.6;
  const balcZ0 = mhZ0 - 1.5;
  const apexZ = -rail + 1.6;

  tpl(`qc-v3|${number}|${lift}|${railGauge}`, (P) => {
    // 1. Undercarriage: multi-tier equalizer bogies (4 wheels per corner = 16 wheels), sill beams, storm clamps, bumpers
    for (const z of [-rail, rail]) {
      P.ext(blue, -legX - 3.6, legX + 3.6, 1.55, 2.75, z - 0.85, z + 0.85, 0.22);
      for (const xs of [-1, 1]) {
        const cx = xs * legX;
        P.ext(dark, cx - 2.6, cx + 2.6, 1.05, 1.65, z - 0.65, z + 0.65, 0.12);
        for (const bx of [-1.45, 1.45]) {
          P.ext(steel, cx + bx - 1.05, cx + bx + 1.05, 0.52, 1.12, z - 0.58, z + 0.58, 0.08);
          for (const wx of [-0.58, 0.58]) {
            P.cyl(M.ink, 0.52, 0.52, 0.44, cx + bx + wx, 0.52, z, 'z', 16);
            P.cyl(steel, 0.22, 0.22, 0.52, cx + bx + wx, 0.52, z, 'z', 10);
          }
        }
        // Corner leg pedestal socket + storm clamp + rail-sweeper bumpers
        P.ext(deep, cx - 1.1, cx + 1.1, 2.65, 3.25, z - 0.95, z + 0.95, 0.14);
        P.ext(safety, cx - 0.35, cx + 0.35, 0.25, 1.1, z - 0.82, z + 0.82, 0.06);
        P.ext(beacon, xs * (legX + 3.62) - 0.1, xs * (legX + 3.62) + 0.1, 1.65, 2.65, z - 0.7, z + 0.7, 0.03);
      }
      if (z > 0) {
        P.ext(steel, -0.45, 0.45, 1.15, 1.65, z + 0.65, z + 1.15, 0.05);
        P.cyl(dark, 0.95, 0.95, 0.8, 0, 1.35, z + 1.15, 'z', 16);
        P.cyl(safety, 0.42, 0.42, 0.86, 0, 1.35, z + 1.15, 'z', 12);
      }
    }

    // 2. Box-section portal legs (legX = 10.8 -> legTopX = 10.0: 18.55 m clear width for 16 m 40 ft containers),
    //    side ties, diagonal bracing, and girder-level saddle brackets (y = gird + 0.15, clear above container swing).
    const wsTopY = gird + 5.8;
    const lsTopY = top - 0.25;
    const xAt = (y, topY) => lerp(legX, legTopX, clamp((y - 3.05) / (topY - 3.05), 0, 1));
    const zAt = (y, z0, z1, topY) => lerp(z0, z1, clamp((y - 3.05) / (topY - 3.05), 0, 1));

    for (const xs of [-1, 1]) {
      for (const z of [-rail, rail]) {
        const zs = z > 0 ? z - 0.45 : z + 0.45;
        const legTopY = z < 0 ? wsTopY : lsTopY;
        addBoxBeam(P, white, [xs * legX, 3.05, z], [xs * legTopX, legTopY, zs], 1.45, 1.45, 0.12);
        // Girder-level saddle bracket (y = gird + 0.15) connecting leg to outer girder wall (+-3.18), 100% above containers
        const xGird = xAt(gird + 0.15, legTopY);
        const zGird = zAt(gird + 0.15, z, zs, legTopY);
        addBoxBeam(P, white, [xs * (z < 0 ? xGird : legTopX), z < 0 ? gird + 0.15 : top - 0.45, z < 0 ? zGird : zs], [xs * 3.18, gird + 0.15, z < 0 ? zGird : zs], 1.05, 1.05, 0.1);
      }
      // Mid-level horizontal tie at y = 14.2 using exact per-leg slope coordinates
      const xMidW = xs * xAt(14.2, wsTopY);
      const xMidL = xs * xAt(14.2, lsTopY);
      const zMidW = zAt(14.2, -rail, -rail + 0.45, wsTopY);
      const zMidL = zAt(14.2, rail, rail - 0.45, lsTopY);
      addBoxBeam(P, white, [xMidW, 14.2, zMidW], [xMidL, 14.2, zMidL], 0.95, 0.95, 0.1);
      // Side diagonal brace (SANY/ZPMC style) stiffening portal frame along Z
      addBoxBeam(P, white, [xMidW, 14.2, zMidW], [xs * legTopX, top - 0.55, rail - 0.45], 0.65, 0.65, 0.08);
      if (lift > 6) {
        const yHigh = 14.2 + lift * 0.55;
        addBoxBeam(P, white, [xs * xAt(yHigh, wsTopY), yHigh, zAt(yHigh, -rail, -rail + 0.45, wsTopY)], [xs * xAt(yHigh, lsTopY), yHigh, zAt(yHigh, rail, rail - 0.45, lsTopY)], 0.82, 0.82, 0.08);
      }
      // Longitudinal side tie at y = top - 0.55
      addBoxBeam(P, white, [xs * xAt(top - 0.55, wsTopY), top - 0.55, zAt(top - 0.55, -rail, -rail + 0.45, wsTopY)], [xs * legTopX, top - 0.55, rail - 0.45], 1.25, 1.25, 0.1);
    }
    // High transverse portal beam ABOVE the girders/trolley on the waterside portal arch (y = gird + 5.8)
    addBoxBeam(P, white, [-legTopX, wsTopY, -rail + 0.45], [legTopX, wsTopY, -rail + 0.45], 1.25, 1.25, 0.1);
    for (const xs of [-1, 1]) {
      // Waterside top collar, waterside mid-junction collar (at top - 0.45), and landside top collar
      P.ext(deep, xs * legTopX - 1.15, xs * legTopX + 1.15, wsTopY - 0.75, wsTopY + 0.75, -rail + 0.45 - 0.95, -rail + 0.45 + 0.95, 0.14);
      const xWsJ = xAt(top - 0.45, wsTopY);
      const zWsJ = zAt(top - 0.45, -rail, -rail + 0.45, wsTopY);
      P.ext(deep, xs * xWsJ - 1.1, xs * xWsJ + 1.1, top - 1.35, top + 0.35, zWsJ - 0.95, zWsJ + 0.95, 0.14);
      P.ext(deep, xs * legTopX - 1.15, xs * legTopX + 1.15, top - 1.35, top + 0.35, rail - 0.45 - 0.95, rail - 0.45 + 0.95, 0.14);
    }

    // 3. Backreach twin box girders (bottom y = gird - 2.00 matching outreach boom rail!) + trolley rails + plan bracing
    for (const s of [-1, 1]) {
      P.ext(white, s * 2.6 - 0.58, s * 2.6 + 0.58, gird - 2.0, gird + 0.65, -rail - 0.15, back, 0.2);
      // Level trolley rail along backreach bottom flange + rear yellow end-stop bumper
      P.ext(steel, s * 2.02 - 0.08, s * 2.02 + 0.08, gird - 2.0, gird - 1.83, -rail, balcZ0 - 0.4, 0.02);
      P.ext(safety, s * 2.02 - 0.16, s * 2.02 + 0.16, gird - 2.0, gird - 1.4, balcZ0 - 0.9, balcZ0 - 0.45, 0.03);
    }
    // Rear cross-beam closing the backreach girder ends
    P.ext(white, -3.18, 3.18, gird - 1.9, gird + 0.6, back - 0.9, back, 0.16);
    let prevBz = -rail + 3.5;
    for (let z = -rail + 3.5; z < balcZ0; z += 5.5) {
      P.ext(white, -2.02, 2.02, gird - 0.15, gird + 0.35, z - 0.3, z + 0.3, 0.06);
      if (z > prevBz) {
        const sDiag = Math.round(Math.abs(z) / 5.5) % 2 ? 1 : -1;
        P.bar(white, [sDiag * 1.95, gird + 0.1, prevBz], [-sDiag * 1.95, gird + 0.1, z], 0.16);
      }
      prevBz = z;
    }
    // Catwalks along backreach up to front balcony (balcZ0), with entry gaps for upper ladder landing & A-frame ladder
    const ladZ = rail - 0.45;
    const afBaseZ = -rail + 7.5;
    addCatwalk(P, steel, safety, -4.45, -3.2, gird + 0.6, -rail - 0.55, balcZ0, -1);
    // Right catwalk with 2 clean entry gaps: A-frame ladder base (afBaseZ) & upper portal ladder landing (ladZ)
    P.ext(steel, 3.2, 4.45, gird + 0.52, gird + 0.68, -rail - 0.55, balcZ0, 0.02);
    addHandrailRun(P, safety, 4.38, -rail - 0.55, 4.38, afBaseZ - 0.7, gird + 0.6);
    addHandrailRun(P, safety, 4.38, afBaseZ + 0.7, 4.38, ladZ - 0.65, gird + 0.6);
    addHandrailRun(P, safety, 4.38, ladZ + 0.65, 4.38, balcZ0, gird + 0.6);
    // Front balcony across machinery house face (balcZ0 .. mhZ0): front rail ONLY spans center pit (-3.15..+3.15)
    // so both left (-4.45..-3.2) and right (+3.2..+4.45) catwalks flow unobstructed onto the balcony!
    P.ext(steel, -4.45, 4.45, gird + 0.52, gird + 0.68, balcZ0, mhZ0, 0.04);
    addHandrailRun(P, safety, -3.15, balcZ0 + 0.08, 3.15, balcZ0 + 0.08, gird + 0.6);
    addHandrailRun(P, safety, -4.4, balcZ0 + 0.08, -4.4, mhZ0, gird + 0.6);
    addHandrailRun(P, safety, 4.4, balcZ0 + 0.08, 4.4, mhZ0, gird + 0.6);

    // Boom hinge clevis lugs at top/front of waterside girder (y = gird + 0.55, z = -rail - 0.2)
    for (const s of [-1, 1]) {
      P.ext(deep, s * 2.6 - 0.72, s * 2.6 + 0.72, gird - 0.6, gird + 1.1, -rail - 0.65, -rail + 0.55, 0.12);
      P.cyl(steel, 0.34, 0.34, 1.65, s * 2.6, gird + 0.55, -rail - 0.2, 'x', 14);
    }

    // 4. Machinery house on backreach (base plinth, corrugated cladding, roof hatch, portal monorail, doors & louvers)
    const yRoof = gird + 5.75;
    const louver = decalMat(louverTex(), {opaque: true});
    const cladTex = claddingTex();
    cladTex.repeat.set(3, 1);
    const whiteClad = new THREE.MeshStandardMaterial({map: cladTex, roughness: 0.56});
    const floodMat = new THREE.MeshStandardMaterial({color: '#fff4d6', emissive: '#ffe7ad', emissiveIntensity: 1.4, roughness: 0.3});
    // Steel base plinth/skirt seating machinery house onto backreach girders
    P.ext(dark, -3.48, 3.48, gird + 0.55, gird + 0.95, mhZ0 - 0.08, mhZ1 + 0.08, 0.06);
    P.ext(whiteClad, -3.4, 3.4, gird + 0.9, gird + 5.5, mhZ0, mhZ1, 0.32);
    P.ext(blue, -3.58, 3.58, gird + 5.05, yRoof, mhZ0 - 0.16, mhZ1 + 0.16, 0.16);
    // HVAC unit (left front) with 2 cylindrical exhaust fan shrouds + roof duct
    P.ext(steel, -2.4, -0.3, yRoof - 0.05, yRoof + 0.85, mhZ0 + 1.2, mhZ0 + 4.8, 0.1);
    for (const fz of [mhZ0 + 2.1, mhZ0 + 3.9]) {
      P.cyl(dark, 0.58, 0.62, 0.24, -1.35, yRoof + 0.94, fz, 'y', 16);
      P.cyl(M.ink, 0.48, 0.48, 0.06, -1.35, yRoof + 1.05, fz, 'y', 16);
    }
    // Dynamic braking resistor bank (right front) with slatted ventilation louvers
    P.ext(steel, 0.3, 2.4, yRoof - 0.05, yRoof + 0.95, mhZ0 + 1.2, mhZ0 + 4.8, 0.1);
    P.print(louver, 3.2, 0.72, 2.42, yRoof + 0.45, mhZ0 + 3.0, PI / 2);
    P.print(louver, 3.2, 0.72, 0.28, yRoof + 0.45, mhZ0 + 3.0, -PI / 2);
    // Roof maintenance hatch under monorail (clear opening path for motor/gearbox hoisting)
    P.ext(dark, -1.12, 1.12, yRoof - 0.02, yRoof + 0.16, mhZ0 + 6.4, mhZ1 - 1.2, 0.04);
    P.ext(steel, -1.02, 1.02, yRoof + 0.12, yRoof + 0.24, mhZ0 + 6.5, mhZ1 - 1.3, 0.04);
    // 2 Portal H-Frames (legs outside hatch at x = +-1.25) + cantilevered I-beam monorail + service hoist + curved hook
    for (const mz of [mhZ0 + 6.2, mhZ1 - 0.4]) {
      for (const sx of [-1, 1]) P.ext(steel, sx * 1.25 - 0.12, sx * 1.25 + 0.12, yRoof - 0.05, yRoof + 1.85, mz - 0.14, mz + 0.14, 0.03);
      P.ext(steel, -1.38, 1.38, yRoof + 1.72, yRoof + 1.94, mz - 0.16, mz + 0.16, 0.04);
    }
    P.ext(dark, -0.22, 0.22, yRoof + 1.35, yRoof + 1.76, mhZ0 + 6.0, mhZ1 + 2.0, 0.05);
    P.ext(safety, -0.26, 0.26, yRoof + 1.32, yRoof + 1.8, mhZ1 + 1.95, mhZ1 + 2.08, 0.02);
    // Service hoist trolley + rope + forged TubeGeometry hook hanging clear behind rear wall
    const hz = mhZ1 + 1.15;
    P.ext(safety, -0.34, 0.34, yRoof + 0.92, yRoof + 1.38, hz - 0.38, hz + 0.38, 0.05);
    P.cyl(M.ink, 0.03, 0.03, 0.45, 0, yRoof + 0.7, hz, 'y', 8);
    P.ext(dark, -0.14, 0.14, yRoof + 0.38, yRoof + 0.56, hz - 0.12, hz + 0.12, 0.03);
    const hCurve = new THREE.CatmullRomCurve3([
      V3(0, yRoof + 0.4, hz),
      V3(0, yRoof + 0.2, hz + 0.14),
      V3(0, yRoof + 0.04, hz + 0.02),
      V3(0, yRoof + 0.12, hz - 0.16),
    ]);
    P.add(steel, new THREE.TubeGeometry(hCurve, 10, 0.045, 8, false), 0, 0, 0);
    // Roof access ladder on front-right wall (x = +2.6, clear of door & boom hoist fairleads) + open safety cage hoops
    const rlX = 2.6, rlZ = mhZ0 - 0.18;
    for (const dx of [-0.26, 0.26]) P.bar(dark, [rlX + dx, gird + 0.6, rlZ], [rlX + dx, yRoof + RAIL_H, rlZ], 0.045);
    for (let y = gird + 0.9; y <= yRoof + 0.1; y += 0.4) P.bar(safety, [rlX - 0.26, y, rlZ], [rlX + 0.26, y, rlZ], 0.035);
    for (let y = gird + 2.8; y <= yRoof - 0.2; y += 1.8) {
      P.bar(dark, [rlX - 0.36, y, rlZ], [rlX - 0.36, y, rlZ - 0.52], 0.03);
      P.bar(dark, [rlX + 0.36, y, rlZ], [rlX + 0.36, y, rlZ - 0.52], 0.03);
      P.bar(dark, [rlX - 0.36, y, rlZ - 0.52], [rlX + 0.36, y, rlZ - 0.52], 0.03);
    }
    // Roof perimeter safety handrails (height 1.44 m) with 1.0 m entry gap at roof ladder (x = +2.1..+3.1)
    addHandrailRun(P, safety, -3.25, mhZ0 + 0.15, 2.1, mhZ0 + 0.15, yRoof);
    addHandrailRun(P, safety, 3.1, mhZ0 + 0.15, 3.25, mhZ0 + 0.15, yRoof);
    addHandrailRun(P, safety, -3.25, mhZ0 + 0.15, -3.25, mhZ1 - 0.15, yRoof);
    addHandrailRun(P, safety, 3.25, mhZ0 + 0.15, 3.25, mhZ1 - 0.15, yRoof);
    addHandrailRun(P, safety, -3.25, mhZ1 - 0.15, 3.25, mhZ1 - 0.15, yRoof);
    // Lightning rod at rear-left roof corner & 2 rear work floodlights under rear fascia
    P.cyl(steel, 0.03, 0.05, 2.2, -3.15, yRoof + 1.1, mhZ1 - 0.35, 'y', 8);
    for (const fx of [-2.2, 2.2]) {
      P.ext(dark, fx - 0.25, fx + 0.25, gird + 4.82, gird + 5.05, mhZ1 - 0.02, mhZ1 + 0.18, 0.03);
      P.ext(floodMat, fx - 0.18, fx + 0.18, gird + 4.85, gird + 5.0, mhZ1 + 0.16, mhZ1 + 0.21, 0.01);
    }
    // Machinery house front door (with peep window & rain hood) + front window next to door + rear roll-up service door
    P.ext(deep, -3.0, -1.8, gird + 0.65, gird + 0.65 + 1.15 * H_TERM, mhZ0 - 0.06, mhZ0 + 0.04, 0.04);
    P.ext(M.glass, -2.62, -2.18, gird + 2.1, gird + 2.65, mhZ0 - 0.08, mhZ0 - 0.02, 0.01);
    P.ext(steel, -3.15, -1.65, gird + 3.4, gird + 3.55, mhZ0 - 0.45, mhZ0 + 0.02, 0.03);
    // Front control window beside door (no side louvers next to koneksea logo!)
    P.ext(M.glass, -1.25, 0.85, gird + 1.85, gird + 3.15, mhZ0 - 0.05, mhZ0 + 0.04, 0.03);
    // Rear roll-up service door directly below monorail + rear windows & QC number on upper fascia
    P.ext(steel, -1.25, 1.25, gird + 0.9, gird + 3.35, mhZ1 - 0.05, mhZ1 + 0.05, 0.04);
    P.print(louver, 2.2, 2.2, 0, gird + 2.12, mhZ1 + 0.06, 0);
    for (const s of [-1, 1]) {
      P.ext(steel, s * 1.65 - 0.24, s * 1.65 + 0.24, gird + 4.3, gird + 4.75, mhZ0 - 0.2, mhZ0 + 0.05, 0.04);
      logoPlate(P, 'blue', 0.9, s * 3.42, gird + 3.2, (mhZ0 + mhZ1) * 0.5, s * PI / 2);
    }
    P.ext(M.glass, -2.8, -1.6, gird + 3.8, gird + 4.65, mhZ1 - 0.04, mhZ1 + 0.04, 0.03);
    P.ext(M.glass, 1.6, 2.8, gird + 3.8, gird + 4.65, mhZ1 - 0.04, mhZ1 + 0.04, 0.03);
    P.text(`QC ${number}`, {fg: '#1d2748', px: 120}, 0.85, 0, gird + 4.2, mhZ1 + 0.025);

    // 5. Unified A-Frame tower + boom latch + service ladder & apex platform + turnbuckle backstays + hoist lead-in ropes
    for (const xs of [-1, 1]) {
      addBoxBeam(P, white, [xs * 2.75, gird + 0.4, -rail + 0.15], [xs * 1.35, apex - 0.2, apexZ], 0.92, 0.92, 0.1);
      addBoxBeam(P, white, [xs * 2.75, gird + 0.4, -rail + 7.5], [xs * 1.35, apex - 0.2, apexZ], 0.76, 0.76, 0.08);
      addBoxBeam(P, white, [xs * 2.05, lerp(gird, apex, 0.5), lerp(-rail + 0.15, apexZ, 0.5)], [xs * 2.05, lerp(gird, apex, 0.5), lerp(-rail + 7.5, apexZ, 0.5)], 0.48, 0.48, 0.06);
      // Unified diagonal strut tying waterside portal shoulder (+-legTopX, wsTopY) into A-frame apex
      addBoxBeam(P, white, [xs * legTopX, wsTopY, -rail + 0.45], [xs * 1.35, apex - 0.25, apexZ], 0.75, 0.75, 0.08);
      // Exposed open-cheek sheaves on top of apex headbeam
      addSheave(P, steel, dark, xs * 1.65, apex + 0.82, apexZ, 0.55, 0.32);
      // Front & rear clevis lugs on apex headbeam so stays terminate cleanly at pins
      P.ext(deep, xs * 1.35 - 0.28, xs * 1.35 + 0.28, apex - 0.35, apex + 0.35, apexZ - 1.05, apexZ - 0.65, 0.06);
      P.ext(deep, xs * 1.35 - 0.28, xs * 1.35 + 0.28, apex - 0.35, apex + 0.35, apexZ + 0.65, apexZ + 1.05, 0.06);
      // Outrigger backstay anchor bracket + steel tension turnbuckle + clevis pin
      P.ext(deep, xs * 3.1, xs * 4.95, gird - 0.15, gird + 0.68, back - 1.25, back - 0.55, 0.08);
      P.bar(deep, [xs * 1.35, apex, apexZ + 0.95], [xs * 4.75, gird + 0.55, back - 0.9], 0.26);
      P.bar(steel, [lerp(xs * 1.35, xs * 4.75, 0.88), lerp(apex, gird + 0.55, 0.88), lerp(apexZ + 0.95, back - 0.9, 0.88)], [xs * 4.75, gird + 0.55, back - 0.9], 0.36);
      // Boom hoist lead-in wire rope from apex sheave rear tangent down into machinery house fairlead
      P.bar(M.ink, [xs * 1.65, apex + 0.82, apexZ], [xs * 1.65, gird + 4.55, mhZ0 - 0.1], 0.055);
    }
    // Boom latch mechanism on upper A-frame crossbeam
    P.ext(white, -1.65, 1.65, apex - 3.1, apex - 2.5, apexZ - 0.25, apexZ + 0.35, 0.08);
    P.ext(safety, -0.35, 0.35, apex - 3.05, apex - 2.2, apexZ - 0.85, apexZ - 0.15, 0.05);
    // A-Frame service stair/ladder starting cleanly at right catwalk entry gap (x = 3.55) with dual handrails -> apex platform
    const afX = (t) => lerp(3.55, 2.15, t);
    const afY = (t) => lerp(gird + 0.6, apex - 0.5, t);
    const afZ = (t) => lerp(afBaseZ, apexZ + 0.65, t);
    for (const dz of [-0.32, 0.32]) {
      P.bar(dark, [afX(0), afY(0), afZ(0) + dz], [afX(1), afY(1), afZ(1) + dz], 0.055);
      P.bar(safety, [afX(0), afY(0) + RAIL_H, afZ(0) + dz], [afX(1), afY(1) + RAIL_H, afZ(1) + dz], 0.045);
      for (const t of [0, 0.33, 0.66, 1]) {
        P.bar(safety, [afX(t), afY(t), afZ(t) + dz], [afX(t), afY(t) + RAIL_H, afZ(t) + dz], 0.045);
      }
    }
    for (let i = 1; i <= 24; i++) {
      const t = i / 25;
      P.bar(safety, [afX(t), afY(t), afZ(t) - 0.32], [afX(t), afY(t), afZ(t) + 0.32], 0.04);
    }
    // Apex service platform with open entry at rear (+Z) for ladder arrival & fenced outer edge
    P.ext(steel, 1.35, 2.65, apex - 0.65, apex - 0.5, apexZ - 0.55, apexZ + 0.85, 0.04);
    addHandrailRun(P, safety, 2.6, apexZ - 0.5, 2.6, apexZ + 0.8, apex - 0.5);
    addHandrailRun(P, safety, 1.4, apexZ - 0.5, 2.6, apexZ - 0.5, apex - 0.5);
    P.ext(white, -2.1, 2.1, apex - 0.6, apex + 0.65, apexZ - 0.75, apexZ + 0.75, 0.22);
    P.beacon(0, apex + 0.68, apexZ, 0.24);

    // 6. Electrical room & continuous human access (y = 0 ground stairs -> sill -> surface-conforming caged ladder -> fenced landings)
    const legAtY = (y) => lerp(legX, legTopX, clamp((y - 3.05) / (top - 0.25 - 3.05), 0, 1));
    // Ground-to-sill inclined stair outside pedestal collar (x = legX + 1.75, z = rail + 2.85 -> rail + 0.85, y = 0 -> 2.75)
    const stX = legX + 1.75, sz0 = rail + 2.85, sz1 = rail + 0.85, sy1 = 2.75;
    for (const dx of [-0.55, 0.55]) {
      P.bar(dark, [stX + dx, 0.05, sz0], [stX + dx, sy1, sz1], 0.07);
      P.bar(safety, [stX + dx, 0.9, sz0], [stX + dx, sy1 + RAIL_H, sz1], 0.055);
      P.bar(safety, [stX + dx, 0.05, sz0], [stX + dx, 0.9, sz0], 0.055);
      P.bar(safety, [stX + dx, sy1, sz1], [stX + dx, sy1 + RAIL_H, sz1], 0.055);
    }
    for (let i = 1; i <= 9; i++) {
      const t = i / 10;
      P.ext(steel, stX - 0.52, stX + 0.52, lerp(0, sy1, t) - 0.04, lerp(0, sy1, t) + 0.04, lerp(sz0, sz1, t) - 0.16, lerp(sz0, sz1, t) + 0.16, 0.02);
    }
    // Sill-top fenced walkway from stair top (x = stX) to ladder base (x = legX + 0.95)
    addHandrailRun(P, safety, stX - 0.55, rail + 0.82, legX + 0.95, rail + 0.82, sy1);
    // Electrical / control house with cantilever support brackets, corrugated cladding, sun-visored windows & AC unit
    for (const cz of [ladZ - 1.1, ladZ + 1.1]) {
      P.bar(steel, [legAtY(12.9) + 0.2, 12.9, cz], [legTopX - 4.2, 14.3, cz], 0.32);
    }
    P.ext(dark, legTopX - 4.85, legTopX - 0.9, 14.18, 14.35, ladZ - 1.54, ladZ + 1.54, 0.05);
    P.ext(whiteClad, legTopX - 4.8, legTopX - 0.95, 14.3, 17.55, ladZ - 1.5, ladZ + 1.5, 0.22);
    P.ext(blue, legTopX - 4.95, legTopX - 0.8, 17.25, 17.75, ladZ - 1.6, ladZ + 1.6, 0.12);
    P.ext(deep, legTopX - 3.2, legTopX - 2.0, 14.35, 14.35 + 1.15 * H_TERM, ladZ + 1.46, ladZ + 1.56, 0.03);
    P.ext(steel, legTopX - 3.35, legTopX - 1.85, 14.35 + 1.15 * H_TERM, 14.5 + 1.15 * H_TERM, ladZ + 1.48, ladZ + 1.95, 0.03);
    // Framed panoramic dark glass windows + sun visor on -Z (quay/ship view) + outdoor AC unit on -X
    P.ext(M.glass, legTopX - 4.3, legTopX - 1.4, 15.35, 16.85, ladZ - 1.54, ladZ - 1.44, 0.04);
    P.ext(steel, legTopX - 4.4, legTopX - 1.3, 16.85, 16.96, ladZ - 1.88, ladZ - 1.48, 0.03); // sun visor
    P.ext(M.glass, legTopX - 4.84, legTopX - 4.74, 15.35, 16.85, ladZ - 1.0, ladZ + 1.0, 0.04);
    P.ext(steel, legTopX - 5.25, legTopX - 4.8, 14.5, 15.15, ladZ - 0.55, ladZ + 0.55, 0.05); // outdoor AC condenser
    P.ext(M.glass, legTopX - 4.3, legTopX - 3.5, 15.35, 16.85, ladZ + 1.44, ladZ + 1.54, 0.04);
    // Intermediate landing at y = 14.3 wrapping to +Z electrical door
    const midX0 = legTopX - 3.4, midX1 = legAtY(14.3) + 1.65;
    P.ext(steel, midX0, midX1, 14.22, 14.38, ladZ + 1.5, ladZ + 2.65, 0.04);
    P.ext(steel, legAtY(14.3) + 0.5, midX1, 14.22, 14.38, ladZ - 0.75, ladZ + 2.65, 0.04);
    addHandrailRun(P, safety, midX0, ladZ + 2.6, midX1, ladZ + 2.6, 14.3);
    addHandrailRun(P, safety, midX0, ladZ + 1.5, midX0, ladZ + 2.6, 14.3);
    addHandrailRun(P, safety, midX1, ladZ - 0.7, midX1, ladZ + 2.6, 14.3);
    // Upper landing bridge at y = gird + 0.6; ladder clears blue upper collar (+1.24 m) & cage closes cleanly at top hoop
    const ladX = (y) => legAtY(y) + 1.24;
    const upX1 = ladX(gird + 0.6);
    P.ext(steel, 4.45, upX1 + 0.15, gird + 0.52, gird + 0.68, ladZ - 0.72, ladZ + 0.72, 0.04);
    addHandrailRun(P, safety, 4.45, ladZ - 0.66, upX1 + 0.1, ladZ - 0.66, gird + 0.6);
    addHandrailRun(P, safety, 4.45, ladZ + 0.66, upX1 + 0.1, ladZ + 0.66, gird + 0.6);
    // Tapered surface-conforming vertical ladder along leg outer face + standoff brackets + closed-top safety cage
    for (const dz of [-0.32, 0.32]) {
      P.bar(dark, [ladX(2.75), 2.75, ladZ + dz], [upX1, gird + 0.6 + RAIL_H, ladZ + dz], 0.055);
    }
    for (let y = 3.0; y <= gird + 0.5; y += 0.4) {
      const lx = ladX(y);
      P.bar(safety, [lx, y, ladZ - 0.32], [lx, y, ladZ + 0.32], 0.04);
      if (Math.round((y - 3.0) / 0.4) % 6 === 0) {
        for (const dz of [-0.3, 0.3]) P.bar(dark, [legAtY(y) + 0.65, y, ladZ + dz], [lx, y, ladZ + dz], 0.045);
      }
    }
    const cageTopY = gird + 0.55;
    for (let y = 5.4; y <= cageTopY; y += 2.2) {
      const lx = ladX(y) + 0.42;
      P.bar(dark, [lx - 0.38, y, ladZ - 0.44], [lx + 0.32, y, ladZ - 0.44], 0.035);
      P.bar(dark, [lx - 0.38, y, ladZ + 0.44], [lx + 0.32, y, ladZ + 0.44], 0.035);
      P.bar(dark, [lx + 0.32, y, ladZ - 0.44], [lx + 0.46, y, ladZ], 0.035);
      P.bar(dark, [lx + 0.32, y, ladZ + 0.44], [lx + 0.46, y, ladZ], 0.035);
    }
    // Closing top hoop right at landing edge (cageTopY) so vertical cage bars never end in mid-air
    const topLx = ladX(cageTopY) + 0.42;
    P.bar(dark, [topLx - 0.38, cageTopY, ladZ - 0.44], [topLx + 0.32, cageTopY, ladZ - 0.44], 0.035);
    P.bar(dark, [topLx - 0.38, cageTopY, ladZ + 0.44], [topLx + 0.32, cageTopY, ladZ + 0.44], 0.035);
    P.bar(dark, [topLx + 0.32, cageTopY, ladZ - 0.44], [topLx + 0.46, cageTopY, ladZ], 0.035);
    P.bar(dark, [topLx + 0.32, cageTopY, ladZ + 0.44], [topLx + 0.46, cageTopY, ladZ], 0.035);
    for (const [ox, oz] of [[0.74, -0.44], [0.88, 0], [0.74, 0.44]]) {
      P.bar(dark, [ladX(5.4) + ox, 5.4, ladZ + oz], [ladX(cageTopY) + ox, cageTopY, ladZ + oz], 0.03);
    }
  }, group);

  // 7. Outreach boom (hinged at top/front of waterside girder y = gird + 0.55, z = -rail - 0.2)
  const boom = new THREE.Group();
  boom.position.set(0, gird + 0.55, -rail - 0.2);
  group.add(boom);
  const Lout = -outreach - rail - 0.2;
  tpl(`qc-v4-boom|${railGauge}`, (P) => {
    // Tapered box-girder profile in YZ: flat horizontal bottom (y = -2.55) for level trolley rail,
    // top flange tapering from y = +0.65 at hinge (z = -0.35) down to y = +0.05 at boom tip (z = -Lout).
    const sBoom = new THREE.Shape();
    sBoom.moveTo(-0.35, -2.55);
    sBoom.lineTo(-Lout, -2.55);
    sBoom.lineTo(-Lout, 0.05);
    sBoom.lineTo(-0.35, 0.65);
    sBoom.closePath();
    const gGirder = new THREE.ExtrudeGeometry(sBoom, {depth: 1.0, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2});
    gGirder.translate(0, 0, -0.5);
    gGirder.rotateY(-PI / 2);

    for (const s of [-1, 1]) {
      P.add(white, gGirder, s * 2.6, 0, 0);
      // Inner trolley rail along bottom flange + yellow/black end-stop bumper at boom tip
      P.ext(steel, s * 2.02 - 0.08, s * 2.02 + 0.08, -2.55, -2.38, -Lout + 0.6, -0.4, 0.02);
      P.ext(safety, s * 2.02 - 0.16, s * 2.02 + 0.16, -2.55, -1.95, -Lout + 0.5, -Lout + 0.95, 0.03);
      // Outer catwalk + handrails + end rail
      addCatwalk(P, steel, safety, s * 2.6 + (s < 0 ? -1.85 : 0.6), s * 2.6 + (s < 0 ? -0.6 : 1.85), 0.05, -Lout + 0.8, -0.45, s);
      addHandrailRun(P, safety, s * 2.6 + (s < 0 ? -1.78 : 0.66), -Lout + 0.85, s * 2.6 + (s < 0 ? -0.66 : 1.78), -Lout + 0.85, 0.05);
    }
    // Cross-diaphragms + diagonal plan bracing along top of boom
    let prevZ = -3.5;
    for (let z = -3.5; z > -Lout + 1; z -= 5.2) {
      P.ext(white, -2.02, 2.02, -0.55, -0.05, z - 0.28, z + 0.28, 0.06);
      if (z < prevZ) {
        const sDiag = Math.round(Math.abs(z) / 5.2) % 2 ? 1 : -1;
        P.bar(white, [sDiag * 1.95, -0.3, prevZ], [-sDiag * 1.95, -0.3, z], 0.16);
      }
      prevZ = z;
    }
    P.ext(blue, -3.3, 3.3, -2.7, 0.22, -Lout - 0.75, -Lout + 0.45, 0.18);
    for (const s of [-1, 1]) {
      addSheave(P, steel, dark, s * 2.4, 0.25, -Lout + 0.15, 0.48, 0.28);
    }
    P.beacon(0, 0.3, -Lout - 0.1, 0.2);
  }, boom);

  // Wire-rope forestays & boom-hoist luffing ropes (clean straight wire ropes retracting over apex sheaves)
  const forestays = [-1, 1].map(() => part(cylG(0.085, 0.085, 1, 8), deep, group));
  const boomHoists = [-1, 1].map(() => part(cylG(0.055, 0.055, 1, 6), M.ink, group));

  // 8. Under-slung trolley fitting strictly between girders (x = -1.96..+1.96) + rail bogie outriggers
  const trolley = new THREE.Group();
  trolley.position.y = gird;
  group.add(trolley);
  tpl('qc-v3-trolley', (P) => {
    // Central trolley frame between the two box girders (no girder intersection!)
    P.ext(white, -1.96, 1.96, -1.35, -0.25, -2.4, 2.4, 0.18);
    // Outrigger wheel bogies riding under/inside the girder lower flange
    for (const s of [-1, 1]) {
      P.ext(steel, s * 2.35 - 0.35, s * 2.35 + 0.35, -2.45, -1.45, -2.0, 2.0, 0.08);
      for (const wz of [-1.45, 1.45]) P.cyl(M.ink, 0.32, 0.32, 0.34, s * 2.35, -1.95, wz, 'x', 14);
      for (const sz of [-0.95, 0.95]) addSheave(P, steel, dark, s * 1.45, -1.65, sz, 0.34, 0.2);
    }
    // Sloped panoramic operator cab (ExtrudeGeometry in YZ with forward roof sun-visor) + fenced landing + mini AC
    const sCab = new THREE.Shape();
    sCab.moveTo(-2.72, -1.35);
    sCab.lineTo(0.45, -1.35);
    sCab.lineTo(0.45, -3.75);
    sCab.lineTo(-2.1, -3.75);
    sCab.lineTo(-2.72, -1.75);
    sCab.closePath();
    const gCab = new THREE.ExtrudeGeometry(sCab, {depth: 2.35, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2});
    gCab.translate(0, 0, -1.175);
    gCab.rotateY(-PI / 2);
    P.add(blue, gCab, -0.6, 0, 0);
    // Cab access landing with safety handrail + rear mini AC unit
    P.ext(steel, 0.65, 1.5, -3.0, -1.35, -1.6, 0.45, 0.06);
    addHandrailRun(P, safety, 1.44, -1.55, 1.44, 0.4, -1.35);
    P.ext(steel, -1.15, -0.05, -2.55, -1.85, 0.48, 0.92, 0.05);
    // Sloped front glass + wiper + downward floor glass + left/right/rear glass
    const fg = new THREE.Matrix4().compose(V3(-0.6, -2.65, -2.42), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.30, 0, 0)), V3(1, 1, 1));
    P.put(M.glass, rb(2.15, 1.75, 0.1, 0.04), fg);
    P.ext(M.glass, -1.68, 0.48, -3.82, -3.65, -2.05, 0.25, 0.04); // floor window
    P.ext(M.glass, -1.86, -1.74, -3.35, -1.7, -2.15, 0.1, 0.04); // left window
    P.ext(M.glass, 0.54, 0.68, -3.35, -1.7, -2.15, 0.1, 0.04); // right window
    P.ext(M.glass, -1.5, 0.3, -3.2, -1.8, 0.38, 0.52, 0.04); // rear window
  }, trolley);

  // Modular camera anchors (Pilar 5)
  const cabCam = new THREE.Object3D();
  cabCam.position.set(-0.6, -2.3, -1.5);
  trolley.add(cabCam);
  const workCam = new THREE.Object3D();
  workCam.position.set(0, -1.8, 0);
  trolley.add(workCam);

  // Festoon cable carrier stretching along outer left girder
  const festoon = part(cylG(0.11, 0.11, 1, 8), dark, group);

  // 9. Headblock + Bromma STS45 telescopic twin-lift spreader + 4 anti-sway hoist ropes + umbilical cable
  const stsSpreader = buildToySTSSpreader();
  const head = stsSpreader.group;
  group.add(head);

  const trolleyAnchors = [
    V3(-1.45, -1.65, -0.95),
    V3(-1.45, -1.65, 0.95),
    V3(1.45, -1.65, -0.95),
    V3(1.45, -1.65, 0.95),
  ];
  const ropes = trolleyAnchors.map((ta, i) => {
    const c = part(cylG(0.048, 0.048, 1, 6), M.ink, group);
    c.userData = {ta, ha: stsSpreader.ropeAnchors[i]};
    return c;
  });
  const umbilical = part(cylG(0.06, 0.06, 1, 8), dark, group);

  let tz = -30;
  let hy = 14;
  let bk = 0;
  const tipW = V3();
  const sync = () => {
    boom.rotation.x = bk * (PI * 0.44);
    const tip = V3(0, 0.25, -Lout + 0.15).applyAxisAngle(V3(1, 0, 0), boom.rotation.x).add(boom.position);
    tipW.copy(tip);
    const placeSeg = (mesh, p0, p1) => {
      const d = p1.clone().sub(p0);
      mesh.position.copy(p0).addScaledVector(d, 0.5);
      mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
      mesh.scale.set(1, Math.max(0.05, d.length()), 1);
    };
    for (let i = 0; i < 2; i++) {
      const xs = i ? 1 : -1;
      // Straight wire-rope forestay & boom hoist rope retracting smoothly over apex sheaves
      placeSeg(forestays[i], V3(xs * 1.35, apex, apexZ - 0.95), V3(xs * 2.4, tip.y, tip.z));
      placeSeg(boomHoists[i], V3(xs * 1.65, apex + 0.82, apexZ), V3(xs * 2.4, tip.y + 0.2, tip.z));
    }
    const show = bk < 0.02;
    trolley.visible = head.visible = festoon.visible = umbilical.visible = show || tz > -rail + 2;
    trolley.position.z = tz;
    head.position.set(0, hy, tz);
    const fz0 = balcZ0;
    const fLen = Math.max(0.5, Math.abs(fz0 - tz));
    festoon.position.set(-3.15, gird + 0.1, (fz0 + tz) * 0.5);
    festoon.rotation.x = PI / 2;
    festoon.scale.set(1, fLen, 1);
    let avgLen = 0;
    for (const c of ropes) {
      c.visible = trolley.visible;
      const a = V3(c.userData.ta.x, gird + c.userData.ta.y, tz + c.userData.ta.z);
      const b = V3(c.userData.ha.x, hy + c.userData.ha.y, tz + c.userData.ha.z);
      const d = b.clone().sub(a);
      const len = Math.max(0.05, d.length());
      avgLen += len;
      c.position.copy(a).addScaledVector(d, 0.5);
      c.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
      c.scale.set(1, len, 1);
    }
    stsSpreader.spinSheaves(avgLen * 0.25);
    // Umbilical power/control cable from trolley to headblock cable basket
    const ua = V3(0, gird - 1.35, tz - 1.65);
    const ub = V3(stsSpreader.umbilicalAnchor.x, hy + stsSpreader.umbilicalAnchor.y, tz + stsSpreader.umbilicalAnchor.z);
    const ud = ub.clone().sub(ua);
    umbilical.position.copy(ua).addScaledVector(ud, 0.5);
    umbilical.quaternion.setFromUnitVectors(V3(0, 1, 0), ud.clone().normalize());
    umbilical.scale.set(1, Math.max(0.05, ud.length()), 1);
  };
  const setTrolley = (z) => {
    tz = clamp(z, outreach + 3, back - 12.5);
    sync();
  };
  const setHoist = (y) => {
    hy = clamp(y, 0, gird - 5.4);
    sync();
  };
  const setBoom = (k) => {
    bk = clamp(k, 0, 1);
    sync();
  };
  sync();
  return {
    group,
    setTrolley,
    setHoist,
    setBoom,
    setSpreaderMode: stsSpreader.setMode,
    setFlippers: stsSpreader.setFlippers,
    setTwistlock: stsSpreader.setTwistlock,
    head,
    tip: () => tipW.clone(),
    cabCam,
    workCam,
  };
}
