# Comptons

PWA de comptage **flexible** : suivez n'importe quoi (tractions, gainage, calories, temps de travail…) avec **heatmap de suivi**, **statistiques** et **objectifs**.

- 📱 **Installable sur iPhone** (écran d'accueil), interface mobile-first
- 📴 **100 % hors ligne** : données stockées localement (IndexedDB), sans compte
- 🇫🇷 **Interface 100 % en français**
- 🌗 **Thème clair / sombre** (suit le système)

> **v1.1** — plan de développement M1 → M12 validé (voir [PLAN.md](./PLAN.md)).

## Fonctionnalités

- **Sections typées libre-service** : compteur (tractions…), durée (gainage…), quantité (eau, calories…) — chacune avec son unité, son icône, sa couleur
- **Ajout d'entrées** : valeur + horaire + note optionnelle ; valeurs rapides (+5 / +10 / +20) sur la vue « Aujourd'hui »
- **Stopwatch global** pour les sections durée : start / pause / stop, survit aux changements d'écran et aux bascules d'app, enregistre les secondes exactes
- **Heatmap type GitHub** par section : périodes mois / trimestre / année / **tout temps** (fenêtre adaptée à la 1ʳᵉ entrée, plafonnée à 3 ans), repère « objectif du jour atteint »
- **Statistiques** sur la période visible : total, moyenne par jour actif, meilleur jour (record), série en cours — en « tout temps », l'historique **complet** de la section
- **Groupes de sections** (regroupement visuel) : organiser « Aujourd'hui » en en-têtes (sport, alimentation…), attribuable depuis la fiche section
- **Objectifs** jour / semaine / mois par section, avec jauges de progression
- **Historique** paginé groupé par jour, édition / suppression
- **Export / import** : backup JSON complet (fusion ou remplacement) + export CSV (convention Excel française)
- **Onboarding** au 1er lancement, suggestion d'installation PWA (bouton natif sur Android, instructions sur iOS)

## Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Dexie.js](https://dexie.org/) (IndexedDB) + dexie-react-hooks (lecture réactive)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) (service worker, manifest, offline)
- [Tailwind CSS](https://tailwindcss.com/)
- [date-fns](https://date-fns.org/), [Zustand](https://zustand.docs.pmnd.rs/)

## Démarrage

```bash
npm install
npm run dev        # serveur de dev (http://localhost:5173)
```

Pour simuler un téléphone : DevTools (F12) → « toggle device toolbar » → choisir un iPhone.

## Scripts

```bash
npm run dev        # serveur de dev (http://localhost:5173)
npm run build      # build de production (tsc + vite, génère le service worker PWA)
npm run preview    # sert le build de production (pour tester l'offline)
npm run lint       # oxlint
npm run icons      # régénère les icônes PWA (scripts/generate-icons.mjs)
```

### Batterie de vérifications

Chaque module porteur a ses tests automatisés (Node, sans framework) :

```bash
npm run db:check        # couche données Dexie (54 checks : CRUD, cascade, migration v1→v2, groupes)
npm run heatmap:check   # heatmap : intensités, périodes (dont « tout temps »), objectif du jour
npm run aggregate:check # stats : total, moyenne, record, série (dont all time)
npm run export:check    # export / import JSON v2 (groupes) + CSV (évasions, validation, compat v1)
npm run stopwatch:check # chronomètre : pause, reprise, horloge qui recule
npm run render:check    # rendu React réel (happy-dom) : navigation, heatmap, groupes, ErrorBoundary
npm run offline:check   # intégrité du précache (à lancer après npm run build)
```

> **Tester le mode hors ligne** : `npm run build && npm run preview`, puis couper le réseau dans DevTools (Network → Offline). Le service worker ne fonctionne que sur `localhost` ou en HTTPS.

## Données et vie privée

- Les données sont stockées **uniquement** dans l'**IndexedDB** de l'appareil — pas de serveur, pas de compte, pas d'analytics.
- **Sauvegarde** : export **JSON** (backup complet : groupes + sections + entrées, format v2) et export **CSV** (entrées, convention Excel FR) dans Paramètres → Données.
- **Import** : backup JSON avec validation stricte, mode **fusion** (upsert) ou **remplacement** ; les backups v1 (sans groupes) restent importables.
- Chaque appareil / navigateur a « sa » base : pour migrer, exporter un backup sur l'ancien appareil, l'importer sur le nouveau.

## Déploiement (Netlify)

1. `npm run build` → génère le dossier `dist/`
2. Netlify : build command `npm run build`, publish directory `dist/`
3. **HTTPS requis** (gratuit chez Netlify) : indispensable pour la PWA (service worker, installation)

## Tester sur appareil réel

- Les fonctionnalités PWA (service worker, offline, installation) ne marchent que sur `localhost` ou en **HTTPS**.
- Accéder au serveur de dev depuis un autre appareil : `npm run dev -- --host` (l'UI et les données fonctionnent, pas le service worker).
- Avoir les fonctionnalités PWA à distance : tunnel SSH `ssh -L 5173:localhost:5173 user@serveur`, puis ouvrir `http://localhost:5173` **sur son PC** (contexte sécurisé).
- Recette complète : déployer sur Netlify et tester sur un vrai iPhone — installation (Partager → Sur l'écran d'accueil), avion mode, thème sombre système.

## Plan de développement

Voir [PLAN.md](./PLAN.md) — milestones M1 → M11, tous validés (**v1 complète**).

## Identité

- Nom : **Comptons**
- Couleur d'accent : émeraude `#10b981`
- Icône : grille de carrés blancs (style heatmap) sur fond émeraude
