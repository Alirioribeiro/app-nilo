import { INITIAL_STATE, createDemoState } from '../data/initialState';
import { NiloAppState } from '../types/nilo';

export interface AuthSession {
  uid: string;
  name: string;
  email: string;
  provider: 'email' | 'google' | 'demo';
  createdAt: string;
}

interface StoredLocalAccount {
  uid: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

const SESSION_KEY = 'nilo_auth_session_v1';
const ACCOUNTS_KEY = 'nilo_local_accounts_v1';
const USER_STATE_PREFIX = 'nilo_user_state_v1_';
const LEGACY_STATE_KEY = 'nilo_app_state_v1';

function hashPassword(raw: string): string {
  // Deterministic lightweight obfuscation for local storage (ready to swap with Firebase/Supabase Auth)
  let h1 = 0xdeadbeef ^ raw.length;
  let h2 = 0x41c6ce57 ^ raw.length;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16)}_${(h1 >>> 0).toString(16)}`;
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed || !parsed.uid || !parsed.email || !parsed.provider) return null;
    return {
      uid: parsed.uid,
      name: parsed.name || 'Investidor',
      email: parsed.email,
      provider: parsed.provider,
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore errors
  }
}

function loadLocalAccounts(): StoredLocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts: StoredLocalAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore errors
  }
}

export function registerLocalAccount(
  name: string,
  email: string,
  password: string
): { ok: true; session: AuthSession } | { ok: false; error: string } {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Informe seu nome completo.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Informe um e-mail válido.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'A senha deve ter pelo menos 6 caracteres.' };
  }

  const accounts = loadLocalAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, error: 'Este e-mail já possui cadastro. Faça login na aba Entrar.' };
  }

  const uid = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const newAccount: StoredLocalAccount = {
    uid,
    name: cleanName,
    email: cleanEmail,
    passwordHash: hashPassword(password),
    createdAt: now,
  };
  saveLocalAccounts([...accounts, newAccount]);

  const session: AuthSession = {
    uid,
    name: cleanName,
    email: cleanEmail,
    provider: 'email',
    createdAt: now,
  };
  saveAuthSession(session);

  // Seed fresh user profile preserving assets catalog
  const freshState: NiloAppState = {
    ...INITIAL_STATE,
    theme: 'light',
    profile: {
      ...INITIAL_STATE.profile,
      name: cleanName,
      email: cleanEmail,
      lgpdConsentAccepted: true,
      lgpdConsentDate: now.slice(0, 10),
    },
  };
  saveUserState(uid, freshState);

  return { ok: true, session };
}

export function authenticateLocalAccount(
  email: string,
  password: string
): { ok: true; session: AuthSession } | { ok: false; error: string } {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Informe um e-mail válido.' };
  }
  if (!password) {
    return { ok: false, error: 'Digite sua senha para entrar.' };
  }

  const accounts = loadLocalAccounts();
  const found = accounts.find((a) => a.email === cleanEmail);
  if (!found || found.passwordHash !== hashPassword(password)) {
    return { ok: false, error: 'E-mail ou senha incorretos.' };
  }

  const session: AuthSession = {
    uid: found.uid,
    name: found.name,
    email: found.email,
    provider: 'email',
    createdAt: found.createdAt,
  };
  saveAuthSession(session);
  return { ok: true, session };
}

export function startDemoSession(): { session: AuthSession; state: NiloAppState } {
  const session: AuthSession = {
    uid: 'demo_nilo',
    name: 'Lucas Mendes',
    email: 'demo@nilo.app.br',
    provider: 'demo',
    createdAt: new Date().toISOString(),
  };
  const demoState = createDemoState();
  saveAuthSession(session);
  saveUserState(session.uid, demoState);
  return { session, state: demoState };
}

export function hydrateNiloState(parsed: Partial<NiloAppState>): NiloAppState {
  return {
    ...INITIAL_STATE,
    ...parsed,
    theme: 'light',
    profile: { ...INITIAL_STATE.profile, ...parsed.profile },
    payslip: { ...INITIAL_STATE.payslip, ...parsed.payslip },
    budget: { ...INITIAL_STATE.budget, ...parsed.budget },
    valuationSettings: {
      ...INITIAL_STATE.valuationSettings,
      ...parsed.valuationSettings,
    },
    prioritizationWeights: {
      ...INITIAL_STATE.prioritizationWeights,
      ...parsed.prioritizationWeights,
    },
    gamification: { ...INITIAL_STATE.gamification, ...parsed.gamification },
    avatar: { ...INITIAL_STATE.avatar, ...parsed.avatar },
    notificationPrefs: {
      ...INITIAL_STATE.notificationPrefs,
      ...parsed.notificationPrefs,
    },
  };
}

export function loadUserState(uid: string, fallbackDemo = false): NiloAppState {
  try {
    const raw =
      localStorage.getItem(`${USER_STATE_PREFIX}${uid}`) ??
      localStorage.getItem(LEGACY_STATE_KEY);
    if (!raw) {
      return fallbackDemo ? createDemoState() : { ...INITIAL_STATE, theme: 'light' };
    }
    const parsed = JSON.parse(raw) as Partial<NiloAppState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return fallbackDemo ? createDemoState() : { ...INITIAL_STATE, theme: 'light' };
    }
    return hydrateNiloState(parsed);
  } catch {
    return fallbackDemo ? createDemoState() : { ...INITIAL_STATE, theme: 'light' };
  }
}

export function saveUserState(uid: string, state: NiloAppState): void {
  try {
    const payload = JSON.stringify({ ...state, theme: 'light' });
    localStorage.setItem(`${USER_STATE_PREFIX}${uid}`, payload);
    localStorage.setItem(LEGACY_STATE_KEY, payload);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearUserState(uid: string): void {
  try {
    localStorage.removeItem(`${USER_STATE_PREFIX}${uid}`);
    localStorage.removeItem(LEGACY_STATE_KEY);
  } catch {
    // Ignore errors
  }
}
