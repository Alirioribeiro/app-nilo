import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
export function getAdminAuth() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST && (process.env.NODE_ENV === 'production' || projectId !== 'demo-nilo' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099')) throw new Error('Emulador permitido somente no projeto de teste local demo-nilo');
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID não configurado');
  return getAuth(getApps()[0] ?? initializeApp({ projectId }));
}
