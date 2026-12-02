import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

let adminAuthInstance: Auth | null = null;

try {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'ai-studio-nilo';
  const adminApp =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          projectId,
        });
  adminAuthInstance = getAuth(adminApp);
} catch (err) {
  console.warn(
    '[Nilo Auth] Falha ao inicializar firebase-admin; rotas de nuvem operarão em modo degradado:',
    err instanceof Error ? err.message : String(err)
  );
  adminAuthInstance = null;
}

export const adminAuth = adminAuthInstance;
