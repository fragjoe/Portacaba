#!/usr/bin/env node
// The port's three stages, one command each (npm run port:build | port:test | port:release):
//
//   build    1-build    builds the bench (readable, not obfuscated) and tells you where to open it.
//   test     2-test     static checks, builds every port sim, live smoke of the pages, collision sweep, QA stills; on success it
//                       stamps the sources.
//   release  3-release  refuses unless the last test passed on exactly the current sources; then builds the release pages
//                       (port-map obfuscated) into simulator-out/release/.
//
// Dev and test output lands in simulator-out/dist; release output in simulator-out/release/dist, so a shipped page can
// never be a leftover of a dev build.
import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DIST, OUT} from '../../paths.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SIMS = path.join(HERE, '..');
const ROOT = path.join(SIMS, '..');
const NODE = process.execPath;
const STAMP = path.join(OUT, 'port-test.json');
const RELEASE_OUT = path.join(OUT, 'release');

const ALL = ['port-bench', 'port-look', 'port-map', 'port-film', 'port-collide'];
const RELEASED = ['port-map', 'port-film'];
// Camera stills that must render without errors; they are the QA pictures to look at (simulator-out/qa/).
const QA = [['port-bench', 0.5], ['port-look', 1], ['port-map', 1]];

const step = (title) => console.log(`\n== ${title}`);
const fail = (msg) => {
  console.error(`\nFAILED: ${msg}`);
  process.exit(1);
};
const run = (script, args = [], {env = {}, capture = false} = {}) =>
  spawnSync(NODE, [path.join(SIMS, script), ...args], {cwd: ROOT, stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit', env: {...process.env, ...env}, encoding: 'utf8'});

/** a hash of everything that goes into a port page: the port sources, the shared engine, the build tools, the dependencies */
function sourceHash() {
  const h = crypto.createHash('sha1');
  const walk = (d) =>
    fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  const files = [...walk(path.join(SIMS, 'port')), ...walk(path.join(SIMS, 'kit')), path.join(SIMS, 'build.mjs'), path.join(SIMS, 'find-sim.mjs'), path.join(ROOT, 'package-lock.json')]
    .filter((f) => fs.existsSync(f))
    .sort();
  for (const f of files) {
    h.update(path.relative(ROOT, f).split(path.sep).join('/'));
    h.update(fs.readFileSync(f));
  }
  return h.digest('hex');
}

const commands = {
  build() {
    step('1-build: bench');
    if (run('build.mjs', ['port-bench']).status) fail('build of port-bench');
    console.log(`\nOpen ${path.join(DIST, 'port-bench.html')}  (?model=<id>, ?compare=a,b, M = catalog, R = scale ruler)`);
  },

  test() {
    step('2-test: docs (relative links resolve, guides carry their header)');
    if (spawnSync(NODE, [path.join(ROOT, 'tools/docs-check.mjs')], {cwd: ROOT, stdio: 'inherit'}).status) fail('broken markdown links (see ERROR lines above)');

    step('2-test: static checks');
    if (run('port/check.mjs').status) fail('static checks (see ERROR lines above)');

    step('2-test: helper self-tests');
    if (spawnSync(NODE, [path.join(SIMS, 'port/core/parts/linkage.selftest.mjs')], {cwd: ROOT, stdio: 'inherit'}).status) fail('linkage helper self-test');

    step('2-test: build every port sim');
    if (run('build.mjs', ALL).status) fail('a port sim does not build');

    step('2-test: live smoke (pages opened like a person would, keys pressed, errors fail)');
    if (run('port/smoke.mjs').status) fail('a page throws at runtime (see above)');

    step('2-test: scale audit (referenced models within tolerance of real size)');
    if (run('port/scale/measure-scale.mjs', ['--check']).status) fail('a model is off its real size (see the table above)');

    step('2-test: collision sweep');
    const col = run('run-collide.mjs', ['port-collide'], {capture: true});
    const line = (col.stdout || '').trim();
    console.log(line);
    if (col.status || !/no collisions/.test(line)) fail('collisions found (see above)');

    step('2-test: QA stills');
    const qa = path.join(OUT, 'qa');
    fs.mkdirSync(qa, {recursive: true});
    for (const [name, t] of QA) {
      const out = path.join(qa, `${name}.png`);
      if (run('capture.mjs', [name, '--still', String(t), '--out', out]).status) fail(`capture of ${name}`);
    }

    const stamp = {at: new Date().toISOString(), hash: sourceHash(), sims: ALL};
    fs.mkdirSync(OUT, {recursive: true});
    fs.writeFileSync(STAMP, JSON.stringify(stamp, null, 2));
    console.log(`\nTEST PASSED. QA stills in ${qa}. Look at them, then: npm run port:release`);
  },

  release() {
    step('3-release: gate');
    if (!fs.existsSync(STAMP)) fail('no passing test on record. Run: npm run port:test');
    const stamp = JSON.parse(fs.readFileSync(STAMP, 'utf8'));
    if (stamp.hash !== sourceHash()) fail(`the sources changed since the last passing test (${stamp.at}). Run: npm run port:test`);
    console.log(`last passing test: ${stamp.at}, sources unchanged`);

    step('3-release: build');
    fs.rmSync(RELEASE_OUT, {recursive: true, force: true});
    if (run('build.mjs', ['--release', ...RELEASED], {env: {SIMULATOR_OUT: RELEASE_OUT}}).status) fail('release build');
    const dist = path.join(RELEASE_OUT, 'dist');
    const pages = RELEASED.map((n) => ({page: `${n}.html`, bytes: fs.statSync(path.join(dist, `${n}.html`)).size}));
    fs.writeFileSync(path.join(RELEASE_OUT, 'manifest.json'), JSON.stringify({builtAt: new Date().toISOString(), testedAt: stamp.at, hash: stamp.hash, pages}, null, 2));
    console.log(`\nRELEASED to ${dist}\n` + pages.map((p) => `  ${p.page}  ${Math.round(p.bytes / 1024)} KB`).join('\n'));
  },
};

const cmd = process.argv[2];
if (!commands[cmd]) {
  console.error('usage: node sims/port/run.mjs build | test | release');
  process.exit(2);
}
commands[cmd]();
