// MHC spec: palette (by colour role) and the real-world dimensions and working ranges.

import {PORT} from '../../../core/style.js';

const PI = Math.PI;

const PAL = {
  body: '#d6a22c', // signal: MHC yellow/ochre
  chassis: '#2d3b55', // structure: undercarriage dark slate
  house: '#e4e5ea', // structure: machinery house & cabin shell
  steel: PORT.structure.steel, // structure: lattice & catwalks
  steelDark: PORT.structure.steelDark, // structure: dark steel fittings
  wire: PORT.structure.wire, // structure: hoist wire ropes
  rubber: PORT.ground.rubber, // ground: tyres & pads
  signal: PORT.signal.work, // signal: safety yellow
  beacon: PORT.signal.beacon, // signal: aviation warning red
};

const MHC_SPEC = {
  undercarriage: {
    chassisL: 18.6,
    totalL: 19.2,
    chassisW: 6.4,
    stowedW: 7.8,
    clearance: 0.8,
    deckY: 2.6,
    axleLines: 8,
    axleXs: [7.175, 5.125, 3.075, 1.025, -1.025, -3.075, -5.125, -7.175],
    trackW: 5.0,
    wheelR: 0.76,
    tireW: 0.42,
    dualGap: 0.12,
  },
  outrigger: {
    hingeX: 2.2,
    hingeY: 2.15,
    hingeZ: 3.55,
    armL: 6.0,
    deployAngle: Math.atan2(3.45, 4.8), // pads at z = +-7.00, x = +-7.00 (14.0 x 14.0 m)
    jackStroke: 1.65,
    padSize: 2.4,
    padH: 0.25,
  },
  superstructure: {
    slewY: 3.6,
    slewR: 2.3,
    tailR: 8.2,
    towerX: -1.0,
    towerTopY: 36.4,
    upperCabY: 23.4,
    lowerCabY: 4.2,
  },
  boom: {
    footX: 2.5,
    footY: 18.0,
    length: 52.3,
    alphaMin: (13.0 * PI) / 180,
    alphaMax: (81.3 * PI) / 180,
    cylTowerX: 4.0,
    cylTowerY: 8.0,
    cylZ: 1.25,
    cylBoomS: 13.5,
    cylBoomN: -0.95,
  },
  hoist: {
    sheaveR: 0.6,
    ropeGap2: 1.4,
    ropeGap4Out: 1.8,
    ropeGap4In: 0.6,
    lRopeMin: 4.5,
    lRopeMax: 75.0,
    spreaderTeleZ: {20: 0.0, 40: 3.066, 45: 3.828},
  },
  kinematics: {
    hoistMaxSpeed: 2.0,
    slewMaxSpeed: 0.168,
    luffMaxSpeed: 0.038,
    travelMaxSpeed: 1.39,
    rotatorMaxSpeed: 0.188,
    zetaPassive: 0.03,
    zetaActive: 0.45,
    swayClampRad: (12.0 * PI) / 180,
  },
};


export {MHC_SPEC, PAL};
