// Quay crane spec: palette (by colour role), main dimensions QC and the human-scale constants (@scale terminal).

import {PORT} from '../../../core/style.js';
import {pick} from '../../../core/scale.js';


const PAL = {
  body: '#dcdcd8', // structure (main painted steel)
  livery: PORT.structure.hullLight, // livery (sills, cab, roof band, boom tip)
  navy: '#233754', // livery (deep accent)
  steel: PORT.structure.steel, // structure (catwalks, stairs, machinery details)
  dark: PORT.structure.steelDark, // structure (bogie frames, stays, ladders)
  beacon: PORT.signal.beacon, // signal (bumpers, aviation beacons)
  safety: PORT.signal.work, // signal (handrails, safety accents)
};

const QC = {top: 21, gird: 22.6, apex: 36, outreach: -56, back: 24, legX: 10.8, get rail() {return pick(15.24, 10);}}; // half the rail gauge: real 30.48 m

// Human-facing dimensions come from HUMAN (core/scale.js): handrail 0.6 H, door 1.15 H, rung 0.17 H.


export {PAL, QC};
