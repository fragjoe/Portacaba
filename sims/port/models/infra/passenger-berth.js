// Passenger and Ro-Pax berth infrastructure: hydraulic linkspan ramp and Cruise Passenger Boarding Bridge (PBB).
// @scale real (metres), origin at quay level (y = 0).
import * as THREE from 'three';
import {TOY, PORT, toyMat} from '../../core/style.js';
import {tpl, mats, rb} from '../../core/parts.js';

const paint = (c, r = 0.52) => toyMat(c, {paint: true, rough: r});

/**
 * Hydraulic Ro-Pax linkspan bridge (30 x 16 m, 2 vehicle lanes) with lifting portal towers.
 * Hinged at x = 0 (shore), extending toward +x (ferry stern).
 * @scale real
 * @returns {{group: THREE.Group, setTide: Function, length: number, width: number}}
 */
export function buildToyLinkspan({length = 30, width = 16} = {}) {
  const group = new THREE.Group();

  tpl(`linkspan-towers|${length}|${width}`, (P) => {
    const steel = paint(PORT.structure.steelMid, 0.6);
    const acc = paint(TOY.blue, 0.5);
    const hz = width * 0.5 + 1.4;
    for (const sz of [-hz, hz]) {
      P.add(steel, rb(2.8, 12.5, 2.4, 0.15), length * 0.72, 6.25, sz);
    }
    P.add(acc, rb(2.4, 1.2, width + 5.2, 0.15), length * 0.72, 12.6, 0);
  }, group);

  const deck = new THREE.Group();
  group.add(deck);
  tpl(`linkspan-deck|${length}|${width}`, (P) => {
    const road = toyMat('#3d424b', {rough: 0.9});
    const rail = paint(TOY.orange, 0.54);
    P.add(road, rb(length, 0.65, width, 0.08), length * 0.5, 0.32, 0);
    for (const sz of [-width * 0.5 + 0.3, width * 0.5 - 0.3]) {
      P.add(rail, rb(length, 1.1, 0.45, 0.06), length * 0.5, 0.9, sz);
    }
  }, deck);

  const setTide = (y) => {
    deck.rotation.z = Math.atan2(y, length);
  };
  setTide(0.2);

  return {group, setTide, length, width};
}

/**
 * Cruise terminal Passenger Boarding Bridge (PBB / garbarata) on quay rails.
 * @scale real
 * @returns {{group: THREE.Group, setExtend: Function}}
 */
export function buildToyPBB({height = 8.5, reach = 26} = {}) {
  const M = mats();
  const group = new THREE.Group();

  tpl(`cruise-pbb-base|${height}`, (P) => {
    const steel = paint('#4e5869', 0.58);
    const white = paint(TOY.white, 0.48);
    P.add(steel, rb(4.5, 0.8, 4.5, 0.1), 0, 0.4, 0);
    P.cyl(steel, 0.55, 0.65, height, 0, height * 0.5, 0, 'y', 14);
    P.add(white, rb(4.2, 2.8, 3.8, 0.25), 0, height, 0);
  }, group);

  const tunnel = new THREE.Group();
  tunnel.position.set(0, height, 0);
  group.add(tunnel);
  tpl(`cruise-pbb-tunnel|${reach}`, (P) => {
    const white = paint(TOY.white, 0.48);
    const acc = paint(TOY.blue, 0.5);
    P.add(white, rb(reach, 2.6, 2.4, 0.2), reach * 0.5, 0, 0);
    P.add(M.glass, rb(reach - 3, 1.2, 2.48, 0.08), reach * 0.5, 0.1, 0);
    P.add(acc, rb(2.4, 2.8, 2.6, 0.18), reach, 0, 0);
  }, tunnel);

  const setExtend = (k) => {
    tunnel.position.x = Math.max(-4, Math.min(4, k * 4));
  };

  return {group, setExtend};
}
