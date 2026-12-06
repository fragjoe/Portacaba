// Portmap section: the ships at their berths and at anchor, passenger and ferry craft, the anchorage.

import * as S from '../../../models/ships.js';
import {buildToyExcavator} from '../../../models/vehicles.js';
import {WATER, buildToyPBB, buildToyTransitShed, buildToyLinkspan, buildToyGangway, buildToyBittWrap, buildToyMooringLine, buildToyQuayWrap} from '../../../models/infra.js';
import {P} from '../geometry.js';
import {buildContainerField} from '../../../models/props.js';
import {PB} from '../pb-layout.js';
import * as THREE from 'three';

const PI = Math.PI;

export async function buildFleet({onStep, markMovable, add, ticks, pierB, root}) {
  await onStep?.(68, 'Ships & Fleet');
  // ---------------------------------------------------------------- ships at their berths and at anchor
  const ships = [];
  const moor = (o, x, z, ry, ride = 1, extra = null) => {
    add(o.group, x, z, ry, WATER + ride);
    const f = S.buildWaterline(o, {y: -ride});
    o.group.add(f.mesh);
    ticks.push(f.tick);
    if (o.bob) ticks.push(o.bob);
    extra?.(o);
    ships.push(o);
    return o;
  };
  const load = (o) => o.group.add(buildContainerField(S.shipLoad(o)).group);
  // pier B's container ships: their deck loads as slots ({id, bay, row, x, z (ship-local), tiers}), the cranes linked to
  // their ship, four mooring lines each from the bitts on the quay side to the bollards (head and stern lines)
  let shipIdx = 0;
  for (const side of [-1, 1]) for (const zc of PB.berths) {
    if (side < 0 && zc === PB.sc.berth) continue; // West-North berth cleared for 5 parked Megamax STS cranes
    await onStep?.(68 + shipIdx++, 'Ships & Fleet');
    const o = moor(S.buildToyShip(), side * PB.shipX, zc, PI / 2, 1.6);
    const loadList = S.shipLoad(o);
    const sl = new Map();
    loadList.forEach((b, i) => {
      const id = `${o.bays.indexOf(b.x)}.${o.rows.indexOf(b.z)}`;
      if (!sl.has(id)) sl.set(id, {id, bay: b.x, row: b.z, x: b.x, z: b.z, tiers: []});
      sl.get(id).tiers.push(i);
    });
    const field = buildContainerField(loadList);
    o.group.add(field.group);
    const entry = {ship: o, side: side < 0 ? 'W' : 'E', x: side * PB.shipX, z: zc, field, slots: [...sl.values()], toWorld: (v) => o.group.localToWorld(v.clone())};
    pierB.ships.push(entry);
    for (const c of pierB.cranes) if (c.side === entry.side && c.berth === zc) c.ship = entry;
    o.group.updateMatrixWorld(true);
    // route mooring lines: winch (if present) -> existing twin bitt (wrapped) -> existing fairlead -> quay bollard (wrapped)
    const clampBollard = (zt) => {
      const zb = -562 + 15 * Math.round((zt + 562) / 15);
      return Math.max(-562, Math.min(-7, zb));
    };
    const lineGroups = [[-8, -18], [18], [-12], [10, 25]];
    const stations = o.mooring ?? [];
    for (let i = 0; i < Math.min(4, stations.length); i++) {
      const s = stations[i];
      const zChock = -side * (o.hull.w(s.chockX, s.chockY) + (i === 1 || i === 2 ? 0.24 : 0.14));
      const wBitt = o.group.localToWorld(new THREE.Vector3(s.bitt.x, s.bitt.y, -side * s.bitt.z));
      const wBittBase = o.group.localToWorld(new THREE.Vector3(s.bitt.x, s.baseY, -side * s.bitt.z));
      const wChock = o.group.localToWorld(new THREE.Vector3(s.chockX, s.chockY, zChock));
      if (s.winch) {
        const wWinch = o.group.localToWorld(new THREE.Vector3(s.winch.x, s.winch.y, -side * s.winch.z));
        root.add(buildToyMooringLine(wWinch, wBitt, {sag: 0}));
      }
      root.add(buildToyBittWrap(wBittBase, {turns: s.turnsBitt, dx: s.dx, rp: s.rp, tube: s.tube, ry: Math.PI / 2}));
      root.add(buildToyMooringLine(wBitt, wChock, {sag: 0}));
      for (const dz of lineGroups[i]) {
        const zb = clampBollard(wChock.z + dz);
        root.add(buildToyMooringLine(wChock, new THREE.Vector3(side * (149.2 + 0.45), 0.54 + (s.turnsQuay - 1) * 0.1, zb), {sag: i === 1 || i === 2 ? 0.35 : 1}));
        root.add(buildToyQuayWrap(new THREE.Vector3(side * 149.2, 0.54, zb), {turns: s.turnsQuay}));
      }
    }
    // ship-to-quay accommodation gangway through the stern rail gate (z = zc+79.1..zc+86.5), outboard of hull & clear of rail/cope/bollards
    const gx = -79.1;
    const hullEdge = PB.shipX - o.hull.w(gx, o.deckY);
    root.add(buildToyGangway(
      new THREE.Vector3(side * (hullEdge - 0.72), WATER + 1.6 + o.deckY + 0.08, zc - gx),
      new THREE.Vector3(side * 147.57, 0.05, zc + 86.5),
      {width: 0.95, bridgeSide: -side},
    ));
  }
  for (const z of [-480, -300, -120]) moor(S.buildToyCargoShip(), 330, z, PI / 2, 1);
  await onStep?.(71, 'Ships & Fleet');
  markMovable('KESTREL BULK', moor(S.buildToyBulkCarrier({name: 'KESTREL BULK'}), 592, -320, -PI / 2, 3).group);
  moor(S.buildToyBulkCarrier(), -320, -340, -PI / 2, 3);
  moor(S.buildToyCoalBarge({name: 'KALBAR 301'}), -588, -300, PI / 2, 1.2);
  add(buildToyExcavator().group, -588, -300, 0.5, WATER + 3.2);
  moor(S.buildToyTugBarge({name: 'TB KIJING 01'}), -588, -372, PI / 2, 0);
  moor(S.buildToyCPOBarge({name: 'CPO 4501'}), -806, -660, PI / 2, 1.0);
  moor(S.buildToyCPOBarge({name: 'CPO 4502'}), -806, -480, PI / 2, 1.0);
  moor(S.buildToyLNGCarrier(), ...P(129, 325), PI / 2, 1.5);
  moor(S.buildToyOilTanker(), ...P(133, 265), PI / 2, 0.4);
  moor(S.buildToyRoRo(), 747, -18, 0, 1);
  await onStep?.(73, 'Passenger & Ferry');
  // Cruise sideways near Ro-Ro facing KP-2; Ro-Pax & Linkspan on straight north quay
  moor(S.buildToyPassengerShip(), 984, -320, PI / 2, 0.4);
  add(buildToyPBB().group, 1012, -320, PI);
  add(buildToyTransitShed({length: 84, width: 34, height: 10}).group, 1040, -320, PI / 2);
  moor(S.buildToyFerry(), 1190, -542, -PI / 2, 0.5);
  add(buildToyLinkspan().group, 1190, -510, -PI / 2);
  moor(S.buildToyLivestockCarrier(), -456, -602, 0, 1.0);
  await onStep?.(75, 'Anchorage');
  // Detached breakwater inner layby & patrol/service craft
  moor(S.buildToyCargoShip({name: 'LAYBY TRADER'}), ...P(415, 187), 0, 1);
  moor(S.buildToyTugboat({name: 'FIRE TUG 01'}), ...P(475, 186), 0, 0);
  moor(S.buildToyTugboat({name: 'NB TUG 3'}), ...P(218, 226), 0, 0);
  moor(S.buildToyTugboat({name: 'NB TUG 5'}), ...P(245, 226), 0, 0);
  moor(S.buildToyPilotBoat(), ...P(272, 226), 0, 0);
  moor(S.buildToyShip({name: 'KESTREL CROWN'}), 900, -1700, 0.6, 1.6, load);
  moor(S.buildToyCargoShip({name: 'NORTHBAY SPIRIT'}), 1450, -1900, 0.3, 1);
  moor(S.buildToyBulkCarrier({name: 'AURORA BULKER'}), 1250, -1480, 0.5, 4);
  moor(S.buildToyOilTanker({name: 'KESTREL TIDE'}), -1400, -1850, 0.2, 0.4);
  return {ships};
}
