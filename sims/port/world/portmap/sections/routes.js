// Portmap section: the route graph for the movers (stops, links, pier B's stop table and RTG stops).

import {PB, boxOffset} from '../pb-layout.js';

const PI = Math.PI;

export function buildRoutes({routes, pierB}) {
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
    stop('cfs.rs04', 250, 80 + boxOffset('road'), -PI / 2, 'cfs');
    stop('cfs.rs05', 178, 63 - boxOffset('road'), PI / 2, 'cfs.middle');
    stop('empty.eh02', PB.emptyX, -110 - boxOffset('road'), PI / 2, 'pierB.emptyAisle');
    pierB.stops = stops;
    pierB.stopById = Object.fromEntries(stops.map((o) => [o.name, o]));
    /** a truck in a block's RTG lane with its box under the RTG's spreader at bay z (sections 0, 1: outside trucks,
     *  the road truck's box offset; 2: tractors, theirs) */
    pierB.rtgStop = (bi, si, z) => {
      const n = PB.north(bi);
      const off = boxOffset(PB.outside.includes(si) ? 'road' : 'tractor');
      return {x: PB.blocks[bi] + PB.lane, z: z + (n ? -off : off), ry: n ? PI / 2 : -PI / 2, route: `pierB.lane${bi}.${si}`};
    };
  }
  return {links, path, follow};
}
