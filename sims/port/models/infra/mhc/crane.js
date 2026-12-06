// buildToyMobileHarborCrane: the full-spec MHC builder (slewing house, luffing boom, outriggers, attachments, animation API).

import {toyMat} from '../../../core/style.js';
import * as THREE from 'three';
import {mats, tpl, cylG, rb} from '../../../core/parts.js';
import {buildSpreaderAttachment, buildHookAttachment, buildClamshellAttachment, buildOrangePeelAttachment} from '../mhc-attachments.js';
import {MHC_SPEC, PAL} from './spec.js';
import {buildBoomStatic, buildChassisStatic, buildSuperstructureStatic} from './statics.js';

const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});
const PI = Math.PI;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * Full-spec Mobile Harbor Crane (Liebherr LHM 550 / Gottwald ESP.7 class).
 * @scale real
 */
function buildToyMobileHarborCrane({
  color = PAL.body,
  number = '01',
  spreaderMode = 40,
  ropeMode = 2,
  outriggersDeployed = true,
  slew = 0,
  luff = 0.72,
  hoist = 16.0,
  rotator = 0,
} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const darkMat = paint(PAL.steelDark, 0.6);
  const steelMat = paint(PAL.steel, 0.55);
  const chromeMat = toyMat('#cfd6e3', {rough: 0.25, metal: 0.65});
  const accMat = paint(color, 0.5);
  const tireMat = toyMat(PAL.rubber, {rough: 0.86});
  const wireMat = toyMat(PAL.wire, {rough: 0.45, metal: 0.45});
  const sigMat = paint(PAL.signal, 0.5);

  // 1. Undercarriage
  const undercarriageGroup = new THREE.Group();
  group.add(undercarriageGroup);
  tpl(`mhc-chassis|${color}`, (P) => buildChassisStatic(P, M, color), undercarriageGroup);

  // 16 steerable bogies (8 axle lines x 2 sides)
  const bogieSteerGroups = [];
  const wheelSpinGroups = [];
  const {axleXs, trackW, wheelR, tireW, dualGap} = MHC_SPEC.undercarriage;
  const halfTrack = trackW * 0.5;
  for (const ax of axleXs) {
    for (const sz of [-1, 1]) {
      const steerG = new THREE.Group();
      steerG.position.set(ax, wheelR, sz * halfTrack);
      undercarriageGroup.add(steerG);
      const spinG = new THREE.Group();
      steerG.add(spinG);
      tpl('mhc-bogie-wheels', (P) => {
        const off = (tireW + dualGap) * 0.5;
        for (const dz of [-off, off]) {
          P.cyl(tireMat, wheelR, wheelR, tireW, 0, 0, dz, 'z', 18);
          P.cyl(steelMat, wheelR * 0.5, wheelR * 0.5, tireW + 0.03, 0, 0, dz, 'z', 14);
          P.cyl(darkMat, wheelR * 0.22, wheelR * 0.22, tireW + 0.07, 0, 0, dz, 'z', 10);
        }
        P.cyl(darkMat, 0.16, 0.16, tireW * 2 + dualGap + 0.12, 0, 0, 0, 'z', 10);
      }, spinG);
      bogieSteerGroups.push(steerG);
      wheelSpinGroups.push(spinG);
    }
  }

  // 4 swing-out X-outriggers + vertical jacks + support pads
  const outriggerArmGroups = [];
  const outriggerJackGroups = [];
  const {hingeX, hingeY, hingeZ, armL, deployAngle, jackStroke, padSize, padH} = MHC_SPEC.outrigger;
  const outriggerConfigs = [
    {sx: 1, sz: 1, sign: -1}, // FR
    {sx: 1, sz: -1, sign: 1}, // FL
    {sx: -1, sz: 1, sign: 1}, // RR
    {sx: -1, sz: -1, sign: -1}, // RL
  ];
  for (const cfg of outriggerConfigs) {
    const armG = new THREE.Group();
    armG.position.set(cfg.sx * hingeX, hingeY, cfg.sz * hingeZ);
    armG.userData = cfg;
    undercarriageGroup.add(armG);
    tpl(`mhc-outrigger-arm|${cfg.sx}`, (P) => {
      const xEnd = cfg.sx * armL;
      P.bar(steelMat, [0, 0, 0], [xEnd, 0, 0], 0.72);
      // Cleanly collared vertical jack housing (top flange above arm bevel, no overlap glitch)
      P.cyl(darkMat, 0.34, 0.34, 1.38, xEnd, -0.27, 0, 'y', 16);
      P.cyl(steelMat, 0.4, 0.4, 0.1, xEnd, 0.43, 0, 'y', 16);
      P.cyl(darkMat, 0.38, 0.38, 0.12, 0, 0.38, 0, 'y', 14); // hinge pivot cap
    }, armG);
    const jackG = new THREE.Group();
    jackG.position.set(cfg.sx * armL, -0.25, 0);
    armG.add(jackG);
    tpl('mhc-outrigger-pad', (P) => {
      P.ext(sigMat, -padSize * 0.5, padSize * 0.5, -padH, 0, -padSize * 0.5, padSize * 0.5, 0.06);
      P.ext(darkMat, -0.45, 0.45, 0, 0.14, -0.45, 0.45, 0.04); // ball-joint pad collar
    }, jackG);
    const rodMesh = new THREE.Mesh(cylG(0.18, 0.18, 1, 12), chromeMat);
    jackG.add(rodMesh);
    jackG.userData.rodMesh = rodMesh;
    outriggerArmGroups.push(armG);
    outriggerJackGroups.push(jackG);
  }

  // 2. Superstructure
  const superstructureGroup = new THREE.Group();
  superstructureGroup.position.set(0, MHC_SPEC.superstructure.slewY, 0);
  group.add(superstructureGroup);
  tpl(`mhc-super|${color}|${number}`, (P) => buildSuperstructureStatic(P, M, color, number), superstructureGroup);

  // Tower apex deflector sheaves (visible above crosshead, spinning with hoist)
  const apexSheaves = [-0.7, 0.7].map((sz) => {
    const g = new THREE.Group();
    g.position.set(-0.2, 32.85, sz);
    const wheel = new THREE.Mesh(cylG(0.65, 0.65, 0.18, 20), steelMat);
    wheel.rotation.x = PI / 2;
    const hub = new THREE.Mesh(cylG(0.22, 0.22, 0.24, 12), darkMat);
    hub.rotation.x = PI / 2;
    g.add(wheel, hub);
    superstructureGroup.add(g);
    return g;
  });

  // 3. Boom
  const boomGroup = new THREE.Group();
  boomGroup.position.set(MHC_SPEC.boom.footX, MHC_SPEC.boom.footY - MHC_SPEC.superstructure.slewY, 0);
  superstructureGroup.add(boomGroup);
  tpl(`mhc-boom|${color}`, (P) => buildBoomStatic(P, M, color), boomGroup);

  // Boom tip sheaves (visible grooved wheels protruding from cheek plates)
  const tipSheaves = [-0.7, 0.7].map((sz) => {
    const g = new THREE.Group();
    g.position.set(MHC_SPEC.boom.length, 0, sz);
    const wheel = new THREE.Mesh(cylG(0.6, 0.6, 0.18, 20), steelMat);
    wheel.rotation.x = PI / 2;
    const hub = new THREE.Mesh(cylG(0.2, 0.2, 0.24, 12), darkMat);
    hub.rotation.x = PI / 2;
    g.add(wheel, hub);
    boomGroup.add(g);
    return g;
  });

  // Twin hydraulic luffing cylinders (lookAt pair along +Z)
  const cylPairs = [];
  for (const sz of [-MHC_SPEC.boom.cylZ, MHC_SPEC.boom.cylZ]) {
    const barrelG = new THREE.Group();
    barrelG.position.set(MHC_SPEC.boom.cylTowerX, MHC_SPEC.boom.cylTowerY - MHC_SPEC.superstructure.slewY, sz);
    superstructureGroup.add(barrelG);
    const barrelMesh = new THREE.Mesh(cylG(0.23, 0.23, 14.8, 14), darkMat);
    barrelMesh.rotation.x = PI / 2;
    barrelMesh.position.z = 7.4;
    barrelG.add(barrelMesh);

    const rodG = new THREE.Group();
    rodG.position.set(MHC_SPEC.boom.cylBoomS, MHC_SPEC.boom.cylBoomN, sz);
    boomGroup.add(rodG);
    const rodMesh = new THREE.Mesh(cylG(0.14, 0.14, 10.5, 12), chromeMat);
    rodMesh.rotation.x = PI / 2;
    rodMesh.position.z = 5.25;
    rodG.add(rodMesh);
    cylPairs.push({barrelG, rodG});
  }

  // Dynamic hoist wire ropes: (1) winch drum -> tower apex sheaves, (2) tower apex sheaves -> boom tip sheaves
  const winchRopes = [-0.7, 0.7].map((sz) => {
    const m = new THREE.Mesh(cylG(0.032, 0.032, 1, 8), wireMat);
    m.userData = {sz};
    superstructureGroup.add(m);
    return m;
  });
  const apexRopes = [-0.7, 0.7].map((sz) => {
    const m = new THREE.Mesh(cylG(0.032, 0.032, 1, 8), wireMat);
    m.userData = {sz};
    superstructureGroup.add(m);
    return m;
  });

  // 4. Hoist Rig + Pendulum + Headblock + Telescopic Spreader
  const hoistRigGroup = new THREE.Group();
  superstructureGroup.add(hoistRigGroup);
  const pendulumGroup = new THREE.Group();
  pendulumGroup.rotation.order = 'ZXY';
  hoistRigGroup.add(pendulumGroup);

  // 4-rope capable drop ropes: outer 2 always visible (holding), inner 2 visible in 4-rope grab mode (closing)
  const dropRopes = [];
  const ropeOffsets = [-0.9, -0.3, 0.3, 0.9];
  for (let i = 0; i < ropeOffsets.length; i++) {
    const geo = cylG(0.025, 0.025, 1, 8).clone();
    geo.translate(0, -0.5, 0);
    const m = new THREE.Mesh(geo, wireMat);
    m.position.set(0, 0, ropeOffsets[i]);
    m.userData = {isClosing: i === 1 || i === 2};
    pendulumGroup.add(m);
    dropRopes.push(m);
  }

  const headblockGroup = new THREE.Group();
  pendulumGroup.add(headblockGroup);
  tpl('mhc-headblock', (P) => {
    P.ext(darkMat, -0.8, 0.8, -1.1, 0, -0.95, 0.95, 0.12);
    for (const sz of [-0.7, 0.7]) P.cyl(steelMat, 0.45, 0.45, 0.16, 0, 0, sz, 'z', 14);
  }, headblockGroup);

  // Master Quick-Change Rotator + Coupling Interface
  const spreaderRotatorGroup = new THREE.Group();
  spreaderRotatorGroup.position.set(0, -1.1, 0);
  headblockGroup.add(spreaderRotatorGroup);
  tpl('mhc-master-rotator', (P) => {
    P.cyl(darkMat, 0.75, 0.75, 0.65, 0, -0.325, 0, 'y', 18);
    P.ext(steelMat, -0.95, 0.95, -0.75, -0.62, -0.95, 0.95, 0.04); // master coupling plate
  }, spreaderRotatorGroup);

  // Status LED on headblock front (+x)
  const ledMat = new THREE.MeshStandardMaterial({color: '#2ee66b', emissive: '#2ee66b', emissiveIntensity: 1.2, roughness: 0.3});
  const statusBeaconLED = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), ledMat);
  statusBeaconLED.position.set(0.84, -0.55, 0);
  headblockGroup.add(statusBeaconLED);

  // 4 Landing pins + 4 Coupling Twistlocks + Autoconnector Plate
  const landingPins = [];
  const couplingLocks = [];
  for (const sx of [-0.65, 0.65]) {
    for (const sz of [-0.65, 0.65]) {
      const lp = new THREE.Mesh(cylG(0.04, 0.04, 0.22, 8), chromeMat);
      lp.position.set(sx * 1.15, -0.78, sz * 1.15);
      spreaderRotatorGroup.add(lp);
      landingPins.push(lp);

      const tl = new THREE.Mesh(rb(0.14, 0.22, 0.08, 0.02), sigMat);
      tl.position.set(sx, -0.82, sz);
      spreaderRotatorGroup.add(tl);
      couplingLocks.push(tl);
    }
  }
  const autoConnectorPlate = new THREE.Mesh(rb(0.36, 0.12, 0.26, 0.02), sigMat);
  autoConnectorPlate.position.set(0, -0.72, 0);
  spreaderRotatorGroup.add(autoConnectorPlate);

  // Active Attachment Slot at y = -0.75 below rotator
  const activeAttachmentSlot = new THREE.Group();
  activeAttachmentSlot.position.set(0, -0.75, 0);
  spreaderRotatorGroup.add(activeAttachmentSlot);

  const attachments = {
    spreader: buildSpreaderAttachment({color}),
    hook: buildHookAttachment(),
    clamshell: buildClamshellAttachment({color}),
    orangePeel: buildOrangePeelAttachment({color}),
  };
  let activeKind = 'spreader';
  activeAttachmentSlot.add(attachments[activeKind].group);

  // 5. Integration Anchors
  const fpvUpperCabinEye = new THREE.Object3D();
  fpvUpperCabinEye.position.set(1.45, 21.1, 2.5);
  superstructureGroup.add(fpvUpperCabinEye);

  const fpvLowerCabinEye = new THREE.Object3D();
  fpvLowerCabinEye.position.set(2.95, 1.9, 2.4);
  superstructureGroup.add(fpvLowerCabinEye);

  const spreaderDownCam = new THREE.Object3D();
  spreaderDownCam.position.set(MHC_SPEC.boom.length, -0.95, 0);
  boomGroup.add(spreaderDownCam);

  const attachedCargoAnchor = new THREE.Object3D();
  attachedCargoAnchor.position.set(0, -1.9, 0);
  spreaderRotatorGroup.add(attachedCargoAnchor);

  // State & Controllers
  const state = {
    slew, luff, hoist, rotator, spreaderMode,
    ropeMode: ropeMode === 4 ? 4 : 2,
    swingT: outriggersDeployed ? 1 : 0,
    jackT: outriggersDeployed ? 1 : 0,
    landed: 0, locked: 1, plugged: 1,
  };
  const _wBarrel = V3();
  const _wRod = V3();
  const _a = V3();
  const _b = V3();

  const syncGeometry = () => {
    superstructureGroup.rotation.y = state.slew;
    boomGroup.rotation.z = state.luff;
    const tipX = boomGroup.position.x + MHC_SPEC.boom.length * Math.cos(state.luff) + MHC_SPEC.hoist.sheaveR;
    const tipY = boomGroup.position.y + MHC_SPEC.boom.length * Math.sin(state.luff);
    hoistRigGroup.position.set(tipX, tipY, 0);

    headblockGroup.position.y = -state.hoist;
    for (const r of dropRopes) {
      r.visible = !r.userData.isClosing || state.ropeMode === 4;
      r.scale.y = state.hoist;
      if (!r.userData.isClosing) r.position.z = (r.position.z < 0 ? -1 : 1) * (state.ropeMode === 4 ? 0.9 : 0.7);
    }
    spreaderRotatorGroup.rotation.y = state.rotator;
    attachments.spreader.setMode(state.spreaderMode);

    // Quick-coupling visual indicators
    for (const lp of landingPins) lp.position.y = -0.78 + 0.12 * state.landed;
    for (const tl of couplingLocks) tl.rotation.y = (PI / 2) * state.locked;
    autoConnectorPlate.position.y = -0.72 + 0.18 * (1 - state.plugged);
    const ledHex = state.locked > 0.5 ? '#2ee66b' : state.landed > 0.5 ? '#f2b33a' : '#ff2b2b';
    ledMat.color.set(ledHex);
    ledMat.emissive.set(ledHex);

    undercarriageGroup.position.y = state.jackT > 0.85 ? 0.1 * ((state.jackT - 0.85) / 0.15) : 0;
    for (const armG of outriggerArmGroups) {
      armG.rotation.y = armG.userData.sign * deployAngle * state.swingT;
    }
    for (const jackG of outriggerJackGroups) {
      // Stowed: y = -0.25 (pad bottom at y = 2.15 - 0.25 - 0.25 = 1.65 m > 1.52 m tire top)
      // Deployed: y = -0.25 - 1.65 = -1.90 (pad bottom at y = 2.15 - 1.90 - 0.25 = 0.00 m on quay)
      jackG.position.y = -0.25 - jackStroke * state.jackT;
      const rodH = 0.25 + jackStroke * state.jackT;
      jackG.userData.rodMesh.scale.y = rodH;
      jackG.userData.rodMesh.position.y = rodH * 0.5;
    }

    // Update world matrices for cylinder lookAt and apex-to-tip ropes
    group.updateMatrixWorld(true);
    for (const {barrelG, rodG} of cylPairs) {
      barrelG.getWorldPosition(_wBarrel);
      rodG.getWorldPosition(_wRod);
      barrelG.lookAt(_wRod);
      rodG.lookAt(_wBarrel);
    }
    for (const rope of winchRopes) {
      _a.set(-2.8, 2.3, rope.userData.sz);
      _b.set(-0.75, 32.85, rope.userData.sz);
      const d = _b.clone().sub(_a);
      rope.position.copy(_a).addScaledVector(d, 0.5);
      rope.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
      rope.scale.set(1, Math.max(0.1, d.length()), 1);
    }
    for (const rope of apexRopes) {
      _a.set(-0.2, 33.48, rope.userData.sz);
      _b.set(tipX - MHC_SPEC.hoist.sheaveR, tipY + 0.58, rope.userData.sz);
      const d = _b.clone().sub(_a);
      rope.position.copy(_a).addScaledVector(d, 0.5);
      rope.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
      rope.scale.set(1, Math.max(0.1, d.length()), 1);
    }
    const sheaveSpin = -state.hoist / MHC_SPEC.hoist.sheaveR;
    for (const sh of apexSheaves) sh.rotation.z = sheaveSpin;
    for (const sh of tipSheaves) sh.rotation.z = sheaveSpin;
  };

  const setSlew = (rad) => { state.slew = rad; syncGeometry(); };
  const setLuff = (rad) => { state.luff = clamp(rad, MHC_SPEC.boom.alphaMin, MHC_SPEC.boom.alphaMax); syncGeometry(); };
  const setHoist = (len) => { state.hoist = clamp(len, MHC_SPEC.hoist.lRopeMin, MHC_SPEC.hoist.lRopeMax); syncGeometry(); };
  const setRotator = (rad) => { state.rotator = clamp(rad, -1.5 * PI, 1.5 * PI); syncGeometry(); };
  const setSpreaderMode = (ft) => { if (ft in MHC_SPEC.hoist.spreaderTeleZ) { state.spreaderMode = ft; syncGeometry(); } };
  const setAttachment = (kind) => {
    if (!attachments[kind] || kind === activeKind) return;
    activeAttachmentSlot.remove(attachments[activeKind].group);
    activeKind = kind;
    activeAttachmentSlot.add(attachments[kind].group);
    state.ropeMode = attachments[kind].ropeMode;
    syncGeometry();
  };
  const setQuickCoupling = ({landed, locked, plugged} = {}) => {
    if (landed !== undefined) state.landed = clamp(landed, 0, 1);
    if (locked !== undefined) state.locked = clamp(locked, 0, 1);
    if (plugged !== undefined) state.plugged = clamp(plugged, 0, 1);
    syncGeometry();
  };
  const setGrabOpen = (k) => {
    attachments.clamshell.setOpen(k);
    attachments.orangePeel.setOpen(k);
  };
  const setHookSwivel = (rad) => attachments.hook.setSwivel(rad);
  const setOutriggers = (swingT, jackT) => {
    state.swingT = clamp(swingT, 0, 1);
    state.jackT = clamp(jackT, 0, 1);
    syncGeometry();
  };
  const setSteer = (modeOrAngles, crabAngle = 0) => {
    if (Array.isArray(modeOrAngles)) {
      bogieSteerGroups.forEach((g, i) => { g.rotation.y = clamp(modeOrAngles[i] ?? 0, -PI / 2, PI / 2); });
    } else if (modeOrAngles === 'crab') {
      bogieSteerGroups.forEach((g) => { g.rotation.y = clamp(crabAngle, -PI / 2, PI / 2); });
    } else if (modeOrAngles === 'carousel') {
      bogieSteerGroups.forEach((g) => { g.rotation.y = Math.atan2(g.position.x, -g.position.z); });
    } else {
      bogieSteerGroups.forEach((g) => { g.rotation.y = 0; });
    }
  };
  const roll = (dist) => {
    const dRot = dist / MHC_SPEC.undercarriage.wheelR;
    for (const g of wheelSpinGroups) g.rotation.z -= dRot;
  };
  const setPendulum = (thetaR, thetaT) => {
    const lim = MHC_SPEC.kinematics.swayClampRad;
    pendulumGroup.rotation.z = clamp(thetaR, -lim, lim);
    pendulumGroup.rotation.x = clamp(thetaT, -lim, lim);
  };

  syncGeometry();

  return {
    group,
    anchors: {fpvUpperCabinEye, fpvLowerCabinEye, spreaderDownCam, attachedCargoAnchor},
    groups: {
      undercarriageGroup,
      superstructureGroup,
      boomGroup,
      hoistRigGroup,
      pendulumGroup,
      headblockGroup,
      spreaderRotatorGroup,
      bogieSteerGroups,
      wheelSpinGroups,
      outriggerArmGroups,
      outriggerJackGroups,
    },
    setSlew,
    setLuff,
    setHoist,
    setRotator,
    setSpreaderMode,
    setAttachment,
    setQuickCoupling,
    setGrabOpen,
    setHookSwivel,
    setOutriggers,
    setSteer,
    roll,
    setPendulum,
    update: syncGeometry,
  };
}

export {buildToyMobileHarborCrane};
