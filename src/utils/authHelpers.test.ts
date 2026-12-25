import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOST_ID_ALIAS,
  mapAuthErrorMessage,
  normalizeLoginId,
  resolveLoginEmail,
  validateSignInCredentials,
  validateSignUpCredentials,
} from './authHelpers';

const TEST_HOST_EMAIL = 'saianandam05@gmail.com';

test('normalizeLoginId trims, collapses spaces, and lowercases', () => {
  assert.equal(normalizeLoginId('  Sai   Anandam  '), HOST_ID_ALIAS);
});

test('resolveLoginEmail maps host ID aliases to configured host email', () => {
  assert.equal(resolveLoginEmail('sai anandam', TEST_HOST_EMAIL), TEST_HOST_EMAIL);
  assert.equal(resolveLoginEmail('  SAI   ANANDAM ', TEST_HOST_EMAIL), TEST_HOST_EMAIL);
  assert.equal(resolveLoginEmail('sai-anandam', TEST_HOST_EMAIL), TEST_HOST_EMAIL);
  assert.equal(resolveLoginEmail('saianandam', TEST_HOST_EMAIL), TEST_HOST_EMAIL);
});

test('resolveLoginEmail accepts standard email addresses and rejects unknown IDs', () => {
  assert.equal(resolveLoginEmail('Parent@Example.COM', TEST_HOST_EMAIL), 'parent@example.com');
  assert.equal(resolveLoginEmail('unknown user', TEST_HOST_EMAIL), null);
  assert.equal(resolveLoginEmail('', TEST_HOST_EMAIL), null);
});

test('validateSignInCredentials enforces ID/email and non-empty password', () => {
  assert.deepEqual(validateSignInCredentials('sai anandam', 'demo-check-val', TEST_HOST_EMAIL), {
    ok: true,
    email: TEST_HOST_EMAIL,
  });
  assert.equal(validateSignInCredentials('', 'demo-check-val', TEST_HOST_EMAIL).ok, false);
  assert.equal(validateSignInCredentials('bad id', 'demo-check-val', TEST_HOST_EMAIL).ok, false);
  assert.equal(validateSignInCredentials('sai anandam', '', TEST_HOST_EMAIL).ok, false);
});

test('validateSignUpCredentials enforces valid email and minimum password length', () => {
  assert.deepEqual(validateSignUpCredentials('teacher@school.org', 'abcdef'), {
    ok: true,
    email: 'teacher@school.org',
  });
  assert.equal(validateSignUpCredentials('not-an-email', 'abcdef').ok, false);
  assert.equal(validateSignUpCredentials('teacher@school.org', '12345').ok, false);
});

test('mapAuthErrorMessage returns helpful user-facing guidance', () => {
  assert.match(mapAuthErrorMessage('auth/operation-not-allowed'), /Firebase Console/i);
  assert.match(mapAuthErrorMessage('auth/invalid-credential'), /Invalid ID or password/i);
  assert.match(mapAuthErrorMessage('auth/email-already-in-use'), /already exists/i);
  assert.match(mapAuthErrorMessage('auth/too-many-requests'), /Too many/i);
  assert.equal(mapAuthErrorMessage('auth/unknown', 'Custom fallback'), 'Custom fallback');
});
