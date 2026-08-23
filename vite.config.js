import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Die App aktualisiert sich selbst, sobald eine neue Version auf dem Server liegt.
      registerType: 'autoUpdate',

      // Damit die PWA auch beim Entwickeln auf localhost installierbar ist.
      devOptions: { enabled: true },

      // Das Manifest macht aus der Website eine installierbare App:
      // Name, Farben und Icons fuer den Startbildschirm.
      manifest: {
        name: 'Dashboard',
        short_name: 'Dashboard',
        description: 'Persoenliches Dashboard: Budget, Aktien, Kalender',
        theme_color: '#14544a',
        background_color: '#0e1216',
        display: 'standalone', // Vollbild, ohne Browser-Leiste
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },

      workbox: {
        // Diese Dateitypen werden lokal zwischengespeichert,
        // damit die App ohne Verbindung startet.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
    }),
  ],

  server: {
    // Damit du die App im eigenen WLAN auch am Handy testen kannst:
    // Vite gibt dann eine Adresse wie http://192.168.x.x:5173 aus.
    host: true,
  },
})
