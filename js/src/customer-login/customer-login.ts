import type { webcrypto as NodeWebCrypto } from 'node:crypto';
import {
  APIError,
  AuthenticationError,
  RateLimitError,
  ValidationError,
  NotFoundError,
} from '../errors';

const DEFAULT_BASE_URL = 'https://api.checkoutpage.com';
const MAX_TOKEN_SECONDS = 15 * 60;

export interface CustomerTokenOptions {
  /** Your store ID, the `id` from `GET /v1/account`. */
  storeId: string;
  /** The signing secret's key ID, such as `csk_4f0c9a...`. */
  keyId: string;
  signingSecret: string;
  customer: {
    /** Your own ID for the customer, up to 200 characters. */
    id: string | number;
    email: string;
    name?: string | null;
  };
  /** Seconds until the token expires: 1 to 900, 900 by default. */
  expiresIn?: number;
}

export interface CustomerSession {
  session: string;
  /** Seconds the session lasts from now. */
  maxAge: number;
}

export interface CustomerSessionAccess {
  email: string;
  name: string | null;
  relationshipKeys: string[];
  segmentIds: string[];
  tagIds: string[];
  /** The customer's relationships to what each checkout page, event or form sells, keyed by its slug. */
  checkouts: Record<string, string[]>;
}

export class CustomerTokenRefusedError extends AuthenticationError {
  /** Why: `malformed`, `unknown_key`, `bad_signature`, `expired`, `wrong_seller`, `lifetime_too_long`, `bad_claims`, `replayed` or `disabled`. */
  public readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = 'CustomerTokenRefusedError';
    this.code = code;
    Object.setPrototypeOf(this, CustomerTokenRefusedError.prototype);
  }
}

const base64Url = (bytes: Uint8Array): string => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const encodeJson = (value: unknown): string =>
  base64Url(new TextEncoder().encode(JSON.stringify(value)));

// Web Crypto keeps this working in Node, Deno, Bun and edge runtimes. Node 18 has it only on node:crypto.
async function webCrypto(): Promise<NodeWebCrypto.Crypto> {
  const global = (globalThis as { crypto?: NodeWebCrypto.Crypto }).crypto;
  if (global?.subtle) return global;
  const { webcrypto } = await import('node:crypto');
  return webcrypto;
}

/**
 * Signs a customer token for a customer logged in on your site: pass it to a checkout as
 * `customer_token`, to `auth.loginWithToken()` in `@checkoutpage/js`, or to `createCustomerSession()`.
 * Each token works once, so sign a new one for each use. Run it on your server only.
 */
export async function signCustomerToken(options: CustomerTokenOptions): Promise<string> {
  const { storeId, keyId, signingSecret, customer } = options;
  const expiresIn = options.expiresIn ?? MAX_TOKEN_SECONDS;
  if (!storeId || !keyId || !signingSecret) {
    throw new ValidationError('storeId, keyId and signingSecret are required.');
  }
  if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > MAX_TOKEN_SECONDS) {
    throw new ValidationError(
      `expiresIn must be a whole number of seconds from 1 to ${MAX_TOKEN_SECONDS}.`
    );
  }
  if (
    !customer?.email ||
    customer.id === undefined ||
    customer.id === null ||
    String(customer.id) === ''
  ) {
    throw new ValidationError('customer.id and customer.email are required.');
  }

  const crypto = await webCrypto();
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    v: 1,
    sub: String(customer.id),
    email: customer.email,
    ...(customer.name ? { name: customer.name } : {}),
    jti: crypto.randomUUID(),
    iat: now,
    exp: now + expiresIn,
    aud: storeId,
  };
  const signingInput = `${encodeJson({ alg: 'HS256', typ: 'JWT', kid: keyId })}.${encodeJson(claims)}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(signingSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
  return `${signingInput}.${base64Url(new Uint8Array(signature))}`;
}

interface SessionRequestOptions {
  /** Defaults to `https://api.checkoutpage.com`. */
  baseUrl?: string;
  fetch?: typeof fetch;
}

async function readBody(response: Response): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await response.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function errorFor(response: Response, body: Record<string, unknown>): Error {
  const message =
    typeof body.message === 'string' ? body.message : `Request failed with ${response.status}`;
  switch (response.status) {
    case 400:
    case 422:
      return new ValidationError(message);
    case 401:
    case 403:
      return new AuthenticationError(message);
    case 404:
      return new NotFoundError(message);
    case 429:
      return new RateLimitError(message);
    default:
      return new APIError(message, response.status, body);
  }
}

/**
 * Swaps a customer token for a customer session, the one `@checkoutpage/js` keeps in the browser.
 * Hand it to `init({ store, session })` so a server-rendered page has the customer from its first paint.
 */
export async function createCustomerSession(
  options: SessionRequestOptions & { store: string; token: string }
): Promise<CustomerSession> {
  const doFetch = options.fetch ?? fetch;
  const response = await doFetch(
    new URL('/api/v1/checkout/customer-session', options.baseUrl ?? DEFAULT_BASE_URL),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ seller: options.store, token: options.token }),
    }
  );
  const body = await readBody(response);
  if (response.status === 401 && typeof body.code === 'string') {
    throw new CustomerTokenRefusedError(
      typeof body.message === 'string' ? body.message : 'Customer token refused',
      body.code
    );
  }
  if (!response.ok) throw errorFor(response, body);
  const data = body.data as CustomerSession | undefined;
  if (!data || typeof data.session !== 'string')
    throw new APIError('Unexpected response', response.status, body);
  return data;
}

/**
 * Checks a customer session on your server and returns who it belongs to and their access at the
 * store, or null when it is expired, revoked or not a session. Pass `test: true` to count
 * test-mode purchases, as a test checkout does.
 */
export async function verifyCustomerSession(
  options: SessionRequestOptions & { session: string; test?: boolean }
): Promise<CustomerSessionAccess | null> {
  if (!options.session) return null;
  const doFetch = options.fetch ?? fetch;
  const url = new URL(
    '/api/v1/checkout/customer-session/access',
    options.baseUrl ?? DEFAULT_BASE_URL
  );
  if (options.test) url.searchParams.set('test', 'true');
  const response = await doFetch(url, {
    headers: { Authorization: `Bearer ${options.session}`, Accept: 'application/json' },
  });
  if (response.status === 401) return null;
  const body = await readBody(response);
  if (!response.ok) throw errorFor(response, body);
  const data = body.data as CustomerSessionAccess | undefined;
  if (!data || typeof data.email !== 'string')
    throw new APIError('Unexpected response', response.status, body);
  return data;
}

/**
 * Ends a customer session everywhere: on your site, in checkouts and in the customer portal. Call it
 * when the customer logs out of your site. An unknown or already ended session is not an error.
 */
export async function endCustomerSession(
  options: SessionRequestOptions & { session: string }
): Promise<void> {
  if (!options.session) return;
  const doFetch = options.fetch ?? fetch;
  const response = await doFetch(
    new URL('/api/v1/checkout/customer-session/end', options.baseUrl ?? DEFAULT_BASE_URL),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ session: options.session }),
    }
  );
  if (!response.ok) throw errorFor(response, await readBody(response));
}
