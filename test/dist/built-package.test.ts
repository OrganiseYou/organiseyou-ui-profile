import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// These read the files that `npm run build` wrote, which is what a customer installs.
const root = fileURLToPath(new URL('../..', import.meta.url));
const dist = join(root, 'dist');
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
  exports: Record<string, string | Record<string, string>>;
  sideEffects: boolean | string[];
  dependencies?: Record<string, string>;
  devDependencies: Record<string, string>;
  peerDependencies: Record<string, string>;
};

function filesIn(dir: string, extension: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesIn(path, extension);
    return path.endsWith(extension) ? [path] : [];
  });
}

/** The files that a JavaScript file imports with a path, `import "./x.js"` and `from "./x.js"`. */
function relativeImports(file: string): string[] {
  const text = readFileSync(file, 'utf8');
  return [...text.matchAll(/(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g)].map((match) =>
    resolve(dirname(file), match[1] ?? ''),
  );
}

/** The packages a JavaScript file imports by name (`react`, `@organiseyou/ui/core`). */
function packageImports(file: string): string[] {
  const text = readFileSync(file, 'utf8');
  const found = [
    ...text.matchAll(/^(?:import|export)\s[^\n]*?\sfrom\s*["']([^"']+)["']/gm),
    ...text.matchAll(/^import\s*["']([^"']+)["']/gm),
  ];
  return found.map((match) => match[1] ?? '').filter((name) => !name.startsWith('.'));
}

/** Every file reachable from `entry` with static imports of paths. */
function closure(entry: string): Set<string> {
  const seen = new Set<string>();
  const queue = [entry];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    queue.push(...relativeImports(file));
  }
  return seen;
}

describe('the built package', () => {
  it('has the files that package.json names', () => {
    for (const target of Object.values(manifest.exports)) {
      const files = typeof target === 'string' ? [target] : Object.values(target);
      for (const file of files) {
        if (file === './package.json') continue;
        expect(existsSync(join(root, file)), file).toBe(true);
      }
    }
  });

  it('names Astryx nowhere: not in a declaration file, not in a JavaScript file', () => {
    const files = [...filesIn(dist, '.d.ts'), ...filesIn(dist, '.js')];
    expect(files.length).toBeGreaterThan(20);
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), relative(root, file)).not.toMatch(/astryxdesign|stylexjs/i);
    }
  });

  it('keeps @organiseyou/ui-profile/hooks on @organiseyou/ui/core: no screen, no control, in every file it reaches', () => {
    const reached = closure(join(dist, 'hooks', 'index.js'));
    expect(reached.size).toBeGreaterThan(8);
    for (const file of reached) {
      expect(file.startsWith(join(dist, 'hooks')), `${relative(root, file)} is outside hooks`).toBe(true);
      for (const name of packageImports(file)) {
        expect(
          ['react', '@organiseyou/ui/core', '@organiseyou/sdk'],
          `${relative(root, file)} imports ${name}`,
        ).toContain(name);
      }
    }
  });

  it('draws the screens with the controls of @organiseyou/ui, and reaches nothing else by name', () => {
    const reached = closure(join(dist, 'index.js'));
    const names = new Set([...reached].flatMap(packageImports));
    for (const name of names) {
      expect(
        ['react', 'react/jsx-runtime', '@organiseyou/ui', '@organiseyou/ui/core', '@organiseyou/sdk'],
        name,
      ).toContain(name);
    }
    expect(names.has('@organiseyou/ui')).toBe(true);
  });

  it('keeps one file per source file, so a bundler can drop what is unused', () => {
    expect(existsSync(join(dist, 'hooks', 'use-profile.js'))).toBe(true);
    expect(existsSync(join(dist, 'components', 'Profile.js'))).toBe(true);
    const biggest = Math.max(...filesIn(dist, '.js').map((file) => statSync(file).size));
    expect(biggest).toBeLessThan(25_000);
  });


  it('has no side effects that a bundler may not drop, and no stylesheet of its own', () => {
    expect(manifest.sideEffects).toBe(false);
    expect(filesIn(dist, '.css')).toEqual([]);
  });
});

describe('package.json', () => {
  it('has React, react-dom, the SDK and @organiseyou/ui as peers, and nothing as a dependency (no Astryx)', () => {
    expect(Object.keys(manifest.peerDependencies).sort()).toEqual([
      '@organiseyou/sdk',
      '@organiseyou/ui',
      'react',
      'react-dom',
    ]);
    expect(manifest.peerDependencies['react']).toBe('^19.0.0');
    expect(manifest.peerDependencies['@organiseyou/sdk']).toBe('^1.4.3');
    expect(manifest.peerDependencies['@organiseyou/ui']).toBe('^0.1.0');
    expect(manifest.dependencies ?? {}).toEqual({});
  });

  it('pins every development dependency', () => {
    for (const [name, version] of Object.entries(manifest.devDependencies)) {
      expect(version, name).toMatch(/^\d+\.\d+\.\d+$/);
    }
  });
});
