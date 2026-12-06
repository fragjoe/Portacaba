// Clean dry-bulk (alumina/cement pneumatic silo) and General Cargo / MPT infrastructure (HMC, transit shed).
// @scale real (metres), origin at ground/quay level (y = 0).
import * as THREE from 'three';
import {TOY, PORT, toyMat} from '../../core/style.js';
import {HUMAN} from '../../core/scale.js';
import {tpl, mats, rb, cylG, canvasTex, decalMat, textTex} from '../../core/parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});

const PAL = {
  silo: '#d4d9e2', // structure: closed alumina/cement silos
  siloDome: '#b8c2d0', // structure: silo roof dome
  siloBand: '#2b5c8f', // livery: upper silo identification band
  steel: PORT.structure.steelMid, // structure: piping, trusses, outriggers
  pipe: '#8fa3b8', // structure: pneumatic feed & riser pipes
  blower: '#355c7d', // structure: booster blower house & surge bin
  hopper: '#4a6b82', // structure: closed receiving hopper cone
  hmc: '#d6a22c', // signal: Mobile Harbour Crane yellow
  hmcBase: '#2d3b55', // structure: chassis/portal
  shedWall: '#dcdad2', // structure: transit shed walls
  shedRoof: '#2f486d', // structure: transit shed roof
  door: '#5a6372', // structure: roll-up doors
};

/**
 * Closed pneumatic silo battery + booster blower house + closed hopper for alumina/cement (zero stockpile).
 * @scale real
 * @returns {{group: THREE.Group, silos: number, radius: number, height: number}}
 */
export function buildToyPneumaticSilo({silos = 3, radius = 9, height = 30} = {}) {
  const group = new THREE.Group();
  const spacing = radius * 2.4;

  tpl(`pneumatic-silo|${silos}|${radius}|${height}`, (P) => {
    const siloMat = paint(PAL.silo, 0.5);
    const siloDomeMat = paint(PAL.siloDome, 0.52);
    const siloBandMat = paint(PAL.siloBand, 0.48);
    const steel = paint(PAL.steel, 0.6);
    const dark = toyMat(PORT.structure.steelDark, {paint: true, rough: 0.65});
    const safety = paint(PORT.signal.work, 0.5);
    const pipe = paint(PAL.pipe, 0.45);
    const blower = paint(PAL.blower, 0.52);
    const hopper = paint(PAL.hopper, 0.52);
    const concrete = toyMat(PORT.ground.concrete, {rough: 0.9});

    for (let i = 0; i < silos; i++) {
      const z = (i - (silos - 1) * 0.5) * spacing;
      // Concrete foundation plinth + steel skirt
      P.cyl(concrete, radius + 0.45, radius + 0.45, 1.0, 0, 0.5, z, 'y', 24);
      P.cyl(siloMat, radius, radius, height - 0.8, 0, height * 0.5 + 0.4, z, 'y', 24);
      // Horizontal wind-girder stiffener rings every 6.5 m
      for (let ry = 6.5; ry < height - 1; ry += 6.5) {
        P.cyl(steel, radius + 0.16, radius + 0.16, 0.28, 0, ry, z, 'y', 24);
      }
      // Roof dome + top collar + livery band + bin-vent dust collector + explosion vents on each silo
      P.cyl(siloBandMat, radius + 0.04, radius + 0.04, 2.2, 0, height - 3.6, z, 'y', 24);
      P.add(siloDomeMat, new THREE.SphereGeometry(radius, 20, 8, 0, PI * 2, 0, PI * 0.5), 0, height, z, 0, 0, 0, 1, 0.38, 1);
      P.cyl(steel, radius + 0.25, radius + 0.25, 0.7, 0, height - 0.35, z, 'y', 24);
      P.cyl(dark, 0.75, 0.75, 1.3, 2.6, height + 1.9, z, 'y', 12); // bin-vent dust collector clear of bridge
      for (const ex of [-2.4, 2.4]) {
        P.cyl(safety, 0.55, 0.55, 0.14, ex, height + 1.55, z + 1.8, 'y', 10); // explosion relief vent
        P.cyl(dark, 0.45, 0.45, 0.18, ex, height + 1.58, z + 1.8, 'y', 10);
      }
      // Diverter valve housing under overhead bridge
      P.add(dark, rb(1.4, 1.1, 1.4, 0.06), 0, height + 1.85, z);
      // Base reclaim discharge gate housing
      P.add(dark, rb(1.8, 0.9, 1.8, 0.04), 0, 0.45, z);
    }
    const span = (silos - 1) * spacing + 4;
    const brY = height + 2.4;
    // 1. Ground-level enclosed Reclaim Conveyor (seated flush on y = 0, larger capacity: r = 0.95 m, w = 2.1 m)
    const recZ1 = span / 2 + 10;
    const recLen = span + 10;
    P.add(steel, rb(2.1, 0.65, recLen, 0.04), 0, 0.325, 5);
    P.cyl(dark, 0.95, 0.95, recLen, 0, 1.0, 5, 'z', 12);
    // 2. Drive-through Truck Load-out Bay (clear 5.2 m height x 5.4 m width; surge bin seated on 4 columns, vertical chute)
    const loZ = recZ1 + 3.5;
    for (const sx of [-3.0, 3.0]) {
      for (const sz of [-2.2, 2.2]) P.bar(steel, [sx, 0, loZ + sz], [sx, 10.6, loZ + sz], 0.34);
    }
    P.add(steel, rb(6.4, 0.55, 4.8, 0.06), 0, 7.2, loZ); // structural support deck under surge bin
    P.add(steel, rb(6.4, 0.5, 4.8, 0.06), 0, 10.6, loZ);
    P.add(blower, rb(4.6, 3.2, 3.8, 0.12), 0, 9.0, loZ); // overhead surge bin centered directly over truck lane
    P.add(dark, rb(1.8, 0.8, 1.8, 0.04), 0, 6.6, loZ); // vertical discharge gate
    P.cyl(steel, 0.38, 0.38, 1.0, 0, 5.75, loZ, 'y', 12); // continuous inner chute sleeve
    for (let k = 0; k < 3; k++) P.cyl(dark, 0.58 - k * 0.05, 0.62 - k * 0.05, 0.32, 0, 5.95 - k * 0.24, loZ, 'y', 12); // overlapping bellows rings (>= 5.2 m)
    P.bar(steel, [0, 1.05, recZ1 - 2], [0, 9.6, loZ - 1.8], 0.85); // inclined reclaim feed into top of surge bin
    // 3. Caged worker access ladder (0.30 m HUMAN.RUNG, 3 vertical spine bars, rest platforms every 8 m)
    const ladX = -radius - 3.3, ladZ = 1.2;
    for (const dz of [-0.24, 0.24]) P.bar(dark, [ladX, 0, ladZ + dz], [ladX, brY + HUMAN.RAIL, ladZ + dz], 0.04);
    for (let ly = 0.3; ly <= brY; ly += HUMAN.RUNG) P.bar(safety, [ladX, ly, ladZ - 0.24], [ladX, ly, ladZ + 0.24], 0.03);
    const cageStartY = 2.6;
    for (let ly = cageStartY; ly <= brY; ly += 2.2) {
      P.bar(dark, [ladX - 0.7, ly, ladZ - 0.38], [ladX, ly, ladZ - 0.38], 0.03);
      P.bar(dark, [ladX - 0.7, ly, ladZ + 0.38], [ladX, ly, ladZ + 0.38], 0.03);
      P.bar(dark, [ladX - 0.7, ly, ladZ - 0.38], [ladX - 0.7, ly, ladZ + 0.38], 0.03);
    }
    for (const oz of [-0.38, 0, 0.38]) P.bar(dark, [ladX - 0.7, cageStartY, ladZ + oz], [ladX - 0.7, brY, ladZ + oz], 0.028); // 3 vertical spine bars
    for (const ry of [10.0, 18.0, 26.0]) {
      if (ry < brY - 2) {
        P.add(steel, rb(1.2, 0.16, 1.2, 0.02), ladX - 0.4, ry, ladZ);
        P.bar(safety, [ladX - 1.0, ry + HUMAN.RAIL, ladZ - 0.6], [ladX - 1.0, ry + HUMAN.RAIL, ladZ + 0.6], 0.03);
      }
    }
    P.add(steel, rb(Math.abs(ladX) + 0.4, 0.22, 1.2, 0.03), ladX * 0.5, brY, ladZ); // top bridge landing
    // Overhead pneumatic bridge: truss catwalk + yellow handrails (top, mid-rail, toe-board) + twin feed pipes
    P.add(steel, rb(2.4, 0.28, span, 0.04), 0, brY, 0);
    for (const sx of [-1.15, 1.15]) {
      P.bar(safety, [sx, brY + HUMAN.RAIL, -span / 2], [sx, brY + HUMAN.RAIL, span / 2], 0.04); // top rail
      P.bar(safety, [sx, brY + HUMAN.RAIL * 0.52, -span / 2], [sx, brY + HUMAN.RAIL * 0.52, span / 2], 0.03); // mid-rail
      P.add(safety, rb(0.05, 0.2, span, 0.01), sx, brY + 0.22, 0); // toe-board
      for (let bz = -span / 2; bz <= span / 2; bz += 2.5) {
        P.bar(safety, [sx, brY, bz], [sx, brY + HUMAN.RAIL, bz], 0.04);
      }
    }
    for (const px of [-0.45, 0.45]) {
      P.cyl(pipe, 0.24, 0.24, span - 1, px, brY + 0.45, 0, 'z', 10);
      for (const sz of [-1, 1]) P.cyl(steel, 0.32, 0.32, 0.12, px, brY + 0.45, sz * (span * 0.5 - 0.5), 'z', 10); // flange end-caps
    }
    // Vertical riser pipe + flange rings + elbow routed UNDERNEATH bridge deck (clear of yellow handrail)
    const rx = -radius - 2.2;
    P.cyl(pipe, 0.42, 0.42, height + 1.5, rx, (height + 3.5) * 0.5, 0, 'y', 12);
    for (let fy = 4; fy < height + 2; fy += 5.5) P.cyl(steel, 0.56, 0.56, 0.16, rx, fy, 0, 'y', 12);
    P.bar(pipe, [rx, brY - 0.45, 0], [0, brY - 0.45, 0], 0.42, 0); // under-bridge elbow
    P.add(dark, rb(1.4, 0.9, 1.2, 0.04), 0, brY + 0.35, 0); // manifold splitter box
    P.bar(steel, [rx, height * 0.5, 0], [-radius, height * 0.5, 0], 0.22, 0); // mid pipe brace to silo
    // Booster blower & compressor house (plinth, dark roof cap, exhaust silencers, louvers, man-door)
    const bx = -radius - 8;
    P.add(concrete, rb(11.4, 0.4, 9.4, 0.04), bx, 0.2, 0);
    P.add(blower, rb(11, 4.4, 9, 0.16), bx, 2.5, 0);
    P.add(dark, rb(11.4, 0.35, 9.4, 0.06), bx, 4.8, 0);
    for (const sz of [-2.2, 2.2]) P.cyl(steel, 0.55, 0.55, 1.6, bx - 2.5, 5.6, sz, 'y', 12); // intake silencers
    P.add(dark, rb(0.1, 1.6, 3.2, 0.02), bx, 2.8, 4.52); // louver grille
    P.add(dark, rb(1.0, 2.1, 0.1, 0.02), bx + 3.2, 1.45, 4.52); // man-door
    P.bar(pipe, [rx, 2.2, 0], [bx + 5.2, 2.2, 0], 0.42, 0); // pipe into blower house
    // Closed receiving hopper (4 legs, top shroud above cone, rotary airlock, feed pipe to blower house)
    const hx = -radius - 16;
    P.add(concrete, rb(5.8, 0.3, 5.8, 0.04), hx, 0.15, 0);
    for (const lx of [-2.2, 2.2]) for (const lz of [-2.2, 2.2]) P.bar(steel, [hx + lx, 0.3, lz], [hx + lx * 0.85, 3.8, lz * 0.85], 0.22, 0);
    P.cyl(hopper, 2.6, 0.9, 3.0, hx, 3.6, 0, 'y', 4, PI / 4);
    P.add(dark, rb(4.6, 1.0, 4.6, 0.04), hx, 5.6, 0); // top dust shroud cleanly above cone
    P.cyl(dark, 0.65, 0.65, 1.1, hx, 1.85, 0, 'x', 12); // rotary airlock feeder
    P.bar(pipe, [hx + 0.5, 1.85, 0], [bx - 5.2, 1.85, 0], 0.36, 0); // feed pipe to blower house
  }, group);

  return {group, silos, radius, height};
}

export {buildToyMobileHarborCrane as buildToyHMC} from './mobile-harbor-crane.js';

function shutterTex() {
  return canvasTex('shed-shutter', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#5a6372';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y + 2, w, 1);
    }
  }, {repeat: [1, 2]});
}

function roofSeamTex() {
  return canvasTex('shed-roof-seam', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = PAL.shedRoof;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 2, 0, 1, h);
    }
  }, {repeat: [12, 4]});
}

function louverTex() {
  return canvasTex('shed-louver', 128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#4a5464';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8b95a6';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    for (let y = 10; y < h - 6; y += 9) {
      ctx.fillStyle = '#252b34';
      ctx.fillRect(6, y, w - 12, 4);
      ctx.fillStyle = '#6b7585';
      ctx.fillRect(6, y + 4, w - 12, 1.5);
    }
  });
}

function skylightTex() {
  return canvasTex('shed-skylight', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#9ecae6';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 12) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x, 0, 4, h);
      ctx.fillStyle = 'rgba(25,55,85,0.18)';
      ctx.fillRect(x + 4, 0, 2, h);
    }
  }, {repeat: [2, 1]});
}

function makeGableFillGeo(width, rise, len) {
  const hw = width * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(0, rise);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: len, bevelEnabled: false});
  g.translate(0, 0, -len * 0.5);
  g.rotateY(PI * 0.5); // extrude along X
  return g;
}

/**
 * High-bay multipurpose transit shed with 15 m eave, pitched gable roof, ridge vent monitor,
 * 1 center row of spinning turbine ventilators, framed transparent skylights, gutters & downspouts,
 * door canopies, rolling shutters, man-doors, louvers, lights, and bollards.
 * @scale real
 * @returns {{group: THREE.Group, length: number, width: number, height: number, setDoorOpen: (t: number) => void, tick: (t: number) => void}}
 */
export function buildToyTransitShed({length = 100, width = 40, height = 15, doorOpen = 0} = {}) {
  const group = new THREE.Group();
  const shutterMat = new THREE.MeshStandardMaterial({map: shutterTex(), roughness: 0.56, metalness: 0.28});
  const roofSeamMat = new THREE.MeshStandardMaterial({map: roofSeamTex(), roughness: 0.54, metalness: 0.22});
  const louverMat = new THREE.MeshStandardMaterial({map: louverTex(), roughness: 0.52, metalness: 0.3});
  const skylightMat = new THREE.MeshStandardMaterial({
    map: skylightTex(),
    color: '#d9effc',
    emissive: '#7db7db',
    emissiveIntensity: 0.12,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.62,
  });
  const doorLeaves = [];
  const turbines = [];
  const doorH = 5.7;
  const doorXs = Array.from({length: 4}, (_, i) => ((i - 1.5) / 4) * length * 0.84);
  const ridgeRise = Math.max(2.6, width * 0.085);
  const overhangZ = 1.5;
  const overhangX = 1.4;
  const ridgeY = height + ridgeRise + 0.22;

  tpl(`transit-shed-v6|${length}|${width}|${height}`, (P) => {
    const M = mats();
    const wall = paint(PAL.shedWall, 0.62);
    const roof = paint(PAL.shedRoof, 0.55);
    const steel = paint(PAL.steel, 0.58);
    const dark = paint('#363d48', 0.62);
    const alu = toyMat('#cfd6e3', {rough: 0.34, metal: 0.52});
    const bollard = paint(PORT.signal.work, 0.52);
    const skyRecess = paint('#1b2636', 0.85);
    const lampGlow = new THREE.MeshStandardMaterial({
      color: '#fff2c2', emissive: '#ffdf85', emissiveIntensity: 0.8, roughness: 0.35,
    });

    // Concrete plinth skirt (y = 0..0.32) + tall main wall body socketed inside plinth
    P.add(paint('#b5b3ac', 0.88), rb(length + 0.8, 0.32, width + 0.8, 0.06), 0, 0.16, 0);
    P.add(wall, rb(length, height - 0.16, width, 0.25), 0, 0.2 + (height - 0.16) * 0.5, 0);

    // Triangular gable end-wall fill under pitched roof
    P.add(wall, makeGableFillGeo(width - 0.3, ridgeRise, length - 0.3), 0, height - 0.1, 0);

    // Symmetrical pitched gable roof slopes with overhang
    const ang = Math.atan2(ridgeRise, width * 0.5);
    const halfSpan = width * 0.5 + overhangZ;
    const slopeLen = halfSpan / Math.cos(ang) + 0.25;
    const midY = height + (ridgeRise - overhangZ * Math.tan(ang)) * 0.5 + 0.25;
    const roofYAtZ = (absZ) => height + ridgeRise - absZ * Math.tan(ang) + 0.35;

    for (const sd of [-1, 1]) {
      P.add(roofSeamMat, rb(length + overhangX * 2, 0.42, slopeLen, 0.06),
        0, midY, sd * (halfSpan * 0.5), sd * ang, 0, 0);
      // Eave fascia & rainwater gutter
      P.add(dark, rb(length + overhangX * 2, 0.38, 0.36, 0.04),
        0, height - overhangZ * Math.tan(ang) + 0.12, sd * (width * 0.5 + overhangZ - 0.15));
      // Gable end bargeboard trim at front & back
      for (const sx of [-1, 1]) {
        P.add(dark, rb(0.32, 0.46, slopeLen, 0.04),
          sx * (length * 0.5 + overhangX - 0.12), midY, sd * (halfSpan * 0.5), sd * ang, 0, 0);
      }

      // Framed, recessed translucent daylight skylight panels along both roof slopes
      const skyZ = width * 0.27;
      const skyW = 6.6;
      const skyD = 4.2;
      const nX = new THREE.Vector3(0, Math.cos(ang), sd * Math.sin(ang));
      for (let x = -length * 0.36; x <= length * 0.36 + 0.1; x += 16) {
        const basePt = new THREE.Vector3(x, roofYAtZ(skyZ) + 0.08, sd * skyZ);
        // Dark interior recess backing
        const rec = basePt.clone().addScaledVector(nX, 0.02);
        P.add(skyRecess, rb(skyW - 0.28, 0.06, skyD - 0.28, 0.01), rec.x, rec.y, rec.z, sd * ang, 0, 0);
        // Semi-transparent corrugated panel above recess
        const pan = basePt.clone().addScaledVector(nX, 0.09);
        P.add(skylightMat, rb(skyW - 0.34, 0.04, skyD - 0.34, 0.01), pan.x, pan.y, pan.z, sd * ang, 0, 0);
        // Perimeter flashing curb / list frame (4 sides)
        const frm = basePt.clone().addScaledVector(nX, 0.11);
        const zVec = new THREE.Vector3(0, -sd * Math.sin(ang), Math.cos(ang));
        for (const sx of [-1, 1]) {
          P.add(dark, rb(0.24, 0.16, skyD, 0.02),
            frm.x + sx * (skyW * 0.5 - 0.12), frm.y, frm.z, sd * ang, 0, 0);
        }
        for (const sz of [-1, 1]) {
          const edge = frm.clone().addScaledVector(zVec, sz * (skyD * 0.5 - 0.12));
          P.add(dark, rb(skyW, 0.16, 0.24, 0.02), edge.x, edge.y, edge.z, sd * ang, 0, 0);
        }
      }
    }

    // Downspouts at both end corners and exact midpoints between the 4 rolling doors
    const downspoutXs = [-length * 0.48, length * 0.48];
    for (let i = 0; i < doorXs.length - 1; i++) downspoutXs.push((doorXs[i] + doorXs[i + 1]) * 0.5);
    for (const sd of [-1, 1]) {
      for (const x of downspoutXs) {
        P.cyl(dark, 0.11, 0.11, height - 0.3, x, (height - 0.3) * 0.5 + 0.2, sd * (width * 0.5 + 0.14), 'y', 10);
      }
    }

    // Ridge cap + pitched ridge vent monitor socketed cleanly into main roof slopes (zero floating edges)
    P.add(roof, rb(length + overhangX * 2, 0.45, 1.4, 0.08), 0, ridgeY, 0);
    const monW = 5.2;
    const monLen = length * 0.84;
    const monBaseY = ridgeY - 0.55; // deeply socketed below sloped roof at z = +-2.6 m
    const monTopY = ridgeY + 1.15;
    const monH = monTopY - monBaseY;
    const monRise = 0.52;
    const monAng = Math.atan2(monRise, monW * 0.5);
    const monSlopeLen = (monW * 0.5 + 0.45) / Math.cos(monAng);
    P.add(roof, rb(monLen, monH, monW, 0.08), 0, monBaseY + monH * 0.5, 0);
    P.add(roof, makeGableFillGeo(monW - 0.12, monRise, monLen - 0.12), 0, monTopY - 0.06, 0);
    for (const sd of [-1, 1]) {
      // Side ventilation louvers sitting above the main roof slope
      P.add(dark, rb(monLen - 1.2, 0.46, 0.16, 0.02), 0, ridgeY + 0.62, sd * (monW * 0.5 + 0.02));
      // Pitched monitor roof slopes
      P.add(roof, rb(monLen + 0.8, 0.24, monSlopeLen, 0.04),
        0, monTopY + monRise * 0.5 - 0.04, sd * (monW * 0.25 + 0.15), sd * monAng, 0, 0);
    }
    // Flat ridge saddle along monitor peak for turbine ventilator curbs
    P.add(roof, rb(monLen + 0.8, 0.22, 1.65, 0.04), 0, monTopY + monRise - 0.02, 0);
    for (let x = -length * 0.38; x <= length * 0.38 + 0.1; x += 14) {
      P.add(dark, rb(1.45, 0.28, 1.45, 0.04), x, monTopY + monRise + 0.16, 0);
      P.cyl(alu, 0.46, 0.46, 0.42, x, monTopY + monRise + 0.48, 0, 'y', 16);
    }
    for (const sx of [-1, 1]) {
      const lx = sx * (length * 0.46);
      P.add(dark, rb(0.32, 0.12, 0.32, 0.02), lx, ridgeY + 0.24, 0);
      P.cyl(alu, 0.06, 0.04, 2.4, lx, ridgeY + 1.4, 0, 'y', 8);
      P.cyl(bollard, 0.08, 0.02, 0.25, lx, ridgeY + 2.65, 0, 'y', 8);
    }

    // Upper ventilation louver vents aligned over each door bay (clear of downspouts)
    for (const sd of [-1, 1]) {
      for (const x of doorXs) {
        P.add(louverMat, rb(5.6, 1.05, 0.14, 0.02), x, height - 2.0, sd * (width * 0.5 + 0.02));
      }
    }

    // Cargo doors along both long sides: clean sill (y = 0.34), frame, dark recess, roller hood, canopy, lamp, bollards
    for (const x of doorXs) {
      for (const sd of [-1, 1]) {
        const wz = sd * (width * 0.5);
        // Dark interior recess (wz + sd*0.02..0.06) cleanly behind shutter (wz + sd*0.12)
        P.add(M.ink, rb(6.16, doorH, 0.06, 0.01), x, 0.34 + doorH * 0.5, wz + sd * 0.03);
        P.add(dark, rb(6.8, 0.32, 0.28, 0.04), x, 0.34 + doorH + 0.14, wz + sd * 0.12);
        for (const sx of [-3.25, 3.25]) {
          P.add(dark, rb(0.32, doorH + 0.2, 0.28, 0.04), x + sx, 0.34 + doorH * 0.5, wz + sd * 0.12);
        }
        // Shutter roller hood + angled rain canopy + wall-pack light
        P.add(steel, rb(6.8, 0.72, 0.65, 0.08), x, 0.34 + doorH + 0.52, wz + sd * 0.30);
        P.add(roof, rb(7.4, 0.22, 2.1, 0.04), x, 0.34 + doorH + 0.92, wz + sd * 1.08, sd * 0.12, 0, 0);
        P.add(dark, rb(0.6, 0.28, 0.32, 0.03), x, 0.34 + doorH + 1.35, wz + sd * 0.18);
        P.add(lampGlow, rb(0.46, 0.14, 0.2, 0.02), x, 0.34 + doorH + 1.24, wz + sd * 0.24);
        // Pair of yellow safety bollards protecting door jambs
        for (const sx of [-3.75, 3.75]) {
          P.cyl(dark, 0.24, 0.24, 0.12, x + sx, 0.06, wz + sd * 0.75, 'y', 12);
          P.cyl(bollard, 0.16, 0.16, 0.95, x + sx, 0.55, wz + sd * 0.75, 'y', 12);
        }
      }
    }

    // Personnel man-doors (0.95 x 2.15 m, ~1.23 H) on both end walls
    for (const sx of [-1, 1]) {
      const wx = sx * (length * 0.5);
      for (const zp of [-width * 0.28, width * 0.28]) {
        P.add(dark, rb(0.22, 2.25, 1.15, 0.03), wx + sx * 0.04, 1.45, zp);
        P.add(steel, rb(0.16, 2.1, 0.95, 0.02), wx + sx * 0.1, 1.4, zp);
        P.add(roof, rb(0.9, 0.14, 1.5, 0.02), wx + sx * 0.45, 2.7, zp);
      }
    }
  }, group);

  // Separate animated rolling shutter leaves (4 per side) + door number signs above each canopy
  doorXs.forEach((x, idx) => {
    for (const sd of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(x, 0.34 + doorH, sd * (width * 0.5 + 0.12));
      const mesh = new THREE.Mesh(rb(6.14, doorH, 0.08, 0.015), shutterMat);
      mesh.position.y = -doorH * 0.5;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      leaf.add(mesh);
      group.add(leaf);
      doorLeaves.push(leaf);

      const num = sd > 0 ? idx + 1 : idx + 5;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 0.95),
        decalMat(textTex(`D${num}`, {bg: '#232c3d', fg: '#f4c038', w: 160, h: 96, font: '700 58px "JetBrains Mono",monospace'})),
      );
      sign.position.set(x, 0.34 + doorH + 2.25, sd * (width * 0.5 + 0.04));
      if (sd < 0) sign.rotation.y = PI;
      group.add(sign);
    }
  });

  // Spinning turbine ventilator heads (1 center row along ridge vent)
  for (let x = -length * 0.38; x <= length * 0.38 + 0.1; x += 14) {
    const head = new THREE.Group();
    head.position.set(x, ridgeY + 1.85 + 0.48, 0);
    tpl('shed-turbine-head', (P) => {
      const alu = toyMat('#cfd6e3', {rough: 0.32, metal: 0.55});
      const dark = paint('#2a303a', 0.62);
      P.cyl(alu, 0.72, 0.64, 0.66, 0, 0.33, 0, 'y', 18);
      P.cyl(alu, 0.26, 0.66, 0.22, 0, 0.76, 0, 'y', 16);
      // 8 vertical curved/angled louver fins around the drum so rotation reads clearly
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2;
        P.add(dark, rb(0.08, 0.60, 0.18, 0.01), Math.cos(a) * 0.67, 0.33, Math.sin(a) * 0.67, 0, -a, 0.16);
      }
    }, head);
    group.add(head);
    turbines.push(head);
  }

  const setDoorOpen = (t) => {
    const k = clamp(t, 0, 1);
    for (const leaf of doorLeaves) {
      leaf.scale.y = Math.max(0.06, 1 - k * 0.94);
    }
  };
  setDoorOpen(doorOpen);

  const tick = (t) => {
    for (let i = 0; i < turbines.length; i++) {
      turbines[i].rotation.y = t * (2.6 + (i % 3) * 0.25);
    }
  };

  return {group, length, width, height, setDoorOpen, tick};
}
