// Clean dry-bulk (alumina/cement pneumatic silo) and General Cargo / MPT infrastructure (HMC, transit shed).
// @scale real (metres), origin at ground/quay level (y = 0).
import * as THREE from 'three';
import {TOY, PORT, toyMat} from '../kit/style.js';
import {tpl, mats, rb, cylG} from '../kit/parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});

const PAL = {
  silo: '#eaedf5', // structure: closed alumina/cement silos
  steel: PORT.structure.steelMid, // structure: piping, trusses, outriggers
  hmc: '#d6a22c', // signal: Mobile Harbour Crane yellow
  hmcBase: '#2d3b55', // structure: chassis/portal
  shedWall: '#dcdad2', // structure: transit shed walls
  shedRoof: '#2f486d', // structure: transit shed roof
  door: '#5a6372', // structure: roll-up doors
};

/**
 * Closed pneumatic silo battery + booster blower house + closed hopper for alumina/cement (zero stockpile).
 * @scale real
 * @returns {{group: THREE.Group, silos: number, radius: number, height: number}}
 */
export function buildToyPneumaticSilo({silos = 3, radius = 9, height = 30} = {}) {
  const group = new THREE.Group();
  const spacing = radius * 2.4;

  tpl(`pneumatic-silo|${silos}|${radius}|${height}`, (P) => {
    const siloMat = paint(PAL.silo, 0.5);
    const steel = paint(PAL.steel, 0.6);
    const pipe = paint('#cfd6e3', 0.45);
    const blower = paint('#4c6b8a', 0.52);

    for (let i = 0; i < silos; i++) {
      const z = (i - (silos - 1) * 0.5) * spacing;
      P.cyl(siloMat, radius, radius, height, 0, height * 0.5, z, 'y', 24);
      P.add(siloMat, new THREE.SphereGeometry(radius, 20, 8, 0, PI * 2, 0, PI * 0.5), 0, height, z, 0, 0, 0, 1, 0.38, 1);
      P.cyl(steel, radius + 0.25, radius + 0.25, 0.8, 0, height - 0.4, z, 'y', 24);
    }
    // Overhead pneumatic bridge & vertical riser pipe
    const span = (silos - 1) * spacing + 4;
    P.add(steel, rb(2.8, 1.4, span, 0.06), 0, height + 2.8, 0);
    P.cyl(pipe, 0.45, 0.45, height + 3, -radius - 2.2, (height + 3) * 0.5, 0, 'y', 12);
    // Booster blower & compressor house
    P.add(blower, rb(11, 4.5, 9, 0.2), -radius - 8, 2.25, 0);
    // Closed receiving hopper
    P.cyl(steel, 2.8, 1.0, 3.2, -radius - 16, 3.8, 0, 'y', 4, PI / 4);
    P.add(steel, rb(5.5, 0.35, 5.5, 0.05), -radius - 16, 2.2, 0);
  }, group);

  return {group, silos, radius, height};
}

export {buildToyMobileHarborCrane as buildToyHMC} from './mobile-harbor-crane.js';

/**
 * Multipurpose transit shed with roll-up cargo doors along both long sides.
 * @scale real
 * @returns {{group: THREE.Group, length: number, width: number, height: number}}
 */
export function buildToyTransitShed({length = 100, width = 40, height = 11} = {}) {
  const group = new THREE.Group();
  tpl(`transit-shed|${length}|${width}|${height}`, (P) => {
    const wall = paint(PAL.shedWall, 0.62);
    const roof = paint(PAL.shedRoof, 0.55);
    const door = paint(PAL.door, 0.6);
    P.add(wall, rb(length, height, width, 0.3), 0, height * 0.5, 0);
    P.add(roof, rb(length + 2.4, 1.6, width + 2.4, 0.25), 0, height + 0.8, 0);
    for (let x = -length * 0.38; x <= length * 0.38; x += 16) {
      for (const sd of [-1, 1]) {
        P.add(door, rb(6.4, 5.8, 0.25, 0.05), x, 2.9, sd * (width * 0.5 + 0.05));
      }
    }
  }, group);
  return {group, length, width, height};
}
