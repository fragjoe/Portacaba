import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, cylG, canvasTex, decalMat, sphere} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, hullText, sternText} from './fittings.js';
import {house, mooringWinch} from './superstructure.js';
import {funnel, sternRails, sideDeckRails, poopDeckFittings, pipeCrossStep, radarMast} from './deck-fittings.js';
import {forecastle} from './forecastle.js';
import {SHIP_COLORS} from './colors.js';
import {tankerForemast} from './oil-tanker.js';

const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SC = SHIP_COLORS;


// ================================================================ 6 · LNG carrier
/** 4 insulated white Moss spheres with horizontal stiffening rings, louvered dome pump towers & dual BOG standpipes */
function lngMossDomes(P, {F, R, xs}) {
  const M = mats();
  const cover = paint('#eef2f8', 0.46);
  const skirt = paint('#e1e7f2', 0.52);
  const ring = paint('#ffffff', 0.42);
  const bandGrey = toyMat('#cbd3e2', {rough: 0.55});
  const towerWhite = paint(SC.white, 0.46);
  const tyTop = F + 4.8 + R * 0.82;

  for (const x of xs) {
    // cylindrical tank skirt + base foundation collar
    P.cyl(bandGrey, R * 0.995, R * 0.995, 0.55, x, F + 0.28, 0, 'y', 44);
    P.cyl(skirt, R * 0.985, R * 0.985, 4.8, x, F + 2.4, 0, 'y', 44);
    // 3 raised horizontal equator / skirt stiffening rings + upper spherical seam rings
    for (const ry of [F + 1.45, F + 2.75, F + 4.05]) {
      P.add(ring, new THREE.TorusGeometry(R * 0.994, 0.23, 8, 44), x, ry, 0, PI / 2, 0, 0);
    }
    for (const [lat, tube] of [[0.42, 0.14], [0.82, 0.12]]) {
      const hr = Math.cos(lat) * R;
      const hy = F + 4.8 + Math.sin(lat) * R * 0.82;
      P.add(bandGrey, new THREE.TorusGeometry(hr, tube, 6, 40), x, hy, 0, PI / 2, 0, 0);
    }
    const dome = new THREE.SphereGeometry(R, 44, 18, 0, PI * 2, 0, PI / 2);
    P.add(cover, dome, x, F + 4.8, 0, 0, 0, 0, 1, 0.82, 1);

    // dome crown collar + unobstructed louvered pipe/compressor tower + dual vertical BOG standpipes
    P.cyl(bandGrey, 3.3, 3.6, 2.0, x, tyTop - 0.1, 0, 'y', 24);
    P.ext(towerWhite, x - 2.0, x + 2.0, tyTop + 0.6, tyTop + 3.7, -1.8, 1.8, 0.14);
    for (const s of [-1, 1]) {
      P.ext(M.ink, x - 1.35, x + 1.35, tyTop + 1.15, tyTop + 3.05, s * 1.82 - 0.04, s * 1.82 + 0.04, 0.02);
      P.cyl(towerWhite, 0.26, 0.26, 4.4, x, tyTop + 3.1, s * 2.25, 'y', 10);
      P.cyl(bandGrey, 0.38, 0.3, 0.35, x, tyTop + 5.35, s * 2.25, 'y', 10);
      P.cyl(M.white, 0.16, 0.16, 1.1, x, tyTop + 4.0, s * 1.5, 'z', 8);
    }
    P.cyl(bandGrey, 0.22, 0.22, 4.5, x, tyTop + 4.9, 0, 'z', 10);
  }
}

/** Continuous overhead cryogenic pipe trunk + railed catwalk clear alongside dome towers, aft drop to tier 5 & bow stair */
function lngPipeBridge(P, H, {F, R, xs, ax1, th}) {
  const railDark = toyMat('#232830', {rough: 0.6});
  const walkGreen = toyMat('#356d49', {rough: 0.84});
  const pipeSilver = toyMat('#c4ccd9', {rough: 0.4});
  const pipeGreen = paint('#236140', 0.5);
  const frameWhite = paint('#eef2f8', 0.48);
  const ty = F + 4.8 + R * 0.82 + 1.5;
  const xStart = xs[0] - 15.0; // aft shoulder before sloping down to tier 5 below wheelhouse
  const xEnd = xs[3] + 10.2;
  const span = xEnd - xStart;
  const midX = (xStart + xEnd) / 2;
  const aftY = F + 5 * th + 0.35; // tier 5 front balcony well below navigation bridge windows

  // railed catwalk running cleanly on port side (-z) beside dome crown towers (keeping towers unobstructed!)
  const cwZ0 = -3.8;
  const cwZ1 = -2.0;
  P.ext(frameWhite, xStart, xEnd, ty - 0.3, ty + 0.04, cwZ0, cwZ1, 0.05);
  P.ext(walkGreen, xStart + 0.1, xEnd - 0.1, ty + 0.03, ty + 0.12, cwZ0 + 0.15, cwZ1 - 0.15, 0.02);
  for (const rz of [cwZ0 + 0.1, cwZ1 - 0.1]) {
    for (const ry of [ty + 0.55, ty + 1.05]) P.rod(railDark, [xStart + 0.1, ry, rz], [xEnd - 0.1, ry, rz], 0.04, 6);
    for (let x = xStart + 0.2; x <= xEnd; x += 4.2) P.rod(railDark, [x, ty + 0.04, rz], [x, ty + 1.05, rz], 0.04, 6);
  }
  // multi-pipe cryogenic trunk running along outer port edge (-z) + outer green BOG spray pipe
  for (const [pz, pr] of [[-4.35, 0.35], [-5.1, 0.32]]) P.cyl(pipeSilver, pr, pr, span, midX, ty - 0.1, pz, 'x', 12);
  P.cyl(pipeGreen, 0.24, 0.24, span, midX, ty + 0.4, -5.65, 'x', 10);
  // starboard auxiliary spray pipe clear outboard of dome towers (+z = +3.3)
  P.cyl(pipeSilver, 0.26, 0.26, span, midX, ty - 0.05, 3.25, 'x', 10);

  for (let x = xStart + 2; x <= xEnd - 1; x += 8.0) {
    P.ext(frameWhite, x - 0.24, x + 0.24, ty - 0.58, ty - 0.16, -5.85, 3.5, 0.04);
  }
  // vertical truss support legs in sphere cusps + transverse spur bridges into each dome tower
  for (const sx of [xs[0] - 14.5, -36, 4, 44, xs[3] + 9.5]) {
    const legH = ty - 0.4 - F;
    for (const lz of [-5.2, -2.2]) P.cyl(frameWhite, 0.28, 0.32, legH, sx, F + legH / 2, lz, 'y', 10);
    P.bar(frameWhite, [sx, F + 3.0, -5.2], [sx, ty - 1.4, -2.2], 0.14);
    P.bar(frameWhite, [sx, F + 3.0, -2.2], [sx, ty - 1.4, -5.2], 0.14);
  }
  for (const dx of xs) {
    P.ext(frameWhite, dx - 1.0, dx + 1.0, ty - 0.25, ty + 0.02, -2.05, -0.2, 0.04);
    P.ext(frameWhite, dx - 0.4, dx + 0.4, ty - 0.35, ty - 0.05, 1.75, 3.4, 0.04);
  }
  // aft sloped pipe & walkway descent into tier 5 front gallery (zero blockage of bridge windows!)
  for (const rz of [cwZ0 + 0.1, cwZ1 - 0.1]) {
    P.bar(frameWhite, [xStart, ty - 0.1, rz], [ax1 + 0.2, aftY, rz], 0.18);
    P.rod(railDark, [xStart, ty + 1.05, rz], [ax1 + 0.2, aftY + 1.05, rz], 0.04, 6);
  }
  for (const pz of [-4.35, -5.1]) P.bar(pipeSilver, [xStart, ty - 0.1, pz], [ax1 + 0.2, aftY, pz], 0.3);
  P.bar(pipeGreen, [xStart, ty + 0.4, -5.65], [ax1 + 0.2, aftY + 0.4, -5.65], 0.2);
  P.bar(pipeSilver, [xStart, ty - 0.05, 3.25], [ax1 + 0.2, aftY, 3.25], 0.24);
  for (let k = 0; k < 9; k++) {
    const t = (k + 0.5) / 9;
    P.ext(walkGreen, lerp(xStart, ax1 + 0.2, t) - 0.4, lerp(xStart, ax1 + 0.2, t) + 0.4, lerp(ty, aftY, t) - 0.08, lerp(ty, aftY, t) + 0.08, cwZ0 + 0.15, cwZ1 - 0.15, 0.02);
  }

  // forward inclined pipe & stair ramp landing cleanly on open green deck well clear ahead of Dome #4 & behind forecastle
  const xLand = H.breakX - 5.2;
  const bend = [xEnd + 6.8, ty - 5.6];
  const pts = [[xEnd, ty], bend, [xLand, F]];
  for (let i = 0; i < 2; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    for (const rz of [cwZ0 + 0.15, cwZ1 - 0.15]) {
      P.bar(frameWhite, [ax, ay - 0.12, rz], [bx, by + 0.08, rz], 0.18);
      P.rod(railDark, [ax, ay + 1.02, rz], [bx, by + 1.06, rz], 0.042, 6);
    }
    for (const [pz, pr] of [[-4.35, 0.26], [-5.0, 0.24]]) P.bar(pipeSilver, [ax, ay - 0.1, pz], [bx, by + 0.55, pz], pr);
    P.bar(pipeGreen, [ax, ay + 0.4, -5.5], [bx, by + 0.85, -5.5], 0.18);
    for (let k = 0; k < 10; k++) {
      const t = (k + 0.5) / 10;
      const stX = lerp(ax, bx, t);
      const stY = lerp(ay, by, t);
      P.ext(walkGreen, stX - 0.34, stX + 0.34, stY - 0.08, stY + 0.08, cwZ0 + 0.2, cwZ1 - 0.2, 0.02);
    }
  }
  P.ext(walkGreen, xLand - 0.5, H.breakX - 0.4, F + 0.01, F + 0.12, cwZ0 + 0.1, cwZ1 - 0.1, 0.02);
  for (const lz of [cwZ0 + 0.15, cwZ1 - 0.15]) {
    P.cyl(frameWhite, 0.26, 0.3, bend[1] - F, bend[0], F + (bend[1] - F) / 2, lz, 'y', 8);
  }
}

/** Midship compressor room, LNG manifolds w/ tapered hose cranes, flared BOG vent masts, side piping & deck winches */
function lngDeckGear(P, H, {F, xs, ax1}) {
  const M = mats();
  const gearGreen = paint('#236140', 0.52);
  const compWhite = paint('#f1f4fa', 0.48);
  const pipeSilver = toyMat('#c4ccd9', {rough: 0.4});
  const trayDark = toyMat('#232830', {rough: 0.72});
  const buoyMat = paint(TOY.orange, 0.45);
  const compX0 = xs[2] + 15.0; // clear cusp between Dome #3 (24) and Dome #4 (64) at x = 39..50
  const compX1 = xs[3] - 14.0;

  // Starboard midship cargo compressor / relieving room house + dark louvers, roof condensers & connecting vapor pipe
  P.ext(compWhite, compX0, compX1, F, F + 6.8, 15.0, 19.8, 0.14);
  P.ext(trayDark, compX0 + 0.4, compX1 - 0.4, F + 6.75, F + 7.25, 15.6, 19.2, 0.06);
  for (let x = compX0 + 1.4; x <= compX1 - 1.4; x += 2.2) {
    P.ext(M.ink, x - 0.65, x + 0.65, F + 2.2, F + 5.6, 19.75, 19.88, 0.02);
  }
  for (const cx of [compX0 + 2.4, compX1 - 2.4]) P.cyl(pipeSilver, 0.72, 0.72, 1.8, cx, F + 7.9, 17.4, 'y', 14);
  P.cyl(pipeSilver, 0.28, 0.28, compX0 - 8.0, (compX0 + 8.0) / 2, F + 1.4, 20.1, 'x', 10);

  // tapered hydraulic boom profile for midship hose cranes (facing aft over manifold)
  const jibSh = new THREE.Shape();
  jibSh.moveTo(0.8, 0.1);
  jibSh.lineTo(0.8, 1.45);
  jibSh.lineTo(-9.4, 3.55);
  jibSh.lineTo(-9.8, 2.55);
  jibSh.lineTo(-0.4, 0.05);
  jibSh.closePath();
  const jibGeo = new THREE.ExtrudeGeometry(jibSh, {depth: 0.85, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2});
  jibGeo.translate(0, 0, -0.425);

  // Port & Starboard midship LNG loading manifolds (x = 4 cusp) + drip trays + tapered white hose cranes
  const mx = 4.0;
  for (const s of [-1, 1]) {
    P.ext(trayDark, mx - 5.2, mx + 5.2, F, F + 0.45, Math.min(s * 16.2, s * 19.6), Math.max(s * 16.2, s * 19.6), 0.04);
    for (let k = 0; k < 4; k++) {
      const kx = mx - 3.6 + k * 2.4;
      P.cyl(pipeSilver, 0.36, 0.36, 5.8, kx, F + 1.55, s * 17.6, 'z', 10);
      P.cyl(gearGreen, 0.4, 0.4, 1.3, kx, F + 0.85, s * 15.4, 'y', 10);
      P.cyl(trayDark, 0.25, 0.25, 0.18, kx, F + 1.55, s * 20.5, 'z', 10);
    }
    const crX = mx + 7.8;
    const crZ = s * 17.6;
    P.cyl(compWhite, 1.15, 1.15, 2.4, crX, F + 1.2, crZ, 'y', 16);
    P.cyl(compWhite, 0.78, 1.12, 2.8, crX, F + 3.8, crZ, 'y', 16);
    P.cyl(compWhite, 1.25, 1.25, 0.24, crX, F + 2.45, crZ, 'y', 16);
    P.add(compWhite, jibGeo, crX, F + 5.15, crZ);
    P.bar(M.steel, [crX - 0.9, F + 4.1, crZ], [crX - 3.8, F + 6.4, crZ], 0.14);
    P.rod(M.ink, [crX - 9.3, F + 7.7, crZ], [crX - 9.3, F + 2.4, crZ], 0.04, 6);
    P.cyl(compWhite, 0.3, 0.3, 0.65, crX - 9.3, F + 2.1, crZ, 'y', 10);

    // continuous side-deck cryogenic header piping + crossover steps
    const sideLen = H.breakX - 3.0 - (ax1 + 4.0);
    const sideMid = (H.breakX - 3.0 + ax1 + 4.0) / 2;
    for (const [pz, mat] of [[20.1, pipeSilver], [20.75, gearGreen]]) {
      P.cyl(mat, 0.24, 0.24, sideLen, sideMid, F + 0.85, s * pz, 'x', 10);
    }
    for (const cx of [-82, -36, mx + 2.5, 44, 86]) {
      if (Math.abs(cx - mx) > 1.5 || s < 0) pipeCrossStep(P, cx, F, s * 19.6, s * 21.15);
    }
  }
  // 2 tall flared BOG vent masts rising from deck cusps + mooring winches & lifebuoys
  for (const [vx, vz] of [[-36, -17.4], [44, -17.4]]) {
    P.cyl(compWhite, 0.46, 0.62, 13.6, vx, F + 6.8, vz, 'y', 14);
    P.cyl(compWhite, 0.88, 0.46, 1.1, vx, F + 14.0, vz, 'y', 14);
    for (const dz of [-1.2, 1.2]) P.bar(M.white, [vx, F + 1.0, vz + dz], [vx, F + 9.5, vz], 0.14);
  }
  for (const wx of [-84, -36, 86]) {
    for (const sd of [-1, 1]) {
      mooringWinch(P, wx, F, sd * 15.8, 0.9);
      bollard(P, wx + 3.2, F, sd * 19.6, 0.78);
    }
  }
  for (let x = ax1 + 10; x < H.breakX - 8; x += 26) {
    if (Math.abs(x - mx) < 7) continue;
    const rz = H.w(x, F) - 0.18;
    for (const sd of [-1, 1]) P.add(buoyMat, new THREE.TorusGeometry(0.42, 0.14, 8, 16), x, F + 0.68, sd * rz, 0, PI / 2, 0);
  }
}

/** Elevated octagonal stern helipad (green deck + yellow ring + H decal) on steel truss legs + safety perimeter rails */
function lngAftHelideck(P, H, {F, fdAft}) {
  const M = mats();
  const hx0 = H.xa - 0.6;
  const hx1 = fdAft - 2.6;
  const hCx = (hx0 + hx1) / 2;
  const hLen = hx1 - hx0;
  const hW = Math.min(H.w(hCx, F) * 0.82, 16.4);
  const hy = F + 4.35;
  const deckMat = toyMat('#2d7b54', {rough: 0.8});
  const trussWhite = paint('#eef2f8', 0.48);

  const rx = hLen / 2;
  const rz = hW / 2;
  const ch = 2.4;
  const octPts = [
    [-rx + ch, -rz], [rx - ch, -rz], [rx, -rz + ch], [rx, rz - ch],
    [rx - ch, rz], [-rx + ch, rz], [-rx, rz - ch], [-rx, -rz + ch],
  ];
  const oct = new THREE.Shape();
  oct.moveTo(...octPts[0]);
  for (let i = 1; i < octPts.length; i++) oct.lineTo(...octPts[i]);
  oct.closePath();
  const platGeo = new THREE.ExtrudeGeometry(oct, {depth: 0.48, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2});
  platGeo.rotateX(PI / 2);
  P.add(trussWhite, platGeo, hCx, hy + 0.48, 0);
  P.add(deckMat, cylG(1, 1, 0.1, 8), hCx, hy + 0.52, 0, 0, PI / 8, 0, rx * 0.96, 1, rz * 0.96);

  const hTex = canvasTex('lng-helipad-H', 512, 512, (g, w) => {
    g.strokeStyle = '#e0a92b';
    g.lineWidth = 24;
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.42, 0, PI * 2);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.fillRect(w * 0.36, w * 0.28, w * 0.065, w * 0.44);
    g.fillRect(w * 0.575, w * 0.28, w * 0.065, w * 0.44);
    g.fillRect(w * 0.36, w * 0.465, w * 0.28, w * 0.07);
  });
  const decalS = Math.min(hLen, hW) * 0.84;
  P.add(decalMat(hTex), new THREE.PlaneGeometry(decalS, decalS), hCx, hy + 0.59, 0, -PI / 2, 0, -PI / 2);

  // vertical & diagonal steel support legs down to poop deck clear of winches
  for (const px of [hx0 + 2.2, hCx, hx1 - 1.2]) {
    const legZ = Math.min(rz - 1.5, Math.max(3.2, H.w(px, F) - 2.2));
    for (const s of [-1, 1]) {
      P.cyl(trussWhite, 0.22, 0.26, hy - F, px, F + (hy - F) / 2, s * legZ, 'y', 10);
      P.bar(trussWhite, [px, hy - 1.2, s * legZ], [px, hy, s * (legZ - 2.0)], 0.14);
    }
  }
  // crisp perimeter safety-net rim bars & vertical stanchions around all 8 octagonal edges
  for (let i = 0; i < octPts.length; i++) {
    const [ax, az] = octPts[i];
    const [bx, bz] = octPts[(i + 1) % octPts.length];
    const ox = Math.sign(ax) * 0.45;
    const oz = Math.sign(az) * 0.45;
    const ox2 = Math.sign(bx) * 0.45;
    const oz2 = Math.sign(bz) * 0.45;
    P.rod(M.steel, [hCx + ax + ox, hy + 0.62, az + oz], [hCx + bx + ox2, hy + 0.62, bz + oz2], 0.04, 6);
    P.rod(M.steel, [hCx + ax, hy + 0.45, az], [hCx + ax + ox, hy + 0.62, az + oz], 0.036, 6);
  }
}

/** a Moss-type LNG carrier: dark navy hull + antifoul red, deep green deck, 4 white spherical tanks w/ horizontal
 *  rings & dome pump towers, full pipe bridge, midship compressor house & manifolds, dark blue funnel, side davit
 *  lifeboats, aft provision cranes, and elevated stern helipad. 260 m. */
export function buildToyLNGCarrier({name = 'KESTREL FROST', port = 'NORTHBAY', hull = {}} = {}) {
  const group = new THREE.Group();
  const L = 260;
  const B = 44;
  const T = 11;
  const F = 13;
  const H = hullForm({L, B, T, F, bow: 0.21, stern: 0.2, rake: 0.08, bilge: 0.13, deadrise: 0.11, transom: 0.85, rise: 0.78, flare: 1.4, entry: 1.35, sheer: 2.8, sheerLen: 0.12, bulb: 0.032, bulbB: 0.14, ...hull});
  tpl(`lng|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.8, color: SC.antifoul}, {color: SC.navy}], deck: '#38724c', blades: 5});
    const R = 19;
    const xs = [-56, -16, 24, 64];
    const ax0 = H.xa + 20.5;
    const ax1 = H.xa + 36.0;
    const fdExt = 5.6;
    const fdAft = ax0 - fdExt;
    const hw = B * 0.34;
    const th = 2.95;

    lngMossDomes(P, {F, R, xs});
    lngPipeBridge(P, H, {F, R, xs, ax1, th});
    lngDeckGear(P, H, {F, xs, ax1});
    forecastle(P, H, {h: 2.6, color: SC.navy, mast: false});
    tankerForemast(P, H);

    const miY = house(P, {
      x0: ax0, x1: ax1, y0: F, tiers: 7, th, hw, wing: B / 2 + 0.4, aftStep: 0.85,
      funnelDeck: {tiers: 2, aftExt: fdExt}, monkeyIsland: true,
      davitBoat: {tier: 1, len: 6.2, sides: [-1, 1]},
    });
    radarMast(P, ax1 - 4.5, miY, 7.2, 3.2);
    funnel(P, {x: (fdAft + ax0) / 2, y: F + 2 * th, h: 12.6, l: 5.8, w: 5.2, color: '#1b3f82', band: '#2855a6', mark: 'kestrel', raked: true});

    // Twin white aft provision / hose cranes seated clear aft on funnel terrace, slewed outboard/aft + hazard stripe
    const hoseWhite = paint(SC.white, 0.48);
    const hazTex = canvasTex('lng-hazard', 256, 32, (g, w, h) => {
      g.fillStyle = '#e0a92b';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1f2329';
      for (let x = -h; x < w + h; x += 28) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + 14, 0);
        g.lineTo(x + 2, h);
        g.lineTo(x - 12, h);
        g.closePath();
        g.fill();
      }
    });
    P.print(decalMat(hazTex), hw * 1.9, 0.75, fdAft - 0.14, F + th * 1.25, 0, -PI / 2);
    for (const s of [-1, 1]) {
      const crX = fdAft + 2.2;
      const crZ = s * (hw - 1.15);
      const crY = F + 2 * th;
      P.cyl(hoseWhite, 0.65, 0.74, 3.2, crX, crY + 1.6, crZ, 'y', 14);
      P.add(hoseWhite, rb(1.2, 1.1, 1.2, 0.14), crX, crY + 3.4, crZ);
      P.bar(hoseWhite, [crX, crY + 3.5, crZ], [crX - 4.4, crY + 6.6, crZ + s * 4.2], 0.34);
    }

    poopDeckFittings(P, H, {hw, xWinch: H.xa + 3.8, chuteGap: 0.0, k: 0.9, hatchX: H.xa + 4.0});
    sternRails(P, H, ax1, 0.0, hw);
    lngAftHelideck(P, H, {F, fdAft});
    sideDeckRails(P, H, ax1, H.breakX - 0.60, {gate: [-0.5, 8.5]});
    hullText(P, H, 'LNG', 60, F - 4, 4.5);
    hullText(P, H, name, H.xf - 22, F - 2.4, 1.6);
    sternText(P, H, name, port);
  }, group);
  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'lngMoss', hull: H};
}
