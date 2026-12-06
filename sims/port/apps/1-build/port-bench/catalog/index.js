// Assembles the catalog in bench order, the id lookup and the compare presets.

import {E_CRANES} from './cranes.js';
import {E_HANDLERS} from './handlers.js';
import {E_TRUCKS} from './trucks.js';
import {E_INFRA} from './infra.js';
import {E_MISC} from './misc.js';

const CATALOG = [...E_CRANES, ...E_HANDLERS, ...E_TRUCKS, ...E_INFRA, ...E_MISC];

const BY_ID = new Map(CATALOG.map((e) => [e.id, e]));

const COMPARE_PRESETS = [
  {name: 'STS Crane Lineup', ids: ['sts-quay-crane', 'sts-panamax', 'sts-low-profile', 'sts-megamax']},
  {name: 'Harbor Craft', ids: ['asd-tug', 'pilot-boat', 'barge-tug']},
  {name: 'Yard Trucks & Tractors', ids: ['terminal-tractor', 'prime-mover', 'cab-over-tractor', 'police-cruiser']},
  {name: 'Container Handlers', ids: ['reach-stacker', 'straddle-carrier', 'empty-handler', 'forklift']},
  {name: 'Bulk & Earthmoving', ids: ['excavator', 'wheel-loader', 'dump-truck']},
  {name: 'Tankers', ids: ['cpo-barge', 'small-tanker', 'oil-tanker', 'lng-carrier']},
];

export {BY_ID, CATALOG, COMPARE_PRESETS};
