// Shared procedural helpers & sub-assemblies for Portline's STS Quay Crane family
// (Panamax, Post-Panamax, Megamax, Low-Profile, Liebherr, Konecranes).
import * as THREE from 'three';
import {PORT, toyMat} from '../../core/style.js';
import {rb, canvasTex, decalMat, mats} from '../../core/parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const H_TERM = 2.4;
export const RAIL_H = 0.6 * H_TERM; // 1.44 m

export const STS_PAL = {
  body: '#dcdcd8', // structure
  steel: PORT.structure.steel, // structure
  dark: PORT.structure.steelDark, // structure
  beacon: PORT.signal.beacon, // signal
  safety: PORT.signal.work, // signal
};

export function louverTex() {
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

export function claddingTex(bg = STS_PAL.body) {
  return canvasTex(`sts-clad-${bg}`, 128, 128, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = 'rgba(40,48,60,0.08)';
      g.fillRect(x, 0, 6, h);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x + 6, 0, 3, h);
    }
  }, {repeat: true});
}

export function addBoxBeam(P, mat, p0, p1, w, h, bevel = 0.1) {
  const a = V3(...p0), b = V3(...p1);
  const d = b.clone().sub(a);
  const len = d.length();
  if (len < 1e-3) return;
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
  const m = new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), q, V3(1, 1, 1));
  P.put(mat, rb(w, len, h, bevel), m);
}

export function addSheave(P, steelMat, darkMat, x, y, z, r = 0.48, w = 0.28) {
  P.cyl(steelMat, r, r, w, x, y, z, 'x', 18);
  P.cyl(darkMat, 0.14, 0.14, w + 0.24, x, y, z, 'x', 10);
  for (const s of [-1, 1]) {
    P.ext(darkMat, x + s * (w * 0.5 + 0.04) - 0.04, x + s * (w * 0.5 + 0.04) + 0.04, y - r * 0.75, y + r * 0.85, z - r * 0.65, z + r * 0.65, 0.04);
  }
}

export function addHandrailRun(P, railMat, x0, z0, x1, z1, deckY, h = RAIL_H) {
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

export function addCatwalk(P, steelMat, railMat, x0, x1, deckY, z0, z1, outerSide, gap = null) {
  const a = Math.min(z0, z1), b = Math.max(z0, z1);
  P.ext(steelMat, x0, x1, deckY - 0.08, deckY + 0.08, a, b, 0.02);
  const rx = outerSide < 0 ? x0 + 0.07 : x1 - 0.07;
  if (gap && gap[0] > a && gap[1] < b) {
    addHandrailRun(P, railMat, rx, a, rx, gap[0], deckY);
    addHandrailRun(P, railMat, rx, gap[1], rx, b, deckY);
  } else {
    addHandrailRun(P, railMat, rx, a, rx, b, deckY);
  }
}

/** Build STS undercarriage bogies (wheelsPerCorner: 4 for Panamax/Low-Profile, 8 for Megamax 3-tier). */
export function buildSTSUndercarriage(P, {legX, rail, sillH = 2.75, wheelsPerCorner = 4, liveryMat, deepMat, steelMat, darkMat, safetyMat, beaconMat}) {
  const M = mats();
  for (const z of [-rail, rail]) {
    const sillBot = wheelsPerCorner === 8 ? 2.0 : 1.55;
    P.ext(liveryMat, -legX - 3.6, legX + 3.6, sillBot, sillH, z - 0.85, z + 0.85, 0.22);
    for (const xs of [-1, 1]) {
      const cx = xs * legX;
      if (wheelsPerCorner === 8) {
        // 3-tier equalizer bogies (8 wheels per corner = 32 wheels total for Megamax)
        P.ext(darkMat, cx - 3.4, cx + 3.4, 1.45, 2.08, z - 0.72, z + 0.72, 0.12);
        for (const ex of [-1.85, 1.85]) {
          P.ext(steelMat, cx + ex - 1.5, cx + ex + 1.5, 1.0, 1.5, z - 0.64, z + 0.64, 0.1);
          for (const bx of [-0.78, 0.78]) {
            P.ext(darkMat, cx + ex + bx - 0.62, cx + ex + bx + 0.62, 0.52, 1.04, z - 0.56, z + 0.56, 0.06);
            for (const wx of [-0.32, 0.32]) {
              P.cyl(M.ink, 0.5, 0.5, 0.42, cx + ex + bx + wx, 0.5, z, 'z', 14);
            }
          }
        }
      } else {
        P.ext(darkMat, cx - 2.6, cx + 2.6, 1.05, 1.65, z - 0.65, z + 0.65, 0.12);
        for (const bx of [-1.45, 1.45]) {
          P.ext(steelMat, cx + bx - 1.05, cx + bx + 1.05, 0.52, 1.12, z - 0.58, z + 0.58, 0.08);
          for (const wx of [-0.58, 0.58]) {
            P.cyl(M.ink, 0.52, 0.52, 0.44, cx + bx + wx, 0.52, z, 'z', 16);
            P.cyl(steelMat, 0.22, 0.22, 0.52, cx + bx + wx, 0.52, z, 'z', 10);
          }
        }
      }
      P.ext(deepMat, cx - 1.15, cx + 1.15, sillH - 0.1, sillH + 0.5, z - 0.95, z + 0.95, 0.14);
      P.ext(safetyMat, cx - 0.35, cx + 0.35, 0.25, 1.1, z - 0.82, z + 0.82, 0.06);
      P.ext(beaconMat, xs * (legX + 3.62) - 0.1, xs * (legX + 3.62) + 0.1, sillBot + 0.1, sillH - 0.1, z - 0.7, z + 0.7, 0.03);
    }
    if (z > 0) {
      P.ext(steelMat, -0.45, 0.45, 1.15, 1.65, z + 0.65, z + 1.15, 0.05);
      P.cyl(darkMat, 0.95, 0.95, 0.8, 0, 1.35, z + 1.15, 'z', 16);
      P.cyl(safetyMat, 0.42, 0.42, 0.86, 0, 1.35, z + 1.15, 'z', 12);
    }
  }
}

/** Build under-slung trolley with sloped panoramic operator cab & rotating hoist sheaves. */
export function buildSTSTrolley(P, {liveryMat, whiteMat, steelMat, darkMat, safetyMat}) {
  const M = mats();
  P.ext(whiteMat, -1.96, 1.96, -1.35, -0.25, -2.4, 2.4, 0.18);
  for (const s of [-1, 1]) {
    P.ext(steelMat, s * 2.35 - 0.35, s * 2.35 + 0.35, -2.45, -1.45, -2.0, 2.0, 0.08);
    for (const wz of [-1.45, 1.45]) P.cyl(M.ink, 0.32, 0.32, 0.34, s * 2.35, -1.95, wz, 'x', 14);
    for (const sz of [-0.95, 0.95]) addSheave(P, steelMat, darkMat, s * 1.45, -1.65, sz, 0.34, 0.2);
  }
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
  P.add(liveryMat, gCab, -0.6, 0, 0);
  P.ext(steelMat, 0.65, 1.5, -3.0, -1.35, -1.6, 0.45, 0.06);
  addHandrailRun(P, safetyMat, 1.44, -1.55, 1.44, 0.4, -1.35);
  P.ext(steelMat, -1.15, -0.05, -2.55, -1.85, 0.48, 0.92, 0.05);
  const fg = new THREE.Matrix4().compose(V3(-0.6, -2.65, -2.42), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.30, 0, 0)), V3(1, 1, 1));
  P.put(M.glass, rb(2.15, 1.75, 0.1, 0.04), fg);
  P.ext(M.glass, -1.68, 0.48, -3.82, -3.65, -2.05, 0.25, 0.04);
  P.ext(M.glass, -1.86, -1.74, -3.35, -1.7, -2.15, 0.1, 0.04);
  P.ext(M.glass, 0.54, 0.68, -3.35, -1.7, -2.15, 0.1, 0.04);
  P.ext(M.glass, -1.5, 0.3, -3.2, -1.8, 0.38, 0.52, 0.04);
}
