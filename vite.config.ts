import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The JavaScript of the package: ES modules only, one file per source file (`preserveModules`), so a customer's bundler
// keeps only what is used: `@organiseyou/ui-profile/hooks` never pulls the components (or Astryx) in, and a page with only
// `Grid` never loads the board. Declarations come from `tsc` (see the `build` script). There is no stylesheet: the
// components are drawn with the controls of `@organiseyou/ui`, which brings its own.
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: true,
    minify: false,
    emptyOutDir: true,
    lib: {
      entry: { index: 'src/index.ts', 'hooks/index': 'src/hooks/index.ts' },
      formats: ['es'],
    },
    rollupOptions: {
      // Everything that is a peer is left to the customer's bundler
      external: [
        /^@organiseyou\/sdk(\/|$)/,
        /^@organiseyou\/ui(\/|$)/,
        /^react(\/|$)/,
        /^react-dom(\/|$)/,
      ],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
      },
    },
  },
});
