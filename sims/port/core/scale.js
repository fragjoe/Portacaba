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
