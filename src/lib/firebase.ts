import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const firebaseProjectId = firebaseConfig.projectId;

export interface AuthAccountUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  provider: 'google' | 'email';
}

// Keep email/password session tokens strictly in JS memory (never localStorage/sessionStorage).
let memoryEmailSessionToken: string | null = null;

export function getEmailSessionToken(): string | null {
  return memoryEmailSessionToken;
}

export function setEmailSessionToken(token: string | null): void {
  memoryEmailSessionToken = token;
}

// Keep default GoogleAuthProvider scopes (no custom addScope calls) so Firebase uses
// the native OpenID id_token flow rather than authorization code exchange.
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Some restricted iframe contexts block localStorage; proceed with default persistence.
  }
  return signInWithPopup(auth, googleAuthProvider);
}

export async function signInWithEmailAccount(email: string, password: string): Promise<AuthAccountUser> {
  const resp = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const payload = await resp.json().catch(() => ({}));
  if (!resp.ok || !payload?.token || !payload?.user) {
    throw new Error(payload?.error || 'E-mail ou senha incorretos.');
  }
  setEmailSessionToken(payload.token);
  return payload.user as AuthAccountUser;
}

export async function registerWithEmailAccount(
  name: string,
  email: string,
  password: string,
): Promise<AuthAccountUser> {
  const resp = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const payload = await resp.json().catch(() => ({}));
  if (!resp.ok || !payload?.token || !payload?.user) {
    throw new Error(payload?.error || 'Não foi possível criar a conta.');
  }
  setEmailSessionToken(payload.token);
  return payload.user as AuthAccountUser;
}

export async function signOutEmailAccount(): Promise<void> {
  const token = memoryEmailSessionToken;
  setEmailSessionToken(null);
  if (!token) return;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Ignore network failures during sign-out cleanup.
  }
}

export const logOut = async () => {
  await signOutEmailAccount();
  if (auth.currentUser) {
    await signOut(auth);
  }
};

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  let token: string | null = null;
  if (memoryEmailSessionToken) {
    token = memoryEmailSessionToken;
  } else {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (user) {
      token = await user.getIdToken();
    }
  }
  if (!token) {
    throw new Error('Usuário precisa estar autenticado.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
