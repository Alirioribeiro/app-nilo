import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  const isCapacitorBuild = process.env.VITE_CAPACITOR === 'true';

  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(isCapacitorBuild
        ? [
            {
              name: 'capacitor-pwa-noop',
              resolveId(id: string) {
                if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
                return null;
              },
              load(id: string) {
                if (id === '\0virtual:pwa-register') {
                  return 'export function registerSW() { return async () => {}; }';
                }
                return null;
              },
            },
          ]
        : [
            VitePWA({
              registerType: 'prompt',
              manifest: false,
              includeAssets: [
                'manifest.json',
                'icons/apple-touch-icon.png',
                'icons/pwa-192x192.png',
                'icons/pwa-512x512.png',
                'icons/maskable-icon-512x512.png',
              ],
              workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff,woff2,json}'],
                globIgnores: ['assets/aistudio/**', 'src/assets/images/**', 'fonts/InterVariable.woff2', 'fonts/InterVariable-Italic.woff2', 'mascote/nilo-minimal-feliz.png', 'mascote/nilo-minimal-conquista.png'],
                maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
                navigateFallback: '/index.html',
                navigateFallbackDenylist: [/^\/api\//],
                cleanupOutdatedCaches: true,
                clientsClaim: true,
                runtimeCaching: [
                  {
                    urlPattern: /\/api\/.*/i,
                    handler: 'NetworkOnly',
                  },
                  {
                    urlPattern: /\/(?:assets|fonts)\/.*/i,
                    handler: 'CacheFirst',
                    options: {
                      cacheName: 'nilo-media-assets',
                      expiration: {
                        maxEntries: 60,
                        maxAgeSeconds: 60 * 60 * 24 * 30,
                      },
                      cacheableResponse: {
                        statuses: [0, 200],
                      },
                    },
                  },
                ],
              },
              devOptions: {
                enabled: false,
              },
            }),
          ]),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
