# Comptons — Plan de développement (CountingApp)

> Document de référence ("le cerveau") pour développer l'app. À suivre par l'agent de codage, milestone par milestone.

## 0. Instructions pour l'agent de codage  👉 À LIRE EN PREMIER

Tu vas coder l'app **« Comptons »**, une PWA de comptage flexible. **Ce fichier (`PLAN.md`, à la racine du projet) EST le cahier des charges** — c'est la source de vérité, maintenue à jour par l'agent « cerveau ». Ne te fiens qu'à lui.

1. **Lis tout le plan** (sections 1 → 10) avant d'écrire une ligne de code : data model, stack, structure de fichiers, identité, contraintes, **et les blocs « Rappels issus de la revue »** ajoutés sous certains milestones.
2. **Stack imposée** : Vite + React + **TypeScript**, **Dexie** (IndexedDB), **@vite-pwa**, **Tailwind**, date-fns (+ **dexie-react-hooks** pour la lecture réactive).
3. **Contraintes** : interface **100 % en français** (toute chaîne utilisateur dans `src/i18n/fr.ts`), données **100 % locales** (IndexedDB, **pas de backend**), **100 % offline**.
4. **Identité** : nom **« Comptons »**, couleur accent **émeraude `#10b981`**, icône grille de points / tally-marks.
5. **Méthode** : déroule les milestones **dans l'ordre** (section 6). Chaque milestone = un livrable testable → termine-le, **valide son critère ✅**, montre le résultat (fait + comment tester), **puis** passe au suivant. Applique les « Rappels » concernés. **À chaque étape livrée : `npm run lint` à 0 erreur + batterie de checks au vert + commit** (le bug « écran noir » de la v1 — voir revue v1, M12 — aurait été attrapé par le lint, qui n'avait pas été relancé après M8).
6. **Avancement** : **M1 → M11 ✅ TOUS VALIDÉS (v1 complète).** **M12 (v1.1) ✅ TOUS VALIDÉS** — A → B → C livrés dans l'ordre (fix écran noir + ErrorBoundary + `render:check`, période « Tout temps », groupes de sections) ; chaque sous-étape livrée, testée et commitée avant la suivante (section 6).

## 1. Résumé du projet

**PWA** (Progressive Web App) installable sur iPhone, **100 % hors ligne**, **interface en français**.

Objectif : une app de comptage **flexible** où l'utilisateur crée des « sections » (trackers) pour suivre **n'importe quoi** (tractions, gainage, calories, temps de travail, etc.), avec **heatmap de suivi**, **statistiques** et **objectifs**.

### Décisions clés (validées avec l'utilisateur)
| Point | Choix |
|---|---|
| Forme | PWA (installable écran d'accueil iPhone, offline) |
| Stockage | **Local uniquement** (IndexedDB), 100 % privé, offline, sans compte |
| Flexibilité | Sections **libre-service** : chaque section est un tracker typé (compteur / durée / quantité) défini par l'utilisateur |
| Visualisation | Heatmap type **GitHub** + **stats** + **objectifs** |
| Objectifs | Par **période** (jour / semaine / mois) par section |
| Utilisateurs | **Monoprofile** (1 personne, 1 appareil) |
| Sauvegarde | Export/Import **JSON** + export **CSV** |
| Langue | Interface **100 % français** |
| Durées | **Minuteur intégré** (stopwatch) + saisie manuelle |
| Horaires | Chaque entrée porte un **horaire** |

## 2. Stack technique

- **Vite + React + TypeScript** — build, SPA
- **Dexie.js** — wrapper IndexedDB (stockage structuré, migrations versionnées, index)
- **dexie-react-hooks** — lecture réactive de la DB (`useLiveQuery`)
- **@vite-pwa/vite-pwa** — service worker, manifest, offline
- **Tailwind CSS** — styling rapide et cohérent
- **date-fns** — manipulation de dates (locales)
- **Zustand** — état global léger (ou hooks React si simplifié)
- **(optionnel) Recharts** — courbes de tendance pour les stats

> Justification : PWA → Vite/React/TS + vite-pwa est le combo le plus éprouvé, simple à déployer (statique, hostable n'importe où : Netlify, GitHub Pages, Vercel…). Dexie pour une vraie base locale avec migrations (data qui doit survivre aux évolutions).

## 3. Modèle de données

### Table `sections` (les trackers)
| Champ | Type | Description |
|---|---|---|
| `id` | number (auto-incrément) | clé primaire (`++id` Dexie) |
| `name` | string | « Tractions », « Gainage »… |
| `type` | `'count' \| 'duration' \| 'quantity'` | type de valeur |
| `unit` | string? | « reps », « min », « kcal », « h »… |
| `icon` | string? | emoji |
| `color` | string? | couleur (heatmap / cartes) |
| `goalDaily` | number? | cible / jour (en unité de base) |
| `goalWeekly` | number? | cible / semaine |
| `goalMonthly` | number? | cible / mois |
| `groupId` | number? | **v1.1 (M12-C)** : FK → `groups.id` (absent/`null` = sans groupe). Champ optionnel, **sans index** (filtre en mémoire, < 100 sections) |
| `sortIndex` | number | ordre d'affichage |
| `archived` | boolean | archivé ? |
| `createdAt` / `updatedAt` | number | timestamps (ms) |

> Pour `type: 'duration'`, la valeur est stockée en **secondes** (affichage en minutes).
> Pour `type: 'quantity'`, valeur décimale + `unit`.
> Pour `type: 'count'`, valeur entière.

### Table `entries`
| Champ | Type | Description |
|---|---|---|
| `id` | number (auto-incrément) | clé primaire (`++id` Dexie) |
| `sectionId` | number | FK → `sections.id` |
| `date` | string | `'YYYY-MM-DD'` (date **locale**) |
| `time` | string? | `'HH:mm'` (horaire) |
| `value` | number | quantité (en unité de base de la section) |
| `note` | string? | note optionnelle |
| `createdAt` | number | timestamp (ms) |

> **Règle d'agrégation** : le total journalier d'une section = somme des `value` de ses entrées du jour. Le modèle est uniforme quel que soit le type de section (plusieurs entrées/jour possibles : ex. tractions matin + soir).
>
> **Note d'implémentation (M2)** : les `id` sont des **numéros auto-incrémentés** (`++id` Dexie), pas des uuid — plus simple pour une app monoprofile locale. Voir `src/types/index.ts`.

### Table `groups` (**v1.1, M12-C**)
| Champ | Type | Description |
|---|---|---|
| `id` | number (auto-incrément) | clé primaire (`++id` Dexie) |
| `name` | string | « Sport », « Santé »… |
| `icon` | string? | emoji |
| `sortIndex` | number | ordre d'affichage |
| `createdAt` / `updatedAt` | number | timestamps (ms) |

> Un groupe ne **contient** rien par lui-même : le lien est `sections.groupId` (un groupe = une étiquette affichée). Un groupe supprimé ne supprime aucune section : ses sections passent « sans groupe ».

### Index Dexie
- `entries`: `++id`, `sectionId`, `[sectionId+date]`, `date`
- `sections`: `++id`, `sortIndex`, `archived`
- `groups` (**v1.1**): `++id`, `sortIndex`

### Migrations
Versions Dexie (`.version(n)`) pour évoluer le schéma sans perdre les données. Toujours versionner.

- **v1** (actuelle) : `sections: '++id, sortIndex, archived'`, `entries: '++id, sectionId, [sectionId+date], date'`.
- **v2** (M12-C) : + table `groups: '++id, sortIndex'` (le spec `sections` est inchangé — `groupId` est un champ optionnel non indexé). Définition Dexie : `this.version(2).stores({ sections: '++id, sortIndex, archived', groups: '++id, sortIndex' })`. Migration **no-op** sur les données existantes.

## 4. Architecture / structure de fichiers

```
CountingApp/
  index.html
  public/
    icons/                 # icônes PWA (192, 512) + apple-touch-icon
  scripts/
    db-check.mjs           # couche données (batterie, à étendre à chaque milestone qui touche la DB)
    heatmap-check.ts       # heatmap : intensités, périodes, objectif du jour
    aggregate-check.ts     # stats : total, moyenne, record, série
    export-import-check.ts # export / import JSON + CSV (évasions, validation)
    stopwatch-check.ts     # chronomètre : pause, reprise, horloge qui recule
    precache-check.mjs     # intégrité du précache PWA
    render-check.tsx       # v1.1 (M12-A) : smoke test de RENDU React (DOM simulé)
  src/
    main.tsx
    App.tsx                # routing + layout + barre d'onglets (+ ErrorBoundary, M12-A)
    types/index.ts         # Section, Entry, Group (v1.1), enums, types d'objectif
    db/
      dexie.ts             # schéma Dexie + versions/migrations + helpers CRUD
      seed.ts              # données démo optionnelles (1ères lances)
    lib/
      dates.ts             # helper dates locales (YYYY-MM-DD, semaine/mois)
      aggregate.ts         # totaux jour / semaine / mois, moyenne, record, streak
      heatmap.ts           # calcul des intensités de la heatmap (+ période 'all', v1.1)
      format.ts            # formatage nombre / durée / unités
      exportImport.ts      # export JSON + CSV, import JSON (validation)
    store/
      useStore.ts          # état global (Zustand) : sections actives, vue courante
    components/
      Heatmap.tsx          # composant heatmap type GitHub
      ProgressBar.tsx      # jauge de progression
      SectionCard.tsx      # carte section (vue Aujourd'hui)
      EntryForm.tsx        # formulaire d'ajout (valeur + horaire + note)
      Stopwatch.tsx        # minuteur start/stop
      NumberStepper.tsx    # incrément/décrément rapide
      GroupList.tsx        # v1.1 (M12-C) : bloc « Groupes » (Paramètres)
      ErrorBoundary.tsx    # v1.1 (M12-A) : écran d'erreur + « Réessayer »
      (autres: Modal, EmptyState, TabBar, PeriodSwitch…)
    views/
      TodayView.tsx        # vue « Aujourd'hui » (+ groupes, v1.1)
      SectionDetailView.tsx# détail section (heatmap, stats, objectifs, historique)
      SettingsView.tsx     # paramètres (gestion sections + groupes, export/import)
    i18n/
      fr.ts                # TOUTES les chaînes d'interface en français
  vite.config.ts           # config vite-pwa, manifest, PWA
  package.json
```

## 5. Écrans / vues

1. **Aujourd'hui (Home)** — liste des sections ; pour chacune : total du jour, bouton d'ajout rapide, mini-jauge vs objectif du jour. **v1.1 (M12-C)** : sections **sans groupe d'abord** (ordre actuel), puis chaque **groupe** en en-tête (icône + nom) + ses sections.
2. **Détail section** — heatmap (commutateur mois / trimestre / année / **tout temps** v1.1), stats (total, moyenne, record, série), objectifs jour/semaine/mois avec jauges, historique des entrées (groupé par jour), ajout d'entrée (+ stopwatch si durée).
3. **Paramètres** — gestion des sections (créer, renommer, réordonner, archiver, supprimer, modifier type/unité/couleur/iconne/objectifs/**groupe** v1.1), **gestion des groupes (v1.1)**, export/import, à propos.

**Navigation** : barre d'onglets basse (Aujourd'hui | Paramètres). Le détail d'une section est une vue « push » (retour au tap).

## 6. Milestones (ordre de réalisation — chaque étape = un livrable testable)

> L'agent de codage doit livrer et valider **chaque milestone avant de passer au suivant**.

### M1 — Scaffold ✅
Vite + React + TS, Tailwind, @vite-pwa, structure de dossiers, layout de base + barre d'onglets, interface française (i18n), manifest + icônes.
- ✅ L'app se charge, s'installe (PWA) et est accessible hors ligne.

### M2 — Couche données ✅
Schéma Dexie (`sections`, `entries`), index, versions/migrations, helpers CRUD, seed de données démo.
- ✅ On peut créer/lire/mettre à jour/supprimer sections et entrées dans la DB, et relancer l'app sans perte.
- Livré avec `scripts/db-check.mjs` (`npm run db:check`, 22 checks) — à étendre à chaque milestone qui touche la DB.

### M3 — Vue « Aujourd'hui » + ajout d'entrée ✅
Liste des sections avec total du jour ; formulaire d'ajout rapide (valeur + horaire + note), persisté en DB.
- ✅ Ajouter une entrée met à jour le total du jour en direct.
- Lecture réactive via `useLiveQuery` (dexie-react-hooks).

### M4 — Gestion des sections
Créer / éditer / archiver / supprimer / réordonner ; champs `name`, `type`, `unit`, `icon`, `color`, objectifs.
- ✅ L'utilisateur définit librement ses propres sections (libre-service).

#### 📌 Rappels issus de la revue M3 (à prendre en compte)
1. **Cohérence i18n (à faire dans M4)** : certains `aria-label` sont en dur dans le code (« Décrémenter » / « Incrémenter » dans `NumberStepper`, « Navigation principale » dans `TabBar`). Le plan impose que **toute chaîne utilisateur passe par `src/i18n/fr.ts`** → les y déplacer (ex. `fr.a11y.*`).
2. **Durées : précision sub-minute** : le formulaire rapide (`EntryForm`) fait saisir des **minutes entières** (step 1). Le stockage en secondes est déjà prêt, mais prévoir :
   - **M6** (édition d'entrée) : permettre de saisir/éditer en **min + sec** (ex. 1 min 30 s) pour les sections `duration`.
   - **M7** (stopwatch) : le chronométrage donne naturellement les secondes → l'entrée stocke le temps exact (pas d'arrondi à la minute).
3. **Passe minuit (à traiter en M11)** : dans `TodayView`, `dateLabel` (calculé au chargement du module) et `today` ne se rafraîchissent pas si l'app reste ouverte au-delà de minuit → les « totaux du jour » afficheraient le jour précédent. Corriger en M11 (timer à minuit ou re-calc au retour au foreground, `visibilitychange`).
4. **UX optionnelle (M4 ou M6)** : pour les sections `count`, ajouter des **valeurs rapides** (chips +5 / +10 / +20) dans `EntryForm` pour éviter de tapoter +19 fois pour « 20 tractions ».

### M5 — Détail section + Heatmap
Calcul des totaux journaliers ; composant heatmap type GitHub ; commutateur de période (mois/trimestre/année) ; légende.
- ✅ Heatmap fidèle, lisible et performante.


#### 📌 Rappels issus de la revue M4 (à prendre en compte)
1. **Fuite i18n (petite correction)** : dans SettingsView, le compteur de sections actives affiche « N active(s) » en dur et en anglais → à déplacer dans fr.ts (ex. settings.sections.activeCount : (n) => « N section(s) active(s) »), en français. À faire dans M5 ou M11.
2. **Réordonnancement — cas limite (optionnel, à traiter en M11)** : la liste Paramètres mélange sections actives + archivées ; « descendre » la dernière section active échange sa position avec la première archivée → aucun effet visible dans « Aujourd'hui ». Suggestion : désactiver le bouton « descendre » pour la dernière section active.

### M6 — Historique des entrées
Liste chronologique des entrées d'une section, groupée par jour ; édition/suppression d'une entrée.
- ✅ Historique complet et modifiable.


#### 📌 Rappels issus de la revue M5 (mineurs, à traiter au fil de l'eau)
1. **UX** : dans SectionDetailView, si un jour est sélectionné puis que l'utilisateur change de période (Mois/Trimestre/Année), la sélection disparaît silencieusement → à resetter proprement (setSelectedDate(null) au changement de période) dans M6.
2. **Chaîne orpheline** : fr.heatmap.selectedDay est définie mais inutilisée → soit l'afficher comme libellé du encart « jour sélectionné », soit la supprimer (M6).
3. **Helper orphelin** : lib/dates.ts exporte dayOfWeekMondayBased (non utilisé) → à garder (utile M6/M8) ou à supprimer.

### M7 — Stopwatch (durées)
Minuteur start/pause/stop pour les sections `duration` ; le temps écoulé devient une entrée (en secondes).
- ✅ Gainage / temps de travail chronométrables.


#### 📌 Rappels issus de la revue M6 (mineurs, à traiter au fil de l'eau)
1. **Ordre des entrées dans un jour** : dans HistoryList, les entrées d'un même jour s'affichent par ordre d'ajout (id décroissant) et non par horaire. Suggestion (M7 ou M11) : trier chaque groupe de jour par `time` croissant (ordre chronologique de la journée) quand l'horaire existe.
2. **Historique complet en mémoire** : la vue détail charge TOUTES les entrées de la section (`where('sectionId').toArray()`). Correct pour la v1, mais à terme (années de saisie quotidienne → milliers de lignes) prévoir en M11 une pagination (« Charger plus ») ou un plafonnement.

### M8 — Stats & objectifs
Total, moyenne, record (meilleur jour), série en cours (streak) ; jauges de progression jour/semaine/mois.
- ✅ Suivi + objectifs visuels.


#### 📌 Rappels issus de la revue M7 (à prendre en compte)
1. **Stopwatch accessible uniquement depuis la vue détail** : l'ajout rapide (SectionCard, vue « Aujourd'hui ») propose toujours la saisie manuelle seule pour les sections `duration`. Suggestion (M8 ou M11) : ajouter un raccourci ⏱ dans la carte pour lancer le chronomètre sans ouvrir le détail.
2. **Stopwatch perdu si on quitte la vue** : si l'utilisateur repart (bouton retour) ou bascule d'app pendant un chrono en cours, le temps est perdu (composant démonté). À traiter en M11 : garde le chrono dans le store global (Zustand) + avertissement ou reprise à la réouverture.

### M9 — Export / Import
Export JSON (backup complet : sections + entries) + export CSV (entrées) ; import JSON (fusion/replace) avec validation.
- ✅ Sauvegarde et migration d'appareil possibles.


#### 📌 Rappels issus de la revue M8 (mineur, à traiter au fil de l'eau)
1. **Pluriel de la série** : « 1 jours d'affilée » est affiché quand la série vaut 1 → faire fr.stats.streakHint en fonction de n (ex. (n) => n === 1 ? '1 jour d'affilée' : `${n} jours d'affilée`) ou afficher « Série : N » + libellé fixe.

### M10 — Polish PWA
Manifest, icônes, offline, prompt d'installation, meta iOS (viewport-fit, apple-touch-icon, display standalone), safe-area.
- ✅ App installable et offline impeccable sur iPhone.

### M11 — Finitions ✅
Onboarding/first-run, états vides, accessibilité, dark mode.
- ✅ Revue M11 (v1 complète) : les 4 points consolidés traités + bonus dark mode, onboarding, a11y focus.
  - **Persistance bannière d'installation** (revue M10) : clé `comptons:install-dismissed` (clés localStorage centralisées dans `lib/storage.ts`).
  - **Passe minuit** (revue M3) : hook `useToday()` — timer jusqu'à minuit (+5 ms) + `visibilitychange` ; utilisé partout où la date du jour compte.
  - **Pagination historique** (revue M6) : `PAGE_SIZE = 30` + « Charger plus (N entrées plus anciennes) », reset au changement de section.
  - **Stopwatch global** (revue M7) : logique pure `lib/stopwatch.ts` (horodatages, pas de compteur) + store Zustand ; survit aux changements de vue / bascules d'app ; indicateur temps réel sur la carte (⏱ allumé, « Chrono en cours · mm:ss ») ; un seul chrono à la fois (écran « Un chrono est déjà en cours pour X » + « Voir ce chrono ») ; annulation avec confirmation (2 taps) ; tests `stopwatch:check`.
  - **Bonus** : dark mode (Système/Clair/Sombre, persisté, appliqué avant 1er rendu → pas de flash, `@custom-variant dark` Tailwind v4, `color-scheme` natifs, meta theme-color dynamique) ; onboarding 1er lancement (1 seule fois) ; anneau `:focus-visible` ; point revue M4 n°2 (▼ désactivé sur la dernière section active) aussi traité.
  - **Nouveau check** : `offline:check` (intégrité du précache : chaque fichier de `dist/` est pré-caché → 100 % offline vérifié).


#### 📌 Revue M10 + consolidation des points « à traiter en M11 » — ✅ TOUS TRAITÉS (revue M11 ci-dessus)
1. **Bannière d'installation (revue M10)** : le masquage (×) n'est pas persisté → la suggestion est re-proposée à chaque rechargement. Persister le masquage dans localStorage.
2. **Passe minuit (revue M3)** : TodayView ne se met pas à jour à minuit (dateLabel calculé au chargement du module + today recalculé à chaque render sans re-render à minuit) → timer à minuit ou re-calc au retour au foreground (visibilitychange).
3. **Pagination de l'historique (revue M6)** : la vue détail charge toutes les entrées de la section → prévoir un « Charger plus » (ou plafonnement) pour les historiques longs.
4. **Stopwatch global (revue M7)** : un chrono en cours est perdu si l'utilisateur quitte la vue ou bascule d'app → garder le chrono dans le store global (Zustand) + reprise à la réouverture.

---

### 📌 Revue v1 — retours du test utilisateur réel (post-M11)

L'utilisateur a testé la v1 complète en conditions réelles (VS Code local). Retours :
- ✅ **Le design général est validé** : on y touche pas (les évolutions v1.1 réutilisent les composants/typos existants).
- ✅ **L'UX d'ajout d'entrées est validée** (valeurs rapides, horaires, dates) : on y touche pas.
- 🔴 **BUG CRITIQUE — écran noir au clic sur une section** (détail ci-dessous, traité en M12-A).
- ➕ **Besoin : statistiques « tout temps »** d'une section (traité en M12-B).
- ➕ **Besoin : grouper les sections** (ex. « pompes » + « gainage » dans un groupe) — regroupement **visuel simple**, sans stats de groupe (traité en M12-C, validé par l'utilisateur).

**Analyse du bug (cause racine, M8)** : dans `src/views/SectionDetailView.tsx`, le `useMemo` (série, ~ligne 97) est appelé **après** les early returns (« Chargement… » / « Section introuvable », ~lignes 67-87) → violation des *rules of hooks* : 1er rendu (liveQuery en attente) = N hooks, 2e rendu (données arrivées) = N+1 hooks → React lève « Rendered more hooks than during the previous render » → pas d'error boundary → **tout l'arbre React se démonte → écran noir** (blanc en thème clair). Déterministe, toutes sections. `npm run lint` (`react/rules-of-hooks: "error"` déjà actif dans `.oxlintrc.json`) **déTECTAIT déjà l'erreur** — le lint n'avait simplement pas été relancé après M8. Leçon ancrée en §0 (méthode) : **lint à 0 erreur à chaque étape livrée**.

---

### M12 — v1.1 : fix écran noir + « Tout temps » + groupes ✅

> **Ordre impératif : A → B → C.** Chaque sous-étape = livrable testable (lint + checks + commit) avant la suivante. ✅ Fin de M12 : statut ci-dessous + README mis à jour (fonctionnalités : stats « Tout temps », groupes ; batterie de vérifications : `render:check`).

#### M12-A — 🔴 Fix écran noir du détail de section (critique)

**Travaux** :
1. **Fix** (`src/views/SectionDetailView.tsx`) : remplacer `const streak = useMemo(...)` par un **simple appel** `computeStreak(new Set(entries.map((e) => e.date)), today)` placé **après** les early returns (un appel de fonction ordinaire est légal après un return ; le memo était de toute façon inefficace — `entries` est un nouveau tableau à chaque update liveQuery). Supprimer l'import `useMemo` devenu orphelin. Ne déplacer aucun autre hook.
2. **Error boundary** (`src/components/ErrorBoundary.tsx`, wrapper de `<App />` dans `main.tsx`) : à toute erreur de rendu, afficher un écran FR (« Oups… » / « Une erreur inattendue s'est produite. » / bouton « Réessayer » qui remonte la clé du composant pour un remount propre) + `console.error` de l'erreur. Chaînes dans `fr.error.*` (`title`, `text`, `retry`). Style : réutilisation de la typo/spacing existants (pas de nouveau design).
3. **Check de rendu** (`scripts/render-check.tsx` + `npm run render:check` dans package.json) : premier check qui couvre le **chemin de rendu React** (les autres checks ne testent que les libs pures). Environnement : **happy-dom** (nouvelle devDependency) + **fake-indexeddb** (déjà dispo) + `seedIfEmpty`. Scénario minimal : monter l'app → assert que la vue « Aujourd'hui » rend les cartes de sections → **cliquer sur une section** → assert que la vue détail rend (en-tête section, heatmap, stats) → « Retour » → assert retour à Aujourd'hui.
4. **Procédure** : rappeler dans le code de chaque étape M12 (et pour la suite) : `npm run lint` + batterie de checks avant commit.

**Critères d'acceptation M12-A** :
- [x] Clic sur n'importe quelle section (avec ou sans données, thème clair et sombre) → détail affiché, **pas d'écran noir** (couvert par `render:check`).
- [x] `render:check` passe — et **échoue** si l'on réintroduit volontairement le `useMemo` conditionnel (preuve anti-régression démontrée : 6 échecs avec l'erreur exacte de la v1, puis revert).
- [x] Erreur artificielle forcée dans un enfant (test) → écran d'erreur FR + « Réessayer » remet l'app en état (scénario 6 de `render:check`).
- [x] `npm run lint` 0 erreur ; tous les checks existants passent.

#### M12-B — Période « Tout temps » (stats all time par section)

**Travaux** :
1. `lib/heatmap.ts` : `Period = 'month' | 'quarter' | 'year' | 'all'`. `heatmapRange` (ou une variante dédiée) gère `'all'` : **début = 1ʳᵉ entrée de la section, plafonné à 156 semaines (3 ans) avant aujourd'hui** ; si la section n'a **aucune entrée**, `'all'` se comporte comme `'year'` (1er janvier de l'année en cours → aujourd'hui). La grille reste alignée lundi/dimanche comme aujourd'hui ; la fin est inchangée (dimanche de la semaine en cours). La 1ʳᵉ entrée est connue **sans requête DB** : c'est le dernier élément du tableau `entries` déjà chargé en mémoire dans `SectionDetailView` (trié décroissant).
2. `totalsByDate` en mode `'all'` : construit **en mémoire** depuis `entries` (déjà chargées pour l'historique) — pas de requête DB supplémentaire. Les modes mois/trimestre/année sont inchangés.
3. `StatsCard` : aucun changement de code (reçoit `stats = computeStats(totalsByDate)` → total/moyenne/record/jours actifs deviennent all time naturellement). La **série** l'était déjà. Les **jauge d'objectifs** (jour/semaine/mois) sont inchangées.
4. `PeriodSwitch` : 4ᵉ onglet « Tout temps » (`fr.periods.all = 'Tout temps'`).
5. Heatmap : aucune modification du composant (le scroll horizontal existe déjà) ; la fenêtre est bornée à 156 semaines → ≤ ~157 colonnes, perf garantie.

**Justification du plafond** (décision validée avec l'utilisateur) : le commutateur mois/trimestre/année sert déjà à changer d'échelle ; « Tout temps » doit s'**adapter à l'historique réel** — un utilisateur qui a commencé il y a 2 semaines voit une grille resserrée sur 2 semaines (pas 3 ans de cases vides), un utilisateur historique voit exactement 3 ans de heatmap tandis que ses **stats** restent 100 % all time.

**Critères d'acceptation M12-B** :
- [x] « Tout temps » : total / moyenne / record / jours actifs = historique **complet** de la section (vérifié par `aggregate:check` sur un historique simulé de 400 semaines).
- [x] Section récente → heatmap « Tout temps » compacte **sans jours vides en tête** ; section sans entrée → grille identique à « Année » ; historique > 3 ans → heatmap plafonnée à 156 semaines, stats inchangées (all time) — tous cas couverts par `heatmap:check`.
- [x] Mois / Trimestre / Année non régressés ; `heatmap:check` + `aggregate:check` étendus (fenêtre `'all'`, plafond 156 semaines, fallback sans entrée) ; `render:check` couvre le basculement Mois → Tout temps (scénario 3).

#### M12-C — Groupes de sections (regroupement visuel simple)

**Modèle de données (migration Dexie v2)** :
- Nouvelle table `groups` (§3) : `++id, name, icon?, sortIndex, createdAt, updatedAt` (+ type `Group` dans `src/types/index.ts`).
- `sections.groupId?: number` (optionnel, **sans index** — filtre en mémoire).
- `this.version(2).stores({ sections: '++id, sortIndex, archived', groups: '++id, sortIndex' })` — migration **no-op** sur les données existantes (nouvelle table vide, `groupId` absent = sans groupe).
- Helpers dans `src/db/dexie.ts` : `listGroups()` (triées sur `sortIndex`), `createGroup(data)`, `updateGroup(id, changes)`, `deleteGroup(id)` — **transaction** : sections du groupe → `groupId: null`, puis suppression du groupe (pas de référence orpheline ; pas de cascade sur les sections).

**UX** (design existant, aucun nouveau style) :
1. **Aujourd'hui** : sections **sans groupe d'abord** (ordre actuel — une app sans groupe est **visuellement identique à la v1**), puis chaque groupe (ordre `sortIndex`) avec son **en-tête** (icône + nom, style de libellé compact comparable aux titres de blocs de Paramètres) + les sections du groupe (ordre `sortIndex` interne). Cartes `SectionCard` inchangées.
2. **Paramètres** : nouveau bloc **« Groupes »** (après « Sections », avant « Données ») : lister les groupes (icône + nom), **créer** (mini-forme inline : nom + icône), **renommer**, changer l'icône, **réordonner** (▲▼ comme les sections), **supprimer** (confirmation 2 taps si le groupe contient des sections, avec le nombre : « N section(s) resteront sans groupe »). Composant dédié `src/components/GroupList.tsx`.
3. **SectionForm** : nouveau champ **« Groupe »** (select : « Sans groupe » + liste des groupes triées), placé entre icône/couleur et objectifs. Création de section : par défaut « Sans groupe ».
4. **Vue détail** : **inchangée** (un groupe n'est pas une section ; pas de stats de groupe en v1.1).
5. i18n : `fr.groups.*` (titre, vide, nouveau, nom, icône, suppr., supprConfirm(n), réordonner) + `fr.sectionForm.group` / `groupNone` — **toutes** les chaînes dans `fr.ts`.

**Données (export/import)** :
- Backup JSON → **`version: 2`** : `{ app, version: 2, exportedAt, groups: Group[], sections: Section[], entries: Entry[] }` (`BACKUP_FORMAT_VERSION = 2` dans `lib/exportImport.ts`).
- Validation à l'import : `groups` (si présent) validé strictement (id, nom, sortIndex, horodatages, icône optionnelle) ; `groupId` d'une section (si présent) **doit référencer un groupe du backup** (sinon erreur lisible) ; les sections sans `groupId` restent valides. Un **backup v1 (sans `groups`) reste importable** (sections → sans groupe).
- Import `merge` : upsert des groupes **par id** (comme sections/entrées). Import `replace` : `clear()` de `groups` inclus, puis restauration.
- **CSV : inchangé** (entrées uniquement).

**Critères d'acceptation M12-C** :
- [x] Migration v1 → v2 : une base existante (v1, avec données) monte sans perte (`db:check` §7 — base v1 créée à la main, montée par `ComptonsDB` v2).
- [x] CRUD groupes complet (créer / renommer / icône / réordonner / supprimer) ; suppression d'un groupe → ses sections passent « sans groupe » et restent intactes (`db:check` §8).
- [x] Affectation d'une section à un groupe depuis le SectionForm (création et édition) ; « Sans groupe » par défaut.
- [x] Aujourd'hui : sans groupes = identique à la v1 ; avec groupes = en-têtes + sections groupées dans l'ordre (`render:check` §5).
- [x] Roundtrip JSON avec groupes (merge + replace) ; import d'un backup v1 OK ; backup v2 sur app v2 OK (`db:check` §9 + `export:check` §6).
- [x] `db:check` (54 checks) + `export:check` étendus et au vert ; `render:check` (24 checks) couvre une vue Aujourd'hui groupée.

## 7. Décisions de conception / notes (à respecter)

- **Couleur de la heatmap** : intensité = valeur / **max de la période visible** (style GitHub), **+ repère distinct pour « objectif du jour atteint »**. *(Validé.)*
- **Objectifs** : **par section seulement** (pas d'objectif global toutes sections confondues). *(Validé.)*
- **Hébergement** : **Netlify** (statique, gratuit, HTTPS — requis pour PWA/offline). *(Validé.)*
- **Timezone** : toujours en **date locale** (`'YYYY-MM-DD'`), **pas de UTC**, pour éviter les décalages de jour.
- **Migration des données** : versions Dexie obligatoires à chaque évolution du schéma.
- **Performance** : index `[sectionId+date]` ; agréger uniquement sur la période visible (pas tout l'historique) — **exception v1.1** : la période « Tout temps » agrége tout l'historique **en mémoire** (entrées déjà chargées pour l'historique, zéro requête DB supplémentaire) et la heatmap y est **plafonnée à 156 semaines** (grille bornée, perf garantie). *(Validé avec l'utilisateur, revue v1.)*
- **Stats « Tout temps » (v1.1)** : période `all` = fenêtre heatmap 1ʳᵉ entrée → aujourd'hui (plafond 156 semaines ; fallback « année en cours » si aucune entrée) ; stats (total/moyenne/record/jours actifs) = historique complet ; série déjà all time. *(Validé avec l'utilisateur, revue v1.)*
- **Groupes (v1.1)** : regroupement **visuel simple** — pas de stats/totaux de groupe, pas de vue « groupe » en v1.1 (candidat v1.2 si besoin). Un groupe = étiquette (`groups` table + `sections.groupId`), sans cascade à la suppression. Sections sans groupe affichées d'abord. *(Validé avec l'utilisateur, revue v1.)*
- **Spécificités iOS PWA** : icônes + meta tags, mode `standalone`, safe-area (encombrements de l'iPhone), tester l'installation et l'offline sur un vrai iPhone.
- **Format des durées** : stockées en secondes, affichées en `h min` ou `min s` selon la grandeur.
- **Robustesse React (M12-A)** : **aucun hook après un retour conditionnel** (rule of hooks, lint `react/rules-of-hooks: error`) + **ErrorBoundary** au sommet de l'app (jamais d'écran noir : une erreur de rendu affiche un écran d'erreur FR avec « Réessayer »). Le rendu React est couvert par `render:check` (DOM simulé), car les autres checks ne testent que les libs pures. *(Revue v1.)*

## 8. Critères d'acceptation (v1)

- [x] Installable sur iPhone (écran d'accueil) et **100 % hors ligne**.
- [x] Interface **100 % en français**.
- [x] Création **libre** de sections typées (compteur / durée / quantité) avec unité, couleur, icône, objectifs.
- [x] Ajout d'entrées avec valeur, horaire, note ; **stopwatch** pour les durées.
- [x] **Heatmap** type GitHub par section + commutateur de période.
- [x] **Stats** (total, moyenne, record, série) + **objectifs** jour/semaine/mois avec jauges.
- [x] **Historique** des entrées (édition / suppression).
- [x] **Export/Import** JSON + export **CSV**.
- [x] Données **persistantes** et **privées** (local IndexedDB).

> **Critères v1.1 (M12)** : voir les critères d'acceptation de M12-A / M12-B / M12-C (section 6).

## 9. Identité de l'app (✅ validée)

- **Nom** : **« Comptons »**
- **Couleur d'accent** : **émeraude** `#10b981`
- **Icône** : grille de points carrés (évoque la heatmap) / tally-marks, sur fond émeraude.

> Impacte M1 (manifest) et M10 (icônes). À respecter dans `vite.config.ts`, `public/icons/`, `index.html`.

## 10. Statut

- **M1 → M11 ✅ TOUS VALIDÉS (v1 complète)** — testée en conditions réelles par l'utilisateur (revue v1, section 6) : design et UX d'ajout validés ; 1 bug critique + 2 besoins identifiés.
- **M12 (v1.1) ✅ TOUS VALIDÉS** — livrés dans l'ordre A → B → C, chaque sous-étape testée + commitée avant la suivante :
  - **M12-A** ✅ fix écran noir (bug hooks) + ErrorBoundary + `render:check` (preuve anti-régression démontrée) + lint obligatoire à chaque étape
  - **M12-B** ✅ période « Tout temps » (stats all time, heatmap adaptative plafonnée à 156 semaines)
  - **M12-C** ✅ groupes de sections (table `groups`, Dexie v2 no-op, UI, export/import v2)
- **Post-v1.1 (facultatif, non bloquant)** :
  - `fr.sectionForm.deleteConfirm` utilise la notation parenthésée « N entrée(s) seront définitivement supprimée(s) » → en faire un vrai pluriel fonction de n (cohérence avec `activeCount`, `streakValue`, `loadMoreCount`).
  - Stats / vue de niveau « groupe » (candidat v1.2, à confirmer avec l'utilisateur).
- **`PLAN.md` (à la racine du projet) est la source de vérité.**
- Procédure : valider chaque milestone avant de passer au suivant ; consigner les rappels de revue sous le milestone concerné ; **`npm run lint` à 0 erreur à chaque étape livrée** (revue v1).
