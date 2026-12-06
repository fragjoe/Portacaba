// Finds sims by name. A sim is any folder under sims/ holding a main.js; the folder name is the sim's name (and the name
// of its built page in simulator-out/dist). Sims may be nested (port/apps/<stage>/<name>), so tools look them up here
// instead of assuming sims/<name>.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKIP = new Set(['node_modules', 'kit']);

/** every sim folder under sims/, as absolute paths */
export function allSims(root = HERE) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, {withFileTypes: true})) {
      if (!e.isDirectory() || SKIP.has(e.name) || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (fs.existsSync(path.join(p, 'main.js'))) out.push(p);
      walk(p);
    }
  };
  walk(root);
  return out;
}

/** the folder of the sim called `name`, or null */
export function findSim(name) {
  return allSims().find((p) => path.basename(p) === name) ?? null;
}
