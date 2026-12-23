import crypto from 'node:crypto';

export const LOCAL_SESSION_TOKEN_PREFIX = 'mn_';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;

export function normalizeEmail(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

export function validateRegistrationInput(input: {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}):
  | { ok: true; name: string; email: string; password: string }
  | { ok: false; error: string } {
  const email = typeof input.email === 'string' ? normalizeEmail(input.email) : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const rawName = typeof input.name === 'string' ? input.name.trim() : '';

  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Informe um endereço de e-mail válido.' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'A senha precisa ter pelo menos 8 caracteres.' };
  }
  if (password.length > 128) {
    return { ok: false, error: 'A senha pode ter no máximo 128 caracteres.' };
  }
  const safeName = (rawName || email.split('@')[0] || 'Usuário').slice(0, 100);
  return { ok: true, name: safeName, email, password };
}

export function validateLoginInput(input: {
  email?: unknown;
  password?: unknown;
}):
  | { ok: true; email: string; password: string }
  | { ok: false; error: string } {
  const email = typeof input.email === 'string' ? normalizeEmail(input.email) : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Informe um endereço de e-mail válido.' };
  }
  if (!password || password.length > 128) {
    return { ok: false, error: 'Informe sua senha.' };
  }
  return { ok: true, email, password };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length !== SCRYPT_KEYLEN * 2) return false;
  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

export function isLocalSessionToken(token: string): boolean {
  return token.startsWith(LOCAL_SESSION_TOKEN_PREFIX) && token.length >= LOCAL_SESSION_TOKEN_PREFIX.length + 64;
}

export function generateSessionToken(nowMs = Date.now()): {
  token: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const token = `${LOCAL_SESSION_TOKEN_PREFIX}${crypto.randomBytes(32).toString('hex')}`;
  return {
    token,
    tokenHash: hashSessionToken(token),
    expiresAt: new Date(nowMs + SESSION_TTL_MS),
  };
}

export function createRateLimiter(options: { maxAttempts: number; windowMs: number }) {
  const buckets = new Map<string, number[]>();
  return {
    check(key: string, nowMs = Date.now()): boolean {
      const cutoff = nowMs - options.windowMs;
      const existing = (buckets.get(key) || []).filter((ts) => ts > cutoff);
      if (existing.length >= options.maxAttempts) {
        buckets.set(key, existing);
        return false;
      }
      existing.push(nowMs);
      buckets.set(key, existing);
      if (buckets.size > 2000) {
        for (const [k, list] of buckets.entries()) {
          if (list.every((ts) => ts <= cutoff)) buckets.delete(k);
        }
      }
      return true;
    },
  };
}
