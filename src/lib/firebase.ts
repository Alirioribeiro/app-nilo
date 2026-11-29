import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, connectAuthEmulator } from 'firebase/auth';
const config = { apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID };
export const auth = Object.values(config).every(Boolean) ? getAuth(getApps().length ? getApp() : initializeApp(config)) : null;
if (auth && import.meta.env.DEV && import.meta.env.VITE_FIREBASE_PROJECT_ID === 'demo-nilo' && import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL === 'http://127.0.0.1:9099') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
}
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });
