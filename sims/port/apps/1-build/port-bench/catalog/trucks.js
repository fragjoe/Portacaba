// Catalog entries: trucks, trailers and yard tractors.

import * as THREE from 'three';
import * as V from '../../../../models/vehicles.js';
import * as PR from '../../../../models/props.js';
import {TOY} from '../../../../core/style.js';
import {mountAt} from './helpers.js';

const D2R = Math.PI / 180;
const clampK = (x) => Math.min(1, Math.max(0, x));

const ease = (x) => {
  const k = clampK(x);
  return k * k * (3 - 2 * k);
};

// Dummy cycle of the grain tipper (24 s): drive + steer, park + PTO, tarp open, tip 0..49 deg, hold, lower, tarp closed, PTO off.
// Commands go through the truck's interlocks in a safe order, so scrubbing time never leaves it stuck. Every segment is eased
// (zero speed at its ends) and p = 0 and p = 24 give the same pose, so the loop has no jerk at a phase change.
function animateGrainTipper(tt, t) {
  const p = ((t % 24) + 24) % 24;
  const last = tt._lastP ?? p;
  tt._lastP = p;
  const dt = p >= last ? Math.min(p - last, 0.25) : 0;
  const pto = p >= 4 && p < 23;
  const tarp = p < 5 ? 0 : p < 8 ? ease((p - 5) / 3) : p < 21 ? 1 : p < 23 ? 1 - ease((p - 21) / 2) : 0;
  const tip = p < 8 ? 0 : p < 14 ? ease((p - 8) / 6) : p < 16 ? 1 : p < 21 ? 1 - ease((p - 16) / 5) : 0;
  if (p < 4) {
    tt.setSteer(32 * D2R * Math.sin((Math.PI * p) / 2)); // 0 -> +32 -> 0 -> -32 -> 0 deg
    tt.roll(2 * Math.sin((Math.PI * p) / 4) ** 2 * dt); // up to 2 m/s, standing at p 0 and p 4
  } else tt.setSteer(0);
  const park = {clutchReleased: true, parked: true};
  if (pto || tt.state().tip > 0) tt.setPTO(true, park);
  if (p >= 4.5 && p < 5) tt.setTip(1); // interlock test: tarp still closed, the body must stay down
  tt.setTip(Math.min(tip, tt.state().tip));
  tt.setTarp(tarp);
  tt.setTip(clampK(tip));
  if (p >= 12 && p < 14) tt.roll(0.01); // interlock test: ignored while the body is raised
  if (!pto) tt.setPTO(false);
}

const E_TRUCKS = [
  // ── Trucks & Trailers ─────────────────────────────────────────────────────────────────────────
  {
    id: 'terminal-tractor',
    cat: 'Trucks & Trailers',
    name: 'Terminal Tractor + Yard Chassis',
    scaleClass: 'real',
    tags: ['tractor', 'truck', 'chassis', 'trailer', 'container'],
    cam: {y: 2, d: 42},
    build: () => {
      const g = new THREE.Group();
      const tt = V.buildToyTerminalTractor();
      const ch = V.buildToyTerminalChassis();
      const chX = -1.6 - ch.kingpin;
      const hero = PR.buildToyContainer({color: TOY.orange, id: 'AURU 482113 9', logo: 'white'});
      mountAt(g, tt.group, 0, 0);
      mountAt(g, ch.group, chX, 0);
      mountAt(g, hero.group, chX + ch.boxX, 0, 0, ch.deckY);
      return {group: g, tt, ch};
    },
  },
  {
    id: 'prime-mover',
    cat: 'Trucks & Trailers',
    name: 'Prime Mover (6x4) + Skeletal',
    scaleClass: 'real',
    tags: ['prime mover', 'truck', 'skeletal', 'reefer'],
    cam: {y: 2, d: 42},
    build: () => {
      const g = new THREE.Group();
      const pm = V.buildToyPrimeMover();
      const sk = V.buildToySkeletalTrailer();
      const skX = -2.3 - sk.kingpin;
      const box = PR.buildToyContainer({color: TOY.teal, id: 'KSTU 305528 5', logo: 'white', reefer: true});
      mountAt(g, pm.group, 0, 0);
      mountAt(g, sk.group, skX, 0);
      mountAt(g, box.group, skX + sk.boxX, 0, 0, sk.deckY);
      return {group: g, pm, sk};
    },
  },
  {
    id: 'cab-over-tractor',
    cat: 'Trucks & Trailers',
    name: 'Cab-Over Road Tractor + Skeletal',
    scaleClass: 'real',
    tags: ['cab-over', 'road tractor', 'truck', 'skeletal'],
    cam: {y: 2, d: 42},
    build: () => {
      const g = new THREE.Group();
      const rc = V.buildToyRedCabTractor();
      const sk = V.buildToySkeletalTrailer();
      const skX = rc.fifth.x - sk.kingpin;
      const box = PR.buildToyContainer({color: TOY.orange, id: 'AURU 482113 9', logo: 'white'});
      mountAt(g, rc.group, 0, 0);
      mountAt(g, sk.group, skX, 0);
      mountAt(g, box.group, skX + sk.boxX, 0, 0, sk.deckY);
      return {group: g, rc, sk};
    },
  },
  {
    id: 'police-cruiser',
    cat: 'Trucks & Trailers',
    name: 'Highway Patrol Cruiser (479)',
    scaleClass: 'real',
    tags: ['police', 'car', 'patrol', 'cruiser'],
    cam: {y: 1, d: 18},
    build: () => V.buildToyPoliceCruiser(),
  },
  {
    id: 'dump-truck',
    cat: 'Trucks & Trailers',
    name: 'Bulk Dump Truck (10-Wheeler)',
    scaleClass: 'real',
    tags: ['dump', 'truck', 'bulk', '10-wheeler'],
    cam: {y: 2.5, d: 22},
    build: () => V.buildToyDumpTruck(),
  },
  {
    id: 'grain-tipper',
    cat: 'Trucks & Trailers',
    name: 'Grain Tipper 8x4 (Scania P410 + Hyva slideKAP)',
    scaleClass: 'real',
    tags: ['grain', 'tipper', '8x4', 'scania', 'bulk', 'tarp'],
    cam: {y: 3, d: 26},
    build: () => V.buildToyGrainTipper(),
    animate: (tt, t) => animateGrainTipper(tt, t),
  },
  {
    id: 'mafi-spmt',
    cat: 'Trucks & Trailers',
    name: 'Mafi Roll Trailer + SPMT',
    scaleClass: 'real',
    tags: ['mafi', 'roll trailer', 'spmt', 'iso tank', 'flat rack'],
    cam: {y: 2.5, d: 34},
    build: () => {
      const g = new THREE.Group();
      mountAt(g, V.buildToyMafiTrailer().group, 0, 4);
      mountAt(g, V.buildToySPMT().group, 0, -4);
      mountAt(g, PR.buildToyContainer({len: PR.BOX.L20, type: 'isoTank', color: TOY.blue}).group, -16, 4);
      mountAt(g, PR.buildToyContainer({len: PR.BOX.L40, type: 'flatRack', color: TOY.orange}).group, -20, -4);
      return {group: g};
    },
  },

];

export {E_TRUCKS};
