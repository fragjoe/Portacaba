// Catalog entries: terminal infrastructure.

import * as I from '../../../../models/infra.js';
import * as THREE from 'three';
import {mountAt} from './helpers.js';

const E_INFRA = [
  // ── Terminal Infra ────────────────────────────────────────────────────────────────────────────
  {
    id: 'truck-gate',
    cat: 'Terminal Infra',
    name: 'Truck Gate Complex',
    scaleClass: 'terminal',
    tags: ['gate', 'truck', 'barrier', 'infra'],
    cam: {y: 4, d: 85},
    build: () => {
      const gate = I.buildToyGate({lanes: [{z: -2, dir: 1}, {z: 2, dir: 1}, {z: 8, dir: -1}, {z: 12, dir: -1}]});
      gate.setBarrier(1, 1);
      return gate;
    },
  },
  {
    id: 'reefer-rack',
    cat: 'Terminal Infra',
    name: 'Reefer Gantry Rack',
    scaleClass: 'terminal',
    tags: ['reefer', 'rack', 'gantry', 'infra'],
    cam: {y: 3, d: 45},
    build: () => I.buildToyReeferRack({bays: 2}),
  },
  {
    id: 'terminal-office',
    cat: 'Terminal Infra',
    name: 'Terminal Office',
    scaleClass: 'real',
    tags: ['office', 'building', 'infra'],
    cam: {y: 5, d: 70},
    build: () => I.buildToyOffice(),
  },
  {
    id: 'light-mast',
    cat: 'Terminal Infra',
    name: 'High-Mast Lighting Tower',
    scaleClass: 'terminal',
    tags: ['light', 'mast', 'tower', 'bollard', 'infra'],
    cam: {y: 12, d: 60},
    build: () => I.buildToyLightMast({bollards: true}),
    animate: (lm, t) => {
      const lmPhase = (t % 8.0) / 8.0;
      const lmDown = lmPhase < 0.25 ? 0 : lmPhase < 0.5 ? (lmPhase - 0.25) / 0.25 : lmPhase < 0.75 ? 1 : 1 - (lmPhase - 0.75) / 0.25;
      lm.setCarriage(lmDown);
      lm.setDoor(lmDown > 0.85 ? (lmDown - 0.85) / 0.15 : 0);
    },
  },
  {
    id: 'security-fence',
    cat: 'Terminal Infra',
    name: 'Industrial Security Fence',
    scaleClass: 'real',
    tags: ['fence', 'security', 'infra'],
    cam: {y: 2, d: 34},
    build: () => I.buildToyIndustrialFence({length: 24}),
  },
  {
    id: 'bulk-conveyor',
    cat: 'Terminal Infra',
    name: 'Dry-Bulk Conveyor & Stockpile',
    scaleClass: 'terminal',
    tags: ['conveyor', 'stockpile', 'coal', 'transfer tower', 'bulk'],
    cam: {y: 6, d: 110},
    build: () => {
      const g = new THREE.Group();
      mountAt(g, I.buildToyConveyor({length: 48, height: 6.5}).group, 0, -12);
      mountAt(g, I.buildToyTransferTower({height: 18}).group, -3, -12);
      mountAt(g, I.buildToyStockpile({length: 56, width: 20, height: 6, material: 'coal'}).group, -24, 12);
      return {group: g};
    },
  },
  {
    id: 'jetty-dolphin',
    cat: 'Terminal Infra',
    name: 'Jetty Dolphin + Loading Arm',
    scaleClass: 'real',
    tags: ['jetty', 'dolphin', 'loading arm', 'manifold', 'tanker'],
    cam: {y: 4, d: 48},
    build: () => {
      const g = new THREE.Group();
      mountAt(g, I.buildToyBreastingDolphin().group, 0, -4);
      mountAt(g, I.buildToyMooringDolphin().group, 20, -4);
      mountAt(g, I.buildToyCatwalk({length: 20}).group, 0, -4);
      mountAt(g, I.buildToyLoadingArm().group, 0, 4);
      mountAt(g, I.buildToyFlexibleHoseManifold().group, -13, 4);
      return {group: g};
    },
  },
  {
    id: 'pneumatic-silos',
    cat: 'Terminal Infra',
    name: 'Pneumatic Alumina Silos',
    scaleClass: 'real',
    tags: ['silo', 'alumina', 'pneumatic', 'bulk'],
    cam: {y: 14, d: 88},
    build: () => I.buildToyPneumaticSilo(),
  },
  {
    id: 'transit-shed',
    cat: 'Terminal Infra',
    name: 'Multipurpose Transit Shed',
    scaleClass: 'real',
    tags: ['shed', 'warehouse', 'transit', 'building'],
    cam: {y: 8, d: 120},
    build: () => I.buildToyTransitShed(),
    animate: (shed, t) => {
      shed.setDoorOpen?.(0.5 - 0.5 * Math.cos(t * 1.2));
      shed.tick?.(t);
    },
  },
  {
    id: 'pier-c-open-storage',
    cat: 'Terminal Infra',
    name: 'Pier C Steel Open Storage',
    scaleClass: 'real',
    tags: ['yard', 'steel', 'coils', 'plates', 'pipes', 'storage'],
    cam: {y: 6, d: 160},
    build: () => I.buildToyPierCOpenStorage(),
  },
  {
    id: 'ropax-linkspan',
    cat: 'Terminal Infra',
    name: 'Ro-Pax Linkspan + Cruise PBB',
    scaleClass: 'real',
    tags: ['linkspan', 'pbb', 'ropax', 'cruise', 'passenger'],
    cam: {y: 6, d: 55},
    build: () => {
      const g = new THREE.Group();
      mountAt(g, I.buildToyLinkspan().group, -6, -10);
      mountAt(g, I.buildToyPBB().group, 6, 10);
      return {group: g};
    },
  },

];

export {E_INFRA};
