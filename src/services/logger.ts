export interface LocalErrorLog {
  id: string;
  timestamp: string;
  context: string;
  message: string;
}

export interface SupportTicket {
  id: string;
  createdAt: string;
  subject: string;
  message: string;
  contact?: string;
  synced: boolean;
}

const ERROR_LOGS_KEY = 'nilo_error_logs_v1';
const SUPPORT_TICKETS_KEY = 'nilo_support_tickets_v1';
const MAX_LOGS = 20;

export function logError(context: string, error: unknown): void {
  try {
    const raw = localStorage.getItem(ERROR_LOGS_KEY);
    const logs: LocalErrorLog[] = raw ? (JSON.parse(raw) as LocalErrorLog[]) : [];
    const message = error instanceof Error ? error.message : String(error);
    const newEntry: LocalErrorLog = {
      id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleString('pt-BR'),
      context,
      message: message.slice(0, 300),
    };
    const updated = [newEntry, ...logs].slice(0, MAX_LOGS);
    localStorage.setItem(ERROR_LOGS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota failure
  }
}

export function getRecentErrors(): LocalErrorLog[] {
  try {
    const raw = localStorage.getItem(ERROR_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearErrorLogs(): void {
  try {
    localStorage.removeItem(ERROR_LOGS_KEY);
  } catch {
    // Ignore
  }
}

let isGlobalListening = false;
export function initGlobalErrorLogging(): void {
  if (typeof window === 'undefined' || isGlobalListening) return;
  isGlobalListening = true;

  window.addEventListener('error', (event) => {
    logError('window.error', event.error || event.message);
  });

  window.addEventListener('unhandledrejection', (event) => {
    logError('unhandledrejection', event.reason);
  });
}

export function saveSupportTicket(ticket: {
  subject: string;
  message: string;
  contact?: string;
}): SupportTicket {
  const newTicket: SupportTicket = {
    id: `ticket_${Date.now()}`,
    createdAt: new Date().toLocaleString('pt-BR'),
    subject: ticket.subject.trim(),
    message: ticket.message.trim(),
    contact: ticket.contact?.trim() || 'Não informado',
    synced: false,
  };

  try {
    const raw = localStorage.getItem(SUPPORT_TICKETS_KEY);
    const existing: SupportTicket[] = raw ? JSON.parse(raw) : [];
    localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify([newTicket, ...existing]));
  } catch {
    // Ignore
  }

  return newTicket;
}

export function getSupportTickets(): SupportTicket[] {
  try {
    const raw = localStorage.getItem(SUPPORT_TICKETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function generateDiagnosticReport(meta?: {
  assetsCount?: number;
  transactionsCount?: number;
  goalsCount?: number;
}): {
  appVersion: string;
  platform: string;
  networkOnline: boolean;
  generatedAt: string;
  system: {
    language: string;
    userAgentSnippet: string;
  };
  storageStatus: {
    assetsCount: number;
    transactionsCount: number;
    goalsCount: number;
    recentErrorsCount: number;
  };
  recentErrors: LocalErrorLog[];
} {
  const isCapacitor = Boolean(
    typeof window !== 'undefined' &&
      (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
  );

  const errors = getRecentErrors();

  return {
    appVersion: '1.0.0-local',
    platform: isCapacitor ? 'Android (Capacitor Nativo)' : 'Web SPA / PWA',
    networkOnline: typeof navigator !== 'undefined' ? navigator.onLine : false,
    generatedAt: new Date().toISOString(),
    system: {
      language: typeof navigator !== 'undefined' ? navigator.language : 'pt-BR',
      userAgentSnippet:
        typeof navigator !== 'undefined'
          ? navigator.userAgent.slice(0, 100)
          : 'Desconhecido',
    },
    storageStatus: {
      assetsCount: meta?.assetsCount ?? 0,
      transactionsCount: meta?.transactionsCount ?? 0,
      goalsCount: meta?.goalsCount ?? 0,
      recentErrorsCount: errors.length,
    },
    recentErrors: errors.slice(0, 10),
  };
}
