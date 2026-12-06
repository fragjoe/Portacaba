// Portline's ships and harbour craft, shaped after real vessels and finished in the kit's toy language (matte paint,
// soft edges, few colours). Every hull is lofted from real proportions: a raked stem with flare and a bulbous bow, a
// parallel midbody with a bilge radius, a stern that narrows below the water and cuts up to the transom, antifouling
// red below the waterline, a rudder and a propeller. Origin on the waterline, bow toward +x, starboard toward +z.
//
//   buildToyShip({name})            -> container ship (the film's AURORA MERIDIAN); SHIP holds its measures
//   buildToyGearedContainerShip()   -> smaller geared container ship, two shipboard cranes, fully loaded
//   buildToyCargoShip()             -> general cargo ship with three deck cranes
//   buildToyBulkCarrier()           -> gearless bulk carrier, seven raised hatch covers
//   buildToyOilTanker()             -> crude tanker: green deck, pipe runs, manifold cranes, catwalk
//   buildToyLNGCarrier()            -> Moss-type LNG carrier, four spherical tanks under covers
//   buildToyPassengerShip()         -> cruise / passenger ship, a tall white superstructure with lifeboats
//   buildToyRoRo()                  -> pure car and truck carrier: a box hull, stern quarter ramp
//   buildToyFerry()                 -> Ro-Pax ferry: car deck, bow visor and stern ramp down, passenger decks
//   buildToyTugboat({name})         -> ASD harbour tug: bow fender, high wheelhouse, two azimuth thrusters
//   buildToyPilotBoat()             -> pilot launch: deep-V hull, fender collar, PILOT on the cabin
//   buildWaterline(ship, {y, wake}) -> {mesh, tick(t)} foam round the hull where the water meets it (local y), a wake
// Each returns {group, draft, length, beam, hull, ...}; the harbour craft add bob(t). Every builder takes
// hull: {bow, stern, rake, bulb, bulbB, bulbZ, flare, entry, sheer, sheerLen, bilge, transom, rise} to override its hull form (the
// bench's panel uses it); hull.params holds the factors in effect.
//
// Barrel re-export: ships/hull.js (the hull form), ships/fittings.js, ships/superstructure.js, ships/deck-fittings.js,
// ships/crane.js, ships/forecastle.js (shared sub-assemblies), one file per vessel type, and ships/waterline.js.
export {VESSEL_CLASS, TUG_RULES_PM57, tugRequirement, fitsBerth} from './ships/classes.js';
export {SHIP_COLORS} from './ships/colors.js';
export {SHIP, buildToyShip, shipLoad} from './ships/container-ship.js';
export {GEARED_SHIP, buildToyGearedContainerShip} from './ships/geared-container-ship.js';
export {buildToyCargoShip} from './ships/cargo-ship.js';
export {buildToyGlbShip} from './ships/glb-ship.js';
export {buildToyBulkCarrier} from './ships/bulk-carrier.js';
export {buildToyOilTanker} from './ships/oil-tanker.js';
export {buildToyLNGCarrier} from './ships/lng-carrier.js';
export {buildToyPassengerShip} from './ships/passenger-ship.js';
export {buildToyRoRo} from './ships/roro.js';
export {buildToyFerry} from './ships/ferry.js';
export {buildToyTugboat, buildToyPilotBoat} from './ships/harbour-craft.js';
export {buildToyCoalBarge, buildToyTugBarge} from './ships/barge.js';
export {buildToyCPOBarge, buildToySmallTanker} from './ships/liquid-vessels.js';
export {buildToyFeeder1000, buildToyLivestockCarrier} from './ships/special-vessels.js';
export {buildWaterline} from './ships/waterline.js';
