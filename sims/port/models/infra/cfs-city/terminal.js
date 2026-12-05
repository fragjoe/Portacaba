// The CFS warehouse: sawtooth roof, ribbed walls, dock doors with rolling shutters, pallets and the sign. @scale terminal

import * as THREE from 'three';
import {rbox, TOY} from '../../../core/style.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {AIRSIDE, FONT, Kit, TEX, cached, canvasTex, clean, decal, drawMark, markTex, mats, once, plate, ribs, roofSheet, rr, thaw, wallSlab} from './kit.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sat = (v) => clamp(v, 0, 1);
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();

// ================================================================================================ the cargo terminal
function buildToyCargoTerminal({docks = 6, stock = true, name = 'CARGO C', sign = ['AURORA CARGO', 'Cross-dock  ·  Apron C']} = {}) {
  const M = mats();
  const P = 10; // dock pitch
  const margin = 6;
  const L = docks * P + margin * 2;
  const D = 36;
  const nMod = Math.max(2, Math.round(L / 24));
  const Wm = L / nMod;
  const H1 = 14.6;
  const H0 = 11.0;
  const x0 = -L / 2;
  const top = (x) => {
    const k = clamp(Math.floor((x - x0) / Wm), 0, nMod - 1);
    return H1 - ((H1 - H0) * (x - x0 - k * Wm)) / Wm;
  };
  const DW = 5.2;
  const DH = 6.0;
  const dockX = Array.from({length: docks}, (_, i) => x0 + margin + P * (i + 0.5));
  const key = `cargo|${docks}|${stock}`;
  const frozen = cached(key, () => {
    const K = new Kit();
    // the sawtooth outline of the front and back walls
    const saw = [[x0, 0], [x0 + L, 0], [x0 + L, H0]];
    for (let k = nMod - 1; k >= 0; k--) {
      saw.push([x0 + k * Wm, H1]);
      if (k > 0) saw.push([x0 + k * Wm, H0]);
    }
    saw.push([x0, 0]);
    saw.pop();
    const holes = dockX.map((x) => [x - DW / 2, 0, x + DW / 2, DH]);
    const front = new THREE.Matrix4();
    K.add(M.wall, wallSlab(saw, holes, 0.42), front);
    ribs(K, M.wall, front, x0, x0 + L, top, {gaps: dockX.map((x) => [x - DW / 2 - 0.62, x + DW / 2 + 0.62, DH + 0.62])});
    const back = mat4(0, 0, -D, 0, PI, 0);
    const sawB = saw.map(([x, y]) => [-x, y]).reverse();
    K.add(M.wall, wallSlab(sawB, [], 0.42), back);
    ribs(K, M.wall, back, -x0 - L, -x0, (x) => top(-x));
    // end walls: the high end (-x) and the low end (+x)
    const endHi = mat4(x0, 0, -D / 2, 0, -PI / 2, 0);
    K.add(M.wall, wallSlab([[-D / 2, 0], [D / 2, 0], [D / 2, H1], [-D / 2, H1]], [], 0.42), endHi);
    ribs(K, M.wall, endHi, -D / 2, D / 2, () => H1);
    const endLo = mat4(x0 + L, 0, -D / 2, 0, PI / 2, 0);
    K.add(M.wall, wallSlab([[-D / 2, 0], [D / 2, 0], [D / 2, H0], [-D / 2, H0]], [], 0.42), endLo);
    ribs(K, M.wall, endLo, -D / 2, D / 2, () => H0);
    // the sawtooth roof: one monopitch per module falling toward +x, a clerestory of glass at each step
    for (let k = 0; k < nMod; k++) {
      const a = x0 + k * Wm;
      roofSheet(K, M.roof, a, H1 + 0.15, a + Wm, H0 + 0.15, -D, 0, {over: 0.5});
      // trims: the slanted edge on front and back, the gutter along the low edge
      const ang = Math.atan2(H0 - H1, Wm);
      const len = Math.hypot(Wm, H1 - H0);
      for (const z of [0.62, -D - 0.62]) K.box(M.blueDeep, len + 1.0, 0.62, 0.42, a + Wm / 2, (H1 + H0) / 2 + 0.25, z, 0.16, 0, 0, ang);
      K.box(M.blueDeep, 0.5, 0.5, D + 1.6, a + Wm + 0.35, H0 + 0.05, -D / 2, 0.16);
      if (k < nMod - 1) {
        K.box(M.glass, 0.3, H1 - H0 - 0.4, D - 1.0, a + Wm - 0.05, (H1 + H0) / 2 + 0.2, -D / 2, 0.1);
      }
    }
    K.box(M.blueDeep, 0.5, 0.5, D + 1.6, x0 - 0.35, H1 + 0.08, -D / 2, 0.16);
    // corner trims, tall and blue
    for (const [x, z, h] of [
      [x0, 0, H1],
      [x0 + L, 0, H0],
      [x0, -D, H1],
      [x0 + L, -D, H0],
    ])
      K.box(M.blue, 0.72, h + 0.2, 0.72, x, h / 2 + 0.05, z, 0.22);
    // downpipes under each module's low edge on the dock wall
    for (let k = 1; k < nMod; k++) K.box(M.blue, 0.32, H0 - 0.4, 0.32, x0 + k * Wm - 0.5, (H0 - 0.4) / 2, 0.34, 0.12);
    // dock doors: blue frames, bumpers, the lit room behind, a plate with the number
    dockX.forEach((x, i) => {
      const f = 0.58;
      for (const s of [-1, 1]) {
        K.box(M.blue, f, DH + f, 0.5, x + s * (DW / 2 + f / 2 - 0.04), (DH + f) / 2, 0.2, 0.2);
        K.box(M.navy, 0.42, 0.72, 0.4, x + s * (DW / 2 - 0.1), 0.42, 0.52, 0.12);
      }
      K.box(M.blue, DW + 2 * f - 0.08, f, 0.5, x, DH + f / 2, 0.2, 0.2);
      K.add(M.room, new THREE.BoxGeometry(DW, DH, 4.0), mat4(x, DH / 2 - 0.01, -0.42 - 2.0));
      if (stock && i % 3 !== 1) palletStack(K, x - 0.6, -2.6, i);
    });
    return K.freeze();
  });
  const group = thaw(frozen);
  group.name = 'cargo-terminal';
  // dock plates, signs and the roof logo (decals)
  dockX.forEach((x, i) => {
    const p = plate(`D${i + 1}`, {px: 100, h: 140, padX: 0.3});
    const m = decal(p.tex, p.aspect, 0.95);
    m.position.set(x - DW / 2 + 0.5, DH + 1.35, 0.11);
    group.add(m);
  });
  const sx = docks >= 3 ? (dockX[1] + dockX[2]) / 2 : dockX[0] + P / 2;
  const signT = signTex(sign[0], sign[1]);
  const sw = signT.aspect * 1.6;
  const sp = new THREE.Mesh(rbox(sw + 0.1, 1.7, 0.18, 0.08), M.white);
  sp.position.set(sx, DH + 3.1, 0.12);
  sp.castShadow = sp.receiveShadow = true;
  group.add(sp);
  const sg = decal(signT.tex, signT.aspect, 1.6);
  sg.position.set(sx, DH + 3.1, 0.22);
  group.add(sg);
  const box = new THREE.Mesh(rbox(5.2, 1.3, 0.3, 0.12), M.blueDeep);
  box.position.set(x0 - 0.2, 9.0, -D * 0.3);
  box.rotation.y = -PI / 2;
  box.castShadow = true;
  group.add(box);
  // the roof logo: a white disc with the cube and the name, lying on the middle module's slope
  const lm = Math.floor(nMod / 2);
  const ang = Math.atan2(H1 - H0, Wm);
  const slopeQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -ang)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0)));
  const nrm = V(0, 1, 0).applyAxisAngle(V(0, 0, 1), -ang);
  const lx = x0 + lm * Wm + Wm / 2;
  const onSlope = (z, lift) => V(lx, (H1 + H0) / 2 + 0.15, z).addScaledVector(nrm, 0.16 + lift);
  const logo = decal(markTex('cube', {fg: TOY.blue, disc: '#ffffff'}), 1, 8.5);
  logo.position.copy(onSlope(-D / 2 - 2.5, 0.16));
  logo.quaternion.copy(slopeQ);
  group.add(logo);
  const lt = plate(name, {bg: null, fg: '#ffffff', px: 110, h: 150, padX: 0.1});
  const ltm = decal(lt.tex, lt.aspect, 2.0);
  ltm.position.copy(onSlope(-D / 2 + 3.6, 0.16));
  ltm.quaternion.copy(slopeQ);
  group.add(ltm);
  // roll-up shutters, each its own mesh
  const shutters = dockX.map((x) => {
    const s = new THREE.Mesh(shutterGeo(DW, DH), M.slat);
    s.position.set(x, DH / 2, -0.21);
    s.castShadow = s.receiveShadow = true;
    group.add(s);
    return s;
  });
  const setDoor = (i, k) => {
    if (shutters[i]) shutters[i].position.y = DH / 2 + sat(k) * (DH + 0.3);
  };
  for (let i = 0; i < docks; i++) setDoor(i, 1);
  return {
    group,
    docks: dockX.map((x, i) => ({x, z: 0, normal: V(0, 0, 1), number: `D${i + 1}`})),
    setDoor,
    length: L,
    depth: D,
  };
}
const shutterGeo = (w, h) =>
  cached(`shutter|${w}|${h}`, () => {
    const parts = [clean(new THREE.BoxGeometry(w, h, 0.08))];
    for (let y = 0.3; y < h - 0.1; y += 0.42) parts.push(clean(new THREE.BoxGeometry(w, 0.07, 0.12)).translate(0, y - h / 2, 0));
    return mergeGeometries(parts, false);
  });
/** stock inside a dock: kept out of the building's shadow so the open doors read lit, like the reference's */
const litMats = once(() => {
  const mk = (color) => {
    const m = new THREE.MeshStandardMaterial({color, roughness: 0.82});
    m.userData.noShadow = true;
    return m;
  };
  return {cardboard: mk(TOY.cardboard), pallet: mk(AIRSIDE.pallet)};
});
function palletStack(K, x, z, seed) {
  const M = litMats();
  K.box(M.pallet, 2.3, 0.28, 2.0, x, 0.16, z, 0.06);
  const rows = 2 + (seed % 2);
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 2; b++)
      for (let c = 0; c < rows; c++) {
        K.box(M.cardboard, 1.08, 0.86, 0.96, x - 0.56 + a * 1.12, 0.3 + 0.44 + c * 0.88, z - 0.49 + b * 0.98, 0.08);
      }
}
/** the reference's wall sign: a white rounded panel, the cube mark, a name in blue and a line under it */
function signTex(name, sub) {
  // name: the text, or an image (a logo) drawn in its place without the cube mark
  const img = typeof name === 'string' ? null : name;
  const key = ['sign', img ? img.src.slice(-48) : name, sub].join('|');
  if (TEX.has(key)) return TEX.get(key);
  const m = document.createElement('canvas').getContext('2d');
  m.font = FONT(600, 42);
  const iw = img ? (img.width * 84) / img.height : 0;
  m.font = FONT(800, 92);
  const w = img ? Math.ceil(Math.max(iw, m.measureText(sub).width * 0.5) + 120) : Math.ceil(m.measureText(name).width + 320);
  const h = 200;
  const tex = canvasTex(w, h, (g) => {
    rr(g, 2, 2, w - 4, h - 4, 30);
    g.fillStyle = '#ffffff';
    g.fill();
    if (img) {
      g.drawImage(img, 60, 22, iw, 84);
      g.fillStyle = TOY.blueLight;
      g.font = FONT(600, 42);
      g.textBaseline = 'middle';
      g.fillText(sub, 64, h / 2 + 50);
      return;
    }
    drawMark(g, 'cube', 96, h / 2, 70, TOY.blue);
    g.fillStyle = TOY.blue;
    g.font = FONT(800, 92);
    g.textBaseline = 'middle';
    g.fillText(name, 180, h / 2 - 22);
    g.fillStyle = TOY.blueLight;
    g.font = FONT(600, 42);
    g.fillText(sub, 184, h / 2 + 50);
  });
  const out = {tex, aspect: w / h};
  TEX.set(key, out);
  return out;
}



export {buildToyCargoTerminal};
