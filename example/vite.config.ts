import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const dist = (file: string) => fileURLToPath(new URL(`../dist/${file}`, import.meta.url));

// The example app uses the built package (`npm run build` first), through the names a customer uses. `@organiseyou/ui`,
// `@organiseyou/ui-login` and the SDK come from `node_modules`, as they do for a customer: one copy of each.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@organiseyou\/ui-profile\/hooks$/, replacement: dist('hooks/index.js') },
      { find: /^@organiseyou\/ui-profile$/, replacement: dist('index.js') },
    ],
  },
  server: { port: 5195 },
  preview: { port: 4185, strictPort: true },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
      },
    },
  },
});
