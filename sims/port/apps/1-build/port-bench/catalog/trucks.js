// Catalog entries: trucks, trailers and yard tractors.

import * as THREE from 'three';
import * as V from '../../../../models/vehicles.js';
import * as PR from '../../../../models/props.js';
import {TOY} from '../../../../core/style.js';
import {mountAt} from './helpers.js';

const E_TRUCKS = [
  // ── Trucks & Trailers ─────────────────────────────────────────────────────────────────────────
  {
    id: 'terminal-tractor',
    cat: 'Trucks & Trailers',
    name: 'Terminal Tractor + Yard Chassis',
    scaleClass: 'terminal',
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
    scaleClass: 'terminal',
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
    scaleClass: 'terminal',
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
    scaleClass: 'terminal',
    tags: ['police', 'car', 'patrol', 'cruiser'],
    cam: {y: 1, d: 18},
    build: () => V.buildToyPoliceCruiser(),
  },
  {
    id: 'dump-truck',
    cat: 'Trucks & Trailers',
    name: 'Bulk Dump Truck (10-Wheeler)',
    scaleClass: 'terminal',
    tags: ['dump', 'truck', 'bulk', '10-wheeler'],
    cam: {y: 2.5, d: 22},
    build: () => V.buildToyDumpTruck(),
  },
  {
    id: 'mafi-spmt',
    cat: 'Trucks & Trailers',
    name: 'Mafi Roll Trailer + SPMT',
    scaleClass: 'terminal',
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
