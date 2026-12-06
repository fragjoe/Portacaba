// Coal barge (300 ft, 8,000 t class) and barge-towing tugboat for Kijing/bulk chains.
// @scale real (metres), origin at design waterline (y = 0), bow toward +x, starboard toward +z.
import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, sphere, canvasTex} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, hullText, sternText} from './fittings.js';
import {SHIP_COLORS} from './colors.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SC = SHIP_COLORS;
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});

const PAL = {
  hull: SC.black, // structure
  coaming: '#464d5b', // structure: steel sideboard
  deck: '#6f7785', // structure
  coal: '#2f333b', // cargo
  tugHull: '#8c352d', // livery: classic Indonesian tug oxide-red
  tugCabin: TOY.white, // structure
  tugTrim: '#2d3b55', // livery
};

function coalTex() {
  return canvasTex('coal-cargo-grain', 256, 256, (g, w, h) => {
    g.fillStyle = '#32363e';
    g.fillRect(0, 0, w, h);
    let s = 7331;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(28 + rnd() * 34);
      g.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3);
    }
  }, {repeat: true});
}

/**
 * 300 ft Indonesian coal deck barge with sideboard coaming (91.44 x 24.4 x 5 m, ~8,000 DWT).
 * @scale real
 * @returns {{group: THREE.Group, bob: Function, setLoad: Function, draft: number, length: number, beam: number, freeboard: number, cls: string, hull: object}}
 */
export function buildToyCoalBarge({name = 'KALBAR 301', load = 0.85, hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const L = 91.44;
  const B = 24.4;
  const T = 5.0;
  const F = 1.6;
  const H = hullForm({
    L, B, T, F,
    bow: 0.14, stern: 0.14, rake: 0.12, bilge: 0.06, deadrise: 0.0,
    transom: 0.98, rise: 0.2, flare: 0.3, entry: 0.4, sheer: 0.25, sheerLen: 0.16,
    smoothSheer: false, bulb: false, ...hull,
  });

  tpl(`coal-barge-300|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.42, color: SC.antifoul}, {color: PAL.hull}], deck: PAL.deck, prop: 0});
    const steel = paint(PAL.coaming, 0.65);
    const rub = toyMat(SC.rubber, {rough: 0.88});

    // Cargo box sideboards (coaming walls, 2.8 m high) & exterior vertical stiffeners
    const cx0 = -36;
    const cx1 = 35;
    const cz = 10.6;
    const ch = 2.8;
    const cw = 0.32;
    P.ext(steel, cx0, cx1, F, F + ch, cz - cw, cz, 0.04);
    P.ext(steel, cx0, cx1, F, F + ch, -cz, -cz + cw, 0.04);
    P.ext(steel, cx0, cx0 + cw, F, F + ch, -cz, cz, 0.04);
    P.ext(steel, cx1 - cw, cx1, F, F + ch, -cz, cz, 0.04);
    for (let x = cx0 + 2; x <= cx1 - 2; x += 5.5) {
      for (const sd of [-1, 1]) {
        P.ext(steel, x - 0.14, x + 0.14, F, F + ch - 0.1, sd * (cz + 0.02), sd * (cz + 0.32), 0.02);
      }
    }
    // Bow towing brackets & stern push knees
    for (const sd of [-1, 1]) {
      P.ext(steel, H.xf - 4.2, H.xf - 1.2, F, F + 1.1, sd * 3.8, sd * 4.5, 0.05);
      P.ext(rub, H.xa - 0.15, H.xa + 0.4, F - 0.4, F + 2.2, sd * 4.0, sd * 4.8, 0.06);
      bollard(P, H.xf - 5.5, F, sd * 10.8);
      bollard(P, 0, F, sd * 11.4);
      bollard(P, H.xa + 4.5, F, sd * 10.8);
    }
    // Side tire fenders
    const tireGeo = new THREE.TorusGeometry(0.6, 0.22, 8, 14);
    for (let x = -34; x <= 34; x += 9.5) {
      for (const sd of [-1, 1]) P.add(rub, tireGeo, x, F - 0.55, sd * (B * 0.5 + 0.12), 0, PI / 2, 0);
    }
    // Navigation mast at stern
    P.cyl(M.white, 0.08, 0.12, 4.2, H.xa + 2.2, F + 2.1, 0, 'y', 8);
    P.add(toyMat('#ffd97d', {emissive: '#ffbe3d', rough: 0.3}), sphere(0.16), H.xa + 2.2, F + 4.3, 0);
    hullText(P, H, name, 0, F - 0.85, 1.3);
    sternText(P, H, name, 'PONTIANAK');
  }, body);

  // Dynamic coal cargo prism inside the coaming
  const cargoGeo = new THREE.CylinderGeometry(0.55, 1, 1, 4, 1);
  cargoGeo.rotateY(PI / 4);
  const cargoMat = new THREE.MeshStandardMaterial({color: PAL.coal, map: coalTex(), roughness: 0.96});
  const cargo = new THREE.Mesh(cargoGeo, cargoMat);
  cargo.position.set(-0.5, F, 0);
  body.add(cargo);

  const setLoad = (v) => {
    const k = clamp(v, 0, 1);
    cargo.visible = k > 0.02;
    const h = Math.max(0.2, 5.2 * k);
    cargo.scale.set(66 * 0.72, h, 20.4 * 0.72);
    cargo.position.y = F + h * 0.5 - 0.1;
    body.position.y = (1 - k) * 0.5 * T;
    body.rotation.z = -(1 - k) * 0.012;
  };
  setLoad(load);

  const bob = (t) => {
    group.rotation.x = 0.008 * Math.sin(t * 1.1);
  };
  return {group, bob, setLoad, draft: T, length: L, beam: B, freeboard: F, cls: 'coalBarge300', hull: H};
}

/**
 * Barge-towing tugboat (27 x 8.6 x 3.2 m, twin-screw 2x1,000 HP class) for towing coal/CPO barges.
 * @scale real
 * @returns {{group: THREE.Group, bob: Function, draft: number, length: number, beam: number, freeboard: number, cls: string, hull: object}}
 */
export function buildToyTugBarge({name = 'TB KIJING 01', hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const L = 27;
  const B = 8.6;
  const T = 3.2;
  const F = 1.8;
  const H = hullForm({
    L, B, T, F,
    bow: 0.36, stern: 0.22, rake: 0.2, bilge: 0.18, deadrise: 0.12,
    transom: 0.82, rise: 0.65, flare: 1.4, entry: 1.25, sheer: 1.15, sheerLen: 0.4,
    smoothSheer: true, bulb: false, ...hull,
  });

  tpl(`tug-barge|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.38, color: SC.antifoul}, {to: 0.92, color: SC.rubber}, {color: PAL.tugHull}], deck: PAL.deck, prop: 2});
    const hullRed = paint(PAL.tugHull, 0.52);
    const trim = paint(PAL.tugTrim, 0.5);
    const rub = toyMat(SC.rubber, {rough: 0.85});

    // Forward-midships two-tier deckhouse
    P.add(M.white, rb(10.5, 2.5, 5.8, 0.35), 2.2, F + 1.25, 0);
    P.add(trim, rb(10.7, 0.25, 6.0, 0.1), 2.2, F + 2.55, 0);
    // Wheelhouse with panoramic dark glass
    P.add(M.white, rb(5.6, 2.3, 4.6, 0.3), 3.4, F + 3.7, 0);
    P.add(M.glass, rb(5.72, 0.95, 4.72, 0.12), 3.4, F + 3.9, 0);
    P.add(M.white, rb(6.0, 0.24, 5.0, 0.08), 3.4, F + 4.95, 0);
    // Twin exhaust funnels aft of wheelhouse
    for (const sd of [-1, 1]) {
      P.cyl(trim, 0.38, 0.45, 3.1, -1.6, F + 3.4, sd * 1.45, 'y', 12);
      P.cyl(hullRed, 0.4, 0.4, 0.5, -1.6, F + 4.4, sd * 1.45, 'y', 12);
    }
    // Mast & radar scanner
    P.cyl(M.white, 0.08, 0.13, 3.8, 3.0, F + 6.9, 0, 'y', 10);
    P.add(M.white, rb(0.25, 0.16, 1.4, 0.04), 3.2, F + 8.3, 0);
    // Aft towing winch & H-bitt
    P.cyl(trim, 0.65, 0.65, 1.8, -5.2, F + 0.7, 0, 'z', 14);
    P.ext(hullRed, -8.2, -7.8, F, F + 1.1, -1.2, 1.2, 0.08);
    // Bow rubber push fender
    P.cyl(rub, 0.55, 0.55, 3.6, H.stemX(F - 0.3) - 0.2, F - 0.2, 0, 'z', 14);
    const tireGeo = new THREE.TorusGeometry(0.45, 0.16, 8, 14);
    for (const x of [-6, 0, 6]) {
      for (const sd of [-1, 1]) P.add(rub, tireGeo, x, F - 0.4, sd * (B * 0.48), 0, PI / 2, 0);
    }
    hullText(P, H, name, 4, F - 0.8, 0.85);
    sternText(P, H, name, 'PONTIANAK');
  }, body);

  const bob = (t) => {
    body.position.y = 0.1 * Math.sin(t * 1.8);
    body.rotation.x = 0.015 * Math.sin(t * 1.4);
  };
  bob(0);
  return {group, bob, draft: T, length: L, beam: B, freeboard: F, cls: 'tugBarge', hull: H};
}
