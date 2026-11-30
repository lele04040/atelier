import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// base './' keeps the build portable: GitHub Pages (/atelier/), local preview, any folder.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'zxing_reader.wasm', 'robots.txt'],
      manifest: {
        name: 'ATELIER',
        short_name: 'ATELIER',
        description: 'The Art of Personal Style',
        lang: 'de-CH',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0D0D0C',
        theme_color: '#0D0D0C',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: null,
        globIgnores: ['**/mediapipe/**', '**/models/**'],
        runtimeCaching: [
          {
            // pose detection (self-hosted MediaPipe wasm + model), cached after first use
            urlPattern: ({ url }) => url.pathname.includes('/mediapipe/') || url.pathname.endsWith('.task'),
            handler: 'CacheFirst',
            options: { cacheName: 'atelier-pose', expiration: { maxEntries: 6 } },
          },
          {
            // OCR engine, language data and optional AI models: cached after first use
            urlPattern: ({ url }) => ['cdn.jsdelivr.net', 'huggingface.co', 'tessdata.projectnaptha.com'].includes(url.hostname),
            handler: 'CacheFirst',
            options: { cacheName: 'atelier-cdn', expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 90 } },
          },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
} as any);
