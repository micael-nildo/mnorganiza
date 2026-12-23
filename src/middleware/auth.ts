import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { isLocalSessionToken } from '../lib/passwordAuth.ts';
import { verifySessionTokenInDb } from '../db/authRepo.ts';

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
  provider?: 'google' | 'email';
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Não autorizado: token ausente.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Não autorizado: token vazio.' });
    return;
  }

  if (isLocalSessionToken(token)) {
    const sessionUser = await verifySessionTokenInDb(token);
    if (!sessionUser) {
      res.status(401).json({ error: 'Sessão expirada ou inválida. Faça login novamente.' });
      return;
    }
    req.user = {
      uid: sessionUser.uid,
      email: sessionUser.email,
      name: sessionUser.name,
      picture: sessionUser.avatarUrl,
      provider: 'email',
    };
    next();
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      name: typeof decoded.name === 'string' ? decoded.name : undefined,
      picture: typeof decoded.picture === 'string' ? decoded.picture : undefined,
      provider: 'google',
    };
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Não autorizado: token inválido.' });
    return;
  }
};
