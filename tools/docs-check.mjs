#!/usr/bin/env node
// Checks the project's markdown: every relative link (and #anchor into another .md) must resolve, and every guide under
// docs/<stage>/ must carry the standard header block ("**Tahap:**" and "**Diperbarui:**" lines, see docs/README.md).
//   node tools/docs-check.mjs        exit code 1 on any problem
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', '.git', '.codegraph', 'simulator-out', '3D', '3D Obj']);
const walk = (d) =>
  fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => (SKIP.has(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []));
const files = walk(ROOT);
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const slug = (h) => h.toLowerCase().replace(/[`*_~]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
const anchorsOf = new Map();
const anchors = (f) => {
  if (!anchorsOf.has(f)) anchorsOf.set(f, new Set(fs.readFileSync(f, 'utf8').split('\n').filter((l) => /^#{1,6} /.test(l)).map((l) => slug(l.replace(/^#+\s*/, '')))));
  return anchorsOf.get(f);
};
const errors = [];
let links = 0;
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const raw = m[1];
    if (/^(https?:|mailto:|data:)/.test(raw)) continue;
    links++;
    const [p, hash] = raw.split('#');
    const target = p ? path.resolve(path.dirname(f), decodeURIComponent(p)) : f;
    if (!fs.existsSync(target)) { errors.push(`${rel(f)}: broken link ${raw}`); continue; }
    if (hash && target.endsWith('.md') && !anchors(target).has(decodeURIComponent(hash))) errors.push(`${rel(f)}: missing anchor #${hash} in ${rel(target)}`);
  }
  if (/^docs\/\d-/.test(rel(f)) && !/^docs\/4-referensi\/README\.md$/.test(rel(f)) || rel(f) === 'docs/4-referensi/README.md') {
    const head = fs.readFileSync(f, 'utf8').split('\n').slice(0, 12).join('\n');
    if (!/\*\*Tahap:\*\*/.test(head) || !/\*\*Diperbarui:\*\*/.test(head)) errors.push(`${rel(f)}: missing header block (**Tahap:** … **Diperbarui:** …)`);
  }
}
for (const e of errors) console.log('ERROR ' + e);
console.log(`docs: ${files.length} markdown files, ${links} relative links, ${errors.length} problems`);
process.exit(errors.length ? 1 : 0);
