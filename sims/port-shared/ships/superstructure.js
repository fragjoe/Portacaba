import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {mats, rb, canvasTex, decalMat, sphere} from '../../airport-shared/gse.js';
import {lifeboat} from './deck-fittings.js';
import {SHIP_COLORS} from './colors.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});
const SC = SHIP_COLORS;


// ================================================================ superstructure parts
/** a short inclined steel stair flight along X from (x0, y0) up to (x1, y1) at offset z */
export function aftStair(P, x0, y0, x1, y1, z) {
  const M = mats();
  const n = Math.max(4, Math.round(Math.abs(y1 - y0) / 0.36));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const sx = lerp(x0, x1, t);
    const sy = lerp(y0, y1, t);
    P.ext(M.steel, sx - 0.16, sx + 0.16, sy - 0.03, sy + 0.03, z - 0.34, z + 0.34, 0.02);
  }
  for (const dz of [-0.34, 0.34]) {
    P.bar(M.steel, [x0, y0, z + dz], [x1, y1, z + dz], 0.05);
    P.rod(M.white, [x0, y0 + 0.9, z + dz], [x1, y1 + 0.9, z + dz], 0.035);
    P.rod(M.white, [x0, y0, z + dz], [x0, y0 + 0.9, z + dz], 0.035);
  }
}

/** a short transverse steel stair flight along Z across a stepped aft terrace at x, from (z0, y0) to (z1, y1) */
export function terraceStair(P, x, y0, y1, z0, z1) {
  const M = mats();
  const n = Math.max(4, Math.round(Math.abs(y1 - y0) / 0.36));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const sz = lerp(z0, z1, t);
    const sy = lerp(y0, y1, t);
    P.ext(M.steel, x - 0.32, x + 0.32, sy - 0.03, sy + 0.03, sz - 0.16, sz + 0.16, 0.02);
  }
  for (const dx of [-0.32, 0.32]) {
    P.bar(M.steel, [x + dx, y0, z0], [x + dx, y1, z1], 0.045);
    P.rod(M.white, [x + dx, y0 + 0.85, z0], [x + dx, y1 + 0.85, z1], 0.032);
    P.rod(M.white, [x + dx, y0, z0], [x + dx, y0 + 0.85, z0], 0.032);
  }
}

/** a deck mooring winch: steel frame, drive housing and twin rope drums wound in off-white hawser */
export function mooringWinch(P, x, y, z, k = 1) {
  const M = mats();
  const frame = toyMat('#3c4a42', {rough: 0.55, metal: 0.25});
  const rope = toyMat('#dce2f0', {rough: 0.85});
  P.ext(frame, x - 1.1 * k, x + 1.1 * k, y, y + 0.22 * k, z - 1.45 * k, z + 1.45 * k, 0.08);
  P.cyl(frame, 0.24 * k, 0.24 * k, 2.7 * k, x, y + 0.7 * k, z, 'z', 12);
  for (const dz of [-0.7 * k, 0.7 * k]) {
    P.cyl(rope, 0.5 * k, 0.5 * k, 0.75 * k, x, y + 0.7 * k, z + dz, 'z', 14);
    for (const fl of [-0.4 * k, 0.4 * k]) P.cyl(M.ink, 0.62 * k, 0.62 * k, 0.08 * k, x, y + 0.7 * k, z + dz + fl, 'z', 14);
  }
  P.ext(frame, x - 0.55 * k, x + 0.55 * k, y + 0.2 * k, y + 0.95 * k, z - 0.28 * k, z + 0.28 * k, 0.06);
}

/** an accommodation block of tiers stacked from y0 with aligned vertical porthole columns, gapped side walkways,
 *  outboard companionway stairs, watertight doors, flush machinery vents, reverse-raked wheelhouse with open railed
 *  bridge wings on triangular gusset brackets, monkey island, and optional side davit lifeboats. Returns monkey island deck Y. */
export function house(P, {x0, x1, y0, tiers = 5, th = 2.8, hw, wing = hw, step = 0, aftStep = 0, funnelDeck = null, color = SC.white, roof = TOY.blue, bridgeH = 3.05, monkeyIsland = false, davitBoat = null, noSmoking = false}) {
  const M = mats();
  const wall = paint(color, 0.5);
  const deckMat = toyMat(SC.deckGrey, {rough: 0.82});
  const miDeckMat = toyMat('#5e7c86', {rough: 0.85});
  const doorMat = toyMat('#e6ebf4', {rough: 0.55});
  const ventMat = toyMat('#8a94a8', {rough: 0.65});
  const buoyMat = paint(TOY.orange, 0.45);
  const fdTiers = funnelDeck ? funnelDeck.tiers ?? 2 : 0;
  const fdExt = funnelDeck ? funnelDeck.aftExt ?? 5.5 : 0;
  const galW = 0.86;
  void roof;

  /** places a watertight marine steel door with dark gasket rim, viewport window, and handle */
  const wtDoor = (dx, dy, dz, face = 'x+') => {
    const dw = 0.42;
    const dh = 1.92;
    if (face === 'x+' || face === 'x-') {
      const s = face === 'x+' ? 1 : -1;
      P.ext(M.ink, dx - 0.04, dx + 0.04, dy, dy + dh + 0.06, dz - dw - 0.04, dz + dw + 0.04, 0.02);
      P.ext(doorMat, dx + s * 0.01 - 0.04, dx + s * 0.01 + 0.04, dy + 0.04, dy + dh, dz - dw, dz + dw, 0.02);
      P.ext(M.glass, dx + s * 0.03 - 0.03, dx + s * 0.03 + 0.03, dy + 1.26, dy + 1.54, dz - 0.12, dz + 0.12, 0.01);
      P.ext(M.ink, dx + s * 0.04 - 0.02, dx + s * 0.04 + 0.02, dy + 0.92, dy + 0.98, dz + dw * 0.25, dz + dw * 0.72, 0.01);
    } else {
      const s = face === 'z+' ? 1 : -1;
      P.ext(M.ink, dx - dw - 0.04, dx + dw + 0.04, dy, dy + dh + 0.06, dz - 0.04, dz + 0.04, 0.02);
      P.ext(doorMat, dx - dw, dx + dw, dy + 0.04, dy + dh, dz + s * 0.01 - 0.04, dz + s * 0.01 + 0.04, 0.02);
      P.ext(M.glass, dx - 0.12, dx + 0.12, dy + 1.26, dy + 1.54, dz + s * 0.03 - 0.03, dz + s * 0.03 + 0.03, 0.01);
      P.ext(M.ink, dx + dw * 0.25, dx + dw * 0.72, dy + 0.92, dy + 0.98, dz + s * 0.04 - 0.02, dz + s * 0.04 + 0.02, 0.01);
    }
  };
  /** places a small crisp rectangular cabin window / porthole */
  const win = (wx, wy0, wy1, wz, face = 'x+', wHalf = 0.25) => {
    if (face === 'x+' || face === 'x-') {
      P.ext(M.glass, wx - 0.05, wx + 0.05, wy0, wy1, wz - wHalf, wz + wHalf, 0.03);
    } else {
      P.ext(M.glass, wx - wHalf, wx + wHalf, wy0, wy1, wz - 0.05, wz + 0.05, 0.03);
    }
  };
  /** straight perimeter railing segment between (ax, az) and (bx, bz) at deck height ry */
  const railSpan = (ax, az, bx, bz, ry, rh = 0.94) => {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.08) return;
    const n = Math.max(1, Math.round(len / 2.2));
    for (const hr of [rh * 0.5, rh]) P.rod(M.white, [ax, ry + hr, az], [bx, ry + hr, bz], 0.036);
    for (let i = 0; i <= n; i++) {
      const px = lerp(ax, bx, i / n);
      const pz = lerp(az, bz, i / n);
      P.rod(M.white, [px, ry, pz], [px, ry + rh, pz], 0.036);
    }
  };
  /** draws a railing along X at fixed z = rZ and height ry, leaving clean gaps around stair entry/exit intervals */
  const gappedRailX = (startX, endX, rZ, ry, gaps = []) => {
    const sorted = gaps.slice().sort((p, q) => p[0] - q[0]);
    let cur = startX;
    for (const [ga, gb] of sorted) {
      if (ga > cur + 0.15) railSpan(cur, rZ, Math.min(ga, endX), rZ, ry);
      cur = Math.max(cur, gb);
    }
    if (endX > cur + 0.15) railSpan(cur, rZ, endX, rZ, ry);
  };

  // precompute uniform front window columns aligned vertically across all tiers, and starboard exterior stairs
  const topW = Math.max(2, hw - (tiers - 1) * 0.12);
  const nFrontCols = Math.max(4, Math.round((topW * 1.45) / 2.2));
  const frontCols = Array.from({length: nFrontCols}, (_, i) => lerp(-topW * 0.78, topW * 0.78, nFrontCols === 1 ? 0.5 : i / (nFrontCols - 1)));
  const tierA = (k) => (k < fdTiers ? x0 - fdExt : x0 + k * step + Math.max(0, k - fdTiers) * aftStep);
  const tierW = (k) => Math.max(2, hw - k * 0.12);

  const stairs = new Map();
  let prevExitX = -Infinity;
  for (let k = 1; k <= Math.min(2, tiers - 2); k++) {
    const gStart = k === fdTiers ? x0 - fdExt + 0.08 : tierA(k) + 0.05;
    const gEnd = x1 - 0.15;
    const stX0 = Math.max(gStart + 0.85, prevExitX + 1.4);
    const stX1 = stX0 + 2.4;
    if (stX1 <= gEnd - 2.0) {
      stairs.set(k, {x0: stX0, x1: stX1});
      prevExitX = stX1;
    }
  }

  // starboard lower vent position on tier 0
  const vx0 = Math.min(hw * 0.42, 2.2);
  const vx1 = vx0 + 1.8;

  let y = y0;
  for (let k = 0; k < tiers; k++) {
    const a = tierA(k);
    const w = tierW(k);
    P.ext(wall, a, x1, y, y + th + 0.02, -w, w, 0.10);
    P.ext(deckMat, a - 0.03, x1 + 0.03, y, y + 0.10, -w - 0.03, w + 0.03, 0.02);

    // evenly spaced front portholes aligned into vertical columns across all tiers
    const wy0 = y + th * 0.46;
    const wy1 = y + th * 0.72;
    for (const cz of frontCols) {
      if (k === 0 && (Math.abs(cz) < 1.1 || (cz > vx0 - 0.35 && cz < vx1 + 0.35))) continue;
      if (noSmoking && k === tiers - 2 && Math.abs(cz) < 3.8) continue;
      win(x1, wy0, wy1, cz, 'x+', 0.25);
    }
    if (noSmoking && k === tiers - 2) {
      const nsTex = canvasTex('tanker-no-smoking', 320, 120, (g, cw, ch) => {
        g.fillStyle = '#c42b2b';
        g.font = 'bold 40px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('NO SMOKING', cw / 2, ch * 0.34);
        g.fillText('SAFETY FIRST', cw / 2, ch * 0.72);
      });
      P.add(decalMat(nsTex), new THREE.PlaneGeometry(6.8, 2.55), x1 + 0.08, y + th * 0.56, 0, 0, PI / 2, 0);
    }
    const sCount = Math.max(2, Math.floor((x1 - a - 3.6) / 2.5));
    for (let i = 0; i < sCount; i++) {
      const wx = lerp(a + 2.2, x1 - 2.0, sCount === 1 ? 0.5 : i / (sCount - 1));
      for (const s of [-1, 1]) {
        if (k >= 1 && k <= tiers - 2 && Math.abs(wx - (x1 - 1.5)) < 1.1) continue;
        win(wx, wy0, wy1, s * w, s > 0 ? 'z+' : 'z-', 0.24);
      }
    }

    // main-deck watertight doors + slim lower pump/machinery room vent box on tier 0
    if (k === 0) {
      wtDoor(x1, y + 0.10, 0, 'x+');
      for (const s of [-1, 1]) wtDoor(lerp(a, x1, 0.68), y + 0.10, s * w, s > 0 ? 'z+' : 'z-');
      P.ext(ventMat, x1 - 0.08, x1 + 0.25, y + 0.1, y + 2.15, vx0, vx1, 0.05);
      for (let lv = 0.45; lv <= 1.85; lv += 0.35) P.ext(M.ink, x1 + 0.21, x1 + 0.27, y + lv, y + lv + 0.12, vx0 + 0.18, vx1 - 0.18, 0.02);
    }

    // side exterior balcony walkways (tiers 1 .. tiers-2, leaving upper wall clear for bridge-wing gussets)
    if (k >= 1 && k <= tiers - 2) {
      const gStart = k === fdTiers ? x0 - fdExt + 0.08 : a + 0.05;
      const gEnd = x1 - 0.15;
      const gapsS = [];
      const stIn = stairs.get(k);
      const stOut = stairs.get(k + 1);
      if (stIn) gapsS.push([stIn.x1 - 0.10, stIn.x1 + 0.78]);
      if (stOut) gapsS.push([stOut.x0 - 0.78, stOut.x0 + 0.10]);

      for (const s of [-1, 1]) {
        const zIn = s * (w - 0.04);
        const zOut = s * (w + galW);
        P.ext(deckMat, gStart, gEnd, y - 0.02, y + 0.13, Math.min(zIn, zOut), Math.max(zIn, zOut), 0.03);
        const rZ = s * (w + galW - 0.07);
        if (s > 0 && gapsS.length) gappedRailX(gStart + 0.1, gEnd - 0.08, rZ, y + 0.12, gapsS);
        else railSpan(gStart + 0.1, rZ, gEnd - 0.08, rZ, y + 0.12);
        railSpan(gEnd - 0.08, s * w, gEnd - 0.08, rZ, y + 0.12);
        if (k !== fdTiers) railSpan(gStart + 0.1, s * w, gStart + 0.1, rZ, y + 0.12);
        wtDoor(gEnd - 1.35, y + 0.12, s * w, s > 0 ? 'z+' : 'z-');
        if (k === 1 || k === tiers - 2) {
          P.add(buoyMat, new THREE.TorusGeometry(0.24, 0.075, 8, 16), lerp(gStart, gEnd, 0.56), y + 0.62, rZ + s * 0.05);
        }
      }
      // outboard starboard companionway stair climbing cleanly into the gapped walkway rail
      if (stIn) {
        const stZ = w + galW + 0.30;
        const botY = y - th + 0.06;
        const topY = y + 0.06;
        // upper landing bridge tab joining outboard stair to the walkway rail gap
        P.ext(deckMat, stIn.x1 - 0.08, stIn.x1 + 0.76, topY - 0.06, topY + 0.07, w + galW - 0.10, stZ + 0.28, 0.02);
        if (k > 1) P.ext(deckMat, stIn.x0 - 0.76, stIn.x0 + 0.08, botY - 0.06, botY + 0.07, w + galW - 0.10, stZ + 0.28, 0.02);
        const steps = 6;
        for (let i = 0; i < steps; i++) {
          const sx = lerp(stIn.x0, stIn.x1, (i + 0.5) / steps);
          const sy = lerp(botY + 0.16, topY, (i + 0.5) / steps);
          P.ext(M.steel, sx - 0.18, sx + 0.18, sy - 0.03, sy + 0.03, stZ - 0.26, stZ + 0.26, 0.02);
        }
        for (const dz of [-0.26, 0.26]) {
          P.rod(M.steel, [stIn.x0, botY + 0.06, stZ + dz], [stIn.x1, topY, stZ + dz], 0.042);
          P.rod(M.white, [stIn.x0, botY + 0.94, stZ + dz], [stIn.x1, topY + 1.00, stZ + dz], 0.034);
          P.rod(M.white, [stIn.x0, botY, stZ + dz], [stIn.x0, botY + 0.94, stZ + dz], 0.034);
          P.rod(M.white, [stIn.x1, topY, stZ + dz], [stIn.x1, topY + 1.00, stZ + dz], 0.034);
        }
      }
    }

    if (funnelDeck && k === fdTiers) {
      // wide Funnel Deck terrace over the lower extended tiers with perimeter guard rails (gapped for stair) and stairs
      const fda = x0 - fdExt;
      const fdw = Math.max(2, hw - (fdTiers - 1) * 0.12);
      P.ext(deckMat, fda + 0.08, x0 + 0.1, y - 0.04, y + 0.12, -fdw + 0.08, fdw - 0.08, 0.04);
      const rx = fda + 0.22;
      const stairZ = fdw * 0.62;
      railSpan(rx, -fdw + 0.18, rx, stairZ - 0.44, y + 0.10);
      railSpan(rx, stairZ + 0.44, rx, fdw - 0.18, y + 0.10);
      for (const s of [-1, 1]) {
        railSpan(rx, s * (fdw - 0.18), rx, s * (fdw + 0.79), y + 0.10);
        wtDoor(a, y + 0.12, s * w * 0.58, 'x-');
      }
      aftStair(P, fda - 2.3, y0, fda + 0.1, y, stairZ);
      terraceStair(P, a - 0.45, y, y + th, -w * 0.85, -w * 0.42);
    } else if (k > Math.max(1, fdTiers) && aftStep > 0.2) {
      const prevA = x0 + (k - 1) * step + Math.max(0, k - 1 - fdTiers) * aftStep;
      const rx = prevA + 0.2;
      railSpan(rx, -w + 0.18, rx, w - 0.18, y + 0.10);
      if (k < tiers - 1) terraceStair(P, prevA + 0.48, y, y + th, -w * 0.85, -w * 0.42);
    }
    y += th;
  }

  // optional side davit lifeboat(s) on the accommodation boat deck
  if (davitBoat) {
    const db = davitBoat === true ? {} : davitBoat;
    const bt = clamp(db.tier ?? 1, 1, tiers - 2);
    const bl = db.len ?? 5.4;
    const bwdt = bl * 0.32;
    const boatY = y0 + bt * th + 1.05;
    const boatX = lerp(tierA(bt), x1, 0.44);
    const bWallZ = tierW(bt);
    for (const s of db.sides ?? [-1, 1]) {
      lifeboat(P, boatX, boatY, s * (bWallZ + bwdt * 0.68), {len: bl, freefall: false, passenger: !!db.passenger, ry: 0});
    }
  }

  // --- reverse-raked navigation bridge (extruded wheelhouse + angled panoramic glass + railed wings on gusset brackets)
  const bH = Math.min(bridgeH, th * 1.12);
  const topA = tierA(tiers - 1);
  const b0 = Math.max(topA + 0.5, lerp(topA, x1, 0.22));
  const b1Bot = x1 + 0.25;
  const rakeTan = 0.26;
  const tilt = Math.atan(rakeTan);
  const whBev = 0.12;
  const wideWings = wing > hw + 0.6;
  const chW = wideWings ? Math.min(wing * 0.80, hw + 1.55) : wing;
  const wb0 = wideWings ? lerp(b0, b1Bot, 0.58) : b0;
  const b1Top = b1Bot + (bH - 2 * whBev) * rakeTan;

  // aft terrace guard rail & rear wheelhouse door on the top tier roof behind the bridge
  railSpan(topA + 0.18, -topW + 0.18, topA + 0.18, topW - 0.18, y + 0.06);
  if (b0 - topA > 1.2) wtDoor(b0, y + 0.06, 0, 'x-');

  // extruded reverse-raked wheelhouse shell
  const whSh = new THREE.Shape();
  whSh.moveTo(b0 + whBev, whBev);
  whSh.lineTo(b1Bot, whBev);
  whSh.lineTo(b1Top, bH - whBev);
  whSh.lineTo(b0 + whBev, bH - whBev);
  whSh.closePath();
  const whGeo = new THREE.ExtrudeGeometry(whSh, {depth: Math.max(0.2, 2 * chW - 2 * whBev), bevelEnabled: true, bevelSize: whBev, bevelThickness: whBev, bevelSegments: 2});
  whGeo.translate(0, 0, -(chW - whBev));
  P.add(wall, whGeo, 0, y, 0);

  // panoramic front bridge windows angled flush against the reverse-raked front wall with crisp mullions
  const glassMid = bH * 0.59;
  const glassH = bH * 0.44;
  const gx = b1Bot + (glassMid - whBev) * rakeTan + whBev / Math.cos(tilt) - 0.01;
  const nBridgePanes = Math.max(7, Math.round((chW * 1.8) / 1.35));
  const paneHalf = ((chW * 1.86) / nBridgePanes) * 0.41;
  for (let i = 0; i < nBridgePanes; i++) {
    const wz = lerp(-chW * 0.88, chW * 0.88, i / (nBridgePanes - 1));
    P.add(M.glass, rb(0.12, glassH, paneHalf * 2, 0.02), gx, y + glassMid, wz, 0, 0, -tilt);
  }
  // side bridge windows placed cleanly forward of the bridge wing doors and aft of the raked corner
  const bwy0 = y + bH * 0.36;
  const bwy1 = y + bH * 0.82;
  for (const s of [-1, 1]) {
    const sStart = wideWings ? wb0 + 1.85 : b0 + 1.0;
    const sEnd = b1Bot - 0.35;
    if (sEnd - sStart >= 0.7) {
      const nSide = Math.max(1, Math.floor((sEnd - sStart) / 1.35));
      for (let i = 0; i < nSide; i++) {
        const wx = lerp(sStart, sEnd, nSide === 1 ? 0.5 : i / (nSide - 1));
        win(wx, bwy0, bwy1, s * chW, s > 0 ? 'z+' : 'z-', 0.36);
      }
    }
  }

  if (wideWings) {
    // open bridge-wing platforms aligned forward with the wheelhouse + solid front dodger + triangular gussets
    const wingEnd = b1Bot + 0.18;
    const gusSpan = Math.max(0.5, wing - 0.22 - (topW - 0.08));
    const gusDrop = th * 0.56;
    const gusSh = new THREE.Shape();
    gusSh.moveTo(0, 0);
    gusSh.lineTo(gusSpan, 0);
    gusSh.lineTo(0, -gusDrop);
    gusSh.closePath();
    const gusBase = new THREE.ExtrudeGeometry(gusSh, {depth: 0.24, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2});
    gusBase.translate(0, 0, -0.12);

    for (const s of [-1, 1]) {
      const zIn = s * (chW - 0.16);
      const zOut = s * wing;
      P.ext(deckMat, wb0, wingEnd, y - 0.02, y + 0.16, Math.min(zIn, zOut), Math.max(zIn, zOut), 0.04);
      // solid white front dodger / bulwark merged cleanly into the wheelhouse brow
      P.ext(wall, wingEnd - 0.28, wingEnd + 0.06, y + 0.06, y + 1.06, Math.min(zIn, zOut), Math.max(zIn, zOut), 0.04);
      railSpan(wingEnd - 0.11, s * chW, wingEnd - 0.11, s * (wing - 0.08), y + 1.02, 0.24);
      // outer & aft perimeter safety railings on bridge wing
      railSpan(wb0 + 0.1, s * (wing - 0.08), wingEnd - 0.11, s * (wing - 0.08), y + 0.15, 0.96);
      railSpan(wb0 + 0.1, s * chW, wb0 + 0.1, s * (wing - 0.08), y + 0.15, 0.96);
      wtDoor(wb0 + 0.62, y + 0.15, s * chW, s > 0 ? 'z+' : 'z-');
      P.cyl(M.white, 0.16, 0.20, 1.05, lerp(wb0, wingEnd, 0.62), y + 0.68, s * (wing - 0.55), 'y', 10);
      // sturdy extruded triangular gusset brackets underneath each bridge wing (clear of lower balcony rail)
      const gXs = wing - chW > 4.2 ? [wb0 + 0.45, lerp(wb0, wingEnd, 0.5), wingEnd - 0.45] : [wb0 + 0.45, wingEnd - 0.45];
      for (const bx of gXs) P.add(wall, gusBase, bx, y + 0.02, s * (topW - 0.08), 0, -s * (PI / 2), 0);
    }
  }

  // crisp white overhanging eyebrow roof capping the reverse-raked wheelhouse
  const roofY = y + bH + 0.26;
  const frontRoofX = b1Top + whBev / Math.cos(tilt) + 0.42;
  P.ext(wall, b0 - 0.16, frontRoofX, y + bH - 0.04, roofY, -chW - 0.26, chW + 0.26, 0.08);
  if (!monkeyIsland) return roofY;

  // --- compass deck (monkey island) with raised satcom pedestals, 4 whip antennas, and full perimeter rails
  const mx0 = b0 + 0.35;
  const mx1 = b1Top - 0.05;
  const mw = Math.min(chW * 0.88, wing * 0.62);
  const miY = roofY + 0.20;
  P.ext(miDeckMat, mx0, mx1, roofY, miY, -mw, mw, 0.04);
  const pedH = 1.25;
  for (const s of [-1, 1]) {
    railSpan(mx0 + 0.14, s * (mw - 0.14), mx1 - 0.14, s * (mw - 0.14), miY, 0.94);
    // raised satcom radome pedestal (1.25 m) + radome sphere
    const dx = lerp(mx0, mx1, 0.36);
    const dz = s * mw * 0.64;
    P.cyl(M.white, 0.22, 0.28, pedH, dx, miY + pedH / 2, dz, 'y', 10);
    P.add(M.white, sphere(0.55), dx, miY + pedH + 0.35, dz);
    // 4 whip antennas around forward & aft perimeter corners
    P.rod(M.white, [mx1 - 0.42, miY, s * (mw - 0.35)], [mx1 - 0.42, miY + 3.4, s * (mw - 0.35)], 0.032);
    P.rod(M.white, [mx0 + 0.42, miY, s * (mw - 0.35)], [mx0 + 0.42, miY + 2.7, s * (mw - 0.35)], 0.030);
  }
  railSpan(mx1 - 0.14, -mw + 0.14, mx1 - 0.14, mw - 0.14, miY, 0.94);
  railSpan(mx0 + 0.14, -mw + 0.14, mx0 + 0.14, mw - 0.14, miY, 0.94);
  return miY;
}
