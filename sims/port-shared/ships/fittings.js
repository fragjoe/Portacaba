import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {mats, rb, cylG} from '../../airport-shared/gse.js';
import {logoPlate} from '../logos.js';
import {hullBand, hullDeck, hullYAt} from './hull.js';
import {SHIP_COLORS} from './colors.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});
const SC = SHIP_COLORS;


/** a realistic marine bronze propeller along the X-axis with tapered hub cone and skewed, pitched foil blades */
export function addPropeller(P, brz, x, y, z, r, {blades = 4, pitch = 0.48} = {}) {
  if (r <= 0.05) return;
  P.cyl(brz, r * 0.19, r * 0.22, r * 0.36, x, y, z, 'x', 16);
  P.cyl(brz, r * 0.19, r * 0.025, r * 0.24, x - r * 0.29, y, z, 'x', 16);
  const sh = new THREE.Shape();
  sh.moveTo(r * 0.09, r * 0.13);
  sh.quadraticCurveTo(r * 0.24, r * 0.58, r * 0.03, r * 0.99);
  sh.quadraticCurveTo(-r * 0.16, r * 0.94, -r * 0.25, r * 0.56);
  sh.quadraticCurveTo(-r * 0.18, r * 0.28, -r * 0.1, r * 0.13);
  sh.closePath();
  const thick = r * 0.045;
  const bev = Math.min(r * 0.015, thick * 0.45);
  const blade = new THREE.ExtrudeGeometry(sh, {depth: thick, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2});
  blade.translate(0, 0, -thick * 0.5);
  blade.rotateY(pitch);
  for (let k = 0; k < blades; k++) {
    P.add(brz, blade, x, y, z, (k * 2 * PI) / blades + 0.35, 0, 0);
  }
}

/** a hydrofoil rudder extruded vertically from y0 to y1 (optional fixed horn or rudder stock into hull) */
export function addRudder(P, mat, x, y0, y1, z, chord, thick, {horn = false, hornTop = y1 + 0.3, stockTop = null} = {}) {
  const h = Math.max(0.2, y1 - y0);
  const bev = Math.min(0.08, thick * 0.18, h * 0.06);
  const foil = (c, t, height) => {
    const sh = new THREE.Shape();
    sh.moveTo(c * 0.44, 0);
    sh.quadraticCurveTo(c * 0.4, t * 0.5, c * 0.1, t * 0.5);
    sh.lineTo(-c * 0.56, t * 0.12);
    sh.lineTo(-c * 0.56, -t * 0.12);
    sh.lineTo(c * 0.1, -t * 0.5);
    sh.quadraticCurveTo(c * 0.4, -t * 0.5, c * 0.44, 0);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: Math.max(0.15, height - bev * 2), bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2});
    g.rotateX(-PI / 2);
    return g;
  };
  P.add(mat, foil(chord, thick, h), x, y0 + bev, z);
  if (horn && hornTop > y1 - 0.1) {
    const hornY0 = lerp(y0, y1, 0.52);
    const hornH = hornTop - hornY0;
    P.add(mat, foil(chord * 0.46, thick * 1.06, hornH), x + chord * 0.24, hornY0 + bev, z);
  } else if (stockTop !== null && stockTop > y1 - 0.05) {
    const sh = stockTop - y1 + 0.2;
    P.cyl(mat, thick * 0.34, thick * 0.34, sh, x + chord * 0.12, y1 + sh * 0.5 - 0.1, z, 'y', 12);
  }
}

/** centerline stern skeg, shafting/bossing, propeller(s) and hydrofoil rudder(s) under the stern */
export function addSternGear(P, H, {red, prop = 1, twin = false, blades = 4, skeg = true}) {
  if (prop <= 0) return;
  const brz = toyMat(SC.bronze, {rough: 0.35, metal: 0.4});
  const shaftMat = toyMat('#6c768e', {rough: 0.45, metal: 0.35});
  const rx = H.xa + Math.max(H.L * 0.02, H.B * 0.08);
  const chord = clamp(H.L * 0.022, 0.85, 4.4);
  const thick = clamp(H.B * 0.028, 0.16, 0.85);

  if (!twin) {
    const px = rx + Math.max(chord * 1.05, H.L * 0.024);
    const ybProp = hullYAt(H, px, 0);
    const ybRud = hullYAt(H, rx, 0);
    const clearTop = Math.min(H.bottom(px), ybProp) - Math.max(0.2, H.T * 0.05);
    const avail = Math.max(0.6, clearTop - (-H.T + 0.15));
    const pr = Math.min(avail * 0.47, H.T * 0.34) * prop;
    const py = -H.T + Math.max(0.25, H.T * 0.04) + pr;

    if (skeg) {
      const xStart = H.xsb + 0.5;
      const xEnd = px + pr * 0.36;
      if (xStart > xEnd + 0.6) {
        const skegW = clamp(H.B * 0.032, 0.22, 0.95);
        const bev = Math.min(0.14, skegW * 0.28);
        const sh = new THREE.Shape();
        const keelPts = [];
        for (const xs0 of H.xs) {
          if (xs0 > xStart + 1 || xs0 < H.xa) continue;
          const yb0 = H.bottom(xs0);
          const xm = H.mx(xs0, yb0);
          if (xm <= xStart && xm >= xEnd) keelPts.push([xm, yb0 + 0.55]);
        }
        keelPts.sort((a, b) => b[0] - a[0]);
        sh.moveTo(xStart, H.bottom(xStart) + 0.55);
        for (const [kx, ky] of keelPts) sh.lineTo(kx, ky);
        const yEndHull = hullYAt(H, xEnd, 0);
        sh.lineTo(xEnd, Math.max(py + pr * 0.15, yEndHull + 0.45));
        sh.lineTo(xEnd, py - pr * 0.18);
        sh.lineTo(lerp(xStart, xEnd, 0.42), -H.T + 0.04);
        sh.lineTo(xStart, -H.T + 0.04);
        sh.closePath();
        const sg = new THREE.ExtrudeGeometry(sh, {depth: skegW, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2});
        sg.translate(0, 0, -skegW * 0.5);
        P.add(red, sg, 0, 0, 0);
      }
    }
    const bossLen = Math.max(pr * 0.85, H.L * 0.015);
    P.cyl(red, pr * 0.28, pr * 0.21, bossLen, px + pr * 0.16 + bossLen * 0.5, py, 0, 'x', 14);
    addPropeller(P, brz, px, py, 0, pr, {blades});
    addRudder(P, red, rx, -H.T + 0.14, Math.max(-H.T + 1.0, ybRud - 0.05), 0, chord, thick, {horn: true, hornTop: ybRud + 0.45});
    return;
  }

  // twin-screw configuration (cruise ship, ro-pax ferry, pilot boat)
  const pz = Math.min(H.B * 0.17, Math.max(0.5, H.w(rx, 0) * 0.52));
  const px = rx + Math.max(chord * 1.1, H.L * 0.026);
  if (skeg) {
    const xStart = H.xsb + 0.5;
    const xEnd = rx + chord * 0.4;
    if (xStart > xEnd + 0.8) {
      const skegW = clamp(H.B * 0.03, 0.16, 0.85);
      const bev = Math.min(0.12, skegW * 0.25);
      const sh = new THREE.Shape();
      const nPts = 14;
      sh.moveTo(xStart, H.bottom(xStart) + 0.28);
      for (let i = 1; i <= nPts; i++) {
        const xx = lerp(xStart, xEnd, i / nPts);
        sh.lineTo(xx, H.bottom(xx) + 0.35);
      }
      sh.lineTo(xEnd, lerp(-H.T, H.bottom(xEnd), 0.32));
      sh.lineTo(lerp(xStart, xEnd, 0.5), -H.T + 0.06);
      sh.lineTo(xStart, -H.T + 0.06);
      sh.closePath();
      const sg = new THREE.ExtrudeGeometry(sh, {depth: skegW, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2});
      sg.translate(0, 0, -skegW * 0.5);
      P.add(red, sg, 0, 0, 0);
    }
  }
  const yHullProp = hullYAt(H, px, pz);
  const yHullRud = hullYAt(H, rx, pz);
  const avail = Math.max(0.5, yHullProp - Math.max(0.14, H.T * 0.05) - (-H.T + 0.12));
  const pr = Math.min(avail * 0.45, H.T * 0.32) * prop;
  const py = Math.min(yHullProp - Math.max(0.14, H.T * 0.05) - pr, -H.T + 0.12 + pr + avail * 0.08);
  const shaftR = clamp(pr * 0.14, 0.06, 0.35);
  const strutR = clamp(pr * 0.09, 0.04, 0.22);
  const shaftLen = Math.max(pr * 2.4, H.L * 0.048);
  const inX = px + shaftLen;
  const inY = Math.max(py + pr * 0.3, hullYAt(H, inX, pz * 0.72) + 0.28);

  for (const sd of [-1, 1]) {
    const z = sd * pz;
    // angled propeller shaft + hull bossing + V-bracket (A-bracket) struts
    P.rod(shaftMat, [px + pr * 0.12, py, z], [inX, inY, sd * pz * 0.72], shaftR, 12);
    const bossX = lerp(px, inX, 0.65);
    const bossY = lerp(py, inY, 0.65);
    const bossZ = lerp(z, sd * pz * 0.72, 0.65);
    P.rod(red, [bossX, bossY, bossZ], [inX, inY, sd * pz * 0.72], shaftR * 1.7, 12);
    const bx = px + pr * 0.32;
    const by = lerp(py, inY, 0.1);
    const bz = lerp(z, sd * pz * 0.72, 0.1);
    for (const dz of [-pr * 0.55, pr * 0.55]) {
      const sz = clamp(Math.abs(bz + dz), 0.1, H.w(bx, yHullProp) - 0.15) * sd;
      const sy = hullYAt(H, bx, sz) + 0.25;
      P.rod(shaftMat, [bx, by, bz], [bx, sy, sz], strutR, 10);
    }
    addPropeller(P, brz, px, py, z, pr, {blades});
    const rTop = Math.max(py + pr * 0.45, yHullRud - 0.04);
    const rBot = Math.max(-H.T + 0.14, py - pr * 0.92);
    addRudder(P, red, rx, rBot, rTop, z, chord * 0.85, thick * 0.85, {stockTop: yHullRud + 0.35});
  }
}

/** tapered red antifouling bilge keels lofted flush along both lower bilge turns to damp rolling */
export function addBilgeKeels(P, H, red) {
  const r = H.bilgeR ?? 0;
  const kLen = H.xb - H.xsb;
  if (r <= 0.15 || kLen < 12) return;
  const kx0 = H.xsb + H.L * 0.04;
  const kx1 = H.xb + H.L * 0.04;
  if (kx1 - kx0 < 10) return;
  const dr = (H.deadrise ?? 0) * H.T;
  const theta = 1.04; // ~60 deg from keel bottom (~30 deg below side horizontal) matching ship bilge turn
  const yRoot = -H.T + dr + r * (1 - Math.cos(theta));
  const finW = clamp(H.B * 0.032, 0.45, 1.15);
  const embed = 0.28;
  const thRoot = clamp(H.B * 0.009, 0.14, 0.28);
  const thTip = thRoot * 0.45;
  const N = 22;
  const ny = -Math.cos(theta);
  const nz = Math.sin(theta);
  const ty = Math.sin(theta);
  const tz = Math.cos(theta);
  const buildSide = (sd) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = lerp(kx0, kx1, t);
      const zS = sd * H.w(x, yRoot);
      const env = smooth(clamp(t / 0.14, 0, 1)) * smooth(clamp((1 - t) / 0.14, 0, 1));
      const wOut = -embed + (finW + embed) * env;
      const hR = thRoot * (0.45 + 0.55 * env);
      const hT = thTip * (0.35 + 0.65 * env);
      const rx = x;
      const ry = yRoot - ny * embed;
      const rz = zS - sd * nz * embed;
      const tx = x;
      const tipY = yRoot + ny * wOut;
      const tipZ = zS + sd * nz * wOut;
      pos.push(
        rx, ry + ty * hR, rz + sd * tz * hR,
        tx, tipY + ty * hT, tipZ + sd * tz * hT,
        tx, tipY - ty * hT, tipZ - sd * tz * hT,
        rx, ry - ty * hR, rz - sd * tz * hR
      );
    }
    for (let i = 0; i < N; i++) {
      const a = i * 4;
      const b = a + 4;
      for (let k = 0; k < 4; k++) {
        const k2 = (k + 1) % 4;
        if (sd > 0) idx.push(a + k, a + k2, b + k2, a + k, b + k2, b + k);
        else idx.push(a + k, b + k2, a + k2, a + k, b + k, b + k2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    P.add(red, g);
  };
  buildSide(-1);
  buildSide(1);
}

/** the hull's surface: skin in bands (antifouling, boot-top, topsides with an optional colour band), the deck, the
 *  bulbous bow, bilge keels, rudder and propeller. bands: [{to: y, color}] from the keel up, the last one runs to the deck. */
export function addHull(P, H, {bands, deck = SC.deckGrey, prop = 1, twin = false, blades = 4, skeg = true, bilgeKeel = Boolean(H.bulb), stemMinY = null, bowRail = true}) {
  let y0 = -H.T;
  bands.forEach((b, i) => {
    const last = i === bands.length - 1;
    const first = i === 0;
    const y1 = last ? H.F : b.to;
    const n = first ? (H.bulb ? 72 : 44) : last ? 12 : 2;
    const [g, tg] = hullBand(H, y0, y1, {n, bottom: first, top: last});
    P.add(paint(b.color, 0.55), g);
    P.add(paint(b.color, 0.55), tg);
    y0 = y1;
  });
  P.add(toyMat(deck, {rough: 0.85}), hullDeck(H));
  // a rounded rubbing rim along the deck edge
  const rimR = [];
  const rimL = [];
  for (const x0 of H.xs) {
    const x = H.mx(x0, H.deckY(x0));
    const yd = H.deckY(x);
    rimR.push(V3(x, yd - 0.05, H.wR(x, yd)));
    rimL.push(V3(x, yd - 0.05, -H.w(x, yd)));
  }
  const rimP = new THREE.CatmullRomCurve3([...rimR, ...rimL.slice(0, -1).reverse()]);
  P.add(paint(bands[bands.length - 1].color, 0.5), new THREE.TubeGeometry(rimP, 300, Math.min(0.35, H.B * 0.012), 6, false));
  const red = paint(bands[0].color, 0.55);
  if (bilgeKeel) addBilgeKeels(P, H, red);
  if (H.bulb) bowFittings(P, H, {top: bands[bands.length - 1].color, stemMinY, bowRail});
  addSternGear(P, H, {red, prop, twin, blades, skeg});
}

/** a point on the hull's starboard skin at (x, y) and the yaw that faces a flat part along its surface */
export function onHull(H, x, y) {
  const s = (H.w(x + 0.5, y) - H.w(x - 0.5, y)) / 1;
  return {z: H.w(x, y), yaw: -Math.atan(s)};
}

/** a mooring bollard: a pair of short posts on a flat base plate */
export function bollard(P, x, y, z, k = 1) {
  const iron = toyMat('#3c4a42', {rough: 0.55, metal: 0.25});
  P.ext(mats().ink, x - 0.5 * k, x + 0.5 * k, y, y + 0.15 * k, z - 0.5 * k, z + 0.5 * k, 0.05);
  for (const dx of [-0.3 * k, 0.3 * k]) P.cyl(iron, 0.22 * k, 0.22 * k, 0.75 * k, x + dx, y + 0.5 * k, z, 'y', 12);
}

/** a Panama / closed mooring chock (fairlead) mounted at the deck edge: elongated horizontal oval frame with a dark
 *  mooring opening and twin guide rollers, facing outward by ry (n = sin(ry), 0, cos(ry)) */
export function fairlead(P, x, y, z, ry, k = 1) {
  const M = mats();
  const housing = toyMat('#dce2f0', {rough: 0.5});
  const s = k * 0.9;
  const n = V3(Math.sin(ry), 0, Math.cos(ry));
  // horizontal oval collar + recessed dark chock opening
  P.add(housing, rb(1.45 * s, 0.62 * s, 0.32 * s, 0.22 * s), x, y, z, 0, ry, 0);
  const inner = V3(x, y, z).addScaledVector(n, 0.04 * s);
  P.add(M.ink, rb(0.92 * s, 0.34 * s, 0.34 * s, 0.14 * s), inner.x, inner.y, inner.z, 0, ry, 0);
  // twin vertical fairlead rollers flanking the throat
  const tg = V3(Math.cos(ry), 0, -Math.sin(ry));
  for (const sd of [-1, 1]) {
    const rp = V3(x, y, z).addScaledVector(tg, sd * 0.42 * s).addScaledVector(n, 0.06 * s);
    P.cyl(M.steel, 0.08 * s, 0.08 * s, 0.44 * s, rp.x, rp.y, rp.z, 'y', 10);
  }
}

/** what makes a ship's bow read finished: a recessed anchor pocket (bolster) each side with a dark steel stockless
 *  anchor stowed in it, deck-edge closed chocks (fairleads), a rail round the forecastle, draft marks & stem bar */
export function bowFittings(P, H, {top, stemMinY = null, bowRail = true}) {
  const M = mats();
  const k = clamp(H.B / 32, 0.45, 1.4); // fittings scale with the ship
  const anchorIron = toyMat('#4d586b', {rough: 0.4, metal: 0.55});
  const anchorSteel = toyMat('#68758b', {rough: 0.42, metal: 0.48});
  const bolster = paint(top, 0.5);
  const rim = paint(SC.white, 0.5);
  // prebuild sculpted stockless anchor parts (tapered shank & barbed spear-head fluke)
  const shankSh = new THREE.Shape();
  shankSh.moveTo(-0.14 * k, 1.05 * k);
  shankSh.lineTo(0.14 * k, 1.05 * k);
  shankSh.lineTo(0.24 * k, -1.1 * k);
  shankSh.lineTo(-0.24 * k, -1.1 * k);
  shankSh.closePath();
  const shankGeo = new THREE.ExtrudeGeometry(shankSh, {depth: 0.24 * k, bevelEnabled: true, bevelSize: 0.04 * k, bevelThickness: 0.04 * k, bevelSegments: 2});
  shankGeo.translate(0, 0, -0.12 * k);
  const flukeSh = new THREE.Shape();
  flukeSh.moveTo(-0.26 * k, -0.82 * k);
  flukeSh.lineTo(0.26 * k, -0.82 * k);
  flukeSh.lineTo(0.32 * k, 0.28 * k);
  flukeSh.lineTo(0.14 * k, 0.42 * k);
  flukeSh.lineTo(0, 1.08 * k);
  flukeSh.lineTo(-0.14 * k, 0.42 * k);
  flukeSh.lineTo(-0.32 * k, 0.28 * k);
  flukeSh.closePath();
  const flukeGeo = new THREE.ExtrudeGeometry(flukeSh, {depth: 0.16 * k, bevelEnabled: true, bevelSize: 0.035 * k, bevelThickness: 0.035 * k, bevelSegments: 2});
  flukeGeo.translate(0, 0, -0.08 * k);
  const hpRing = new THREE.TorusGeometry(0.28 * k, 0.085 * k, 8, 16);
  hpRing.rotateX(PI * 0.42);
  const linkFlat = new THREE.TorusGeometry(0.14 * k, 0.045 * k, 6, 12);
  const linkSide = linkFlat.clone();
  linkSide.rotateY(PI / 2);
  const eyePin = cylG(0.14 * k, 0.14 * k, 0.34 * k, 10);
  eyePin.rotateX(PI / 2);
  const trillBoss = cylG(0.22 * k, 0.22 * k, 0.34 * k, 12);
  trillBoss.rotateX(PI / 2);
  // --- the anchor pockets (bolsters) and sculpted dark forged steel stockless bower anchors
  const ax = H.xf - Math.max(5.5, H.L * 0.055);
  const ay = H.deckY(ax) - Math.max(1.9, H.F * 0.32);
  const {z: az, yaw} = onHull(H, ax, ay);
  for (const sd of [-1, 1]) {
    const ry = sd > 0 ? yaw : PI - yaw;
    const n = V3(Math.sin(ry), 0, Math.cos(ry)); // outward
    const tg = V3(Math.cos(ry), 0, -Math.sin(ry)); // along the hull, toward the bow on starboard
    const at = (lx, ly, ln) => V3(ax, ay, sd * az).addScaledVector(tg, sd * lx).addScaledVector(n, ln).add(V3(0, ly, 0));
    const tilt = -sd * 0.08;
    const p0 = at(0, 0.2 * k, 0.05);
    P.add(bolster, rb(2.6 * k, 3.2 * k, 0.4 * k, 0.22 * k), p0.x, p0.y, p0.z, 0, ry, tilt);
    const p1 = at(0, 0.22 * k, 0.14);
    P.add(M.ink, rb(2.05 * k, 2.55 * k, 0.34 * k, 0.18 * k), p1.x, p1.y, p1.z, 0, ry, tilt);
    const lip = at(0, -1.2 * k, 0.28);
    P.add(bolster, rb(2.7 * k, 0.38 * k, 0.45 * k, 0.1 * k), lip.x, lip.y, lip.z, 0, ry, tilt);
    // hawsepipe collar ring & 2 short heavy chain links into U-shackle at shank top eye
    const hp = at(0, 1.38 * k, 0.22);
    P.add(anchorSteel, hpRing, hp.x, hp.y, hp.z, 0, ry, tilt);
    for (let cl = 0; cl < 2; cl++) {
      const chP = at(0, (1.28 - cl * 0.2) * k, 0.34);
      P.add(anchorIron, cl % 2 ? linkSide : linkFlat, chP.x, chP.y, chP.z, 0, ry, tilt);
    }
    const shEye = at(0, 0.96 * k, 0.38);
    P.add(anchorIron, eyePin, shEye.x, shEye.y, shEye.z, 0, ry, tilt);
    // tapered forged shank, horizontal stock collar, trill boss, heavy curved crown & tripping palms
    const sh = at(0, -0.04 * k, 0.38);
    P.add(anchorIron, shankGeo, sh.x, sh.y, sh.z, 0, ry, tilt);
    const stockCol = at(0, 0.72 * k, 0.39);
    P.add(anchorSteel, rb(0.88 * k, 0.2 * k, 0.3 * k, 0.05 * k), stockCol.x, stockCol.y, stockCol.z, 0, ry, tilt);
    const cr = at(0, -0.96 * k, 0.44);
    P.add(anchorIron, rb(1.88 * k, 0.46 * k, 0.42 * k, 0.14 * k), cr.x, cr.y, cr.z, 0, ry, tilt);
    const trill = at(0, -0.88 * k, 0.56);
    P.add(anchorSteel, trillBoss, trill.x, trill.y, trill.z, 0, ry, tilt);
    for (const f of [-1, 1]) {
      const tp = at(f * 0.92 * k, -0.94 * k, 0.42);
      P.add(anchorSteel, rb(0.36 * k, 0.22 * k, 0.38 * k, 0.06 * k), tp.x, tp.y, tp.z, 0, ry, tilt);
      const fl = at(f * 0.62 * k, -0.1 * k, 0.45);
      const splay = tilt - sd * f * 0.24;
      P.add(anchorIron, flukeGeo, fl.x, fl.y, fl.z, 0, ry, splay);
      P.add(anchorSteel, rb(0.1 * k, 1.35 * k, 0.24 * k, 0.03 * k), fl.x, fl.y - 0.1 * k, fl.z, 0, ry, splay);
    }
  }
  // --- closed chocks (fairleads) seated right at the forecastle deck edge (inline with the guard rail)
  const fx0 = H.breakX;
  for (let i = 0; i < 3; i++) {
    const x = lerp(fx0 + 2.2, H.xf - Math.max(3, H.L * 0.025), i / 2);
    const y = H.deckY(x);
    const {z, yaw: fy} = onHull(H, x, y);
    if (z < 1) continue;
    for (const sd of [-1, 1]) fairlead(P, x, y + 0.32 * k, sd * (z - 0.12), sd > 0 ? fy : PI - fy, k);
  }
  // --- the forecastle rail: posts along the raised deck edge (starting at breakX so it never plunges down the
  // step), then a top rail and a mid rail each side, run as two separate curves that converge at the stem
  if (bowRail) {
    const pts = [];
    for (let x = fx0 + 0.15; x < H.xf - 0.4; x += 2.2) pts.push(x);
    const rh = 1.1;
    const edge = (x) => {
      const y = H.deckY(x);
      return [y, Math.max(0.2, H.w(x, y) - 0.25)];
    };
    const side = [];
    for (const x of pts) {
      const [y, z] = edge(x);
      for (const sd of [-1, 1]) P.rod(M.white, [x, y, sd * z], [x, y + rh, sd * z], 0.05);
      side.push(V3(x, y + rh, z));
    }
    const tip = edge(H.xf - 0.6);
    const tipP = V3(H.xf - 0.6, tip[0] + rh, 0);
    for (const sd of [-1, 1]) {
      const run = [...side.map((p) => V3(p.x, p.y, sd * p.z)), tipP];
      P.add(M.white, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), 60, 0.07, 6, false));
      P.add(M.white, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run.map((p) => V3(p.x, p.y - rh * 0.5, p.z))), 60, 0.05, 6, false));
    }
  }
  // --- the draft marks down the stem: follow the upper stem line cleanly above the bulb shoulder without bowing sideways
  const dmLo = Math.max(-H.T * 0.36, H.bulb ? H.bulbTop - 0.65 : -H.T * 0.36);
  const dmHi = Math.min(H.F - 1.2, 1.8);
  for (let y = dmLo; y <= dmHi + 0.01; y += 0.45) {
    const x = (H.stem0 ? H.stem0(y) : H.stemX(y)) - Math.max(0.75, H.L * 0.0055);
    const {z, yaw: my} = onHull(H, x, y);
    if (z < 0.25) continue;
    const big = Math.abs(((y + H.T) % 2) - 0) < 0.23;
    for (const sd of [-1, 1]) {
      const ry = sd > 0 ? my : PI - my;
      const p = V3(x, y, sd * z).addScaledVector(V3(Math.sin(ry), 0, Math.cos(ry)), 0.06);
      P.add(rim, rb(big ? 0.55 : 0.28, 0.16, 0.08, 0.04), p.x, p.y, p.z, 0, ry, 0);
    }
  }
  // --- the stem bar: crisp leading edge down the upper stem only (stopping well above the red/navy throat so no
  // dark tip ever pokes into the antifouling saddle)
  const baseMinY = H.bulb ? Math.max(H.bulbTop + 1.2, 0.85) : -H.T * 0.4;
  const stemStart = stemMinY == null ? baseMinY : Math.max(baseMinY, stemMinY);
  const stemPts = [];
  for (let y = stemStart; y <= H.deckY(H.xf) + 0.1; y += 0.35) stemPts.push(V3((H.stem0 ? H.stem0(y) : H.stemX(y)) + 0.02, y, 0));
  if (stemPts.length > 1) P.add(paint(top, 0.5), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stemPts), Math.max(8, stemPts.length * 2), 0.1, 8, false));
}

/** a name in white on the hull's side, following the hull's taper; both sides */
export function hullText(P, H, text, x, y, h, fg = '#ffffff') {
  const s = (H.w(x + 1, y) - H.w(x - 1, y)) / 2;
  const z = H.w(x, y) + 0.06;
  P.text(text, {fg, px: 120}, h, x, y, z, -Math.atan(s));
  P.text(text, {fg, px: 120}, h, x, y, -z, PI + Math.atan(s));
}

/** a logo on both sides of the hull, its artwork h high, following the hull's taper */
export function hullLogo(P, H, key, x, y, h) {
  const s = (H.w(x + 1, y) - H.w(x - 1, y)) / 2;
  const z = H.w(x, y) + 0.06;
  logoPlate(P, key, h, x, y, z, -Math.atan(s));
  logoPlate(P, key, h, x, y, -z, PI + Math.atan(s));
}

/** the name and port of registry across the transom */
export function sternText(P, H, name, port, fg = '#ffffff', {y = null, scale = 1, z = 0} = {}) {
  const ty = y ?? H.F - Math.max(1.2, H.F * 0.22);
  const h1 = Math.max(0.45, H.B * 0.04) * scale;
  const h2 = Math.max(0.32, H.B * 0.028) * scale;
  const sx1 = (H.sternX ? H.sternX(ty) : H.xa) - 0.08;
  const ty2 = ty - Math.max(0.5, H.B * 0.05) * scale;
  const sx2 = (H.sternX ? H.sternX(ty2) : H.xa) - 0.08;
  P.text(name, {fg, px: 110}, h1, sx1, ty, z, -PI / 2);
  P.text(port, {fg, px: 110}, h2, sx2, ty2, z, -PI / 2);
}
