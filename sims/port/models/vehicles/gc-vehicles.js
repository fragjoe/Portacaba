// General Cargo & Ro-Ro specialized movers: Mafi roll trailer and Self-Propelled Modular Transporter (SPMT).
// @scale real, PENDING REVIEW: still built at the old 1.35x size (AGENTS.md 1b); fix with a locked reference.
import * as THREE from 'three';
import {PORT, toyMat} from '../../core/style.js';
import {tpl, rb, cylG} from '../../core/parts.js';

const PI = Math.PI;
const paint = (c, r = 0.52) => toyMat(c, {paint: true, rough: r});

const PAL = {
  mafi: '#2d5a8a', // livery: roll trailer blue
  spmt: PORT.signal.yellow, // signal: modular transporter yellow
  dark: '#22262e', // structure: solid rubber tires
  steel: '#7d8594', // cargo: steel coils / timber / project cargo
  wood: '#b58d58', // cargo: dunnage / timber
};

/**
 * 40 ft Mafi roll trailer for heavy steel coils, timber, and project cargo on MPT/Ro-Ro piers.
 * @scale real (pending review, see the file header)
 * @returns {{group: THREE.Group, roll: Function, length: number, width: number}}
 */
export function buildToyMafiTrailer({length = 16.0, width = 3.4, cargo = 'coils'} = {}) {
  const group = new THREE.Group();
  const wheels = [];

  tpl(`mafi-trailer|${length}|${width}|${cargo}`, (P) => {
    const deck = paint(PAL.mafi, 0.55);
    const steel = paint(PAL.steel, 0.45);
    const wood = paint(PAL.wood, 0.85);
    // Low heavy-duty deck + gooseneck hitch at +x
    P.add(deck, rb(length, 0.55, width, 0.08), 0, 1.0, 0);
    P.add(deck, rb(2.4, 0.45, 1.2, 0.06), length * 0.5 + 1.0, 1.35, 0);
    if (cargo === 'coils') {
      for (const x of [-4.5, 0, 4.5]) {
        P.add(wood, rb(2.2, 0.25, 2.4, 0.04), x, 1.38, 0);
        P.cyl(steel, 1.15, 1.15, 2.1, x, 2.55, 0, 'z', 20);
      }
    }
  }, group);

  const wheelGeo = cylG(0.45, 0.45, 0.34, 'z', 14);
  const tireMat = toyMat(PAL.dark, {rough: 0.9});
  for (const wx of [-length * 0.36, -length * 0.28]) {
    for (const wz of [-width * 0.44, width * 0.44]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.45, wz);
      group.add(w);
      wheels.push(w);
    }
  }
  const roll = (d) => { for (const w of wheels) w.rotation.z -= d / 0.45; };
  return {group, roll, length, width};
}

/**
 * Self-Propelled Modular Transporter (6 axle-line SPMT with power pack) for heavy project cargo.
 * @scale real (pending review, see the file header)
 * @returns {{group: THREE.Group, roll: Function, axles: number}}
 */
export function buildToySPMT({axles = 6} = {}) {
  const group = new THREE.Group();
  const wheels = [];
  const len = axles * 1.9 + 2.2;

  tpl(`spmt|${axles}`, (P) => {
    const body = paint(PAL.spmt, 0.52);
    const dark = toyMat(PAL.dark, {rough: 0.78});
    P.add(body, rb(len, 0.78, 3.6, 0.12), 0, 1.38, 0);
    // Power pack unit at +x
    P.add(body, rb(2.2, 1.55, 2.8, 0.15), len * 0.5 + 1.1, 1.75, 0);
    P.add(dark, rb(0.6, 1.1, 2.4, 0.08), len * 0.5 + 2.15, 1.85, 0);
  }, group);

  const wheelGeo = cylG(0.46, 0.46, 0.36, 'z', 14);
  const tireMat = toyMat(PAL.dark, {rough: 0.9});
  for (let i = 0; i < axles; i++) {
    const wx = -len * 0.42 + i * (len * 0.84 / Math.max(1, axles - 1));
    for (const wz of [-1.45, 1.45]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.46, wz);
      group.add(w);
      wheels.push(w);
    }
  }
  const roll = (d) => { for (const w of wheels) w.rotation.z -= d / 0.46; };
  return {group, roll, axles};
}
