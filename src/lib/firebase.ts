import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let authInstance: Auth | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;

try {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) throw new Error('Firebase não configurado');
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  if (import.meta.env.DEV && firebaseConfig.projectId === 'demo-nilo' && import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL === 'http://127.0.0.1:9099') connectAuthEmulator(authInstance, 'http://127.0.0.1:9099');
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

export const auth = authInstance;
export const googleAuthProvider = googleProviderInstance;
