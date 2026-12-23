import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRateLimiter,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  isLocalSessionToken,
  normalizeEmail,
  validateLoginInput,
  validateRegistrationInput,
  verifyPassword,
} from './passwordAuth';
import {
  buildFirebaseAuthorizedDomainsUrl,
  formatFirebaseAuthError,
  isUnauthorizedDomainError,
} from '../utils/mnLogic';

test('hashPassword and verifyPassword use salted scrypt and constant-time verification', () => {
  const hash1 = hashPassword('SenhaForte2027!');
  const hash2 = hashPassword('SenhaForte2027!');

  assert.notEqual(hash1, hash2, 'Salts must be unique per password hash');
  assert.equal(hash1.startsWith('scrypt$'), true);
  assert.equal(verifyPassword('SenhaForte2027!', hash1), true);
  assert.equal(verifyPassword('SenhaForte2027!', hash2), true);
  assert.equal(verifyPassword('SenhaErrada123', hash1), false);
  assert.equal(verifyPassword('SenhaForte2027!', 'invalid-hash-format'), false);
  assert.equal(verifyPassword('SenhaForte2027!', null), false);
});

test('validateRegistrationInput and validateLoginInput normalize emails and enforce password rules', () => {
  assert.equal(normalizeEmail('  Micael@Example.COM  '), 'micael@example.com');

  const badEmail = validateRegistrationInput({ name: 'Micael', email: 'nao-e-email', password: 'Password123' });
  assert.equal(badEmail.ok, false);

  const shortPwd = validateRegistrationInput({ name: 'Micael', email: 'm@ex.com', password: '123' });
  assert.equal(shortPwd.ok, false);

  const okReg = validateRegistrationInput({ name: '  Micael  ', email: '  Micael@MN.dev ', password: 'Password123' });
  assert.equal(okReg.ok, true);
  if (okReg.ok) {
    assert.equal(okReg.email, 'micael@mn.dev');
    assert.equal(okReg.name, 'Micael');
  }

  const okLogin = validateLoginInput({ email: 'TEST@MN.DEV', password: 'abc' });
  assert.equal(okLogin.ok, true);

  const emptyPwd = validateLoginInput({ email: 'test@mn.dev', password: '' });
  assert.equal(emptyPwd.ok, false);
});

test('generateSessionToken produces prefixed opaque tokens with deterministic SHA-256 hashes', () => {
  const s1 = generateSessionToken(1_700_000_000_000);
  const s2 = generateSessionToken(1_700_000_000_000);

  assert.notEqual(s1.token, s2.token);
  assert.equal(isLocalSessionToken(s1.token), true);
  assert.equal(isLocalSessionToken('eyJhbGciOiJSUzI1NiJ9.fake.firebase'), false);
  assert.equal(hashSessionToken(s1.token), s1.tokenHash);
  assert.ok(s1.expiresAt.getTime() > 1_700_000_000_000);
});

test('createRateLimiter blocks after maxAttempts and recovers after windowMs', () => {
  const limiter = createRateLimiter({ maxAttempts: 3, windowMs: 1000 });
  assert.equal(limiter.check('ip1', 100), true);
  assert.equal(limiter.check('ip1', 200), true);
  assert.equal(limiter.check('ip1', 300), true);
  assert.equal(limiter.check('ip1', 400), false);
  assert.equal(limiter.check('ip2', 400), true);
  assert.equal(limiter.check('ip1', 1200), true);
});

test('unauthorized-domain helpers identify error, include hostname, and build Firebase Console link', () => {
  assert.equal(isUnauthorizedDomainError({ code: 'auth/unauthorized-domain' }), true);
  assert.equal(isUnauthorizedDomainError(new Error('Firebase: Error (auth/unauthorized-domain).')), true);
  assert.equal(isUnauthorizedDomainError({ code: 'auth/popup-blocked' }), false);

  const msg = formatFirebaseAuthError({ code: 'auth/unauthorized-domain' }, 'meu-app.run.app');
  assert.match(msg, /meu-app\.run\.app/);
  assert.match(msg, /E-mail e Senha/i);

  assert.equal(
    buildFirebaseAuthorizedDomainsUrl('verdant-office-qlhpf'),
    'https://console.firebase.google.com/project/verdant-office-qlhpf/authentication/settings',
  );
});
