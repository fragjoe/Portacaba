// Portline's own port map: the bay with the natural headland, the three finger piers, the city bay, the breakwater
// and the water areas, laid out from the plan drawings in reports/img (denah_v3.svg, denah_darat_rel.svg; 1 plan px
// = 6 m) — a custom layout, kept apart from world.js's default scenario so the two can be checked side by side.
// A blockout for checking the layout in 3D: land and quays, zone pads with labels, roads and the rail depot, the
// navigation marks and the existing props (ships at their berths, STS cranes, stacks, tugs).
//
// World frame: x east, z south, north = -z (the water). The south quay line of the finger piers is z = 0 and the middle
// of pier B is x = 0. P(px, py) turns plan pixels into world (x, z).
//
// buildPortMap() is one ~1800-line builder: the AGENTS.md "complex single object" carve-out, not a file split by line
// count. Its many sections (water/land, breakwater, nav marks, zone pads, the road network, piers A/B/C, rail depot,
// ships at berths, labels, route graph) share one tightly threaded set of local state (root, labels/outlines/pads/roads
// groups, the road/route registries, PB's yard layout) built up incrementally, so they stay one function rather than
// being forced apart into files that would each need most of that state passed through explicitly.
//
//   buildPortMap() -> {root, tick(t), spots, labels, outlines, pads, roads, landMat, ships}
import * as THREE from 'three';
import {toyMat} from '../../core/style.js';
import {canvasTex} from '../../core/parts.js';
import {labelSprite} from './geometry.js';
import {buildRoutes} from './sections/routes.js';
import {buildLabels} from './sections/labels.js';
import {buildFleet} from './sections/fleet.js';
import {buildPierCAndRail} from './sections/pier-c-rail.js';
import {buildPierBDecals} from './sections/pier-b-decals.js';
import {buildTerminalSite} from './sections/terminal-site.js';
import {buildPierBYard} from './sections/pier-b-yard.js';
import {buildEnergyAndPierA} from './sections/energy-pier-a.js';
import {buildRoadMeshes} from './sections/roads-mesh.js';
import {buildRoadLayout} from './sections/roads-layout.js';
import {buildShore} from './sections/shore.js';

const PI = Math.PI;
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});
// industrial maritime concrete & charcoal asphalt palette (neutral-warm, non-bluish)
const GROUND = '#b0afa9';
const ROAD = '#44474d';
const HIGHWAY = '#3c3f45';

export async function buildPortMap(onStep) {
  const root = new THREE.Group();
  // groups the page can show and hide: labels, the dashed lines on the water, the coloured zone pads, the roads
  const labels = new THREE.Group();
  const outlines = new THREE.Group();
  const pads = new THREE.Group();
  const roads = new THREE.Group();
  root.add(labels, outlines, pads, roads);
  const ticks = [];
  const add = (o, x, z, ry = 0, y = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    root.add(o);
    return o;
  };
  const label = (text, x, z, y = 60, size = 1) => {
    const sp = labelSprite(text, {size});
    sp.userData.major = size >= 1;
    sp.position.set(x, y, z);
    labels.add(sp);
    return sp;
  };

  // procedural concrete slabs (10 m expansion joint grid + subtle grime) and coarse charcoal asphalt textures
  const makePrng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const concreteTex = canvasTex('port-concrete-industrial', 512, 512, (g, cw, ch) => {
    const rnd = makePrng(4201);
    g.fillStyle = '#f5f4f0';
    g.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 48; i++) {
      const x = rnd() * cw, y = rnd() * ch, r = 24 + rnd() * 54;
      const shade = rnd() > 0.45 ? 'rgba(58,56,50,0.032)' : 'rgba(255,254,248,0.024)';
      for (const ox of [-cw, 0, cw]) for (const oy of [-ch, 0, ch]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, shade);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    // subtle 4x4 concrete expansion joint lines (= 10 m slabs at 40 m tile)
    const step = cw / 4;
    for (let k = 0; k < 4; k++) {
      const p = k * step;
      g.fillStyle = 'rgba(65,63,58,0.085)';
      g.fillRect(p, 0, 2, ch);
      g.fillRect(0, p, cw, 2);
      g.fillStyle = 'rgba(255,253,248,0.045)';
      g.fillRect(p + 2, 0, 1, ch);
      g.fillRect(0, p + 2, cw, 1);
    }
    for (let i = 0; i < 3600; i++) {
      g.fillStyle = rnd() > 0.45 ? 'rgba(55,53,48,0.045)' : 'rgba(255,253,248,0.03)';
      g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 1, 1);
    }
  }, {repeat: true});
  concreteTex.repeat.set(1 / 40, 1 / 40);
  const asphaltTex = canvasTex('port-asphalt-industrial', 256, 256, (g, cw, ch) => {
    const rnd = makePrng(9107);
    g.fillStyle = '#f2f2f0';
    g.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 36; i++) {
      const x = rnd() * cw, y = rnd() * ch, r = 14 + rnd() * 28;
      const shade = rnd() > 0.5 ? 'rgba(18,18,20,0.045)' : 'rgba(235,233,228,0.025)';
      for (const ox of [-cw, 0, cw]) for (const oy of [-ch, 0, ch]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, shade);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    for (let i = 0; i < 3400; i++) {
      g.fillStyle = rnd() > 0.4 ? 'rgba(16,17,20,0.08)' : 'rgba(230,228,220,0.045)';
      g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 1, 1);
    }
  }, {repeat: true});
  const roadMat = new THREE.MeshStandardMaterial({color: ROAD, map: asphaltTex, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});
  const hwyMat = new THREE.MeshStandardMaterial({color: HIGHWAY, map: asphaltTex, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});

  const {landMat, pad} = await buildShore({onStep, root, ticks, concreteTex, outlines, add, pads});
  const {marks, marksY, arrowsW, asp, pntW, pntY, arrowsY, routes, gates, RN, RS} = await buildRoadLayout({onStep, pad, roads, hwyMat, add});
  // the meshes: asphalt, ribbon paint, the straight strips (instanced), the arrows (instanced)
  buildRoadMeshes({root, roads, asp, roadMat, pntW, pntY, marks, marksY, makePrng, arrowsW, arrowsY});

  await buildEnergyAndPierA({onStep, root, add, ticks});

  const {pierB} = await buildPierBYard({onStep, gates, root, add});
  // the CFS (stuffing and stripping) inside its loop, docks facing west onto the loop's west leg, a forklift at the open
  // door. Turned a quarter the other way: local (x, z) -> world (-z, x), its dock face (local z 0) at x 100
  await buildTerminalSite({add, root, onStep, RN, RS, roadMat, roads, makePrng});
  // Pier B industrial yard decals: RTG runways with tire wear, container slot grid, block codes & berth/bollard numbers
  buildPierBDecals({makePrng, roads});

  const {movables, markMovable} = await buildPierCAndRail({onStep, ticks, add, root});

  const {ships} = await buildFleet({onStep, markMovable, add, ticks, pierB, root});

  const {spots, tick} = await buildLabels({onStep, label, ticks});
  // ---------------------------------------------------------------- the route graph, for the movers
  // A link joins two routes where one ends on (or starts from) the other: {from, sFrom, to, sTo}. Found from the
  // geometry (an end within the other road's half width + 4 m). The two-way roads' centre lines stay out: their
  // per-direction lane routes (.E / .W) carry the links. path(from, to) chains routes into legs [{route, s0, s1}];
  // follow(legs) gives the length and the pose at a distance along them.
  const {links, path, follow} = buildRoutes({routes, pierB});
  return {root, tick, spots, labels, outlines, pads, roads, landMat, ships, routes, links, path, follow, gates, pierB, movables};
}
