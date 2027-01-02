// Builds every page that size-budget.json names, each on its own, into example/dist-size/<name>. Run by `npm run size`
// before it measures; needs `npm run build` first (the example uses the built package).
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
/** @type {Record<string, { entry: string }>} */
const budgets = JSON.parse(readFileSync(resolve(root, 'size-budget.json'), 'utf8'));
const vite = resolve(root, 'node_modules', '.bin', 'vite');

for (const [name, budget] of Object.entries(budgets)) {
  console.log(`Building ${budget.entry} as "${name}"…`);
  const build = spawnSync(
    vite,
    ['build', '--config', 'example/vite.size.config.ts', '--logLevel', 'warn'],
    {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, OY_SIZE_ENTRY: budget.entry, OY_SIZE_OUT: name },
    },
  );
  if (build.status !== 0) process.exit(build.status ?? 1);
}
