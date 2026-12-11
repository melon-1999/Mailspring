import { MAILSPRING_ID_ENABLED, storedIdentity } from '../src/mailspring-id';

describe('storedIdentity', function () {
  it('ignores an identity that a copied Mailspring config still holds', function () {
    const config = { get: () => ({ id: 'abc', emailAddress: 'someone@example.com' }) };
    expect(MAILSPRING_ID_ENABLED).toBe(false);
    expect(storedIdentity(config)).toBe(null);
  });
});
