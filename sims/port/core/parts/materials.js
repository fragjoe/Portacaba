// The shared material set (paint, ink, glass, steel, lamps, beacons) every model draws from.

import {toyMat, TOY} from '../style.js';
import * as THREE from 'three';
import {C} from './colors.js';

// ================================================================ materials
const paint = (color, rough = 0.5) => toyMat(color, {paint: true, rough});
let MM = null;
function mats() {
  if (MM) return MM;
  const glow = (color, emissive, k, rough = 0.35) => {
    const m = new THREE.MeshStandardMaterial({color, roughness: rough, emissive, emissiveIntensity: k});
    return m;
  };
  MM = {
    white: paint(TOY.white),
    panel: paint(TOY.panel),
    blue: paint(TOY.blue, 0.48),
    yellow: paint(TOY.yellow, 0.5),
    ink: toyMat(C.ink, {rough: 0.62}),
    chassis: toyMat(C.chassis, {rough: 0.66}),
    tyre: toyMat(C.tyre, {rough: 0.82}),
    hub: toyMat(C.hub, {rough: 0.42}),
    hubCap: toyMat(C.hubCap, {rough: 0.45, metal: 0.1}),
    glass: toyMat(TOY.glass, {paint: true, rough: 0.12}), // dark glass with a clearcoat (the original look)
    glassMatte: toyMat(TOY.glass, {rough: 0.55}), // dark opaque glass without a coat, for the realistic finish
    bumper: paint(C.bumper),
    steel: toyMat(C.steel, {rough: 0.42, metal: 0.25}),
    rubber: toyMat('#2a2f40', {rough: 0.85}),
    lamp: glow(C.lamp, '#fff1c8', 0.22, 0.3),
    tail: glow('#f0656a', TOY.red, 0.35, 0.3),
    beacon: glow('#ffb072', '#ff7a1f', 0.9, 0.3),
    cone: paint(TOY.orange, 0.52),
  };
  return MM;
}


export {mats, paint};
