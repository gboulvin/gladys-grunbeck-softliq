// -----------------------------------------------------------------------------
// Client of the Grünbeck cloud (the service the softliQ app talks to).
//
// The cloud signs users in through Azure AD B2C (authorization code + PKCE),
// then exposes a REST API under a bearer token. Everything network-related is
// here and receives `fetch` as a parameter, so the tests never touch the
// network.
//
// The endpoints, the OAuth client id and the parameter names below follow the
// Home Assistant "Grünbeck" integration. They are NOT documented by Grünbeck
// and could not be checked against the live cloud when this file was written:
// if a call fails, start here (the constants are all at the top).
// -----------------------------------------------------------------------------

import { createHash, randomBytes } from 'node:crypto';

export const CLOUD = {
  authBase:
    'https://gruenbeckb2c.b2clogin.com/a50d35c1-202f-4da7-aa87-76e51a3098c6/b2c_1a_signinup',
  policy: 'B2C_1A_SignInUp',
  clientId: '5a83cc16-ffb1-42e9-9859-9fbf07f36df8',
  redirectUri: 'https://gruenbeck.b2clogin.com/oauth2/nativeclient',
  scope: 'https://gruenbeckb2c.onmicrosoft.com/iot/user_impersonation openid offline_access',
  apiBase: 'https://prod-eu-gruenbeck-api.azurewebsites.net/api',
};

// Names of the values in the `parameters` answer of a softener.
export const PARAMETER = {
  SALT_RANGE_DAYS: 'msaltrange',
  CAPACITY_PERCENT: 'mrescapa1',
  WATER_COUNTER: 'mcountwater1',
  REGENERATION_COUNT: 'mcountreg',
  REGENERATION_STATUS: 'mregstatus',
};

// Deadline of every request: `fetch` alone waits up to 5 minutes for a silent
// server.
export const REQUEST_TIMEOUT_MS = 15_000;

export class CloudError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'CloudError';
    this.status = status;
  }
}

function base64url(buffer) {
  return buffer.toString('base64url');
}

// Minimal cookie jar: the B2C flow depends on its cookies, fetch keeps none.
function collectCookies(jar, response) {
  for (const line of response.headers.getSetCookie?.() ?? []) {
    const [pair] = line.split(';');
    const index = pair.indexOf('=');
    jar.set(pair.slice(0, index).trim(), pair.slice(index + 1));
  }
}

const cookieHeader = (jar) => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');

function pick(html, name) {
  const match = html.match(new RegExp(`"${name}"\\s*:\\s*"([^"]*)"`));
  if (!match) {
    throw new CloudError(`Sign-in page without "${name}"`);
  }
  return match[1];
}

/**
 * @param {{ fetch?: typeof fetch, email: string, password: string }} options
 */
export function createCloudClient({ fetch: fetchImpl = fetch, email, password }) {
  let tokens = null; // { accessToken, refreshToken, expiresAt }

  const send = (url, options = {}) =>
    fetchImpl(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

  async function requestToken(body) {
    const response = await send(`${CLOUD.authBase}/oauth2/v2.0/token?p=${CLOUD.policy}`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: CLOUD.clientId, scope: CLOUD.scope, ...body }),
    });
    if (!response.ok) {
      throw new CloudError(`Token request refused (${response.status})`, response.status);
    }
    const data = await response.json();
    tokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      // Renew one minute early.
      expiresAt: Date.now() + (Number(data.expires_in) - 60) * 1000,
    };
  }

  async function login() {
    const jar = new Map();
    const verifier = base64url(randomBytes(32));
    const challenge = base64url(createHash('sha256').update(verifier).digest());
    const authorize = new URLSearchParams({
      client_id: CLOUD.clientId,
      response_type: 'code',
      redirect_uri: CLOUD.redirectUri,
      scope: CLOUD.scope,
      state: base64url(randomBytes(8)),
      code_challenge: challenge,
      code_challenge_method: 'S256',
    });

    const page = await send(`${CLOUD.authBase}/oauth2/v2.0/authorize?${authorize}`, {
      redirect: 'manual',
    });
    collectCookies(jar, page);
    const html = await page.text();
    const csrf = pick(html, 'csrf');
    const tx = pick(html, 'transId');

    const submit = await send(`${CLOUD.authBase}/SelfAsserted?tx=${tx}&p=${CLOUD.policy}`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'x-csrf-token': csrf,
        cookie: cookieHeader(jar),
      },
      body: new URLSearchParams({ request_type: 'RESPONSE', signInName: email, password }),
    });
    collectCookies(jar, submit);
    if (!submit.ok) {
      throw new CloudError(`Sign-in refused (${submit.status})`, submit.status);
    }

    const confirmed = await send(
      `${CLOUD.authBase}/api/CombinedSigninAndSignup/confirmed?csrf_token=${csrf}&tx=${tx}&p=${CLOUD.policy}`,
      { redirect: 'manual', headers: { cookie: cookieHeader(jar) } },
    );
    const code = new URL(confirmed.headers.get('location') ?? 'http://invalid/').searchParams.get(
      'code',
    );
    if (!code) {
      // A wrong password is answered on the previous step; this one means the
      // flow changed or the account needs an action on the Grünbeck side.
      throw new CloudError('No authorization code received from the sign-in flow');
    }
    await requestToken({
      grant_type: 'authorization_code',
      code,
      redirect_uri: CLOUD.redirectUri,
      code_verifier: verifier,
    });
  }

  async function ensureToken() {
    if (tokens && Date.now() < tokens.expiresAt) {
      return;
    }
    if (tokens?.refreshToken) {
      try {
        await requestToken({ grant_type: 'refresh_token', refresh_token: tokens.refreshToken });
        return;
      } catch {
        // Refresh token expired or revoked: sign in again below.
      }
    }
    await login();
  }

  async function api(path, options = {}) {
    await ensureToken();
    const response = await send(`${CLOUD.apiBase}${path}`, {
      ...options,
      headers: { authorization: `Bearer ${tokens.accessToken}`, ...options.headers },
    });
    if (!response.ok) {
      throw new CloudError(
        `Grünbeck cloud answered ${response.status} on ${path}`,
        response.status,
      );
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }

  return {
    login,
    /** @returns {Promise<Array<{ id: string, name?: string, serialNumber?: string }>>} */
    listDevices: () => api('/devices'),
    /** Current values of one softener (object keyed by PARAMETER names). */
    getParameters: (id) => api(`/devices/${encodeURIComponent(id)}/parameters`),
    /** Ask the softener to push fresh values to the cloud. */
    refresh: (id) => api(`/devices/${encodeURIComponent(id)}/realtime/refresh`, { method: 'POST' }),
    startRegeneration: (id) =>
      api(`/devices/${encodeURIComponent(id)}/regenerate`, { method: 'POST' }),
  };
}
