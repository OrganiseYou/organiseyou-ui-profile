import { MemoryTokenStore, type OrganiseYou } from '@organiseyou/sdk';
import { createClient } from '@organiseyou/ui/core';

/**
 * The fake server of `npm run example` (scripts/fake-server.mjs), or a local organisation when `VITE_OY_BASE_URL` is
 * set, for example `https://organiseyou.ddev.site/api/acme`. CI never uses a real one.
 */
export const BASE_URL = import.meta.env.VITE_OY_BASE_URL ?? 'http://localhost:4032/api/acme';

/** Made once, when this module is loaded: never in a component, where React may draw twice. */
export const client: OrganiseYou = makeClient();

/** `?store=memory` keeps the session in memory only, so a reload signs out (the default keeps it in the tab). */
function makeClient(): OrganiseYou {
  const memory = new URLSearchParams(location.search).get('store') === 'memory';
  return createClient({
    baseUrl: BASE_URL,
    ...(memory ? { tokenStore: new MemoryTokenStore() } : {}),
  });
}
