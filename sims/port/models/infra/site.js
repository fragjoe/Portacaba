// Portline's small fixed site structures: a high-mast light and the terminal office.
//
//   buildToyLightMast({h, count, tilt, bollards}) -> {group, height, radius, setCarriage, setDoor, setLit}
//   buildToyOffice({label})                       -> {group}  the terminal office with its roof sign
import * as THREE from 'three';
import {PORT, TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, cylG} from '../../core/parts.js';
import {logoPlate} from '../../core/logos.js';

const PI = Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const MAST_PAL = {
  concrete: PORT.ground.concrete, // ground
  steel: PORT.structure.steel, // structure
  steelDark: PORT.structure.steelDark, // structure
  wire: PORT.structure.wire, // structure
  work: PORT.signal.work, // signal
  beacon: PORT.signal.beacon, // signal
};

export const LIGHT_MAST_SPEC = {
  scaleClass: 'terminal',
  defaultHeight: 26,
  defaultCount: 8,
  defaultTiltDeg: 28,
  plinthR: 0.88,
  plinthH: 0.55,
  flangeR: 0.66,
  flangeH: 0.08,
  poleRBot: 0.44,
  poleRTop: 0.18,
  ringR: 1.6,
  ringTube: 0.09,
  sheaveR: 0.14,
  serviceY: 1.65,
};

/**
 * Port terminal high-mast lighting tower with raising & lowering luminaire carriage.
 * @reference CU Phosco HMA9250 / HMA9300 (25-30m Port High-Mast with Lowering Carriage)
 * @scale real (a real-spec high-mast tower); origin (0, 0, 0) at ground y = 0, winch door facing +X.
 * @returns {{group: THREE.Group, height: number, radius: number, setCarriage: Function, setDoor: Function, setLit: Function}}
 */
export function buildToyLightMast({h = LIGHT_MAST_SPEC.defaultHeight, count = LIGHT_MAST_SPEC.defaultCount, tilt = LIGHT_MAST_SPEC.defaultTiltDeg, bollards = false} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const S = LIGHT_MAST_SPEC;

  const matConcrete = toyMat(MAST_PAL.concrete, {rough: 0.85});
  const matSteel = toyMat(MAST_PAL.steel, {rough: 0.58, metal: 0.35});
  const matDark = toyMat(MAST_PAL.steelDark, {rough: 0.55, metal: 0.4});
  const matWire = toyMat(MAST_PAL.wire, {rough: 0.45, metal: 0.45});
  const matWork = toyMat(MAST_PAL.work, {rough: 0.5});
  const matLens = new THREE.MeshStandardMaterial({
    color: '#fff4dc',
    emissive: '#ffd99e',
    emissiveIntensity: 1.25,
    roughness: 0.25,
    metalness: 0.05,
  });

  // 1. Static geometry (plinth, flange, bolts, 16-sided tapered pole, winch bay interior, head frame, lightning rod)
  tpl(`mast|${h}|${count}|${tilt}|${bollards ? 1 : 0}`, (P) => {
    const baseY = S.plinthH + S.flangeH;
    const poleH = h - baseY;

    // Concrete foundation plinth
    P.cyl(matConcrete, S.plinthR, S.plinthR * 1.04, S.plinthH, 0, S.plinthH / 2, 0, 'y', 16);
    // Steel base flange & 12 anchor bolt nuts
    P.cyl(matDark, S.flangeR, S.flangeR, S.flangeH, 0, S.plinthH + S.flangeH / 2, 0, 'y', 16);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      const br = S.flangeR - 0.08;
      P.cyl(matWire, 0.035, 0.035, 0.09, Math.cos(a) * br, baseY + 0.045, Math.sin(a) * br, 'y', 6);
    }
    // 8 radial base gusset plates
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      const gx = Math.cos(a) * (S.poleRBot + 0.07);
      const gz = Math.sin(a) * (S.poleRBot + 0.07);
      P.add(matDark, rb(0.18, 0.34, 0.04, 0.01), gx, baseY + 0.17, gz, 0, -a, 0);
    }

    // Tapered 16-sided polygonal shaft
    P.cyl(matSteel, S.poleRTop, S.poleRBot, poleH, 0, baseY + poleH / 2, 0, 'y', 16);
    // Two slip-joint collars along the shaft
    for (const frac of [0.36, 0.7]) {
      const jy = baseY + poleH * frac;
      const jr = S.poleRBot + (S.poleRTop - S.poleRBot) * frac + 0.025;
      P.cyl(matDark, jr, jr + 0.012, 0.22, 0, jy, 0, 'y', 16);
    }

    // Base winch compartment frame & internal double-drum winch (+X side)
    P.ext(matDark, 0.34, 0.44, 0.85, 2.25, -0.25, 0.25, 0.02);
    P.ext(M.ink, 0.36, 0.445, 0.92, 2.18, -0.2, 0.2, 0.01);
    P.cyl(matWire, 0.11, 0.11, 0.32, 0.39, 1.32, 0, 'z', 14); // winch drum
    P.ext(matWork, 0.38, 0.45, 1.65, 1.98, -0.14, 0.14, 0.015); // MCB/breaker box

    // Head frame collar & flared weather canopy at y = h
    P.cyl(matDark, S.poleRTop + 0.07, S.poleRTop + 0.05, 0.26, 0, h + 0.06, 0, 'y', 16);
    P.cyl(matSteel, 0.3, 0.62, 0.42, 0, h + 0.32, 0, 'y', 16);
    // 3 radial head-frame arms with open cheek plates + yellow latch hooks (120 deg apart)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      P.rod(matSteel, [ca * 0.22, h + 0.14, sa * 0.22], [ca * (S.ringR + 0.06), h + 0.14, sa * (S.ringR + 0.06)], 0.065, 8);
      // Open cheek plates housing the sheave
      for (const side of [-0.07, 0.07]) {
        const px = ca * S.ringR - sa * side;
        const pz = sa * S.ringR + ca * side;
        P.add(matDark, rb(0.32, 0.26, 0.03, 0.01), px, h + 0.08, pz, 0, -a, 0);
      }
      // Mechanical latch hook
      P.add(matWork, rb(0.12, 0.16, 0.06, 0.01), ca * (S.ringR - 0.12), h - 0.04, sa * (S.ringR - 0.12), 0, -a, 0);
    }

    // Lightning rod & aviation obstruction beacon at apex
    P.cyl(matWire, 0.016, 0.032, 1.5, 0, h + 1.25, 0, 'y', 8);
    P.beacon(0.24, h + 0.52, 0, 0.09);

    // Optional safety crash bollards around pedestal
    if (bollards) {
      for (const sx of [-1.15, 1.15]) {
        for (const sz of [-1.15, 1.15]) {
          P.cyl(matWork, 0.085, 0.085, 0.95, sx, 0.475, sz, 'y', 10);
          P.cyl(matDark, 0.092, 0.092, 0.14, sx, 0.88, sz, 'y', 10);
        }
      }
    }
  }, group);

  // 2. Animated winch compartment door (hinged on +X/+Z edge)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(0.445, 1.55, 0.22);
  const doorMesh = new THREE.Mesh(rb(0.035, 1.28, 0.42, 0.012), matSteel);
  doorMesh.position.set(0, 0, -0.21);
  doorMesh.castShadow = true;
  doorGroup.add(doorMesh);
  const handleMesh = new THREE.Mesh(rb(0.04, 0.14, 0.04, 0.01), matWork);
  handleMesh.position.set(0.02, 0, -0.37);
  doorGroup.add(handleMesh);
  group.add(doorGroup);

  // 3. Head-frame sheaves (3 pulley wheels that spin as carriage moves)
  const sheaves = [];
  const sheaveGeo = cylG(S.sheaveR, S.sheaveR, 0.07, 14);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    const holder = new THREE.Group();
    holder.position.set(Math.cos(a) * S.ringR, h + 0.06, Math.sin(a) * S.ringR);
    holder.rotation.y = -a;
    const wheel = new THREE.Mesh(sheaveGeo, matDark);
    wheel.rotation.x = PI / 2;
    holder.add(wheel);
    group.add(holder);
    sheaves.push(wheel);
  }

  // 4. Lowering luminaire carriage (ring + inner guide collar + 3 spokes + floodlights)
  const carriageGroup = new THREE.Group();
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(S.ringR, S.ringTube, 10, 28), matSteel);
  ringMesh.rotation.x = PI / 2;
  ringMesh.castShadow = true;
  carriageGroup.add(ringMesh);

  const guideCollar = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.045, 8, 18), matDark);
  guideCollar.rotation.x = PI / 2;
  carriageGroup.add(guideCollar);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    const spoke = new THREE.Mesh(rb(S.ringR - 0.48, 0.065, 0.065, 0.015), matDark);
    spoke.position.set(Math.cos(a) * ((S.ringR + 0.48) / 2), 0, Math.sin(a) * ((S.ringR + 0.48) / 2));
    spoke.rotation.y = -a;
    carriageGroup.add(spoke);

    const lug = new THREE.Mesh(rb(0.08, 0.14, 0.06, 0.01), matWork);
    lug.position.set(Math.cos(a) * S.ringR, 0.11, Math.sin(a) * S.ringR);
    lug.rotation.y = -a;
    carriageGroup.add(lug);
  }

  // Asymmetric LED floodlight housings with yoke, heatsink, glare visor, and emissive lens
  const tiltRad = (tilt * PI) / 180;
  const yokeGeo = rb(0.08, 0.22, 0.36, 0.015);
  const bodyGeo = rb(0.48, 0.18, 0.56, 0.03);
  const visorGeo = rb(0.54, 0.04, 0.6, 0.01);
  const lensGeo = rb(0.42, 0.04, 0.48, 0.01);

  for (let k = 0; k < count; k++) {
    const a = (k / count) * PI * 2;
    const arm = new THREE.Group();
    arm.position.set(Math.cos(a) * S.ringR, 0, Math.sin(a) * S.ringR);
    arm.rotation.y = -a;

    const yoke = new THREE.Mesh(yokeGeo, matDark);
    yoke.position.set(0.06, 0.12, 0);
    arm.add(yoke);

    const head = new THREE.Group();
    head.position.set(0.18, 0.2, 0);
    head.rotation.z = -tiltRad; // tilted outward & downward toward the yard

    const body = new THREE.Mesh(bodyGeo, matSteel);
    body.castShadow = true;
    head.add(body);

    const visor = new THREE.Mesh(visorGeo, matDark);
    visor.position.set(0.03, 0.1, 0);
    head.add(visor);

    const lens = new THREE.Mesh(lensGeo, matLens);
    lens.position.set(0.02, -0.095, 0);
    head.add(lens);

    arm.add(head);
    carriageGroup.add(arm);
  }
  group.add(carriageGroup);

  // 5. Dynamic SS316 suspension wire ropes + trailing power cable (from head-frame sheaves to carriage lugs)
  const ropeGeo = cylG(0.016, 0.016, 1, 6);
  const ropes = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    const rope = new THREE.Mesh(ropeGeo, matWire);
    rope.position.x = Math.cos(a) * S.ringR;
    rope.position.z = Math.sin(a) * S.ringR;
    group.add(rope);
    ropes.push(rope);
  }
  const powerCable = new THREE.Mesh(cylG(0.022, 0.022, 1, 6), matDark);
  powerCable.position.set(-0.42, 0, 0);
  group.add(powerCable);

  const stowedY = h - 0.55;
  let manualLit = true;
  let currentT = 0;

  const updateLights = () => {
    const on = manualLit && currentT <= 0.02;
    matLens.emissiveIntensity = on ? 1.25 : 0.05;
    matLens.color.set(on ? '#fff4dc' : '#6e7682');
  };

  function setCarriage(t = 0) {
    currentT = clamp(t, 0, 1);
    const cy = stowedY + (S.serviceY - stowedY) * currentT;
    carriageGroup.position.y = cy;

    const topY = h + 0.06;
    const attachY = cy + 0.14;
    const ropeLen = Math.max(0.1, topY - attachY);
    const midY = (topY + attachY) / 2;
    for (const rope of ropes) {
      rope.scale.y = ropeLen;
      rope.position.y = midY;
    }

    const cableLen = Math.max(0.1, h - cy);
    powerCable.scale.y = cableLen;
    powerCable.position.y = (h + cy) / 2;

    const spin = (stowedY - cy) / S.sheaveR;
    for (const wheel of sheaves) wheel.rotation.y = spin;
    updateLights();
  }

  function setDoor(open = 0) {
    doorGroup.rotation.y = clamp(open, 0, 1) * 1.85;
  }

  function setLit(on = true) {
    manualLit = Boolean(on);
    updateLights();
  }

  setCarriage(0);
  return {group, height: h, radius: S.ringR + 0.55, setCarriage, setDoor, setLit};
}

export function buildToyOffice({label = 'NORTHBAY CONTAINER TERMINAL'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  tpl(`office|${label}`, (P) => {
    P.ext(M.white, -14, 14, 0, 12.6, -8, 8, 0.6);
    for (let k = 0; k < 3; k++) {
      P.ext(M.glass, -13.2, 13.2, 1.6 + k * 3.8, 3.8 + k * 3.8, 7.96, 8.06, 0.1);
      P.ext(M.glass, 13.96, 14.06, 1.6 + k * 3.8, 3.8 + k * 3.8, -7.2, 7.2, 0.1);
    }
    P.ext(paint(TOY.blue, 0.46), -14.2, 14.2, 12.4, 13.2, -8.2, 8.2, 0.25);
    P.ext(M.white, -6, 6, 13.2, 15.4, -1.8, 1.8, 0.2);
    logoPlate(P, 'blue', 1.3, 0, 14.3, 1.82);
    P.text(label, {fg: '#1d2748', px: 100}, 0.7, 0, 0.9, 8.08);
    // the entrance canopy
    P.ext(paint(TOY.blue, 0.46), -3.2, 3.2, 3.2, 3.5, 8, 10.6, 0.1);
  }, group);
  return {group};
}
