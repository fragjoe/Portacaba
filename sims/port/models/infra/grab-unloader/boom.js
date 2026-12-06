// Grab Ship Unloader: the waterside boom. A pivoted Group at the hinge (raised 0 deg = working / horizontal,
// up to boomStowDeg = parked); static twin-chord lattice body (tpl) + its sheave children (tip, root "G_u",
// boom-hoist block) whose world position the parent's rotation.x handles for free. Boom-local coords:
// s = distance from the pin (local z = -s), o = offset perpendicular to the boom axis (local y = o).
import * as THREE from 'three';
import {toyMat} from '../../../core/style.js';
import {tpl} from '../../../core/parts.js';
import {HUMAN} from '../../../core/scale.js';
import {PAL, GSU_SPEC as S} from './spec.js';

const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});

/**
 * A sheave wheel on group g (Aturan Emas 8): grooved disc + hub + a spoke on each face so its spin reads on the
 * bench; axis 'x'. One builder for every GSU sheave, so a `gsu-sheave|r|w` tpl key always means one geometry.
 */
export function sheaveWheel(g, r, w) {
  tpl(`gsu-sheave|${r}|${w}`, (P) => {
    const dark = paint(PAL.dark, 0.6);
    P.cyl(paint(PAL.steel, 0.5), r, r, w, 0, 0, 0, 'x', 16);
    P.cyl(dark, r * 0.35, r * 0.35, w + 0.06, 0, 0, 0, 'x', 10);
    for (const fx of [-1, 1]) P.bar(dark, [fx * (w / 2 + 0.012), -r * 0.85, 0], [fx * (w / 2 + 0.012), r * 0.85, 0], 0.05, 0);
  }, g);
  return g;
}

/**
 * Open cheek-plate bracket + axle pin for a sheave (Aturan Emas 8): leaves >35% of the sheave rim exposed
 * while visually anchoring the axle to its parent structure.
 */
export function addCheekBracket(P, steel, dark, x, y, z, r, w, mountY, mountZ = z) {
  const halfW = w / 2 + 0.06;
  const plateT = 0.06;
  P.cyl(dark, r * 0.22, r * 0.22, w + 0.22, x, y, z, 'x', 10);
  for (const sx of [-1, 1]) {
    const px = x + sx * halfW;
    P.ext(
      steel,
      px - plateT / 2, px + plateT / 2,
      Math.min(y - r * 0.35, mountY), Math.max(y + r * 0.35, mountY),
      Math.min(z, mountZ) - r * 0.42, Math.max(z, mountZ) + r * 0.42,
      0.015,
    );
  }
}

/**
 * The boom pivot group (place at GSU_SPEC.hinge, rotate .rotation.x to raise). Static body + 3 sheave groups +
 * the catwalk along the +x side + the boomTip anchor.
 * @param {object} o {color, outreach} - both are part of the tpl cache key (boomLen = outreach + 4)
 * @returns {{boom: THREE.Group, boomLen: number, tipSheaves: THREE.Group[], guSheaves: THREE.Group[],
 *   hoistBlock: THREE.Group[], boomTip: THREE.Object3D}}
 */
export function buildBoom({color = PAL.body, outreach = 32} = {}) {
  const boom = new THREE.Group();
  const boomLen = outreach + 4.0;
  const tipS = outreach + 3.0;
  const oBot = S.boomChordBotO; // flat bottom chord, local y
  const topO = (s) => -0.2 + (-1.2 * s) / boomLen;

  tpl(`gsu-boom|${color}|${outreach}`, (P) => {
    const body = paint(color, 0.55);
    const steel = paint(PAL.steel, 0.55);
    const dark = paint(PAL.dark, 0.6);
    const rail = paint(PAL.rail, 0.5);

    // Twin chords at x = +-2.0: flat bottom (oBot), tapering top from -0.2 (root) to -1.4 (tip)
    // Aligned Warren truss: 12 bays so vertical posts and diagonals meet cleanly at the same nodes.
    const n = 12;
    for (const sx of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const s0 = (boomLen * i) / n, s1 = (boomLen * (i + 1)) / n;
        P.bar(body, [sx * 2.0, oBot, -s0], [sx * 2.0, oBot, -s1], 0.3, 0);
        P.bar(body, [sx * 2.0, topO(s0), -s0], [sx * 2.0, topO(s1), -s1], 0.26, 0);
        P.bar(steel, [sx * 2.0, oBot, -s0], [sx * 2.0, topO(s0), -s0], 0.13, 0);
        if (i % 2 === 0) P.bar(steel, [sx * 2.0, oBot, -s0], [sx * 2.0, topO(s1), -s1], 0.11, 0);
        else P.bar(steel, [sx * 2.0, topO(s0), -s0], [sx * 2.0, oBot, -s1], 0.11, 0);
      }
      P.bar(steel, [sx * 2.0, oBot, -boomLen], [sx * 2.0, topO(boomLen), -boomLen], 0.16, 0);
      // Boom-root heel gusset & clevis hinge plates at s = 0 (connects hinge pin o=0 to bottom chord oBot)
      P.cyl(dark, 0.28, 0.28, 0.52, sx * 2.0, 0, 0, 'x', 14);
      P.bar(body, [sx * 2.0, 0, 0], [sx * 2.0, oBot, 0], 0.32, 0);
      P.bar(body, [sx * 2.0, 0, 0], [sx * 2.0, oBot, -2.4], 0.26, 0);
      P.ext(steel, sx * 2.0 - 0.24, sx * 2.0 + 0.24, -0.35, 0.35, -0.35, 0.35, 0.06);
    }

    // Top portal cross-ties at every 2nd bay (keeps |x| <= 1.2 clear below topO for trolley/ropes)
    for (let i = 0; i <= n; i += 2) {
      const s = (boomLen * i) / n;
      P.bar(body, [-2.0, topO(s), -s], [2.0, topO(s), -s], 0.2, 0);
    }

    // Underslung trolley rail: ledge plate from the bottom chord inward + rail head at x = +-1.3
    for (const sx of [-1, 1]) {
      P.sharp(body, Math.min(sx * 1.22, sx * 1.86), Math.max(sx * 1.22, sx * 1.86), oBot - 0.05, oBot + 0.1, -boomLen + 0.3, -0.1);
      P.sharp(steel, Math.min(sx * 1.24, sx * 1.36), Math.max(sx * 1.24, sx * 1.36), oBot + 0.1, oBot + 0.2, -boomLen + 0.3, -0.1);
    }

    // Catwalk along the +x side at deck o = oBot, width 0.9 m (x = 2.5..3.4), outer handrail at x = 3.35 + tip end rail
    const cwStart = 1.5, cwEnd = boomLen - 0.8;
    P.ext(steel, 2.5, 3.4, oBot - 0.04, oBot + 0.02, -cwEnd, -cwStart, 0.02);
    for (let s = cwStart; s <= cwEnd; s += 1.2) {
      P.bar(rail, [3.35, oBot, -s], [3.35, oBot + HUMAN.RAIL, -s], 0.04);
    }
    P.bar(rail, [3.35, oBot + HUMAN.RAIL, -cwStart], [3.35, oBot + HUMAN.RAIL, -cwEnd], 0.035);
    P.bar(rail, [2.55, oBot, -cwEnd], [2.55, oBot + HUMAN.RAIL, -cwEnd], 0.04);
    P.bar(rail, [2.55, oBot + HUMAN.RAIL, -cwEnd], [3.35, oBot + HUMAN.RAIL, -cwEnd], 0.035);

    // Open tip cross-frame + cheek plates for tip sheaves (replaces the old solid red paddle)
    P.bar(body, [-2.05, topO(boomLen), -boomLen], [2.05, topO(boomLen), -boomLen], 0.28, 0);
    P.bar(body, [-2.05, oBot, -boomLen], [2.05, oBot, -boomLen], 0.28, 0);
    P.bar(steel, [-2.0, topO(tipS), -tipS], [2.0, topO(tipS), -tipS], 0.22, 0);
    for (const sx of [-1, 1]) {
      addCheekBracket(P, steel, dark, sx * S.ropeX.F, S.sheave.tipO, -tipS, S.sheave.boomTip.r, 0.2, topO(tipS));
    }

    // Root G_u sheave cross-beam + cheek plates
    const gu = S.sheave.guF;
    P.bar(steel, [-2.0, topO(gu.s), -gu.s], [2.0, topO(gu.s), -gu.s], 0.2, 0);
    for (const sx of [-1, 1]) {
      addCheekBracket(P, steel, dark, sx * S.ropeX.Ffwd, gu.o, -gu.s, gu.r, 0.2, topO(gu.s));
    }

    // Forestay / boom-hoist lug at s = forestayS + open cheek plates for hoistBlock sheaves
    P.cyl(steel, 0.14, 0.14, S.boomHoistX * 2 + 0.65, 0, S.forestayO, -S.forestayS, 'x', 10);
    for (const sx of [-1, 1]) {
      P.bar(body, [sx * 2.0, topO(S.forestayS), -S.forestayS], [sx * (S.boomHoistX + 0.32), S.forestayO, -S.forestayS], 0.2, 0);
      addCheekBracket(P, steel, dark, sx * S.boomHoistX, S.forestayO, -S.forestayS, S.sheave.apex.r, 0.5, S.forestayO);
    }
  }, boom);

  const makeSheaveGroup = (x, o, s, r, w) => {
    const g = new THREE.Group();
    g.position.set(x, o, -s);
    boom.add(g);
    return sheaveWheel(g, r, w);
  };

  // Tip sheaves: centred at ropeX.F, tilted about the boom axis (local z) by tipSkew.
  const tipSheaves = [-1, 1].map((sx) => {
    const g = makeSheaveGroup(sx * S.ropeX.F, S.sheave.tipO, tipS, S.sheave.boomTip.r, 0.2);
    g.rotation.order = 'ZYX';
    g.rotation.z = -sx * S.tipSkew;
    return g;
  });
  const g = S.sheave.guF;
  const guSheaves = [-1, 1].map((sx) => makeSheaveGroup(sx * S.ropeX.Ffwd, g.o, g.s, g.r, 0.2));
  const hoistBlock = [-1, 1].map((sx) => makeSheaveGroup(sx * S.boomHoistX, S.forestayO, S.forestayS, S.sheave.apex.r, 0.5));

  const boomTip = new THREE.Object3D();
  boomTip.name = 'boomTip';
  boomTip.position.set(0, oBot, -boomLen);
  boom.add(boomTip);

  return {boom, boomLen, tipSheaves, guSheaves, hoistBlock, boomTip};
}
