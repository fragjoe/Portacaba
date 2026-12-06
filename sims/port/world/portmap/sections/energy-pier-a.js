// Portmap section: the energy zone (SW tank farm, Dermaga T) and pier A (west coal, east clean bulk).

import {tpl} from '../../../core/parts.js';
import {buildToyFlexibleHoseManifold, buildToyStockpile, buildToyStackerReclaimer, buildToyLevelLuffingCrane, buildToyConveyor, buildToyTransferTower, buildToyPneumaticSilo, buildToyTransitShed, PORT_COLORS, buildToyLoadingArm} from '../../../models/infra.js';
import {P} from '../geometry.js';
import {buildToyWheelLoader, buildToyDumpTruck} from '../../../models/vehicles.js';
import {TOY, toyMat} from '../../../core/style.js';
import * as THREE from 'three';

const PI = Math.PI;
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});

export async function buildEnergyAndPierA({onStep, root, add, ticks}) {
  await onStep?.(30, 'Energy Zone');
  // ---------------------------------------------------------------- the energy zone: SW tank farm + Dermaga T (west dolphins, east barges)
  tpl('map-energy', (Pp) => {
    const white = paint(TOY.white, 0.5);
    const bund = toyMat('#d9b8a8', {rough: 0.95});
    // LNG full containment tanks and LPG spheres on SW mainland at T-stem root
    for (const [px, py] of [[135, 425], [155, 425]]) {
      const [x, z] = P(px, py);
      Pp.cyl(white, 43, 43, 40, x, 20, z, 'y', 40);
      Pp.add(white, new THREE.SphereGeometry(43, 32, 10, 0, PI * 2, 0, PI / 2), x, 40, z, 0, 0, 0, 1, 0.3, 1);
    }
    for (const [px, py] of [[135, 455], [148, 455]]) {
      const [x, z] = P(px, py);
      Pp.add(white, new THREE.SphereGeometry(9, 18, 12), x, 12, z);
      Pp.cyl(toyMat('#8a93ad', {rough: 0.6}), 0.6, 0.6, 6, x, 3, z, 'y', 8);
    }
    // oil, product and CPO tanks in bunds on SW mainland
    for (const [px, py, r] of [[205, 415, 28], [220, 415, 24], [205, 442, 24], [220, 442, 20], [205, 465, 20]]) {
      const [x, z] = P(px, py);
      Pp.ext(bund, x - r - 6, x + r + 6, 0, 1.6, z - r - 6, z + r + 6, 0.6);
      Pp.cyl(white, r * 0.98, r, 18, x, 9, z, 'y', 32);
      Pp.cyl(toyMat('#c9cfe0', {rough: 0.6}), r * 0.9, r * 0.9, 0.6, x, 18.2, z, 'y', 32);
    }
    // Pipe rack along the T-stem from SW tank farm out to T-head & jetties
    const pipe = paint('#d6dce6', 0.45);
    const [rx0, rz0] = P(182, 415);
    const [, rz1] = P(182, 210);
    for (const dx of [-4, 0, 4]) Pp.ext(pipe, rx0 + dx - 0.6, rx0 + dx + 0.6, 1.2, 2.4, rz1, rz0, 0.1);

    // West side of Dermaga T: open-pile jetties + breasting & mooring dolphins (large ships stay off solid wall)
    const deck = toyMat(PORT_COLORS.concrete, {rough: 0.9});
    const dolph = toyMat('#7d8399', {rough: 0.8});
    for (const [p0, p1, ship] of [[[175, 265], [140, 265], 'oil'], [[175, 325], [136, 325], 'lng']]) {
      const [x0, z0] = P(...p0);
      const [x1, z1] = P(...p1);
      Pp.ext(deck, Math.min(x0, x1), Math.max(x0, x1), -1.2, 0.2, Math.min(z0, z1) - 4, Math.max(z0, z1) + 4, 0.4);
      Pp.ext(deck, x1 - 6, x1 + 26, -1.4, 0.4, z1 - 18, z1 + 18, 0.6);
      for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x += 24) Pp.cyl(dolph, 0.9, 0.9, 6, x, -3.5, z0, 'y', 8);
      const L = ship === 'lng' ? 260 : 230;
      for (const k of [-0.18, 0.18]) Pp.cyl(dolph, 5, 5, 6, x1 - 4, -1.4, z1 + k * L, 'y', 14);
      for (const k of [-0.42, 0.42]) Pp.cyl(dolph, 4, 4, 5, x1 - 2, -1.6, z1 + k * L, 'y', 14);
    }
  }, root);
  for (const [px, py] of [[140, 265], [136, 325]]) {
    const [jx, jz] = P(px, py);
    add(buildToyLoadingArm({arms: 3}).group, jx + 6, jz, PI / 2, 0.4);
  }
  // East side of Dermaga T (sheltered by T-head): CPO barge hose manifolds
  add(buildToyFlexibleHoseManifold({lines: 3}).group, P(195, 275)[0] - 4, P(195, 275)[1], -PI / 2);
  add(buildToyFlexibleHoseManifold({lines: 3}).group, P(195, 305)[0] - 4, P(195, 305)[1], -PI / 2);

  // (old v3 headland shipyard/service pontoons removed in v4; service craft now shelter under Dermaga T-head)

  await onStep?.(36, 'Pier A');
  // ---------------------------------------------------------------- pier A (228x570 m = Pier C): west dirty coal, east clean silos & closed shed, livestock at head
  add(buildToyStockpile({length: 210, width: 24, height: 6, material: 'coal'}).group, -482, -295, PI / 2);
  const srA = buildToyStackerReclaimer();
  add(srA.group, -452, -295, PI / 2);
  const llc1 = buildToyLevelLuffingCrane({railGauge: 6});
  const llc2 = buildToyLevelLuffingCrane({railGauge: 6});
  add(llc1.group, -562, -245, PI / 2);
  add(llc2.group, -562, -345, PI / 2);
  ticks.push((t) => {
    srA.setWheel(t * 0.8);
    llc1.setSlew(0.35 * Math.sin(t * 0.35));
    llc2.setSlew(-0.3 * Math.sin(t * 0.35 + 1.1));
  });
  add(buildToyConveyor({length: 340, height: 6.5}).group, -536, -130, PI / 2);
  add(buildToyTransferTower({height: 18}).group, -536, -125);
  add(buildToyPneumaticSilo({silos: 4, radius: 6.5, height: 28}).group, -386, -385, PI);
  add(buildToyTransitShed({length: 90, width: 16, height: 10}).group, -384, -190, PI / 2);
  add(buildToyWheelLoader().group, -462, -155, 0.4);
  add(buildToyDumpTruck().group, -432, -140, -PI / 2);
  tpl('map-pierA', (Pp) => {
    const pipe = paint('#cfd6e3', 0.45);
    // Short surface pneumatic pipe from east quay edge (-346) into the silo receiving hopper
    Pp.ext(pipe, -372, -346, 0.2, 0.65, -386, -384, 0.1);
    const pen = toyMat('#d9c3a0', {rough: 0.9});
    Pp.ext(pen, -550, -360, 0, 3, -560, -520, 0.6);
  }, root);
}
