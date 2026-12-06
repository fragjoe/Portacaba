#!/usr/bin/env node
// Scale audit: builds every bench catalog entry (and the BOX / chassis constants) in headless Chromium, measures the true
// bounding box (x = length, y = height, z = width) and compares it with scale/reference.json (real-world sizes with a
// confidence and a source note). Used by the migration to scale 1 (docs/0-gambaran/migrasi-skala.md).
//   npm run port:scale                  print the table (measured vs reference, k = measured / reference)
//   npm run port:scale -- --baseline    also write scale/baseline.json (the frozen "before" numbers)
//   npm run port:scale -- --check       exit 1 if any entry with a reference is outside 1.00 +- tolerance (reference.tolerance)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {DEPS, CHROMIUM_ARGS, OUT, fromDeps, playwright} from '../../../paths.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const args = new Set(process.argv.slice(2));
const ref = JSON.parse(fs.readFileSync(path.join(HERE, 'reference.json'), 'utf8'));
const tmp = path.join(OUT, 'scale');
fs.mkdirSync(tmp, {recursive: true});

const imp = (p) => JSON.stringify(path.join(ROOT, p).split(path.sep).join('/'));
fs.writeFileSync(path.join(tmp, 'entry.js'), `
import * as THREE from 'three';
import {CATALOG} from ${imp('sims/port/apps/1-build/port-bench/catalog.js')};
import {BOX} from ${imp('sims/port/models/props.js')};
const out = {entries: [], consts: {BOX}};
for (const e of CATALOG) {
  try {
    const inst = e.build();
    const g = inst.group ?? inst;
    g.updateMatrixWorld(true);
    const s = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    out.entries.push({id: e.id, cls: e.scaleClass, L: +s.x.toFixed(2), H: +s.y.toFixed(2), W: +s.z.toFixed(2)});
  } catch (err) { out.entries.push({id: e.id, cls: e.scaleClass, err: String(err.message).slice(0, 80)}); }
}
window.__OUT = out;
`);
const result = await fromDeps('esbuild').build({entryPoints: [path.join(tmp, 'entry.js')], bundle: true, write: false, format: 'esm', target: 'es2022', nodePaths: [DEPS], loader: {'.webp': 'dataurl', '.glb': 'base64', '.woff2': 'base64'}, logLevel: 'error'});
const page = path.join(tmp, 'measure.html');
fs.writeFileSync(page, `<html><body><script type="module">${result.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script></body></html>`);

const browser = await playwright().chromium.launch({args: CHROMIUM_ARGS});
const p = await browser.newPage();
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(pathToFileURL(page).href);
await p.waitForFunction(() => window.__OUT, null, {timeout: 120000});
const data = await p.evaluate(() => window.__OUT);
await browser.close();

// ---- table
const fmt = (v, n = 2) => (v == null ? '   -  ' : String(+v.toFixed(n)).padStart(7));
const rows = [];
let outOfTol = 0;
for (const e of data.entries) {
  const r = ref.entries[e.id];
  const k = r?.real ? ['L', 'H', 'W'].map((a) => (r.real[a] ? e[a] / r.real[a] : null)) : null;
  const flagged = k && k.some((v) => v != null && Math.abs(v - 1) > ref.tolerance);
  if (flagged) outOfTol++;
  rows.push({e, r, k, flagged});
}
console.log('id'.padEnd(22), 'tag'.padEnd(9), '      L      H      W   |    kL     kH     kW  | group      confidence');
for (const {e, r, k, flagged} of rows) {
  if (e.err) { console.log(e.id.padEnd(22), (e.cls ?? '').padEnd(9), 'ERR', e.err); continue; }
  console.log(e.id.padEnd(22), (e.cls ?? '').padEnd(9), fmt(e.L), fmt(e.H), fmt(e.W), ' |', k ? k.map((v) => fmt(v)).join(' ') : '   -      -      -  ', ' |', (r?.group ?? (e.cls === 'real' ? 'real' : 'review')).padEnd(10), (r?.confidence ?? '').padEnd(8), flagged ? '<< outside tolerance' : '');
}
const b = data.consts.BOX;
const iso = ref.consts.BOX;
console.log(`\nBOX (code)      L40 ${b.L40}  H ${b.H}  W ${b.W}   ISO 668: L40 ${iso.L40}  H ${iso.H}  W ${iso.W}   k = ${(b.L40 / iso.L40).toFixed(2)} / ${(b.H / iso.H).toFixed(2)} / ${(b.W / iso.W).toFixed(2)}`);
const ks = rows.filter((x) => x.k).flatMap((x) => x.k.filter((v) => v != null));
console.log(`${rows.length} entries, ${rows.filter((x) => x.k).length} with a reference, ${outOfTol} outside +-${ref.tolerance} of 1.00`);

if (args.has('--baseline')) {
  const file = path.join(HERE, 'baseline.json');
  fs.writeFileSync(file, JSON.stringify({measuredAt: new Date().toISOString().slice(0, 10), consts: data.consts, entries: data.entries}, null, 1));
  console.log('wrote', path.relative(ROOT, file));
}
process.exit(args.has('--check') && outOfTol ? 1 : 0);
