import crypto from 'node:crypto';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { userSessions, users } from './schema.ts';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  normalizeEmail,
  verifyPassword,
} from '../lib/passwordAuth.ts';

export interface SessionAuthUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  avatarUrl: string;
  provider: 'email';
}

export class AuthConflictError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function registerEmailAccount(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: SessionAuthUser }> {
  const email = normalizeEmail(params.email);
  try {
    const existing = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${email}`)
      .limit(1);

    if (existing.length > 0) {
      if (existing[0].passwordHash) {
        throw new AuthConflictError('Já existe uma conta cadastrada com este e-mail. Use a aba Entrar.', 409);
      }
      // Prevent unauthenticated callers from attaching a password to an existing Google account.
      throw new AuthConflictError(
        'Este e-mail já está vinculado a uma conta Google. Entre com o Google ou utilize outro e-mail.',
        409,
      );
    }

    const uid = `local:${crypto.randomUUID()}`;
    const passwordHash = hashPassword(params.password);
    const [created] = await db
      .insert(users)
      .values({
        uid,
        email,
        name: params.name,
        avatarUrl: '',
        passwordHash,
      })
      .returning();

    const { token, tokenHash, expiresAt } = generateSessionToken();
    await db.insert(userSessions).values({
      userId: created.id,
      tokenHash,
      expiresAt,
    });

    return {
      token,
      user: {
        id: created.id,
        uid: created.uid,
        email: created.email,
        name: created.name,
        avatarUrl: created.avatarUrl || '',
        provider: 'email',
      },
    };
  } catch (error) {
    if (error instanceof AuthConflictError) throw error;
    console.error('Failed to register email account:', error);
    throw new Error('Não foi possível criar a conta agora. Tente novamente.', { cause: error });
  }
}

export async function loginEmailAccount(params: {
  email: string;
  password: string;
}): Promise<{ token: string; user: SessionAuthUser } | null> {
  const email = normalizeEmail(params.email);
  try {
    const found = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${email}`)
      .limit(1);

    const row = found[0];
    if (!row || !row.passwordHash) {
      // Run a dummy verification to keep timing uniform across unknown/Google-only accounts.
      verifyPassword(params.password, null);
      return null;
    }

    if (!verifyPassword(params.password, row.passwordHash)) {
      return null;
    }

    const { token, tokenHash, expiresAt } = generateSessionToken();
    await db.insert(userSessions).values({
      userId: row.id,
      tokenHash,
      expiresAt,
    });

    return {
      token,
      user: {
        id: row.id,
        uid: row.uid,
        email: row.email,
        name: row.name,
        avatarUrl: row.avatarUrl || '',
        provider: 'email',
      },
    };
  } catch (error) {
    console.error('Failed to authenticate email account:', error);
    throw new Error('Não foi possível validar o login agora. Tente novamente.', { cause: error });
  }
}

export async function verifySessionTokenInDb(token: string): Promise<SessionAuthUser | null> {
  try {
    const tokenHash = hashSessionToken(token);
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        name: users.name,
        avatarUrl: users.avatarUrl,
      })
      .from(userSessions)
      .innerJoin(users, eq(userSessions.userId, users.id))
      .where(
        and(
          eq(userSessions.tokenHash, tokenHash),
          isNull(userSessions.revokedAt),
          gt(userSessions.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!rows.length) return null;
    const row = rows[0];
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      name: row.name,
      avatarUrl: row.avatarUrl || '',
      provider: 'email',
    };
  } catch (error) {
    console.error('Failed to verify session token:', error);
    return null;
  }
}

export async function revokeSessionTokenInDb(token: string): Promise<void> {
  try {
    const tokenHash = hashSessionToken(token);
    await db
      .update(userSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(userSessions.tokenHash, tokenHash), isNull(userSessions.revokedAt)));
  } catch (error) {
    console.error('Failed to revoke session token:', error);
  }
}
