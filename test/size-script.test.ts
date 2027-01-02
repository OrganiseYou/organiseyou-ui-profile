// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { measure, overBudget } from '../scripts/size.mjs';

const script = fileURLToPath(new URL('../scripts/size.mjs', import.meta.url));
let dir: string;

/** Some text that does not compress to nothing. */
function noise(length: number): string {
  let out = '';
  for (let i = 0; out.length < length; i++) out += `${Math.sin(i).toString(36)}`;
  return out.slice(0, length);
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'size-'));
  mkdirSync(join(dir, '.vite'));
  mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'assets', 'entry.js'), noise(5_000));
  writeFileSync(join(dir, 'assets', 'shared.js'), noise(20_000));
  writeFileSync(join(dir, 'assets', 'lazy.js'), noise(50_000));
  writeFileSync(join(dir, 'assets', 'shared.css'), noise(10_000));
  writeFileSync(
    join(dir, '.vite', 'manifest.json'),
    JSON.stringify({
      'index.html': {
        file: 'assets/entry.js',
        imports: ['shared.js'],
        dynamicImports: ['lazy.js'],
      },
      'shared.js': { file: 'assets/shared.js', css: ['assets/shared.css'] },
      'lazy.js': { file: 'assets/lazy.js' },
    }),
  );
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('measure', () => {
  it('adds up the gzipped size of what the page loads at the start', () => {
    const measured = measure(dir, 'index.html');
    const gz = (length: number) => gzipSync(noise(length), { level: 9 }).length;
    expect(measured.js).toBe(gz(5_000) + gz(20_000));
    expect(measured.css).toBe(gz(10_000));
    expect(measured.files.map((file) => file.file).sort()).toEqual([
      'assets/entry.js',
      'assets/shared.css',
      'assets/shared.js',
    ]);
  });

  it('leaves out what is loaded later with import()', () => {
    expect(measure(dir, 'index.html').files.map((file) => file.file)).not.toContain(
      'assets/lazy.js',
    );
  });

  it('says so when the page is not in the manifest', () => {
    expect(() => measure(dir, 'nothing.html')).toThrow('no entry');
  });
});

describe('overBudget', () => {
  const budget = { entry: 'index.html', js: 1000, css: 500 };

  it('passes at the budget and below it', () => {
    expect(overBudget({ js: 1000, css: 500 }, budget)).toEqual([]);
    expect(overBudget({ js: 10, css: 10 }, budget)).toEqual([]);
  });

  it('names each total that is above it', () => {
    expect(overBudget({ js: 1001, css: 500 }, budget)).toEqual([
      'JS is 1.0 kB gzipped; the budget is 1.0 kB.',
    ]);
    expect(overBudget({ js: 2000, css: 900 }, budget)).toHaveLength(2);
  });
});

describe('npm run size', () => {
  it('measures each budget in the folder named like it, and fails when one is over', () => {
    const pages = mkdtempSync(join(tmpdir(), 'size-pages-'));
    try {
      for (const name of ['signIn', 'table']) {
        cpSync(dir, join(pages, name), { recursive: true });
      }
      const budget = join(pages, 'budget.json');
      writeFileSync(
        budget,
        JSON.stringify({
          signIn: { entry: 'index.html', js: 1_000_000, css: 1_000_000 },
          table: { entry: 'index.html', js: 100, css: 1_000_000 },
        }),
      );
      const result = spawnSync(process.execPath, [script, '--dir', pages, '--budget', budget], {
        encoding: 'utf8',
      });
      expect(result.status).toBe(1);
      expect(result.stdout).toContain('signIn (index.html)');
      expect(result.stderr).toContain('Over budget (table)');
      expect(result.stderr).not.toContain('Over budget (signIn)');
    } finally {
      rmSync(pages, { recursive: true, force: true });
    }
  });

  const run = (js: number, css: number) => {
    const budget = join(dir, 'budget.json');
    writeFileSync(budget, JSON.stringify({ signIn: { entry: 'index.html', js, css } }));
    return spawnSync(process.execPath, [script, '--dir', dir, '--budget', budget], {
      encoding: 'utf8',
    });
  };

  it('fails a build that is above the budget', () => {
    const result = run(100, 100);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Over budget');
  });

  it('passes a build that is within it', () => {
    const result = run(1_000_000, 1_000_000);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Within the budget.');
  });
});
