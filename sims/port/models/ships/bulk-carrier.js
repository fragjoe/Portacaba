import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, canvasTex, decalMat, sphere} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, hullText, sternText} from './fittings.js';
import {house, mooringWinch} from './superstructure.js';
import {funnel, lifeboat, sternRails, sideDeckRails, poopDeckFittings, radarMast} from './deck-fittings.js';
import {forecastle} from './forecastle.js';
import {SHIP_COLORS} from './colors.js';

const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SC = SHIP_COLORS;


/** single side-rolling half hatch cover leaf (sd = -1 port, +1 starboard) with fore-aft centerline seal & hold number */
function bulkHatchLeaf(P, {a, b, w, yBase, sd, holdNum}) {
  const M = mats();
  const hatchRed = paint('#b8523d', 0.56);
  const flangeRed = paint('#9c4130', 0.6);
  const yellow = toyMat('#d6a22c', {rough: 0.55});
  const zIn = sd > 0 ? 0.05 : -(w + 0.36);
  const zOut = sd > 0 ? w + 0.36 : -0.05;
  const sIn = sd > 0 ? 0.14 : -(w - 0.12);
  const sOut = sd > 0 ? w - 0.12 : -0.14;
  // base skirt + raised main coaming-top box + upper stiffened panel plate
  P.ext(flangeRed, a - 0.36, b + 0.36, yBase, yBase + 0.48, zIn, zOut, 0.12);
  P.ext(hatchRed, a + 0.18, b - 0.18, yBase + 0.44, yBase + 0.92, sIn, sOut, 0.16);
  // transverse panel stiffener seams + longitudinal center compression seal bar at z = 0 side
  for (let i = 1; i <= 3; i++) {
    const sx = lerp(a + 0.25, b - 0.25, i / 4);
    P.ext(flangeRed, sx - 0.09, sx + 0.09, yBase + 0.88, yBase + 0.97, sIn, sOut, 0.03);
  }
  const sealZ0 = sd > 0 ? 0.04 : -0.18;
  const sealZ1 = sd > 0 ? 0.18 : -0.04;
  P.ext(M.ink, a - 0.32, b + 0.32, yBase + 0.46, yBase + 0.98, sealZ0, sealZ1, 0.03);
  // wheel rollers on fore/aft overhang skirts + lifting eye pads
  const wz0 = sd > 0 ? w - 0.9 : -(w - 0.2);
  const wz1 = sd > 0 ? w - 0.2 : -(w - 0.9);
  for (const rx of [a - 0.36, b + 0.36]) {
    P.ext(M.steel, rx - 0.18, rx + 0.18, yBase - 0.06, yBase + 0.28, wz0, wz1, 0.04);
  }
  const nTex = canvasTex(`bulk-hold-num-${holdNum}`, 128, 128, (g, cw, ch) => {
    g.fillStyle = 'rgba(244,238,214,0.92)';
    g.font = 'bold 84px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(holdNum), cw / 2, ch / 2);
  });
  P.add(decalMat(nTex), new THREE.PlaneGeometry(1.9, 1.9), a + 1.5, yBase + 0.95, sd * (w * 0.72), -PI / 2, 0, 0);
  P.ext(yellow, b - 1.1, b - 0.55, yBase + 0.9, yBase + 0.96, sd > 0 ? w * 0.65 - 0.3 : -w * 0.65 - 0.3, sd > 0 ? w * 0.65 + 0.3 : -w * 0.65 + 0.3, 0.02);
}

/** Gearless Bulk Carrier cargo holds 1..7: ribbed oxide-red coamings, side-rolling track girders, grain hold interior & split panels */
function bulkCargoHatches(P, H, {F, a0, a1, n = 7, openHold = 3, helipadHold = 2}) {
  const M = mats();
  const coamRed = paint('#8f3928', 0.62);
  const lipRed = paint('#a84633', 0.58);
  const trackGrey = toyMat('#6b3126', {rough: 0.65});
  const yellow = toyMat('#d6a22c', {rough: 0.55});
  const hl = (a1 - a0) / n;
  const openMeta = {};
  for (let i = 0; i < n; i++) {
    const holdNum = n - i; // #7 nearest aft house down to #1 at bow
    const a = a0 + i * hl + 2.15;
    const b = a0 + (i + 1) * hl - 2.15;
    const wHull = Math.min(H.w(a, F), H.w(b, F));
    const w = wHull * 0.54;
    const coamTop = F + 1.95;
    const isOpen = i === openHold;
    if (isOpen) {
      // hollow coaming perimeter walls + corrugated dark inner bulkheads + 3D golden bulk grain cargo mound
      const wallT = 0.52;
      for (const sd of [-1, 1]) P.ext(coamRed, a - wallT, b + wallT, F, coamTop, Math.min(sd * w, sd * (w + wallT)), Math.max(sd * w, sd * (w + wallT)), 0.1);
      for (const hx of [a - wallT, b]) P.ext(coamRed, hx, hx + wallT, F, coamTop, -w, w, 0.1);
      P.ext(toyMat('#3a2f29', {rough: 0.9}), a, b, F + 0.04, F + 0.16, -w, w, 0.02);
      for (let rx = a + 1.2; rx < b - 0.8; rx += 1.8) {
        for (const sd of [-1, 1]) P.ext(toyMat('#59493f', {rough: 0.85}), rx - 0.28, rx + 0.28, F + 0.15, coamTop - 0.18, Math.min(sd * (w - 0.25), sd * w), Math.max(sd * (w - 0.25), sd * w), 0.04);
      }
      const cargoTex = canvasTex('bulk-grain-cargo', 256, 256, (g, cw, ch) => {
        g.fillStyle = '#d4b370';
        g.fillRect(0, 0, cw, ch);
        for (let k = 0; k < 240; k++) {
          const px = (k * 73) % cw;
          const py = (k * 139) % ch;
          g.fillStyle = k % 2 ? 'rgba(238,215,164,0.48)' : 'rgba(176,140,82,0.35)';
          g.beginPath(); g.ellipse(px, py, 14, 7, 0.3, 0, PI * 2); g.fill();
        }
      });
      const grainMat = toyMat('#d4b475', {rough: 0.92});
      grainMat.map = cargoTex;
      const mound = sphere(1).clone();
      mound.scale((b - a) * 0.47, 1.48, w * 0.94);
      P.add(grainMat, mound, (a + b) / 2, F + 0.38, 0);
      openMeta.a = a;
      openMeta.b = b;
      openMeta.w = w;
      openMeta.yBase = coamTop + 0.05;
      openMeta.holdNum = holdNum;
      // hollow perimeter coaming lip & dark rubber seal so the open hold cavity stays unobstructed
      for (const sd of [-1, 1]) {
        P.ext(lipRed, a - 0.65, b + 0.65, coamTop - 0.14, coamTop, Math.min(sd * w, sd * (w + 0.65)), Math.max(sd * w, sd * (w + 0.65)), 0.05);
        P.ext(M.ink, a - 0.52, b + 0.52, coamTop - 0.02, coamTop + 0.06, Math.min(sd * w, sd * (w + 0.52)), Math.max(sd * w, sd * (w + 0.52)), 0.02);
      }
      for (const [hx0, hx1] of [[a - 0.65, a], [b, b + 0.65]]) {
        P.ext(lipRed, hx0, hx1, coamTop - 0.14, coamTop, -w, w, 0.05);
        P.ext(M.ink, hx0 + 0.1, hx1 - 0.1, coamTop - 0.02, coamTop + 0.06, -w, w, 0.02);
      }
    } else {
      P.ext(coamRed, a - 0.48, b + 0.48, F, coamTop, -w - 0.48, w + 0.48, 0.12);
      P.ext(lipRed, a - 0.65, b + 0.65, coamTop - 0.14, coamTop, -w - 0.65, w + 0.65, 0.06);
      P.ext(M.ink, a - 0.52, b + 0.52, coamTop - 0.02, coamTop + 0.06, -w - 0.52, w + 0.52, 0.02);
    }
    for (let sx = a + 0.4; sx <= b - 0.4; sx += 2.2) {
      for (const sd of [-1, 1]) {
        P.ext(lipRed, sx - 0.1, sx + 0.1, F, coamTop - 0.14, Math.min(sd * (w + 0.45), sd * (w + 0.7)), Math.max(sd * (w + 0.45), sd * (w + 0.7)), 0.02);
        P.ext(yellow, sx - 0.14, sx + 0.14, coamTop - 0.06, coamTop + 0.12, Math.min(sd * (w + 0.46), sd * (w + 0.62)), Math.max(sd * (w + 0.46), sd * (w + 0.62)), 0.02);
      }
    }
    for (let sz = -w + 1.2; sz <= w - 1.2; sz += 2.2) {
      for (const sx of [a - 0.68, b + 0.5]) {
        P.ext(lipRed, sx, sx + 0.18, F, coamTop - 0.14, sz - 0.1, sz + 0.1, 0.02);
        P.ext(yellow, sx - 0.02, sx + 0.2, coamTop - 0.06, coamTop + 0.12, sz - 0.13, sz + 0.13, 0.02);
      }
    }
    // side-rolling outrigger track beams extending port & starboard with deck stanchion legs + hydraulic control cabinet
    const zTrack = wHull - 0.65;
    for (const tx of [a - 0.36, b + 0.36]) {
      for (const sd of [-1, 1]) {
        P.ext(trackGrey, tx - 0.22, tx + 0.22, coamTop - 0.26, coamTop + 0.02, Math.min(sd * w, sd * zTrack), Math.max(sd * w, sd * zTrack), 0.04);
        for (const fLeg of [0.42, 0.94]) {
          const lz = sd * lerp(w + 0.5, zTrack - 0.15, fLeg);
          P.cyl(lipRed, 0.12, 0.14, coamTop - F - 0.18, tx, F + (coamTop - F - 0.18) / 2, lz, 'y', 8);
        }
      }
    }
    // blue central hydraulic drive stand + access ladder on aft coaming face
    P.ext(paint(TOY.blue, 0.5), a - 0.95, a - 0.52, F, F + 1.25, -0.35, 0.35, 0.04);
    for (const rz of [-0.22, 0.22]) P.rod(M.steel, [a - 0.72, F, w * 0.55 + rz], [a - 0.72, coamTop, w * 0.55 + rz], 0.035);
    // static closed split panels on holds !== openHold (+ circular H helipad decal on helipadHold)
    if (!isOpen) {
      for (const sd of [-1, 1]) bulkHatchLeaf(P, {a, b, w, yBase: coamTop + 0.05, sd, holdNum});
      if (i === helipadHold) {
        const heliTex = canvasTex('bulk-helipad-H', 512, 512, (g, cw, ch) => {
          g.fillStyle = '#2d6e4e';
          g.beginPath(); g.arc(cw / 2, ch / 2, 224, 0, PI * 2); g.fill();
          g.strokeStyle = '#e5be3b';
          g.lineWidth = 18;
          g.beginPath(); g.arc(cw / 2, ch / 2, 224, 0, PI * 2); g.stroke();
          g.strokeStyle = '#ffffff';
          g.lineWidth = 8;
          g.beginPath(); g.arc(cw / 2, ch / 2, 168, 0, PI * 2); g.stroke();
          g.fillStyle = '#f8f9fc';
          g.fillRect(cw * 0.34, ch * 0.27, cw * 0.08, ch * 0.46);
          g.fillRect(cw * 0.58, ch * 0.27, cw * 0.08, ch * 0.46);
          g.fillRect(cw * 0.34, ch * 0.46, cw * 0.32, ch * 0.08);
          g.fillStyle = '#1f2329';
          g.fillRect(cw / 2 - 4, 0, 8, ch);
        });
        const dH = Math.min(b - a - 1.2, w * 1.55);
        P.add(decalMat(heliTex), new THREE.PlaneGeometry(dH, dH), (a + b) / 2, coamTop + 1.0, 0, -PI / 2, 0, -PI / 2);
      }
    }
  }
  return openMeta;
}

/** Gearless Bulk Carrier side decks: green walkway lines, port pipe runs, mushroom vents, deck winches & bollards */
function bulkSideDecks(P, H, {F, railX0}) {
  const M = mats();
  const xEnd = H.breakX - 1.0;
  // green perimeter safety walkway strips inside port & starboard gunwale rails + fore/aft cross links
  const walkTex = canvasTex('bulk-green-walk', 64, 64, (g, cw, ch) => {
    g.fillStyle = '#36824e';
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#e6c149';
    g.fillRect(0, 0, cw, 5);
    g.fillRect(0, ch - 5, cw, 5);
  });
  const wMat = decalMat(walkTex);
  for (const sd of [-1, 1]) {
    const zw = sd * (H.w(0, F) - 1.15);
    P.add(wMat, new THREE.PlaneGeometry(xEnd - railX0 - 4, 0.92), (railX0 + xEnd) / 2, F + 0.035, zw, -PI / 2, 0, 0);
  }
  P.add(wMat, new THREE.PlaneGeometry(H.w(railX0 + 2, F) * 1.85, 0.92), railX0 + 2.5, F + 0.035, 0, -PI / 2, 0, PI / 2);
  // longitudinal port fire-main & hydraulic piping inside side deck + pipe clamps
  const pXs = [];
  for (let x = railX0 + 1; x <= xEnd - 1; x += 4.5) pXs.push(x);
  for (const [matP, dz, rad] of [[paint('#963529', 0.55), -13.6, 0.09], [M.steel, -13.9, 0.075]]) {
    const pts = pXs.map((x) => V3(x, F + 0.25, dz));
    P.add(matP, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, rad, 8, false));
  }
  for (let x = railX0 + 3; x < xEnd - 2; x += 9.0) P.ext(M.steel, x - 0.14, x + 0.14, F, F + 0.22, -14.08, -13.42, 0.03);
  // deck winches aft near accommodation + side bollards & mushroom vents along deck
  for (const sd of [-1, 1]) mooringWinch(P, railX0 + 4.4, F, sd * 10.6, 0.85);
  for (let x = railX0 + 11; x < xEnd - 4; x += 22) {
    const wD = H.w(x, F);
    for (const sd of [-1, 1]) {
      bollard(P, x, F, sd * (wD - 0.85), 0.72);
      P.cyl(paint('#366e49', 0.65), 0.2, 0.2, 0.75, x + 2.6, F + 0.37, sd * (wD - 1.35), 'y', 10);
      P.cyl(paint('#366e49', 0.65), 0.34, 0.34, 0.2, x + 2.6, F + 0.78, sd * (wD - 1.35), 'y', 10);
    }
  }
}

// ================================================================ 4 · bulk carrier
/** Gearless Panamax/Capesize bulk carrier (190 m): 7 holds with split side-rolling oxide-red hatch covers,
 *  side-rolling outrigger rails, H helipad decal, open hold bulk cargo option (`open`), 5-tier aft house & freefall boat. */
export function buildToyBulkCarrier({name = 'NORTHBAY PIONEER', port = 'NORTHBAY', open = 1, openHold = 3, hull = {}} = {}) {
  const group = new THREE.Group();
  const L = 190;
  const B = 32;
  const T = 11;
  const F = 6.6;
  const H = hullForm({L, B, T, F, bow: 0.18, stern: 0.2, rake: 0.065, bilge: 0.11, deadrise: 0.095, transom: 0.82, rise: 0.78, flare: 1.35, entry: 1.25, sheer: 3.2, sheerLen: 0.11, bulb: 0.028, bulbB: 0.16, ...hull});
  const a0 = H.xa + 34;
  const a1 = H.xf - 24;
  const n = 7;
  const hl = (a1 - a0) / n;
  const oa = a0 + openHold * hl + 2.15;
  const ob = a0 + (openHold + 1) * hl - 2.15;
  const owHull = Math.min(H.w(oa, F), H.w(ob, F));
  const ow = owHull * 0.54;
  const openMeta = {a: oa, b: ob, w: ow, yBase: F + 2.0, holdNum: n - openHold};
  tpl(`bulk|${name}|${openHold}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.8, color: SC.antifoul}, {color: SC.black}], deck: '#a64733'});
    bulkCargoHatches(P, H, {F, a0, a1, n, openHold, helipadHold: 2});
    forecastle(P, H, {h: 2.8});
    const ax0 = H.xa + 13.0;
    const ax1 = H.xa + 26.5;
    const fdExt = 5.4;
    const fdAft = ax0 - fdExt;
    const hw = B * 0.36;
    const miY = house(P, {
      x0: ax0, x1: ax1, y0: F, tiers: 5, th: 2.8, hw, wing: B / 2 + 0.3, aftStep: 0.85,
      funnelDeck: {tiers: 2, aftExt: fdExt}, monkeyIsland: true,
    });
    radarMast(P, ax1 - 4.2, miY, 6.4, 3);
    funnel(P, {x: (fdAft + ax0) / 2, y: F + 2 * 2.8, h: 11.0, l: 4.8, w: 4.4, color: SC.black, band: TOY.blue, raked: true});
    lifeboat(P, fdAft - 2.1, F + 4.4, 0, {len: 6.2, freefall: true, ry: PI, deckY: F, gantryAft: fdAft});
    poopDeckFittings(P, H, {hw, xWinch: H.xa + 3.0, chuteGap: 2.2, k: 0.86, hatchX: H.xa + 3.2});
    sternRails(P, H, ax1, 2.2, hw);
    sideDeckRails(P, H, ax1, H.breakX - 0.60);
    bulkSideDecks(P, H, {F, railX0: ax1});
    hullText(P, H, name, H.xf - 20, F - 2, 1.4);
    sternText(P, H, name, port);
  }, group);
  // animated split side-rolling twin hatch leaves on openHold (supports `open = 0..1` and dynamic `setOpen(v)`)
  const slideMax = Math.max(0.5, owHull - ow - 0.72);
  const leaves = [-1, 1].map((sd) => {
    const leaf = new THREE.Group();
    tpl(`bulk-leaf|${openMeta.holdNum}|${sd}`, (P) => bulkHatchLeaf(P, {...openMeta, sd}), leaf);
    group.add(leaf);
    return {sd, leaf};
  });
  const setOpen = (v) => {
    const t = clamp(v, 0, 1);
    for (const {sd, leaf} of leaves) leaf.position.z = sd * slideMax * t;
  };
  setOpen(open);
  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'supramax', hull: H, setOpen};
}
