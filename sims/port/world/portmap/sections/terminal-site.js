// Portmap section: the terminal's site: CFS, ISPS fence, trees, office and workshop, light masts, quay edges, rails and bollards.

import {buildToyOffice, buildToyIndustrialFence, buildToyPortTrees, buildToyLightMast, PORT_COLORS, WATER} from '../../../models/infra.js';
import {tpl, canvasTex} from '../../../core/parts.js';
import {buildToyTerminalTractor, buildToyForklift} from '../../../models/vehicles.js';
import {buildToyCargoTerminal} from '../../../models/infra/cfs-city.js';
import {LOGOS} from '../../../core/logos.js';
import {PB} from '../pb-layout.js';
import * as THREE from 'three';
import {TOY, toyMat} from '../../../core/style.js';

const PI = Math.PI;
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});

export async function buildTerminalSite({add, root, onStep, RN, RS, roadMat, roads, makePrng}) {
  {
    const cfs = buildToyCargoTerminal({docks: 4, stock: true, name: 'CFS', sign: [LOGOS.blue, 'CFS  ·  Container Freight Station']});
    add(cfs.group, 130, 75, -PI / 2);
    for (let i = 0; i < 4; i++) cfs.setDoor(i, i === 1 || i === 2 ? 1 : 0);
    const d = cfs.docks[1];
    add(buildToyForklift().group, 130 - d.z - 5, 75 + d.x, 0);

  }
  // pier B's ISPS fence: from the shore west of the pier along z 128 (between the ring and the forecourt) to gate B and
  // on to the shore between piers B and C, so the whole forecourt (the truck buffer, the CFS, the workshop) is inside
  // and gate B the only way in
  {
    const fence = (pts) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[i + 1];
        const len = Math.hypot(x1 - x0, z1 - z0);
        const n = Math.ceil(len / 30);
        for (let k = 0; k < n; k++) {
          const a = k / n;
          const b = (k + 1) / n;
          const fg = buildToyIndustrialFence({length: len / n}).group;
          fg.traverse((o) => { if (o.isMesh) o.castShadow = false; });
          add(fg, x0 + (x1 - x0) * (a + b) / 2, z0 + (z1 - z0) * (a + b) / 2, Math.atan2(-(z1 - z0), x1 - x0));
        }
      }
    };
    // (the gates' islands reach z -+6.2 about the lane: the fence meets them; between the gates it runs along the ring)
    const LZ = PB.laneZ;
    fence([[-175, 1], [-175, 120], [PB.gateIn, 120], [PB.gateIn, LZ - 6.2]]);
    fence([[PB.gateIn, LZ + 6.2], [PB.gateIn, 142.6], [PB.gateOut, 142.6], [PB.gateOut, LZ + 6.2]]);
    fence([[PB.gateOut, LZ - 6.2], [PB.gateOut, 120], [340, 120], [340, 1]]);
  }
  // trees: a row down the west side of the pre-gate lot, a grove in the CFS loop and east of the workshop, rows along
  // the inside of the ring (clear of the north link and the office)
  {
    const trees = [];
    let ts = 11;
    const tr = () => ((ts = (ts * 16807) % 2147483647) / 2147483647);
    const tree = (x, z) => trees.push({x: x + (tr() - 0.5) * 2, z: z + (tr() - 0.5) * 2, size: 0.9 + tr() * 0.5, rot: tr() * PI * 2});
    for (let z = 26; z <= 118; z += 13) tree(-170, z);
    for (const x of [-12, 12]) for (const z of [32, 44]) tree(x, z); // the strip between the in and out roads
    for (const x of [314, 330]) for (let z = 22; z <= 130; z += 15) tree(x, z);
    for (let x = -520; x <= 560; x += 20) {
      if (Math.abs(x + 360) < 16) continue;
      if (x > -84 && x < -40) continue;
      tree(x, RN + 20);
      tree(x, RS - 20);
    }
    root.add(buildToyPortTrees(trees));
  }
  // the terminal office inside the ring; the workshop on gate B's forecourt
  // the terminal office in the strip between gate B's in and out roads, its staff car park behind it
  add(buildToyOffice().group, 0, 58);
  {
    // (its own plane: the road meshes are built by now) with white car stalls along its north side
    const m = new THREE.Mesh(new THREE.PlaneGeometry(32, 22).rotateX(-PI / 2), roadMat);
    m.position.set(0, 0.04, 87);
    m.receiveShadow = true;
    roads.add(m);
    const stall = new THREE.MeshStandardMaterial({color: '#e2e6f0', roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    for (let x = -14; x <= 14.1; x += 3.5) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 7).rotateX(-PI / 2), stall);
      l.position.set(x, 0.055, 80.5);
      roads.add(l);
    }
  }
  tpl('map-workshop', (Pp) => {
    // the maintenance workshop for the yard equipment: a white shed, blue roof & fascia, sign, side windows & vents
    const wall = paint(TOY.white, 0.5);
    const roof = paint(TOY.blue, 0.46);
    const door = toyMat('#3a4466', {rough: 0.7});
    // east of the CFS loop, its doors facing west onto the loop's east leg
    Pp.ext(wall, 262, 298, 0, 14, 40, 84, 0.6);
    Pp.ext(roof, 261, 299, 14, 15.6, 39, 85, 0.4);
    for (const z of [51, 73]) Pp.ext(door, 261.8, 262.2, 0, 11, z - 6, z + 6, 0.1);
    for (const z of [48, 62, 76]) {
      Pp.ext(toyMat(TOY.glass, {rough: 0.15}), 297.8, 298.2, 7.5, 10.5, z - 3.5, z + 3.5, 0.08);
      Pp.cyl(toyMat('#cad2e6', {rough: 0.6}), 1.1, 1.3, 1.4, 280, 16.2, z, 'y', 14);
    }
    for (const x of [271, 287]) {
      for (const sz of [40, 84]) Pp.ext(toyMat(TOY.glass, {rough: 0.15}), x - 4, x + 4, 7.5, 10.5, sz - 0.2, sz + 0.2, 0.08);
    }
    Pp.text('WORKSHOP', {fg: '#ffffff', px: 120}, 1.15, 260.86, 14.8, 62, -PI / 2);
    Pp.ext(toyMat('#e9edf8', {rough: 0.9}), 255, 262, 0, 0.06, 40, 84, 0.02);
  }, root);
  add(buildToyTerminalTractor({number: '24'}).group, 258.0, 51, PI, 0.06);
  add(buildToyForklift().group, 258.5, 62, 0.25, 0.06);
  add(buildToyOffice({label: 'NORTHBAY RO-RO TERMINAL'}).group, 900, 560);
  await onStep?.(52, 'Pier B · Yard');
  // light masts: a row each side between the yard and the crane rails (about every 135 m), in the cross aisles (in the
  // gaps between the RTG blocks), along the gate road
  // gate B's forecourt: along the queue lane, the truck lot, by both gates, the CFS yard, the strip between the roads
  const masts = [[-290, 122], [-210, 122], [-168, 45], [-168, 95], [-125, 116], [125, 123], [0, 22], [0, 108], [100, 26], [200, 26], [262, 100]];
  for (const z of [-20, -155, -290, -425, -560]) masts.push([-102, z], ...(z === -155 ? [] : [[102, z]])); // (none by the empty depot's outer row)
  for (const z of [-176, -361]) for (const x of [-68, 0, 68]) masts.push([x, z]); // in the gaps between the blocks, by the aisles
  // piers A and C: masts just inside the loop lanes (pier A: between the east lane and the silos)
  for (const z of [-40, -260, -330]) masts.push([-392, z]);
  for (const z of [-40, -200, -390, -560]) masts.push([373, z], [526, z]);
  for (const [x, z] of masts) add(buildToyLightMast().group, x, z);
  // the quay edges of piers A and C: weathered yellow-black hazard edge, bollards every 15 m, fenders, safety line
  tpl('map-pierAC-quay', (Pp) => {
    const cope = toyMat('#c8922b', {rough: 0.85});
    const ink = toyMat('#25272b', {rough: 0.65});
    const beam = toyMat('#908e88', {rough: 0.92});
    const rail = toyMat(PORT_COLORS.rail, {rough: 0.38, metal: 0.45});
    const rubber = toyMat(PORT_COLORS.rubber, {rough: 0.88});
    const red = toyMat('#9c3b35', {rough: 0.7});
    const Z0 = -568;
    const Z1 = -2;
    for (const [xe, s] of [[-570, -1], [-342, 1], [342, -1], [570, 1]]) {
      const at = (d) => xe - s * d; // d metres in from the edge
      const copeX = xe === 570 ? 550.5 : at(6); // Pier C East: keep yellow safety line 2 m landward of crane rails (552.5..566.5)
      Pp.ext(cope, copeX - 0.15, copeX + 0.15, 0, 0.02, Z0, Z1, 0.01);
      for (let z = Z0 + 6; z < Z1; z += 15) {
        Pp.cyl(ink, 0.45, 0.55, 1.0, at(0.8), 0.5, z, 'y', 14);
        Pp.cyl(ink, 0.65, 0.65, 0.2, at(0.8), 1.05, z, 'y', 14);
        Pp.ext(rubber, at(-0.35) - 0.35, at(-0.35) + 0.35, WATER - 0.6, -0.6, z + 5, z + 10, 0.2);
        Pp.ext(red, at(-0.35) - 0.4, at(-0.35) + 0.4, -0.85, -0.6, z + 5.2, z + 9.8, 0.02); // box-ok: paint marks
      }
    }
    // Pier C East GSU crane rails (14 m gauge: landside x = 552.5, waterside x = 566.5)
    for (const rx of [552.5, 566.5]) {
      Pp.ext(beam, rx - 0.85, rx + 0.85, 0, 0.14, Z0, Z1, 0.02);
      Pp.ext(rail, rx - 0.14, rx + 0.14, 0.14, 0.32, Z0, Z1, 0.03);
    }
    // north head quay edges (z = -570) for piers A and C: inner safety line, bollards & fenders
    for (const cx of [-456, 456]) {
      Pp.ext(cope, cx - 108.15, cx + 108.15, 0, 0.02, -564.15, -563.85, 0.01);
      for (let x = cx - 100; x <= cx + 100; x += 25) {
        Pp.cyl(ink, 0.45, 0.55, 1.0, x, 0.5, -569.2, 'y', 14);
        Pp.cyl(ink, 0.65, 0.65, 0.2, x, 1.05, -569.2, 'y', 14);
        if (x < cx + 100) {
          Pp.ext(rubber, x + 9, x + 16, WATER - 0.6, -0.6, -570.7, -570.0, 0.2);
          Pp.ext(red, x + 9.2, x + 15.8, -0.85, -0.6, -570.75, -569.95, 0.02);
        }
      }
    }
  }, root);
  // the quay edges of pier B: dark steel crane rails, flush weathered safety/lane paint, bollards & fenders
  tpl('map-pierB-quay', (Pp) => {
    const beam = toyMat('#908e88', {rough: 0.92});
    const rail = toyMat(PORT_COLORS.rail, {rough: 0.38, metal: 0.45});
    const cope = toyMat('#c8922b', {rough: 0.84});
    const ink = toyMat('#25272b', {rough: 0.65});
    const rubber = toyMat(PORT_COLORS.rubber, {rough: 0.88});
    const red = toyMat('#9c3b35', {rough: 0.7});
    const white = toyMat('#d8d5cc', {rough: 0.92});
    const Z0 = -568;
    const Z1 = -2;
    for (const sx of [-1, 1]) {
      for (const x of [PB.rail.land, PB.rail.water]) {
        Pp.ext(beam, sx * x - 0.9, sx * x + 0.9, 0, 0.14, Z0, Z1, 0.02);
        Pp.ext(rail, sx * x - 0.15, sx * x + 0.15, 0.14, 0.32, Z0, Z1, 0.03);
      }
      // inner weathered crane/safety boundary lines
      for (const x of [PB.rail.land - 2, PB.rail.water + 2]) Pp.ext(cope, sx * x - 0.15, sx * x + 0.15, 0, 0.02, Z0, Z1, 0.01);
      // flush truck lane dashes under the cranes
      for (const x of [-6.5, -1.5, 3.5].map((d) => PB.qcX + d)) for (let z = Z0 + 2; z < Z1 - 6; z += 12) Pp.ext(white, sx * x - 0.15, sx * x + 0.15, 0, 0.022, z, z + 6, 0.01);
      for (let z = Z0 + 6; z < Z1; z += 15) {
        Pp.cyl(ink, 0.45, 0.55, 1.0, sx * 149.2, 0.5, z, 'y', 14);
        Pp.cyl(ink, 0.65, 0.65, 0.2, sx * 149.2, 1.05, z, 'y', 14);
        Pp.ext(rubber, sx * 150.35 - 0.35, sx * 150.35 + 0.35, WATER - 0.6, -0.6, z + 5, z + 10, 0.2);
        Pp.ext(red, sx * 150.35 - 0.4, sx * 150.35 + 0.4, -0.85, -0.6, z + 5.2, z + 9.8, 0.02); // box-ok: paint marks
      }
    }
    // north head quay edge (z = -570): inner safety line, bollards & fenders
    Pp.ext(cope, -148.0, 148.0, 0, 0.02, -564.15, -563.85, 0.01);
    for (let x = -125; x <= 125; x += 25) {
      Pp.cyl(ink, 0.45, 0.55, 1.0, x, 0.5, -569.2, 'y', 14);
      Pp.cyl(ink, 0.65, 0.65, 0.2, x, 1.05, -569.2, 'y', 14);
      if (x < 120) {
        Pp.ext(rubber, x + 9, x + 16, WATER - 0.6, -0.6, -570.7, -570.0, 0.2);
        Pp.ext(red, x + 9.2, x + 15.8, -0.85, -0.6, -570.75, -569.95, 0.02);
      }
    }
  }, root);
  // weathered yellow-black quay edge hazard stripes (shared tiled canvas texture, instanced across Piers A/B/C)
  {
    const hazTex = canvasTex('quay-hazard-stripe', 128, 64, (g, cw, ch) => {
      const rnd = makePrng(5119);
      g.fillStyle = '#d49b27';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#25272b';
      for (let x = -ch; x < cw + ch; x += 32) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + 16, 0);
        g.lineTo(x + 16 + ch, ch);
        g.lineTo(x + ch, ch);
        g.closePath();
        g.fill();
      }
      for (let i = 0; i < 400; i++) {
        g.fillStyle = `rgba(90,88,82,${(0.10 + rnd() * 0.16).toFixed(2)})`;
        g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 2, 2);
      }
    }, {repeat: true});
    const mkHazMat = (repX) => {
      const t = hazTex.clone();
      t.needsUpdate = true;
      t.repeat.set(repX, 1);
      return new THREE.MeshStandardMaterial({
        map: t, roughness: 0.9, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
    };
    const matNS = mkHazMat(110);
    const matEW = mkHazMat(60);
    for (const [x, z, ry, len, mat] of [
      [-148.6, -285, PI / 2, 566, matNS],
      [148.6, -285, PI / 2, 566, matNS],
      [0, -568.6, 0, 297.2, matEW],
      [-568.6, -285, PI / 2, 566, matNS],
      [-343.4, -285, PI / 2, 566, matNS],
      [-456, -568.6, 0, 225.2, matEW],
      [343.4, -285, PI / 2, 566, matNS],
      [568.6, -285, PI / 2, 566, matNS],
      [456, -568.6, 0, 225.2, matEW],
    ]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.85).rotateX(-PI / 2), mat);
      m.position.set(x, 0.045, z);
      m.rotation.y = ry;
      root.add(m);
    }
  }
  // soft feathered quay-edge shading along pier B (neutral warm grime shadow)
  {
    const mkFade = (key, draw) => new THREE.MeshBasicMaterial({
      map: canvasTex(key, 128, 128, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    });
    const sideTex = (fromLeft) => mkFade(`pierB-fade-x-ind-${fromLeft}`, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(fromLeft ? 0 : 1, 'rgba(38,37,34,0.16)');
      gr.addColorStop(0.5, 'rgba(38,37,34,0.06)');
      gr.addColorStop(fromLeft ? 1 : 0, 'rgba(38,37,34,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in';
      const gz = g.createLinearGradient(0, h * 0.92, 0, h);
      gz.addColorStop(0, 'rgba(0,0,0,1)');
      gz.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gz;
      g.fillRect(0, 0, w, h);
    });
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(34, 572).rotateX(-PI / 2), sideTex(sx < 0));
      m.position.set(sx * 133, 0.03, -284);
      root.add(m);
    }
    const northTex = mkFade('pierB-fade-z-ind', (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(38,37,34,0.15)');
      gr.addColorStop(0.55, 'rgba(38,37,34,0.06)');
      gr.addColorStop(1, 'rgba(38,37,34,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(240, 28).rotateX(-PI / 2), northTex);
    nm.position.set(0, 0.03, -556);
    root.add(nm);
  }
}
