// Runs the fake server on localhost for the example app and the browser tests: `node scripts/fake-server.mjs`.
// It also answers `GET /__demo` with the demo account (so a test does not need a password in a file) and a few switches
// for the tests: `/__reset`, `/__refuse?what=limited`, `/__slow?ms=1500`, `/__confirm` (the person opened the link in
// the mail), `/__drop`, `/__scopes?list=rest:read`, `/__password?has=false`, `/__state` and `/__calls`.
import { createServer } from 'node:http';
import { createFakeServer, FAKE_PORT } from '../fixtures/fake-server.mjs';

const server = createFakeServer();

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, accept',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Expose-Headers': 'Retry-After',
};

/** @param {import('node:http').ServerResponse} response @param {unknown} body */
function reply(response, body) {
  response.writeHead(200, { ...CORS, 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

createServer((request, response) => {
  void (async () => {
    if (request.method === 'OPTIONS') {
      response.writeHead(204, CORS).end();
      return;
    }
    const url = new URL(request.url ?? '/', `http://localhost:${String(FAKE_PORT)}`);
    switch (url.pathname) {
      case '/__demo':
        reply(response, { email: server.email, password: server.password });
        return;
      case '/__reset':
        server.reset();
        reply(response, { ok: true });
        return;
      case '/__refuse':
        server.refuseNext(/** @type {never} */ (url.searchParams.get('what') ?? 'failing'));
        reply(response, { ok: true });
        return;
      case '/__slow':
        server.setSlow(Number(url.searchParams.get('ms') ?? '0'));
        reply(response, { ok: true });
        return;
      case '/__confirm':
        server.confirmPending();
        reply(response, { ok: true });
        return;
      case '/__drop':
        server.dropPending();
        reply(response, { ok: true });
        return;
      case '/__scopes':
        server.setScopes((url.searchParams.get('list') ?? 'rest:read rest:write').split(' '));
        reply(response, { ok: true });
        return;
      case '/__password':
        server.setHasPassword(url.searchParams.get('has') !== 'false');
        reply(response, { ok: true });
        return;
      case '/__state':
        reply(response, server.state());
        return;
      case '/__calls':
        reply(response, server.calls);
        return;
      default:
        break;
    }
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const headers = new Headers();
    for (const [name, value] of Object.entries(request.headers)) {
      if (typeof value === 'string') headers.set(name, value);
    }
    const answer = await server
      .fetch(`http://localhost:${String(FAKE_PORT)}${request.url ?? '/'}`, {
        method: request.method ?? 'GET',
        headers,
        body: chunks.length > 0 ? Buffer.concat(chunks).toString('utf8') : null,
      })
      .catch(() => undefined);
    if (answer === undefined) {
      // The fake server was asked to fail like a network does: the connection is dropped
      request.socket.destroy();
      return;
    }
    response.writeHead(answer.status, {
      ...CORS,
      'Content-Type': answer.headers.get('Content-Type') ?? 'application/json',
      ...(answer.headers.get('Retry-After') === null
        ? {}
        : { 'Retry-After': answer.headers.get('Retry-After') ?? '' }),
    });
    response.end(await answer.text());
  })();
}).listen(FAKE_PORT, '127.0.0.1', () => {
  console.log(`Fake OrganiseYou server on http://localhost:${String(FAKE_PORT)}/api/acme`);
  console.log(`Demo account: ${server.email} / ${server.password}`);
});
