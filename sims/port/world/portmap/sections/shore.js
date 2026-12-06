// Portmap section: water, land, the detached breakwater and layby, navigation marks and water areas, zone pads.

import {buildToyWater, WATER, PORT_COLORS} from '../../../models/infra.js';
import * as THREE from 'three';
import {landShape, P, dashed, rectPts, circlePts, PX} from '../geometry.js';
import {toyMat, TOY} from '../../../core/style.js';
import {tpl, rb} from '../../../core/parts.js';

const PI = Math.PI;
const GROUND = '#b0afa9';
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});

export async function buildShore({onStep, root, ticks, concreteTex, outlines, add, pads}) {
  await onStep?.(16, 'Water & Land');
  // ---------------------------------------------------------------- water and land
  const water = buildToyWater({w: 10000, d: 8000, cx: 0, cz: -800});
  root.add(water.group);
  ticks.push(water.tick);
  const depth = -WATER + 6;
  const landGeo = new THREE.ExtrudeGeometry(landShape(), {depth, bevelEnabled: false, curveSegments: 24});
  landGeo.rotateX(-PI / 2);
  landGeo.translate(0, -depth, 0);
  // its own top material (not the shared cached one) so the page can recolour the ground
  const landMat = new THREE.MeshStandardMaterial({color: GROUND, map: concreteTex, roughness: 0.92});
  const land = new THREE.Mesh(landGeo, [landMat, toyMat(PORT_COLORS.concrete, {rough: 0.92})]);
  land.receiveShadow = true;
  root.add(land);
  // v4: T-head outer wave wall (no separate western breakwater needed) + green entrance light
  {
    const [hx, hz] = P(235, 195);
    const g = new THREE.Group();
    add(g, hx, hz, 0, WATER + 6);
    tpl('map-headlight-green', (Pp) => {
      Pp.cyl(paint('#4fbf7d'), 1.4, 1.8, 10, 0, 5, 0, 'y', 16);
      Pp.cyl(toyMat('#d0ffe0', {emissive: '#4fbf7d', rough: 0.3}), 1.2, 1.2, 1.4, 0, 10.7, 0, 'y', 12);
    }, g);
  }

  // ---------------------------------------------------------------- detached offshore breakwater (east) and layby apron
  const bw = [[580, 174], [310, 174]].map((p) => P(...p));
  tpl('map-breakwater', (Pp) => {
    const rock = toyMat('#85847e', {rough: 0.95});
    const crest = toyMat('#b3b1aa', {rough: 0.9});
    for (let i = 0; i < bw.length - 1; i++) {
      const [ax, az] = bw[i];
      const [bx, bz] = bw[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const ry = -Math.atan2(bz - az, bx - ax);
      Pp.add(rock, rb(len + 20, 9, 26, 4), (ax + bx) / 2, WATER + 1.5, (az + bz) / 2, 0, ry, 0);
      Pp.add(crest, rb(len + 6, 1.2, 8, 0.5), (ax + bx) / 2, WATER + 6.4, (az + bz) / 2, 0, ry, 0);
    }
    const [hx, hz] = bw[bw.length - 1];
    Pp.cyl(rock, 16, 19, 9, hx, WATER + 1.5, hz, 'y', 28);
    // Sheltered layby & patrol quay apron along the inner (south) face of the detached breakwater
    const [lx0, lz] = P(365, 178);
    const [lx1] = P(510, 178);
    Pp.ext(toyMat(PORT_COLORS.concrete, {rough: 0.92}), lx0, lx1, WATER, 0.2, lz, lz + 24, 0.6);
  }, root);
  {
    const [hx, hz] = bw[bw.length - 1];
    const g = new THREE.Group();
    add(g, hx, hz, 0, WATER + 6);
    tpl('map-headlight', (Pp) => {
      Pp.cyl(paint(TOY.red), 1.4, 1.8, 10, 0, 5, 0, 'y', 16);
      Pp.cyl(toyMat('#ffd0d0', {emissive: '#ff5a5a', rough: 0.3}), 1.2, 1.2, 1.4, 0, 10.7, 0, 'y', 12);
    }, g);
  }

  // ---------------------------------------------------------------- navigation marks and water areas
  const buoy = (x, z, color, cone) => {
    const g = new THREE.Group();
    add(g, x, z, 0, WATER);
    tpl(`map-buoy|${color}|${cone}`, (Pp) => {
      Pp.cyl(paint(color), 2.6, 3.0, 2.4, 0, 0.6, 0, 'y', 18);
      Pp.cyl(paint(color), 0.7, 0.9, 5, 0, 4, 0, 'y', 10);
      if (cone) Pp.cyl(paint(color), 0.01, 1.8, 2.6, 0, 7.6, 0, 'y', 14);
      else Pp.cyl(paint(color), 1.4, 1.4, 2.2, 0, 7.4, 0, 'y', 14);
    }, g);
    ticks.push((t) => (g.position.y = WATER + 0.25 * Math.sin(t * 1.4 + x * 0.01)));
  };
  for (const py of [72, 102, 132]) {
    buoy(...P(309, py), TOY.red, false);
    buoy(...P(261, py), '#4fbf7d', true);
  }
  buoy(...P(285, 48), '#f6f8fd', false);
  outlines.add(dashed(rectPts(...P(265, 40), ...P(305, 158)), '#5a6c9e'));
  outlines.add(dashed(circlePts(...P(316, 242), 44 * PX)));
  outlines.add(dashed(circlePts(...P(463, 292), 34 * PX)));
  outlines.add(dashed(circlePts(...P(335, 95), 15 * PX), '#534ab7'));
  outlines.add(dashed(rectPts(...P(285, 180), ...P(321, 202)), '#854f0b'));
  outlines.add(dashed(rectPts(...P(420, 48), ...P(632, 160))));
  outlines.add(dashed(rectPts(...P(45, 48), ...P(170, 120)), '#993c1d'));
  outlines.add(dashed(rectPts(...P(45, 135), ...P(115, 190)), '#993c1d'));
  outlines.add(dashed(rectPts(...P(48, 352), ...P(110, 410)), '#854f0b'));
  for (const px of [370, 392, 414, 436]) buoy(...P(px, 214 + (px - 370) * 0.18), TOY.yellow, false);
  // the pilot and tug lane: service basin, through the entrance, out to the boarding ground
  {
    const pts = [[262, 196], [286, 160], [333, 103]].map((p) => P(...p));
    const g = new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x, WATER + 0.5, z)));
    const l = new THREE.Line(g, new THREE.LineDashedMaterial({color: '#534ab7', dashSize: 30, gapSize: 18}));
    l.computeLineDistances();
    outlines.add(l);
  }

  // ---------------------------------------------------------------- zone pads on the land
  const pad = (px0, py0, px1, py1, color, y = 0.015, into = pads) => {
    const [x0, z0] = P(px0, py0);
    const [x1, z1] = P(px1, py1);
    const mat = into === pads
      ? new THREE.MeshStandardMaterial({color, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1})
      : toyMat(color, {rough: 0.95});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), mat);
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    m.receiveShadow = true;
    into.add(m);
    return m;
  };
  pad(110, 395, 228, 480, '#f3d2c4');
  pad(245, 290, 275, 385, '#d6ece4');
  pad(307, 290, 357, 385, '#d6ece4');
  pad(389, 290, 427, 385, '#d6ece4');
  pad(215, 385, 500, 465, '#e1e3ea');
  pad(215, 385, 240, 425, '#f1efe8', 0.025);
  pad(433, 385, 500, 465, '#bfe7d8', 0.025);
  pad(218, 462, 310, 498, '#d3d1c7', 0.025);
  pad(500, 305, 540, 375, '#dcdaf6');
  pad(535, 292, 580, 322, '#dcdaf6');
  pad(600, 282, 640, 310, '#f6e2b8');
  return {landMat, pad};
}
