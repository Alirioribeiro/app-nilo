import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  onIdTokenChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';

const emulatorUrl = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL?.trim() || '';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || (emulatorUrl ? 'fake-emulator-key' : ''),
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || (emulatorUrl ? 'localhost' : ''),
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || (emulatorUrl ? 'demo-nilo' : ''),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || (emulatorUrl ? '1:123:web:123' : ''),
};

let authInstance: Auth | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;

if (firebaseConfig.apiKey || emulatorUrl) {
  try {
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    authInstance = getAuth(app);
    if (emulatorUrl) {
      connectAuthEmulator(authInstance, emulatorUrl, { disableWarnings: true });
    }
    googleProviderInstance = new GoogleAuthProvider();
    googleProviderInstance.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.warn(
      '[Nilo] Falha ao inicializar Firebase no cliente; abrindo em modo local:',
      err instanceof Error ? err.message : String(err)
    );
    authInstance = null;
    googleProviderInstance = null;
  }
}

export const auth = authInstance;
export const googleAuthProvider = googleProviderInstance;
export const isFirebaseConfigured = Boolean(authInstance);

export function getFirebaseAuthErrorMessage(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code?: unknown }).code)
    : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha inválidos.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Faça login ou recupere a senha.';
    case 'auth/weak-password':
      return 'A senha deve ter pelo menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Informe um endereço de e-mail válido.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    case 'auth/network-request-failed':
      return 'Sem conexão para validar a conta no momento.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Login com Google cancelado antes da conclusão.';
    case 'auth/popup-blocked':
      return 'Janela pop-up bloqueada pelo navegador. Redirecionando para login seguro...';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'Não foi possível autenticar sua conta no momento.';
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  if (!authInstance || !googleProviderInstance) {
    throw new Error('Autenticação Google indisponível neste ambiente.');
  }
  try {
    const res = await signInWithPopup(authInstance, googleProviderInstance);
    return res.user;
  } catch (err) {
    const code = typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(authInstance, googleProviderInstance);
      return null;
    }
    throw err;
  }
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  if (!authInstance) {
    throw new Error('Autenticação por e-mail indisponível neste ambiente.');
  }
  const res = await signInWithEmailAndPassword(authInstance, email.trim(), password);
  return res.user;
}

export async function signUpWithEmail(name: string, email: string, password: string): Promise<User> {
  if (!authInstance) {
    throw new Error('Cadastro por e-mail indisponível neste ambiente.');
  }
  const res = await createUserWithEmailAndPassword(authInstance, email.trim(), password);
  const cleanName = name.trim();
  if (cleanName) {
    await updateProfile(res.user, { displayName: cleanName }).catch(() => {});
  }
  await sendEmailVerification(res.user).catch(() => {});
  return res.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  if (!authInstance) {
    throw new Error('Recuperação de senha indisponível neste ambiente.');
  }
  await sendPasswordResetEmail(authInstance, email.trim());
}

export async function resendVerificationEmail(): Promise<void> {
  if (!authInstance?.currentUser) {
    throw new Error('Nenhum usuário autenticado para verificar.');
  }
  await sendEmailVerification(authInstance.currentUser);
}

export async function signOutFirebase(): Promise<void> {
  if (!authInstance) return;
  await signOut(authInstance);
}

export async function getCurrentIdToken(forceRefresh = false): Promise<string | null> {
  if (!authInstance?.currentUser) return null;
  try {
    return await authInstance.currentUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export function subscribeAuthChanges(callback: (user: User | null) => void): () => void {
  if (!authInstance) {
    callback(null);
    return () => {};
  }
  return onIdTokenChanged(authInstance, callback);
}

/** Refresh an unverified account after returning from its verification link. */
export async function refreshEmailVerification(): Promise<void> {
  const user = authInstance?.currentUser;
  if (!user || user.emailVerified) return;
  await reload(user);
  if (authInstance?.currentUser === user && user.emailVerified) {
    await user.getIdToken(true);
  }
}
