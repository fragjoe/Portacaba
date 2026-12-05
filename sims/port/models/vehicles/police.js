// 1980s American full-size Highway Patrol police cruiser (Ford LTD Crown Victoria CHP "Black & White").
// Dimensions: 5.15 x 1.72 x 1.96 m (L x H x W), origin at ground center, facing +x, +z right side.
import * as THREE from 'three';
import {toyMat, SCALE_CLASS} from '../../core/style.js';
import {pick} from '../../core/scale.js';
import {tpl, roller, steerer, mats, extrude, rb, sphere, canvasTex, decalMat} from '../../core/parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const FONT = 'Inter, "Segoe UI", system-ui, sans-serif';

const L = 5.15;
const W = 1.96;
const HW = 0.91;
const R = 0.35;
const TYRE_W = 0.23;
const X_REAR = -1.4;
const X_FRONT = 1.48;
const TRACK_Z = 0.79;
const CABIN_TILT = Math.atan((0.89 * (0.99 - 0.85)) / 0.5); // ~0.244 rad

function policeMats() {
  return {
    ...mats(),
    blackBody: toyMat('#23262d', {paint: true, rough: 0.42}),
    whiteBody: toyMat('#f1f4f9', {paint: true, rough: 0.4}),
    chrome: toyMat('#d8dfe9', {rough: 0.22, metal: 0.68}),
    trimBlack: toyMat('#181b20', {rough: 0.68}),
    rimLip: toyMat('#383d47', {rough: 0.42, metal: 0.38}),
    steelDisc: toyMat('#1a1d22', {rough: 0.65, metal: 0.15}),
    amber: toyMat('#eb8921', {rough: 0.34, emissive: '#5a2800'}),
    redLens: toyMat('#d9262e', {rough: 0.15, opacity: 0.78, emissive: '#7a0c12'}),
    blueLens: toyMat('#2358e6', {rough: 0.15, opacity: 0.78, emissive: '#0d2b80'}),
  };
}

function makeSlopedProfile(x0, x1, yBot, yTop0, yTop1, arches, b = 0.025) {
  const s = new THREE.Shape();
  const xa = x0 + b;
  const xb = x1 - b;
  const ya = yBot + b;
  s.moveTo(xa, ya);
  for (const [ax, cy, r0] of [...arches].sort((a, c) => a[0] - c[0])) {
    const r = r0 + b;
    const ang = Math.asin(clamp((ya - cy) / r, -1, 1));
    s.lineTo(ax - r * Math.cos(ang), ya);
    s.absarc(ax, cy, r, PI - ang, ang, true);
  }
  s.lineTo(xb, ya);
  s.lineTo(xb, yTop1 - b);
  s.lineTo(xa, yTop0 - b);
  s.closePath();
  return s;
}

function makeTrapGlass(pts, depth = 0.03, b = 0.008) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0] + b, pts[0][1] + b);
  s.lineTo(pts[1][0] - b, pts[1][1] + b);
  s.lineTo(pts[2][0] - b, pts[2][1] - b);
  s.lineTo(pts[3][0] + b, pts[3][1] - b);
  s.closePath();
  return s;
}

function makeCabinGeo() {
  const b = 0.04;
  const g = extrude(
    'police-cabin-v2',
    () => {
      const s = new THREE.Shape();
      s.moveTo(-1.38 + b, 1.02 + b);
      s.lineTo(0.88 - b, 1.02 + b);
      s.lineTo(0.38 - b, 1.52 - b);
      s.lineTo(-0.88 + b, 1.52 - b);
      s.closePath();
      return s;
    },
    HW * 2 - 0.04,
    b,
  ).clone();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = clamp((pos.getY(i) - 1.02) / 0.5, 0, 1);
    pos.setZ(i, pos.getZ(i) * lerp(0.99, 0.85, t));
  }
  g.computeVertexNormals();
  return g;
}

const grilleTex = () =>
  canvasTex('police-grille-v2', 256, 96, (g, w, h) => {
    g.fillStyle = '#12151a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#cfd6e2';
    g.lineWidth = 4;
    for (let i = 1; i < 8; i++) {
      g.beginPath();
      g.moveTo((w * i) / 8, 2);
      g.lineTo((w * i) / 8, h - 2);
      g.stroke();
    }
    for (let j = 1; j < 4; j++) {
      g.beginPath();
      g.moveTo(2, (h * j) / 4);
      g.lineTo(w - 2, (h * j) / 4);
      g.stroke();
    }
  });

const speakerTex = () =>
  canvasTex('police-speaker-v2', 128, 64, (g, w, h) => {
    g.fillStyle = '#c2cad6';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1e222a';
    g.lineWidth = 5;
    for (let i = -2; i < 10; i++) {
      g.beginPath();
      g.moveTo(i * 15, h - 8);
      g.lineTo(i * 15 + 16, 8);
      g.stroke();
    }
  });

const plateTex = (unit) =>
  canvasTex(`police-plate|${unit}`, 192, 96, (g, w, h) => {
    g.fillStyle = '#f5f6f8';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1f2942';
    g.lineWidth = 5;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#c42b2b';
    g.font = `italic 700 20px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('California', w / 2, 26);
    g.fillStyle = '#1b2b52';
    g.font = `800 34px ${FONT}`;
    g.fillText(`CHP ${unit}`, w / 2, 70);
  });

const shieldTex = () =>
  canvasTex('police-shield-v2', 256, 256, (g, w, h) => {
    const cx = w / 2;
    const cy = h * 0.6;
    const text = 'HIGHWAY PATROL';
    const arcR = 100;
    const span = 1.28;
    g.fillStyle = '#c8a656';
    g.font = `900 22px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = -PI / 2 - span / 2 + (span * i) / (text.length - 1);
      g.save();
      g.translate(cx + Math.cos(a) * arcR, cy + Math.sin(a) * arcR);
      g.rotate(a + PI / 2);
      g.fillText(text[i], 0, 0);
      g.restore();
    }
    g.beginPath();
    for (let i = 0; i < 14; i++) {
      const ang = (i * PI) / 7 - PI / 2;
      const rad = i % 2 === 0 ? 74 : 45;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = '#c8a656';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#6f5318';
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, 32, 0, PI * 2);
    g.fillStyle = '#1f3f7a';
    g.fill();
    g.lineWidth = 3.5;
    g.strokeStyle = '#f4f6fa';
    g.stroke();
    g.fillStyle = '#f4f6fa';
    g.font = `900 17px ${FONT}`;
    g.fillText('CHP', cx, cy + 1);
  });

const decalTextTex = (key, w, h, text, color, size) =>
  canvasTex(key, w, h, (g) => {
    g.fillStyle = color;
    g.font = `900 ${size}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2);
  });

function policeBodyAndCabin(P, M) {
  P.ext(M.chassis, -2.26, 2.26, 0.2, 0.34, -0.74, 0.74, 0.04);
  // Seamless two-tone lower body (shared 0.025 bevel & flush HW*2 width)
  P.add(M.blackBody, extrude('p-front-v2', () => makeSlopedProfile(0.86, 2.46, 0.26, 1.03, 0.95, [[X_FRONT, R, R + 0.08]], 0.025), HW * 2, 0.025));
  P.add(M.blackBody, extrude('p-rear-v2', () => makeSlopedProfile(-2.46, -0.04, 0.26, 0.93, 1.015, [[X_REAR, R, R + 0.08]], 0.025), HW * 2, 0.025));
  P.add(M.whiteBody, extrude('p-doors-v2', () => makeSlopedProfile(-0.04, 0.86, 0.36, 1.015, 1.025, [], 0.025), HW * 2, 0.025));
  P.ext(M.blackBody, -0.06, 0.88, 0.26, 0.37, -HW, HW, 0.02);
  // Sloped raised center hood plateau + outer & center hood creases
  P.add(M.blackBody, extrude('p-hood-v2', () => makeSlopedProfile(0.86, 2.45, 0.94, 1.06, 0.98, [], 0.02), 0.92, 0.02));
  for (const z of [-0.46, 0, 0.46]) P.bar(M.trimBlack, [0.88, 1.06, z], [2.43, 0.98, z], 0.008);
  // Rear quarter peaks flanking sloped trunk deck
  P.pair(M.blackBody, -2.45, -1.62, 0.92, 0.97, 0.62, HW - 0.015, 0.02);
  // Tapered white greenhouse cabin
  P.add(M.whiteBody, makeCabinGeo(), 0, 0, 0);
  // Windshield + rear window + chrome/black frames + third brake light + wipers
  P.add(M.glass, rb(0.04, 0.67, 1.42, 0.015), 0.63, 1.27, 0, 0, 0, 0.78);
  P.add(M.chrome, rb(0.05, 0.7, 1.46, 0.01), 0.62, 1.27, 0, 0, 0, 0.78);
  P.add(M.glass, rb(0.04, 0.65, 1.38, 0.015), -1.13, 1.27, 0, 0, 0, -0.78);
  P.add(M.chrome, rb(0.05, 0.68, 1.42, 0.01), -1.12, 1.27, 0, 0, 0, -0.78);
  P.ext(M.redLens, -1.27, -1.21, 1.06, 1.12, -0.1, 0.1, 0.01);
  for (const z of [-0.26, 0.24]) P.bar(M.trimBlack, [0.86, 1.035, z - 0.18], [0.82, 1.06, z + 0.18], 0.014);
  // Trapezoidal side windows + thin pillars + moldings
  const fGlass = extrude('p-fglass-v2', () => makeTrapGlass([[-0.02, -0.2], [0.75, -0.2], [0.35, 0.2], [-0.02, 0.2]]), 0.03, 0.008);
  const rGlass = extrude('p-rglass-v2', () => makeTrapGlass([[-1.08, -0.2], [-0.1, -0.2], [-0.1, 0.2], [-0.84, 0.2]]), 0.03, 0.008);
  for (const s of [-1, 1]) {
    const tilt = -s * CABIN_TILT;
    P.add(M.glass, fGlass, 0, 1.275, s * 0.818, tilt, 0, 0);
    P.add(M.glass, rGlass, 0, 1.275, s * 0.818, tilt, 0, 0);
    P.add(M.trimBlack, rb(0.028, 0.4, 0.035, 0.005), -0.76, 1.275, s * 0.82, tilt, 0, 0);
    P.ext(M.chrome, -1.1, 0.78, 1.03, 1.055, s * 0.875 - 0.012, s * 0.875 + 0.012, 0.006);
    P.ext(M.chrome, -0.86, 0.36, 1.485, 1.51, s * 0.758 - 0.012, s * 0.758 + 0.012, 0.006);
  }
}

function policeFrontAndPushBar(P, M, unit) {
  // Protruding V-peaked chrome grille + vertical center bar + egg-crate mesh
  P.ext(M.chrome, 2.44, 2.52, 0.62, 0.93, -0.46, 0.46, 0.02);
  P.ext(M.chrome, 2.44, 2.54, 0.88, 0.96, -0.47, 0.47, 0.02);
  P.ext(M.chrome, 2.51, 2.55, 0.62, 0.95, -0.02, 0.02, 0.008);
  P.print(decalMat(grilleTex(), {opaque: true}), 0.84, 0.23, 2.525, 0.755, 0, PI / 2);
  // Recessed quad-headlight buckets, amber turn bars, corner markers
  for (const s of [-1, 1]) {
    P.ext(M.trimBlack, 2.39, 2.465, 0.7, 0.91, s * 0.67 - 0.2, s * 0.67 + 0.2, 0.012);
    P.ext(M.chrome, 2.45, 2.47, 0.9, 0.925, s * 0.67 - 0.2, s * 0.67 + 0.2, 0.006);
    P.ext(M.lamp, 2.41, 2.445, 0.72, 0.88, s * 0.56 - 0.075, s * 0.56 + 0.075, 0.01);
    P.ext(M.lamp, 2.41, 2.445, 0.72, 0.88, s * 0.76 - 0.075, s * 0.76 + 0.075, 0.01);
    P.ext(M.amber, 2.42, 2.465, 0.61, 0.68, s * 0.67 - 0.17, s * 0.67 + 0.17, 0.01);
    P.ext(M.amber, 2.36, 2.465, 0.61, 0.91, s * HW - 0.02, s * HW + 0.014, 0.01);
  }
  // Chrome front bumper + bumperettes + offset California plate
  P.ext(M.chrome, 2.42, 2.56, 0.39, 0.56, -0.92, 0.92, 0.028);
  P.ext(M.trimBlack, 2.54, 2.575, 0.45, 0.5, -0.9, 0.9, 0.008);
  P.ext(M.chassis, 2.36, 2.48, 0.28, 0.39, -0.84, 0.84, 0.02);
  P.pair(M.rubber, 2.54, 2.59, 0.38, 0.6, 0.47, 0.53, 0.012);
  P.ext(M.trimBlack, 2.54, 2.565, 0.29, 0.43, -0.76, -0.52, 0.008);
  P.print(decalMat(plateTex(unit), {opaque: true}), 0.23, 0.115, 2.568, 0.36, -0.64, PI / 2);
  // Thin-blade push-bar uprights + rubber pads + U-loop under-frame brackets + siren
  for (const s of [-1, 1]) {
    P.ext(M.trimBlack, 2.56, 2.64, 0.2, 0.97, s * 0.32 - 0.018, s * 0.32 + 0.018, 0.008);
    P.ext(M.rubber, 2.63, 2.655, 0.4, 0.93, s * 0.32 - 0.015, s * 0.32 + 0.015, 0.006);
    P.bar(M.trimBlack, [2.6, 0.21, s * 0.32], [2.16, 0.24, s * 0.32], 0.032);
    P.bar(M.trimBlack, [2.16, 0.24, s * 0.32], [2.16, 0.38, s * 0.32], 0.032);
  }
  P.ext(M.trimBlack, 2.57, 2.62, 0.47, 0.53, -0.32, 0.32, 0.01);
  P.ext(M.trimBlack, 2.57, 2.62, 0.74, 0.8, -0.32, 0.32, 0.01);
  P.cyl(M.trimBlack, 0.06, 0.036, 0.09, 2.54, 0.63, -0.41, 'x', 16);
}

function policeSidesAndMirrors(P, M, unit) {
  const shield = decalMat(shieldTex());
  const unitTex = decalMat(decalTextTex(`u-${unit}`, 192, 96, unit, '#f4f6fa', 64));
  const unitLabel = decalMat(decalTextTex('p-teu-v2', 512, 64, 'TRAFFIC ENFORCEMENT UNIT', '#c8a656', 30));
  const call911 = decalMat(decalTextTex('p-911-v2', 192, 96, '911', '#c8a656', 62));
  const archGeo = new THREE.TorusGeometry(R + 0.085, 0.013, 6, 20, PI);

  for (const s of [-1, 1]) {
    const zSurf = s * (HW + 0.005);
    const ry = s > 0 ? 0 : PI;
    // Door shut-lines + upper shoulder character line + mid-body rub strip
    for (const x of [0.85, -0.04, -0.86]) P.ext(M.trimBlack, x - 0.004, x + 0.004, 0.36, 1.02, s * HW - 0.004, s * HW + 0.004, 0.002);
    P.bar(M.trimBlack, [-2.42, 0.91, s * (HW + 0.002)], [2.42, 0.94, s * (HW + 0.002)], 0.008);
    for (const [xa, xb] of [[-2.44, -1.86], [-0.94, 1.02], [1.94, 2.44]]) {
      P.ext(M.chrome, xa, xb, 0.535, 0.585, s * HW - 0.005, s * HW + 0.01, 0.005);
      P.ext(M.trimBlack, xa, xb, 0.548, 0.572, s * HW, s * HW + 0.014, 0.004);
    }
    // Chrome wheel-arch lip moldings
    for (const ax of [X_REAR, X_FRONT]) P.add(M.chrome, archGeo, ax, R, s * (HW - 0.004));
    // Chrome door handles + lock cylinders + mirrors
    P.ext(M.chrome, 0.06, 0.18, 0.89, 0.92, s * HW - 0.01, s * HW + 0.018, 0.006);
    P.ext(M.chrome, -0.78, -0.66, 0.89, 0.92, s * HW - 0.01, s * HW + 0.018, 0.006);
    P.cyl(M.chrome, 0.016, 0.016, 0.02, 0.02, 0.84, s * (HW + 0.005), 'z', 10);
    P.rod(M.chrome, [0.64, 1.03, s * 0.86], [0.64, 1.08, s * 0.97], 0.014, 8);
    P.ext(M.chrome, 0.6, 0.68, 1.04, 1.13, s * 0.97 - 0.06, s * 0.97 + 0.06, 0.014);
    P.ext(M.trimBlack, 0.59, 0.61, 1.05, 1.12, s * 0.97 - 0.05, s * 0.97 + 0.05, 0.005);
    // Printed side markings
    P.print(shield, 0.5, 0.5, 0.41, 0.73, zSurf, ry);
    P.print(unitTex, 0.34, 0.17, 1.96, 0.74, zSurf, ry);
    P.print(unitLabel, 1.08, 0.135, -1.55, 0.88, zSurf, ry);
    P.print(call911, 0.36, 0.18, -2.06, 0.68, zSurf, ry);
  }
  // Driver-side (-z) A-pillar spotlight + radio whip antenna
  P.rod(M.chrome, [0.74, 1.08, -0.82], [0.74, 1.14, -0.91], 0.016, 10);
  P.cyl(M.chrome, 0.08, 0.052, 0.11, 0.74, 1.15, -0.94, 'x', 16);
  P.cyl(M.lamp, 0.07, 0.07, 0.02, 0.8, 1.15, -0.94, 'x', 16);
  P.cyl(M.trimBlack, 0.008, 0.011, 0.62, 0.86, 1.34, -0.84, 'y', 8);
}

function policeRearAndTrunk(P, M, unit) {
  for (const s of [-1, 1]) {
    P.ext(M.trimBlack, -2.47, -2.42, 0.59, 0.92, s * 0.77 - 0.08, s * 0.77 + 0.08, 0.01);
    for (let k = 0; k < 4; k++) {
      const y0 = 0.67 + k * 0.06;
      P.ext(M.redLens, -2.482, -2.45, y0, y0 + 0.045, s * 0.77 - 0.068, s * 0.77 + 0.068, 0.006);
    }
    P.ext(M.lamp, -2.482, -2.45, 0.6, 0.655, s * 0.77 - 0.068, s * 0.77 + 0.068, 0.006);
    P.ext(M.amber, -2.44, -2.33, 0.63, 0.78, s * HW - 0.02, s * HW + 0.014, 0.008);
  }
  P.ext(M.trimBlack, -2.47, -2.42, 0.64, 0.85, -0.24, 0.24, 0.012);
  P.print(decalMat(plateTex(unit), {opaque: true}), 0.36, 0.17, -2.474, 0.745, 0, -PI / 2);
  P.cyl(M.chrome, 0.016, 0.016, 0.02, -2.465, 0.59, 0, 'x', 10);
  P.ext(M.chrome, -2.56, -2.42, 0.37, 0.54, -0.92, 0.92, 0.028);
  P.pair(M.rubber, -2.58, -2.52, 0.35, 0.57, 0.45, 0.51, 0.012);
  const rearUnit = decalMat(decalTextTex(`ru-${unit}`, 192, 96, unit, '#f4f6fa', 64));
  const trunkText = decalMat(decalTextTex('p-trunk-v2', 512, 96, 'HIGHWAY PATROL', '#c8a656', 46));
  P.print(rearUnit, 0.32, 0.16, -2.466, 0.75, -0.48, -PI / 2);
  P.add(trunkText, new THREE.PlaneGeometry(1.32, 0.24), -2.18, 0.955, 0, -PI / 2, 0, -PI / 2);
}

function policeLightbar(P, M) {
  // Thin A-frame gutter brackets + horizontal mounting rail
  for (const s of [-1, 1]) {
    P.rod(M.trimBlack, [-0.16, 1.5, s * 0.69], [-0.16, 1.58, s * 0.62], 0.012, 8);
    P.rod(M.trimBlack, [0.02, 1.5, s * 0.69], [0.02, 1.58, s * 0.62], 0.012, 8);
    P.ext(M.chrome, -0.2, 0.06, 1.575, 1.6, s * 0.62 - 0.015, s * 0.62 + 0.015, 0.005);
  }
  // Chrome base tray + tapered brushed-silver speaker housing
  P.ext(M.chrome, -0.2, 0.06, 1.58, 1.605, -0.75, 0.75, 0.012);
  P.ext(M.chrome, -0.19, 0.05, 1.6, 1.71, -0.21, 0.21, 0.02);
  const spk = decalMat(speakerTex(), {opaque: true});
  P.print(spk, 0.36, 0.095, 0.053, 1.655, 0, PI / 2);
  P.print(spk, 0.36, 0.095, -0.193, 1.655, 0, -PI / 2);
  // Internal chrome rotary reflector pods inside translucent red & blue domes
  for (const s of [-1, 1]) {
    for (const zOff of [0.34, 0.61]) P.cyl(M.chrome, 0.038, 0.044, 0.075, -0.07, 1.65, s * zOff, 'y', 12);
  }
  P.pair(M.redLens, -0.185, 0.045, 1.605, 1.705, 0.21, 0.47, 0.022);
  P.pair(M.blueLens, -0.185, 0.045, 1.605, 1.705, 0.47, 0.74, 0.022);
  P.pair(M.chrome, -0.18, 0.04, 1.605, 1.7, 0.735, 0.755, 0.012);
}

function makePoliceWheel(r, w, M) {
  const wh = new THREE.Group();
  tpl(`police-wheel-v2|${r}|${w}`, (P) => {
    const ri = r * 0.54;
    const hw = w / 2;
    const c = Math.min(hw * 0.78, (r - ri) * 0.62);
    const pts = [new THREE.Vector2(ri, -hw * 0.84), new THREE.Vector2((ri + r - c) / 2, -hw)];
    for (let i = 0; i <= 7; i++) {
      const a = -PI / 2 + (PI / 2) * (i / 7);
      pts.push(new THREE.Vector2(r - c + c * Math.cos(a), -hw + c + c * Math.sin(a)));
    }
    for (let i = 0; i <= 7; i++) {
      const a = (PI / 2) * (i / 7);
      pts.push(new THREE.Vector2(r - c + c * Math.cos(a), hw - c + c * Math.sin(a)));
    }
    pts.push(new THREE.Vector2((ri + r - c) / 2, hw), new THREE.Vector2(ri, hw * 0.84));
    const tyre = new THREE.LatheGeometry(pts, 40);
    tyre.rotateX(PI / 2);
    P.add(M.tyre, tyre);
    // Stepped dark-gunmetal outer rim lip + recessed matte-black slotted center disc
    P.cyl(M.rimLip, ri + 0.005, ri + 0.005, w * 0.82, 0, 0, 0, 'z', 32);
    P.cyl(M.steelDisc, ri * 0.84, ri * 0.84, w * 0.72, 0, 0, 0, 'z', 28);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * PI * 2;
      P.cyl(M.trimBlack, ri * 0.095, ri * 0.095, w * 0.76, Math.cos(a) * ri * 0.7, Math.sin(a) * ri * 0.7, 0, 'z', 8);
    }
    // Flatter, smaller brushed-chrome dog-dish cap + 5 tiny chrome lug nuts
    P.cyl(M.chrome, ri * 0.36, ri * 0.38, w * 0.82, 0, 0, 0, 'z', 24);
    P.add(M.chrome, sphere(ri * 0.3), 0, 0, 0, 0, 0, 0, 1, 1, 0.32);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * PI * 2;
      P.cyl(M.chrome, ri * 0.048, ri * 0.048, w * 0.85, Math.cos(a) * ri * 0.48, Math.sin(a) * ri * 0.48, 0, 'z', 8);
    }
  }, wh);
  wh.userData.r = r;
  return wh;
}

/**
 * Toy-scale 1980s American full-size Highway Patrol police cruiser (5.15 x 1.72 x 1.96 m).
 * Origin at ground center (y = 0), facing +x (nose forward, +z right/passenger side). @scale real: built at real
 * size; `scale` defaults to 1 (the legacy 1.35x terminal class on a page that called useLegacyScale()).
 * @returns {{group: THREE.Group, roll: (d: number) => void, setSteer: (a: number) => void, length: number, width: number}}
 */
export function buildToyPoliceCruiser({unit = '479', scale = pick(1, SCALE_CLASS.terminal.k)} = {}) {
  const M = policeMats();
  const group = new THREE.Group();
  tpl(`police-cruiser-v2|${unit}`, (P) => {
    policeBodyAndCabin(P, M);
    policeFrontAndPushBar(P, M, unit);
    policeSidesAndMirrors(P, M, unit);
    policeRearAndTrunk(P, M, unit);
    policeLightbar(P, M);
  }, group);

  const wheels = [];
  const steer = [];
  for (const [x, isFront] of [[X_REAR, false], [X_FRONT, true]]) {
    for (const sz of [-1, 1]) {
      const wh = makePoliceWheel(R, TYRE_W, M);
      if (isFront) {
        const pivot = new THREE.Group();
        pivot.position.set(x, R, sz * TRACK_Z);
        pivot.add(wh);
        group.add(pivot);
        steer.push(pivot);
      } else {
        wh.position.set(x, R, sz * TRACK_Z);
        group.add(wh);
      }
      wheels.push(wh);
    }
  }
  group.scale.setScalar(scale);
  const spin = roller(wheels);
  return {group, roll: (d) => spin(d / scale), setSteer: steerer(steer), length: L * scale, width: W * scale};
}
