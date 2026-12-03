// Portline's look kit: the single door through which port-shared gets its colours and materials.
// Re-exports the shared toy helpers (TOY, toyMat, rbox, ...) from airport-shared and adds PORT, the port's own palette,
// grouped by what a colour is for. Rule of area: the larger the surface, the quieter the colour (see AGENTS.md section 2).
// Values here are the ones the port already uses; add a colour only when two or more files need it.
export * from '../../airport-shared/style.js';

export const PORT = {
  // ground & surfaces (largest areas, low saturation)
  ground: {concrete: '#aca9a2', kerb: '#9c9b95', rail: '#3d4149', rubber: '#1d2026'},
  // water (desaturated teal-navy, three depth layers)
  water: {surface: '#284554', deep: '#1f3542', floor: '#182934'},
  // structure (steel, walls, hulls' dark paint)
  structure: {steel: '#545d68', steelDark: '#353b44', wire: '#7d8794', hull: '#25354d', hullLight: '#2f486d'},
  // vegetation (natural muted greens, bark; accents only on small parts)
  vegetation: {leaf: ['#4b6938', '#587942', '#66894d'], pine: ['#446245', '#50704e'], bark: '#5e3e2f', barkRed: '#8a5138'},
  // signal & safety (saturated, small parts only)
  signal: {cope: '#d49b27', beacon: '#e5484d', work: '#f2b33a'},
};

/**
 * Scale classes and the person who fits each (toy metres). `k` is the class's size against the real thing, measured from
 * what the port already has: containers 3.6 m high vs ISO 2.59 m (k ~ 1.35), GSE ~ 1.5, cars/ships/houses ~ 1.
 * A person is built at 1.75 m and placed with scale = human/1.75; every human-facing feature is a fraction of the
 * human height (see AGENTS.md section 1b), so it stays right in any class.
 */
export const SCALE_CLASS = {
  terminal: {k: 1.35, human: 2.4}, // containers, chassis, terminal tractors, reach stackers, gates, quay cranes
  gse: {k: 1.5, human: 2.6}, // the airport-derived ground equipment in gse.js
  real: {k: 1.0, human: 1.75}, // cars, police cruiser, ships' decks and houses, trees, fences
};
