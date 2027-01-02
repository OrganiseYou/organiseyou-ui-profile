import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const dist = (file: string) => fileURLToPath(new URL(`../dist/${file}`, import.meta.url));

// One page of the example app on its own, built into `example/dist-size/<name>`: what `npm run size` measures. Pages
// built together share chunks, and a page then loads the chunk of code that only another page uses, so a page is
// measured alone, as a customer's bundle would have it. `OY_SIZE_ENTRY` is the page (`index.html`), `OY_SIZE_OUT` the
// folder. Needs `npm run build` first, as the example does.
const entry = process.env['OY_SIZE_ENTRY'] ?? 'index.html';
const out = process.env['OY_SIZE_OUT'] ?? 'profile';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@organiseyou\/ui-profile\/hooks$/, replacement: dist('hooks/index.js') },
      { find: /^@organiseyou\/ui-profile$/, replacement: dist('index.js') },
    ],
  },
  build: {
    outDir: fileURLToPath(new URL(`./dist-size/${out}`, import.meta.url)),
    emptyOutDir: true,
    manifest: true,
    rollupOptions: { input: { main: fileURLToPath(new URL(`./${entry}`, import.meta.url)) } },
  },
});
