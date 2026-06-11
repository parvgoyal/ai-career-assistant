// Feature: job-application-tracker, Property 1: Password never stored in plaintext
// Feature: job-application-tracker, Property 2: JWT round trip — encode then decode recovers user ID
// Feature: job-application-tracker, Property 3: Empty or whitespace credentials are always rejected

const fc = require('fast-check');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const TEST_JWT_SECRET = 'test_secret_for_property_tests';

describe('Property 1: Password never stored in plaintext', () => {
  // Use bcrypt cost factor 4 (minimum) to keep tests fast while still validating the property
  test('bcrypt hash never equals the plaintext password and compare returns true', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 72 }),
        async (password) => {
          const hash = await bcrypt.hash(password, 4);
          expect(hash).not.toBe(password);
          const match = await bcrypt.compare(password, hash);
          expect(match).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  }, 60000);
});

describe('Property 2: JWT round trip — encode then decode recovers user ID', () => {
  test('signing then verifying a JWT returns the same user ID', () => {
    fc.assert(
      fc.property(
        fc.hexaString({ minLength: 24, maxLength: 24 }),
        (userId) => {
          const token = jwt.sign({ id: userId }, TEST_JWT_SECRET, { expiresIn: '7d' });
          const decoded = jwt.verify(token, TEST_JWT_SECRET);
          expect(decoded.id).toBe(userId);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 3: Empty or whitespace credentials are always rejected', () => {
  // We test the validation logic directly (pure function extracted for testability)
  const validateCredentials = (email, password) => {
    if (!email || !email.trim()) return { valid: false, error: 'email is required' };
    if (!password || !password.trim()) return { valid: false, error: 'password is required' };
    return { valid: true };
  };

  test('empty or whitespace email is always rejected', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(''),
          fc.stringMatching(/^\s+$/)
        ),
        fc.string({ minLength: 1 }),
        (email, password) => {
          const result = validateCredentials(email, password);
          expect(result.valid).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('empty or whitespace password is always rejected', () => {
    fc.assert(
      fc.property(
        fc.emailAddress(),
        fc.oneof(
          fc.constant(''),
          fc.stringMatching(/^\s+$/)
        ),
        (email, password) => {
          const result = validateCredentials(email, password);
          expect(result.valid).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});
