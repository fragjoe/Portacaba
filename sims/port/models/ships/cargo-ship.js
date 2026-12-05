import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, canvasTex, decalMat} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, bollard, hullText, sternText} from './fittings.js';
import {house} from './superstructure.js';
import {funnel, lifeboat, sternRails, sideDeckRails, poopDeckFittings, pipeCrossStep, radarMast} from './deck-fittings.js';
import {deckCrane} from './crane.js';
import {forecastle} from './forecastle.js';
import {SHIP_COLORS} from './colors.js';

const lerp = (a, b, k) => a + (b - a) * k;
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SC = SHIP_COLORS;


/** steel companionway stair + top landing with safety handrails climbing from side deck up to hatch coaming lip */
function coamingStair(P, x0, x1, y0, y1, zMid, sd) {
  const M = mats();
  const sMat = M.steel;
  const rMat = M.white;
  const zIn = zMid - sd * 0.28;
  const zOut = zMid + sd * 0.28;
  const n = 5;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const tx = lerp(x0, x1, t);
    const ty = lerp(y0, y1, t);
    P.ext(sMat, tx - 0.14, tx + 0.14, ty - 0.03, ty + 0.03, Math.min(zIn, zOut), Math.max(zIn, zOut), 0.015);
  }
  const landX0 = x1;
  const landX1 = x1 + (x1 > x0 ? 0.68 : -0.68);
  const zLandIn = zMid - sd * 0.68;
  P.ext(sMat, Math.min(landX0, landX1), Math.max(landX0, landX1), y1 - 0.05, y1 + 0.03, Math.min(zLandIn, zOut), Math.max(zLandIn, zOut), 0.02);
  for (const rz of [zIn, zOut]) {
    P.bar(sMat, [x0, y0, rz], [x1, y1, rz], 0.045);
    P.rod(rMat, [x0, y0 + 0.85, rz], [x1, y1 + 0.85, rz], 0.03);
    P.rod(rMat, [x0, y0, rz], [x0, y0 + 0.85, rz], 0.03);
    P.rod(rMat, [x1, y1, rz], [x1, y1 + 0.85, rz], 0.03);
    P.rod(rMat, [landX1, y1, rz], [landX1, y1 + 0.85, rz], 0.03);
    P.rod(rMat, [x1, y1 + 0.85, rz], [landX1, y1 + 0.85, rz], 0.03);
  }
  for (const [lx, lz] of [[x1, zOut], [landX1, zOut]]) P.rod(sMat, [lx, y0, lz], [lx, y1, lz], 0.03);
  P.rod(rMat, [landX1, y1 + 0.85, zLandIn + sd * 0.25], [landX1, y1 + 0.85, zOut], 0.03);
}


// ================================================================ 3 · general cargo ship
/** a multipurpose general cargo ship (140 m): oxide-red main deck & coamings, navy-slate folding hatch covers
 *  (with one open hold showing cargo & vertically folded panels via `open`), railed coaming & pipe-bridge stairs,
 *  three yellow deck cranes, aft 4-tier deckhouse & freefall boat. */
export function buildToyCargoShip({name = 'KESTREL TRADER', port = 'NORTHBAY', open = 1, openHold = 2, hull = {}} = {}) {
  const group = new THREE.Group();
  const L = 140;
  const B = 22;
  const T = 7.5;
  const F = 5.2;
  const H = hullForm({L, B, T, F, bow: 0.24, stern: 0.21, rake: 0.096, bilge: 0.14, deadrise: 0.11, transom: 0.8, rise: 0.8, flare: 1.85, entry: 1.05, sheer: 2.8, sheerLen: 0.12, bulb: 0.034, bulbB: 0.118, bulbZ: 0.42, ...hull});
  const craneX = [-21.5, 2.5, 26.5];
  const holds = [[-42, -25], [-18, -1], [6, 23], [30, 47]].map(([a, b]) => [a, Math.min(b, H.breakX - 4)]);
  const hatchMat = toyMat(SC.hatch, {rough: 0.6});
  const seamMat = toyMat('#4f5e8e', {rough: 0.6});
  const hingeMat = toyMat('#3f4c73', {rough: 0.55});

  tpl(`cargo|${name}|${openHold}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.6, color: SC.antifoul}, {color: SC.navy}], deck: '#a64733'});
    const M = mats();
    const coamRed = paint('#8f3928', 0.65);
    const lipRed = paint('#a84633', 0.58);
    const cleatMat = toyMat('#d6aa4e', {rough: 0.52});
    const pipeRed = paint('#c75c52', 0.5);
    const pipeGrey = toyMat('#c4cde0', {rough: 0.55});

    holds.forEach(([a, b], idx) => {
      if (b - a < 4) return;
      const w = Math.min(H.w(a, F), H.w(b, F)) - 2.4;
      const cxa = a - 0.5;
      const cxb = b + 0.5;
      const cz = w + 0.5;
      const isOpen = idx === openHold;
      if (isOpen) {
        // hollow oxide-red coaming walls, lip, seal, dark inner hold walls & cargo bed (crates + golden bulk bed)
        const wt = 0.5;
        for (const s of [-1, 1]) {
          P.ext(coamRed, cxa, cxb, F, F + 1.35, Math.min(s * w, s * cz), Math.max(s * w, s * cz), 0.1);
          P.ext(lipRed, cxa - 0.14, cxb + 0.14, F + 1.24, F + 1.38, Math.min(s * w, s * (cz + 0.14)), Math.max(s * w, s * (cz + 0.14)), 0.04);
          P.ext(M.ink, cxa + 0.1, cxb - 0.1, F + 1.34, F + 1.44, Math.min(s * w, s * (cz - 0.1)), Math.max(s * w, s * (cz - 0.1)), 0.02);
        }
        for (const [hx0, hx1, lx0, lx1] of [[cxa, a, cxa - 0.14, a], [b, cxb, b, cxb + 0.14]]) {
          P.ext(coamRed, hx0, hx1, F, F + 1.35, -w, w, 0.1);
          P.ext(lipRed, lx0, lx1, F + 1.24, F + 1.38, -w, w, 0.04);
          P.ext(M.ink, hx0 + 0.1, hx1 - 0.1, F + 1.34, F + 1.44, -w, w, 0.02);
        }
        P.ext(toyMat('#3d2f28', {rough: 0.9}), a, b, F + 0.04, F + 0.16, -w, w, 0.02);
        for (let rx = a + 1.2; rx < b - 0.8; rx += 1.9) {
          for (const s of [-1, 1]) P.ext(paint('#6e2f23', 0.72), rx - 0.24, rx + 0.24, F + 0.14, F + 1.22, Math.min(s * (w - 0.24), s * w), Math.max(s * (w - 0.24), s * w), 0.03);
        }
        const cargoTex = canvasTex('cargo-hold-bulk', 256, 256, (g, cw, ch) => {
          g.fillStyle = '#d4b370';
          g.fillRect(0, 0, cw, ch);
          let sd = 1337;
          const nxt = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
          for (let k = 0; k < 1600; k++) {
            g.fillStyle = k % 2 ? 'rgba(242,220,170,0.42)' : 'rgba(170,132,74,0.34)';
            g.fillRect(nxt() * cw, nxt() * ch, 3, 2);
          }
        });
        const bulkMat = toyMat('#d4b475', {rough: 0.92});
        bulkMat.map = cargoTex;
        P.ext(bulkMat, a + 0.15, b - 0.15, F + 0.16, F + 0.68, -w + 0.15, w - 0.15, 0.18);
        // bundled timber/crate project cargo sitting cleanly on top of hold cargo bed
        P.ext(toyMat('#b98c52', {rough: 0.8}), lerp(a, b, 0.26), lerp(a, b, 0.48), F + 0.66, F + 1.08, -w * 0.56, -0.4, 0.06);
        P.ext(toyMat('#58758a', {rough: 0.6}), lerp(a, b, 0.54), lerp(a, b, 0.74), F + 0.66, F + 1.12, 0.4, w * 0.56, 0.06);
      } else {
        // closed hatch coaming wall, overhanging upper lip, and dark rubber gasket seal line
        P.ext(coamRed, cxa, cxb, F, F + 1.35, -cz, cz, 0.12);
        P.ext(lipRed, cxa - 0.14, cxb + 0.14, F + 1.24, F + 1.38, -cz - 0.14, cz + 0.14, 0.04);
        P.ext(M.ink, cxa + 0.10, cxb - 0.10, F + 1.34, F + 1.44, -cz + 0.10, cz - 0.10, 0.02);
      }

      // vertical stiffener brackets cleanly spaced around all 4 coaming faces + muted yellow cleats
      const nSideB = 6;
      for (let i = 0; i < nSideB; i++) {
        const bx = lerp(cxa + 1.1, cxb - 1.1, i / (nSideB - 1));
        for (const s of [-1, 1]) {
          P.ext(lipRed, bx - 0.08, bx + 0.08, F + 0.06, F + 1.25, s > 0 ? cz - 0.02 : -cz - 0.16, s > 0 ? cz + 0.16 : -cz + 0.02, 0.02);
        }
        if (i < nSideB - 1) {
          const clX = lerp(bx, lerp(cxa + 1.1, cxb - 1.1, (i + 1) / (nSideB - 1)), 0.5);
          for (const s of [-1, 1]) {
            P.ext(cleatMat, clX - 0.10, clX + 0.10, F + 1.26, F + 1.52, s > 0 ? w + 0.38 : -w - 0.54, s > 0 ? w + 0.54 : -w - 0.38, 0.02);
          }
        }
      }
      for (let i = 0; i < 5; i++) {
        const bz = lerp(-cz + 1.8, cz - 1.8, i / 4);
        P.ext(lipRed, cxa - 0.16, cxa + 0.02, F + 0.06, F + 1.25, bz - 0.08, bz + 0.08, 0.02);
        P.ext(lipRed, cxb - 0.02, cxb + 0.16, F + 0.06, F + 1.25, bz - 0.08, bz + 0.08, 0.02);
      }

      // inclined railed companionway stair up to coaming lip on alternating sides + short ladders on opposite side
      const sSide = idx % 2 === 0 ? 1 : -1;
      coamingStair(P, cxa + 1.6, cxa + 3.4, F, F + 1.38, sSide * (cz + 0.42), sSide);
      const ladX = cxa + 2.35;
      for (const lx of [ladX - 0.20, ladX + 0.20]) P.rod(M.steel, [lx, F + 0.08, -sSide * (cz + 0.14)], [lx, F + 1.72, -sSide * (cz + 0.14)], 0.032, 8);
      for (let ry = 0.38; ry <= 1.48; ry += 0.32) P.rod(M.steel, [ladX - 0.20, F + ry, -sSide * (cz + 0.14)], [ladX + 0.20, F + ry, -sSide * (cz + 0.14)], 0.024, 8);

      // closed folding hatch covers on non-open holds (preserving SC.hatch navy-slate color)
      if (!isOpen) {
        P.ext(hatchMat, a, b, F + 1.40, F + 1.94, -w, w, 0.18);
        for (let i = 1; i <= 3; i++) {
          const x = lerp(a, b, i / 4);
          P.ext(seamMat, x - 0.12, x + 0.12, F + 1.90, F + 2.02, -w + 0.14, w - 0.14, 0.03);
          for (const hz of [-w * 0.62, 0, w * 0.62]) {
            P.ext(hingeMat, x - 0.20, x + 0.20, F + 1.92, F + 2.10, hz - 0.15, hz + 0.15, 0.03);
          }
        }
        const holdNo = String(holds.length - idx);
        const nTex = canvasTex(`cargo-hold-no-${holdNo}`, 128, 128, (g, cw, ch) => {
          g.fillStyle = 'rgba(244, 236, 198, 0.90)';
          g.font = '800 94px Inter, system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(holdNo, cw / 2, ch / 2 + 4);
        });
        P.add(decalMat(nTex), new THREE.PlaneGeometry(3.5, 3.5), lerp(a, b, 0.625), F + 1.97, 0, -PI / 2, 0, 0);
      }
    });

    // crane masthouses (oxide-red cap) with watertight side doors, access ladder, deck cranes, and boom rest cradles
    const mhMat = paint('#e8ecf6', 0.55);
    const doorLeaf = toyMat('#d6deee', {rough: 0.55});
    craneX.forEach((cx, ci) => {
      P.ext(mhMat, cx - 2.05, cx + 2.05, F, F + 2.35, -2.05, 2.05, 0.14);
      P.ext(lipRed, cx - 2.12, cx + 2.12, F + 2.30, F + 2.45, -2.12, 2.12, 0.06);
      P.cyl(M.ink, 1.62, 1.62, 0.14, cx, F + 2.48, 0, 'y', 22);
      P.ext(M.ink, cx - 0.44, cx + 0.44, F + 0.10, F + 1.96, 2.02, 2.10, 0.02);
      P.ext(doorLeaf, cx - 0.40, cx + 0.40, F + 0.14, F + 1.92, 2.04, 2.12, 0.02);
      P.ext(M.glass, cx - 0.12, cx + 0.12, F + 1.32, F + 1.56, 2.08, 2.14, 0.01);
      // external masthouse inspection stair ladder up to slewing deck
      for (const rz of [-0.22, 0.22]) P.rod(M.steel, [cx - 2.16, F, rz], [cx - 2.16, F + 2.45, rz], 0.032, 8);
      for (let ry = 0.35; ry <= 2.25; ry += 0.38) P.rod(M.steel, [cx - 2.16, F + ry, -0.22], [cx - 2.16, F + ry, 0.22], 0.024, 8);
      if (ci > 0) {
        const crX = cx - 1.75;
        P.cyl(M.steel, 0.14, 0.16, 0.95, crX, F + 2.90, 0, 'y', 10);
        for (const sd of [-1, 1]) P.bar(M.steel, [crX, F + 3.30, 0], [crX, F + 3.65, sd * 0.44], 0.10);
      }
    });
    const fxCr = 49.4;
    P.cyl(M.steel, 0.18, 0.22, 3.05, fxCr, F + 1.52, 0, 'y', 10);
    for (const sd of [-1, 1]) P.bar(M.steel, [fxCr, F + 2.95, 0], [fxCr, F + 3.45, sd * 0.48], 0.12);

    deckCrane(P, -21.5, F, 0, {jib: 23, lift: 0.86, slew: 0.48});
    deckCrane(P, 2.5, F, 0, {jib: 23, lift: 0.94, slew: -0.32});
    deckCrane(P, 26.5, F, 0, {jib: 21, lift: 0.98, slew: 0.22});

    // midship side decks: continuous gunwale guard rails, green walkways, deck pipes + pipe crossover steps, vents & bollards
    const railX0 = H.xa + 24.0;
    sideDeckRails(P, H, railX0, H.breakX - 0.60);

    const pX0 = railX0 + 0.8;
    const pX1 = H.breakX - 1.2;
    const walkTex = canvasTex('cargo-green-walk', 64, 64, (g, cw, ch) => {
      g.fillStyle = '#36824e';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#e6c149';
      g.fillRect(0, 0, cw, 5);
      g.fillRect(0, ch - 5, cw, 5);
    });
    const wMat = decalMat(walkTex);
    for (const sd of [-1, 1]) P.add(wMat, new THREE.PlaneGeometry(pX1 - pX0 - 4, 0.68), (pX0 + pX1) / 2, F + 0.035, sd * 10.35, -PI / 2, 0, 0);

    const pipeSampleXs = [];
    for (let x = pX0; x <= pX1; x += 4.0) pipeSampleXs.push(x);
    if (pipeSampleXs[pipeSampleXs.length - 1] < pX1 - 0.4) pipeSampleXs.push(pX1);
    for (const sd of [-1, 1]) {
      const runA = pipeSampleXs.map((x) => V3(x, F + 0.26, sd * Math.min(9.55, H.w(x, F) - 1.05)));
      const runB = pipeSampleXs.map((x) => V3(x, F + 0.24, sd * Math.min(9.78, H.w(x, F) - 0.82)));
      P.add(pipeRed, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runA), 32, 0.085, 8, false));
      P.add(pipeGrey, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runB), 32, 0.072, 8, false));
      for (let x = pX0 + 2; x < pX1 - 1; x += 8.0) {
        const czP = Math.min(9.66, H.w(x, F) - 0.94);
        P.ext(M.steel, x - 0.14, x + 0.14, F, F + 0.22, sd * czP - 0.24, sd * czP + 0.24, 0.03);
      }
      // pipe-bridge crossover stairs stepping over side-deck piping onto green walkway
      for (const px of [-26, 2, 26]) pipeCrossStep(P, px, F, sd * 9.15, sd * 10.15);
    }
    for (const vx of craneX) {
      for (const sd of [-1, 1]) {
        const vz = sd * (H.w(vx, F) - 0.72);
        P.cyl(M.white, 0.18, 0.18, 0.72, vx, F + 0.36, vz, 'y', 10);
        P.cyl(M.white, 0.30, 0.30, 0.18, vx, F + 0.76, vz, 'y', 10);
      }
    }
    for (const bx of [-44.2, 50.2]) {
      const bz = H.w(bx, F) - 0.85;
      for (const sd of [-1, 1]) bollard(P, bx, F, sd * bz, 0.72);
    }
    forecastle(P, H, {h: 2.4, color: SC.navy});
    const ax0 = H.xa + 12.0;
    const ax1 = H.xa + 24.0;
    const fdExt = 4.6;
    const fdAft = ax0 - fdExt;
    const hw = B * 0.34;
    const miY = house(P, {
      x0: ax0, x1: ax1, y0: F, tiers: 4, th: 2.8, hw, wing: B / 2 + 0.3, aftStep: 0.75,
      funnelDeck: {tiers: 1, aftExt: fdExt}, monkeyIsland: true,
    });
    radarMast(P, ax1 - 3.6, miY, 5.6, 2.4);
    funnel(P, {x: (fdAft + ax0) / 2, y: F + 2.8, h: 9.2, l: 4.0, w: 3.8, color: SC.white, band: TOY.teal, mark: 'kestrel', raked: true});
    lifeboat(P, fdAft - 1.8, F + 3.5, 0, {len: 5.4, freefall: true, ry: PI, deckY: F, gantryAft: fdAft});
    poopDeckFittings(P, H, {hw, xWinch: H.xa + 2.6, chuteGap: 1.8, k: 0.72, hatchX: H.xa + 2.8});
    sternRails(P, H, ax1, 1.8, hw);
    hullText(P, H, name, H.xf - 16, F - 1.8, 1.2);
    hullText(P, H, 'KESTREL', 8, F - 2.8, 2.4);
    sternText(P, H, name, port);
  }, group);

  // articulated accordion-folding twin panel packs for openHold (navy-slate SC.hatch, dynamic `setOpen(v)`)
  const [oa, ob] = holds[openHold] || holds[2];
  const ow = Math.min(H.w(oa, F), H.w(ob, F)) - 2.4;
  const pLen = (ob - oa) / 4;
  const yFold = F + 1.40;
  const folds = [];
  const makeFoldPair = (anchorX, dir) => {
    const gInner = new THREE.Group();
    gInner.position.set(anchorX, yFold, 0);
    tpl(`cargo-fold-in|${pLen.toFixed(2)}|${ow.toFixed(2)}|${dir}`, (P) => {
      const x0 = dir > 0 ? 0.04 : -pLen + 0.04;
      const x1 = dir > 0 ? pLen - 0.04 : -0.04;
      P.ext(hatchMat, x0, x1, 0, 0.50, -ow, ow, 0.14);
      P.ext(seamMat, (x0 + x1) / 2 - 0.08, (x0 + x1) / 2 + 0.08, 0.46, 0.56, -ow + 0.14, ow - 0.14, 0.02);
      for (const sd of [-1, 1]) P.cyl(hingeMat, 0.24, 0.24, 0.16, dir > 0 ? 0.25 : -0.25, 0.28, sd * (ow + 0.06), 'z', 10);
    }, gInner);
    const gOuter = new THREE.Group();
    gOuter.position.set(dir * pLen, 0.52, 0);
    tpl(`cargo-fold-out|${pLen.toFixed(2)}|${ow.toFixed(2)}|${dir}`, (P) => {
      const x0 = dir > 0 ? 0.04 : -pLen + 0.04;
      const x1 = dir > 0 ? pLen - 0.04 : -0.04;
      P.ext(hatchMat, x0, x1, -0.52, -0.02, -ow, ow, 0.14);
      for (const hz of [-ow * 0.62, 0, ow * 0.62]) P.ext(hingeMat, -0.18, 0.18, -0.06, 0.12, hz - 0.15, hz + 0.15, 0.03);
    }, gOuter);
    gInner.add(gOuter);
    group.add(gInner);
    folds.push({dir, gInner, gOuter});
  };
  makeFoldPair(oa, 1);
  makeFoldPair(ob, -1);

  const setOpen = (v) => {
    const t = clamp(v, 0, 1);
    for (const {dir, gInner, gOuter} of folds) {
      gInner.rotation.z = dir * 1.48 * t;
      gOuter.rotation.z = -dir * 3.04 * t;
    }
  };
  setOpen(open);
  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'generalCargo', hull: H, setOpen};
}
