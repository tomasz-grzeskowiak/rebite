import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'stickers/*'],
      manifest: {
        name: 'ReBite',
        short_name: 'ReBite',
        description: 'Your personal food ordering diary. Good food deserves another bite.',
        theme_color: '#C2502E',
        background_color: '#FBF5EC',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        // Android: lets you share a restaurant from Wolt, Uber Eats or the browser straight into ReBite.
        share_target: {
          action: '/share',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,gif}'],
        // The ANOTHER! GIF gets a ?play=<n> cache-buster so it restarts every time.
        ignoreURLParametersMatching: [/^utm_/, /^play$/],
        navigateFallback: '/index.html',
      },
    }),
  ],
})
