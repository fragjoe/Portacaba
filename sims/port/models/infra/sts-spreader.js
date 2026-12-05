// Portline's STS Crane Headblock & Telescopic Twin-Lift Spreader Assembly.
//
//   buildToySTSSpreader({color}) -> {group, setMode(20|40|45), setFlippers(k), setTwistlock({landed, locked}),
//                                   spinSheaves(ropeLen), ropeAnchors, umbilicalAnchor, loadAnchor}
import * as THREE from 'three';
import {PORT, TOY, toyMat} from '../../core/style.js';
import {tpl, part, mats, cylG, canvasTex, decalMat} from '../../core/parts.js';
import {BOX} from '../props.js';
import {pick} from '../../core/scale.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const PAL = {
  spreader: TOY.yellow, // signal (telescopic spreader body & end beams)
  headblock: PORT.structure.steelDark, // structure (headblock frame & flippers)
  steel: PORT.structure.steel, // structure (sheaves, hydraulic pack, cable basket)
  orange: PORT.signal.work, // signal (landed lamp)
  green: '#22c55e', // signal (locked lamp)
  red: PORT.signal.beacon, // signal (unlocked lamp)
};

function chevronTex() {
  return canvasTex('sts-headblock-chev', 256, 64, (g, w, h) => {
    g.fillStyle = PAL.spreader;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1e26';
    for (let x = -h; x < w + h; x += 40) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 20, h);
      g.lineTo(x + 20 + h, 0);
      g.lineTo(x + h, 0);
      g.closePath();
      g.fill();
    }
  });
}

function makeFlipperGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.28, 0.04);
  s.quadraticCurveTo(0.36, 0.42, 0.24, 0.72);
  s.lineTo(0.06, 0.78);
  s.quadraticCurveTo(-0.04, 0.4, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, {depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2});
  g.translate(0, 0, -0.07);
  return g;
}

/**
 * Bromma STS45 / STS45E-class Telescopic Twin-Lift Spreader & 4-Sheave Headblock.
 * @scale real (ISO boxes: 20 ft = 6.1 m, 40 ft = 12.19 m, 45 ft = 13.72 m, W = 2.44 m; twistlocks at the corner castings)
 * @reference Bromma STS45 All-Electric Twin-Lift Spreader & ZPMC 4-Sheave Headblock
 *
 * Origin at spreader underside centre (y = 0 = container roof contact), container length along X, width along Z.
 * Returns {group, setMode, setFlippers, setTwistlock, spinSheaves, ropeAnchors, umbilicalAnchor, loadAnchor}.
 */
export function buildToySTSSpreader({color = PAL.spreader} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const yellow = toyMat(color, {paint: true, rough: 0.5});
  const dark = toyMat(PAL.headblock, {rough: 0.62, metal: 0.3});
  const steel = toyMat(PAL.steel, {rough: 0.55, metal: 0.35});
  const chev = decalMat(chevronTex(), {opaque: true});

  // 1. Headblock (y = 1.15 .. 2.35) with quick-connect adapter, umbilical basket & 4 rotating open-cheek sheaves
  tpl(`sts-headblock|${color}`, (P) => {
    // Quick-connect adapter block seating onto spreader mainframe
    P.ext(dark, -1.6, 1.6, 0.95, 1.4, -1.1, 1.1, 0.1);
    // Main headblock housing
    P.ext(dark, -2.35, 2.35, 1.35, 2.15, -1.3, 1.3, 0.14);
    for (const sz of [-1.32, 1.32]) P.print(chev, 4.2, 0.45, 0, 1.75, sz, sz > 0 ? 0 : PI);
    // Open cheek plates for 4 sheaves at (x = +-2.15, z = +-1.05)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        for (const ox of [-0.18, 0.18]) {
          P.ext(dark, sx * 2.15 + ox - 0.04, sx * 2.15 + ox + 0.04, 1.6, 2.38, sz * 1.05 - 0.28, sz * 1.05 + 0.28, 0.03);
        }
      }
    }
    // Umbilical cable basket on -Z side of headblock
    P.cyl(steel, 0.42, 0.32, 0.65, 0, 1.65, -1.65, 'y', 14);
  }, group);

  const headSheaves = [];
  const R_SHEAVE = 0.36;
  const sheaveGeo = cylG(R_SHEAVE, R_SHEAVE, 0.22, 16);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const m = part(sheaveGeo, steel, group);
      m.rotation.z = PI / 2;
      m.position.set(sx * 2.15, 2.02, sz * 1.05);
      headSheaves.push(m);
    }
  }

  // 2. Spreader Mainframe (6.60 x 0.95 x 2.30 m) + hydraulic power pack + twin-lift housing + 3 status lamps
  tpl(`sts-spreader-main|${color}`, (P) => {
    P.ext(yellow, -3.3, 3.3, 0.18, 1.02, -1.15, 1.15, 0.12);
    // Hydraulic power pack & twin-lift center housing
    P.ext(steel, -1.1, 1.1, 0.98, 1.38, -0.75, 0.75, 0.08);
    P.ext(dark, -0.65, 0.65, 0.05, 0.28, -1.22, 1.22, 0.05); // twin-lift center twistlock housing
    // Lamp housing bar on front/back
    for (const sz of [-1.18, 1.18]) P.ext(dark, -1.35, 1.35, 0.52, 0.88, sz - 0.06, sz + 0.06, 0.03);
  }, group);

  // 3 emissive status lamps (landed = orange, locked = green, unlocked = red)
  const makeLampMat = (hex) => new THREE.MeshStandardMaterial({color: hex, emissive: hex, emissiveIntensity: 0.15, roughness: 0.35});
  const lampMats = {
    landed: makeLampMat(PAL.orange),
    locked: makeLampMat(PAL.green),
    unlocked: makeLampMat(PAL.red),
  };
  const lampGeo = new THREE.SphereGeometry(0.14, 10, 8);
  for (const [key, xOff] of [['landed', -0.85], ['locked', 0], ['unlocked', 0.85]]) {
    for (const sz of [-1.24, 1.24]) {
      const lm = part(lampGeo, lampMats[key], group);
      lm.position.set(xOff, 0.7, sz);
    }
  }

  // 3. Telescopic Twin Offset Beams (Aturan 4: +X arm at z = +0.58, -X arm at z = -0.58, length 6.2 m -> >= 1.2 m overlap at 45 ft!)
  // At mode 20 ft: teleX = 0 -> end-beam centre at +-4.0 m (outer +-4.25 -> 8.5 m, twistlocks at +-3.80 m)
  // At mode 40 ft: teleX = 4.0 -> twistlocks at +-7.80 m (BOX.L40 = 16.0 m)
  // At mode 45 ft: teleX = 5.0 -> twistlocks at +-8.80 m (18.0 m)
  // real: the corner-casting spacing is 5.853 / 11.985 / 13.4 m (twistlocks at +-2.93 / 5.99 / 6.70 m) and the twistlock sits
  // 3.85 m from the arm's origin; legacy: the old 1.35x boxes (8 / 16 / 18 m)
  const teleX = pick({20: -0.92, 40: 2.14, 45: 2.85}, {20: 0.0, 40: 4.0, 45: 5.0});
  const zk = BOX.W / 3.4; // box-contact widths below were drawn for the legacy 3.4 m box
  const twistlockGroups = [];
  const landingPinMeshes = [];
  const flipperGroups = [];
  const flipperGeo = makeFlipperGeo();

  const buildArm = (sign) => {
    const arm = new THREE.Group();
    group.add(arm);
    const zOff = sign * 0.58;
    const xInner = sign > 0 ? -2.2 : -4.0;
    const xOuter = sign > 0 ? 4.0 : 2.2;
    tpl(`sts-spreader-arm|${sign}|${color}`, (P) => {
      // Sliding telescopic beam (6.2 m long)
      P.ext(yellow, xInner, xOuter, 0.26, 0.86, zOff - 0.34, zOff + 0.34, 0.08);
      // Transverse end-beam (3.46 m wide along Z)
      P.ext(yellow, sign * 3.65, sign * 4.25, 0.08, 0.72, -1.73 * zk, 1.73 * zk, 0.1);
    }, arm);

    // 2 twistlocks + 2 landing pins + 2 curved flipper arms per end-beam
    for (const sz of [-1, 1]) {
      const tl = new THREE.Group();
      tl.position.set(sign * 3.85, 0.0, sz * 1.5 * zk);
      arm.add(tl);
      tpl('sts-twistlock', (P) => {
        P.cyl(M.ink, 0.1, 0.1, 0.22, 0, -0.04, 0, 'y', 10);
        P.ext(M.ink, -0.14, 0.14, -0.18, -0.06, -0.07, 0.07, 0.02);
      }, tl);
      twistlockGroups.push(tl);

      const lp = part(cylG(0.055, 0.055, 0.18, 8), steel, arm);
      lp.position.set(sign * 3.85, -0.02, sz * 1.28 * zk);
      landingPinMeshes.push(lp);

      const fl = new THREE.Group();
      fl.position.set(sign * 4.05, 0.38, sz * 1.74 * zk);
      if (sign < 0) fl.rotation.y = PI;
      arm.add(fl);
      const fm = part(flipperGeo, dark, fl);
      fm.rotation.y = sz > 0 ? -PI / 2 : PI / 2;
      flipperGroups.push({fl, sz, sign});
    }
    return arm;
  };

  const armPosX = buildArm(1);
  const armNegX = buildArm(-1);

  const loadAnchor = new THREE.Object3D();
  group.add(loadAnchor);

  // State & interlocks
  let isLanded = false;
  let isLocked = false;
  const setMode = (ft = 40) => {
    const dx = teleX[ft] ?? 4.0;
    armPosX.position.x = dx;
    armNegX.position.x = -dx;
  };
  const setFlippers = (k = 1) => {
    const t = clamp(k, 0, 1);
    for (const {fl, sz} of flipperGroups) {
      // k = 0: folded up (+Y); k = 1: rotated down 165 deg to guide container corner
      fl.rotation.x = sz * t * (PI * 0.92);
    }
  };
  const setTwistlock = ({landed = isLanded, locked = isLocked} = {}) => {
    isLanded = !!landed;
    // Interlock: twistlock can only change lock state while landed on container
    if (isLanded) isLocked = !!locked;
    for (const tl of twistlockGroups) tl.rotation.y = isLocked ? PI / 2 : 0;
    for (const lp of landingPinMeshes) lp.position.y = isLanded ? 0.06 : -0.04;
    lampMats.landed.emissiveIntensity = isLanded ? 2.2 : 0.12;
    lampMats.locked.emissiveIntensity = isLocked ? 2.4 : 0.12;
    lampMats.unlocked.emissiveIntensity = !isLocked ? 2.0 : 0.12;
  };
  const spinSheaves = (ropeLen) => {
    const ang = ropeLen / R_SHEAVE;
    for (const m of headSheaves) m.rotation.x = ang;
  };

  setMode(40);
  setFlippers(1);
  setTwistlock({landed: false, locked: false});

  return {
    group,
    setMode,
    setFlippers,
    setTwistlock,
    spinSheaves,
    ropeAnchors: [
      V3(-2.15, 2.02, -1.05),
      V3(-2.15, 2.02, 1.05),
      V3(2.15, 2.02, -1.05),
      V3(2.15, 2.02, 1.05),
    ],
    umbilicalAnchor: V3(0, 1.95, -1.65),
    loadAnchor,
  };
}
