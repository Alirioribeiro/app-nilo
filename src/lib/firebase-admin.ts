import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

let adminAuthInstance: Auth | null = null;

try {
  const adminApp =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          projectId: firebaseConfig.projectId,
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
