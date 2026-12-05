// Portline's Mobile Harbor Crane (MHC, Liebherr LHM 550 / Konecranes Gottwald ESP.7 class). @scale real.
//   buildToyMobileHarborCrane(opts) -> {group, anchors, groups, setSlew, setLuff, setHoist, setRotator,
//                                       setSpreaderMode, setOutriggers, setSteer, roll, setPendulum, update}
// The code lives in mhc/ (spec, textures, statics, crane); attachments in mhc-attachments.js.

export {MHC_SPEC} from './mhc/spec.js';
export {buildToyMobileHarborCrane} from './mhc/crane.js';
