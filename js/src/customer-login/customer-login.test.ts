import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { APIError, AuthenticationError, RateLimitError, ValidationError } from '../errors';
import {
  CustomerTokenRefusedError,
  createCustomerSession,
  endCustomerSession,
  signCustomerToken,
  verifyCustomerSession,
} from './customer-login';

const options = {
  storeId: '6b1e5751de0c1ab5e5a1d0c1',
  keyId: 'csk_test',
  signingSecret: 'a-signing-secret-for-tests-only',
  customer: { id: 42, email: 'runner@example.com', name: 'Rae Runner' },
};

const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('signCustomerToken', () => {
  it('signs an HS256 token with the claims Checkout Page checks', async () => {
    const before = Math.floor(Date.now() / 1000);
    const token = await signCustomerToken(options);
    const [header, payload, signature] = token.split('.');

    expect(decode(header)).toEqual({ alg: 'HS256', typ: 'JWT', kid: 'csk_test' });
    const claims = decode(payload);
    expect(claims).toMatchObject({
      v: 1,
      sub: '42',
      email: 'runner@example.com',
      name: 'Rae Runner',
      aud: options.storeId,
    });
    expect(claims.iat).toBeGreaterThanOrEqual(before);
    expect(claims.exp - claims.iat).toBe(900);
    expect(claims.jti).toMatch(/^[0-9a-f-]{36}$/);

    const expected = createHmac('sha256', options.signingSecret)
      .update(`${header}.${payload}`)
      .digest('base64url');
    expect(signature).toBe(expected);
  });

  it('gives every token its own jti and leaves out an empty name', async () => {
    const first = decode(
      (
        await signCustomerToken({
          ...options,
          customer: { id: 'u1', email: 'a@example.com', name: null },
        })
      ).split('.')[1]
    );
    const second = decode(
      (
        await signCustomerToken({ ...options, customer: { id: 'u1', email: 'a@example.com' } })
      ).split('.')[1]
    );
    expect(first.jti).not.toBe(second.jti);
    expect(first).not.toHaveProperty('name');
  });

  it('takes a shorter lifetime and refuses one over 15 minutes', async () => {
    const claims = decode((await signCustomerToken({ ...options, expiresIn: 60 })).split('.')[1]);
    expect(claims.exp - claims.iat).toBe(60);
    await expect(signCustomerToken({ ...options, expiresIn: 901 })).rejects.toBeInstanceOf(
      ValidationError
    );
    await expect(signCustomerToken({ ...options, expiresIn: 0 })).rejects.toBeInstanceOf(
      ValidationError
    );
  });

  it('refuses missing keys or customer details', async () => {
    await expect(signCustomerToken({ ...options, signingSecret: '' })).rejects.toBeInstanceOf(
      ValidationError
    );
    await expect(
      signCustomerToken({ ...options, customer: { id: '', email: 'a@example.com' } })
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      signCustomerToken({ ...options, customer: { id: 1, email: '' } })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('refuses claims Checkout Page would refuse, before signing', async () => {
    const long = 'x'.repeat(201);
    for (const customer of [
      { id: long, email: 'a@example.com' },
      { id: 1, email: 'a@example.com', name: long },
      { id: 1, email: 'not-an-email' },
      { id: 1, email: `${'a'.repeat(250)}@example.com` },
    ]) {
      await expect(signCustomerToken({ ...options, customer })).rejects.toBeInstanceOf(
        ValidationError
      );
    }
  });

  it('signs with node:crypto where there is no global Web Crypto', async () => {
    vi.stubGlobal('crypto', undefined);
    try {
      const token = await signCustomerToken(options);
      expect(token.split('.')).toHaveLength(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('bundling', () => {
  it('names no Node built-in a bundler would try to resolve', async () => {
    const { readFile } = await import('node:fs/promises');
    const source = await readFile(new URL('./customer-login.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/import\(\s*['"]/);
  });
});

describe('createCustomerSession', () => {
  it('posts the token for the store and returns the session', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(200, { data: { session: 'sess', maxAge: 604800 } }));
    const result = await createCustomerSession({
      store: 'westside',
      token: 'tok',
      fetch: fetchMock,
    });

    expect(result).toEqual({ session: 'sess', maxAge: 604800 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('https://api.checkoutpage.com/api/v1/checkout/customer-session');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ seller: 'westside', token: 'tok' });
  });

  it('says why a token was refused', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse(401, { status: 'error', message: 'Customer token refused', code: 'replayed' })
      );
    const error = await createCustomerSession({
      store: 'westside',
      token: 'tok',
      fetch: fetchMock,
    }).catch((e) => e);

    expect(error).toBeInstanceOf(CustomerTokenRefusedError);
    expect(error).toBeInstanceOf(AuthenticationError);
    expect(error.code).toBe('replayed');
  });

  it('uses another base URL and maps other failures', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(429, { message: 'Slow down' }));
    await expect(
      createCustomerSession({
        store: 'westside',
        token: 'tok',
        baseUrl: 'http://localhost:8105',
        fetch: fetchMock,
      })
    ).rejects.toBeInstanceOf(RateLimitError);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      'http://localhost:8105/api/v1/checkout/customer-session'
    );
  });
});

describe('verifyCustomerSession', () => {
  const access = {
    sellerId: '6b1e5751de0c1ab5e5a1d0c1',
    email: 'runner@example.com',
    name: 'Rae Runner',
    relationshipKeys: ['active_subscriber'],
    segmentIds: [],
    tagIds: ['t1'],
    checkouts: { membership: ['active_subscriber'] },
  };

  it('returns the customer and their access for a live session at the store', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { data: access }));
    expect(
      await verifyCustomerSession({ store: 'westside', session: 'sess', fetch: fetchMock })
    ).toEqual(access);

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      'https://api.checkoutpage.com/api/v1/checkout/customer-session/access?seller=westside'
    );
    expect(init.headers.Authorization).toBe('Bearer sess');
  });

  it('sends the store without the whitespace an env var can carry', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { data: access }));
    await verifyCustomerSession({ store: ' westside\n', session: 'sess', fetch: fetchMock });
    expect(new URL(String(fetchMock.mock.calls[0][0])).searchParams.get('seller')).toBe('westside');
  });

  it('encodes the store in the query', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { data: access }));
    await verifyCustomerSession({ store: 'a&test=true', session: 'sess', fetch: fetchMock });
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.searchParams.get('seller')).toBe('a&test=true');
    expect(url.searchParams.get('test')).toBeNull();
  });

  it('requires the store, even with no session', async () => {
    const fetchMock = vi.fn();
    for (const store of [undefined, '', '   ']) {
      await expect(
        verifyCustomerSession({ store, session: 'sess', fetch: fetchMock } as never)
      ).rejects.toBeInstanceOf(ValidationError);
    }
    await expect(
      verifyCustomerSession({ session: '', fetch: fetchMock } as never)
    ).rejects.toBeInstanceOf(ValidationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns null for an expired, revoked or other store session, and for none', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(401, { message: 'Sign in to continue' }));
    expect(
      await verifyCustomerSession({ store: 'westside', session: 'old', fetch: fetchMock })
    ).toBeNull();
    expect(
      await verifyCustomerSession({ store: 'westside', session: '', fetch: fetchMock })
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refuses an answer without the store it was checked against', async () => {
    const { sellerId: _sellerId, ...withoutSeller } = access;
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { data: withoutSeller }));
    await expect(
      verifyCustomerSession({ store: 'westside', session: 'sess', fetch: fetchMock })
    ).rejects.toBeInstanceOf(APIError);
  });

  it('asks for test-mode access when told to', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { data: access }));
    await verifyCustomerSession({
      store: 'westside',
      session: 'sess',
      test: true,
      fetch: fetchMock,
    });
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.searchParams.get('test')).toBe('true');
    expect(url.searchParams.get('seller')).toBe('westside');
  });
});

describe('endCustomerSession', () => {
  it('sends the session in the body and skips an empty one', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await endCustomerSession({ session: 'sess', fetch: fetchMock });
    await endCustomerSession({ session: '', fetch: fetchMock });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('https://api.checkoutpage.com/api/v1/checkout/customer-session/end');
    expect(JSON.parse(init.body)).toEqual({ session: 'sess' });
  });

  it('treats a malformed session as already ended', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(400, { message: 'Bad request' }));
    await expect(
      endCustomerSession({ session: 'short', fetch: fetchMock })
    ).resolves.toBeUndefined();
  });

  it('throws when the API fails', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(429, { message: 'Slow down' }));
    await expect(endCustomerSession({ session: 'sess', fetch: fetchMock })).rejects.toBeInstanceOf(
      RateLimitError
    );
  });
});
