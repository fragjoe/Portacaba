import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {mats, rb, cylG, canvasTex, decalMat, drawMark, LIVERY, sphere} from '../../airport-shared/gse.js';
import {bollard, fairlead} from './fittings.js';
import {mooringWinch} from './superstructure.js';
import {SHIP_COLORS} from './colors.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});
const SC = SHIP_COLORS;


/** a radar mast on a roof: sturdy tapered main mast, stay struts, mid platform, twin X/S-band scanners, 2 yardarms and nav lights */
export function radarMast(P, x, y, h, w = 2.5) {
  const M = mats();
  const portLight = toyMat('#ff5454', {emissive: '#ff3b3b', rough: 0.3});
  const stbdLight = toyMat('#4be39b', {emissive: '#22c55e', rough: 0.3});
  const warmLight = toyMat('#fff2c6', {emissive: '#ffd56a', rough: 0.3});

  P.cyl(M.white, 0.20, 0.42, h, x, y + h / 2, 0, 'y', 12);
  for (const s of [-1, 1]) P.bar(M.white, [x - 0.85, y, s * 0.85], [x, y + h * 0.38, 0], 0.10);
  // mid mast lookout/service platform + safety bar
  P.ext(M.white, x - 0.55, x + 0.55, y + h * 0.36, y + h * 0.40, -w * 0.38, w * 0.38, 0.03);
  P.rod(M.white, [x + 0.50, y + h * 0.52, -w * 0.34], [x + 0.50, y + h * 0.52, w * 0.34], 0.03);
  // yardarm level 1 (lower cross-tree yardarm + X-band radar + port/stbd navigation sidelights)
  P.ext(M.white, x - 0.15, x + 0.15, y + h * 0.54 - 0.08, y + h * 0.54 + 0.10, -w, w, 0.05);
  P.ext(M.ink, x + 0.32, x + 0.62, y + h * 0.54 + 0.10, y + h * 0.54 + 0.30, -w * 0.58, w * 0.58, 0.05);
  P.add(portLight, sphere(0.11), x, y + h * 0.54 + 0.16, -w + 0.08);
  P.add(stbdLight, sphere(0.11), x, y + h * 0.54 + 0.16, w - 0.08);
  // upper S-band radar scanner + bracket
  P.ext(M.white, x, x + 0.65, y + h * 0.74 - 0.10, y + h * 0.74 + 0.12, -0.18, 0.18, 0.04);
  P.ext(M.white, x + 0.45, x + 0.78, y + h * 0.74 + 0.10, y + h * 0.74 + 0.34, -w * 0.85, w * 0.85, 0.05);
  // yardarm level 2 (upper small yardarm + steaming/anchor nav lights + top masthead light)
  P.ext(M.white, x - 0.10, x + 0.10, y + h * 0.88 - 0.06, y + h * 0.88 + 0.06, -w * 0.55, w * 0.55, 0.03);
  for (const s of [-1, 1]) P.add(warmLight, sphere(0.10), x, y + h * 0.88 + 0.14, s * (w * 0.55 - 0.06));
  P.add(warmLight, sphere(0.26), x, y + h + 0.22, 0);
}

/** extrudes a horizontal trapezoidal slice of a raked funnel casing from height t0..t1 (centered on z) */
export function rakedSlice(h, l, w, t0, t1, pad = 0, bev = 0.22) {
  const xa = (t) => -l / 2 - t * l * 0.08;
  const xf = (t) => l / 2 - t * l * 0.42;
  const sh = new THREE.Shape();
  sh.moveTo(xa(t0) - pad, t0 * h);
  sh.lineTo(xf(t0) + pad, t0 * h);
  sh.lineTo(xf(t1) + pad, t1 * h);
  sh.lineTo(xa(t1) - pad, t1 * h);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth: w + pad * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2});
  g.translate(0, 0, -(w + pad * 2) / 2);
  return g;
}

/** a funnel: either a wide raked streamlined casing (raked: true, sitting directly on a Funnel Deck) with side
 *  intake louvers, livery band, dark exhaust cap and twin pipes; or a tapered oval stack for other vessels */
export function funnel(P, {x, y, z = 0, h, l, w, color = TOY.blue, band = null, mark = null, deck = false, raked = false}) {
  const M = mats();
  const deckMat = toyMat(SC.deckGrey, {rough: 0.8});
  const sx = l / 2;
  const sz = w / 2;
  if (deck) {
    const dy = y - 0.05;
    P.add(deckMat, rb(l * 1.18, 0.24, w * 1.18, 0.1), x, dy, z);
    P.add(M.white, rb(l * 1.24, 0.09, w * 1.24, 0.06), x, dy + 0.15, z);
  }
  if (raked) {
    const bev = Math.min(0.24, w * 0.06);
    P.add(paint(color, 0.46), rakedSlice(h, l, w, 0, 0.9, 0, bev), x, y, z);
    if (band) P.add(paint(band, 0.46), rakedSlice(h, l, w, 0.56, 0.78, 0.05, bev), x, y, z);
    P.add(M.ink, rakedSlice(h, l, w * 0.92, 0.9, 1.02, -0.02, bev * 0.7), x, y, z);
    // side intake louvers on the lower funnel casing
    const lc = -l * 0.04;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const ly = y + h * (0.24 + i * 0.065);
        P.ext(M.ink, x + lc - l * 0.22, x + lc + l * 0.16, ly - 0.1, ly + 0.1, z + s * (sz + bev) - 0.04, z + s * (sz + bev) + 0.04, 0.02);
      }
    }
    const topMid = (-l / 2 - l * 0.08 + l / 2 - l * 0.42) / 2;
    for (const ez of [-sz * 0.3, sz * 0.3]) {
      P.cyl(M.ink, 0.32, 0.36, h * 0.13, x + topMid, y + h * 1.04 + h * 0.05, z + ez, 'y', 12);
    }
    if (mark) {
      const lightBand = band && (band === TOY.white || band === SC.white || band === '#ffffff' || band === '#eef1f8');
      const fg = lightBand ? LIVERY[mark]?.deep || SC.navy : '#ffffff';
      const tex = canvasTex(`funnel-mark-${mark}-${fg}`, 256, 256, (g, ww) => drawMark(g, mark, 20, 20, ww - 40, {...LIVERY[mark], accent: fg, light: fg, deep: fg}));
      const s = Math.min(l * 0.42, h * 0.2);
      const bx = x + ((-l / 2 - 0.67 * l * 0.08) + (l / 2 - 0.67 * l * 0.42)) / 2;
      for (const sd of [-1, 1]) P.print(decalMat(tex), s, s, bx, y + h * 0.67, z + sd * (sz + bev + 0.08), sd > 0 ? 0 : PI);
    }
    return;
  }
  P.add(paint(color, 0.46), cylG(0.86, 1, h, 24), x, y + h / 2, z, 0, 0, 0, sx, 1, sz);
  if (band) P.add(paint(band, 0.46), cylG(0.92, 0.95, h * 0.28, 24), x, y + h * 0.64, z, 0, 0, 0, sx * 1.01, 1, sz * 1.01);
  P.add(M.ink, cylG(0.88, 0.76, h * 0.14, 24), x, y + h + h * 0.02, z, 0, 0, 0, sx * 0.96, 1, sz * 0.96);
  for (const ez of [-sz * 0.32, sz * 0.32]) {
    P.cyl(M.ink, 0.34, 0.38, h * 0.14, x - sx * 0.18, y + h + h * 0.08, z + ez, 'y', 12);
  }
  if (mark) {
    const lightBand = band && (band === TOY.white || band === SC.white || band === '#ffffff' || band === '#eef1f8');
    const fg = lightBand ? LIVERY[mark]?.deep || SC.navy : '#ffffff';
    const tex = canvasTex(`funnel-mark-${mark}-${fg}`, 256, 256, (g, ww) => drawMark(g, mark, 20, 20, ww - 40, {...LIVERY[mark], accent: fg, light: fg, deep: fg}));
    const s = Math.min(l * 0.42, h * 0.21);
    for (const sd of [-1, 1]) P.print(decalMat(tex), s, s, x, y + h * 0.64, z + sd * (sz * 0.94 + 0.04), sd > 0 ? 0 : PI);
  }
}

/** lifeboat builder: full-orange free-fall capsule for cargo sterns, orange-white tender on davits for passenger ships (`passenger: true`), or full-orange enclosed davit boat for cargo sides */
export function lifeboat(P, x, y, z, {len = 7, freefall = false, passenger = false, ry = 0, deckY = null, gantryAft = null} = {}) {
  const M = mats();
  const o = paint(SC.lifeboat, 0.46);
  const wdt = len * (freefall ? 0.34 : 0.32);
  const R = wdt / 2;
  if (freefall) {
    const prof = [[0, -len / 2], [R * 0.34, -len / 2 + len * 0.09], [R * 0.76, -len / 2 + len * 0.24], [R * 0.97, -len / 2 + len * 0.42], [R, len * 0.04], [R * 0.88, len * 0.38], [0, len / 2]];
    const hullGeo = new THREE.LatheGeometry(prof.map(([r, yy]) => new THREE.Vector2(Math.max(0, r), yy)), 14);
    const AXIS = PI / 2;
    const dirX = Math.cos(ry); // +1 when nose faces +x, -1 when nose faces -x (ry = PI, aft)
    const tilt = dirX * 0.5;
    P.add(o, hullGeo, x, y, z, 0, ry, AXIS + tilt);
    const pt = (aft, up) => [x - dirX * Math.cos(0.5) * aft + dirX * Math.sin(0.5) * up, y + Math.sin(0.5) * aft + Math.cos(0.5) * up];
    // full-orange coxswain steering cupola at the raised aft top + forward-looking helm window
    const [cx, cy] = pt(len * 0.16, R * 0.72);
    P.add(o, rb(len * 0.25, R * 0.52, wdt * 0.56, R * 0.16), cx, cy, z, 0, ry, tilt);
    const [wx, wy] = pt(len * 0.03, R * 0.8);
    P.add(M.glass, rb(len * 0.06, R * 0.28, wdt * 0.44, 0.02), wx, wy, z, 0, ry, tilt);
    const [rx, ryH] = pt(-len * 0.11, R * 0.74);
    P.add(o, rb(len * 0.26, R * 0.16, wdt * 0.44, 0.04), rx, ryH, z, 0, ry, tilt);
    const rampAng = -dirX * 0.5;
    P.add(M.steel, rb(len * 1.05, 0.25, wdt * 1.15, 0.08), x + dirX * Math.sin(0.5) * (wdt * 0.56), y - Math.cos(0.5) * (wdt * 0.56), z, 0, 0, rampAng);
    if (deckY !== null) {
      // A-frame steel launch cradle anchored down to the stern deck under the sloped ramp
      const fX = x - dirX * (len * 0.28);
      const rX = x + dirX * (len * 0.24);
      const fY = y - Math.sin(0.5) * (len * 0.28) + 0.15;
      const rY = y + Math.sin(0.5) * (len * 0.24) - wdt * 0.65;
      for (const sd of [-1, 1]) {
        const sz = z + sd * wdt * 0.56;
        P.bar(M.steel, [fX, deckY, sz], [fX, Math.max(deckY + 0.5, fY), sz], 0.18);
        P.bar(M.steel, [rX, deckY, sz], [rX, Math.max(deckY + 0.3, rY), sz], 0.18);
        P.bar(M.steel, [fX, deckY, sz], [rX, Math.max(deckY + 0.3, rY), sz], 0.12);
        if (gantryAft !== null) P.bar(M.steel, [fX, Math.max(deckY + 0.5, fY), sz], [gantryAft, Math.max(deckY + 0.5, fY), sz], 0.14);
      }
      P.bar(M.steel, [fX, Math.max(deckY + 0.5, fY), z - wdt * 0.56], [fX, Math.max(deckY + 0.5, fY), z + wdt * 0.56], 0.16);
      if (gantryAft !== null) {
        // elevated boarding walkway linking the Funnel Deck aft face to the lifeboat entry hatch
        P.ext(toyMat(SC.deckGrey, {rough: 0.8}), Math.min(fX, gantryAft), Math.max(fX, gantryAft), Math.max(deckY + 0.5, fY) - 0.12, Math.max(deckY + 0.5, fY) + 0.06, z - wdt * 0.5, z + wdt * 0.5, 0.04);
      }
    }
    return;
  }
  // passenger ship tender / davit lifeboat: white lower hull + orange cabin with windows & white boarding doors
  const boatGeo = (l, w, h, bev) => {
    const sh = new THREE.Shape();
    sh.moveTo(-l * 0.46, -w * 0.34);
    sh.quadraticCurveTo(-l * 0.5, 0, -l * 0.46, w * 0.34);
    sh.lineTo(l * 0.16, w * 0.48);
    sh.quadraticCurveTo(l * 0.38, w * 0.38, l * 0.5, 0);
    sh.quadraticCurveTo(l * 0.38, -w * 0.38, l * 0.16, -w * 0.48);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: h, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2});
    g.rotateX(-PI / 2);
    return g;
  };
  const hullH = wdt * 0.24;
  const cabH = wdt * 0.28;
  const hullCol = passenger ? M.white : o;
  P.add(hullCol, boatGeo(len * 0.92, wdt * 0.9, hullH, wdt * 0.08), x, y - hullH - wdt * 0.06, z, 0, ry, 0);
  P.add(hullCol, boatGeo(len * 0.95, wdt * 0.94, 0.06, 0.04), x, y - 0.04, z, 0, ry, 0);
  P.add(o, boatGeo(len * 0.84, wdt * 0.78, cabH, wdt * 0.12), x, y + 0.02, z, 0, ry, 0);
  // white side boarding doors (passenger tenders), dark windows & angled front helm windshield flush on cabin bevel
  for (const sd of [-1, 1]) {
    const sz = z + sd * wdt * 0.485;
    if (passenger) for (const dx of [-len * 0.15, len * 0.06]) P.add(M.white, rb(len * 0.085, cabH * 0.96, 0.08, 0.02), x + dx, y + cabH * 0.58, sz);
    for (const wx of [-len * 0.28, -len * 0.045, len * 0.16]) P.add(M.glass, rb(len * 0.068, cabH * 0.44, 0.08, 0.02), x + wx, y + cabH * 0.7, sz);
  }
  P.add(M.glass, rb(len * 0.11, cabH * 0.52, wdt * 0.5, 0.03), x + len * 0.355, y + cabH * 0.82, z, 0, ry, -0.45);
  // side davit arms linking the tender cleanly to the ship's deck promenade wall
  if (Math.abs(z) > 1) {
    const dIn = z > 0 ? -1 : 1;
    const wallZ = z + dIn * wdt * 0.68;
    for (const dx of [-len * 0.28, len * 0.28]) {
      P.bar(M.white, [x + dx, y + cabH + 0.32, wallZ], [x + dx, y + cabH + 0.32, z], 0.09);
      P.bar(M.white, [x + dx, y + cabH + 0.32, z], [x + dx, y + cabH + 0.05, z], 0.075);
      P.bar(M.white, [x + dx, y - hullH * 0.8, wallZ], [x + dx, y - hullH * 0.8, z + dIn * wdt * 0.32], 0.09);
    }
  }
}

/** guard rails along the aft poop deck edge from transom forward to xFrom (optional returnInward width to close
 *  against a house side wall), gapped at the transom centre for the freefall chute */
export function sternRails(P, H, xFrom, gap = 2.0, returnInward = null, gate = null, stbdStart = null) {
  const M = mats();
  const rh = 1.05;
  const edge = (x, sd) => {
    const y = H.deckY(x);
    return [y, Math.max(0.4, (sd > 0 ? H.wR(x, y) : H.w(x, y)) - 0.25)];
  };
  const drawRun = (a, b) => {
    if (b - a < 0.4) return;
    for (const sd of [-1, 1]) {
      const sa = sd > 0 && stbdStart !== null ? Math.max(a, stbdStart) : a;
      if (b - sa < 0.4) continue;
      const xs = [];
      for (let x = sa; x < b - 0.3; x += 2.2) xs.push(x);
      if (H.quarter) {
        const xc = H.xa + H.quarter.xLen;
        if (xc > sa + 0.3 && xc < b - 0.3) { xs.push(xc); xs.sort((u, v) => u - v); }
      }
      xs.push(b);
      const pts = xs.map((x) => {
        const [y, z] = edge(x, sd);
        P.rod(M.white, [x, y, sd * z], [x, y + rh, sd * z], 0.045);
        return V3(x, y + rh, sd * z);
      });
      P.add(M.white, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.06, 6, false));
      P.add(M.white, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(p.x, p.y - rh * 0.5, p.z))), 24, 0.045, 6, false));
    }
  };
  if (gate) {
    drawRun(H.xa + 0.4, gate[0]);
    drawRun(gate[1], xFrom);
  } else {
    drawRun(H.xa + 0.4, xFrom);
  }
  for (const sd of [-1, 1]) {
    // transom guard rail from the corner inward (continuous when gap <= 0, or gapped for freefall chute)
    const [ty, tz] = edge(H.xa + 0.4, sd);
    const g = Math.max(0, gap);
    if (sd > 0 && H.quarter && tz <= g + 0.6) continue;
    if (tz > g + 0.4) {
      for (const hr of [rh * 0.5, rh]) P.rod(M.white, [H.xa + 0.4, ty + hr, sd * g], [H.xa + 0.4, ty + hr, sd * tz], 0.045);
      if (g > 0.1 || sd === 1) P.rod(M.white, [H.xa + 0.4, ty, sd * g], [H.xa + 0.4, ty + rh, sd * g], 0.045);
    }
    if (returnInward !== null) {
      const [fy, fz] = edge(xFrom, sd);
      if (fz > returnInward + 0.4) {
        for (const hr of [rh * 0.5, rh]) P.rod(M.white, [xFrom, fy + hr, sd * returnInward], [xFrom, fy + hr, sd * fz], 0.045);
        P.rod(M.white, [xFrom, fy, sd * returnInward], [xFrom, fy + rh, sd * returnInward], 0.045);
      }
    }
  }
}

/** continuous white gunwale guard rails (posts + top/mid rails) along both midship side decks from x0 to x1, with optional [g0, g1] manifold gate gap */
export function sideDeckRails(P, H, x0, x1, {rh = 1.05, step = 2.35, gate = null} = {}) {
  const M = mats();
  const drawRun = (a, b) => {
    if (b - a < 0.4) return;
    const xs = [];
    for (let x = a; x <= b - 0.3; x += step) xs.push(x);
    xs.push(b);
    for (const sd of [-1, 1]) {
      const pts = xs.map((x) => {
        const y = H.deckY(x);
        const z = Math.max(0.4, (sd > 0 ? H.wR(x, y) : H.w(x, y)) - 0.25);
        P.rod(M.white, [x, y, sd * z], [x, y + rh, sd * z], 0.042, 8);
        return V3(x, y + rh, sd * z);
      });
      const segs = Math.max(16, pts.length * 2);
      P.add(M.white, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, 0.055, 6, false));
      P.add(M.white, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(p.x, p.y - rh * 0.5, p.z))), segs, 0.042, 6, false));
    }
  };
  if (gate) {
    drawRun(x0, gate[0]);
    drawRun(gate[1], x1);
  } else {
    drawRun(x0, x1);
  }
}

/** aft poop deck mooring & safety fittings: winches, side + transom fairleads, bollards, steering hatch & ensign staff */
export function poopDeckFittings(P, H, {hw, xWinch = H.xa + 3.0, chuteGap = 2.1, k = 0.85, hatchX = H.xa + 3.2} = {}) {
  const M = mats();
  const y = H.deckY(xWinch);
  const wAtWinch = H.w(xWinch, y);
  const wz = Math.min(hw * 0.9, wAtWinch - 2.2 * k);
  const ty = H.deckY(H.xa + 0.4);
  const tw = H.w(H.xa + 0.4, ty);
  for (const sd of [-1, 1]) {
    mooringWinch(P, xWinch, y, sd * wz, k);
    fairlead(P, xWinch, y + 0.32 * k, sd * (wAtWinch + 0.02), sd > 0 ? 0 : PI, k);
    const bx = H.xa + Math.max(1.6, 2.0 * k);
    const by = H.deckY(bx);
    const bz = Math.max(chuteGap + 0.8 * k, H.w(bx, by) - 1.45 * k);
    bollard(P, bx, by, sd * bz, k * 0.88);
    const fz = Math.min(tw - 1.2 * k, Math.max(chuteGap + 1.1 * k, tw * 0.52));
    if (tw > chuteGap + 1.4 * k) fairlead(P, H.xa + 0.32, ty + 0.32 * k, sd * fz, -PI / 2, k * 0.88);
  }
  const hz = (chuteGap + 1.2 * k) * 0.9;
  if (tw > hz + 1.0 * k) {
    const hs = 0.52 * k;
    const hy = H.deckY(hatchX);
    P.ext(toyMat(SC.deckGrey, {rough: 0.7}), hatchX - hs, hatchX + hs, hy, hy + 0.36 * k, -hz - hs, -hz + hs, 0.08 * k);
    P.ext(M.ink, hatchX - hs * 0.88, hatchX + hs * 0.88, hy + 0.34 * k, hy + 0.44 * k, -hz - hs * 0.88, -hz + hs * 0.88, 0.05 * k);
    for (const dz of [-0.45 * k, 0.45 * k]) {
      P.cyl(M.white, 0.13 * k, 0.13 * k, 0.62 * k, hatchX + 1.3 * k, hy + 0.3 * k, -hz + dz, 'y', 10);
      P.cyl(M.white, 0.26 * k, 0.2 * k, 0.15 * k, hatchX + 1.3 * k, hy + 0.64 * k, -hz + dz, 'y', 12);
    }
  }
  if (tw > chuteGap + 0.5) {
    const fStaffZ = Math.min(tw - 0.6, chuteGap + 0.7);
    P.cyl(M.white, 0.04, 0.07, 2.8 * k, H.xa + 0.45, ty + 1.4 * k, fStaffZ, 'y', 8);
    P.add(M.white, sphere(0.09 * k), H.xa + 0.45, ty + 2.85 * k, fStaffZ);
  }
}


/** small railed steel crossover bridge stepping over side deck piping along walkway branches */
export function pipeCrossStep(P, x, y, z0, z1) {
  const M = mats();
  const sMat = M.steel;
  const zMid = (z0 + z1) / 2;
  P.ext(sMat, x - 0.35, x + 0.35, y + 0.34, y + 0.41, zMid - 0.38, zMid + 0.38, 0.02);
  for (const sx of [x - 0.35, x + 0.35]) {
    P.bar(sMat, [sx, y, z0], [sx, y + 0.38, zMid - 0.35], 0.035);
    P.bar(sMat, [sx, y + 0.38, zMid + 0.35], [sx, y, z1], 0.035);
    P.rod(M.white, [sx, y + 0.72, z0], [sx, y + 1.05, zMid - 0.35], 0.025);
    P.rod(M.white, [sx, y + 1.05, zMid - 0.35], [sx, y + 1.05, zMid + 0.35], 0.025);
    P.rod(M.white, [sx, y + 1.05, zMid + 0.35], [sx, y + 0.72, z1], 0.025);
    P.rod(M.white, [sx, y, z0], [sx, y + 0.72, z0], 0.025);
    P.rod(M.white, [sx, y, z1], [sx, y + 0.72, z1], 0.025);
  }
}
