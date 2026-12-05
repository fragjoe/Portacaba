// Portmap section: pier C (warehouses, mobile harbor cranes, open storage) and the rail depot.

import {buildToyTransitShed, buildToyPierCOpenStorage, buildToyHMC, PORT_COLORS} from '../../../models/infra.js';
import {buildToyMafiTrailer, buildToySPMT} from '../../../models/vehicles.js';
import {tpl, rb} from '../../../core/parts.js';
import {toyMat, TOY} from '../../../core/style.js';
import {P} from '../geometry.js';

const PI = Math.PI;
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});

export async function buildPierCAndRail({onStep, ticks, add, root}) {
  await onStep?.(56, 'Pier C');
  const movables = [];
  const markMovable = (name, g) => { g.userData.movableName = name; movables.push(g); return g; };
  // ---------------------------------------------------------------- pier C: warehouses, HMC and open storage
  const shed1 = buildToyTransitShed({length: 120, width: 46, height: 15});
  const shed2 = buildToyTransitShed({length: 120, width: 46, height: 15});
  ticks.push(shed1.tick, shed2.tick);
  markMovable('Transit Shed 1', add(shed1.group, 414, -120.6, (270 * PI) / 180));
  markMovable('Transit Shed 2', add(shed2.group, 414, -249.3, PI / 2));
  // 4 parked HMCs lined up at Pier C south-east apron (facing north +90 deg)
  for (const [n, x, z] of [['01', 494.8, -10.5], ['02', 507.5, -10.6], ['03', 520.8, -10.5], ['04', 534.6, -10.5]]) {
    markMovable(`MHC ${n}`, add(buildToyHMC({number: n, outriggersDeployed: false, luff: 1.38, hoist: 5.5}).group, x, z, PI / 2));
  }
  markMovable('Mafi Trailer', add(buildToyMafiTrailer().group, 417.2, -47.1, PI / 2));
  markMovable('SPMT', add(buildToySPMT().group, 422.2, -45.9, PI / 2));
  const pierCYardPos = {
    'B01-1 (Coil)': [389.9, -56.5], 'B01-2 (Coil)': [403.4, -56.4], 'B01-3 (Coil)': [390.0, -54.4], 'B01-4 (Coil)': [403.5, -54.3],
    'B02-1 (Coil)': [390.1, -52.1], 'B02-2 (Coil)': [403.5, -52.1], 'B02-3 (Coil)': [390.0, -50.2], 'B02-4 (Coil)': [403.6, -50.2],
    'B03-1 (Coil)': [390.1, -48.3], 'B03-2 (Coil)': [403.6, -48.2], 'B03-3 (Coil)': [390.1, -46.5], 'B03-4 (Coil)': [403.6, -46.4],
    'B04-1 (Plate)': [390.6, -42.3], 'B04-2 (Plate)': [403.6, -42.3], 'B04-3 (Plate)': [390.6, -37.6], 'B04-4 (Plate)': [403.5, -37.7],
    'B05-1 (Plate)': [390.8, -32.9], 'B05-2 (Plate)': [403.6, -33.0], 'B05-3 (Plate)': [390.9, -28.2], 'B05-4 (Plate)': [403.5, -28.0],
    'B06-1 (Pipe)': [391.4, -17.5], 'B06-2 (Pipe)': [403.5, -23.2], 'B06-3 (Pipe)': [391.3, -23.0], 'B06-4 (Pipe)': [403.5, -17.5],
    'B07-1 (HBeam)': [391.4, -13.6], 'B07-2 (HBeam)': [403.3, -13.7], 'B07-3 (HBeam)': [391.4, -10.0], 'B07-4 (HBeam)': [403.3, -9.8], // box-ok: cargo coordinates
  };
  const openYard = buildToyPierCOpenStorage();
  for (const item of openYard.items) {
    const [ix, iz] = pierCYardPos[item.name] ?? [455 + item.x, -122 + item.z];
    markMovable(item.name, add(item.group, ix, iz, 0));
  }

  await onStep?.(62, 'Rail Depot');
  // ---------------------------------------------------------------- the rail depot (one central depot, no rails on the piers)
  tpl('map-rail', (Pp) => {
    const rail = toyMat('#3d4149', {rough: 0.45, metal: 0.35});
    const [x0, z0] = P(222, 466);
    const [x1] = P(306, 466);
    for (let k = 0; k < 6; k++) Pp.ext(rail, x0, x1, 0.4, 0.8, z0 + 18 + k * 14, z0 + 20 + k * 14, 0.05);
    const [mx] = P(240, 0);
    // the main line south: at grade, up a ramp onto a bridge over the toll road, down again
    const deck = toyMat(PORT_COLORS.concrete, {rough: 0.9});
    const tz = P(0, 505.5)[1];
    const B0 = tz - 33;
    const B1 = tz + 33;
    const R = 50;
    const H = 7;
    Pp.ext(rail, mx - 1, mx + 1, 0.4, 0.9, z0 + 90, B0 - R, 0.05);
    Pp.ext(rail, mx - 1, mx + 1, 0.4, 0.9, B1 + R, 1045, 0.05);
    Pp.ext(deck, mx - 5, mx + 5, H - 1.2, H, B0, B1, 0.3);
    Pp.ext(rail, mx - 1, mx + 1, H, H + 0.5, B0, B1, 0.05);
    for (const z of [tz - 22, tz + 22]) Pp.ext(deck, mx - 4, mx + 4, 0, H - 1.2, z - 1.5, z + 1.5, 0.3);
    const a = Math.atan2(H, R);
    const Lr = Math.hypot(H, R);
    for (const [zc, rx] of [[B0 - R / 2, -a], [B1 + R / 2, a]]) {
      Pp.add(deck, rb(10, 1.2, Lr, 0.3), mx, H / 2 - 0.6, zc, rx);
      Pp.add(rail, rb(2, 0.5, Lr, 0.05), mx, H / 2 + 0.25, zc, rx);
    }
    const silo = paint('#e9edf8', 0.5);
    Pp.cyl(silo, 10, 10, 28, x0 - 16, 14, z0 + 48, 'y', 20);
    const rmg = paint(TOY.blue, 0.46);
    for (const s of [-1, 1]) Pp.ext(rmg, (x0 + x1) / 2 + s * 4 - 1.5, (x0 + x1) / 2 + s * 4 + 1.5, 0, 22, z0 + 14, z0 + 60, 0.4);
    Pp.ext(rmg, (x0 + x1) / 2 - 6, (x0 + x1) / 2 + 6, 20, 24, z0 + 12, z0 + 62, 0.5);
  }, root);
  return {movables, markMovable};
}
