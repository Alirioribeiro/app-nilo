import fs from 'node:fs';
import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

let adminAuthInstance: Auth | null = null;
let hasServiceCredential = false;

function parseServiceAccountFromEnv(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ServiceAccount;
    if (parsed && typeof parsed === 'object' && 'project_id' in parsed) {
      return parsed;
    }
  } catch {
    console.warn('[Nilo Auth] FIREBASE_SERVICE_ACCOUNT_JSON inválido (JSON malformado).');
  }
  return null;
}

function validateGoogleCredentialsPath(): boolean {
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (!credPath) return false;
  if (credPath.startsWith('{')) {
    console.warn(
      '[Nilo Auth] GOOGLE_APPLICATION_CREDENTIALS deve apontar para um arquivo, não conter JSON direto. Use FIREBASE_SERVICE_ACCOUNT_JSON.'
    );
    return false;
  }
  if (!fs.existsSync(credPath)) {
    console.warn(`[Nilo Auth] Arquivo GOOGLE_APPLICATION_CREDENTIALS não encontrado: ${credPath}`);
    return false;
  }
  return true;
}

try {
  const serviceAccount = parseServiceAccountFromEnv();
  const hasAdcFile = validateGoogleCredentialsPath();
  const projectId =
    (serviceAccount as { project_id?: string } | null)?.project_id ||
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    'ai-studio-nilo';

  hasServiceCredential = Boolean(serviceAccount || hasAdcFile || process.env.FIREBASE_AUTH_EMULATOR_HOST);

  const adminApp =
    getApps().length > 0
      ? getApps()[0]
      : serviceAccount
      ? initializeApp({
          credential: cert(serviceAccount),
          projectId,
        })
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
export const hasAdminServiceCredentials = hasServiceCredential;
