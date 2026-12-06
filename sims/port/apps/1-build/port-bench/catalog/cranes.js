// Catalog entries: quay and gantry cranes.

import * as I from '../../../../models/infra.js';
import * as THREE from 'three';
import * as V from '../../../../models/vehicles.js';
import * as PR from '../../../../models/props.js';
import {TOY} from '../../../../core/style.js';
import {animateSTS} from './helpers.js';
import {animateGrabUnloader} from './gsu-cycle.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const E_CRANES = [
  // ── Quay & Gantry Cranes ──────────────────────────────────────────────────────────────────────
  {
    id: 'sts-quay-crane',
    cat: 'Quay & Gantry Cranes',
    name: 'Ship-to-Shore (STS) Quay Crane',
    scaleClass: 'real',
    tags: ['sts', 'crane', 'quay', 'gantry'],
    cam: {y: 25, d: 210},
    build: () => {
      const qc = I.buildToyQuayCrane();
      qc.setTrolley(-30);
      qc.setHoist(8);
      return qc;
    },
    animate: (inst, t) => animateSTS(inst, t),
  },
  {
    id: 'sts-panamax',
    cat: 'Quay & Gantry Cranes',
    name: 'Panamax STS Crane (13-15 rows)',
    scaleClass: 'real',
    tags: ['sts', 'panamax', 'crane', 'quay'],
    cam: {y: 20, d: 135},
    build: () => I.buildToyPanamaxSTS({number: 'P1'}),
    animate: (inst, t) => animateSTS(inst, t),
  },
  {
    id: 'sts-low-profile',
    cat: 'Quay & Gantry Cranes',
    name: 'Low-Profile STS (Shuttle Boom)',
    scaleClass: 'real',
    tags: ['sts', 'low-profile', 'shuttle', 'crane'],
    cam: {y: 22, d: 145},
    build: () => I.buildToyLowProfileSTS({number: 'L1'}),
    animate: (inst, t) => animateSTS(inst, t),
  },
  {
    id: 'sts-megamax',
    cat: 'Quay & Gantry Cranes',
    name: 'Megamax STS Crane (24+ rows)',
    scaleClass: 'real',
    tags: ['sts', 'megamax', 'crane', 'quay'],
    cam: {y: 40, d: 230},
    build: () => I.buildToyMegamaxSTS({number: 'M1'}),
    animate: (inst, t) => animateSTS(inst, t, {megamax: true}),
  },
  {
    id: 'level-luffing-crane',
    cat: 'Quay & Gantry Cranes',
    name: 'Level-Luffing Crane + Hopper',
    scaleClass: 'real',
    tags: ['luffing', 'crane', 'bulk', 'hopper'],
    cam: {y: 12, d: 78},
    build: () => I.buildToyLevelLuffingCrane(),
  },
  {
    id: 'stacker-reclaimer',
    cat: 'Quay & Gantry Cranes',
    name: 'Bucket-Wheel Stacker-Reclaimer',
    scaleClass: 'real',
    tags: ['bucket', 'stacker', 'reclaimer', 'bulk', 'coal'],
    cam: {y: 10, d: 95},
    build: () => I.buildToyStackerReclaimer(),
  },
  {
    id: 'hmc',
    cat: 'Quay & Gantry Cranes',
    name: 'Mobile Harbour Crane (HMC)',
    scaleClass: 'real',
    tags: ['hmc', 'mobile', 'harbour', 'crane', 'spreader', 'grab'],
    cam: {y: 18, d: 130},
    build: () => I.buildToyHMC(),
    animate: (hmc, t) => {
      const attList = ['spreader', 'hook', 'clamshell', 'orangePeel'];
      const phase = Math.floor(t / 4.0) % 4;
      const subT = (t % 4.0) / 4.0;
      hmc.setAttachment(attList[phase]);
      hmc.setQuickCoupling({
        landed: subT < 0.18 ? 1 : 0,
        locked: subT > 0.12 ? 1 : 0,
        plugged: subT > 0.1 ? 1 : 0,
      });
      hmc.setSlew(Math.sin(t * 0.35) * 0.55);
      hmc.setLuff(0.72 + Math.sin(t * 0.55) * 0.32);
      hmc.setHoist(14 + Math.sin(t * 0.8) * 6.5);
      hmc.setRotator(Math.sin(t * 0.65) * 0.9);
      hmc.setSpreaderMode([20, 40, 45][Math.floor(t / 1.4) % 3]);
      hmc.setGrabOpen(0.5 + 0.5 * Math.sin(t * 2.2));
      hmc.setHookSwivel(t * 1.2);
      hmc.setPendulum(Math.sin(t * 1.6) * 0.05, Math.cos(t * 1.3) * 0.04);
      const outT = 0.5 + 0.5 * Math.cos(t * 0.5);
      hmc.setOutriggers(clamp(outT * 1.4, 0, 1), clamp((outT - 0.35) * 1.6, 0, 1));
      const travelPhase = outT < 0.25;
      const travelBlend = clamp((0.25 - outT) / 0.1, 0, 1);
      hmc.setSteer(travelPhase ? 'crab' : 'straight', travelBlend * Math.sin(t * 1.4) * 0.55);
      if (travelPhase) hmc.roll(travelBlend * Math.sin(t * 1.4) * 0.04);
    },
  },
  {
    id: 'hmc-cradle',
    cat: 'Quay & Gantry Cranes',
    name: 'MHC Attachment Cradle',
    scaleClass: 'real',
    tags: ['cradle', 'spreader', 'hook', 'clamshell', 'orange peel', 'hmc'],
    cam: {y: 3, d: 34},
    build: () => {
      const hmcCradle = I.buildToyMHCQuayCradle({slots: ['spreader', 'hook', 'clamshell', 'orangePeel']});
      const cradleSpreader = I.buildSpreaderAttachment();
      cradleSpreader.setMode(20);
      hmcCradle.bays.get('spreader').mount.add(cradleSpreader.group);
      cradleSpreader.group.position.y = 1.15;
      hmcCradle.bays.get('hook').mount.add(I.buildHookAttachment().group);
      hmcCradle.bays.get('hook').mount.children[0].position.y = 3.4;
      hmcCradle.bays.get('clamshell').mount.add(I.buildClamshellAttachment().group);
      hmcCradle.bays.get('clamshell').mount.children[0].position.y = 3.35;
      hmcCradle.bays.get('orangePeel').mount.add(I.buildOrangePeelAttachment().group);
      hmcCradle.bays.get('orangePeel').mount.children[0].position.y = 3.3;
      return hmcCradle;
    },
  },
  {
    id: 'grab-ship-unloader',
    cat: 'Quay & Gantry Cranes',
    name: 'Grab Ship Unloader (Konecranes AGD class 1)',
    scaleClass: 'real',
    tags: ['grab', 'unloader', 'bulk', 'rope trolley', 'agd', 'gantry'],
    cam: {y: 24, d: 125},
    build: () => I.buildToyGrabShipUnloader(),
    // 48 s full-range cycle (gsu-cycle.js): open over hopper, trolley -3.1 -> -39, head 19.2 -> -9.88, close,
    // hoist, return, discharge, raise-park, boom 0 -> 85 deg, clamps off, travel +-6 m, clamps on, wind
    // warning/shutdown, storm pins in/out, boom down. Every move goes through the I1-I7 interlocks.
    animate: (gsu, t) => animateGrabUnloader(gsu, t),
  },
  {
    id: 'rtg-crane',
    cat: 'Quay & Gantry Cranes',
    name: 'Rubber-Tyred Gantry (RTG) Crane',
    scaleClass: 'real',
    tags: ['rtg', 'gantry', 'crane', 'yard'],
    cam: {y: 7, d: 80},
    build: () => {
      const g = new THREE.Group();
      const rtg = V.buildToyRTG();
      rtg.setTrolley(-4);
      rtg.setHoist(6);
      g.add(rtg.group);
      const field = PR.buildContainerField([
        {x: 0, z: -6, len: 16, color: TOY.blue}, {x: 0, z: -9.6, len: 16, color: TOY.white}, {x: 0, z: -6, y: 3.6, len: 16, color: TOY.teal},
        {x: 0, z: -2.4, len: 16, color: TOY.orange}, {x: 0, z: 1.2, len: 16, color: '#8fb0f7'}, {x: 0, z: 4.8, len: 16, color: '#2c3b6e'},
      ]);
      g.add(field.group);
      return {group: g, rtg};
    },
  },

];

export {E_CRANES};
