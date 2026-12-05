#!/usr/bin/env node
// Live smoke test (stage 2, "test"): opens each built port page in headless Chromium the way a person would (not in capture
// mode, so the UI code runs), presses a few keys and fails on any page error or console error. Catches what static checks and
// esbuild cannot: initialisation-order errors (TDZ) and runtime exceptions in UI wiring.
//   node sims/port/smoke.mjs [page ...]      pages are looked up in simulator-out/dist (build them first)
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {DIST, CHROMIUM_ARGS, playwright} from '../../paths.mjs';

const PAGES = {
  'port-bench': ['m', 'Escape', ']', 'r'], // catalog overlay, next model, scale ruler
  'port-map': ['l', ']', '0'], // labels, next area, overview
  'port-look': ['2', '5'],
  'port-film': [],
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PAGES);
const browser = await playwright().chromium.launch({args: CHROMIUM_ARGS});
let failed = 0;
for (const name of names) {
  const page = await browser.newPage({viewport: {width: 1400, height: 900}});
  const errs = [];
  page.on('pageerror', (e) => errs.push(`${e.message}\n${(e.stack || '').split('\n').slice(1, 4).join('\n')}`));
  page.on('console', (m) => m.type() === 'error' && errs.push(`console: ${m.text()}`));
  await page.goto(pathToFileURL(path.join(DIST, `${name}.html`)).href);
  // the heavy pages (the map) take a while to build: wait for the loading screen to go, up to 40 s
  const t0 = Date.now();
  await page.waitForTimeout(3000);
  while (Date.now() - t0 < 40000 && (await page.evaluate(() => /Loading ·/.test(document.body.innerText)))) await page.waitForTimeout(500);
  const loadedIn = ((Date.now() - t0) / 1000).toFixed(1);
  for (const k of PAGES[name] ?? []) {
    await page.keyboard.press(k);
    await page.waitForTimeout(800);
  }
  const loading = await page.evaluate(() => /Loading ·/.test(document.body.innerText));
  if (loading) errs.push('page is still on its loading screen after 40 s (stuck during setup)');
  console.log(`${errs.length ? 'FAIL' : 'ok  '} ${name} (${loadedIn} s)${PAGES[name]?.length ? '  keys: ' + PAGES[name].join(' ') : ''}`);
  for (const e of errs) console.log('   ' + e.replace(/\n/g, '\n   '));
  failed += errs.length ? 1 : 0;
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
