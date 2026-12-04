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
import {TOY, toyMat} from '../kit/style.js';
import {tpl, rb, canvasTex, buildToyForklift} from '../kit/parts.js';
import {buildToyCargoTerminal} from '../../airport-shared/airside.js';
import {WATER, PORT_COLORS, buildToyWater, buildToyQuayCrane, buildToyPanamaxSTS, buildToyMegamaxSTS, buildToyLowProfileSTS, buildToyGate, buildToyOffice, buildToyLightMast, buildToyReeferRack, buildToyMooringLine, buildToyQuayWrap, buildToyBittWrap, buildToyGangway, buildToyPortTrees, buildToyIndustrialFence, buildToyLevelLuffingCrane, buildToyConveyor, buildToyTransferTower, buildToyStockpile, buildToyStackerReclaimer, buildToyLoadingArm, buildToyFlexibleHoseManifold, buildToyPneumaticSilo, buildToyHMC, buildToyTransitShed, buildToyLinkspan, buildToyPBB} from '../infra.js';
import {buildToyStraddleCarrier, buildToyRTG, buildToyTerminalTractor, buildToyTerminalChassis, buildToyEmptyHandler, buildToyReachStacker, buildToyPrimeMover, buildToyRedCabTractor, buildToySkeletalTrailer, buildToyExcavator, buildToyWheelLoader, buildToyDumpTruck, buildToyMafiTrailer, buildToySPMT} from '../vehicles.js';
import {BOX, CONTAINER_COLORS as CC, buildContainerField} from '../props.js';
import {LOGOS} from '../logos.js';
import * as S from '../ships.js';
import {PX, P, landShape, labelSprite, dashed, rectPts, circlePts} from './geometry.js';
import {PB, pbBays} from './pb-layout.js';

const PI = Math.PI;
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});
// industrial maritime concrete & charcoal asphalt palette (neutral-warm, non-bluish)
const GROUND = '#b0afa9';
const ROAD = '#44474d';
const HIGHWAY = '#3c3f45';

export function buildPortMap() {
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
  // ---------------------------------------------------------------- the road network
  // Left-hand traffic. Cargo runs on a one-way ring behind the piers, clockwise seen from above: north side z 150 to the
  // east, east side x 590 to the south, south side z 440 to the west, west side x -545 to the north. Nothing crosses:
  // every link leaves the ring (a diverge) and comes back further on (a merge). Separate in and out gates to the toll
  // road: in at x -100 (ISPS gate), out at x 300 (X-ray, then the gate with the weighbridges). One north link at x -200
  // takes trucks just in straight to the piers. Each pier: in through its gate (west half), round the pier clockwise,
  // out through the gate's east half; the Ro-Ro yard, the rail depot and the quarantine yard hang off the ring the same
  // way. The energy zone has its own road and gate off the toll road; the ferry and cruise terminals a public road on
  // the city side.
  // Roads are paths: polylines whose corners are rounded into arcs, built as ribbons (asphalt, edge lines, lane dashes)
  // in two merged meshes. Where a road meets another, the corners of the mouth are rounded too (fillets) and the main
  // road's edge line is broken across it; a give-way line marks where traffic merges; zebra crossings where people walk.
  const TOLL_N = P(0, 503)[1];
  const TOLL_S = P(0, 508)[1];
  const tollM = pad(60, 503, 640, 508, HIGHWAY, 0.04, roads);
  {
    const uv = tollM.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 180, uv.getY(i) * 3);
  }
  tollM.material = hwyMat;
  const marks = []; // straight white strips {x, z, l, w, ry}: length l along x when ry = 0
  const marksY = []; // the same in yellow (tractor-only paint, keep-clear boxes)
  const arrowsW = []; // painted lane arrows {x, z, ry}: pointing along +x when ry = 0
  const roadRects = []; // what the city keeps clear of
  const noEdge = []; // [x0, z0, x1, z1]: no edge lines here (junction mouths)
  const quiet = []; // no paint at all here (the gates paint their own)
  const inR = (x, z, rs) => rs.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  const asp = [];
  const pntW = [];
  const pntY = []; // yellow: the roads only the terminal's own tractors use
  const arrowsY = [];
  /** a triangle in the ground plane, wound to face up */
  const tri = (arr, ax, az, bx, bz, cx, cz) => {
    if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0) arr.push(ax, az, bx, bz, cx, cz);
    else arr.push(ax, az, cx, cz, bx, bz);
  };
  const quad = (arr, a, b, c, d) => {
    tri(arr, a[0], a[1], b[0], b[1], c[0], c[1]);
    tri(arr, a[0], a[1], c[0], c[1], d[0], d[1]);
  };
  // the toll road's centre dashes and edge lines; the north edge opens where roads join it, dashed along the slip lanes
  for (let x = -1610; x < 1830; x += 40) marks.push({x, z: (TOLL_N + TOLL_S) / 2, l: 18, w: 1.2, ry: 0});
  {
    const open = [[-894, -866], [1135, 1165]];
    const slips = [[-330, -94], [294, 510]];
    const cuts = [...open, ...slips].sort((a, b) => a[0] - b[0]);
    let x0 = -1632;
    for (const [a, b] of cuts) {
      marks.push({x: (x0 + a) / 2, z: TOLL_N + 0.8, l: a - x0, w: 0.5, ry: 0});
      x0 = b;
    }
    marks.push({x: (x0 + 1848) / 2, z: TOLL_N + 0.8, l: 1848 - x0, w: 0.5, ry: 0});
    marks.push({x: 108, z: TOLL_S - 0.8, l: 3480, w: 0.5, ry: 0});
    for (const [a, b] of slips) for (let x = a + 4; x < b - 4; x += 12) marks.push({x, z: TOLL_N + 0.8, l: 6, w: 0.45, ry: 0});
  }
  /** a polyline with its corners rounded to radius r (or less where the legs are short), sampled every 2 m:
   *  [{x, z, tx, tz, s}] with the unit tangent and the distance along */
  const smooth = (pts, r, closed) => {
    let Q = pts.map(([x, z]) => ({x, z}));
    if (closed) {
      const m = {x: (Q[0].x + Q[1].x) / 2, z: (Q[0].z + Q[1].z) / 2};
      Q = [m, ...Q.slice(1), Q[0], m];
    }
    const out = [Q[0]];
    for (let i = 1; i < Q.length - 1; i++) {
      const [a, b, c] = [Q[i - 1], Q[i], Q[i + 1]];
      const l0 = Math.hypot(b.x - a.x, b.z - a.z);
      const l1 = Math.hypot(c.x - b.x, c.z - b.z);
      const d0x = (b.x - a.x) / l0;
      const d0z = (b.z - a.z) / l0;
      const d1x = (c.x - b.x) / l1;
      const d1z = (c.z - b.z) / l1;
      const th = Math.acos(Math.min(1, Math.max(-1, d0x * d1x + d0z * d1z)));
      if (th < 1e-3) {
        out.push(b);
        continue;
      }
      const tq = Math.tan(th / 2);
      const rr = Math.min(r, Math.min(l0, l1) / 2 / tq);
      const t = rr * tq;
      const turn = Math.sign(d0x * d1z - d0z * d1x);
      const A = {x: b.x - d0x * t, z: b.z - d0z * t};
      const C = {x: A.x - d0z * turn * rr, z: A.z + d0x * turn * rr};
      const a0 = Math.atan2(A.z - C.z, A.x - C.x);
      const n = Math.max(3, Math.ceil((th * rr) / 2));
      for (let k = 0; k <= n; k++) {
        const g = a0 + (turn * th * k) / n;
        out.push({x: C.x + rr * Math.cos(g), z: C.z + rr * Math.sin(g)});
      }
    }
    out.push(Q[Q.length - 1]);
    const S = [];
    for (let i = 0; i < out.length; i++) {
      if (i === 0) {
        S.push({...out[0]});
        continue;
      }
      const a = out[i - 1];
      const b = out[i];
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d < 0.05) continue;
      const n = Math.ceil(d / 2);
      for (let k = 1; k <= n; k++) S.push({x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n});
    }
    let sAcc = 0;
    S.forEach((p, i) => {
      if (i) sAcc += Math.hypot(p.x - S[i - 1].x, p.z - S[i - 1].z);
      p.s = sAcc;
      const q0 = S[Math.max(0, i - 1)];
      const q1 = S[Math.min(S.length - 1, i + 1)];
      const l = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1;
      p.tx = (q1.x - q0.x) / l;
      p.tz = (q1.z - q0.z) / l;
    });
    return S;
  };
  /** a route along samples: its length and the pose at a distance s along it (yaw as the toy's ry: +x is 0) */
  const routes = {};
  const route = (S) => {
    const L = S[S.length - 1].s;
    const at = (s) => {
      s = Math.min(L, Math.max(0, s));
      let lo = 0;
      let hi = S.length - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (S[m].s <= s) lo = m;
        else hi = m;
      }
      const a = S[lo];
      const b = S[hi];
      const k = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
      const tx = a.tx + (b.tx - a.tx) * k;
      const tz = a.tz + (b.tz - a.tz) * k;
      return {x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(-tz, tx)};
    };
    /** the point of the route nearest (x, z): its distance along the route and how far off it is */
    const nearest = (x, z) => {
      let best = {s: 0, d: Infinity};
      for (let i = 0; i < S.length - 1; i++) {
        const a = S[i];
        const b = S[i + 1];
        const vx = b.x - a.x;
        const vz = b.z - a.z;
        const l2 = vx * vx + vz * vz || 1;
        const k = Math.min(1, Math.max(0, ((x - a.x) * vx + (z - a.z) * vz) / l2));
        const d = Math.hypot(a.x + vx * k - x, a.z + vz * k - z);
        if (d < best.d) best = {s: a.s + (b.s - a.s) * k, d};
      }
      return best;
    };
    return {L, at, nearest, points: S.map((p) => [p.x, p.z])};
  };
  /** a strip along the samples between lateral offsets o0..o1 (+ to the left of travel), skipping where skip(p) */
  const ribbon = (arr, S, o0, o1, skip = () => false) => {
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i];
      const b = S[i + 1];
      if (skip(a) || skip(b)) continue;
      const at = (p, o) => [p.x - p.tz * o, p.z + p.tx * o];
      quad(arr, at(a, o0), at(a, o1), at(b, o1), at(b, o0));
    }
  };
  /** a road along pts, w wide. kind 'one': one-way (arrows from the first point to the last, a dashed lane line when
   *  12 m or wider); 'two': two-way (a solid centre line). r: the corner radius */
  const road = (pts, w, kind = 'one', {r = 30, closed = false, name = null, yellow = false, paved = true, users = 'all'} = {}) => {
    const S = smooth(pts, r, closed);
    if (name) routes[name] = {...route(S), users, w, closed, twoWay: kind === 'two'};
    const pnt = yellow ? pntY : pntW;
    const arrows = yellow ? arrowsY : arrowsW;
    if (paved) ribbon(asp, S, -w / 2, w / 2);
    if (paved) for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[(i + 1) % pts.length];
      roadRects.push([Math.min(x0, x1) - w / 2, Math.min(z0, z1) - w / 2, Math.max(x0, x1) + w / 2, Math.max(z0, z1) + w / 2]);
    }
    const hush = (p) => inR(p.x, p.z, quiet);
    const edgeOff = (p) => hush(p) || inR(p.x, p.z, noEdge);
    // edge lines (thin ones hugging the sides on a narrow yard lane)
    const eo = w < 5 ? w / 2 - 0.2 : w / 2 - 0.8;
    const ew = w < 5 ? 0.12 : 0.25;
    for (const o of [-eo, eo]) ribbon(pnt, S, o - ew, o + ew, edgeOff);
    if (kind === 'two') {
      ribbon(pnt, S, -0.35, 0.35, edgeOff);
      return;
    }
    if (w >= 12) ribbon(pnt, S, -0.22, 0.22, (p) => hush(p) || p.s % 16 > 8);
    const total = S[S.length - 1].s;
    let j = 0;
    for (let s = Math.min(30, total / 2); s < total - 8; s += 70) {
      while (j < S.length - 1 && S[j].s < s) j++;
      const p = S[j];
      if (hush(p)) continue;
      for (const o of w >= 12 ? [-w / 4, w / 4] : [0]) arrows.push({x: p.x - p.tz * o, z: p.z + p.tx * o, ry: Math.atan2(-p.tz, p.tx)});
    }
  };
  /** a rounded corner where a road meets another: the asphalt between the two edges and a quarter circle of radius r
   *  whose centre sits r into the quadrant (qx, qz) from the corner (x, z) */
  const fillet = (x, z, r, qx, qz) => {
    const cx = x + qx * r;
    const cz = z + qz * r;
    const n = 8;
    for (let k = 0; k < n; k++) {
      const g0 = (k / n) * (PI / 2);
      const g1 = ((k + 1) / n) * (PI / 2);
      // from the point on the main edge (cx, z) round to the point on the side edge (x, cz)
      const p = (g) => [cx - qx * r * Math.sin(g), cz - qz * r * Math.cos(g)];
      const [ax, az] = p(g0);
      const [bx, bz] = p(g1);
      tri(asp, x, z, ax, az, bx, bz);
    }
  };
  /** a road along z (centre xs, ws wide) meeting the edge of a road along x at zEdge, running off to the side sgn;
   *  give: paint a give-way line across it (traffic merging onto the main road) */
  // (sides: which corners get a fillet; an L-shaped corner wants only its inner one)
  const teeZ = (xs, zEdge, ws, sgn, give = false, r = 12, sides = [-1, 1]) => {
    if (sides.includes(-1)) fillet(xs - ws / 2, zEdge, r, -1, sgn);
    if (sides.includes(1)) fillet(xs + ws / 2, zEdge, r, 1, sgn);
    noEdge.push([xs - ws / 2 - r - 0.5, zEdge - 1.8, xs + ws / 2 + r + 0.5, zEdge + 1.8]);
    if (give) for (let x = xs - ws / 2 + 1.5; x < xs + ws / 2 - 1; x += 2) marks.push({x, z: zEdge + sgn * 2.5, l: 1.1, w: 0.5, ry: 0});
  };
  const teeX = (zs, xEdge, ws, sgn, give = false, r = 12) => {
    fillet(xEdge, zs - ws / 2, r, sgn, -1);
    fillet(xEdge, zs + ws / 2, r, sgn, 1);
    noEdge.push([xEdge - 1.8, zs - ws / 2 - r - 0.5, xEdge + 1.8, zs + ws / 2 + r + 0.5]);
    if (give) for (let z = zs - ws / 2 + 1.5; z < zs + ws / 2 - 1; z += 2) marks.push({x: xEdge + sgn * 2.5, z, l: 1.1, w: 0.5, ry: PI / 2});
  };
  /** zebra crossings: bars along the traffic, 0.6 m wide every 1.2 m across the road */
  const zebraZ = (xc, z, w) => {
    for (let x = xc - w / 2 + 1.6; x < xc + w / 2 - 1.2; x += 1.2) marks.push({x, z, l: 4, w: 0.6, ry: PI / 2});
  };
  const zebraX = (x, zc, w) => {
    for (let z = zc - w / 2 + 1.6; z < zc + w / 2 - 1.2; z += 1.2) marks.push({x, z, l: 4, w: 0.6, ry: 0});
  };
  // the gates stand on the asphalt; the road paint keeps out from under them
  const gates = {};
  const gate = (lanes, name, x, z, ry, len = 26, half = 20) => {
    const g = buildToyGate({lanes, name});
    add(g.group, x, z, ry, 0.04);
    quiet.push(ry ? [x - half, z - len, x + half, z + len] : [x - len, z - half, x + len, z + half]);
    gates[name] = {...g, x, z, ry};
    return g;
  };
  const IN2 = [{z: -3, dir: 1}, {z: 3, dir: 1}];
  const OUT2 = [{z: -3, dir: -1}, {z: 3, dir: -1}];
  const RN = 150;
  const RS = 440;
  const RW = -545;
  const RE = 590;
  // the gates (registered first, so the paint knows where they are)
  gate(IN2, 'GERBANG MASUK', -100, 600, PI / 2, 26, 9);
  gate(OUT2, 'GERBANG KELUAR', 300, 600, PI / 2, 26, 9);
  quiet.push([288, 474, 312, 506]); // under the X-ray portal
  gate([{z: -12, dir: 1}, {z: -6, dir: 1}, {z: 6, dir: -1}, {z: 12, dir: -1}], 'GATE A', -460, 90, PI / 2);
  gate(IN2, 'GATE B MASUK', PB.gateIn, PB.laneZ, 0, 22, 7);
  gate(IN2, 'GATE B KELUAR', PB.gateOut, PB.laneZ, 0, 22, 7);
  gate([{z: -12, dir: 1}, {z: -6, dir: 1}, {z: 6, dir: -1}, {z: 12, dir: -1}], 'GATE C', 456, 90, PI / 2);
  gate(IN2, 'GATE RO-RO', 640, 215, 0, 26, 9);
  gate([{z: -3, dir: 1}, {z: 3, dir: -1}], 'GERBANG ENERGI', -880, 250, PI / 2, 26, 9);
  // the junctions: rounded mouths, the main road's edge line broken, give-way lines where traffic merges
  teeZ(PB.inX, PB.root + 7, 14, 1, true);
  teeZ(PB.outX, PB.root + 7, 14, 1);
  // the apron loop leaves and rejoins the root aisle at its ends: inner corners rounded only (no asphalt spurs out
  // over the crane lanes)
  teeZ(-PB.apronX, PB.root - 7, 14, -1, false, 12, [1]);
  teeZ(PB.apronX, PB.root - 7, 14, -1, true, 12, [-1]);
  for (const [xi, xo] of [[-469, -451], [447, 465]]) {
    teeZ(xi, RN - 7, 18, -1);
    teeZ(xo, RN - 7, 18, -1, true);
  }
  teeZ(-360, RN + 7, 14, 1, true); // the north link onto the north side
  {
    // gate B's forecourt: where the in lane leaves the ring and the out lane joins it (tapers: the ring's edge line
    // open), the turn-back between the in and out roads, the mouths of the truck buffer lot and the CFS yard
    // the in lane peels off the ring (a taper x -380..-330, then a dashed line to x -260) and runs flush along it to
    // the in gate; the out lane runs flush along it from the out gate and merges back (dashed x 160..240, taper to 290)
    noEdge.push([-382, RN - 8.5, -258, RN - 5.5], [158, RN - 8.5, 292, RN - 5.5]);
    for (let x = -378; x < -260; x += 8) marks.push({x, z: RN - 7, l: 4, w: 0.45, ry: 0});
    for (let x = 162; x < 290; x += 8) marks.push({x, z: RN - 7, l: 4, w: 0.45, ry: 0});
    tri(asp, -380, RN - 7, -330, RN - 21, -330, RN - 7);
    tri(asp, 240, RN - 21, 290, RN - 7, 240, RN - 7);
    teeX(PB.backZ, PB.inX + 7, 10, 1);
    teeX(PB.backZ, PB.outX - 7, 10, -1, true);
    const wi = PB.inX - 7;
    const eo = PB.outX + 7;
    noEdge.push([wi - 2.5, 94, wi + 2, 110], [wi - 2.5, 26, wi + 2, 42], [eo - 2, 34, eo + 2.5, 50], [eo - 2, 64, eo + 2.5, 80]);
    for (let z = 29.5; z <= 39; z += 2) marks.push({x: wi - 2.5, z, l: 1.1, w: 0.5, ry: PI / 2});
    for (let z = 67.5; z <= 77; z += 2) marks.push({x: eo + 2.5, z, l: 1.1, w: 0.5, ry: PI / 2});
  }
  teeZ(-360, RS - 7, 14, -1); // ... off the south side
  teeZ(-100, RS + 7, 12, 1, true); // the in ramp onto the ring
  teeZ(300, RS + 7, 12, 1); // the out ramp off it
  teeZ(-380, RS + 7, 10, 1);
  teeZ(-490, RS + 7, 10, 1, true); // the rail depot loop
  teeX(300, RW - 7, 10, -1);
  teeX(200, RW - 7, 10, -1, true); // the quarantine loop
  teeX(215, RE + 7, 12, 1);
  teeX(380, RE + 7, 12, 1, true); // the Ro-Ro loop
  teeZ(-880, TOLL_N, 12, -1, false, 12); // the energy / Dermaga T road off the toll road
  teeZ(1150, TOLL_N, 14, -1, false, 12); // the public road
  teeX(-320, 1143, 12, -1); // the cruise branch off the public road
  // tapers where the slip lanes leave and rejoin the toll road
  tri(asp, -330, TOLL_N, -280, TOLL_N - 12, -280, TOLL_N);
  tri(asp, 460, TOLL_N - 12, 510, TOLL_N, 460, TOLL_N);
  // the ring
  road([[RW, RN], [RE, RN], [RE, RS], [RW, RS]], 14, 'one', {r: 40, closed: true, name: 'ring'});
  // in: the slip lane off the eastbound toll lanes, round onto the ramp north, the gate, onto the ring
  road([[-280, TOLL_N - 6], [-100, TOLL_N - 6], [-100, RS + 7]], 12, 'one', {r: 40, name: 'in'});
  // out: off the ring, the X-ray portal, the gate, round onto the slip lane east
  road([[300, RS + 7], [300, TOLL_N - 6], [460, TOLL_N - 6]], 12, 'one', {r: 40, name: 'out'});
  // the north link
  road([[-360, RS - 7], [-360, RN + 7]], 14, 'one', {name: 'northLink'});
  // the piers: in through the gate's west half, round the pier clockwise, out through the east half
  const pier = (xi, xo, xw, xe, zh, name) => road([[xi, RN - 7], [xi, 10], [xw, 10], [xw, zh], [xe, zh], [xe, 10], [xo, 10], [xo, RN - 7]], 18, 'one', {r: 16, name});
  pier(-469, -451, -509, -405, -511, 'pierA');
  pier(447, 465, 362, 552, -545, 'pierC');
  // pier B. White: the roads the outside trucks use — the gate stubs, the two-way root aisle, the two-way cross aisles,
  // the RTG lanes in sections 0 and 1, the empty depot's middle aisle. Yellow: the terminal's own tractors only — the
  // one-way apron loop, the lanes of section 2 (the vessel stack), and per berth a connector off the apron loop into
  // the working lane under the cranes' trolleys (x -+132) and back (painted on the apron, not paved: the crane rails
  // stay in view). Routes also for the pass lanes under the cranes (x -+137).
  {
    const R = PB.root;
    const A = PB.apronX;
    // no paint over the crane rails (landside x -+126, waterside x -+146): the connectors cross the landside one
    for (const s of [-1, 1]) for (const x of [126, 146]) quiet.push([s * x - 1.2, -600, s * x + 1.2, 0]);
    // in: off the ring's north side on a long taper, the queue (2 lanes) to the in gate, east, a wide left turn (r 24)
    // north and straight up to the root aisle. Out: from the root aisle straight south, a wide left turn east, the out
    // gate, a taper onto the ring. The turn-back east at z 10
    const LZ = PB.laneZ;
    road([[-330, LZ], [PB.inX, LZ], [PB.inX, R + 7]], 14, 'one', {r: 24, name: 'pierB.in'});
    road([[PB.outX, R + 7], [PB.outX, LZ], [240, LZ]], 14, 'one', {r: 24, name: 'pierB.out'});
    // the tapers as routes, so the movers' graph links the ring to the lanes
    routes['pierB.inTaper'] = {...route(smooth([[-385, RN], [-330, LZ]], 0, false)), users: 'all', w: 14};
    routes['pierB.outTaper'] = {...route(smooth([[240, LZ], [295, RN]], 0, false)), users: 'all', w: 14};
    road([[PB.inX + 7, PB.backZ], [PB.outX - 7, PB.backZ]], 10, 'one', {name: 'pierB.turnBack'});
    road([[-A - 7, R], [A + 7, R]], 14, 'two', {name: 'pierB.root'});
    // the two-way roads' lanes, for the movers (left-hand traffic: eastbound keeps to the north side, z - 3.5)
    const lanes2 = (name, z, x0, x1) => {
      routes[`${name}.E`] = {...route(smooth([[x0, z - 3.5], [x1, z - 3.5]], 0, false)), users: 'all', w: 7, laneOf: name};
      routes[`${name}.W`] = {...route(smooth([[x1, z + 3.5], [x0, z + 3.5]], 0, false)), users: 'all', w: 7, laneOf: name};
    };
    lanes2('pierB.root', R, -A - 7, A + 7);
    for (const z of PB.aisles) lanes2(`pierB.aisle${z}`, z, -A + 7, A - 7);
    road([[-A, R - 7], [-A, PB.head], [A, PB.head], [A, R - 7]], 14, 'one', {r: 16, name: 'pierB.apron', yellow: true, users: 'tractor'});
    for (const z of PB.aisles) {
      road([[-A + 7, z], [A - 7, z]], 14, 'two', {name: `pierB.aisle${z}`});
      teeX(z, -A + 7, 14, 1);
      teeX(z, A - 7, 14, -1);
    }
    PB.blocks.forEach((bx, bi) => PB.sections.forEach((sec, si) => {
      if (PB.empty(bi, si) || PB.isSC(bi, si)) return;
      const lx = bx + PB.lane;
      const zs = si === 0 ? R - 7 : PB.aisles[si - 1] - 7;
      const zn = si === 2 ? PB.head + 7 : PB.aisles[si] + 7;
      const vessel = !PB.outside.includes(si);
      road(PB.north(bi) ? [[lx, zs], [lx, zn]] : [[lx, zn], [lx, zs]], PB.laneW, 'one', {name: `pierB.lane${bi}.${si}`, yellow: vessel, users: vessel ? 'tractor' : 'all'});
    }));
    // the empty depot's middle aisle, one way north from the root aisle to the first cross aisle
    {
      const ex = PB.emptyX;
      road([[ex, R - 7], [ex, PB.aisles[0] + 7]], PB.laneW, 'one', {name: 'pierB.emptyAisle'});
    }
    // the crane connectors: west side northbound, east side southbound with the apron loop. Each: off the loop, along
    // the working lane past the berth's three cranes, back onto the loop
    for (const zc of PB.berths) {
      // (the 20 m shift over 30 m, curves r 16: a tractor and chassis, ±20 m, takes it without cutting the corner)
      const z0 = zc + PB.craneBays[2] + 62; // south of the cranes
      const z1 = zc - PB.craneBays[0] - 14; // north of them
      road([[-A, z0 + 30], [-PB.qcLane, z0], [-PB.qcLane, z1], [-A, z1 - 30]], 5, 'one', {r: 16, paved: false, yellow: true, name: `pierB.qcW${zc}`, users: 'tractor'});
      road([[A, z1 - 30], [PB.qcLane, z1], [PB.qcLane, z0], [A, z0 + 30]], 5, 'one', {r: 16, paved: false, yellow: true, name: `pierB.qcE${zc}`, users: 'tractor'});
    }
    for (const s of [-1, 1]) {
      const x = s * (PB.qcLane + 5);
      const pts = s < 0 ? [[x, R - 7], [x, PB.head]] : [[x, PB.head], [x, R - 7]];
      routes[`pierB.qcPass${s < 0 ? 'W' : 'E'}`] = {...route(smooth(pts, 0, false)), users: 'tractor', w: 5};
    }
  }
  // the Ro-Ro yard: in through its gate, up to the quay apron (the ramp), round the yard, back onto the ring
  road([[RE + 7, 215], [700, 215], [700, 30], [980, 30], [980, 380], [RE + 7, 380]], 12, 'one', {r: 24, name: 'roro'});
  // the rail depot and the quarantine yard
  road([[-380, RS + 7], [-380, 470], [-490, 470], [-490, RS + 7]], 10, 'one', {r: 8});
  road([[RW - 7, 300], [-620, 300], [-620, 200], [RW - 7, 200]], 10, 'one', {r: 14});
  // the energy / Dermaga T road and the East Bay public road (to Ro-Pax & Cruise)
  road([[-880, TOLL_N], [-880, -1040]], 12, 'two');
  road([[1150, TOLL_N], [1150, -490]], 14, 'two');
  road([[1150, -320], [1072, -320]], 12, 'two');
  // pier B's junction paint: where a yard lane meets an aisle, a give-way line across the lane end (traffic coming out
  // yields to the aisle) and a yellow keep-clear box on the aisle in front of the mouth (no stopping across it, so the
  // turns over the opposite lane stay clear)
  {
    const box = (cx, cz, w, d) => {
      const e = [[cx, cz - d / 2, w, 0], [cx, cz + d / 2, w, 0], [cx - w / 2, cz, d, PI / 2], [cx + w / 2, cz, d, PI / 2]];
      for (const [x, z, l, ry] of e) marksY.push({x, z, l, w: 0.4, ry});
      const L = Math.hypot(w, d);
      const a = Math.atan2(d, w);
      marksY.push({x: cx, z: cz, l: L, w: 0.4, ry: a}, {x: cx, z: cz, l: L, w: 0.4, ry: -a});
    };
    const give = (x, z) => {
      for (let u = -1.8; u <= 1.9; u += 1.2) marks.push({x: x + u, z, l: 0.8, w: 0.45, ry: 0});
    };
    const aislesZ = [PB.root, ...PB.aisles];
    PB.blocks.forEach((bx, bi) => {
      const lx = bx + PB.lane;
      aislesZ.forEach((az, ai) => {
        box(lx, az, 6, 13);
        // the lanes that end on this aisle: a north lane from the section south of it, a south lane from the one north
        const fromSouth = ai > 0 && PB.north(bi) && !PB.empty(bi, ai - 1);
        const fromNorth = ai < 2 && !PB.north(bi) && !PB.empty(bi, ai);
        if (fromSouth) give(lx, az + 7 + 2.5);
        if (fromNorth) give(lx, az - 7 - 2.5);
      });
    });
    box(PB.emptyX, PB.root, 6, 13);
    box(PB.emptyX, PB.aisles[0], 6, 13);
    give(PB.emptyX, PB.aisles[0] + 7 + 2.5);
  }
  // the CFS road, and the outline of the straddle carriers' block with a carrier lane mark at each row end
  // the CFS yard (paved): one-way lanes painted on it. In off the forecourt loop at z 42, east along the north lane, down
  // the east lane (the first reach stacker's trucks), west along the south lane, up the west lane past the docks and
  // back onto the loop at z 68. The middle lane (x 178, north) short-cuts from the south lane back to the north one,
  // past the second and third reach stackers
  {
    const Y = PB.cfsYard;
    quad(asp, [Y.x0, Y.z0], [Y.x1, Y.z0], [Y.x1, Y.z1], [Y.x0, Y.z1]);
    roadRects.push([Y.x0, Y.z0, Y.x1, Y.z1]);
    road([[PB.outX + 7, 42], [250, 42], [250, 110], [95, 110], [95, 72], [PB.outX + 7, 72]], 10, 'one', {r: 16, paved: false, name: 'cfs'});
    road([[178, 105], [178, 47]], 8, 'one', {paved: false, name: 'cfs.middle'});
  }
  {
    const [z0, z1] = PB.sections[PB.sc.section];
    for (const bi of PB.sc.blocks) {
      const x0 = PB.blocks[bi] + PB.sc.offsets[0] - 3.25;
      const x1 = PB.blocks[bi] + PB.sc.offsets[PB.sc.offsets.length - 1] + 3.25;
      for (const z of [z0 + 4, z1 - 4]) marksY.push({x: (x0 + x1) / 2, z, l: x1 - x0, w: 0.4, ry: 0});
      for (const x of [x0, x1]) marksY.push({x, z: (z0 + z1) / 2, l: z0 - z1 + 8, w: 0.4, ry: PI / 2});
    }
    // the leg tracks: a short yellow line each side of every row at both ends
    for (const x of PB.sc.rows) for (const sx of [-2.7, 2.7]) for (const z of [z0 + 1, z1 - 1]) marksY.push({x: x + sx, z, l: 6, w: 0.3, ry: PI / 2});
    // each row both ways, from the aisle's centre to the head lane's: a carrier from a west crane comes off the head lane
    // south down a row and leaves west along the aisle; one from an east crane comes in off the aisle north up a row and
    // leaves east along the head lane (the head lane, the aisle and the apron loop link them to the crane lanes)
    // a straddle carrier back from the blocks to the west cranes: off the aisle's west end straight into the crane lane
    // (a carrier turns far tighter than a truck), up past the cranes and onto the apron loop by the head
    routes['pierB.sc.toQcW'] = {...route(smooth([[-PB.apronX + 7, PB.aisles[1] + 3.5], [-PB.qcLane, PB.aisles[1] - 12], [-PB.qcLane, -505], [-PB.apronX, -525]], 8, false)), users: 'sc', w: 6};
    PB.sc.rows.forEach((x, r) => {
      routes[`pierB.scRow${r}`] = {...route(smooth([[x, PB.aisles[1]], [x, PB.head]], 0, false)), users: 'sc', w: 6};
      routes[`pierB.scRow${r}.S`] = {...route(smooth([[x, PB.head], [x, PB.aisles[1]]], 0, false)), users: 'sc', w: 6};
    });
  }
  // parking. Pier B's root, either side of the gate stubs, south of the root aisle: the yard tractors' pocket (west,
  // yellow stalls, 5 m wide, 24 m deep: a tractor and its chassis backed in) and the equipment park (east).
  {
    // (the pockets keep clear of the in and out roads at x -+30)
    for (let x = -100; x <= -45; x += 5) marksY.push({x, z: -20, l: 26, w: 0.3, ry: PI / 2});
    marksY.push({x: -72.5, z: -33, l: 55, w: 0.4, ry: 0});
    for (const x of [46, 62, 78, 94]) marksY.push({x, z: -20, l: 26, w: 0.3, ry: PI / 2});
    marksY.push({x: 70, z: -33, l: 48, w: 0.4, ry: 0});
    // the truck buffer lot (inside the fence): in off the forecourt loop's west side at z 72, down the east aisle,
    // across the south, up the west aisle, across the north and out at z 38. Stalls 24 m deep, noses to the west aisle
    const L = PB.lot;
    quad(asp, [L.x0, L.z0], [L.x1, L.z0], [L.x1, L.z1], [L.x0, L.z1]);
    for (let z = 40; z <= 95; z += 5) marks.push({x: -153, z, l: 24, w: 0.3, ry: 0}, {x: -109, z, l: 24, w: 0.3, ry: 0});
    // in off the in road at z 102, west along the south, up the west aisle, east along the north, out at z 34
    arrowsW.push({x: -60, z: 102, ry: PI}, {x: -131, z: 70, ry: PI / 2}, {x: -90, z: 32, ry: 0}, {x: -50, z: 32, ry: 0});
    routes['pierB.buffer'] = {...route(smooth([[PB.inX, 102], [-131, 102], [-131, 32], [PB.inX, 32]], 16, false)), users: 'all', w: 10};
  }
  // zebra crossings: staff from the office over the ring to gate B, drivers over the pier stubs to the gate kiosks,
  // the ramps by the gates and the X-ray cabin, the Ro-Ro yard, the ferry and cruise terminals
  for (const xc of [-460, 456]) zebraZ(xc, 128, 36);
  zebraZ(-100, 645, 12);
  zebraZ(300, 530, 12);
  zebraZ(700, 120, 12);
  zebraZ(1150, -20, 14);
  zebraZ(1350, -360, 12);
  // the meshes: asphalt, ribbon paint, the straight strips (instanced), the arrows (instanced)
  {
    const flat = (arr, y, mat) => {
      const pos = new Float32Array((arr.length / 2) * 3);
      const nor = new Float32Array(pos.length);
      const uv = new Float32Array(arr.length);
      for (let i = 0; i < arr.length / 2; i++) {
        pos[i * 3] = arr[i * 2];
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = arr[i * 2 + 1];
        nor[i * 3 + 1] = 1;
        uv[i * 2] = arr[i * 2] * 0.08;
        uv[i * 2 + 1] = arr[i * 2 + 1] * 0.08;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      return m;
    };
    const worn = (color, opacity, tex = null) => new THREE.MeshStandardMaterial({
      color, map: tex, roughness: 0.94, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const wornTex = canvasTex('road-paint-worn', 128, 128, (g, cw, ch) => {
      const rnd = makePrng(7313);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 650; i++) {
        g.fillStyle = `rgba(0,0,0,${(0.08 + rnd() * 0.22).toFixed(2)})`;
        g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 2));
      }
    }, {repeat: true});
    const paintMat = worn('#e0ded5', 0.78, wornTex);
    const yellowMat = worn('#d49b27', 0.80, wornTex);
    roads.add(flat(asp, 0.04, roadMat), flat(pntW, 0.055, paintMat), flat(pntY, 0.055, yellowMat));
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);
    const strip = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), paintMat, marks.length);
    marks.forEach((k, i) => strip.setMatrixAt(i, m4.compose(new THREE.Vector3(k.x, 0.06, k.z), q.setFromAxisAngle(Y, k.ry), new THREE.Vector3(k.l, 1, k.w))));
    const sh = new THREE.Shape();
    sh.moveTo(-2.6, -0.35);
    sh.lineTo(0.4, -0.35);
    sh.lineTo(0.4, -1.1);
    sh.lineTo(2.6, 0);
    sh.lineTo(0.4, 1.1);
    sh.lineTo(0.4, 0.35);
    sh.lineTo(-2.6, 0.35);
    sh.closePath();
    const arrowGeo = new THREE.ShapeGeometry(sh).rotateX(-PI / 2);
    for (const [list, mat] of [[arrowsW, paintMat], [arrowsY, yellowMat]]) {
      const arrow = new THREE.InstancedMesh(arrowGeo, mat, list.length);
      list.forEach((k, i) => arrow.setMatrixAt(i, m4.compose(new THREE.Vector3(k.x, 0.065, k.z), q.setFromAxisAngle(Y, k.ry), new THREE.Vector3(1, 1, 1))));
      roads.add(arrow);
    }
    roads.add(strip);
    const stripY = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), yellowMat, marksY.length);
    marksY.forEach((k, i) => stripY.setMatrixAt(i, m4.compose(new THREE.Vector3(k.x, 0.06, k.z), q.setFromAxisAngle(Y, k.ry), new THREE.Vector3(k.l, 1, k.w))));
    roads.add(stripY);

    // weathered STOP road markings & gate lane numbers (1, 2)
    const roadDecal = (key, txt, x, z, w, h, ry, fg = '#e0ded5') => {
      const tex = canvasTex(`rd-decal|${key}|${txt}|${fg}`, 256, 128, (g, cw, ch) => {
        const rnd = makePrng(key.length * 97 + txt.charCodeAt(0));
        g.fillStyle = fg;
        g.font = '900 84px Inter, system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(txt, cw / 2, ch / 2);
        g.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 420; i++) {
          g.fillStyle = `rgba(0,0,0,${(0.12 + rnd() * 0.25).toFixed(2)})`;
          g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 2, 2);
        }
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-PI / 2), new THREE.MeshStandardMaterial({
        map: tex, roughness: 0.95, transparent: true, opacity: 0.80, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }));
      m.position.set(x, 0.068, z);
      m.rotation.y = ry;
      roads.add(m);
    };
    const stopMark = (x, z, ry, w = 5.4) => {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.65).rotateX(-PI / 2), paintMat);
      bar.position.set(x, 0.065, z);
      bar.rotation.y = ry;
      roads.add(bar);
      roadDecal('stop', 'STOP', x + Math.sin(ry) * 2.3, z + Math.cos(ry) * 2.3, 4.4, 2.2, ry);
    };
    // STOP markings ahead of gates & key approaches
    stopMark(-100, 622, 0, 10);        // Gerbang Masuk (2 lanes)
    stopMark(300, 578, PI, 10);        // Gerbang Keluar (2 lanes)
    stopMark(-469, 108, 0, 5.2);       // Gate A in
    stopMark(447, 108, 0, 5.2);        // Gate C in
    stopMark(PB.gateIn - 25, PB.laneZ, -PI / 2, 11);   // Gate B Masuk (before OCR gantry)
    stopMark(PB.gateOut - 25, PB.laneZ, -PI / 2, 11);  // Gate B Keluar (before OCR gantry)
    stopMark(624, 215, -PI / 2, 10);                   // Gate Ro-Ro
    stopMark(-883, 268, 0, 5.2);                       // Gerbang Energi
    // gate lane numbers (1, 2) painted on approach asphalt
    for (const [gx, gz] of [[PB.gateIn - 32, PB.laneZ], [PB.gateOut - 32, PB.laneZ]]) {
      roadDecal('ln', '1', gx, gz - 3, 2.2, 2.2, -PI / 2, '#d49b27');
      roadDecal('ln', '2', gx, gz + 3, 2.2, 2.2, -PI / 2, '#d49b27');
    }
    for (const gx of [-100, 300]) {
      const z = gx < 0 ? 627 : 573;
      const ry = gx < 0 ? 0 : PI;
      roadDecal('ln', '1', gx - 3, z, 2.2, 2.2, ry);
      roadDecal('ln', '2', gx + 3, z, 2.2, 2.2, ry);
    }
  }
  // the X-ray portal across the out ramp, its control cabin beside it
  tpl('map-xray', (Pp) => {
    const wall = toyMat('#e9edf8', {rough: 0.8});
    const yel = paint('#f2c230', 0.5);
    const ink = toyMat('#2b3248', {rough: 0.6});
    for (const x of [290.6, 309.4]) Pp.ext(wall, x - 0.8, x + 0.8, 0, 7.5, 478, 502, 0.3);
    Pp.ext(wall, 289, 311, 7.5, 8.9, 477, 503, 0.4);
    for (const z of [478, 502]) Pp.ext(yel, 288.8, 311.2, 7.6, 8.7, z - 0.6, z + 0.6, 0.2);
    for (const x of [290.6, 309.4]) for (let k = 0; k < 4; k++) Pp.ext(ink, x - 0.85, x + 0.85, 0.4 + k * 1.7, 1.2 + k * 1.7, 477.6, 478.4, 0.05);
    Pp.ext(paint(TOY.white, 0.5), 314, 322, 0, 3.4, 486, 494, 0.3);
    Pp.ext(paint(TOY.blue, 0.46), 313.7, 322.3, 3.4, 3.9, 485.7, 494.3, 0.15);
  }, root);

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

  // ---------------------------------------------------------------- pier B: the container terminal
  // The yard (see PB): one bay is one height (2-3 high, the odd outer row a tier lower, some bays empty). Landside: the
  // reefer section (racks between the rows, white boxes) in blocks 2 and 3, the empty depot (20 ft empties 4-5 high,
  // worked by empty handlers) in block 5. Every box sits in a slot of pierB.yard.slots ({id, kind, x, z, ry, len, tiers:
  // [index into the field]}), so a mover can hide the box it lifts (field.setVisible) and find where to put one.
  const pierB = {cranes: [], rtgs: [], ships: [], trucks: [], yard: null, gate: {in: gates['GATE B MASUK'], out: gates['GATE B KELUAR']}};
  {
    const list = [];
    const slots = [];
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const cols = Object.values(CC);
    const pick = () => cols[Math.floor(rnd() * cols.length)];
    const slot = (id, kind, x, z, len, n, color) => {
      const sl = {id, kind, x, z, ry: PI / 2, len, tiers: []};
      for (let k = 0; k < n; k++) {
        sl.tiers.push(list.length);
        list.push({x, y: k * BOX.H, z, len, ry: PI / 2, color: color(k)});
      }
      slots.push(sl);
      return sl;
    };
    // a yard tractor with its chassis (and a box on it when color is given), heading ry, the tractor's centre at x, z.
    // The box on the chassis sits 9.8 m behind the tractor's centre.
    const tnums = ['03', '07', '12', '15', '21'];
    let tn = 0;
    // kind 'tractor': the terminal's own (blue yard tractor + terminal chassis); 'road': an outside truck (a road
    // tractor + skeletal trailer, the Kestrel white cab-over or the red cab). Both are placed with the box under x, z
    // shifted the same 9.8 m back from the cab's centre as the tractor's (close enough for a parked pose)
    const pms = ['8640', '8812', '3127', '5504'];
    let pn = 0;
    const truck = (x, z, ry, color = null, kind = 'tractor') => {
      const road = kind === 'road';
      const tt = road ? (pn % 2 ? buildToyRedCabTractor({number: pms[pn++ % pms.length]}) : buildToyPrimeMover({livery: 'kestrel', number: pms[pn++ % pms.length]})) : buildToyTerminalTractor({number: tnums[tn++ % tnums.length]});
      const ch = road ? buildToySkeletalTrailer() : buildToyTerminalChassis();
      const hx = Math.cos(ry);
      const hz = -Math.sin(ry);
      const off = tt.fifth.x - ch.kingpin;
      add(tt.group, x, z, ry);
      add(ch.group, x + hx * off, z + hz * off, ry);
      let box = null;
      if (color) {
        box = list.length;
        list.push({x: x + hx * (off + ch.boxX), y: ch.deckY, z: z + hz * (off + ch.boxX), len: BOX.L40, ry, color});
      }
      pierB.trucks.push({kind, tractor: tt, chassis: ch, x, z, ry, box});
    };
    const LANE = PB.lane;
    let rn = 1;
    PB.blocks.forEach((bx, bi) => PB.sections.forEach((sec, si) => {
      const reefer = PB.reefer(bi, si);
      const empty = PB.empty(bi, si);
      const zs = pbBays(sec);
      if (empty) {
        // two pairs of rows of 20 ft empties, the working aisle between (see PB.emptyRows)
        PB.emptyRows.forEach((u0, r) => {
          const u = PB.emptyX - bx + u0;
          let b = 0;
          for (let z = sec[0] - 5; z - 4 >= sec[1]; z -= 8.6, b++) {
            const t = rnd() < 0.08 ? 0 : 4 + (rnd() < 0.5 ? 1 : 0);
            const c = [CC.orange, CC.sky, CC.steel, CC.white, CC.lavender][Math.floor(rnd() * 5)];
            slot(`B${bi}.${si}.${b}.${r}`, 'empty', bx + u, z, BOX.L20, t, () => (rnd() < 0.7 ? c : pick()));
          }
        });
        return;
      }
      if (reefer) {
        // a rack down the block with a row of reefers each side, two more rows toward the truck lane
        const rack = buildToyReeferRack({bays: zs.length});
        add(rack.group, bx - 5.3, (zs[0] + zs[zs.length - 1]) / 2, PI / 2);
        zs.forEach((z, b) => [-8.9, -1.7, 1.7, 5.1].forEach((u, r) => {
          const t = u < 0 ? 2 : 1 + (rnd() < 0.5 ? 1 : 0);
          slot(`B${bi}.${si}.${b}.${r}`, 'reefer', bx + u, z, BOX.L40, t, (k) => (k === 1 && rnd() < 0.3 ? CC.kestrel : CC.white));
        }));
        // an RTG over the reefer section too (the rack is lower than its girders)
        const rtg = buildToyRTG({number: String(rn++).padStart(2, '0'), span: PB.rtgSpan});
        const z = zs[bi === 2 ? 2 : 4];
        rtg.setTrolley(1.7);
        rtg.setHoist(11);
        add(rtg.group, bx, z, PI / 2);
        pierB.rtgs.push({rtg, block: bi, section: si, x: bx, z});
        return;
      }
      if (PB.isSC(bi, si)) {
        PB.sc.offsets.forEach((u, r) => zs.forEach((z, b) => {
          const t = rnd() < 0.15 ? 0 : rnd() < 0.55 ? 2 : 1;
          slot(`S${bi}.${b}.${r}`, 'sc', bx + u, z, BOX.L40, t, pick);
        }));
        return;
      }
      zs.forEach((z, b) => {
        const lvl = rnd() < 0.08 ? 0 : rnd() < 0.7 ? 3 : 2; // 0: an empty bay
        PB.rows.forEach((u, r) => {
          const t = lvl ? lvl - (r === PB.rows.length - 1 && rnd() < 0.35 ? 1 : 0) : 0;
          slot(`B${bi}.${si}.${b}.${r}`, 'std', bx + u, z, BOX.L40, t, pick);
        });
      });
      // one RTG in most sections, at a bay, its trolley over the truck lane (a truck under it, its box right under the
      // spreader, heading the lane's way: an outside truck in sections 0 and 1, a yard tractor in the vessel stack) or
      // over a row
      if ((bi + si) % 3 !== 2) {
        const z = zs[Math.floor(rnd() * zs.length)];
        const rtg = buildToyRTG({number: String(rn++).padStart(2, '0'), span: PB.rtgSpan});
        const overLane = rnd() < 0.5;
        rtg.setTrolley(overLane ? LANE : PB.rows[Math.floor(rnd() * 5)]);
        rtg.setHoist(overLane ? 6.4 : 12.5);
        add(rtg.group, bx, z, PI / 2);
        pierB.rtgs.push({rtg, block: bi, section: si, x: bx, z});
        const n = PB.north(bi);
        if (overLane) truck(bx + LANE, z + (n ? -9.8 : 9.8), n ? PI / 2 : -PI / 2, rnd() < 0.5 ? pick() : null, PB.outside.includes(si) ? 'road' : 'tractor');
      }
    }));
    // trucks travelling the RTG lanes (with the lane) and the two-way cross aisles (keeping left)
    truck(PB.blocks[1] + LANE, -300, -PI / 2, pick(), 'road');
    truck(-30, PB.aisles[0] - 3.5, 0, pick(), 'road');
    truck(40, PB.aisles[1] + 3.5, PI, pick(), 'road');
    // the empty depot at work. The handler carries a 20 ft box 5.1 m ahead of its centre, the box lengthwise across the
    // machine (along z here, like the rows and a truck in the lane). EH-02 stands west of the lane facing it, its frame
    // down on the box of an outside truck that has stopped beside it (the box's top at 5.3); behind it 1.3 m to the
    // west rows. EH-03 faces the east rows, its frame up at the fourth tier.
    const ex = PB.emptyX;
    const ehs = [];
    {
      const eh = buildToyEmptyHandler({number: '02'});
      eh.setLift(5.3);
      add(eh.group, ex - 5.1, -110, 0);
      ehs.push({eh, x: ex - 5.1, z: -110, ry: 0});
      truck(ex, -110 - 9.9, PI / 2, CC.sky, 'road');
      const eh3 = buildToyEmptyHandler({number: '03'});
      eh3.setLift(12);
      add(eh3.group, ex + PB.emptyRows[2] - 5.1, -150, 0);
      ehs.push({eh: eh3, x: ex + PB.emptyRows[2] - 5.1, z: -150, ry: 0});
    }
    pierB.emptyHandlers = ehs;
    // the equipment park: spare empty handler, reach stacker, terminal tractor + chassis & forklift in yellow stalls
    {
      const eh = buildToyEmptyHandler({number: '05'});
      eh.setLift(1);
      add(eh.group, 54, -18, PI / 2);
      const rs = buildToyReachStacker({number: '07'});
      rs.reach(7.5, 3.2);
      add(rs.group, 70, -18, PI / 2);
      truck(86, -27, PI / 2);
      add(buildToyForklift().group, 98, -22, PI / 2);
    }
    // the tractor pocket: tractors and chassis backed in, noses to the root aisle
    for (const x of [-97.5, -92.5, -82.5, -72.5, -67.5, -52.5]) truck(x, -27, PI / 2);
    // the pre-gate lot: outside trucks waiting their slot, noses to the drive aisles
    [[-145, 47.5, 0], [-145, 62.5, 0], [-145, 82.5, 0], [-117, 52.5, PI], [-117, 72.5, PI], [-117, 92.5, PI]].forEach(([x, z, ry], i) => truck(x, z, ry, i % 2 ? pick() : null, 'road'));
    // gate B in/out traffic: trucks at the OCR portals and passing through the open lane-1 barriers
    gates['GATE B MASUK'].setBarrier(0, 1);
    gates['GATE B KELUAR'].setBarrier(0, 1);
    [
      [-96, PB.laneZ - 3, 0, pick()],
      [-128, PB.laneZ - 3, 0, pick()],
      [-118, PB.laneZ + 3, 0, pick()],
      [-150, PB.laneZ + 3, 0, null],
      [114, PB.laneZ - 3, 0, pick()],
      [82, PB.laneZ - 3, 0, pick()],
      [92, PB.laneZ + 3, 0, null],
    ].forEach(([x, z, ry, c]) => truck(x, z, ry, c, 'road'));
    // three cranes per ship, each over a hatch (PB.craneBays, ship-local), lifted 12 m so the spreaders clear the
    // six-high deck stacks. Trolleys and spreaders at different points of a cycle; a yard tractor in the lane under each
    // crane, heading the apron loop's way (north on the west side), its box under the spreader on the cranes landing one
    // a straddle carrier: heading ry, carrying a box when color is given (the box between its legs, its underside at
    // lift - 3.6). It takes boxes off the ground (never from a crane's spreader: its own top frame is in the way)
    pierB.straddles = [];
    let scn = 11;
    const straddle = (x, z, ry, lift, color = null) => {
      const sc = buildToyStraddleCarrier({number: String(scn++)});
      sc.setLift(lift);
      add(sc.group, x, z, ry);
      let box = null;
      if (color) {
        box = list.length;
        list.push({x, y: lift - BOX.H, z, len: BOX.L40, ry, color});
      }
      pierB.straddles.push({sc, x, z, ry, lift, box});
    };
    let n = 1;
    for (const side of [-1, 1]) for (const zc of PB.berths) {
      const isMegamaxBerth = side < 0 && zc === PB.sc.berth;
      const bays = isMegamaxBerth ? [104.5, 68.5, 32.5, -3.5, -39.5] : PB.craneBays;
      for (const bay of bays) {
        const num = String(n).padStart(2, '0');
        // 4 distinct STS classes across Pier B's 20 m quay rails (x +-126..+-146); Megamax berth has 5 parked cranes (no ship)
        const qc = isMegamaxBerth
          ? buildToyMegamaxSTS({number: `M${num}`, railGauge: 20})
          : side > 0 && zc === PB.sc.berth
            ? buildToyLowProfileSTS({number: `L${num}`, lift: 12, railGauge: 20})
            : side < 0
              ? buildToyPanamaxSTS({number: `P${num}`, lift: 12, railGauge: 20})
              : buildToyQuayCrane({number: num, lift: 12});
        const k = n % 4;
        if (isMegamaxBerth) {
          qc.setBoom(0.88);
          qc.setTrolley(-4);
          qc.setHoist(24);
        } else {
          qc.setTrolley([-30, -40, -18, 4][k]);
          qc.setHoist([28, 24, 26, 8][k]);
        }
        const x = side * PB.qcX;
        const z = zc - bay;
        const ry = side < 0 ? PI / 2 : -PI / 2;
        add(qc.group, x, z, ry);
        pierB.cranes.push({qc, number: n, x, z, ry, side: side < 0 ? 'W' : 'E', berth: zc, bay});
        const hz = side < 0 ? -1 : 1;
        const crane = pierB.cranes[pierB.cranes.length - 1];
        const lx = side * PB.qcLane;
        const dir = side < 0 ? PI / 2 : -PI / 2;
        if (isMegamaxBerth) {
          crane.landing = {x: lx, z, y: 0, ry: PI / 2, mode: 'ground', box: null};
          crane.stop = {x: lx, z, ry: dir, who: 'sc'};
        } else if (zc === PB.sc.berth) {
          crane.landing = {x: lx, z, y: 0, ry: PI / 2, mode: 'ground', box: null};
          crane.stop = {x: lx, z, ry: dir, who: 'sc'};
          if (k === 3) {
            qc.setHoist(BOX.H);
            crane.landing.box = list.length;
            list.push({x: lx, y: 0, z, len: BOX.L40, ry: PI / 2, color: pick()});
            straddle(lx, z - hz * 16, dir, 11.5);
          } else if (k === 2) straddle(lx, z + hz * 18, dir, 5.6, pick());
          else straddle(lx, z - hz * 18, dir, 11.5);
        } else {
          crane.landing = {x: lx, z, y: 1.5, ry: PI / 2, mode: 'chassis', box: null};
          crane.stop = {x: lx, z: z + hz * 9.8, ry: dir, who: 'tractor'};
          truck(lx, z + hz * (k === 3 ? 9.8 : 24), dir, k === 2 || k === 3 ? pick() : null);
        }
        n++;
      }
    }
    // 3 extra parked Post-Panamax STS cranes at the unused south-east corner (z = -96, -60, -24)
    for (const zp of [-96, -60, -24]) {
      const qc = buildToyQuayCrane({number: String(n++).padStart(2, '0'), lift: 12});
      qc.setBoom(0.88);
      qc.setTrolley(-4);
      qc.setHoist(24);
      add(qc.group, PB.qcX, zp, -PI / 2);
      pierB.cranes.push({qc, number: n - 1, x: PB.qcX, z: zp, ry: -PI / 2, side: 'E', berth: -150, bay: -150 - zp});
    }
    // straddle carriers in their block: one in a row, lifting a box over the 2-high stacks; one on the head lane with a
    // box, heading for the rows
    straddle(PB.sc.rows[2], -460, PI / 2, 11.5, pick());
    straddle(PB.sc.rows[9], -470, -PI / 2, 5.6);
    straddle(-60, PB.head, 0, 11.5, pick());
    // the CFS yard at work: a tractor and chassis backed to dock 3 (the docks face west at x 130 onto the west lane); two
    // box pads back to back (A: x 222-226, B: x 202-206, 3 bays each, 1-3 high); three reach stackers. RS-04 by the
    // east lane, lifting the box of an outside truck stopped there; RS-05 by the middle lane, lifting the box of a truck
    // stopped there; RS-06 on the same side, stacking on pad B
    {
      truck(129.5 - 17.25, 80, PI, pick());
      const rss = [];
      const stacker = (number, x, z, ry, rx, ryh) => {
        const rs = buildToyReachStacker({number});
        add(rs.group, x, z, ry);
        rs.reach(rx, ryh);
        rss.push({rs, x, z, ry});
      };
      truck(250, 80 + 9.9, -PI / 2, pick(), 'road');
      stacker('04', 237, 80, 0, 13, 5.1);
      truck(178, 63 - 9.9, PI / 2, pick(), 'road');
      stacker('05', 191, 63, PI, 13, 5.1);
      stacker('06', 191, 95, 0, 11.3, 11);
      pierB.reachStackers = rss;
      pierB.reachStacker = rss[0];
      for (const [pad, xs] of [['A', [222.3, 225.7]], ['B', [202.3, 205.7]]]) xs.forEach((x, r) => [55, 72, 89].forEach((z, b) => slot(`CFS.${pad}.${b}.${r}`, 'cfs', x, z, BOX.L40, 1 + Math.floor(rnd() * 3), pick)));
    }
    // the apron loop
    truck(-PB.apronX, -280, PI / 2, pick());
    truck(-PB.apronX, -100, PI / 2);
    truck(PB.apronX, -300, -PI / 2, pick());
    truck(PB.apronX, -500, -PI / 2, pick());
    const field = buildContainerField(list);
    root.add(field.group);
    // stacking limits (the animation's rules): RTG blocks 3 high (the RTG lifts 1 over 3: its hoist tops out at 14.5),
    // reefers 2 (the rack's plug level), empties 5 (the empty handler's frame reaches 15), the straddle carriers' block 2
    // (a carrier lifts 1 over 2), the CFS pad 3 (the reach stacker)
    const LIMIT = {std: 3, reefer: 2, empty: 5, sc: 2, cfs: 3};
    const posOf = (sl, tier) => new THREE.Vector3(sl.x, tier * BOX.H, sl.z);
    pierB.yard = {
      slots,
      field,
      limit: LIMIT,
      byId: Object.fromEntries(slots.map((s) => [s.id, s])),
      /** the top box of a slot: its index in the field and the position of its bottom centre, or null */
      top: (sl) => (sl.tiers.length ? {index: sl.tiers[sl.tiers.length - 1], pos: posOf(sl, sl.tiers.length - 1)} : null),
      /** where the next box goes on a slot (bottom centre), or null when the slot is full */
      next: (sl) => (sl.tiers.length < LIMIT[sl.kind] ? posOf(sl, sl.tiers.length) : null),
      posOf,
    };
  }
  // the CFS (stuffing and stripping) inside its loop, docks facing west onto the loop's west leg, a forklift at the open
  // door. Turned a quarter the other way: local (x, z) -> world (-z, x), its dock face (local z 0) at x 100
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
  // light masts: a row each side between the yard and the crane rails (about every 135 m), in the cross aisles (in the
  // gaps between the RTG blocks), along the gate road
  // gate B's forecourt: along the queue lane, the truck lot, by both gates, the CFS yard, the strip between the roads
  const masts = [[-290, 122], [-210, 122], [-168, 45], [-168, 95], [-125, 116], [125, 123], [0, 22], [0, 108], [100, 26], [200, 26], [262, 100]];
  for (const z of [-20, -155, -290, -425, -560]) masts.push([-102, z], ...(z === -155 ? [] : [[102, z]])); // (none by the empty depot's outer row)
  for (const z of [-176, -361]) for (const x of [-68, 0, 68]) masts.push([x, z]); // in the gaps between the blocks, by the aisles
  // piers A and C: masts just inside the loop lanes (pier A: between the east lane and the silos)
  for (const z of [-40, -260, -330]) masts.push([-392, z]);
  for (const z of [-40, -200, -390, -560]) masts.push([373, z], [540, z]);
  for (const [x, z] of masts) add(buildToyLightMast().group, x, z);
  // the quay edges of piers A and C: weathered yellow-black hazard edge, bollards every 15 m, fenders, safety line
  tpl('map-pierAC-quay', (Pp) => {
    const cope = toyMat('#c8922b', {rough: 0.85});
    const ink = toyMat('#25272b', {rough: 0.65});
    const rubber = toyMat(PORT_COLORS.rubber, {rough: 0.88});
    const red = toyMat('#9c3b35', {rough: 0.7});
    const Z0 = -568;
    const Z1 = -2;
    for (const [xe, s] of [[-570, -1], [-342, 1], [342, -1], [570, 1]]) {
      const at = (d) => xe - s * d; // d metres in from the edge
      Pp.ext(cope, at(6) - 0.15, at(6) + 0.15, 0, 0.02, Z0, Z1, 0.01);
      for (let z = Z0 + 6; z < Z1; z += 15) {
        Pp.cyl(ink, 0.45, 0.55, 1.0, at(0.8), 0.5, z, 'y', 14);
        Pp.cyl(ink, 0.65, 0.65, 0.2, at(0.8), 1.05, z, 'y', 14);
        Pp.ext(rubber, at(-0.35) - 0.35, at(-0.35) + 0.35, WATER - 0.6, -0.6, z + 5, z + 10, 0.2);
        Pp.ext(red, at(-0.35) - 0.4, at(-0.35) + 0.4, -0.85, -0.6, z + 5.2, z + 9.8, 0.02);
      }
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
      for (const x of [126, 146]) {
        Pp.ext(beam, sx * x - 0.9, sx * x + 0.9, 0, 0.14, Z0, Z1, 0.02);
        Pp.ext(rail, sx * x - 0.15, sx * x + 0.15, 0.14, 0.32, Z0, Z1, 0.03);
      }
      // inner weathered crane/safety boundary lines
      for (const x of [124, 148]) Pp.ext(cope, sx * x - 0.15, sx * x + 0.15, 0, 0.02, Z0, Z1, 0.01);
      // flush truck lane dashes under the cranes
      for (const x of [129.5, 134.5, 139.5]) for (let z = Z0 + 2; z < Z1 - 6; z += 12) Pp.ext(white, sx * x - 0.15, sx * x + 0.15, 0, 0.022, z, z + 6, 0.01);
      for (let z = Z0 + 6; z < Z1; z += 15) {
        Pp.cyl(ink, 0.45, 0.55, 1.0, sx * 149.2, 0.5, z, 'y', 14);
        Pp.cyl(ink, 0.65, 0.65, 0.2, sx * 149.2, 1.05, z, 'y', 14);
        Pp.ext(rubber, sx * 150.35 - 0.35, sx * 150.35 + 0.35, WATER - 0.6, -0.6, z + 5, z + 10, 0.2);
        Pp.ext(red, sx * 150.35 - 0.4, sx * 150.35 + 0.4, -0.85, -0.6, z + 5.2, z + 9.8, 0.02);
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
  // Pier B industrial yard decals: RTG runways with tire wear, container slot grid, block codes & berth/bollard numbers
  {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);

    // 1) RTG wheel runways along every RTG block (darker slab + dual tyre-wear streaks + faded yellow safety edges)
    const rtgTex = canvasTex('rtg-runway-tex', 128, 256, (g, cw, ch) => {
      const rnd = makePrng(3109);
      g.fillStyle = '#7c7b75';
      g.fillRect(0, 0, cw, ch);
      for (const tx of [cw * 0.34, cw * 0.66]) {
        g.fillStyle = 'rgba(32,33,35,0.36)';
        g.fillRect(tx - 10, 0, 20, ch);
        g.fillStyle = 'rgba(20,21,23,0.28)';
        g.fillRect(tx - 5, 0, 10, ch);
      }
      g.fillStyle = 'rgba(212,155,39,0.78)';
      g.fillRect(2, 0, 7, ch);
      g.fillRect(cw - 9, 0, 7, ch);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(35,34,32,0.12)' : 'rgba(210,208,200,0.08)';
        g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 1, 2 + Math.floor(rnd() * 6));
      }
    }, {repeat: true});
    const rtgMat = new THREE.MeshStandardMaterial({
      map: rtgTex, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const runways = [];
    PB.blocks.forEach((bx, bi) => PB.sections.forEach(([z0, z1], si) => {
      if (PB.empty(bi, si) || PB.isSC(bi, si)) return;
      for (const s of [-1, 1]) runways.push({x: bx + s * PB.rtgSpan, z: (z0 + z1) / 2, l: z0 - z1 + 4});
    }));
    if (runways.length) {
      const imRtg = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 1).rotateX(-PI / 2), rtgMat, runways.length);
      runways.forEach((r, i) => imRtg.setMatrixAt(i, m4.compose(new THREE.Vector3(r.x, 0.045, r.z), q, new THREE.Vector3(1, 1, r.l))));
      imRtg.receiveShadow = true;
      roads.add(imRtg);
    }

    // 2) Container slot corner & bay grid decals (5 rows x 17 m per bay, instanced in 1 draw call)
    const slotTex = canvasTex('yard-slot-grid-5r', 256, 256, (g, cw, ch) => {
      g.clearRect(0, 0, cw, ch);
      const rw = cw / 5;
      g.fillStyle = 'rgba(222,218,206,0.52)';
      for (let r = 0; r < 5; r++) {
        const x0 = r * rw;
        const x1 = x0 + rw;
        // corner T/L slot guides at bay ends
        g.fillRect(x0 + 2, 3, 9, 3);
        g.fillRect(x0 + 2, 3, 3, 14);
        g.fillRect(x1 - 11, 3, 9, 3);
        g.fillRect(x1 - 5, 3, 3, 14);
        g.fillRect(x0 + 2, ch - 6, 9, 3);
        g.fillRect(x0 + 2, ch - 17, 3, 14);
        g.fillRect(x1 - 11, ch - 6, 9, 3);
        g.fillRect(x1 - 5, ch - 17, 3, 14);
      }
      g.fillStyle = 'rgba(212,155,39,0.58)';
      g.fillRect(0, 0, cw, 2);
      g.fillRect(0, ch - 2, cw, 2);
    });
    const slotMat = new THREE.MeshStandardMaterial({
      map: slotTex, roughness: 0.94, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const slotBays = [];
    PB.blocks.forEach((bx, bi) => PB.sections.forEach((sec, si) => {
      if (PB.empty(bi, si) || PB.isSC(bi, si)) return;
      for (const z of pbBays(sec)) slotBays.push({x: bx - 1.7, z});
    }));
    if (slotBays.length) {
      const imSlot = new THREE.InstancedMesh(new THREE.PlaneGeometry(17, 17).rotateX(-PI / 2), slotMat, slotBays.length);
      slotBays.forEach((b, i) => imSlot.setMatrixAt(i, m4.compose(new THREE.Vector3(b.x, 0.042, b.z), q, new THREE.Vector3(1, 1, 1))));
      roads.add(imSlot);
    }

    // 3) Large weathered block & bay stencils (A01..A06, B01..B06, C04..C06, SC1..SC3) + Pier B bollard/berth numbers
    const deckStencil = (key, txt, x, z, w, h, ry = 0, fg = 'rgba(224,220,208,0.82)', bg = null) => {
      const tex = canvasTex(`st|${key}|${txt}|${fg}|${bg}`, 256, 128, (g, cw, ch) => {
        const rnd = makePrng(txt.length * 131 + txt.charCodeAt(0));
        if (bg) {
          g.fillStyle = bg;
          g.fillRect(4, 8, cw - 8, ch - 16);
        }
        g.fillStyle = fg;
        g.font = '800 72px Inter, system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(txt, cw / 2, ch / 2);
        g.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 280; i++) {
          g.fillStyle = `rgba(0,0,0,${(0.10 + rnd() * 0.22).toFixed(2)})`;
          g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 2, 2);
        }
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-PI / 2), new THREE.MeshStandardMaterial({
        map: tex, roughness: 0.94, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }));
      m.position.set(x, 0.068, z);
      m.rotation.y = ry;
      roads.add(m);
    };
    PB.blocks.forEach((bx, bi) => {
      const num = String(bi + 1).padStart(2, '0');
      deckStencil('blk', `A${num}`, bx - 2, -57, 7.5, 3.6);
      deckStencil('blk', `B${num}`, bx - 2, -208.5, 7.5, 3.6);
      deckStencil('blk', bi < 3 ? `SC${bi + 1}` : `C${num}`, bx - 2, -393.5, 7.5, 3.6);
    });
    // bollard / berth station numbers along west and east quay aprons on Pier B
    let bn = 1;
    for (const sx of [-1, 1]) {
      for (let z = -534; z <= -24; z += 45) {
        deckStencil('brt', `B-${String(bn++).padStart(2, '0')}`, sx * 147.1, z, 3.2, 1.5, sx < 0 ? PI / 2 : -PI / 2, '#d49b27', 'rgba(34,36,40,0.68)');
      }
    }
  }

  // ---------------------------------------------------------------- pier C: warehouses, HMC and open storage
  add(buildToyTransitShed({length: 120, width: 46, height: 12}).group, 455, -470, PI / 2);
  add(buildToyTransitShed({length: 120, width: 46, height: 12}).group, 455, -310, PI / 2);
  add(buildToyHMC().group, 349, -470, PI);
  add(buildToyHMC().group, 349, -290, PI);
  add(buildToyHMC().group, 562, -320, 0);
  add(buildToyMafiTrailer().group, 425, -225, PI / 2);
  add(buildToySPMT().group, 465, -225, PI / 2);
  tpl('map-pierC', (Pp) => {
    const steel = toyMat('#7a8086', {rough: 0.62, metal: 0.25});
    for (let z = -200; z < -40; z += 24) Pp.ext(steel, 400, 510, 0, 2, z, z + 12, 0.3);
  }, root);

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
  for (const side of [-1, 1]) for (const zc of PB.berths) {
    if (side < 0 && zc === PB.sc.berth) continue; // West-North berth cleared for 5 parked Megamax STS cranes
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
  for (const z of [-420, -220]) moor(S.buildToyCargoShip(), 582, z, -PI / 2, 1);
  moor(S.buildToyBulkCarrier(), -320, -340, -PI / 2, 3);
  moor(S.buildToyCoalBarge({name: 'KALBAR 301'}), -588, -300, PI / 2, 1.2);
  add(buildToyExcavator().group, -588, -300, 0.5, WATER + 3.2);
  moor(S.buildToyTugBarge({name: 'TB KIJING 01'}), -588, -372, PI / 2, 0);
  moor(S.buildToyCPOBarge({name: 'CPO 4501'}), -806, -660, PI / 2, 1.0);
  moor(S.buildToyCPOBarge({name: 'CPO 4502'}), -806, -480, PI / 2, 1.0);
  moor(S.buildToyLNGCarrier(), ...P(129, 325), PI / 2, 1.5);
  moor(S.buildToyOilTanker(), ...P(133, 265), PI / 2, 0.4);
  moor(S.buildToyRoRo(), 747, -18, 0, 1);
  // Cruise sideways near Ro-Ro facing KP-2; Ro-Pax & Linkspan on straight north quay
  moor(S.buildToyPassengerShip(), 984, -320, PI / 2, 0.4);
  add(buildToyPBB().group, 1012, -320, PI);
  add(buildToyTransitShed({length: 84, width: 34, height: 10}).group, 1040, -320, PI / 2);
  moor(S.buildToyFerry(), 1190, -542, -PI / 2, 0.5);
  add(buildToyLinkspan().group, 1190, -510, -PI / 2);
  moor(S.buildToyLivestockCarrier(), -456, -602, 0, 1.0);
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

  // ---------------------------------------------------------------- labels
  const L = (t, px, py, y, s) => label(t, ...P(px, py), y, s);
  L('Tank Farm · LNG · minyak · CPO', 165, 435, 110, 1.2);
  L('Dermaga T · dolphin barat · CPO timur', 185, 220, 90, 1.0);
  L('Layby · Patroli & Fire-Tug', 440, 174, 55, 0.85);
  L('Jari A (228 m) · batubara barat · silo timur', 256, 330, 80, 1);
  L('Jari B · peti kemas', 332, 330, 90, 1.1);
  L('Jari C · multipurpose', 408, 330, 80, 1);
  L('Ro-Ro · parkir mobil', 466, 425, 50, 0.9);
  L('Karantina hewan', 230, 405, 40, 0.7);
  L('Backland · logistik', 340, 440, 50, 0.9);
  label('Gerbang masuk', -100, 600, 40, 0.8);
  label('Parkir truk', -120, 68, 30, 0.7);
  label('Gate B masuk', PB.gateIn, PB.laneZ, 30, 0.7);
  label('Gate B keluar', PB.gateOut, PB.laneZ, 30, 0.7);
  label('Parkir traktor', -65, -20, 25, 0.6);
  label('Parkir alat', 62, -20, 25, 0.6);
  label('Blok straddle carrier', PB.blocks[1], -457, 30, 0.7);
  label('Gerbang keluar · X-ray', 300, 560, 40, 0.8);
  label('Gerbang energi', -880, 250, 40, 0.8);
  L('Depo kereta', 264, 480, 50, 0.8);
  L('Terminal cruise', 518, 330, 60, 0.8);
  L('Terminal Ro-Pax', 560, 295, 50, 0.8);
  L('Pinisi · pelabuhan ikan', 620, 296, 50, 0.8);
  L('Marina', 589, 256, 30, 0.7);
  L('Kota', 600, 400, 90, 1);
  L('Pintu masuk', 285, 160, 40, 0.9);
  L('Alur masuk', 285, 95, 40, 0.9);
  L('Pilot boarding ground', 335, 80, 40, 0.8);
  L('Siaga tug', 303, 191, 30, 0.7);
  L('Tambatan tunggu', 403, 232, 30, 0.7);
  L('Kolam putar 1', 316, 242, 30, 0.8);
  L('Kolam putar 2', 463, 292, 30, 0.8);
  L('Anchorage kargo + karantina', 526, 104, 60, 1.1);
  L('Anchorage tanker / berbahaya', 108, 84, 60, 1);
  L('Area STS transfer', 80, 162, 40, 0.8);
  L('Transshipment tongkang', 79, 381, 40, 0.8);

  const spots = [
    {name: 'Overview', x: 0, z: -400, d: 3300},
    {name: 'Pintu masuk + alur', x: P(285, 130)[0], z: P(285, 130)[1], d: 1000},
    {name: 'Zona energi', x: -920, z: -550, d: 1300},
    {name: 'Jari A · curah', x: -456, z: -300, d: 800},
    {name: 'Jari B · peti kemas', x: 0, z: -300, d: 850},
    {name: 'Jari C · multipurpose', x: 460, z: -300, d: 750},
    {name: 'Ro-Ro + feri', x: 1020, z: -320, d: 950},
    {name: 'Teluk kota · cruise', x: 1060, z: -340, d: 780},
    {name: 'Backland + depo kereta', x: -100, z: 480, d: 1100},
    {name: 'Anchorage', x: 900, z: -1750, d: 1700},
  ];
  const tick = (t) => {
    for (const f of ticks) f(t);
  };
  tick(0);
  // ---------------------------------------------------------------- the route graph, for the movers
  // A link joins two routes where one ends on (or starts from) the other: {from, sFrom, to, sTo}. Found from the
  // geometry (an end within the other road's half width + 4 m). The two-way roads' centre lines stay out: their
  // per-direction lane routes (.E / .W) carry the links. path(from, to) chains routes into legs [{route, s0, s1}];
  // follow(legs) gives the length and the pose at a distance along them.
  const links = [];
  {
    const key = new Set();
    const link = (from, sFrom, to, sTo) => {
      const k = `${from}>${to}`;
      if (key.has(k)) return;
      key.add(k);
      links.push({from, sFrom, to, sTo});
    };
    const all = Object.keys(routes);
    const oneWay = all.filter((n) => !routes[n].twoWay);
    const twoWay = all.filter((n) => routes[n].twoWay && routes[`${n}.E`]);
    for (const a of oneWay) {
      const A = routes[a];
      if (A.closed) continue;
      const [p0, p1] = [A.points[0], A.points[A.points.length - 1]];
      // onto / off one-way roads (never a lane of a two-way road directly: see below)
      for (const b of oneWay) {
        const B = routes[b];
        if (a === b || B.laneOf) continue;
        const tol = (B.w ?? 6) / 2 + 4;
        const e = B.nearest(p1[0], p1[1]);
        if (e.d <= tol && e.s < B.L - 1) link(a, A.L, b, e.s);
        const st = B.nearest(p0[0], p0[1]);
        if (st.d <= tol && st.s > 1) link(b, st.s, a, 0);
      }
      // onto / off a two-way road: either of its lanes (turning left or right), never the route's own road (no U-turns)
      for (const c of twoWay) {
        if (A.laneOf === c) continue;
        const C = routes[c];
        const tol = C.w / 2 + 4;
        for (const lane of [`${c}.E`, `${c}.W`]) {
          const Ln = routes[lane];
          if (C.nearest(p1[0], p1[1]).d <= tol) {
            const e = Ln.nearest(p1[0], p1[1]);
            if (e.s < Ln.L - 1) link(a, A.L, lane, e.s);
          }
          if (C.nearest(p0[0], p0[1]).d <= tol) {
            const st = Ln.nearest(p0[0], p0[1]);
            if (st.s > 1) link(lane, st.s, a, 0);
          }
        }
      }
    }
  }
  /** chain routes from one to another: who ('truck' | 'tractor' | 'sc') keeps each to the roads it may use */
  const may = {truck: ['all'], tractor: ['all', 'tractor'], sc: ['all', 'tractor', 'sc']};
  const path = (from, to, {who = 'tractor', sFrom = 0} = {}) => {
    // the shortest by distance driven (Dijkstra over link states)
    const ok = (r) => r === from || r === to || may[who].includes(routes[r].users ?? 'all');
    const open = [{r: from, s: sFrom, d: 0, legs: []}];
    const done = new Set();
    while (open.length) {
      open.sort((a, b) => a.d - b.d);
      const {r, s, d, legs} = open.shift();
      const k = `${r}@${Math.round(s / 10)}`;
      if (done.has(k)) continue;
      done.add(k);
      if (r === to) return [...legs, {route: r, s0: s, s1: routes[r].L}];
      for (const l of links) {
        if (l.from !== r || !ok(l.to)) continue;
        const closed = routes[r].closed;
        if (!closed && l.sFrom < s - 0.5) continue;
        const run = l.sFrom >= s ? l.sFrom - s : routes[r].L - s + l.sFrom;
        if (done.has(`${l.to}@${Math.round(l.sTo / 10)}`)) continue;
        open.push({r: l.to, s: l.sTo, d: d + run, legs: [...legs, {route: r, s0: s, s1: l.sFrom}]});
      }
    }
    return null;
  };
  const follow = (legs) => {
    const len = legs.map(({route: r, s0, s1}) => (s1 >= s0 ? s1 - s0 : routes[r].L - s0 + s1));
    const L = len.reduce((a, b) => a + b, 0);
    const at = (d) => {
      d = Math.min(L, Math.max(0, d));
      let i = 0;
      while (i < legs.length - 1 && d > len[i]) d -= len[i++];
      const {route: r, s0} = legs[i];
      return routes[r].at((s0 + d) % (routes[r].L + 1e-9));
    };
    return {L, at};
  };
  // the stops: where a mover waits or parks ({name, x, z, ry}, the tractor's or carrier's centre; route and s where it
  // sits on one): the gates' queue slots, OCR portals and barriers (2 lanes each), the truck lot's stalls, the tractor
  // pocket, the CFS docks and its reach stackers' truck spots, the empty depot's handler spot; and per crane its stop
  // (crane.stop), per RTG block lane and bay pierB.rtgStop(bi, si, z)
  {
    const stops = [];
    const stop = (name, x, z, ry, onRoute = null) => {
      const o = {name, x, z, ry};
      if (onRoute) Object.assign(o, {route: onRoute, s: routes[onRoute].nearest(x, z).s});
      stops.push(o);
    };
    const LZ = PB.laneZ;
    for (const [lane, dz] of [[1, -3], [2, 3]]) {
      for (let k = 0; k < 7; k++) stop(`gateIn.queue${lane}.${k}`, PB.gateIn - 45 - k * 25, LZ + dz, 0, 'pierB.in');
      stop(`gateIn.ocr${lane}`, PB.gateIn - 20, LZ + dz, 0, 'pierB.in');
      stop(`gateIn.barrier${lane}`, PB.gateIn + 3, LZ + dz, 0, 'pierB.in');
      stop(`gateOut.queue${lane}`, PB.gateOut - 45, LZ + dz, 0, 'pierB.out');
      stop(`gateOut.ocr${lane}`, PB.gateOut - 20, LZ + dz, 0, 'pierB.out');
      stop(`gateOut.barrier${lane}`, PB.gateOut + 3, LZ + dz, 0, 'pierB.out');
    }
    for (let i = 0; i < 11; i++) {
      const z = 42.5 + i * 5;
      stop(`lot.W${i}`, -145, z, 0);
      stop(`lot.M${i}`, -117, z, PI);
      stop(`pocket${i}`, -97.5 + i * 5, -27, PI / 2);
    }
    [60, 70, 80, 90].forEach((z, i) => stop(`cfs.dock${i + 1}`, 129.5 - 17.25, z, PI));
    stop('cfs.rs04', 250, 80 + 9.9, -PI / 2, 'cfs');
    stop('cfs.rs05', 178, 63 - 9.9, PI / 2, 'cfs.middle');
    stop('empty.eh02', PB.emptyX, -110 - 9.9, PI / 2, 'pierB.emptyAisle');
    pierB.stops = stops;
    pierB.stopById = Object.fromEntries(stops.map((o) => [o.name, o]));
    /** a truck in a block's RTG lane with its box under the RTG's spreader at bay z (sections 0, 1: outside trucks,
     *  9.9 m box offset; 2: tractors, 9.8) */
    pierB.rtgStop = (bi, si, z) => {
      const n = PB.north(bi);
      const off = PB.outside.includes(si) ? 9.9 : 9.8;
      return {x: PB.blocks[bi] + PB.lane, z: z + (n ? -off : off), ry: n ? PI / 2 : -PI / 2, route: `pierB.lane${bi}.${si}`};
    };
  }
  return {root, tick, spots, labels, outlines, pads, roads, landMat, ships, routes, links, path, follow, gates, pierB};
}
