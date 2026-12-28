import { describe, expect, it } from 'vitest';
import { ValidationError } from '../errors';
import { signCustomerToken } from './customer-login';

const options = {
  storeId: '6b1e5751de0c1ab5e5a1d0c1',
  keyId: 'csk_test',
  signingSecret: 'a-signing-secret-for-tests-only',
};

// The API refuses these with bad_claims (zod z.email() in apps/api customerToken.ts Claims).
describe('signCustomerToken email check matches the API', () => {
  it.each(['a@b.c', 'üser@example.com', 'x!y@example.com', 'a..b@example.com'])(
    'refuses %s, which the API would refuse',
    async (email) => {
      await expect(
        signCustomerToken({ ...options, customer: { id: 1, email } })
      ).rejects.toBeInstanceOf(ValidationError);
    }
  );
});
