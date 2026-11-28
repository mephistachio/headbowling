import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import en from '../src/i18n/en.js';
import { t, hasKey } from '../src/i18n/index.js';
import { HEADS } from '../src/config/heads.js';
import { LEVELS } from '../src/config/levels.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

describe('i18n', () => {
  it('fills placeholders and falls back to the key', () => {
    expect(t('hint.knocked', { n: 3, total: 10 })).toBe('Knocked: 3/10');
    expect(t('no.such.key')).toBe('no.such.key');
  });

  it('every head and track has a name', () => {
    for (const h of HEADS) {
      expect(hasKey(`head.${h.id}.name`)).toBe(true);
      expect(hasKey(`head.${h.id}.desc`)).toBe(true);
    }
    for (const l of LEVELS) expect(hasKey(`level.${l.id}.name`)).toBe(true);
  });

  it('every key used in the code exists in en.js', () => {
    const used = new Set();
    for (const f of walk(join(root, 'src')).filter(f => f.endsWith('.js'))) {
      for (const m of readFileSync(f, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) used.add(m[1]);
      for (const m of readFileSync(f, 'utf8').matchAll(/'((?:result|hint|toast|reason|menu|picker|button|hud)\.[a-zA-Z]+)'/g)) used.add(m[1]);
    }
    const missing = [...used].filter(k => !(k in en));
    expect(missing).toEqual([]);
  });

  it('source code is English: no Cyrillic outside translation files', () => {
    const offenders = walk(join(root, 'src'))
      .filter(f => !f.includes(`${join('src', 'i18n')}`) || f.endsWith('en.js'))
      .filter(f => /[\u0400-\u04FF]/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
