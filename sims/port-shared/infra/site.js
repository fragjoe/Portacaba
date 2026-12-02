// Portline's small fixed site structures: a high-mast light and the terminal office.
//
//   buildToyLightMast()  -> {group}
//   buildToyOffice({label}) -> {group}  the terminal office with its roof sign
import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {tpl, mats} from '../../airport-shared/gse.js';
import {logoPlate} from '../logos.js';

const PI = Math.PI;
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

export function buildToyLightMast({h = 26} = {}) {
  const M = mats();
  const group = new THREE.Group();
  tpl(`mast|${h}`, (P) => {
    P.cyl(toyMat('#c9d1ea', {rough: 0.6}), 0.9, 0.9, 0.6, 0, 0.3, 0, 'y', 16);
    P.cyl(M.white, 0.28, 0.5, h, 0, h / 2, 0, 'y', 14);
    P.add(M.white, new THREE.TorusGeometry(1.6, 0.18, 8, 24), 0, h, 0, PI / 2, 0, 0);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * PI * 2;
      P.ext(M.lamp, Math.cos(a) * 1.6 - 0.35, Math.cos(a) * 1.6 + 0.35, h - 0.5, h + 0.1, Math.sin(a) * 1.6 - 0.35, Math.sin(a) * 1.6 + 0.35, 0.1);
    }
  }, group);
  return {group};
}

export function buildToyOffice({label = 'NORTHBAY CONTAINER TERMINAL'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  tpl(`office|${label}`, (P) => {
    P.ext(M.white, -14, 14, 0, 12.6, -8, 8, 0.6);
    for (let k = 0; k < 3; k++) {
      P.ext(M.glass, -13.2, 13.2, 1.6 + k * 3.8, 3.8 + k * 3.8, 7.96, 8.06, 0.1);
      P.ext(M.glass, 13.96, 14.06, 1.6 + k * 3.8, 3.8 + k * 3.8, -7.2, 7.2, 0.1);
    }
    P.ext(paint(TOY.blue, 0.46), -14.2, 14.2, 12.4, 13.2, -8.2, 8.2, 0.25);
    P.ext(M.white, -6, 6, 13.2, 15.4, -1.8, 1.8, 0.2);
    logoPlate(P, 'blue', 1.3, 0, 14.3, 1.82);
    P.text(label, {fg: '#1d2748', px: 100}, 0.7, 0, 0.9, 8.08);
    // the entrance canopy
    P.ext(paint(TOY.blue, 0.46), -3.2, 3.2, 3.2, 3.5, 8, 10.6, 0.1);
  }, group);
  return {group};
}
