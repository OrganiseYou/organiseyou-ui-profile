import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// A test of the Node.js side (`@vitest-environment node`) has no `window`
const hasWindow = typeof window !== 'undefined';

beforeEach(() => {
  // jsdom has no canvas and says so on every ask (axe asks for the colour of an icon)
  if (hasWindow) vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

afterEach(() => {
  if (!hasWindow) return;
  cleanup();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});
