// Portline's machines: the container terminal's equipment, toy-scale in the toy kit's language (chunky bevels,
// matte paint with a soft clearcoat, dark tyres with light hubs, dark glass, crisp prints). Yellow only on the machines
// that lift (reach stacker, straddle carrier, empty handler, RTG, the spreaders); trucks in blue / white / teal.
//
// Toy metres, y up, nose toward +x, right side +z, origin on the ground at the vehicle's centre (or as noted).
// Scale contract (shared with infra.js): a 40 ft box is 16.0 x 3.6 x 3.4 (L x H x W), a 20 ft box 8.0; chassis decks at
// y = 1.5, so a box on a chassis tops out at 5.1. Every mover returns {group, roll(d), ...}.
//
// Barrel re-export: vehicles/tractors.js, vehicles/trailers.js, vehicles/lift-machines.js, vehicles/police.js,
// vehicles/parts.js (the shared spreader). ISO containers live in props.js (they are cargo, not a vehicle).
export * from './vehicles/tractors.js';
export * from './vehicles/trailers.js';
export * from './vehicles/lift-machines.js';
export * from './vehicles/parts.js';
export * from './vehicles/police.js';
export * from './vehicles/bulk-vehicles.js';
export * from './vehicles/gc-vehicles.js';
export * from './vehicles/yard-vehicles.js';
export * from './vehicles/grain-tipper/index.js';
