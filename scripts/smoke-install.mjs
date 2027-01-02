// Installs the package, as a customer does, into an empty Vite app with React 19, `@organiseyou/ui` and the SDK, builds the
// app and renders a <Profile> and the profile hook on the server (no window, no sessionStorage).
//
//   npm run build && node scripts/smoke-install.mjs
//
// `@organiseyou/ui` and the SDK come from the registry. It needs the npm registry (it installs React and Vite), so it is
// not part of `npm test`.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const work = mkdtempSync(join(tmpdir(), 'oy-profile-smoke-'));

/** @param {string} command @param {string[]} args @param {string} cwd */
function run(command, args, cwd) {
  console.log(`$ ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', encoding: 'utf8' });
  if (result.status !== 0)
    throw new Error(`${command} ${args.join(' ')} failed (${String(result.status)}).`);
}

try {
  const pack = spawnSync('npm', ['pack', '--pack-destination', work, '--json'], {
    cwd: root,
    encoding: 'utf8',
  });
  if (pack.status !== 0) throw new Error(`npm pack failed:\n${pack.stderr}`);
  const tarball = join(work, JSON.parse(pack.stdout)[0].filename);

  const app = join(work, 'app');
  mkdirSync(app);
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({ name: 'smoke', private: true, type: 'module' }, null, 2),
  );
  run(
    'npm',
    [
      'install',
      tarball,
      '@organiseyou/ui@0.1.0',
      '@organiseyou/sdk@^1.4.3',
      'react@19',
      'react-dom@19',
      'vite@8',
      '@vitejs/plugin-react@6',
    ],
    app,
  );

  writeFileSync(
    join(app, 'vite.config.js'),
    "import react from '@vitejs/plugin-react';\nexport default { plugins: [react()] };\n",
  );
  writeFileSync(
    join(app, 'index.html'),
    '<!doctype html><div id="root"></div><script type="module" src="/main.jsx"></script>\n',
  );
  writeFileSync(
    join(app, 'app.jsx'),
    `import { Profile } from '@organiseyou/ui-profile';
import { createClient, OrganiseYouProvider } from '@organiseyou/ui';
import '@organiseyou/ui/styles.css';

const client = createClient({ baseUrl: 'https://api.example.test/api/acme' });

export function App() {
  return (
    <OrganiseYouProvider client={client} locale="en">
      <Profile />
    </OrganiseYouProvider>
  );
}
`,
  );
  writeFileSync(
    join(app, 'hooks.jsx'),
    `import { useProfile } from '@organiseyou/ui-profile/hooks';
import { ClientProvider, createClient } from '@organiseyou/ui/core';

const client = createClient({ baseUrl: 'https://api.example.test/api/acme' });

function Own() {
  const profile = useProfile();
  return <p>{profile.status}</p>;
}

export function Hooks() {
  return (
    <ClientProvider client={client}>
      <Own />
    </ClientProvider>
  );
}
`,
  );
  writeFileSync(
    join(app, 'main.jsx'),
    "import { createRoot } from 'react-dom/client';\nimport { App } from './app.jsx';\ncreateRoot(document.getElementById('root')).render(<App />);\n",
  );
  writeFileSync(
    join(app, 'server.jsx'),
    `import { renderToString } from 'react-dom/server';
import { App } from './app.jsx';
import { Hooks } from './hooks.jsx';
export const html = renderToString(<App />);
export const hooks = renderToString(<Hooks />);
`,
  );

  // The browser build: the package resolves and bundles
  run('npx', ['vite', 'build'], app);
  // On the server (no sessionStorage, no window): it renders the card with its heading and the one-account line, and the hook says it is loading
  run('npx', ['vite', 'build', '--ssr', 'server.jsx', '--outDir', 'dist-ssr'], app);
  writeFileSync(
    join(app, 'check.mjs'),
    `import { html, hooks } from './dist-ssr/server.js';
const missing = ['Your OrganiseYou account', 'every organisation you belong to'].filter((part) => !html.includes(part));
if (missing.length > 0) { console.error('Missing in the HTML: ' + missing.join(', ')); process.exit(1); }
if (!hooks.includes('loading')) { console.error('The hooks did not render: ' + hooks); process.exit(1); }
console.log('Rendered a Profile and the profile hook on the server.');
`,
  );
  run('node', ['check.mjs'], app);
  console.log('Smoke test passed.');
} finally {
  rmSync(work, { recursive: true, force: true });
}
