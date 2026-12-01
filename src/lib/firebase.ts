import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, type Auth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let authInstance: Auth | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;

try {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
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
