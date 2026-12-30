<div align="center">

# Comptons

**PWA de comptage flexible** — suivez n'importe quoi (tractions, gainage, eau, temps de travail…) avec heatmap de suivi, statistiques et objectifs.

📱 Installable (iPhone / Android) · 📴 100 % hors ligne · 🇫🇷 100 % français · 🔒 Données 100 % locales

[Essayez l'app → comptons.netlify.app](https://comptons.netlify.app/)

[![Licence](https://img.shields.io/badge/Licence-Apache--2.0-blue.svg)](./LICENSE)
[![CI](https://github.com/mdeniard/CountingApp/actions/workflows/ci.yml/badge.svg)](https://github.com/mdeniard/CountingApp/actions)

</div>

## Essayez l'app

- **[comptons.netlify.app](https://comptons.netlify.app/)** — aucune installation nécessaire, aucune inscription.
- **Sur iPhone** : Partager → « Sur l'écran d'accueil » → l'app a sa propre icône et fonctionne **hors ligne**.
- **Sur Android** : le navigateur propose l'installation après la 1ʳᵉ visite.

## Fonctionnalités

- **Sections typées libre-service** : compteur (tractions…), durée (gainage…), quantité (eau, calories…) — chacune avec son unité, son icône, sa couleur
- **Ajout d'entrées** : valeur + horaire + note optionnelle ; valeurs rapides (+5 / +10 / +20) sur la vue « Aujourd'hui » ; **date modifiable** (rattrapage — ajouter ou déplacer une entrée vers un jour passé, l'avenir est refusé)
- **Stopwatch global** pour les sections durée : start / pause / stop, survit aux changements d'écran et aux bascules d'app, enregistre les secondes exactes
- **Heatmap type GitHub** par section, à **granularité adaptative** (**carrés 20 px tap-friendly, centrée dans la carte**) : en **mois**, grille verticale **quotidienne** (7 colonnes Lun → Dim, zéro scroll horizontal, séparateurs de mois) ; en **année / tout temps**, **grille annuelle hebdomadaire en rectangle strict 12×5** (1 case = 1 semaine, 12 lignes Jan → Déc, blocs empilés par année en « tout temps », plafonné à 3 ans) — tap sur une semaine → encart avec le **total semaine et les 7 jours détaillés** ; repère « objectif atteint » = objectif **en vigueur le jour concerné**
- **Courbe de progression** (commutateur « Heatmap | Courbe | **Histogramme** » persisté) : totaux journaliers en **mois** ; **agrégés par semaine en année / tout temps** ; la courbe (ligne + aire) ou l'**histogramme** (barres) partagent la **ligne d'objectif en pointillés, tracée en escalier** (objectif de l'époque)
- **3 onglets** : « Aujourd'hui » | **« Sections »** (créer / réordonner / éditer / archiver + groupes) | « Paramètres »
- **Historique des objectifs** : changer d'objectif ne réévalue pas le passé — chaque jour conserve l'objectif de l'époque (heatmap + courbe)
- **Statistiques** sur la période visible : total, moyenne par jour actif, meilleur jour (record), série en cours — en « tout temps », l'historique **complet** de la section
- **Groupes de sections** : organiser « Aujourd'hui » en en-têtes (sport, alimentation…)
- **Objectifs** jour / semaine / mois par section, avec jauges de progression
- **Historique** groupé par jour, édition / suppression
- **Export / import** : backup JSON complet (fusion ou remplacement) + export CSV (convention Excel française) + **réinitialisation de l'application** (confirmation 2 taps)
- **Onboarding** au 1ᵉʳ lancement, suggestion d'installation PWA
- **Thème clair / sombre** (suit le système)

## Données et vie privée

- Les données sont stockées **uniquement** dans l'**IndexedDB** de l'appareil — pas de serveur, pas de compte, pas d'analytics.
- **Sauvegarde** : export **JSON** (backup complet, format v3) et export **CSV** (entrées, convention Excel FR) dans Paramètres → Données.
- **Import** : backup JSON avec validation stricte, mode **fusion** (upsert) ou **remplacement** ; les backups v1/v2 restent importables.
- **Réinitialisation** : Paramètres → Données → « Réinitialiser l'application » (confirmation 2 taps).
- Chaque appareil / navigateur a « sa » base : pour migrer, exporter un backup sur l'ancien appareil, l'importer sur le nouveau.

## Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Dexie.js](https://dexie.org/) (IndexedDB) + dexie-react-hooks (lecture réactive)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) (service worker, manifest, offline)
- [Tailwind CSS](https://tailwindcss.com/)
- [date-fns](https://date-fns.org/), [Zustand](https://zustand.docs.pmnd.rs/), [Recharts](https://recharts.org/) (courbe de progression)
- Typographie **Manrope** auto-hébergée (woff2 pré-cachée — 100 % offline)

## Démarrage

```bash
npm install
npm run dev        # serveur de dev (http://localhost:5173)
```

Pour simuler un téléphone : DevTools (F12) → « toggle device toolbar » → choisir un iPhone.

### Scripts

```bash
npm run dev        # serveur de dev
npm run build      # build de production (tsc + vite, génère le service worker PWA)
npm run preview    # sert le build de production (pour tester l'offline)
npm run lint       # oxlint
npm run icons      # régénère les icônes PWA (scripts/generate-icons.mjs)
```

### Batterie de vérifications

Chaque module porteur a ses tests automatisés (Node, sans framework) :

```bash
npm run db:check        # couche données Dexie (88 checks : CRUD, cascade, migrations v1→v2→v3, groupes, historique des objectifs, backup v3)
npm run heatmap:check   # heatmap : intensités, périodes, repères = objectif de l'époque, grille hebdo annuelle (12 lignes, blocs, plafond)
npm run chart:check     # courbe de progression : fenêtre, totaux/jour, ligne d'objectif en escalier, état vide
npm run aggregate:check # stats : total, moyenne, record, série (dont all time)
npm run export:check    # export / import JSON v3 (groupes + objectifs) + CSV (évasions, validation, compat v1/v2)
npm run stopwatch:check # chronomètre : pause, reprise, horloge qui recule
npm run render:check    # rendu React réel (happy-dom, 99 checks) : navigation, heatmap quotidienne + hebdo, groupes, changement d'objectif, courbe + histogramme, ErrorBoundary, rattrapage d'entrée (date passée), réinitialisation
npm run offline:check   # intégrité du précache (à lancer après npm run build)
```

La CI (GitHub Actions) fait tourner lint + build + batterie complète à chaque push / PR.

> **Tester le mode hors ligne** : `npm run build && npm run preview`, puis couper le réseau dans DevTools (Network → Offline). Le service worker ne fonctionne que sur `localhost` ou en HTTPS.

## Déploiement

L'app est un build statique (dossier `dist/`), déployable sur n'importe quel hébergeur **HTTPS** (requis pour la PWA) :

```bash
npm run build        # → dist/
```

Déployée sur [Netlify](https://netlify.com/) : build command `npm run build`, publish directory `dist/`.

## Tester sur appareil réel

- Les fonctionnalités PWA (service worker, offline, installation) ne marchent que sur `localhost` ou en **HTTPS**.
- Accéder au serveur de dev depuis un autre appareil : `npm run dev -- --host` (l'UI et les données fonctionnent, pas le service worker).
- Recette complète : déployer sur Netlify et tester sur un vrai iPhone — installation (Partager → Sur l'écran d'accueil), avion mode, thème sombre système.

### Pas d'icône sur l'écran d'accueil (iPhone) ?

iOS **met le cache de l'icône d'écran d'accueil par site** : si l'app a été ajoutée alors que l'icône ne passait pas, elle ne réapparaît qu'après un passage forcé.

1. Vérifier que le domaine sert bien l'icône : ouvrir `https://<votre-domaine>/icons/apple-touch-icon.png` dans **Safari**.
2. **Retirer l'app de l'écran d'accueil**, puis la **réajouter** — le cache iOS est ainsi vidé.

## Développement

Voir [PLAN.md](./PLAN.md) — plan de développement M1 → M17 (v1.6 interne, 57 itérations), source de vérité du processus.

## Licence

Distribuée sous licence [Apache-2.0](./LICENSE).
