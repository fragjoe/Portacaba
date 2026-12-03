// Declarative berth slot registry for Portline's multi-terminal layout (v3 active + v4 modular expansion).
// Separating berth metadata from portmap/index.js lets placement and validation (fitsBerth) run without
// hardcoding dimensions inside geometry builders.
import {P} from './geometry.js';
import {PB} from './pb-layout.js';

const PI = Math.PI;
const [lngX, lngZ] = P(129, 325);
const [oilX, oilZ] = P(133, 265);

/**
 * All berth slots across the port (Denah Pembaharuan v4).
 * `status: 'active'` = built in portmap/index.js; `'planned'` = future expansion.
 */
export const BERTHS = [
  // Dermaga T Barat (Sisi Barat = Dolphin Jetties; Sisi Timur = Tongkang CPO)
  {id: 'EN-LNG-1', pier: 'dermagaT', terminal: 'gas', x: lngX, z: lngZ, ry: PI / 2, length: 320, depth: 14, slotUnit: 320, kind: 'jetty', status: 'active'},
  {id: 'EN-OIL-1', pier: 'dermagaT', terminal: 'liquidBulkGeneral', x: oilX, z: oilZ, ry: PI / 2, length: 280, depth: 14.5, slotUnit: 280, kind: 'jetty', status: 'active'},
  {id: 'DT-CPO-1', pier: 'dermagaT', terminal: 'liquidBulkFinger', x: -806, z: -660, ry: PI / 2, length: 120, depth: 6, slotUnit: 120, kind: 'quay', status: 'active'},
  {id: 'DT-CPO-2', pier: 'dermagaT', terminal: 'liquidBulkFinger', x: -806, z: -480, ry: PI / 2, length: 120, depth: 6, slotUnit: 120, kind: 'quay', status: 'active'},

  // Jari A (228x570 m = Jari C; Barat = Batubara Kotor; Timur = Silo & Gudang Bersih; Kepala = Ternak)
  {id: 'A-W1', pier: 'A', terminal: 'dryBulkDirty', x: -588, z: -300, ry: PI / 2, length: 285, depth: 12, slotUnit: 120, kind: 'quay', status: 'active'},
  {id: 'A-E1', pier: 'A', terminal: 'dryBulkClean', x: -320, z: -340, ry: -PI / 2, length: 285, depth: 13, slotUnit: 120, kind: 'quay', status: 'active'},
  {id: 'A-H1', pier: 'A', terminal: 'livestock', x: -456, z: -602, ry: 0, length: 150, depth: 8, slotUnit: 150, kind: 'quay', status: 'active'},

  // Jari B (Locked Anchor: Petikemas)
  {id: 'B-W1', pier: 'B', terminal: 'container', x: -PB.shipX, z: PB.berths[0], ry: PI / 2, length: 285, depth: 14, slotUnit: 150, kind: 'quay', status: 'active'},
  {id: 'B-W2', pier: 'B', terminal: 'container', x: -PB.shipX, z: PB.berths[1], ry: PI / 2, length: 285, depth: 14, slotUnit: 150, kind: 'quay', status: 'active'},
  {id: 'B-E1', pier: 'B', terminal: 'container', x: PB.shipX, z: PB.berths[0], ry: PI / 2, length: 285, depth: 14, slotUnit: 150, kind: 'quay', status: 'active'},
  {id: 'B-E2', pier: 'B', terminal: 'container', x: PB.shipX, z: PB.berths[1], ry: PI / 2, length: 285, depth: 14, slotUnit: 150, kind: 'quay', status: 'active'},

  // Jari C (General Cargo / Multipurpose)
  {id: 'C-W1', pier: 'C', terminal: 'generalCargo', x: 330, z: -480, ry: PI / 2, length: 180, depth: 11, slotUnit: 120, kind: 'quay', status: 'active'},
  {id: 'C-W2', pier: 'C', terminal: 'generalCargo', x: 330, z: -300, ry: PI / 2, length: 180, depth: 11, slotUnit: 120, kind: 'quay', status: 'active'},
  {id: 'C-W3', pier: 'C', terminal: 'generalCargo', x: 330, z: -120, ry: PI / 2, length: 180, depth: 11, slotUnit: 120, kind: 'quay', status: 'active'},
  {id: 'C-E1', pier: 'C', terminal: 'generalCargo', x: 582, z: -420, ry: -PI / 2, length: 220, depth: 11, slotUnit: 120, kind: 'quay', status: 'active'},
  {id: 'C-E2', pier: 'C', terminal: 'generalCargo', x: 582, z: -220, ry: -PI / 2, length: 220, depth: 11, slotUnit: 120, kind: 'quay', status: 'active'},

  // Teluk Timur (Cruise menyamping dekat Ro-Ro; Ro-Pax di dermaga lurus utara)
  {id: 'EB-RORO-1', pier: 'eastBay', terminal: 'roro', x: 747, z: -18, ry: 0, length: 250, depth: 11, slotUnit: 250, kind: 'ramp', status: 'active'},
  {id: 'EB-CRUISE-1', pier: 'eastBay', terminal: 'cruise', x: 984, z: -320, ry: PI / 2, length: 280, depth: 10, slotUnit: 280, kind: 'quay', status: 'active'},
  {id: 'EB-ROPAX-1', pier: 'eastBay', terminal: 'ferry', x: 1190, z: -542, ry: -PI / 2, length: 150, depth: 7.5, slotUnit: 150, kind: 'quay', status: 'active'},
];

/** Filter berths by terminal type and optional status ('active' | 'planned'). */
export function berthsFor(terminal, status) {
  return BERTHS.filter((b) => b.terminal === terminal && (!status || b.status === status));
}
