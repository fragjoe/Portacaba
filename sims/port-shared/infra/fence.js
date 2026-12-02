// Industrial ISPS perimeter security fence with precast concrete curb base, dark steel posts/rails, weld-mesh grid & angled barbed-wire overhang.
// Dimensions: length (default 30 m) x height (default 2.6 m, ~3.05 m w/ overhang). Origin: bottom center (y = 0), span along +-x, overhang facing +z.
import * as THREE from 'three';
import {toyMat} from '../../airport-shared/style.js';
import {tpl, rb, canvasTex, decalMat} from '../../airport-shared/gse.js';

let MESH_MAT = null;
let SIGN_MAT = null;

function fenceMaterials() {
  if (!MESH_MAT) {
    const tex = canvasTex('port-ind-fence-mesh', 256, 256, (g, cw, ch) => {
      g.clearRect(0, 0, cw, ch);
      g.strokeStyle = '#363d47';
      g.lineWidth = 7;
      // Crisp industrial diamond / chain-link grid tileable on a 256x256 square
      const step = 32;
      for (let d = -cw; d <= cw * 2; d += step) {
        g.beginPath();
        g.moveTo(d, 0);
        g.lineTo(d + ch, ch);
        g.stroke();
        g.beginPath();
        g.moveTo(d, 0);
        g.lineTo(d - ch, ch);
        g.stroke();
      }
      g.strokeStyle = 'rgba(72, 82, 96, 0.55)';
      g.lineWidth = 4;
      for (let y = 0; y <= ch; y += step * 2) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(cw, y);
        g.stroke();
      }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    MESH_MAT = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.35,
      transparent: false,
      side: THREE.DoubleSide,
      roughness: 0.55,
      metalness: 0.45,
    });
  }
  if (!SIGN_MAT) {
    const signTex = canvasTex('port-ind-fence-sign', 128, 96, (g, cw, ch) => {
      g.fillStyle = '#e7edf4';
      g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#252a32';
      g.lineWidth = 6;
      g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = '#d49b27';
      g.fillRect(8, 8, cw - 16, 28);
      g.fillStyle = '#1b1f26';
      g.font = 'bold 16px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('ISPS AREA', cw / 2, 22);
      g.fillRect(18, 48, cw - 36, 10);
      g.fillRect(26, 66, cw - 52, 8);
    });
    SIGN_MAT = decalMat(signTex);
  }
  return {MESH_MAT, SIGN_MAT};
}

/**
 * Industrial port perimeter security fence segment seated on a precast concrete curb base.
 * Spans +-length/2 along X at y = 0 with outward 45-degree barbed-wire security arms facing +Z.
 * @param {{length?: number, height?: number, overhang?: boolean}} [options]
 * @returns {{group: THREE.Group, length: number, height: number}}
 */
export function buildToyIndustrialFence({length = 30, height = 2.6, overhang = true} = {}) {
  const group = new THREE.Group();
  const n = Math.max(1, Math.round(length / 3));
  const step = length / n;
  const kerbMat = toyMat('#9c9b95', {rough: 0.9});
  const steel = toyMat('#545d68', {rough: 0.52, metal: 0.42});
  const darkSteel = toyMat('#353b44', {rough: 0.48, metal: 0.5});
  const wireMat = toyMat('#7d8794', {rough: 0.45, metal: 0.55});
  const {MESH_MAT: meshMat, SIGN_MAT: signMat} = fenceMaterials();

  tpl(`indFence|${n}|${step.toFixed(3)}|${height}|${overhang ? 1 : 0}`, (P) => {
    const kerbH = 0.34;
    const postH = height;
    const bayH = postH - kerbH - 0.14;
    // Continuous beveled concrete plinth kerb + post footing collars
    P.ext(kerbMat, -length / 2 - 0.08, length / 2 + 0.08, 0, kerbH, -0.18, 0.18, 0.05);
    for (let k = 0; k <= n; k++) {
      const px = -length / 2 + k * step;
      P.ext(kerbMat, px - 0.18, px + 0.18, 0, kerbH + 0.04, -0.22, 0.22, 0.04);
      P.ext(darkSteel, px - 0.13, px + 0.13, kerbH + 0.02, kerbH + 0.09, -0.13, 0.13, 0.02);
      P.ext(steel, px - 0.085, px + 0.085, kerbH + 0.06, postH + 0.04, -0.085, 0.085, 0.03);
      if (overhang) {
        P.bar(steel, [px, postH - 0.04, 0], [px, postH + 0.46, 0.44], 0.058);
      }
    }
    // Horizontal bottom, mid & top structural rails
    for (const ry of [kerbH + 0.1, kerbH + (postH - kerbH) * 0.48, postH - 0.06]) {
      P.ext(steel, -length / 2 - 0.04, length / 2 + 0.04, ry - 0.055, ry + 0.055, -0.06, 0.06, 0.025);
    }
    // Diagonal tension braces on outer bays
    for (const bIdx of n > 1 ? [0, n - 1] : [0]) {
      const xA = -length / 2 + bIdx * step + 0.06;
      const xB = xA + step - 0.12;
      const [loX, hiX] = bIdx === 0 ? [xA, xB] : [xB, xA];
      P.bar(steel, [loX, kerbH + 0.12, 0], [hiX, postH - 0.08, 0], 0.045);
    }
    // 3 taut barbed/security wire strands along outward overhang arms
    if (overhang) {
      for (const f of [0.34, 0.66, 0.96]) {
        P.rod(wireMat, [-length / 2 - 0.04, postH - 0.04 + 0.5 * f, 0.44 * f], [length / 2 + 0.04, postH - 0.04 + 0.5 * f, 0.44 * f], 0.02, 6);
      }
    }
    // Wire weld-mesh / chain-link grid panels inside each bay + periodic ISPS sign plates
    const bayW = Math.max(0.4, step - 0.16);
    for (let k = 0; k < n; k++) {
      const bx = -length / 2 + (k + 0.5) * step;
      const geo = new THREE.PlaneGeometry(bayW, bayH);
      const uv = geo.attributes.uv;
      const uRep = bayW / 1.45;
      const vRep = bayH / 1.45;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, uv.getY(i) * vRep);
      P.add(meshMat, geo, bx, kerbH + 0.08 + bayH / 2, 0);
      if (k % 4 === 1) {
        const sy = kerbH + (postH - kerbH) * 0.52;
        P.ext(steel, bx - 0.34, bx + 0.34, sy - 0.25, sy + 0.25, 0.04, 0.08, 0.01);
        P.add(signMat, new THREE.PlaneGeometry(0.62, 0.46), bx, sy, 0.088);
      }
    }
  }, group);
  group.name = 'industrial-fence';
  return {group, length, height};
}
