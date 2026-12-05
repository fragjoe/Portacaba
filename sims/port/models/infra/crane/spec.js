// Quay crane spec: palette (by colour role), main dimensions QC and the human-scale constants (@scale terminal).

import {PORT} from '../../../core/style.js';


const PAL = {
  body: '#dcdcd8', // structure (main painted steel)
  livery: PORT.structure.hullLight, // livery (sills, cab, roof band, boom tip)
  navy: '#233754', // livery (deep accent)
  steel: PORT.structure.steel, // structure (catwalks, stairs, machinery details)
  dark: PORT.structure.steelDark, // structure (bogie frames, stays, ladders)
  beacon: PORT.signal.beacon, // signal (bumpers, aviation beacons)
  safety: PORT.signal.work, // signal (handrails, safety accents)
};

const QC = {top: 21, gird: 22.6, apex: 36, outreach: -56, back: 24, legX: 10.8, rail: 10};

// @scale terminal (H = 2.4 m): handrail = 1.44 m, catwalk = 1.2 m, door = 2.76 x 1.2 m, ladder rung = 0.4 m.
const H_TERM = 2.4;
const RAIL_H = 0.6 * H_TERM; // 1.44 m


export {H_TERM, PAL, QC, RAIL_H};
