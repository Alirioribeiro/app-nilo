import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if ('caches' in window) {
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

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateSW(true).catch(() => {});
  },
  onOfflineReady() {
    // App shell and assets ready for offline Android usage
  },
});

createRoot(document.getElementById('root')!).render(<App />);
