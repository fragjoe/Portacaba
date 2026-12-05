#!/usr/bin/env node
// Static checks on sims/port (stage 2, "test"): no import of any airport-* folder, every relative import resolves, no
// undefined identifier (esbuild does not catch those), no large-area TOY colour in models (use PORT), no hard-coded container dimension in world/, and a warning for
// files past the ~500-line ceiling of AGENTS.md.
//   node sims/port/check.mjs        exit code 1 on any error
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {fromDeps} from '../../paths.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const acorn = fromDeps('acorn');
const scope = fromDeps('eslint-scope');
const GLOBALS = new Set(('Math Map Set Array Object Number String Float32Array Uint16Array Uint32Array Int32Array Int16Array Int8Array Uint8Array Uint8ClampedArray Float64Array ' +
  'document window console Infinity NaN undefined Promise JSON Date Symbol Boolean requestAnimationFrame cancelAnimationFrame performance devicePixelRatio innerWidth innerHeight ' +
  'getComputedStyle CSS Image Error parseFloat parseInt isNaN isFinite navigator location URL URLSearchParams fetch setTimeout clearTimeout setInterval clearInterval WeakMap WeakSet Blob Intl ' +
  'HTMLElement FileReader ResizeObserver OffscreenCanvas structuredClone queueMicrotask globalThis Proxy Reflect BigInt Worker self postMessage ImageData createImageBitmap ' +
  'history addEventListener removeEventListener dispatchEvent localStorage sessionStorage matchMedia open close focus blur scrollTo MutationObserver IntersectionObserver AbortController TextEncoder TextDecoder btoa atob encodeURIComponent decodeURIComponent escape unescape RegExp Function Int32Array').split(' '));

// The toy palette's large-area colours (lavender ground and backdrop, mint crowns, light-blue walls and roofs). A model's big
// surfaces take their colour from PORT (ground / structure / vegetation); TOY stays for livery, signal and map overlays.
const LARGE_AREA_TOY = /TOY\.(bg|ground|groundDeep|road|green|greenDeep|wall|roof|trunk)\b/;

// Layout code (world/) must not hard-code container dimensions: they come from BOX, DECK_Y, BOX_ON_CHASSIS, ROW_PITCH
// (models/props/containers.js), so a change of container size is one edit. Numbers that merely coincide (a time of 3.6 s, a
// decal size) carry `// box-ok`.
const BOX_LITERAL = /(?<![\w.])(3\.4|3\.6|5\.1|9\.8|9\.9|16\.0)(?![\w])/;

const walk = (d) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(HERE).filter((f) => f.endsWith('.js'));
const errors = [];
const warns = [];
const rel = (f) => path.relative(path.join(HERE, '..', '..'), f).split(path.sep).join('/');
let imports = 0;

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const lines = src.split('\n');
  if (lines.length > 500) warns.push(`${rel(f)}: ${lines.length} lines (ceiling ~500)`);
  if (!rel(f).startsWith('sims/port/core/')) {
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return; // comments may mention the old colours
      const m = line.replace(/\/\/.*$/, '').match(LARGE_AREA_TOY);
      if (m) errors.push(`${rel(f)}:${i + 1}: ${m[0]} is a large-area colour; take it from PORT (ground / structure / vegetation)`);
    });
  }
  if (rel(f).startsWith('sims/port/world/')) {
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line) || /box-ok/.test(line)) return;
      const m = line.replace(/\/\/.*$/, '').match(BOX_LITERAL);
      if (m) errors.push(`${rel(f)}:${i + 1}: literal ${m[1]} looks like a container dimension; use BOX / BOX_ON_CHASSIS / ROW_PITCH (or mark // box-ok if it is unrelated)`);
    });
  }
  for (const m of src.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const spec = m[1];
    imports++;
    if (/airport-/.test(spec)) errors.push(`${rel(f)}: imports ${spec} (the port must not depend on the airport)`);
    if (spec.startsWith('.') && !fs.existsSync(path.resolve(path.dirname(f), spec))) errors.push(`${rel(f)}: unresolved import ${spec}`);
  }
  let ast;
  try {
    ast = acorn.parse(src, {ecmaVersion: 'latest', sourceType: 'module', locations: true, ranges: true});
  } catch (e) {
    errors.push(`${rel(f)}: syntax error ${e.message}`);
    continue;
  }
  const sm = scope.analyze(ast, {ecmaVersion: 2022, sourceType: 'module'});
  const bad = new Set();
  for (const r of sm.globalScope.through) if (!GLOBALS.has(r.identifier.name)) bad.add(`${r.identifier.name}@${r.identifier.loc.start.line}`);
  if (bad.size) errors.push(`${rel(f)}: undefined identifier ${[...bad].join(' ')}`);
}

for (const w of warns) console.log('warn  ' + w);
for (const e of errors) console.log('ERROR ' + e);
console.log(`check: ${files.length} files, ${imports} imports, ${errors.length} errors, ${warns.length} warnings`);
process.exit(errors.length ? 1 : 0);
