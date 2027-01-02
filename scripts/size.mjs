// The size of the pages of the example app, as the browser loads them: the JavaScript and the CSS that a page's entry
// needs at the start (the entry and everything it imports statically; what it imports with `import()`, such as the
// languages, is left out because it is not loaded at the start), each file gzipped, added up per kind. Each page is
// built alone (`npm run size` does it), so it does not carry the code of another page. It fails when a total is above
// its budget in size-budget.json.
//
//   npm run build && npm run size
//   node scripts/size.mjs --dir example/dist-size --budget size-budget.json
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

/**
 * @typedef {{ file: string, kind: 'js' | 'css', bytes: number }} Measured
 * @typedef {{ entry: string, js: number, css: number }} Budget
 */

/**
 * @param {string} dir the build directory of the example app (with `.vite/manifest.json`)
 * @param {string} entry the key of the page in the manifest, such as `index.html`
 * @returns {{ files: Measured[], js: number, css: number }}
 */
export function measure(dir, entry) {
  /** @type {Record<string, { file: string, css?: string[], imports?: string[] }>} */
  const manifest = JSON.parse(readFileSync(join(dir, '.vite', 'manifest.json'), 'utf8'));
  if (manifest[entry] === undefined) throw new Error(`The manifest has no entry "${entry}".`);

  /** @type {Set<string>} */
  const chunks = new Set();
  /** @param {string} key */
  const walk = (key) => {
    if (chunks.has(key)) return;
    const chunk = manifest[key];
    if (chunk === undefined) throw new Error(`The manifest has no chunk "${key}".`);
    chunks.add(key);
    // Static imports only: a dynamic import is not loaded at the start
    for (const next of chunk.imports ?? []) walk(next);
  };
  walk(entry);

  /** @type {Measured[]} */
  const files = [];
  /** @type {Set<string>} */
  const seen = new Set();
  /** @param {string} file @param {'js' | 'css'} kind */
  const add = (file, kind) => {
    if (seen.has(file)) return;
    seen.add(file);
    files.push({ file, kind, bytes: gzipSync(readFileSync(join(dir, file)), { level: 9 }).length });
  };
  for (const key of chunks) {
    const chunk = manifest[key];
    if (chunk === undefined) continue;
    // The page itself (index.html) has no JavaScript file of its own; its script is the entry chunk
    if (chunk.file.endsWith('.js')) add(chunk.file, 'js');
    for (const css of chunk.css ?? []) add(css, 'css');
  }
  const total = (/** @type {'js' | 'css'} */ kind) =>
    files.filter((file) => file.kind === kind).reduce((sum, file) => sum + file.bytes, 0);
  return { files, js: total('js'), css: total('css') };
}

/**
 * @param {{ js: number, css: number }} measured
 * @param {Budget} budget
 * @returns {string[]} what is above its budget, in words
 */
export function overBudget(measured, budget) {
  /** @type {string[]} */
  const problems = [];
  for (const kind of /** @type {const} */ (['js', 'css'])) {
    if (measured[kind] > budget[kind]) {
      problems.push(
        `${kind.toUpperCase()} is ${kb(measured[kind])} gzipped; the budget is ${kb(budget[kind])}.`,
      );
    }
  }
  return problems;
}

/** @param {number} bytes */
export function kb(bytes) {
  return `${(bytes / 1000).toFixed(1)} kB`;
}

function main() {
  const args = process.argv.slice(2);
  /** @param {string} name @param {string} fallback */
  const option = (name, fallback) => {
    const at = args.indexOf(`--${name}`);
    return at === -1 ? fallback : (args[at + 1] ?? fallback);
  };
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
  const dir = resolve(root, option('dir', 'example/dist-size'));
  /** @type {Record<string, Budget>} */
  const budgets = JSON.parse(
    readFileSync(resolve(root, option('budget', 'size-budget.json')), 'utf8'),
  );

  let failed = false;
  for (const [name, budget] of Object.entries(budgets)) {
    // A page built alone is in a folder of its own, named like its budget; a folder with a manifest is one page
    const pageDir = existsSync(join(dir, '.vite')) ? dir : join(dir, name);
    const measured = measure(pageDir, budget.entry);
    console.log(`${name} (${budget.entry})`);
    for (const file of measured.files) {
      console.log(`  ${file.kind.padEnd(3)} ${kb(file.bytes).padStart(10)}  ${file.file}`);
    }
    console.log(`  JS  ${kb(measured.js).padStart(10)}  budget ${kb(budget.js)}`);
    console.log(`  CSS ${kb(measured.css).padStart(10)}  budget ${kb(budget.css)}`);
    for (const problem of overBudget(measured, budget)) {
      console.error(`Over budget (${name}): ${problem}`);
      failed = true;
    }
  }
  if (failed) process.exit(1);
  console.log('Within the budget.');
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main();
