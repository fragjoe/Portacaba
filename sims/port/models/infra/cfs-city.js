// The CFS warehouse (cargo terminal), city blocks, trees and fences the port's first scenario and map still use.
//   buildToyCargoTerminal({docks, stock, name, sign}) -> {group, docks, setDoor(i, k), length, depth}
//   buildToyTree / buildToyTrees(list), buildToyFence({length}), buildToyCityBlock({w, d, floors, seed})
// Toy metres, y up. The code lives in cfs-city/ (kit: shared materials and geometry helpers; terminal; city-props).

export {AIRSIDE} from './cfs-city/kit.js';
export {buildToyCargoTerminal} from './cfs-city/terminal.js';
export {buildToyTree, buildToyTrees, buildToyFence, buildToyCityBlock} from './cfs-city/city-props.js';
