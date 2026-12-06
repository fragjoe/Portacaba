// Catalog entries: landscaping, harbor craft, cargo ships, tankers, ro-ro and passenger vessels.

import * as THREE from 'three';
import * as I from '../../../../models/infra.js';
import * as S from '../../../../models/ships.js';
import * as PR from '../../../../models/props.js';
import {mountAt, shipEntry} from './helpers.js';

const E_MISC = [
  // ── Landscaping · Trees ───────────────────────────────────────────────────────────────────────
  {
    id: 'trees-all',
    cat: 'Landscaping · Trees',
    name: 'Trees Showcase (All)',
    scaleClass: 'real',
    tags: ['trees', 'grove', 'landscaping', 'vegetation'],
    cam: {y: 5, d: 105},
    build: () => {
      const g = new THREE.Group();
      I.TREE_VARIANTS.forEach((variant, i) => {
        mountAt(g, I.buildToyTree({variant, seed: i + 1}).group, -36 + i * 12, -8);
      });
      const grove = [
        ['broadleaf', -14, 8, 1.05, 11], ['pine', -7, 13, 0.95, 12], ['birch', 0, 7, 1.0, 13],
        ['umbrella', 7, 13, 1.0, 14], ['cypress', 14, 8, 0.9, 15], ['blossom', -4, 17, 0.88, 16],
        ['pine', 4, 18, 0.82, 17], ['shrub', -9, 7, 1.0, 18], ['shrub', 10, 14, 0.85, 19],
      ];
      for (const [variant, tx, tz, scale, seed] of grove) {
        mountAt(g, I.buildToyTree({variant, scale, seed}).group, tx, tz, seed * 0.7);
      }
      return {group: g};
    },
  },
  ...[
    ['tree-broadleaf', 'Broadleaf Oak', 'broadleaf', 5, 24, 1],
    ['tree-birch', 'Birch Pair', 'birch', 4.5, 22, 2],
    ['tree-blossom', 'Blossom Tree', 'blossom', 3.8, 20, 3],
    ['tree-cypress', 'Cypress Column', 'cypress', 5.5, 24, 4],
    ['tree-pine', 'Tiered Pine', 'pine', 5.5, 25, 5],
    ['tree-umbrella', 'Umbrella Pine', 'umbrella', 6, 28, 6],
    ['tree-shrub', 'Flowering Shrub', 'shrub', 1.5, 12, 7],
  ].map(([id, name, variant, y, d, seed]) => ({
    id,
    cat: 'Landscaping · Trees',
    name,
    scaleClass: 'real',
    tags: ['tree', variant, 'landscaping'],
    cam: {y, d},
    build: () => I.buildToyTree({variant, seed}),
  })),

  // ── Harbor Craft ──────────────────────────────────────────────────────────────────────────────
  shipEntry('asd-tug', 'Harbor Craft', 'ASD Tugboat (28 m)', S.buildToyTugboat),
  shipEntry('pilot-boat', 'Harbor Craft', 'Pilot Boat 2700 (27 m)', S.buildToyPilotBoat),
  shipEntry('barge-tug', 'Harbor Craft', 'Barge Tug (27 m)', S.buildToyTugBarge),

  // ── Container & Cargo ─────────────────────────────────────────────────────────────────────────
  shipEntry('ship-gearless', 'Container & Cargo', 'Container · Gearless (214 m)', S.buildToyShip, (o) => {
    o.group.add(PR.buildContainerField(S.shipLoad(o)).group);
  }),
  shipEntry('feeder-1000', 'Container & Cargo', 'Feeder 1,000 TEU (140 m)', S.buildToyFeeder1000),
  shipEntry('general-cargo', 'Container & Cargo', 'General Cargo (140 m)', S.buildToyCargoShip),
  shipEntry('livestock-carrier', 'Container & Cargo', 'Livestock Carrier (120 m)', S.buildToyLivestockCarrier),
  shipEntry('coal-barge', 'Container & Cargo', 'Coal Barge 300 ft (91 m)', S.buildToyCoalBarge),
  shipEntry('bulk-carrier', 'Container & Cargo', 'Bulk Carrier (190 m)', S.buildToyBulkCarrier),

  // ── Tankers ───────────────────────────────────────────────────────────────────────────────────
  shipEntry('cpo-barge', 'Tankers', 'CPO Barge 4,500 t (75 m)', S.buildToyCPOBarge),
  shipEntry('small-tanker', 'Tankers', 'Small Tanker 15,000 t (145 m)', S.buildToySmallTanker),
  shipEntry('oil-tanker', 'Tankers', 'Crude Oil Tanker (230 m)', S.buildToyOilTanker),
  shipEntry('lng-carrier', 'Tankers', 'LNG Carrier · Moss (260 m)', S.buildToyLNGCarrier),

  // ── Ro-Ro & Passenger ─────────────────────────────────────────────────────────────────────────
  shipEntry('ropax-ferry', 'Ro-Ro & Passenger', 'Ro-Pax Ferry (120 m)', S.buildToyFerry),
  shipEntry('cruise-ship', 'Ro-Ro & Passenger', 'Cruise Ship (230 m)', S.buildToyPassengerShip),
  shipEntry('roro-carrier', 'Ro-Ro & Passenger', 'Ro-Ro Car Carrier (200 m)', S.buildToyRoRo),
];

export {E_MISC};
