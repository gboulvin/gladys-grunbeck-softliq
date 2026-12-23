import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLOUD, createCloudClient } from '../src/gruenbeck.js';

// A scripted fetch that plays the B2C sign-in, the token endpoint and the API.
function scriptedFetch(log) {
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  return async (url, options = {}) => {
    log.push({ url: String(url), options });
    const path = String(url);
    if (path.includes('/oauth2/v2.0/authorize')) {
      return new Response('var SETTINGS = {"csrf":"CSRF","transId":"StateProperties=TX"};', {
        headers: { 'set-cookie': 'x-ms-cpim-csrf=CSRF; path=/' },
      });
    }
    if (path.includes('/SelfAsserted')) return json({ status: '200' });
    if (path.includes('/CombinedSigninAndSignup/confirmed')) {
      return new Response(null, {
        status: 302,
        headers: { location: `${CLOUD.redirectUri}?code=CODE` },
      });
    }
    if (path.includes('/oauth2/v2.0/token')) {
      return json({ access_token: 'TOKEN', refresh_token: 'REFRESH', expires_in: 3600 });
    }
    if (path.endsWith('/devices')) return json([{ id: 'abc-1' }]);
    if (path.endsWith('/parameters')) return json({ msaltrange: 40 });
    if (path.endsWith('/regenerate')) return new Response('', { status: 200 });
    return json({}, 404);
  };
}

test('signs in once, then calls the API with the bearer token', async () => {
  const log = [];
  const client = createCloudClient({ fetch: scriptedFetch(log), email: 'a@b.de', password: 'pw' });
  assert.deepEqual(await client.listDevices(), [{ id: 'abc-1' }]);
  assert.deepEqual(await client.getParameters('abc-1'), { msaltrange: 40 });
  await client.startRegeneration('abc-1');

  const submit = log.find((call) => call.url.includes('/SelfAsserted'));
  assert.equal(submit.options.headers['x-csrf-token'], 'CSRF');
  assert.match(submit.options.headers.cookie, /x-ms-cpim-csrf=CSRF/);
  const logins = log.filter((call) => call.url.includes('/SelfAsserted'));
  assert.equal(logins.length, 1, 'the token is reused');
  const api = log.filter((call) => call.url.startsWith(CLOUD.apiBase));
  assert.equal(api.length, 3);
  for (const call of api) {
    assert.equal(call.options.headers.authorization, 'Bearer TOKEN');
  }
  const regenerate = api.at(-1);
  assert.equal(regenerate.options.method, 'POST');
});

test('an API error carries the HTTP status and no credentials', async () => {
  const fetchImpl = async (url) =>
    String(url).startsWith(CLOUD.apiBase)
      ? new Response('', { status: 500 })
      : scriptedFetch([])(url);
  const client = createCloudClient({ fetch: fetchImpl, email: 'a@b.de', password: 'pw' });
  await assert.rejects(
    () => client.listDevices(),
    (err) => err.status === 500 && !err.message.includes('pw'),
  );
});

test('a sign-in flow without redirect code fails clearly', async () => {
  const base = scriptedFetch([]);
  const fetchImpl = async (url, options) =>
    String(url).includes('/confirmed') ? new Response(null, { status: 200 }) : base(url, options);
  const client = createCloudClient({ fetch: fetchImpl, email: 'a@b.de', password: 'pw' });
  await assert.rejects(() => client.login(), /authorization code/);
});

test('every request carries a deadline, so a silent cloud cannot block the integration', async () => {
  const log = [];
  const client = createCloudClient({ fetch: scriptedFetch(log), email: 'a@b.de', password: 'pw' });
  await client.listDevices();
  assert.ok(log.length >= 5, 'sign-in flow, token and API calls');
  for (const call of log) {
    assert.ok(call.options.signal instanceof AbortSignal, `${call.url} has no signal`);
  }
});
