// Catalog entries: mobile cranes and container handlers.

import * as V from '../../../../models/vehicles.js';
import {buildToyForklift} from '../../../../models/vehicles.js';
import * as THREE from 'three';
import * as PR from '../../../../models/props.js';
import {TOY} from '../../../../core/style.js';

const E_HANDLERS = [
  // ── Mobile Cranes & Handlers ──────────────────────────────────────────────────────────────────
  {
    id: 'reach-stacker',
    cat: 'Mobile Cranes & Handlers',
    name: 'Reach Stacker (45 t)',
    scaleClass: 'terminal',
    tags: ['reach stacker', 'handler', 'container'],
    cam: {y: 4, d: 55},
    build: () => {
      const rs = V.buildToyReachStacker();
      rs.reach(11, 5.1);
      return rs;
    },
  },
  {
    id: 'straddle-carrier',
    cat: 'Mobile Cranes & Handlers',
    name: 'Straddle Carrier',
    scaleClass: 'terminal',
    tags: ['straddle', 'carrier', 'container'],
    cam: {y: 5, d: 50},
    build: () => {
      const g = new THREE.Group();
      const sc = V.buildToyStraddleCarrier();
      const scBox = PR.buildToyContainer({color: TOY.blue});
      sc.setLift(5.0);
      scBox.group.position.y = 5.0 - PR.BOX.H;
      g.add(sc.group, scBox.group);
      return {group: g, sc};
    },
  },
  {
    id: 'empty-handler',
    cat: 'Mobile Cranes & Handlers',
    name: 'Empty Container Handler (ECH)',
    scaleClass: 'terminal',
    tags: ['ech', 'empty', 'handler', 'container'],
    cam: {y: 4, d: 42},
    build: () => V.buildToyEmptyHandler(),
  },
  {
    id: 'forklift',
    cat: 'Mobile Cranes & Handlers',
    name: 'Counterbalance Forklift',
    scaleClass: 'gse',
    tags: ['forklift', 'gse', 'pallet'],
    cam: {y: 1.5, d: 24},
    build: () => buildToyForklift(),
  },
  {
    id: 'excavator',
    cat: 'Mobile Cranes & Handlers',
    name: 'Crawler Excavator (PC200)',
    scaleClass: 'terminal',
    tags: ['excavator', 'pc200', 'bulk', 'earthmoving'],
    cam: {y: 2.5, d: 20},
    build: () => V.buildToyExcavator(),
  },
  {
    id: 'wheel-loader',
    cat: 'Mobile Cranes & Handlers',
    name: 'Wheel Loader (Bulk)',
    scaleClass: 'terminal',
    tags: ['loader', 'wheel loader', 'bulk'],
    cam: {y: 2.5, d: 20},
    build: () => V.buildToyWheelLoader(),
  },

];

export {E_HANDLERS};
