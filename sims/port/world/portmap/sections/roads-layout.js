// Portmap section: the road network. Roads are paths (rounded polylines) with fillets at junctions, give-way lines, zebra crossings; the layout of the ring, links, pier roads and pier B's lanes.

import {P} from '../geometry.js';
import {PB} from '../pb-layout.js';
import {buildToyGate} from '../../../models/infra.js';

const HIGHWAY = '#3c3f45';
const PI = Math.PI;

export async function buildRoadLayout({onStep, pad, roads, hwyMat, add}) {
  await onStep?.(22, 'Road Network');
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
    // no paint over the crane rails (landside PB.rail.land, waterside PB.rail.water): the connectors cross the landside one
    for (const s of [-1, 1]) for (const x of [PB.rail.land, PB.rail.water]) quiet.push([s * x - 1.2, -600, s * x + 1.2, 0]);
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
      const x0 = PB.blocks[bi] + PB.sc.offsets[0] - PB.sc.pitch / 2;
      const x1 = PB.blocks[bi] + PB.sc.offsets[PB.sc.offsets.length - 1] + PB.sc.pitch / 2;
      for (const z of [z0 + 4, z1 - 4]) marksY.push({x: (x0 + x1) / 2, z, l: x1 - x0, w: 0.4, ry: 0});
      for (const x of [x0, x1]) marksY.push({x, z: (z0 + z1) / 2, l: z0 - z1 + 8, w: 0.4, ry: PI / 2});
    }
    // the leg tracks: a short yellow line each side of every row at both ends
    for (const x of PB.sc.rows) for (const sx of [-PB.sc.legX, PB.sc.legX]) for (const z of [z0 + 1, z1 - 1]) marksY.push({x: x + sx, z, l: 6, w: 0.3, ry: PI / 2});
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
  return {marks, marksY, arrowsW, asp, pntW, pntY, arrowsY, routes, gates, RN, RS};
}
