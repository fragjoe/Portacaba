// Breakbulk open storage yard for Pier C: individual movable bays of hollow steel coils (B-01..B-03),
// layered steel plates (B-04..B-05), hollow pipe bundles (B-06), and structural H-beams (B-07).
// No ground pads/markings; each stack/rack is its own Group backed by shared tpl() geometry.
// @scale real (metres), y = 0.
import * as THREE from 'three';
import {PORT, toyMat} from '../../core/style.js';
import {tpl, mats, rb} from '../../core/parts.js';

const PI = Math.PI;

const PAL = {
  dunnage: '#7c5b3b', // structure: hardwood timber dunnage & chocks
  coilA: '#4b535e', // structure: hot-rolled steel coil dark
  coilB: '#5c6673', // structure: hot-rolled steel coil mid
  plateA: '#464e58', // structure: mill-scale steel plate
  plateB: '#3b414a', // structure: charcoal steel plate
  plateOx: '#685247', // structure: weathered oxide steel plate
  pipe: '#77818d', // structure: structural steel pipe
  pipeRim: '#9aa4b0', // structure: beveled pipe end rim
  beam: '#505a67', // structure: structural H-beam steel
  stanchion: '#343c47', // structure: pipe/beam rack stanchion
  capYellow: PORT.signal.work, // signal: stanchion safety top cap
  band: '#1e2229', // structure: steel strapping band
  tag: '#e8ecf2', // signal: coil shipping label tag
  capBlue: '#3566a8', // livery: protective pipe end-cap
};

const paint = (c, r = 0.58, m = 0.2) => toyMat(c, {rough: r, metal: m});

function makeHollowCoilGeo(rOut, rIn, width) {
  const s = new THREE.Shape();
  s.absarc(0, 0, rOut, 0, PI * 2, false);
  const h = new THREE.Path();
  h.absarc(0, 0, rIn, 0, PI * 2, true);
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
    curveSegments: 20,
  });
  g.translate(0, 0, -width * 0.5);
  return g;
}

function makeChockGeo(w, h, len) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(w, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: len, bevelEnabled: false});
  g.translate(0, 0, -len * 0.5);
  return g;
}

function makeHBeamGeo(h, w, tf, tw, length) {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const htw = tw * 0.5;
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, -hh + tf);
  s.lineTo(htw, -hh + tf);
  s.lineTo(htw, hh - tf);
  s.lineTo(hw, hh - tf);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.lineTo(-hw, hh - tf);
  s.lineTo(-htw, hh - tf);
  s.lineTo(-htw, -hh + tf);
  s.lineTo(-hw, -hh + tf);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: length, bevelEnabled: false});
  g.translate(0, 0, -length * 0.5);
  g.rotateY(PI * 0.5);
  return g;
}

export function buildToyCoilStack() {
  const group = new THREE.Group();
  tpl('pierc-coil-bay', (P) => {
    const dunnageMat = paint(PAL.dunnage, 0.86, 0);
    const coilMatA = paint(PAL.coilA, 0.46, 0.45);
    const coilMatB = paint(PAL.coilB, 0.46, 0.45);
    const bandMat = paint(PAL.band, 0.55, 0.3);
    const tagMat = paint(PAL.tag, 0.6, 0);

    const r = 0.85;
    const w = 1.5;
    const xStep = 2.05;
    const yBase = 0.15;
    const dy = Math.sqrt(Math.max(0.2, (2 * r) ** 2 - (xStep * 0.5) ** 2));
    const baseCount = 5;
    const x0 = -((baseCount - 1) * xStep) * 0.5;
    const chockL = makeChockGeo(0.45, 0.32, w * 0.88);

    for (const dz of [-0.45, 0.45]) {
      P.add(dunnageMat, rb(baseCount * xStep + 0.9, 0.15, 0.18, 0.02), 0, 0.075, dz);
    }
    P.add(dunnageMat, chockL, x0 - r - 0.32, 0.15, 0, 0, PI, 0);
    P.add(dunnageMat, chockL, x0 + (baseCount - 1) * xStep + r + 0.32, 0.15, 0);

    for (let tier = 0; tier < 3; tier++) {
      const count = baseCount - tier;
      const sc = 1 - tier * 0.05;
      const sw = 1 - tier * 0.04;
      const rTier = r * sc;
      const wTier = w * sw;
      const cy = yBase + r + tier * dy;
      const geo = makeHollowCoilGeo(rTier, 0.305 * sc, wTier);
      for (let i = 0; i < count; i++) {
        const cx = x0 + (i + tier * 0.5) * xStep;
        const mat = (tier + i) % 3 === 0 ? coilMatB : coilMatA;
        P.add(mat, geo, cx, cy, 0);
        P.cyl(bandMat, rTier + 0.025, rTier + 0.025, 0.07, cx, cy, 0, 'z', 18);
        for (const ang of [0, PI * 0.5]) {
          P.add(bandMat, rb(0.05, rTier - 0.28, wTier + 0.08, 0.01),
            cx + Math.cos(ang) * (rTier * 0.64), cy + Math.sin(ang) * (rTier * 0.64), 0, 0, 0, ang - PI * 0.5);
        }
        if ((i + tier) % 2 === 0) {
          P.add(tagMat, rb(0.18, 0.13, 0.02, 0.005), cx + rTier * 0.52, cy + rTier * 0.32, wTier * 0.5 + 0.025);
        }
      }
    }
  }, group);
  return {group};
}

export function buildToyPlateStack() {
  const group = new THREE.Group();
  tpl('pierc-plate-bay', (P) => {
    const dunnageMat = paint(PAL.dunnage, 0.86, 0);
    const plateA = paint(PAL.plateA, 0.52, 0.36);
    const plateB = paint(PAL.plateB, 0.52, 0.36);
    const oxMat = paint(PAL.plateOx, 0.66, 0.22);
    const bandMat = paint(PAL.band, 0.55, 0.3);
    const tagMat = paint(PAL.tag, 0.6, 0);

    const pLen = 10.5;
    const pWid = 3.2;
    const sheetH = 0.095;
    const sheetGap = 0.016;
    const sheetsPerPack = 4;
    const packDun = 0.20;
    const packH = sheetsPerPack * sheetH + (sheetsPerPack - 1) * sheetGap;

    for (let pack = 0; pack < 4; pack++) {
      const yPack = pack * (packDun + packH);
      for (const dx of [-3.6, 0, 3.6]) {
        P.add(dunnageMat, rb(0.24, packDun, pWid + 0.26, 0.02), dx, yPack + packDun * 0.5, 0);
      }
      const ySheets = yPack + packDun;
      for (let s = 0; s < sheetsPerPack; s++) {
        const sy = ySheets + s * (sheetH + sheetGap) + sheetH * 0.5;
        const xOff = ((s + pack) % 3 - 1) * 0.035;
        const mat = (pack + s) % 5 === 0 ? oxMat : (s % 2 === 0 ? plateA : plateB);
        P.add(mat, rb(pLen, sheetH, pWid, 0.015), xOff, sy, 0);
      }
      for (const dx of [-3.6, 3.6]) {
        P.add(bandMat, rb(0.08, packH + 0.03, pWid + 0.05, 0.01), dx, ySheets + packH * 0.5, 0);
      }
      P.add(tagMat, rb(0.02, 0.14, 0.42, 0.005), pLen * 0.5 + 0.04, ySheets + packH * 0.65, 0);
    }
  }, group);
  return {group};
}

export function buildToyPipeRack({blueCaps = false} = {}) {
  const group = new THREE.Group();
  tpl(`pierc-pipe-bay|${blueCaps ? 1 : 0}`, (P) => {
    const M = mats();
    const dunnageMat = paint(PAL.dunnage, 0.86, 0);
    const pipeMat = paint(PAL.pipe, 0.44, 0.46);
    const rimMat = paint(PAL.pipeRim, 0.35, 0.55);
    const capMat = paint(PAL.capBlue, 0.5, 0.05);
    const stanchionMat = paint(PAL.stanchion, 0.58, 0.3);
    const capYellow = paint(PAL.capYellow, 0.52, 0);
    const bandMat = paint(PAL.band, 0.55, 0.3);

    const pLen = 11.4;
    const r = 0.24;
    const rackPipesH = r * 2 + 2 * (r * 1.76);
    const dunH = 0.18;
    const rackPitch = dunH + rackPipesH + 0.08;
    const totalH = 4 * rackPitch + 0.35;

    for (const dx of [-3.8, 3.8]) {
      for (const dz of [-1.55, 1.55]) {
        P.add(stanchionMat, rb(0.38, 0.08, 0.38, 0.01), dx, 0.04, dz);
        P.add(stanchionMat, rb(0.18, totalH, 0.18, 0.02), dx, totalH * 0.5, dz);
        P.add(capYellow, rb(0.21, 0.14, 0.21, 0.02), dx, totalH + 0.04, dz);
      }
    }
    for (let tier = 0; tier < 4; tier++) {
      const yBase = tier * rackPitch;
      for (const dx of [-3.8, 3.8]) {
        P.add(dunnageMat, rb(0.24, dunH, 3.3, 0.02), dx, yBase + dunH * 0.5, 0);
      }
      const useBlue = blueCaps ? tier % 2 === 0 : tier % 2 === 1;
      for (let row = 0; row < 3; row++) {
        const count = 5 - (row % 2);
        const y = yBase + dunH + r + row * (r * 1.76);
        for (let i = 0; i < count; i++) {
          const pz = (i - (count - 1) * 0.5) * (r * 2.08);
          P.cyl(pipeMat, r, r, pLen, 0, y, pz, 'x', 12);
          if (useBlue) {
            P.cyl(capMat, r + 0.01, r + 0.01, 0.16, -pLen * 0.5 - 0.04, y, pz, 'x', 12);
            P.cyl(capMat, r + 0.01, r + 0.01, 0.16, pLen * 0.5 + 0.04, y, pz, 'x', 12);
          } else {
            P.cyl(rimMat, r + 0.005, r + 0.005, 0.08, -pLen * 0.5 + 0.02, y, pz, 'x', 12);
            P.cyl(rimMat, r + 0.005, r + 0.005, 0.08, pLen * 0.5 - 0.02, y, pz, 'x', 12);
            P.cyl(M.ink, 0.18, 0.18, pLen + 0.06, 0, y, pz, 'x', 10);
          }
        }
      }
      for (const dx of [-3.2, 3.2]) {
        P.add(bandMat, rb(0.1, rackPipesH + 0.04, 2.75, 0.02), dx, yBase + dunH + rackPipesH * 0.5, 0);
      }
    }
  }, group);
  return {group};
}

export function buildToyHBeamRack() {
  const group = new THREE.Group();
  tpl('pierc-hbeam-bay', (P) => {
    const dunnageMat = paint(PAL.dunnage, 0.86, 0);
    const beamMat = paint(PAL.beam, 0.48, 0.42);
    const stanchionMat = paint(PAL.stanchion, 0.58, 0.3);
    const capYellow = paint(PAL.capYellow, 0.52, 0);
    const bandMat = paint(PAL.band, 0.55, 0.3);

    const bLen = 11.4;
    const bh = 0.42;
    const bw = 0.32;
    const dunH = 0.18;
    const beamGeo = makeHBeamGeo(bh, bw, 0.045, 0.036, bLen);
    const layerPitch = dunH + bh + 0.04;
    const totalH = 4 * (layerPitch * 2) + 0.35;

    for (const dx of [-3.8, 3.8]) {
      for (const dz of [-1.45, 1.45]) {
        P.add(stanchionMat, rb(0.38, 0.08, 0.38, 0.01), dx, 0.04, dz);
        P.add(stanchionMat, rb(0.18, totalH, 0.18, 0.02), dx, totalH * 0.5, dz);
        P.add(capYellow, rb(0.21, 0.14, 0.21, 0.02), dx, totalH + 0.04, dz);
      }
    }
    for (let pack = 0; pack < 4; pack++) {
      const yPack = pack * (layerPitch * 2);
      for (let sub = 0; sub < 2; sub++) {
        const ySub = yPack + sub * layerPitch;
        for (const dx of [-3.8, 0, 3.8]) {
          P.add(dunnageMat, rb(0.22, dunH, 2.6, 0.02), dx, ySub + dunH * 0.5, 0);
        }
        for (let i = 0; i < 6; i++) {
          const bz = (i - 2.5) * (bw + 0.08);
          P.add(beamMat, beamGeo, 0, ySub + dunH + bh * 0.5, bz);
        }
      }
      for (const dx of [-3.2, 3.2]) {
        P.add(bandMat, rb(0.1, layerPitch * 2 - 0.06, 2.55, 0.02), dx, yPack + layerPitch, 0);
      }
    }
  }, group);
  return {group};
}

/**
 * 7-row breakbulk steel open storage yard (each rack/stack is an individual movable Group, no ground markings).
 * @scale real
 * @returns {{group: THREE.Group, items: Array<{name: string, group: THREE.Group, x: number, z: number}>, rows: number, length: number, width: number}}
 */
export function buildToyPierCOpenStorage({rows = 7, rowLength = 110, rowWidth = 12, aisle = 12} = {}) {
  const group = new THREE.Group();
  const pitch = rowWidth + aisle;
  const totalW = (rows - 1) * pitch + rowWidth;
  const items = [];

  for (let i = 0; i < rows; i++) {
    const zc = (i - (rows - 1) * 0.5) * pitch;
    let idx = 1;
    for (const lz of [-2.6, 2.6]) {
      for (const bx of [-22, 22]) {
        let bay;
        let kind;
        if (i < 3) {
          bay = buildToyCoilStack().group;
          kind = 'Coil';
        } else if (i < 5) {
          bay = buildToyPlateStack().group;
          kind = 'Plate';
        } else if (i === 5) {
          bay = buildToyPipeRack({blueCaps: idx % 2 === 0}).group;
          kind = 'Pipe';
        } else {
          bay = buildToyHBeamRack().group;
          kind = 'HBeam';
        }
        const z = zc + lz;
        bay.position.set(bx, 0, z);
        group.add(bay);
        items.push({name: `B0${i + 1}-${idx} (${kind})`, group: bay, x: bx, z});
        idx++;
      }
    }
  }

  return {group, items, rows, length: rowLength, width: totalW};
}
