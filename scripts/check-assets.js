// License guard: every file in public/assets has an entry in assets/CREDITS.json,
// the license is CC0-1.0 only, the source is allow-listed and the hash matches.
// Run: npm run check:assets (also runs in tests and CI)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ALLOWED_HOSTS = [
  'kenney.nl', 'www.kenney.nl',
  'quaternius.com', 'www.quaternius.com',
  'polyhaven.com', 'www.polyhaven.com',
  'ambientcg.com', 'www.ambientcg.com',
  'opengameart.org', 'www.opengameart.org',
  'freesound.org', 'www.freesound.org',
  'poly.pizza', 'www.poly.pizza'
];
const REQUIRED = ['file', 'title', 'author', 'source', 'license', 'licenseEvidence', 'downloaded', 'sha256'];
const IGNORE = new Set(['.gitkeep', '.DS_Store']);

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : IGNORE.has(name) ? [] : [p];
  });
}

export function validateAssets(root) {
  const errors = [];
  let ledger;
  try { ledger = JSON.parse(readFileSync(join(root, 'assets/CREDITS.json'), 'utf8')); } catch (e) { return [`CREDITS.json is unreadable: ${e.message}`]; }
  if (!Array.isArray(ledger)) return ['CREDITS.json must be an array'];

  const files = walk(join(root, 'public/assets')).map(p => relative(root, p).split('\\').join('/'));
  const byFile = new Map();
  for (const [i, e] of ledger.entries()) {
    const id = e.file || `#${i}`;
    for (const k of REQUIRED) if (!e[k]) errors.push(`${id}: missing field "${k}"`);
    if (byFile.has(e.file)) errors.push(`${id}: duplicate entry`);
    byFile.set(e.file, e);
    if (e.license && e.license !== 'CC0-1.0') errors.push(`${id}: license "${e.license}", only CC0-1.0 is allowed`);
    if (e.source && e.source !== 'original') {
      let host = '';
      try { host = new URL(e.source).hostname; } catch (_) { errors.push(`${id}: source is not a URL`); }
      if (host && !ALLOWED_HOSTS.includes(host)) errors.push(`${id}: source ${host} is not on the allow list`);
    }
    if (e.file && !files.includes(e.file)) errors.push(`${id}: file is missing from the repository`);
    else if (e.file && e.sha256) {
      const h = createHash('sha256').update(readFileSync(join(root, e.file))).digest('hex');
      if (h !== e.sha256) errors.push(`${id}: sha256 mismatch`);
    }
  }
  for (const f of files) if (!byFile.has(f)) errors.push(`${f}: file has no entry in CREDITS.json`);
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  const errors = validateAssets(root);
  if (errors.length) { console.error('✗ Asset check failed:\n  ' + errors.join('\n  ')); process.exit(1); }
  console.log('✓ Every asset has a CC0 entry and a matching hash');
}
