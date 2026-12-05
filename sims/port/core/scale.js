// The port's scale switch. Every page is a separate bundle, so a page chooses its scale once, before it builds anything:
//   real (default)   ISO containers and real-size machines: the scale of the port map and the bench
//   legacy           the old 1.35x "terminal" class: only the film family (port-film, port-look, port-collide), whose
//                    timetable in world/world.js is tuned to it, calls useLegacyScale() until the film is retimed
// Builders read SCALE at call time (never at import time), so the choice holds for everything built afterwards.
// See docs/0-gambaran/migrasi-skala.md.
export const SCALE = {legacy: false};

/** call once at the top of a page's entry, before any model is built */
export function useLegacyScale() {
  SCALE.legacy = true;
}

/** the value for the current scale: pick(real, legacy) */
export const pick = (real, legacy) => (SCALE.legacy ? legacy : real);

/**
 * Human-facing dimensions (AGENTS.md 1b): everything a person touches is a fraction of the person's height H. Real: a 1.75 m person;
 * legacy: the 1.35x terminal class's 2.4 m person. Getters, so they follow the page's scale at call time.
 */
export const HUMAN = {
  get H() {return pick(1.75, 2.4);},
  /** handrail height, 0.6 H */
  get RAIL() {return pick(1.05, 1.44);},
  /** man-door height, 1.15 H */
  get DOOR() {return pick(2.0, 2.76);},
  /** vertical-ladder rung pitch, 0.17 H */
  get RUNG() {return pick(0.3, 0.4);},
  /** stair rise per step, 0.1 H */
  get RISE() {return pick(0.18, 0.24);},
};
