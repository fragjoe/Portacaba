// Portmap section: the map labels.

import {PB} from '../pb-layout.js';
import {P} from '../geometry.js';

export async function buildLabels({onStep, label, ticks}) {
  await onStep?.(76, 'Routes & Labels');
  // ---------------------------------------------------------------- labels
  const L = (t, px, py, y, s) => label(t, ...P(px, py), y, s);
  L('Tank Farm · LNG · minyak · CPO', 165, 435, 110, 1.2);
  L('Dermaga T · dolphin barat · CPO timur', 185, 220, 90, 1.0);
  L('Layby · Patroli & Fire-Tug', 440, 174, 55, 0.85);
  L('Jari A (228 m) · batubara barat · silo timur', 256, 330, 80, 1);
  L('Jari B · peti kemas', 332, 330, 90, 1.1);
  L('Jari C · multipurpose', 408, 330, 80, 1);
  L('Ro-Ro · parkir mobil', 466, 425, 50, 0.9);
  L('Karantina hewan', 230, 405, 40, 0.7);
  L('Backland · logistik', 340, 440, 50, 0.9);
  label('Gerbang masuk', -100, 600, 40, 0.8);
  label('Parkir truk', -120, 68, 30, 0.7);
  label('Gate B masuk', PB.gateIn, PB.laneZ, 30, 0.7);
  label('Gate B keluar', PB.gateOut, PB.laneZ, 30, 0.7);
  label('Parkir traktor', -65, -20, 25, 0.6);
  label('Parkir alat', 62, -20, 25, 0.6);
  label('Blok straddle carrier', PB.blocks[1], -457, 30, 0.7);
  label('Gerbang keluar · X-ray', 300, 560, 40, 0.8);
  label('Gerbang energi', -880, 250, 40, 0.8);
  L('Depo kereta', 264, 480, 50, 0.8);
  L('Terminal cruise', 518, 330, 60, 0.8);
  L('Terminal Ro-Pax', 560, 295, 50, 0.8);
  L('Pinisi · pelabuhan ikan', 620, 296, 50, 0.8);
  L('Marina', 589, 256, 30, 0.7);
  L('Kota', 600, 400, 90, 1);
  L('Pintu masuk', 285, 160, 40, 0.9);
  L('Alur masuk', 285, 95, 40, 0.9);
  L('Pilot boarding ground', 335, 80, 40, 0.8);
  L('Siaga tug', 303, 191, 30, 0.7);
  L('Tambatan tunggu', 403, 232, 30, 0.7);
  L('Kolam putar 1', 316, 242, 30, 0.8);
  L('Kolam putar 2', 463, 292, 30, 0.8);
  L('Anchorage kargo + karantina', 526, 104, 60, 1.1);
  L('Anchorage tanker / berbahaya', 108, 84, 60, 1);
  L('Area STS transfer', 80, 162, 40, 0.8);
  L('Transshipment tongkang', 79, 381, 40, 0.8);

  const spots = [
    {name: 'Overview', x: 0, z: -400, d: 3300},
    {name: 'Pintu masuk + alur', x: P(285, 130)[0], z: P(285, 130)[1], d: 1000},
    {name: 'Zona energi', x: -920, z: -550, d: 1300},
    {name: 'Jari A · curah', x: -456, z: -300, d: 800},
    {name: 'Jari B · peti kemas', x: 0, z: -300, d: 850},
    {name: 'Jari C · multipurpose', x: 460, z: -300, d: 750},
    {name: 'Ro-Ro + feri', x: 1020, z: -320, d: 950},
    {name: 'Teluk kota · cruise', x: 1060, z: -340, d: 780},
    {name: 'Backland + depo kereta', x: -100, z: 480, d: 1100},
    {name: 'Anchorage', x: 900, z: -1750, d: 1700},
  ];
  const tick = (t) => {
    for (const f of ticks) f(t);
  };
  tick(0);
  return {spots, tick};
}
