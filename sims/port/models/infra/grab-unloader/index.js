// Grab Ship Unloader (Konecranes AGD, size class 1): rail-mounted gantry rope-trolley bulk unloader.
// @scale real (k = 1), @reference Konecranes AGD class 1 (outreach 30-33 m [AGD], rail span 14 m [EST],
//   backreach 10-20 m [EST]); deployed posture + catwalk/rope-trolley from a Bristol Port photo (Konecranes
//   case study) [AGD-foto]; front-view portal proportions from TAKRAF GSU, a generic class, NOT AGD [GEN];
//   stowed angle (85 deg, estimated: no AGD photo of the parked boom), reeving layout, lift heights and the
//   daily-operation interlocks are Tahap-2 derivations, all [EST] - see .claude/work/grab-ship-unloader/spec.md.
// Origin: rail-gauge centre (x = 0), rail-span centre (z = 0), y = 0 at rail head / quay top. +x = gantry
// travel (no "front"); -z = waterside (boom, ship); +z = landside (backreach, machinery house).
//
// Kinematics (phase 3.4): every setter goes through blockReason() in kinematics.js (interlocks I1-I7, spec.md
// Pilar 4.8) and refuses the move when blocked (returns false, state.blocked says why). The storm/parking
// interlocks follow US practice for rail-mounted portal cranes (29 CFR 1917.45(g)(3)-(4)), not a confirmed
// Konecranes AGD spec; "boom raised before normal gantry travel" (I4) is a general engineering assumption that
// no source states. After each accepted move the 4 trolley ropes, 2 boom-hoist ropes and the 2-link forestay
// are re-solved and every sheave/drum spins by the rope length that passed over it.
import * as THREE from 'three';
import {toyMat} from '../../../core/style.js';
import {tpl, mats} from '../../../core/parts.js';
import {buildClamshellAttachment} from '../mhc-attachments.js';
import {PAL, GSU_SPEC as S, clamp} from './spec.js';
import {buildFrame} from './frame.js';
import {buildBoom, sheaveWheel, addCheekBracket} from './boom.js';
import {buildRopes} from './ropes.js';
import {blockReason} from './kinematics.js';

const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});
const DEG = Math.PI / 180;
const CLOSE_TRAVEL = 2.0; // [EST] closing-rope payout from closed to fully open (drives the close drums only)

function buildBogie(color) {
  const group = new THREE.Group();
  const M = mats();
  tpl(`gsu-bogie|${color}`, (P) => {
    const body = paint(color, 0.55);
    const steel = paint(PAL.steel, 0.55);
    const dark = paint(PAL.dark, 0.6);
    const rubber = paint(PAL.rubber, 0.85);
    // Exact STS undercarriage proportions: leg collar + main equalizer beam + 2 bogie trucks above wheel axles
    P.ext(body, -1.35, 1.35, 1.6, 2.25, -0.7, 0.7, 0.08);
    P.ext(dark, -2.6, 2.6, 1.05, 1.65, -0.65, 0.65, 0.12);
    for (const bx of [-1.45, 1.45]) {
      P.ext(steel, bx - 1.05, bx + 1.05, 0.62, 1.12, -0.34, 0.34, 0.06);
    }
    P.ext(rubber, -2.8, -2.6, 1.12, 1.5, -0.35, 0.35, 0.04);
    P.ext(rubber, 2.6, 2.8, 1.12, 1.5, -0.35, 0.35, 0.04);
  }, group);
  const wheels = [];
  for (const bx of [-1.45, 1.45]) {
    for (const wx of [-0.58, 0.58]) {
      const w = new THREE.Group();
      w.position.set(bx + wx, 0.52, 0);
      group.add(w);
      tpl(`gsu-wheel|${color}`, (P) => {
        P.cyl(M.ink, 0.52, 0.52, 0.44, 0, 0, 0, 'z', 16);
        P.cyl(paint(PAL.steel, 0.5), 0.22, 0.22, 0.52, 0, 0, 0, 'z', 10);
        P.bar(paint(PAL.steel, 0.5), [0, -0.4, 0.24], [0, 0.4, 0.24], 0.06, 0);
      }, w);
      wheels.push(w);
    }
  }
  return {group, wheels};
}

/**
 * Open trolley frame (phase 3.4 redraw: the 3.3 solid box swallowed the trolley sheaves and every rope ran
 * through it). Side frames |x| 1.0-1.2, top cross beams at the ends and the middle (above the 21.70 rope level),
 * 4 wheels on the x +-1.3 rails, sheave axles at z +-0.9. Group origin at the rail top (y 21.8).
 */
function buildTrolley(color, zT) {
  const group = new THREE.Group();
  group.position.set(0, S.trolleyRailY, zT);
  tpl(`gsu-trolley|${color}`, (P) => {
    const body = paint(color, 0.55);
    const dark = paint(PAL.dark, 0.6);
    for (const sx of [-1, 1]) {
      P.ext(body, Math.min(sx * 1.0, sx * 1.2), Math.max(sx * 1.0, sx * 1.2), -0.9, 0.4, -1.6, 1.6, 0.04);
      for (const sz of [-1, 1]) {
        P.cyl(dark, 0.2, 0.2, 0.1, sx * 1.3, 0.2, sz * 1.15, 'x', 14); // wheel on the rail (rail top = local 0)
        P.ext(dark, -1.2, 1.2, -0.9, -0.72, Math.min(sz * 1.42, sz * 1.6), Math.max(sz * 1.42, sz * 1.6), 0.02);
      }
    }
    // top cross beams: middle + landside end run through; the waterside end is split (|x| >= 0.5) because the
    // F return run enters there from the boom tip at any slope between level (boom 0) and steep (boom 85)
    for (const z of [0, 1.5]) P.ext(body, -1.2, 1.2, 0.15, 0.4, z - 0.12, z + 0.12, 0.03);
    for (const sx of [-1, 1]) P.ext(body, Math.min(sx * 0.5, sx * 1.2), Math.max(sx * 0.5, sx * 1.2), 0.15, 0.4, -1.62, -1.38, 0.03);
    for (const z of [-0.9, 0.9]) P.cyl(dark, 0.06, 0.06, 2.0, 0, -0.6, z, 'x', 10);
  }, group);
  const makeWheel = (x, z, w) => {
    const g = new THREE.Group();
    g.position.set(x, S.sheave.trolley.y - S.trolleyRailY, z);
    group.add(g);
    return sheaveWheel(g, S.sheave.trolley.r, w);
  };
  const T_F = [-1, 1].map((sx) => makeWheel(sx * S.ropeX.Fret, -0.9, 0.2));
  const T_R = [-1, 1].map((sx) => makeWheel(sx * S.ropeX.R, 0.9, 0.16));
  return {group, T_F, T_R};
}

function buildDrum(x, z, len) {
  const g = new THREE.Group();
  g.position.set(x, S.sheave.drum.y, z);
  tpl(`gsu-drum|${len}`, (P) => {
    const r = S.sheave.drum.r;
    P.cyl(paint(PAL.dark, 0.55), r, r, len, 0, 0, 0, 'x', 14);
    for (const fx of [-1, 1]) P.cyl(paint(PAL.steel, 0.55), r + 0.12, r + 0.12, 0.05, (fx * len) / 2, 0, 0, 'x', 16);
    P.bar(paint(PAL.steel, 0.5), [-len / 2, r, 0], [len / 2, r, 0], 0.05, 0); // spin mark
  }, g);
  return g;
}

/** storm pin at a leg corner: fixed guide sleeve + barrel + brackets (static) and the moving pin + rod. */
function buildStormPin(color, sx, sz) {
  const sp = S.stormPin;
  const base = new THREE.Group();
  base.position.set(sx * S.legBaseX, 0, sz * (S.zLR - 1.0));
  const barrelTop = sp.yUp + sp.len / 2 + sp.lMin; // cylinder length L_min when the pin is up
  tpl(`gsu-stormguide|${color}|${sz}`, (P) => {
    const dark = paint(PAL.dark, 0.6);
    P.cyl(dark, 0.17, 0.17, 0.6, 0, 0.4, 0, 'y', 14);
    P.cyl(paint(color, 0.55), 0.14, 0.14, sp.barrel, 0, barrelTop - sp.barrel / 2, 0, 'y', 14);
    for (const y of [0.6, barrelTop - 0.5]) P.ext(dark, -0.1, 0.1, y, y + 0.12, Math.min(0, sz * 0.62), Math.max(0, sz * 0.62), 0.02);
  }, base);
  const pin = new THREE.Group();
  pin.position.y = sp.yUp;
  base.add(pin);
  tpl(`gsu-stormpin|${color}`, (P) => {
    P.cyl(paint(PAL.cope, 0.5), 0.1, 0.1, sp.len, 0, 0, 0, 'y', 12);
    P.cyl(paint(PAL.steel, 0.4), 0.06, 0.06, sp.rod, 0, sp.len / 2 + sp.rod / 2, 0, 'y', 10);
  }, pin);
  return {base, pin, barrelTop};
}

/** rail clamp between the two bogies of a rail: housing + arm to the sill (static), two jaws (rotate). */
function buildRailClamp(color, sx, sz) {
  const g = new THREE.Group();
  g.position.set(sx * S.railClampX, 0, sz * S.zLR);
  const body = new THREE.Group();
  g.add(body);
  tpl(`gsu-railclamp|${color}|${sx}`, (P) => {
    const dark = paint(PAL.dark, 0.55);
    P.ext(dark, -0.3, 0.3, 0.45, 0.85, -0.3, 0.3, 0.04);
    P.ext(dark, Math.min(sx * 0.3, sx * 1.25), Math.max(sx * 0.3, sx * 1.25), 0.55, 0.75, -0.15, 0.15, 0.02);
  }, body);
  const jaws = [-1, 1].map((jz) => {
    const j = new THREE.Group();
    j.position.set(0, 0.45, jz * 0.12);
    body.add(j);
    tpl('gsu-railclamp-jaw', (P) => P.ext(paint(PAL.cope, 0.5), -0.25, 0.25, -0.42, 0, -0.03, 0.03, 0.01), j);
    return {j, jz};
  });
  return {group: g, body, jaws};
}

/**
 * @param {object} o {color, outreach (30-33, clamped), backreach (10-20, clamped)}
 * @returns {{group, railSpan, outreach, backreach, liftAbove, liftBelow, boomStowDeg, anchors, state,
 *   setTrolley(z), setHoist(yHead), setGrab(open), setBoom(t), setStormPins(t), setRailClamps(t), roll(d),
 *   setWind(level), can(action, value), reset()}} every setter returns true when moved, false when interlocked.
 */
export function buildToyGrabShipUnloader({color = PAL.body, outreach = 32, backreach = 10} = {}) {
  outreach = clamp(outreach, S.outreachRange[0], S.outreachRange[1]);
  backreach = clamp(backreach, S.backreachRange[0], S.backreachRange[1]);
  const group = new THREE.Group();
  group.name = 'GrabShipUnloader';

  const frame = buildFrame({color, backreach});
  group.add(frame.group);

  // bogies (16 wheels), storm pins, rail clamps
  const bogies = [], stormPins = [], railClamps = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bg = buildBogie(color);
      bg.group.position.set(sx * S.legBaseX, 0, sz * S.zLR);
      group.add(bg.group);
      bogies.push(bg);
      const sp = buildStormPin(color, sx, sz);
      group.add(sp.base);
      stormPins.push(sp);
      const rc = buildRailClamp(color, sx, sz);
      group.add(rc.group);
      railClamps.push(rc);
    }
  }

  // drums, deflectors, apex sheaves
  const dr = S.sheave.drum;
  const drums = {
    fHoist: buildDrum(-0.65, dr.zF, 1.2), fClose: buildDrum(0.65, dr.zF, 1.2),
    rHoist: buildDrum(-0.95, dr.zR, 1.6), rClose: buildDrum(0.95, dr.zR, 1.6),
    boomHoist: buildDrum(0, dr.zBoom, 5.6),
  };
  for (const d of Object.values(drums)) group.add(d);
  const sheave = (x, y, z, r, w) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    group.add(g);
    return sheaveWheel(g, r, w);
  };
  const dF = S.sheave.deflectorF, dR = S.sheave.deflectorR;
  const deflF = [-1, 1].map((sx) => sheave(sx * S.ropeX.Ffwd, dF.y, dF.z, dF.r, 0.2));
  const deflR = [-1, 1].map((sx) => sheave(sx * S.ropeX.R, dR.y, dR.z, dR.r, 0.16));
  const apexSheaves = [-1, 1].map((sx) => sheave(sx * S.boomHoistX, S.apex.y, S.apex.z, S.sheave.apex.r, 0.5));
  // Open cheek-plate brackets + cross-beam for deflector and apex sheaves (Aturan Emas 8)
  tpl(`gsu-sheave-mounts|${color}`, (P) => {
    const steel = paint(PAL.steel, 0.55);
    const dark = paint(PAL.dark, 0.6);
    P.bar(steel, [-S.girderInnerX, S.girderTop - 0.2, dF.z], [S.girderInnerX, S.girderTop - 0.2, dF.z], 0.22, 0);
    for (const sx of [-1, 1]) {
      addCheekBracket(P, steel, dark, sx * S.ropeX.Ffwd, dF.y, dF.z, dF.r, 0.2, S.girderTop - 0.2);
      addCheekBracket(P, steel, dark, sx * S.ropeX.R, dR.y, dR.z, dR.r, 0.16, S.girderTop - 0.2);
      addCheekBracket(P, steel, dark, sx * S.boomHoistX, S.apex.y, S.apex.z, S.sheave.apex.r, 0.5, S.apex.y);
    }
  }, group);

  // boom (pivot at the hinge), trolley, grab, ropes + forestay
  const bm = buildBoom({color, outreach});
  const {boom, boomTip} = bm;
  boom.position.set(S.hinge.x, S.hinge.y, S.hinge.z);
  group.add(boom);

  const trolley = buildTrolley(color, S.zHopper);
  group.add(trolley.group);
  const grabRig = new THREE.Group();
  grabRig.position.set(0, S.headMax, S.zHopper);
  group.add(grabRig);
  const clamshell = buildClamshellAttachment({color: PAL.grab});
  clamshell.group.scale.setScalar(S.grabScale);
  grabRig.add(clamshell.group);
  const ropes = buildRopes(group, {color, outreach});

  // anchors (Pilar 5)
  const anchor = (x, y, z, parent = group) => {
    const a = new THREE.Object3D();
    a.position.set(x, y, z);
    parent.add(a);
    return a;
  };
  const anchors = {
    cabEye: anchor(3.8, 19.06, -9.6), grabHook: grabRig, hopperDrop: anchor(0, 13.5, S.zHopper),
    feed: anchor(0, 4.8, S.zHopper), boomTip, cabDoor: anchor(3.25, 17.57, -7.8),
    houseDoor: anchor(3.0, 24.6, 6.0), stairFoot: anchor(8.5, 0, 9.4),
    cctvTrolley: anchor(0, -1.2, 0, trolley.group),
    stormPinSocket: stormPins.map((p) => anchor(p.base.position.x, 0, p.base.position.z)),
    railClampJaw: railClamps.map((c) => c.group),
    wheelContact: bogies.flatMap((b) => b.wheels.map((w) => anchor(w.position.x, 0, 0, w.parent))),
  };

  // state: the groups (for callers) + the kinematic pose the interlocks read
  const state = {
    boom, trolley: trolley.group, grabRig, clamshell, bogies, stormPins, railClamps, drums,
    deflectors: [deflF[0], deflR[0], deflF[1], deflR[1]], apexSheaves, ropes,
    zT: S.zHopper, yHead: S.headMax, open: 0.3, boomT: 0, pinT: 0, clampT: 1, wind: 0, x: 0,
    blocked: null, solve: null,
  };

  // per-frame re-solve: boom angle, trolley/grab placement, ropes + forestay, sheave and drum spin
  const spin = (g, m, r, s) => (g.rotation.x = (-s * m) / r);
  const sync = () => {
    const theta = state.boomT * S.boomStowDeg * DEG;
    boom.rotation.x = theta;
    trolley.group.position.z = state.zT;
    grabRig.position.set(0, state.yHead, state.zT);
    const res = ropes.update({theta, zT: state.zT, yHead: state.yHead});
    state.solve = res;
    for (const r of res.trolley) {
      const i = r.sx < 0 ? 0 : 1;
      const closeExtra = r.id.endsWith('Close') ? CLOSE_TRAVEL * state.open : 0;
      spin(drums[r.id], r.length + closeExtra, dr.r, -1);
      if (r.group === 'F') {
        spin(deflF[i], r.mTail[1], dF.r, -1);
        spin(bm.guSheaves[i], r.mTail[2], S.sheave.guF.r, -1);
        spin(bm.tipSheaves[i], r.mTail[3], S.sheave.boomTip.r, 1);
        spin(trolley.T_F[i], r.mTail[4], S.sheave.trolley.r, -1);
      } else {
        spin(deflR[i], r.mTail[1], dR.r, -1);
        spin(trolley.T_R[i], r.mTail[2], S.sheave.trolley.r, 1);
      }
    }
    const bh = res.boomHoist[0];
    spin(drums.boomHoist, bh.payout, dr.r, 1);
    apexSheaves.forEach((g) => spin(g, 2 * bh.fallLen, S.sheave.apex.r, 1));
    bm.hoistBlock.forEach((g) => spin(g, bh.fallLen, S.sheave.apex.r, -1));
  };
  const applyPins = () => {
    const sp = S.stormPin;
    for (const p of stormPins) p.pin.position.y = sp.yUp + (sp.yIn - sp.yUp) * state.pinT;
  };
  const applyClamps = () => {
    for (const c of railClamps) {
      c.body.position.y = 0.06 * (1 - state.clampT);
      for (const {j, jz} of c.jaws) j.rotation.x = -jz * 0.45 * (1 - state.clampT);
    }
  };

  const act = (action, v, apply) => {
    const why = blockReason(state, action, v);
    if (why) {
      state.blocked = {action, value: v, why};
      return false;
    }
    apply();
    return true;
  };
  const setTrolley = (z) => {
    z = clamp(z, S.ztMin, S.zHopper);
    return act('trolley', z, () => ((state.zT = z), sync()));
  };
  const setHoist = (y) => {
    y = clamp(y, S.headMin, S.headMax);
    return act('hoist', y, () => ((state.yHead = y), sync()));
  };
  const setGrab = (open) => {
    open = clamp(open, 0, 1);
    return act('grab', open, () => {
      state.open = open;
      clamshell.setOpen(open);
      sync();
    });
  };
  const setBoom = (t) => {
    t = clamp(t, 0, 1);
    return act('boom', t, () => ((state.boomT = t), sync()));
  };
  const setStormPins = (t) => {
    t = clamp(t, 0, 1);
    return act('stormPins', t, () => ((state.pinT = t), applyPins()));
  };
  const setRailClamps = (t) => {
    t = clamp(t, 0, 1);
    return act('railClamps', t, () => ((state.clampT = t), applyClamps()));
  };
  const roll = (d) =>
    act('travel', d, () => {
      state.x += d;
      group.position.x += d;
      for (const bg of bogies) for (const w of bg.wheels) w.rotation.z -= d / 0.52;
    });
  /** wind level from the anemometer: 0 calm, 1 warning speed, 2 shutdown speed (29 CFR 1917.45(g)(3)). */
  const setWind = (level) => {
    state.wind = clamp(Math.round(level), 0, 2);
    return true;
  };
  const can = (action, value) => !blockReason(state, action, value);
  /** back to the working default (boom down, trolley over the hopper, clamps on, pins out), bypassing interlocks. */
  const reset = () => {
    group.position.x -= state.x;
    Object.assign(state, {zT: S.zHopper, yHead: S.headMax, open: 0.3, boomT: 0, pinT: 0, clampT: 1, wind: 0, x: 0, blocked: null});
    for (const bg of bogies) for (const w of bg.wheels) w.rotation.z = 0;
    clamshell.setOpen(state.open);
    applyPins();
    applyClamps();
    sync();
  };
  reset();

  return {
    group, railSpan: S.railSpan, outreach, backreach, liftAbove: 14.68, liftBelow: 14.4,
    boomStowDeg: S.boomStowDeg, anchors, state, setTrolley, setHoist, setGrab, setBoom, setStormPins,
    setRailClamps, roll, setWind, can, reset,
  };
}
