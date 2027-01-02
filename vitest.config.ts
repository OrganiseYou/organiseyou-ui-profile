import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const shared = {
  environment: 'jsdom',
  setupFiles: ['test/setup.ts'],
  css: false,
  restoreMocks: true,
  // The tests draw the whole card with the controls of Astryx and type into it; a busy machine needs more than 5 s
  testTimeout: 20_000,
};

// Unit and component tests, in two projects. `npm run test:dist` checks the built files and needs `npm run build`.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          ...shared,
          name: 'unit',
          include: ['test/**/*.test.{ts,tsx}'],
          exclude: ['test/dist/**', 'test/hooks-only/**'],
          // The controls of @organiseyou/ui are Astryx underneath, which builds its class names when its modules load
          server: { deps: { inline: [/@astryxdesign\//, /@organiseyou\/(ui|login)/] } },
        },
      },
      {
        // The fixture of `@organiseyou/ui-profile/hooks`: every import of `@astryxdesign/*` gets a module that throws, and
        // `@organiseyou/ui` is run through Vite too, so that the alias also covers what it imports
        resolve: {
          alias: [
            {
              find: /^@astryxdesign\/.+$/,
              replacement: fileURLToPath(new URL('./fixtures/astryx-throws.ts', import.meta.url)),
            },
          ],
        },
        test: {
          ...shared,
          name: 'hooks-only',
          include: ['test/hooks-only/**/*.test.{ts,tsx}'],
          server: { deps: { inline: [/@organiseyou\/ui/] } },
        },
      },
    ],
  },
});
