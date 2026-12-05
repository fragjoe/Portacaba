// Fittings shared by 2+ port vehicles: the telescopic 40 ft top-lift spreader (reach stacker, straddle carrier,
// empty handler, RTG) and the yard crane's own gantry spreader (infra.js's STS/RTG cranes).
import {mats} from '../../core/parts.js';
import {BOX} from '../props.js';

// ================================================================ the 40 ft spreader (shared by every lifting machine)
/** a telescopic top-lift spreader: a yellow main frame along local z (the box's length lies across the machine),
 *  two extending end beams with twistlocks and flippers. Origin at its underside centre. */
export function spreaderGeo(P, len = BOX.L40, {headY = 0.9} = {}) {
  const M = mats();
  const hz = len / 2;
  const hw = BOX.W / 2; // the end beams span the box width, the twistlocks sit at its corner castings
  P.ext(M.yellow, -0.55, 0.55, 0.15, 0.85, -hz * 0.42, hz * 0.42, 0.12);
  for (const s of [-1, 1]) {
    P.ext(M.yellow, -0.4, 0.4, 0.22, 0.7, s > 0 ? hz * 0.4 : -hz + 0.25, s > 0 ? hz - 0.25 : -hz * 0.4, 0.1);
    P.ext(M.yellow, -(hw - 0.05), hw - 0.05, 0.05, 0.6, s * (hz - 0.3) - 0.3, s * (hz - 0.3) + 0.3, 0.12);
    for (const xs of [-1, 1]) P.ext(M.ink, xs * (hw - 0.25) - 0.12, xs * (hw - 0.25) + 0.12, -0.05, 0.08, s * (hz - 0.2) - 0.12, s * (hz - 0.2) + 0.12, 0.02);
  }
  P.ext(M.ink, -0.7, 0.7, 0.8, headY, -1.2, 1.2, 0.12);
}
