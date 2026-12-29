import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * `base` (chemin public de l'app) :
 *
 * - Par défaut `/` : dev local (`npm run dev`, http://localhost:5173) et
 *   build de production (Netlify, déployé à la racine).
 * - Dev dans le lab SSPCloud : l'app est servie derrière le proxy du lab
 *   sous le prefixe `/proxy/5173/` (ex. `https://<ws>.user.lab.sspcloud.fr/proxy/5173/`).
 *   Les assets utilisant des chemins absolus, sans ce prefixe le navigateur
 *   les demande hors du proxy → 404 → page blanche. C'est le script
 *   `npm run dev:lab` (package.json) qui pose `VITE_BASE=/proxy/5173/`.
 */
export default defineConfig(() => ({
  base: process.env.VITE_BASE ?? '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        id: '/',
        name: 'Comptons — suivi de comptages',
        short_name: 'Comptons',
        description:
          'Suivez n’importe quoi : comptages, durées, quantités. 100 % hors ligne, 100 % privé.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#F77C34',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'], // woff2 = police Manrope (M17-B, offline)
        // Le favicon (icône d'onglet) n'est PAS pré-caché : le SW installé
        // sur l'appareil servirait sinon l'ancienne révision après un
        // déploiement (icône d'onglet obsolète jusqu'à réactivation du SW).
        // Le navigateur le demande au réseau + cache HTTP ; l'app en
        // standalone n'a pas d'onglet, et les <img> in-app survivent hors
        // ligne via le cache HTTP (1ʳᵉ visite toujours en ligne).
        globIgnores: ['favicon.svg'],
        navigateFallback: '/index.html',
      },
    }),
  ],
  server: {
    // Toujours joignable sur le réseau (lab) — équivalent à `--host`,
    // sans avoir à retaper le flag.
    host: true,
    // Port figé : le `base` de dev (`/proxy/5173/`) doit coller au port.
    port: 5173,
    // Autorise l'accès au dev server via les hostnames du lab SSPCloud
    // (les IP et localhost sont toujours autorisés par Vite).
    allowedHosts: ['.lab.sspcloud.fr'],
  },
}))
