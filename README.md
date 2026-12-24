# Comptons

PWA de comptage **flexible** : suivez n'importe quoi (tractions, gainage, calories, temps de travail…) avec **heatmap de suivi**, **statistiques** et **objectifs**.

- 📱 **Installable sur iPhone** (écran d'accueil), interface mobile-first
- 📴 **100 % hors ligne** : données stockées localement (IndexedDB), sans compte
- 🇫🇷 **Interface 100 % en français**

## Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Dexie.js](https://dexie.org/) (IndexedDB)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) (service worker, manifest, offline)
- [Tailwind CSS](https://tailwindcss.com/)
- [date-fns](https://date-fns.org/), [Zustand](https://zustand.docs.pmnd.rs/)

## Développement

```bash
npm install
npm run dev        # serveur de dev (http://localhost:5173)
npm run build      # build de production (tsc + vite, génère le SW PWA)
npm run preview    # sert le build de production (pour tester l'offline)
npm run icons      # régénère les icônes PWA (scripts/generate-icons.mjs)
```

> Pour tester le mode hors ligne : `npm run build && npm run preview`, puis couper le réseau dans DevTools.

## Plan de développement

Voir [PLAN.md](./PLAN.md) — milestones M1 → M11.

## Identité

- Nom : **Comptons**
- Couleur d'accent : émeraude `#10b981`
- Icône : grille de carrés blancs (style heatmap) sur fond émeraude
