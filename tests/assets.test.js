import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateAssets } from '../scripts/check-assets.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function sandbox(files, ledger) {
  const dir = mkdtempSync(join(tmpdir(), 'assets-'));
  mkdirSync(join(dir, 'assets'), { recursive: true });
  for (const [f, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    writeFileSync(join(dir, f), content);
  }
  writeFileSync(join(dir, 'assets/CREDITS.json'), JSON.stringify(ledger));
  return dir;
}
const sha = s => createHash('sha256').update(s).digest('hex');
const entry = (file, content, over = {}) => ({
  file, title: 't', author: 'a', source: 'https://kenney.nl/assets/x', license: 'CC0-1.0',
  licenseEvidence: 'pack page: License (CC0)', downloaded: '2026-12-01', sha256: sha(content), ...over
});

describe('asset licenses', () => {
  it('the repository is clean', () => {
    expect(validateAssets(root)).toEqual([]);
  });

  it('accepts a valid CC0 asset', () => {
    const f = 'public/assets/audio/chop.ogg';
    expect(validateAssets(sandbox({ [f]: 'x' }, [entry(f, 'x')]))).toEqual([]);
  });

  it('catches a file without an entry', () => {
    expect(validateAssets(sandbox({ 'public/assets/a.png': 'x' }, []))[0]).toContain('no entry');
  });

  it('catches a non-CC0 license and a foreign source', () => {
    const f = 'public/assets/a.png';
    const errs = validateAssets(sandbox({ [f]: 'x' }, [entry(f, 'x', { license: 'CC-BY-4.0', source: 'https://pixabay.com/x' })])).join();
    expect(errs).toContain('CC0-1.0');
    expect(errs).toContain('pixabay.com');
  });

  it('catches a swapped file', () => {
    const f = 'public/assets/a.png';
    expect(validateAssets(sandbox({ [f]: 'new' }, [entry(f, 'old')])).join()).toContain('sha256');
  });
});
