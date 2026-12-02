import React from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
        ? error
        : 'Erro inesperado ao renderizar o aplicativo.';
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: unknown) {
    console.error('[Nilo ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            backgroundColor: 'var(--color-sheet, #F3F9F7)',
            color: 'var(--color-text, #0B2E33)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: 'var(--color-card, #E2EFEB)',
              color: 'var(--color-text, #0B2E33)',
              borderRadius: '24px',
              padding: '24px',
              border: '1px solid var(--color-divider, #B9D6D1)',
            }}
          >
            <h1 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 8px 0' }}>
              Algo deu errado
            </h1>
            <p
              style={{
                fontSize: '13px',
                color: 'var(--color-muted, #5E7F82)',
                margin: '0 0 12px 0',
                lineHeight: 1.5,
              }}
            >
              Ocorreu uma falha ao exibir esta tela. Você pode recarregar o aplicativo ou limpar os dados locais salvos.
            </p>
            {this.state.errorMessage && (
              <pre
                style={{
                  fontSize: '12px',
                  backgroundColor: 'var(--color-sheet, #F3F9F7)',
                  color: 'var(--color-negative, #B84A4A)',
                  padding: '12px',
                  borderRadius: '12px',
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  margin: '0 0 16px 0',
                }}
              >
                {this.state.errorMessage}
              </pre>
            )}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  padding: '0 16px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'var(--color-header, #0E5A60)',
                  color: 'var(--color-header-text, #FFFFFF)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Recarregar
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.clear();
                  } catch {
                    // Ignore storage clear failures
                  }
                  window.location.reload();
                }}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  padding: '0 16px',
                  borderRadius: '12px',
                  border: '1px solid var(--color-divider, #B9D6D1)',
                  backgroundColor: 'var(--color-sheet, #F3F9F7)',
                  color: 'var(--color-text, #0B2E33)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Limpar dados locais
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

if (typeof window !== 'undefined' && 'caches' in window && !Capacitor.isNativePlatform()) {
  caches
    .keys()
    .then((keys) =>
      Promise.all(
        keys
          .filter((k) => k === 'nilo-static-v1' || k === 'nilo-static-v2' || k === 'nilo-static-v3' || k === 'nilo-community-cache')
          .map((k) => caches.delete(k))
      )
    )
    .catch(() => {});
}

if (!Capacitor.isNativePlatform() && import.meta.env.PROD) {
  const updateSW = registerSW({
    immediate: false,
    onNeedRefresh() {
      window.dispatchEvent(
        new CustomEvent('nilo:sw-update-available', {
          detail: {
            applyUpdate: () => updateSW(true),
          },
        })
      );
    },
    onOfflineReady() {
      // App shell and assets ready for offline usage
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
