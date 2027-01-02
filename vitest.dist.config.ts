import { defineConfig } from 'vitest/config';

// Tests of the built package. Run `npm run build` first.
export default defineConfig({
  test: { name: 'dist', environment: 'node', include: ['test/dist/**/*.test.ts'] },
});
