// Quick-change load attachments and quay parking cradles for the Mobile Harbor Crane (MHC).
// @scale real (1 unit = 1 m), coupling datum at local y = 0 (rotator underside), resting on cradle at y = 0.
import * as THREE from 'three';
import {PORT, toyMat} from '../../core/style.js';
import {tpl, rb, cylG, canvasTex, decalMat} from '../../core/parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const PAL = {
  body: '#d6a22c', // signal: MHC yellow
  signal: PORT.signal.work, // signal: safety yellow
  steel: PORT.structure.steel, // structure: steel
  dark: PORT.structure.steelDark, // structure: dark steel
  beacon: PORT.signal.beacon, // signal: latch/warning red
};

function chevronTex() {
  return canvasTex('mhc-att-chevron', 256, 64, (g, w, h) => {
    g.fillStyle = PAL.signal;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d2026';
    for (let x = -h; x < w + h; x += 32) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 16, h);
      g.lineTo(x + 16 + h, 0);
      g.lineTo(x + h, 0);
      g.closePath();
      g.fill();
    }
  }, {repeat: true});
}

function addAdapterPlate(P, darkMat, steelMat) {
  // Standardized top ISO quick-coupling plate at y = -0.18..0.0 with 4 guide pockets
  P.ext(darkMat, -0.9, 0.9, -0.18, 0.0, -0.9, 0.9, 0.04);
  for (const sx of [-0.65, 0.65]) {
    for (const sz of [-0.65, 0.65]) {
      P.cyl(steelMat, 0.14, 0.18, 0.12, sx, 0.04, sz, 'y', 10);
    }
  }
}

/** 1. Telescopic Container Spreader (20ft / 40ft / 45ft) */
export function buildSpreaderAttachment({color = PAL.body} = {}) {
  const group = new THREE.Group();
  const accMat = toyMat(color, {paint: true, rough: 0.5});
  const sigMat = toyMat(PAL.signal, {paint: true, rough: 0.5});
  const darkMat = toyMat(PAL.dark, {paint: true, rough: 0.6});
  const steelMat = toyMat(PAL.steel, {paint: true, rough: 0.55});
  const teleZ = {20: 0.0, 40: 3.066, 45: 3.828};

  tpl(`mhc-att-spreader-main|${color}`, (P) => {
    addAdapterPlate(P, darkMat, steelMat);
    P.ext(accMat, -1.22, 1.22, -1.15, -0.18, -2.7, 2.7, 0.1);
  }, group);

  const buildEndBeam = (sign) => {
    const g = new THREE.Group();
    group.add(g);
    const xOff = sign * 0.52;
    tpl(`mhc-att-spreader-end|${sign}|${color}`, (P) => {
      P.ext(accMat, xOff - 0.34, xOff + 0.34, -1.02, -0.32, sign > 0 ? -1.4 : -2.7, sign > 0 ? 2.7 : 1.4, 0.05);
      P.ext(sigMat, -1.28, 1.28, -1.15, -0.15, sign * 2.7, sign * 3.05, 0.08);
      for (const sx of [-1.1295, 1.1295]) {
        P.cyl(darkMat, 0.09, 0.09, 0.22, sx, -1.22, sign * 2.9265, 'y', 10);
        P.ext(darkMat, sx * 1.12 - 0.08, sx * 1.12 + 0.08, -1.45, -0.95, sign * 3.04, sign * 3.18, 0.02);
      }
    }, g);
    return g;
  };
  const beamPosZ = buildEndBeam(1);
  const beamNegZ = buildEndBeam(-1);

  const setMode = (ft = 40) => {
    const dz = teleZ[ft] ?? 3.066;
    beamPosZ.position.z = dz;
    beamNegZ.position.z = -dz;
  };
  setMode(40);

  return {group, kind: 'spreader', ropeMode: 2, height: 1.35, setMode};
}

/** 2. Heavy-Lift Ramshorn Hook Block (144 t) with forged double-curve hooks and seated safety latches */
export function buildHookAttachment() {
  const group = new THREE.Group();
  const darkMat = toyMat(PAL.dark, {paint: true, rough: 0.6});
  const steelMat = toyMat(PAL.steel, {paint: true, rough: 0.45, metal: 0.35});
  const latchMat = toyMat(PAL.beacon, {paint: true, rough: 0.45});
  const chev = decalMat(chevronTex(), {opaque: true});

  tpl('mhc-att-hook-top', (P) => {
    addAdapterPlate(P, darkMat, steelMat);
    P.ext(darkMat, -0.78, 0.78, -1.52, -0.18, -0.68, 0.68, 0.12);
    for (const sz of [-0.69, 0.69]) P.print(chev, 1.34, 0.52, 0, -0.85, sz, sz > 0 ? 0 : PI);
    P.cyl(steelMat, 0.38, 0.38, 0.42, 0, -1.72, 0, 'y', 16);
  }, group);

  const swivelGroup = new THREE.Group();
  swivelGroup.position.set(0, -1.92, 0);
  group.add(swivelGroup);
  tpl('mhc-att-ramshorn-v2', (P) => {
    P.cyl(steelMat, 0.22, 0.28, 0.72, 0, -0.34, 0, 'y', 14);
    for (const sz of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        V3(0, -0.58, 0),
        V3(0, -1.05, sz * 0.22),
        V3(0, -1.36, sz * 0.68),
        V3(0, -1.16, sz * 1.12),
        V3(0, -0.72, sz * 1.02),
      ]);
      P.add(steelMat, new THREE.TubeGeometry(curve, 14, 0.15, 10, false), 0, 0, 0);
      // Forged tip knob & seated spring safety latch from shank collar to hook tip
      P.add(steelMat, new THREE.SphereGeometry(0.14, 10, 8), 0, -0.72, sz * 1.02);
      P.rod(latchMat, [0, -0.45, sz * 0.22], [0, -0.72, sz * 0.98], 0.032, 6);
    }
  }, swivelGroup);

  return {
    group,
    kind: 'hook',
    ropeMode: 2,
    height: 3.45,
    setSwivel: (rad) => { swivelGroup.rotation.y = rad; },
  };
}

/** 3. 4-Rope Mechanical Clamshell Grab (38 m3) with curved scoop shells and real 4-bar linkage */
export function buildClamshellAttachment({color = PAL.body} = {}) {
  const group = new THREE.Group();
  const accMat = toyMat(color, {paint: true, rough: 0.52});
  const darkMat = toyMat(PAL.dark, {paint: true, rough: 0.6});
  const steelMat = toyMat(PAL.steel, {paint: true, rough: 0.55});

  // Curved scoop shell shape in YZ plane (extruded along X)
  const makeShellGeo = (sign) => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.1);
    s.quadraticCurveTo(sign * 1.25, -0.15, sign * 1.48, -0.95);
    s.lineTo(sign * 1.38, -1.55);
    s.quadraticCurveTo(sign * 0.72, -1.78, sign * 0.06, -1.62);
    s.quadraticCurveTo(sign * 0.58, -1.25, 0, -0.1);
    const g = new THREE.ExtrudeGeometry(s, {depth: 2.7, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2});
    g.translate(0, 0, -1.35);
    // -90 deg maps shape +x to world +z, so jaw `sign` really sits on the +sign*z side (its lip and arm pin do too);
    // +90 mirrored the shell to the far side, so it scissored through its twin when opening and the arm pins hung in air.
    g.rotateY(-PI / 2); // profile in YZ, width along X in [-1.35, +1.35]
    return g;
  };

  tpl('mhc-att-clamshell-head-v2', (P) => {
    addAdapterPlate(P, darkMat, steelMat);
    // Upper holding headframe + guide column
    P.ext(darkMat, -0.72, 0.72, -0.72, -0.18, -0.72, 0.72, 0.08);
    P.ext(steelMat, -0.22, 0.22, -1.65, -0.72, -0.22, 0.22, 0.04);
  }, group);

  // Sliding lower sheave beam (moves vertically as closing ropes pull)
  const lowerBeam = new THREE.Group();
  group.add(lowerBeam);
  tpl('mhc-att-clamshell-lower-beam-v2', (P) => {
    P.ext(darkMat, -0.58, 0.58, -0.22, 0.22, -0.45, 0.45, 0.06);
    P.cyl(steelMat, 0.16, 0.16, 1.35, 0, 0, 0, 'z', 12);
    // telescoping guide rod sliding inside the head column (column y -1.65..-0.72, half 0.22): engaged at every opening
    P.cyl(steelMat, 0.15, 0.15, 1.1, 0, 0.55, 0, 'y', 12);
  }, lowerBeam);

  const buildJaw = (sign) => {
    const j = new THREE.Group();
    group.add(j);
    tpl(`mhc-att-clamshell-jaw-v3|${sign}|${color}`, (P) => {
      P.add(accMat, makeShellGeo(sign), 0, 0, 0);
      // Hardened steel cutting lip at bottom inner edge
      P.ext(darkMat, -1.38, 1.38, -1.72, -1.56, sign * 0.02, sign * 0.26, 0.02);
    }, j);
    return j;
  };
  const jawPosZ = buildJaw(1);
  const jawNegZ = buildJaw(-1);

  // 4 articulated upper strut arms connecting upper headframe (y = -0.52) to outer jaw shoulders
  const struts = [];
  for (const sx of [-0.68, 0.68]) {
    for (const szSign of [-1, 1]) {
      const m = new THREE.Mesh(cylG(0.07, 0.07, 1, 8), steelMat);
      group.add(m);
      struts.push({m, sx, szSign});
    }
  }

  const _pTop = V3();
  const _pJaw = V3();
  const _dir = V3();
  const _up = V3(0, 1, 0);
  const _eul = new THREE.Euler();

  // Rigid 4-bar: arm pins on the headframe (TOP) and on each jaw (SHOULDER, jaw-local, inside the shell solid).
  // The arm length is fixed at the closed pose; for every opening angle the hinge (lower beam) height is solved so
  // |top - shoulder| stays equal to ARM_L, i.e. the hinge drops as the closing ropes pay out (real clamshell action).
  const TOP_Y = -0.52, TOP_Z = 0.55, SH_X = 1.85, SH_Y = -0.78, SH_Z = 1.28;
  const PIVOT_CLOSED = -1.35;
  const MAX_ANG = (44 * PI) / 180;
  const shoulder = (out, sx, s, ang, pivotY) => {
    _eul.set(s > 0 ? -ang : ang, 0, 0);
    return out.set(sx * SH_X, SH_Y, s * SH_Z).applyEuler(_eul).setY(out.y + pivotY);
  };
  const DX = 0.68 * (SH_X - 1); // constant x run of each arm
  const ARM_L = shoulder(V3(), 0.68, 1, 0, PIVOT_CLOSED).distanceTo(V3(0.68, TOP_Y, TOP_Z));
  const pivotFor = (ang) => {
    const yz = shoulder(_pJaw, 0.68, 1, ang, 0); // pivot-relative shoulder
    const dz = yz.z - TOP_Z;
    return TOP_Y - yz.y - Math.sqrt(Math.max(0, ARM_L * ARM_L - DX * DX - dz * dz));
  };

  const setOpen = (k = 0.25) => {
    const t = clamp(k, 0, 1);
    const ang = t * MAX_ANG;
    const pivotY = pivotFor(ang);
    lowerBeam.position.y = pivotY;
    jawPosZ.position.y = pivotY;
    jawNegZ.position.y = pivotY;
    jawPosZ.rotation.x = -ang;
    jawNegZ.rotation.x = ang;

    // Update 4-bar linkage struts between upper headframe and rotating jaw outer corners
    for (const st of struts) {
      _pTop.set(st.sx, TOP_Y, st.szSign * TOP_Z);
      const jaw = st.szSign > 0 ? jawPosZ : jawNegZ;
      _pJaw.set(st.sx * SH_X, SH_Y, st.szSign * SH_Z).applyEuler(jaw.rotation).add(jaw.position);
      _dir.copy(_pJaw).sub(_pTop);
      const len = _dir.length();
      st.m.position.copy(_pTop).addScaledVector(_dir, 0.5);
      st.m.quaternion.setFromUnitVectors(_up, _dir.normalize());
      st.m.scale.set(1, len, 1);
    }
  };
  setOpen(0.25);

  return {group, kind: 'clamshell', ropeMode: 4, height: 3.35, armLength: ARM_L, pivotFor, setOpen};
}

/** 4. Orange Peel (Polyp) Scrap Grab with 6 curved tapered steel claw blades */
export function buildOrangePeelAttachment({color = PAL.body} = {}) {
  const group = new THREE.Group();
  const accMat = toyMat(color, {paint: true, rough: 0.52});
  const darkMat = toyMat(PAL.dark, {paint: true, rough: 0.6});
  const steelMat = toyMat(PAL.steel, {paint: true, rough: 0.55});

  const makeClawGeo = () => {
    const s = new THREE.Shape();
    s.moveTo(-0.1, 0.08);
    s.quadraticCurveTo(0.68, -0.35, 0.62, -1.05);
    s.quadraticCurveTo(0.35, -1.65, -0.15, -1.85);
    s.quadraticCurveTo(0.15, -1.35, 0.22, -0.85);
    s.quadraticCurveTo(0.25, -0.35, -0.1, 0.08);
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.28, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2});
    g.translate(0, 0, -0.14);
    return g;
  };

  tpl(`mhc-att-polyp-body-v2|${color}`, (P) => {
    addAdapterPlate(P, darkMat, steelMat);
    P.cyl(darkMat, 0.78, 0.94, 1.35, 0, -0.85, 0, 'y', 16);
    P.cyl(accMat, 0.86, 0.86, 0.32, 0, -1.38, 0, 'y', 16);
  }, group);

  const tines = [];
  for (let i = 0; i < 6; i++) {
    const yaw = (i * PI) / 3;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(yaw) * 0.74, -1.42, Math.sin(yaw) * 0.74);
    pivot.rotation.y = -yaw;
    group.add(pivot);
    const blade = new THREE.Group();
    pivot.add(blade);
    tpl(`mhc-att-polyp-claw-v2|${color}`, (P) => {
      P.add(accMat, makeClawGeo(), 0, 0, 0);
      P.add(darkMat, rb(0.22, 0.34, 0.22, 0.04), -0.04, -1.68, 0);
    }, blade);
    tines.push(blade);
  }

  const setOpen = (k = 0.25) => {
    const ang = clamp(k, 0, 1) * ((46 * PI) / 180);
    for (const b of tines) b.rotation.z = ang;
  };
  setOpen(0.25);

  return {group, kind: 'orangePeel', ropeMode: 4, height: 3.3, setOpen};
}

/** Quay Storage Cradle Rack for parked MHC attachments at y = 0 */
export function buildToyMHCQuayCradle({slots = ['spreader', 'hook', 'clamshell', 'orangePeel']} = {}) {
  const group = new THREE.Group();
  const steelMat = toyMat(PAL.steel, {paint: true, rough: 0.62});
  const darkMat = toyMat(PAL.dark, {paint: true, rough: 0.65});
  const sigMat = toyMat(PAL.signal, {paint: true, rough: 0.5});
  const bayW = 7.0;
  const totalW = slots.length * bayW;

  tpl(`mhc-quay-cradle-v2|${slots.length}`, (P) => {
    P.ext(darkMat, -2.7, 2.7, 0.0, 0.22, -totalW * 0.5, totalW * 0.5, 0.04);
    for (let i = 0; i < slots.length; i++) {
      const cz = -totalW * 0.5 + (i + 0.5) * bayW;
      for (const sx of [-1.85, 1.85]) {
        for (const sz of [-1.75, 1.75]) {
          P.cyl(steelMat, 0.1, 0.12, 1.15, sx, 0.6, cz + sz, 'y', 8);
          P.cyl(sigMat, 0.12, 0.06, 0.22, sx, 1.25, cz + sz, 'y', 8);
        }
      }
      P.ext(steelMat, -1.75, 1.75, 0.22, 0.55, cz - 1.65, cz - 1.4, 0.03);
      P.ext(steelMat, -1.75, 1.75, 0.22, 0.55, cz + 1.4, cz + 1.65, 0.03);
    }
  }, group);

  const bayMap = new Map();
  slots.forEach((kind, i) => {
    const cz = -totalW * 0.5 + (i + 0.5) * bayW;
    const mount = new THREE.Group();
    mount.position.set(0, 0.55, cz);
    group.add(mount);
    bayMap.set(kind, {mount, localPos: new THREE.Vector3(0, 0.55, cz), kind});
  });

  return {group, bays: bayMap, bayWidth: bayW};
}
