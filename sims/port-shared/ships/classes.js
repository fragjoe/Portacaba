// Vessel size classes, Indonesian pilotage/towage rules (PM 57/2015), and berth-matching helpers.
// All dimensions are real-world metres (@scale real). See reports/Aturan kapal, dermaga, dan alat.md.

/**
 * Standard vessel size classes used to validate ship-to-berth placement and tug escort sizing.
 * Ranges are [min, max] in metres (LOA, beam, draft) plus nominal capacity.
 */
export const VESSEL_CLASS = {
  // Container ships
  feeder: {label: 'Feeder', kind: 'container', loa: [100, 150], beam: [18, 23], draft: [6, 8], teu: [300, 1000]},
  feedermax: {label: 'Feedermax', kind: 'container', loa: [150, 200], beam: [23, 30], draft: [8, 10], teu: [1000, 3000]},
  panamax: {label: 'Panamax', kind: 'container', loa: [210, 294.13], beam: [28, 32.31], draft: [9, 12.04], teu: [3000, 5100]},
  postPanamax: {label: 'Post-Panamax', kind: 'container', loa: [280, 340], beam: [40, 43], draft: [13, 14.5], teu: [5100, 10000]},

  // Dry bulk & barges
  coalBarge300: {label: 'Coal Barge 300 ft', kind: 'dryBulk', loa: [88, 95], beam: [24, 27.4], draft: [4.5, 5.5], dwt: [7500, 8500]},
  miniBulker: {label: 'Mini Bulker / Coaster', kind: 'dryBulk', loa: [80, 120], beam: [14, 20], draft: [5, 8], dwt: [3000, 10000]},
  handysize: {label: 'Handysize Bulker', kind: 'dryBulk', loa: [130, 180], beam: [23, 30], draft: [9, 10.5], dwt: [10000, 40000]},
  supramax: {label: 'Handymax / Supramax', kind: 'dryBulk', loa: [150, 200], beam: [30, 32.3], draft: [10.5, 12], dwt: [40000, 60000]},
  panamaxBulk: {label: 'Panamax / Kamsarmax', kind: 'dryBulk', loa: [220, 229], beam: [32, 32.3], draft: [12, 14], dwt: [65000, 85000]},

  // Liquid bulk & gas
  cpoBarge: {label: 'CPO / Palm Oil Barge', kind: 'liquidBulk', loa: [60, 80], beam: [18, 24], draft: [3, 4.5], dwt: [2000, 6000]},
  smallTanker: {label: 'Small Chemical / Product Tanker', kind: 'liquidBulk', loa: [140, 160], beam: [22, 25], draft: [8, 9.5], dwt: [15000, 25000]},
  mrTanker: {label: 'MR Product Tanker', kind: 'liquidBulk', loa: [180, 185], beam: [30, 32], draft: [11, 12], dwt: [25000, 55000]},
  aframax: {label: 'LR2 / Aframax Tanker', kind: 'liquidBulk', loa: [230, 250], beam: [42, 44], draft: [13, 15], dwt: [80000, 120000]},
  lngMoss: {label: 'LNG Carrier (Conventional)', kind: 'gas', loa: [260, 295], beam: [43, 46], draft: [11, 12.5], m3: [125000, 180000]},
  lpgMgc: {label: 'LPG Carrier (SGC/MGC)', kind: 'gas', loa: [100, 200], beam: [16, 32], draft: [6, 11], m3: [3000, 40000]},

  // General cargo, Ro-Ro, passenger, livestock & service
  generalCargo: {label: 'General Cargo / MPP', kind: 'generalCargo', loa: [100, 150], beam: [16, 23], draft: [6, 9], dwt: [5000, 20000]},
  pctc: {label: 'PCTC (Car Carrier)', kind: 'roro', loa: [180, 200], beam: [32, 38], draft: [9, 10], ceu: [4000, 8000]},
  ropax: {label: 'Ro-Pax / Ferry', kind: 'ferry', loa: [100, 200], beam: [18, 30], draft: [5, 7]},
  cruise: {label: 'Cruise Ship (Medium)', kind: 'cruise', loa: [200, 250], beam: [28, 32], draft: [7, 9]},
  livestock: {label: 'Livestock Carrier', kind: 'livestock', loa: [100, 140], beam: [18, 22], draft: [6, 7.5]},
  asdTug: {label: 'ASD Harbour Tug', kind: 'service', loa: [24, 32], beam: [10, 12], draft: [4.5, 5.5]},
  tugBarge: {label: 'Barge Towing Tug', kind: 'service', loa: [25, 32], beam: [8, 10], draft: [3, 4]},
  pilotBoat: {label: 'Pilot Boat', kind: 'service', loa: [14, 27], beam: [4.5, 7.5], draft: [1.5, 2]},
};

/**
 * Indonesia PM 57/2015 towage requirements by vessel LOA in compulsory pilotage waters (GT >= 500).
 * @type {Array<{minLOA: number, maxLOA: number, tugs: number, minDK: number, maxDK?: number}>}
 */
export const TUG_RULES_PM57 = [
  {minLOA: 0, maxLOA: 70, tugs: 0, minDK: 0},
  {minLOA: 70, maxLOA: 100, tugs: 1, minDK: 800, maxDK: 1200},
  {minLOA: 100, maxLOA: 150, tugs: 2, minDK: 1600, maxDK: 3400},
  {minLOA: 150, maxLOA: 200, tugs: 2, minDK: 3400, maxDK: 5000},
  {minLOA: 200, maxLOA: 300, tugs: 3, minDK: 5000, maxDK: 10000},
];

/**
 * Compute mandatory pilotage (GT >= 500) and tug escort count/power per PM 57/2015.
 * @param {number} loa - Vessel length overall in metres.
 * @param {number} [gt=1000] - Gross tonnage.
 */
export function tugRequirement(loa, gt = 1000) {
  const pilotRequired = gt >= 500;
  const rule = TUG_RULES_PM57.find((r) => loa >= r.minLOA && loa <= r.maxLOA) || TUG_RULES_PM57[TUG_RULES_PM57.length - 1];
  return {pilotRequired, tugCount: rule.tugs, minPowerDK: rule.minDK, maxPowerDK: rule.maxDK ?? null};
}

/**
 * Check whether a ship ({length, draft, beam}) fits a berth slot ({length, depth, slotUnit}).
 * Uses Triatmodjo berth rules: berth length >= 1.2 * LOA and basin depth >= 1.1 * T.
 */
export function fitsBerth(ship, slot) {
  const reqLength = +(ship.length * 1.2).toFixed(1);
  const reqDepth = +(ship.draft * 1.1).toFixed(1);
  const depthOk = slot.depth >= reqDepth;
  const lengthOk = slot.length >= reqLength;
  const unit = slot.slotUnit ?? slot.length;
  const spanSlots = Math.max(1, Math.ceil(reqLength / unit));
  return {
    ok: depthOk && lengthOk,
    depthOk,
    lengthOk,
    reqLength,
    reqDepth,
    spanSlots,
  };
}
