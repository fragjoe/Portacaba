// Portmap section: pier B, the container terminal: cranes, container yard slots, RTG blocks, reefer and empty depots.

import {CONTAINER_COLORS as CC, buildContainerField, BOX} from '../../../models/props.js';
import {PB, pbBays, boxOffset} from '../pb-layout.js';
import {buildToyRedCabTractor, buildToyPrimeMover, buildToyTerminalTractor, buildToySkeletalTrailer, buildToyTerminalChassis, buildToyRTG, buildToyEmptyHandler, buildToyReachStacker, buildToyForklift, buildToyStraddleCarrier, EMPTY_HANDLER_CARRY} from '../../../models/vehicles.js';
import {buildToyReeferRack, buildToyMegamaxSTS, buildToyLowProfileSTS, buildToyPanamaxSTS, buildToyQuayCrane} from '../../../models/infra.js';
import * as THREE from 'three';

const PI = Math.PI;

export async function buildPierBYard({onStep, gates, root, add}) {
  await onStep?.(42, 'Pier B · Terminal');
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
          for (let z = sec[0] - (BOX.L20 / 2 + 1); z - BOX.L20 / 2 >= sec[1]; z -= PB.emptyStep, b++) {
            const t = rnd() < 0.08 ? 0 : 4 + (rnd() < 0.5 ? 1 : 0);
            const c = [CC.orange, CC.sky, CC.steel, CC.white, CC.lavender][Math.floor(rnd() * 5)];
            slot(`B${bi}.${si}.${b}.${r}`, 'empty', bx + u, z, BOX.L20, t, () => (rnd() < 0.7 ? c : pick()));
          }
        });
        return;
      }
      if (reefer) {
        // a rack down the block with a row of reefers each side, two more rows toward the truck lane
        const rack = buildToyReeferRack({bays: zs.length, pitch: PB.bay});
        const rackX = -5.3; // the rack's centre across the block; a reefer row either side of it, then two more toward the lane
        const rd = 1.6 + BOX.W / 2 + 0.3; // rack half width + gap + box half width
        add(rack.group, bx + rackX, (zs[0] + zs[zs.length - 1]) / 2, PI / 2);
        zs.forEach((z, b) => [rackX - rd, rackX + rd, rackX + rd + PB.rowPitch, rackX + rd + 2 * PB.rowPitch].forEach((u, r) => {
          const t = r === 0 ? 2 : 1 + (rnd() < 0.5 ? 1 : 0);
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
        rtg.setTrolley(overLane ? LANE : PB.rows[Math.floor(rnd() * PB.rows.length)]);
        rtg.setHoist(overLane ? 6.4 : 12.5);
        add(rtg.group, bx, z, PI / 2);
        pierB.rtgs.push({rtg, block: bi, section: si, x: bx, z});
        const n = PB.north(bi);
        if (overLane) truck(bx + LANE, z + (n ? -1 : 1) * boxOffset(PB.outside.includes(si) ? 'road' : 'tractor'), n ? PI / 2 : -PI / 2, rnd() < 0.5 ? pick() : null, PB.outside.includes(si) ? 'road' : 'tractor');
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
      add(eh.group, ex - EMPTY_HANDLER_CARRY, -110, 0);
      ehs.push({eh, x: ex - EMPTY_HANDLER_CARRY, z: -110, ry: 0});
      truck(ex, -110 - boxOffset('road'), PI / 2, CC.sky, 'road');
      const eh3 = buildToyEmptyHandler({number: '03'});
      eh3.setLift(12);
      add(eh3.group, ex + PB.emptyRows[2] - EMPTY_HANDLER_CARRY, -150, 0);
      ehs.push({eh: eh3, x: ex + PB.emptyRows[2] - EMPTY_HANDLER_CARRY, z: -150, ry: 0});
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
      await onStep?.(46, 'Pier B · Cranes');
      const bays = isMegamaxBerth ? [104.5, 68.5, 32.5, -3.5, -39.5] : PB.craneBays;
      for (const bay of bays) {
        const num = String(n).padStart(2, '0');
        // railGauge 20: pier B's apron is laid out for 20 m rails; the real 30.48 m is a layout change (migrasi-skala.md, phase 3)
        // 4 distinct STS classes across Pier B's 20 m quay rails (x +-126..+-146); Megamax berth has 5 parked cranes (no ship)
        const qc = isMegamaxBerth
          ? buildToyMegamaxSTS({number: `M${num}`, railGauge: 20})
          : side > 0 && zc === PB.sc.berth
            ? buildToyLowProfileSTS({number: `L${num}`, lift: 12, railGauge: 20})
            : side < 0
              ? buildToyPanamaxSTS({number: `P${num}`, lift: 12, railGauge: 20})
              : buildToyQuayCrane({number: num, lift: 12, railGauge: 20});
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
          crane.stop = {x: lx, z: z + hz * boxOffset('tractor'), ry: dir, who: 'tractor'};
          truck(lx, z + hz * (k === 3 ? boxOffset('tractor') : 24), dir, k === 2 || k === 3 ? pick() : null);
        }
        n++;
      }
    }
    // 3 extra parked Post-Panamax STS cranes at the unused south-east corner (z = -96, -60, -24)
    for (const zp of [-96, -60, -24]) {
      const qc = buildToyQuayCrane({number: String(n++).padStart(2, '0'), lift: 12, railGauge: 20});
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
      truck(250, 80 + boxOffset('road'), -PI / 2, pick(), 'road');
      stacker('04', 237, 80, 0, 13, BOX.ON_CHASSIS);
      truck(178, 63 - boxOffset('road'), PI / 2, pick(), 'road');
      stacker('05', 191, 63, PI, 13, BOX.ON_CHASSIS);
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
  return {pierB};
}
