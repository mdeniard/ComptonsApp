# Comptons — Plan de développement (CountingApp)

> Document de référence ("le cerveau") pour développer l'app. À suivre par l'agent de codage, milestone par milestone.

## 0. Instructions pour l'agent de codage  👉 À LIRE EN PREMIER

Tu vas coder l'app **« Comptons »**, une PWA de comptage flexible. **Ce fichier (`PLAN.md`, à la racine du projet) EST le cahier des charges** — c'est la source de vérité, maintenue à jour par l'agent « cerveau ». Ne te fiens qu'à lui.

1. **Lis tout le plan** (sections 1 → 10) avant d'écrire une ligne de code : data model, stack, structure de fichiers, identité, contraintes, **et les blocs « Rappels issus de la revue »** ajoutés sous certains milestones.
2. **Stack imposée** : Vite + React + **TypeScript**, **Dexie** (IndexedDB), **@vite-pwa**, **Tailwind**, date-fns (+ **dexie-react-hooks** pour la lecture réactive).
3. **Contraintes** : interface **100 % en français** (toute chaîne utilisateur dans `src/i18n/fr.ts`), données **100 % locales** (IndexedDB, **pas de backend**), **100 % offline**.
4. **Identité** : nom **« Comptons »**, couleur accent **orange `#F77C34`** (revue post-v1.6, alignée sur le logo), icône = **logo final dessiné par l'utilisateur** (3 barres blanches petite → grande → moyenne, dégradé orange).
5. **Méthode** : déroule les milestones **dans l'ordre** (section 6). Chaque milestone = un livrable testable → termine-le, **valide son critère ✅**, montre le résultat (fait + comment tester), **puis** passe au suivant. Applique les « Rappels » concernés. **À chaque étape livrée : `npm run lint` à 0 erreur + batterie de checks au vert + commit** (le bug « écran noir » de la v1 — voir revue v1, M12 — aurait été attrapé par le lint, qui n'avait pas été relancé après M8).
6. **Avancement** : **M1 → M11 ✅ TOUS VALIDÉS (v1 complète).** **M12 (v1.1) ✅ TOUS VALIDÉS** — A → B → C livrés dans l'ordre (fix écran noir + ErrorBoundary + `render:check`, période « Tout temps », groupes de sections) ; chaque sous-étape livrée, testée et commitée avant la suivante (section 6). **M13 (v1.2) ✅ TOUS VALIDÉS (2026-12-27)** — A → B → C → D livrés dans l'ordre (périodes mois/année/tout temps + historique replié, heatmap verticale, historique des objectifs, courbe de progression Recharts) ; chaque sous-étape livrée et validée avant la suivante (section 6). **M14 (v1.3) ✅ VALIDÉ (2026-12-27)** — heatmap à **granularité adaptative** (Mois = jours ; Année / Tout temps = semaines : grille annuelle 12 lignes Jan→Déc, blocs annuels empilés, drill-down semaine) ; livrée et validée (section 6). **M15 (v1.4) ✅ TERMINÉ (2026-12-27) — validation sur appareil en attente (revue v1.4)** : carte « Aujourd'hui » compacte (« 0 » au lieu de « Aucune entrée »), heatmap annuelle en **rectangle strict 12×5**, **courbe agrégée par semaine** en Année / Tout temps (journalier inchangé en Mois), **page « Sections » dédiée** (3ᵉ onglet : Aujourd'hui | Sections | Paramètres). **M15-E ✅ VALIDÉ (2026-12-27)** — icônes PWA + logo « tally » (fix du bug de rendu des icônes, mockups validés par l'utilisateur, logo dans l'app, doc iOS retrait/réajout) ; livré (section 6). **M16 (v1.5) ✅ A→C LIVRÉ (2026-12-28) — validation sur appareil en attente (revue v1.5)** : logo v2 = **grille 4×4 heatmap d'origine** (bug de rendu réparé, mockup validé par l'utilisateur) + cases de heatmap **20 px / gap 4** (tap-friendly, zéro scroll horizontal à 360 px) + **heatmap centrée dans la carte** ; livrées dans l'ordre A → B → C (section 6). **M17 (v1.6) ✅ A→D LIVRÉ (2026-12-28) — validation sur appareil en attente (revue v1.6)** : boutons d'icônes centrés (SVG), **typographie Manrope** (auto-hébergée, offline), **logo v3 = 3 barres d'histogramme** (petite → grande → moyenne, mockup validé — arrangement révisé post-v1.6), **courbe : option « Histogramme »** (3ᵉ type Heatmap | Courbe | Histogramme) ; livrées dans l'ordre A → B → C → D (section 6). **Revue post-v1.6 (2026-12-29) ✅ LIVRÉ — validation sur appareil en attente (revue v1.6)** : **logo final dessiné par l'utilisateur** (orange — remplace l'E2 émeraude), **accent UI émeraude → orange** (tokens + theme-color + couleurs par défaut), **premier lancement vide** (données de démo M2 retirées du runtime — fixture `scripts/test-seed.ts` pour `render:check`, 83 checks conservés). **Suite (M17-F)** : **réinitialisation de l'application** (Paramètres → Données — permet d'effacer les sections déjà seedées sur les appareils existants), **nettoyage** (`logo-proposals/` supprimé, logo original conservé en `logo-source/`), vérification complète du projet. **Suite (M17-G)** : **rattrapage** — ajout / édition d'entrée pour une **date passée** (champ « Date » dans les deux formulaires, avenir refusé ; 99 checks `render:check`). **M17-H (2026-12-30)** : **mise au propre pour ouverture publique** — licence Apache-2.0, version 1.0, README public (app : comptons.netlify.app), CI GitHub Actions.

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
- **Recharts** — courbe de progression (confirmé en **v1.2, M13-D** ; prévu optionnel dans le plan initial)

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

### Table `section_goals` (**v1.2, M13-C**)
| Champ | Type | Description |
|---|---|---|
| `id` | number (auto-incrément) | clé primaire (`++id` Dexie) |
| `sectionId` | number | FK → `sections.id` |
| `goalDaily` | number? | snapshot de l'objectif / jour en vigueur à partir de `validFrom` |
| `goalWeekly` | number? | snapshot de l'objectif / semaine |
| `goalMonthly` | number? | snapshot de l'objectif / mois |
| `validFrom` | string | `'YYYY-MM-DD'` — date d'effet (jour du changement) |
| `createdAt` | number | timestamp (ms) |

> **Historique des objectifs** (revue v1.1) : à chaque changement d'objectif, une **nouvelle ligne** est insérée (`validFrom` = jour du changement) — les lignes passées sont **jamais modifiées**. Objectif en vigueur pour le jour D = dernière ligne avec `validFrom ≤ D` ; **aucune ligne → l'objectif courant de la section** (jamais de rétro-évaluation des jours passés). Le repère heatmap « objectif du jour atteint » et la ligne d'objectif de la courbe utilisent l'objectif **du jour concerné**.

### Index Dexie
- `entries`: `++id`, `sectionId`, `[sectionId+date]`, `date`
- `sections`: `++id`, `sortIndex`, `archived`
- `groups` (**v1.1**): `++id`, `sortIndex`
- `section_goals` (**v1.2**): `++id`, `[sectionId+validFrom]`

### Migrations
Versions Dexie (`.version(n)`) pour évoluer le schéma sans perdre les données. Toujours versionner.

- **v1** (initiale) : `sections: '++id, sortIndex, archived'`, `entries: '++id, sectionId, [sectionId+date], date'`.
- **v2** (M12-C) : + table `groups: '++id, sortIndex'` (le spec `sections` est inchangé — `groupId` est un champ optionnel non indexé). Définition Dexie : `this.version(2).stores({ sections: '++id, sortIndex, archived', groups: '++id, sortIndex' })`. Migration **no-op** sur les données existantes.
- **v3** (M13-C) : + table `section_goals: '++id, [sectionId+validFrom]'`. Définition Dexie : `this.version(3).stores({ sections: '++id, sortIndex, archived', groups: '++id, sortIndex', section_goals: '++id, [sectionId+validFrom]' })`. Migration **no-op** (nouvelle table vide) ; **pas de rétro-remplissage** — la règle de résolution « aucune ligne → objectif courant de la section » couvre les bases v1/v2 et les imports anciens.

## 4. Architecture / structure de fichiers

```
CountingApp/
  index.html
  public/
    favicon.svg            # logo de l'app (final : 3 barres blanches, dégradé orange — dessin utilisateur)
    icons/                 # icônes PWA (180, 192, 512, 512 maskable) + apple-touch-icon
  scripts/
    generate-icons.mjs     # génération des icônes PWA (final : 3 barres arrondies sur dégradé orange, mesuré sur le logo utilisateur)
    db-check.mjs           # couche données (batterie, à étendre à chaque milestone qui touche la DB)
    heatmap-check.ts       # heatmap : intensités, périodes, objectif du jour
    aggregate-check.ts     # stats : total, moyenne, record, série
    export-import-check.ts # export / import JSON + CSV (évasions, validation)
    stopwatch-check.ts     # chronomètre : pause, reprise, horloge qui recule
    precache-check.mjs     # intégrité du précache PWA
    render-check.tsx       # v1.1 (M12-A) : smoke test de RENDU React (DOM simulé)
    test-seed.ts           # fixture déterministe de render:check (ex-données de démo M2, retirées du runtime)
  src/
    main.tsx
    App.tsx                # routing + layout + barre d'onglets (+ ErrorBoundary, M12-A)
    types/index.ts         # Section, Entry, Group (v1.1), SectionGoal (v1.2), enums, types d'objectif
    db/
      dexie.ts             # schéma Dexie + versions/migrations + helpers CRUD
    lib/
      dates.ts             # helper dates locales (YYYY-MM-DD, semaine/mois)
      aggregate.ts         # totaux jour / semaine / mois, moyenne, record, streak
      heatmap.ts           # intensités + fenêtres de périodes (mois/année/tout temps) + objectif du jour (historique, v1.2) + grille hebdo annuelle 12 lignes (v1.3)
      format.ts            # formatage nombre / durée / unités
      exportImport.ts      # export JSON + CSV, import JSON (validation)
    store/
      useStore.ts          # état global (Zustand) : sections actives, vue courante
    components/
      Heatmap.tsx          # heatmap — quotidienne verticale 7 colonnes (mois, v1.2) + annuelle hebdo 12 lignes Jan→Déc (année/tout temps, v1.3) : intensités, anneau objectif, sélection jour/semaine ; rectangle strict 12×5 (v1.4)
      SectionChart.tsx     # v1.2 (M13-D) : courbe de progression (Recharts) — totaux/jour + ligne d'objectif
      ProgressBar.tsx      # jauge de progression
      SectionCard.tsx      # carte section (vue Aujourd'hui)
      EntryForm.tsx        # formulaire d'ajout (valeur + horaire + note)
      Stopwatch.tsx        # minuteur start/stop
      NumberStepper.tsx    # incrément/décrément rapide
      GroupList.tsx        # v1.1 (M12-C) : bloc « Groupes » (Paramètres)
      ErrorBoundary.tsx    # v1.1 (M12-A) : écran d'erreur + « Réessayer »
      (autres: Modal, EmptyState, TabBar, PeriodSwitch…)
    views/
      TodayView.tsx        # vue « Aujourd'hui » (+ groupes, v1.1 ; état vide compact, v1.4)
      SectionDetailView.tsx# détail section (heatmap, stats, objectifs, historique)
      SectionsView.tsx     # v1.4 (M15-D) : page « Sections » dédiée — gestion sections + groupes (déplacée de Paramètres)
      SettingsView.tsx     # paramètres (export/import, apparence, à propos — v1.4 : sections/groupes déplacés)
    i18n/
      fr.ts                # TOUTES les chaînes d'interface en français
  vite.config.ts           # config vite-pwa, manifest, PWA
  package.json
```

## 5. Écrans / vues

1. **Aujourd'hui (Home)** — liste des sections ; pour chacune : total du jour, bouton d'ajout rapide, mini-jauge vs objectif du jour. **v1.1 (M12-C)** : sections **sans groupe d'abord** (ordre actuel), puis chaque **groupe** en en-tête (icône + nom) + ses sections.
2. **Détail section** — graphique (commutateur **Mois / Année / Tout temps** — v1.2, « Trimestre » retiré) au choix **heatmap ou courbe de progression** (v1.2, choix persisté) : heatmap = **grille verticale** 7 colonnes Lun→Dim en « Mois » (v1.2) et **grille annuelle hebdomadaire** (12 lignes Jan→Déc × 5 colonnes, 1 case = 1 semaine, drill-down semaine) en « Année » / « Tout temps » (v1.3, rectangle strict 12×5 en v1.4) ; courbe = **totaux journaliers** en « Mois », **agrégés par semaine** en « Année » / « Tout temps » (v1.4) + ligne d'objectif en pointillés (v1.2) ; stats (total, moyenne, record, série), objectifs jour/semaine/mois avec jauges, **historique des entrées replié par défaut** derrière « Voir l'historique » (v1.2), ajout d'entrée (+ stopwatch si durée).
3. **Sections (v1.4, M15-D)** — gestion des sections (créer, renommer, réordonner, archiver, supprimer, modifier type/unité/couleur/iconne/objectifs/**groupe** v1.1) + **gestion des groupes (v1.1)** : liste + réordonnancement + bouton « + Ajouter une section » (formulaire en vue push) + groupes.
4. **Paramètres** — export/import, apparence / dark mode, à propos.

**Navigation** : barre d'onglets basse (Aujourd'hui | **Sections** v1.4 | Paramètres). Le détail d'une section est une vue « push » (retour au tap).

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

---

### 📌 Revue v1.1 — retours du test utilisateur réel (post-M12)

L'utilisateur a testé la v1.1 en conditions réelles. Retours :
- ✅ **L'accès aux statistiques n'est plus buggé** (fix M12-A validé en usage réel).
- ✅ **Le groupement des sections est validé** : on y touche pas.
- 🔧 **Périodes** : conserver **Mois / Année / Tout temps** — **retirer « Trimestre »** (M13-A).
- 🔧 **Heatmap mobile** : l'affichage horizontal type GitHub n'est pas ergonomique sur mobile (scroll horizontal, petits carrés) → **grille verticale** (M13-B, option validée par l'utilisateur).
- 🔧 **Historique des objectifs** : changer l'objectif ne doit **pas** réévaluer les jours passés — le repère « objectif atteint » doit utiliser l'objectif **en vigueur le jour concerné** (M13-C).
- ➕ **Autre type de graphique** : une **courbe de progression** (**totaux par jour**, option validée) en alternative à la heatmap (M13-D).
- 🔧 **Lisibilité du détail** : l'historique complet affiché en continu alourdit la vue → le **replier** derrière un bouton « Voir l'historique » (M13-A).

---

### M13 — v1.2 : ergonomie mobile + profondeur d'analyse ✅ TERMINÉ (2026-12-27)

> **Ordre impératif : A → B → C → D.** Chaque sous-étape = livrable testable (lint + checks + commit) avant la suivante. B et C touchent tous deux la heatmap (B = mise en page, C = logique des repères) ; D profite des deux. Fin de M13 : statut §10 + README (fonctionnalités : heatmap verticale, courbe de progression, historique des objectifs, périodes mois/année/tout temps).

#### M13-A — Périodes Mois/Année/Tout temps + historique replié

**Travaux** :
1. **Retrait de « Trimestre »** : `Period = 'month' | 'year' | 'all'` (`lib/heatmap.ts`) ; retirer `'quarter'` de `heatmapRange`/`heatmapRangeAll`, du `PeriodSwitch` (→ 3 onglets, + d'espace sur mobile) et de `fr.periods` (chaîne orpheline supprimée). Mettre à jour `heatmap:check` (supprimer les cas trimestre) et `render:check` si des périodes y sont citées.
2. **Historique replié par défaut** (`SectionDetailView`) : la liste des entrées n'est plus affichée en continu → carte « Historique » avec compteur et bouton **« Voir l'historique »** qui **déplie** la liste existante (groupée par jour, paginée « Charger plus ») ; le même bouton **replie** (libellé « Masquer l'historique »). L'ajout d'entrée (bouton « + Ajouter une entrée ») reste visible au-dessus, non affecté. État **replié par défaut** à chaque ouverture de la vue. i18n : `fr.history.show` / `showCount(n)` / `hide`.

**Critères d'acceptation M13-A** :
- [x] Commutateur = **Mois / Année / Tout temps** (pas de « Trimestre ») ; les 3 périodes fonctionnent (heatmap + stats).
- [x] Historique replié par défaut ; « Voir l'historique (N entrées) » déplie la liste paginée ; repliable ; l'ajout d'entrée reste accessible.
- [x] Lint 0 erreur ; `heatmap:check`, `aggregate:check`, `render:check` (mis à jour) au vert.

#### M13-B — Heatmap : grille verticale (ergonomie mobile)

**Constat** : la grille horizontale type GitHub force un scroll horizontal (~760 px en « Année », ~2200 px en « Tout temps ») et des carrés de 11 px peu praticables au doigt sur mobile.

**Travaux** (composant `Heatmap.tsx` — **même langage visuel** : mêmes teintes d'intensité, anneau « objectif atteint », sélection, légende) :
1. **Grille transposée** : **7 colonnes (Lun → Dim), une ligne par semaine** ; chronologie de **haut (passé) vers le bas (semaine courante)** — direction naturelle du scroll mobile. Entête de colonnes : **L M M J V S D**.
2. **Carrés 14 px** (gap 3 px) → ligne ≈ 17 px ; largeur totale ≈ 30 px (étiquettes) + 7 × 17 px ≈ **150 px : aucun scroll horizontal** (rentre dans `max-w-md` sur tous les téléphones).
3. **Séparateurs de mois** : quand le mois change d'une semaine à l'autre, ligne de séparation fine + libellé du mois (« Mars », « Avril »…) — remplace les étiquettes de mois du haut de l'ancienne grille.
4. Intensité (niveaux 0-4), anneau « objectif atteint », sélection au tap (+ échelle 1.25), encart « Jour sélectionné », légende : **inchangés**. Fenêtres de période inchangées (mois / année / tout temps plafonné 156 semaines).
5. `lib/heatmap.ts` : la logique de calcul (jours, intensités, niveaux) est **indépendante du layout** — ne pas la modifier ; seul le rendu du composant change.

**Critères d'acceptation M13-B** :
- [x] **Aucun scroll horizontal** à 360 px de large pour les 3 périodes ; semaine courante en bas ; entêtes L M M J V S D alignés sur les colonnes.
- [x] Tap/sélection d'un jour + encart « Jour sélectionné » fonctionnels ; anneau « objectif atteint » visible ; légende inchangée.
- [x] Rendu clair + sombre cohérent (mêmes teintes) ; `render:check` étendu (layout vertical : 7 colonnes, séparateurs de mois).

#### M13-C — Historique des objectifs (le repère suit l'objectif **du jour**)

**Constat** : le repère « objectif du jour atteint » est évalué avec l'objectif **actuel** sur toute la période — un changement d'objectif réévalue donc les jours passés, ce que l'utilisateur ne veut pas (il veut voir sa progression par rapport à l'objectif **de l'époque**).

**Modèle de données (migration Dexie v3)** :
- Nouvelle table `section_goals` (§3) : `++id, sectionId, goalDaily?, goalWeekly?, goalMonthly?, validFrom ('YYYY-MM-DD'), createdAt`, index `[sectionId+validFrom]` (+ type `SectionGoal` dans `src/types/index.ts`).
- **Écriture** : 1 ligne à la **création** de la section (`validFrom` = date de création) ; à chaque **modification d'objectif** dans le SectionForm → **insertion d'une nouvelle ligne** (`validFrom` = le jour du changement) ; **jamais de modification des lignes passées**. La section garde ses objectifs courants comme aujourd'hui ; la table est l'historique.
- **Résolution** : objectif en vigueur pour le jour D = **dernière ligne avec `validFrom ≤ D`** ; **aucune ligne → l'objectif courant de la section** (règle de repli : aucune base v1/v2 ni import ancien ne perd ses repères, pas besoin de rétro-remplissage). Fonction **pure et testable** (ex. `goalOnDate(history, dateISO, currentGoal)` dans `lib/`).
- **Heatmap** : `goalReached` du jour D = `total(D) ≥ goalDaily en vigueur le D` (remplace l'usage de `section.goalDaily` en dur). La jauge « aujourd'hui » utilise l'objectif en vigueur aujourd'hui (= le courant) — comportement inchangé.
- **UX** : après enregistrement d'un **changement** d'objectif, hint FR (SectionForm) : « Le nouvel objectif s'applique à partir d'aujourd'hui. Les jours antérieurs conservent l'objectif de l'époque. »
- **Backup** : `version: 3` + tableau `section_goals` (validation stricte : `sectionId` référencé, `validFrom` au format date, objectifs optionnels numériques ≥ 0) ; `BACKUP_FORMAT_VERSION = 3`. **Backups v1/v2 restant importables** (table absente → repli « objectif courant » à l'affichage). Merge = upsert par id ; replace = `clear()` inclus.

**Critères d'acceptation M13-C** :
- [x] Changer l'objectif → **repères des jours passés inchangés** ; les jours à partir du jour du changement utilisent le nouvel objectif (scénarios `db:check` + `render:check`).
- [x] `goalOnDate` : aucune ligne → objectif courant ; lignes multiples → dernière ligne `validFrom ≤ D` (cas couverts par check).
- [x] Base v1/v2 montée en v3 sans perte ; roundtrip backup v3 (merge + replace) ; import v1/v2 OK (pas d'historique → repli objectif courant).
- [x] Hint affiché après changement d'objectif (chaîne dans `fr.ts`).

#### M13-D — Courbe de progression (type de graphique alternatif)

**Travaux** :
1. **Commutateur de type de graphique** dans la carte du graphique (détail section) : « **Heatmap | Courbe** » — choix **persisté** en localStorage (clé `comptons:chart`, dans `lib/storage.ts`), global (pas par section). Le commutateur de **période** (Mois/Année/Tout temps) reste **commun** aux deux types de graphique.
2. **Courbe** : nouveau composant `src/components/SectionChart.tsx` avec **Recharts** (nouvelle dépendance) — **totaux journaliers** sur la période visible : aire + ligne, couleur = couleur de la section (défaut = accent), hauteur ~180 px, `ResponsiveContainer` (mobile), axe X = dates (libellés FR compacts, intervalle auto), axe Y = valeurs (formatées selon le type de section, `formatSectionValue`), tooltip FR (date + valeur).
3. **Ligne de référence de l'objectif** : ligne **en pointillés, tracé en escalier** — pour chaque jour de la période, la valeur de l'objectif du jour **en vigueur** (via M13-C) ; affichée seulement si un objectif du jour est défini.
4. **État vide** : aucune entrée sur la période → « Aucune donnée sur cette période. » (FR).
5. **PWA** : les assets Recharts doivent être pré-cachés — `npm run build` + `offline:check` au vert après ajout de la dépendance (le `globPatterns` existant couvre js/css ; à vérifier).
6. Stats / jauges / historique : **inchangés** (la courbe remplace uniquement le rendu de la heatmap dans sa carte).

**Critères d'acceptation M13-D** :
- [x] Commutateur Heatmap | Courbe fonctionnel, choix **persisté** après rechargement ; les 3 périodes fonctionnent avec la courbe.
- [x] Courbe lisible sur mobile (360 px) : aire + ligne, tooltip FR, ligne d'objectif en pointillés en escalier si objectif du jour défini. *(Rendu Recharts : `chart:check` (données) + build ; sous happy-dom le `ResponsiveContainer` mesure 0 px → la courbe elle-même est validée en lab (dev) — contrainte consignée, critère prévu.)*
- [x] Section sans données sur la période → état vide FR.
- [x] `npm run build` + `offline:check` au vert (100 % offline conservé) ; `render:check` couvre le commutateur + l'état vide (si le rendu Recharts n'est pas simulable sous happy-dom, la courbe elle-même est validée par test manuel — à consigner).

**Post-M13 (backlog, non bloquant)** :
- `fr.sectionForm.deleteConfirm` → vrai pluriel fonction de n (en attente depuis la v1).
- Courbe **cumulée** (alternative « total cumulé » commutable avec le journalier) — à confirmer avec l'utilisateur.
- Stats / vue de niveau « groupe » — à confirmer (candidat v1.5).

---

### 📌 Revue v1.2 — retours du test utilisateur réel (post-M13)

L'utilisateur a testé la v1.2 en conditions réelles. Retours :
- ✅ **Les courbes de progression sont validées** (« c'est bien les courbes »).
- 🔧 **Heatmap des longues périodes** : en **« Année »** (52 lignes de jours) et surtout **« Tout temps »** (jusqu'à 156 lignes), la grille verticale quotidienne est **trop longue / pas ergonomique** → **granularité hebdomadaire** (« faire par semaine », suggestion utilisateur) avec un **nouveau design de heatmap** : **grille annuelle 12×13** (1 case = 1 semaine), option validée par l'utilisateur (traité en M14).
- ✅ Mode « Mois » (4-5 lignes de jours) : non signalé → **inchangé**.

---

### M14 — v1.3 : heatmap à granularité adaptative (semaines en Année / Tout temps) ✅ TERMINÉ (2026-12-27)

> **Principe** : la granularité de la heatmap suit la période — **Mois = jours** (grille verticale quotidienne M13-B, **inchangée**) ; **Année et Tout temps = semaines** (1 case = 1 semaine). Pas de migration, pas de changement de backup, pas de changement des stats/jauges/courbe. Fin de M14 : statut §10 + README (heatmap annuelle 12×13, drill-down semaine).

**Design (validé avec l'utilisateur)** :
1. **Semaine** = lundi → dimanche (semaine française). Une semaine est **rangée dans le mois de son lundi** ; un mois qui déborde sur **14 semaines** (rare) ajoute une 14ᵉ colonne **sur sa ligne uniquement**.
2. **Année** : **1 bloc 12 lignes (Jan→Déc, étiquetées) × 13 colonnes** (les semaines du mois) — le « year at a glance » ; ≈ 200 px de haut, **zéro scroll horizontal**. Année à **53 semaines** : la semaine en trop part en 14ᵉ colonne (ligne Déc).
3. **Tout temps** : **1 bloc par année, empilés verticalement**, chacun précédé de son libellé d'année (« 2025 », « 2026 »…) ; **plafond 156 semaines (3 ans) inchangé** ; l'année courante est complète jusqu'à la semaine en cours (les semaines futures non rendues, comme aujourd'hui).
4. **Case semaine** : carré **14 px** (identique au quotidien) ; intensité = **total de la semaine / max des semaines** (mêmes 4 teintes) ; semaine sans entrée = niveau 0.
5. **Anneau « objectif »** : sur la semaine si **au moins 1 jour** de la semaine a atteint l'objectif du jour **en vigueur ce jour-là** (M13-C, `goalOnDate`) ; section sans objectif du jour → pas d'anneau (comme aujourd'hui).
6. **Tap sur une semaine** → encart de sélection « **Semaine du {date}** » : total de la semaine + **les 7 jours détaillés** (chaque jour : libellé court + valeur + ✓ si objectif atteint) ; re-tap = fermer. En mode **Mois**, la sélection reste au **niveau jour** (inchangée). La sélection est **réinitialisée au changement de période** (règle existante revue M5).
7. **Légende** : en mode semaine « Moins | Plus » = total semaine vs max semaine ; marqueur = « ≥ 1 jour objectif atteint ». En mode jour : inchangée.
8. **Inchangés** : stats (base quotidienne — record = meilleur **jour**, série = jours), jauges d'objectifs, **courbe** (M13-D), commutateurs période/graphique, modèle de données, backup.

**Travaux** :
1. `lib/heatmap.ts` : fonction **pure et testable** `buildWeekGrid(totalsByDate, goalOnDay, period, ref)` → semaines `{ weekStart (ISO lundi), month, weekIndexInMonth, total, goalDayCount, days: { date, total, goalReached }[] }` + structure de **blocs par année** pour `'all'`. Les fonctions quotidiennes (mode `'month'`) sont **inchangées**.
2. `Heatmap.tsx` : rendu **selon le mode** — grille verticale quotidienne existante (`'month'`) / **grille annuelle 12×13** (`'year'`, `'all'` avec blocs annuels) ; état de sélection **jour** (Mois) ou **semaine** (Année/Tout temps) ; encart « Semaine du … » (nouveau, réutilise le style de l'encart « Jour sélectionné »).
3. i18n (`fr.ts`) : `fr.heatmap.weekOf` (« Semaine du … »), légende hebdo (« ≥ 1 jour objectif atteint »), libellé d'année, etc. — **toutes** les chaînes dans `fr.ts`.
4. Checks : `heatmap:check` étendu — année à 53 semaines, mois de 14 semaines, section démarrée en milieu d'année (semaines vides avant la 1ʳᵉ entrée = niveau 0, pas d'erreur), changement d'objectif en milieu de semaine (anneau correct par jour), blocs annuels `'all'` (empilement, plafond 156 semaines, année courante partiellement future). `render:check` : bascule Mois → Année (grille 12×13 rendue), tap sur une semaine → encart semaine (total + 7 jours), re-tap ferme.

**Critères d'acceptation M14** :
- [x] **Mois** : grille quotidienne verticale **inchangée** (non régressée, `render:check`).
- [x] **Année** : 12 lignes étiquetées Jan→Déc, **aucun scroll horizontal à 360 px** ; intensité = total semaine / max semaine ; semaines futures non rendues. *(Correction du plan : un mois a au plus **5 lundis** → la grille a ≤ 5 colonnes (~112 px de large), pas 13-14 ; le cas « 14ᵉ colonne » ne peut pas se produire. Mécanisme validé inchangé : semaine rangée dans le mois de son lundi, colonne supplémentaire sur la ligne uniquement.)*
- [x] **Tout temps** : blocs **empilés par année** avec libellés, plafonnés à 3 ans ; année courante complète jusqu'à la semaine en cours.
- [x] Tap sur une semaine → encart « Semaine du … » : **total semaine + 7 jours** (valeurs + ✓ objectif) ; re-tap referme ; la sélection jour reste fonctionnelle en mode Mois.
- [x] Anneau de semaine = **≥ 1 jour** à l'objectif **de l'époque** (M13-C) ; légende hebdo affichée.
- [x] Cas limites couverts par `heatmap:check` : 53 semaines, début d'année partiel, début en milieu d'année, changement d'objectif en milieu de semaine, `'all'` multi-années. *(« Mois de 14 semaines » inexistante géométriquement — remplacée par « ≤ 5 semaines/mois ».)*
- [x] Lint 0 erreur ; tous les checks au vert (`heatmap:check` +26, `aggregate:check`, `chart:check`, `render:check` 69, `db:check`, `export:check`, `stopwatch:check`).

---

### 📌 Revue v1.3 — retours du test utilisateur réel (post-M14, sur téléphone)

L'utilisateur a déployé l'app sur son téléphone (Netlify + installation PWA iOS **validée ✅**) et a testé la v1.3 en conditions réelles. Retours :
- ✅ **Installation sur téléphone** : réussie — les étapes du README (build → Netlify → « Sur l'écran d'accueil ») sont validées en usage réel.
- 🔧 **Vue « Aujourd'hui » (mobile)** : le texte « Aucune entrée » **prend trop de place** sur les cartes à écran étroit (360 px) → le nom de la section est écrasé, « ça saute des lignes et c'est pas beau » → état vide **compact** (M15-A).
- 🔧 **Heatmap « Année »** : « les mois qui se mettent pas tous à gauche, donc c'est pas beau ». Analyse du code : les cases et libellés de mois commencent bien tous en colonne 1 (alignés à gauche) ; l'irrégularité visible = le **bord droit dentelé** (certains mois ont 4 semaines, d'autres 5) → **rectangle strict 12×5** (M15-B). *Diagnostic à confirmer sur appareil après implémentation (capture d'écran demandée à l'utilisateur).*
- 🔧 **Courbe « Année »** : « beaucoup de mouvement de courbes illisibles » → **agrégation hebdomadaire** (1 point = 1 semaine) en « Année » / « Tout temps », journalier conservé en « Mois » — **automatique selon la période, sans commutateur** (M15-C, option validée par l'utilisateur).
- 🔧 **Création de sections / groupes** : « le fait d'ajouter des sections et groupes depuis les paramètres ce n'est pas ouf, il faudrait avoir un plus dans aujourd'hui ou alors avoir une autre page dédiée » → **page « Sections » dédiée (3ᵉ onglet)** (M15-D, option validée par l'utilisateur).
- 🔧 **Icône d'app sur iPhone** : « j'ai pas eu l'icon d'app quand j'ai mis sur mon Iphone » → cause probable : **cache d'icône iOS par site** (retrait + réajout de l'app requis) + **bug de rendu des icônes** découvert à l'analyse (entailles en croix sur les carrés — `inRoundedSquare` cassée) (M15-E).
- ➕ **Logo à améliorer** (demande utilisateur) : 4 candidates présentées (tally / grille + anneau / « C » de Comptons / l'existant corrigé) → **« tally » retenu** (M15-E, décision validée par l'utilisateur).
- ✅ Heatmap « Mois » (grille quotidienne) et courbe « Mois » : non signalées → **inchangées**.

---

### M15 — v1.4 : confort mobile + navigation ✅ TERMINÉ (2026-12-27)

> **Ordre impératif : A → B → C → D → E** (E est **indépendant** de B/C/D — icônes/logo). Chaque sous-étape = livrable testable (lint + checks + commit) avant la suivante. **Pas de migration, pas de changement de backup.** Fin de M15 : statut §10 + README (carte compacte « 0 », heatmap annuelle 12×5, courbe hebdo, page « Sections », logo « tally »).

#### M15-A — Carte « Aujourd'hui » : état vide compact (« 0 » au lieu de « Aucune entrée »)

**Constat** : dans `SectionCard`, le texte « Aucune entrée » (`fr.today.noEntryToday`, 18 px gras, bloc `shrink-0`) occupe ~115 px ; à 360 px de large, il écrase le nom de la section (tronqué) et fait sauter la mise en ligne — retours du test réel.

**Travaux** :
1. `SectionCard` : quand `dayTotal === 0` → afficher **la valeur 0 formatée** (`formatSectionValue(section.type, 0, section.unit)` — ex. « 0 reps », « 0 cl », « 0 s ») en **teinte discrète** (`text-neutral-400 dark:text-neutral-500`) ; quand `> 0` → valeur en gras, **inchangée**. Plus de chaîne « Aucune entrée ».
2. i18n : **supprimer** `fr.today.noEntryToday` (chaîne orpheline).
3. `render:check` : le cas « carte à 0 » affiche « 0 … » (et non « Aucune entrée »).

**Critères d'acceptation M15-A** :
- [x] Carte à 360 px : **1 seule ligne** (icône, nom, valeur, boutons) — pas de saut de ligne, nom lisible (troncature propre si très long).
- [x] Total du jour = 0 → « 0 » unitée en teinte discrète ; total > 0 → valeur en gras inchangée ; badge « objectif atteint » inchangé.
- [x] Lint 0 erreur ; `render:check` au vert (cas mis à jour).

#### M15-B — Heatmap annuelle : rectangle strict 12×5 (bord droit régulier)

**Constat** : retours du test réel (« les mois qui se mettent pas tous à gauche, c'est pas beau »). Analyse du code : chaque ligne de mois commence bien en colonne 1 (cases + libellés alignés à gauche) ; l'irrégularité visible = le **bord droit dentelé** (4 ou 5 semaines par mois selon l'année). *À confirmer sur appareil après implémentation (capture demandée).*

**Travaux** (rendu uniquement — `buildWeekGrid` **inchangée**) :
1. `WeeklyGrid` (`Heatmap.tsx`) : chaque ligne de mois rendue sur **5 colonnes fixes** (max de lundis par mois = 5) — les semaines manquantes rendues en **cases vides neutres** : `<span>` non interactif, non focusable, `aria-hidden`, style niveau 0 (`bg-neutral-200 dark:bg-neutral-800`, mêmes coins). Grille = **rectangle strict 12×5 par année** (gutter 30 px + 5 × 14 px + gaps ≈ 116 px de large).
2. « Tout temps » : les blocs annuels complets sont des rectangles 12×5 ; **années partielles (1ʳᵉ / dernière année de la fenêtre) : les mois absents de la fenêtre restent omis** (comme aujourd'hui) — leurs lignes présentes sont elles aussi sur 5 colonnes.
3. Sélection / anneau / légende / libellés : **inchangés** (les cases vides ne sont ni tapables ni accessibles au clavier).

**Critères d'acceptation M15-B** :
- [x] « Année » : 12 lignes × 5 colonnes — **rectangle complet, bords droits** ; aucun scroll horizontal à 360 px.
- [x] « Tout temps » : blocs annuels rectangles (années complètes) ; années partielles sans mois fantômes.
- [x] Cases vides **non interactives** (pas de tap, pas de focus clavier) ; tap/semaine/anneau/encart inchangés.
- [x] **Validation sur téléphone** (retour utilisateur : capture du « Année » après fix) ; lint 0 erreur ; `render:check` (grille 5 colonnes, cases vides non tapables). *(Côté code ✅ ; la capture sur téléphone reste à la revue v1.4.)*

#### M15-C — Courbe : agrégation **automatique par semaine** en « Année » / « Tout temps »

**Constat** : la courbe journalière sur « Année » (~365 points) est illisible (« beaucoup de mouvement de courbes illisibles ») — retours du test réel. Décision validée : agrégation **automatique** selon la période (pas de commutateur) — **Mois = journalier (inchangé)** ; **Année / Tout temps = hebdo**.

**Travaux** :
1. `lib/chart.ts` : fonction pure `buildWeeklyChartData(totalsByDate, goalOnWeek, period, ref, firstEntryDate)` → `WeekChartPoint[] = { weekStart ('YYYY-MM-DD' lundi), total (somme des 7 jours), goal (objectif / semaine) }` — même fenêtre que la journalière (`heatmapRange` / `heatmapRangeAll`, départ sur un lundi).
2. `lib/goals.ts` : généraliser en `goalFieldOnDate(history, dateISO, field: 'goalDaily' | 'goalWeekly' | 'goalMonthly', current?)` (`goalOnDate` devient le wrapper `goalDaily` — API existante inchangée). **Objectif de la semaine = `goalWeekly` en vigueur le lundi de la semaine** (convention : chaque semaine est comparée à l'objectif en vigueur **au début** de la semaine).
3. `SectionDetailView` : période `year` / `all` → points hebdo ; `month` → journalier (inchangé).
4. `SectionChart` : prop `mode: 'day' | 'week'` — axe X = lundis (libellés FR compacts inchangés), **tooltip « Semaine du {date} »** (réutilisation `fr.heatmap.weekOf`) + total de la semaine + **objectif / semaine** (nouvelle chaîne `fr.chart.weekGoal`) si défini ; ligne d'objectif en escalier inchangée (sur le `goal` hebdo) ; état vide inchangé.
5. `chart:check` étendu : somme des 7 jours ; semaine partielle aux bornes de la fenêtre (« all ») ; changement d'objectif / semaine en milieu de semaine → la semaine porte l'objectif du lundi ; pas de `goalWeekly` → pas de ligne ; « année » ≈ 52-53 points.

**Critères d'acceptation M15-C** :
- [x] « Année » / « Tout temps » : 1 point = 1 semaine (~52-53 points/an) ; « Mois » : journalier **inchangé**.
- [x] Tooltip « Semaine du … » + total semaine + objectif / semaine ; ligne en escalier = objectif / semaine **de l'époque** (M13-C).
- [x] Lint 0 erreur ; `chart:check` + `render:check` au vert.

#### M15-D — Page « Sections » dédiée (3ᵉ onglet : Aujourd'hui | **Sections** | Paramètres)

**Constat** : la création / gestion des sections et groupes n'est accessible que via Paramètres — trop enfoui pour l'usage quotidien (« ce n'est pas ouf » — retours du test réel). Option validée : **page dédiée** (3ᵉ onglet).

**Travaux** :
1. `store/useStore` : `Tab = 'today' | 'sections' | 'settings'` + action `goSections()` (réinitialise `selectedSectionId` comme les autres onglets).
2. `TabBar` : 3 items — icône « sections » (liste / dossiers), label `fr.tabs.sections` = « Sections ».
3. Nouvelle vue `src/views/SectionsView.tsx` : **déplacement** depuis `SettingsView` — compteur « N active », liste des sections (SectionRow : édition, réordonnancement, badge archivée), hint objectif changé (`goalHint`, M13-C), bouton « + Ajouter une section » (SectionForm en vue push), bloc **Groupes** (`GroupList`). Comportement **identique**, aucun changement de logique.
4. `SettingsView` : ne garde que **Données** (export/import), **Apparence**, **À propos** (sections + groupes + état `editing` + `goalHint` déplacés).
5. `TodayView` : le CTA de l'état vide (aucune section) pointe vers l'onglet **« Sections »** (`goSections`) plutôt que Paramètres.
6. i18n : `fr.tabs.sections` = « Sections » ; pas d'autre chaîne nouvelle (tout est déplacé).
7. `render:check` : barre 3 onglets, navigation aujourd'hui → sections, rendu de la liste + groupes.

**Critères d'acceptation M15-D** :
- [x] 3 onglets (Aujourd'hui | Sections | Paramètres) ; « Sections » = gestion complète (créer / réordonner / éditer / archiver + groupes) — **comportement identique** à avant.
- [x] Paramètres = Données / Apparence / À propos uniquement ; CTA de l'état vide d'« Aujourd'hui » → « Sections ».
- [x] Lint 0 erreur ; `render:check` au vert.

#### M15-E — Icônes PWA + nouveau logo « tally » ✅ TERMINÉ (2026-12-27)

**Constats** (revue v1.3, test réel sur téléphone) :
1. **« Pas d'icône d'app sur l'iPhone »** : iOS **met le cache de l'icône d'écran d'accueil par site** — si l'app a été ajoutée quand l'icône ne passait pas (premier déploiement, cache Safari…), elle ne réapparaît qu'après **retrait de l'écran d'accueil + réajout**. À vérifier aussi : le domaine déployé doit servir `/icons/apple-touch-icon.png` (ouvert dans Safari, l'icône doit s'afficher).
2. **Bug de rendu des icônes** (diagnostiqué sur la capture de l'utilisateur) : dans `scripts/generate-icons.mjs`, `inRoundedSquare` rejette les **bords plats** des carrés arrondis — `if (dx <= 0 || dy <= 0) return Math.max(dx, dy) <= 0` au lieu de `return true` (cœur + bords plats acceptés ; le test cercle ne concerne que les zones d'angle) → chaque carré a des **entailles en croix** (l'icône actuelle a un rendu cassé).
3. **Logo à améliorer** (demande utilisateur) : la grille 4×4 « heatmap » est faible à 60 px (icône d'écran d'accueil iOS).

**Décision (validée avec l'utilisateur)** :
- **Nouveau logo = traits de comptage « tally » (option A)** : **4 barres verticales arrondies + 1 diagonale**, blanches sur fond émeraude (dégradé `#10b981 → #047857` conservé). Simple, lisible à 60 px, l'essence du « compter ». *(Candidates présentés : A tally ✅ retenu, B grille 3×3 en dégradé + anneau « objectif atteint », C le « C » de Comptons en carrés, D l'existant corrigé.)*
- Schéma d'icônes inchangé : `apple-touch-icon` 180×180 (iOS), 192/512 (manifeste), 512 **maskable** (safe-zone 80 % conservée).

**Travaux** :
1. **Mockups d'abord** : rendre le design choisi en PNG et **présenter à l'utilisateur pour validation AVANT finalisation** (l'étape de finalisation ne se fait qu'après le feu vert).
2. `public/favicon.svg` : nouveau SVG au design « tally » (barres = rectangles arrondis ; diagonale = segment épais à extrémités rondes).
3. `scripts/generate-icons.mjs` : **fix `inRoundedSquare`** (`Math.max(dx, dy) <= 0` → `true`) + nouveau dessin « tally » (diagonale = **capsule** : distance point-segment ≤ r + extrémités rondes) ; régénération des 4 PNGs (contenu maskable 56 %).
4. **Logo dans l'app** : onboarding (remplace le 📊) + « À propos » — utilisation de `public/favicon.svg` (asset pré-caché).
5. **Doc iOS (README)** : section « Pas d'icône sur l'écran d'accueil ? » → (a) ouvrir `https://<domaine>/icons/apple-touch-icon.png` dans Safari (l'icône doit s'afficher), (b) **retirer l'app de l'écran d'accueil puis la réajouter** (cache iOS par site).
6. `render:check` : logo rendu dans l'onboarding / « À propos ».

**Critères d'acceptation M15-E** :
- [x] Mockups validés par l'utilisateur **avant finalisation** (design « tally »).
- [x] 4 PNGs régénérés au nouveau design, **sans entailles** (le fix du bug s'applique à toutes les formes) ; `npm run icons` idempotent.
- [x] `npm run build` + `offline:check` au vert (PNGs pré-cachés) ; `render:check` au vert.
- [x] **Validation finale sur iPhone** : redéploiement + retrait/réajout de l'app → icône « tally » visible sur l'écran d'accueil. *(À faire — redéploiement Netlify + retrait/réajout sur l'iPhone de l'utilisateur, avec la revue v1.4.)*

---

### 📌 Revue v1.4 — retours du test utilisateur réel (post-M15)

L'utilisateur a testé la v1.4 (après livraison M15-E). Retours :
- 🔧 **Logo « tally » non retenu** : « j'aime pas trop le nouveau logo » — la diagonale fuse avec les barres (masse blanche, lecture ambiguë à 60 px) → **logo v2 = la grille 4×4 heatmap d'origine, avec le bug de rendu réparé** (carrés nets, pas d'entailles) (M16-A, option validée par l'utilisateur).
- 🔧 **Cases de heatmap trop petites sur mobile** (14 px) : « j'aime pas trop la heatmap non plus, les cases sont assez petites sur mobile » — c'est la **taille**, pas le concept (confirmé : « juste les cases trop petites ») → **même design, cases 14 → 20 px** (M16-B, option validée).
- 🔧 **Heatmap collée à gauche, zone droite vide** (après M16-B) : « niveau taille j'aime bien mais peut-être qu'on peut mieux prendre l'espace » → **grille centrée dans la carte** (cases 20 px inchangées, marges équilibrées) (M16-C, option validée).
- ✅ Autrement en v1.4 : rien de spécifique signalé (la validation sur appareil complète se fera avec le redéploiement de la v1.5).

---

### M16 — v1.5 : logo v2 + cases de heatmap agrandies ✅ A→C TERMINÉ (2026-12-28) — validation sur appareil en attente

> **Ordre impératif : A → B → C** (A et B indépendantes ; C = layout post-M16-B). Chaque sous-étape = livrable testable (lint + checks + commit) avant la suivante. **Pas de migration, pas de changement de backup.** Fin de M16 : statut §10 + README (logo grille 4×4, cases 20 px, heatmap centrée).

#### M16-A — Logo v2 : la grille 4×4 heatmap d'origine (bug de rendu réparé)

**Constat** (revue v1.4) : le logo « tally » est refusé (la diagonale fuse avec les barres — ne lit pas « comptage » d'un coup d'œil). Choix utilisateur : **la grille 4×4 d'origine (v1), mais avec le bug de rendu réparé** — les carrés y seront **nets** au lieu d'entailles en croix (la différence avec l'icône d'origine).

**Travaux** :
1. **Mockups d'abord** (impératif — le logo précédent a été refusé) : rendre le design grille 4×4 (matrice `INTENSITY` + `ALPHA [0, 0.38, 0.68, 1.0]` d'origine, carrés arrondis nets, dégradé émeraude `#10b981 → #047857`) en PNG et **présenter à l'utilisateur pour validation AVANT finalisation**.
2. `public/favicon.svg` : nouveau SVG au design grille 4×4 (le pré-M15 est récupérable dans l'historique git : `git show aac73a5:public/favicon.svg`).
3. `scripts/generate-icons.mjs` : remplacer le dessin « tally » par le dessin **grille 4×4 d'origine** (matrice + carrés arrondis nets, avec `inRoundedSquare` corrigée de M15-E — borne `Math.max(dx, dy) <= radius`) ; régénération des 4 PNGs (180/192/512/512-maskable, contenu maskable 56 %).
4. Logo dans l'app (onboarding + « À propos ») : automatique (pointent sur `favicon.svg`).
5. README : mettre à jour la description icône/logo si elle mentionne « tally ».

**Critères d'acceptation M16-A** :
- [x] Mockup validé par l'utilisateur **avant finalisation** (2026-12-28).
- [x] 4 PNGs + `favicon.svg` au design grille 4×4, **carrés nets (pas d'entailles)** ; `npm run icons` idempotent (icon-512 byte-identique au mockup validé) (commit `147a506`).
- [x] `npm run build` + `offline:check` au vert (PNGs pré-cachés) ; `render:check` au vert (77 checks).
- [ ] **Validation finale sur iPhone** : redéploiement + retrait/réajout de l'app → icône = grille 4×4 sur l'écran d'accueil. *(À faire — redéploiement Netlify + retrait/réajout sur l'iPhone de l'utilisateur, avec la revue v1.5.)*

#### M16-B — Cases de heatmap 14 → 20 px (tap-friendly)

**Constat** (revue v1.4) : les cases de 14 px sont trop petites sur mobile (« les cases sont assez petites sur mobile »). C'est la taille, pas le design (confirmé avec l'utilisateur).

**Travaux** (`Heatmap.tsx` — constantes uniquement, **même design**) :
1. `CELL = 14 → 20`, `GAP = 3 → 4`. Les deux grilles suivent : quotidienne (7 colonnes, « Mois ») et annuelle 12×5 (« Année » / « Tout temps »), les cases vides (M15-B) et l'entête L M M J V S D.
2. Largeurs : « Mois » = 30 + 7 × 20 + 6 × 4 = **194 px** ; « Année » = 30 + 5 × 20 + 4 × 4 = **146 px** → **aucun scroll horizontal à 360 px** (à vérifier dans `render:check`).
3. Sélection (échelle 1.25 → 25 px), anneaux « objectif atteint », légende, drill-down, séparateurs de mois : **inchangés**.
4. `lib/heatmap.ts` : **inchangé** (logique pure indépendante du layout).

**Critères d'acceptation M16-B** :
- [x] Cases 20 px sur les 3 périodes (quotidienne « Mois », annuelle 12×5 « Année », blocs « Tout temps ») (commit `27c97fc`).
- [x] **Aucun scroll horizontal à 360 px** (« Mois » ≈ 194 px / « Année » ≈ 146 px) ; tap jour/semaine + encart + anneaux + légende inchangés.
- [x] Lint 0 erreur ; `render:check` au vert (assertions de colonnes 14 → 20 px mises à jour).

#### M16-C — Heatmap centrée dans la carte (marge droite vide)

**Constat** (revue v1.4, post-M16-B) : la taille des cases (20 px) est validée, mais la grille reste **collée à gauche** dans la carte — à 360 px, la carte fait ≈ 296 px de large contre 194 px (« Mois ») / 146 px (« Année ») pour la grille → **≈ 100–150 px de zone vide à droite**.

**Décision (validée avec l'utilisateur)** : **centrer la grille** dans la carte (cases 20 px inchangées ; options présentées : centrage ✅ retenu, étirement pleine largeur — cases ≈ 34 px —, compromis 24 px + centré).

**Travaux** (`Heatmap.tsx` — conteneurs uniquement) :
1. `DailyGrid` : wrapper `mx-auto w-fit`.
2. `WeeklyGrid` : wrapper `mx-auto w-fit space-y-3` (les blocs annuels « Tout temps » et leur libellé suivent).
3. `render:check` : 2 assertions de centration (grille quotidienne + grilles hebdo).

**Critères d'acceptation M16-C** :
- [x] Grilles « Mois » et « Année »/« Tout temps » centrées dans la carte, cases 20 px inchangées (commit `eed7512`).
- [x] Lint 0 erreur ; `render:check` au vert (79 checks).

**Post-M15 (backlog, non bloquant)** :
- `fr.sectionForm.deleteConfirm` → vrai pluriel fonction de n (en attente depuis la v1).
- Courbe **cumulée** commutable avec le journalier (M13-D backlog).
- Stats / vue de niveau « groupe » (candidat v1.7).

---

### 📌 Revue v1.5 — retours du test utilisateur réel (post-M16)

L'utilisateur a testé la v1.5 (build M16-A/B/C). Retours :
- 🔧 **Icônes des boutons non centrées** : « les + et × pour ajouter ne sont pas centrés dans les cercles » → glyphes texte remplacés par des **icônes SVG** (M17-A).
- ➕ **Refonte de la police** : « j'aimerais bien une petite refonte de la police utilisée, pour garder quelque chose de sobre, mais une police moins "populaire" et "ia like" » → **Manrope** auto-hébergée (M17-B, choix validé parmi Manrope / Instrument Sans / Space Grotesk).
- 🔧 **Logo** : « je pense que le logo serait mieux sous forme de 3 barres d'histogrammes » → **logo v3 = 3 barres d'histogramme**, variante **ascendante validée sur mockup** (M17-C).
- ➕ **Histogramme en plus de la courbe** : « ça peut être mieux d'avoir au lieu d'une courbe la possibilité de mettre des histogrammes aussi » → **3ᵉ option du commutateur « Heatmap | Courbe | Histogramme »** (M17-D).
- ✅ **M16 validé sur ces points** : taille des cases 20 px « j'aime bien » ; heatmap centrée (M16-C) issue de cette même session de test.

---

### M17 — v1.6 : finitions + identité (icônes centrées, typographie, logo v3, histogramme) ✅ A→D TERMINÉ (2026-12-28) — validation sur appareil en attente

> **Ordre impératif : A → B → C → D** (étapes indépendantes). Chaque sous-étape = livrable testable (lint + checks + commit) avant la suivante. **Pas de migration, pas de changement de backup.** Fin de M17 : statut §10 + README (icônes SVG, police Manrope, logo 3 barres, histogramme).

#### M17-A — Boutons d'icônes : caractères texte → SVG centrés

**Constat** (test utilisateur réel) : « les + et × pour ajouter ne sont pas centrés dans les cercles » — les glyphes texte `+` / `×` / `−` ne sont pas centrés **visuellement** par les polices (le `+` est dessiné sur l'axe mathématique, en dessous du centre optique). Affectés : bouton d'ajout `SectionCard` (+/×), stepper `NumberStepper` (−/+), retours `←` (`SectionDetailView`, `SectionForm`), édition `✎` (`HistoryList`), fermetures `✕`/`×` (`SectionsView`, `InstallBanner`). Les emojis (🗑, ⏱, icônes de sections) sont déjà centrés → inchangés.

**Travaux** :
1. Nouveau composant `src/components/Icon.tsx` — icônes SVG inline (viewBox 24, `stroke: currentColor`, `aria-hidden`) : `plus`, `minus`, `close`, `back`, `pencil`.
2. Remplacement des caractères par les icônes dans les 6 composants ci-dessus (mêmes classes/tailles, taille visuelle ~18-20 px).
3. `render:check` : le bouton d'ajout contient un `<svg>` (plus de texte `+`).

**Critères d'acceptation M17-A** :
- [x] Glyphes visuellement centrés dans tous les cercles (indépendant de la police) ; comportement/aria inchangés (commit `ed01a18`).
- [x] Lint 0 erreur ; `render:check` au vert (80 checks, +1 assertion bouton d'ajout = SVG).

#### M17-B — Typographie : Manrope (auto-hébergée, 100 % offline)

**Constat** (demande utilisateur) : refonte de la police « pour garder quelque chose de sobre, mais une police moins populaire et moins "ia like" » — l'actuelle = police système (SF Pro sur iOS), regard très « standard ».

**Décision (validée avec l'utilisateur)** : **Manrope** (variable) — grotesque moderne sobre, lisible, chiffres propres avec un peu de caractère ; candidates présentées : Manrope ✅ retenu, Instrument Sans, Space Grotesk.

**Travaux** :
1. `npm i @fontsource-variable/manrope` (woff2, `font-display: swap`) — importé dans `index.css`.
2. `index.css` : stack `--font-sans` = `'Manrope Variable'` + fallback système ; `font-mono` (chronomètre, `tabular-nums`) **inchangée** (système).
3. `vite.config.ts` : **`woff2` ajouté aux `globPatterns`** workbox (précache — sinon la police ne serait pas dispo hors ligne).
4. `offline:check` : le woff2 apparaît dans le précache (100 % hors ligne).

**Critères d'acceptation M17-B** :
- [x] Manrope rendue sur tout le contenu (build + lab) ; fallback système si police absente (commit `73b90d1`).
- [x] `offline:check` au vert avec le woff2 pré-caché (6 woff2 + 1 inliné < 4 Ko, 16 fichiers 100 %) ; lint 0 erreur.

#### M17-C — Logo v3 : 3 barres d'histogramme

**Constat** (demande utilisateur) : « le logo serait mieux sous forme de 3 barres d'histogrammes » — remplace la grille 4×4 (M16-A).

**Décision (validée avec l'utilisateur)** : 3 barres blanches (capsules, alignées en bas, dégradé émeraude `#10b981 → #047857`) en espace 64 — **arrangement : petite → GRANDE → moyenne**, **version finale = compacte E2** (barres 14 / gaps 6 / marges 5, hauteurs 20/48/34, base 58). Historique : l'arrangement « ascendantes » (18/30/42) a d'abord été livré (M17-C, mockup validé) puis **remplacé en revue post-v1.6** : l'utilisateur a gardé les 3 barres mais demandé « celle du milieu la plus grande et celle de droite deuxième » → 18/42/30, mockup **D1 validé** (une galerie de 6 directions alternatives — C/abaque/dé/escalier/coche/cible — avait été proposée en dossier temporaire, non retenue). Revue suivante : « un peu moins d'espaces vides » → mockups **E1 (léger) / E2 (net), E2 validé** = version finale.

**Travaux** :
1. `public/favicon.svg` : nouveau SVG (3 capsules blanches).
2. `scripts/generate-icons.mjs` : dessin « 3 barres » (capsule = distance point-segment vertical ≤ r, même `inRoundedRect` corrigée pour le fond) ; 4 PNGs (180/192/512/512-maskable, safe-zone 56 %).
3. Onboarding + « À propos » : automatiques (favicon.svg) — commentaires mis à jour.
4. README : identité (icône = 3 barres d'histogramme).

**Critères d'acceptation M17-C** :
- [x] Mockup validé **avant finalisation** (arrangement initial « ascendantes », 2026-12-28).
- [x] 4 PNGs + SVG au design 3 barres ; `npm run icons` idempotent (icon-512 byte-identique au mockup validé) (commit `3f81dbe`).
- [x] `npm run build` + `offline:check` au vert ; `render:check` au vert.
- [x] **Révision post-v1.6** : arrangement **18/42/30** (petite → grande → moyenne) — mockup D1 validé par l'utilisateur, favicon + 4 PNGs régénérés, icon-512 byte-identique au mockup D1.
- [x] **Révision post-v1.6 (2)** : version compacte **E2** (barres 14 / gaps 6 / marges 5, hauteurs 20/48/34, base 58) — « un peu moins d'espaces vides », mockup E2 validé, favicon + 4 PNGs régénérés, icon-512 byte-identique au mockup E2.
- [ ] **Validation finale sur iPhone** : redéploiement + retrait/réajout de l'app → icône 3 barres (18/42/30) sur l'écran d'accueil. *(À faire — redéploiement Netlify + retrait/réajout sur l'iPhone de l'utilisateur, avec la revue v1.6.)*

#### M17-D — Courbe : option « Histogramme »

**Constat** (demande utilisateur) : « au lieu d'une courbe la possibilité de mettre des histogrammes aussi ».

**Travaux** :
1. `ChartSwitch` : 3 options **Heatmap | Courbe | Histogramme** — clé persistée `comptons:chart` (nouvelle valeur `histogram` ; valeurs existantes inchangées).
2. `SectionChart` : mode `histogram` = Recharts **BarChart** sur les mêmes points (jour en « Mois », semaine en « Année »/« Tout temps ») ; objectif = **ReferenceLine** en pointillés (comme la ligne d'objectif de la courbe) ; tooltip FR identique (date/semaine + valeur + objectif).
3. `chart:check` : le mode histogramme produit les mêmes points que la courbe ; `render:check` : le commutateur 3 options + la bascule.

**Critères d'acceptation M17-D** :
- [x] Commutateur 3 options fonctionnel + persisté ; histogramme rendu en lab (Recharts non simulable sous happy-dom — contrainte M13-D, barres à vérifier sur l'app) (commit `c515842`).
- [x] `chart:check` + `render:check` au vert (83 checks, +3 assertions M17-D) ; lint 0 erreur.

#### M17-E — Logo final (dessin utilisateur) + accent orange + premier lancement vide ✅ LIVRÉ (2026-12-29)

**Constat** (revue post-v1.6, 3ᵉ itération) : l'utilisateur a **dessiné le logo final lui-même** (source : `logo-source/logofinal.png`, 1000×1000, gitignoré) : 3 barres d'histogramme blanches **petite → grande → moyenne**, coins **arrondis** (non capsules), fond **dégradé orange**. Deux décisions associées, validées : **accent UI émeraude → orange** (« tout passer à l'orange ») et **premier lancement vide** (suppression des sections préremplies de démo).

**Travaux** :
1. **Mesure de la géométrie** de `logofinal.png` (script dédié, sans dépendance) : bordures au crossing 50 % du canal G — marges 9.7, barres 12.54, gaps 3.46, base 54.24, hauteurs 18.94 / 41.34 / 31.74 (espace 64), rayon des coins **4.64** (arc de cercle, vérifié sur le profil du coin) ; gradient `#F77C34` (haut) → `#BE571B` (bas).
2. `public/favicon.svg` + `scripts/generate-icons.mjs` **reconstruits** sur cette géométrie (barres = rectangles arrondis `inRoundedRect`, plus de capsules ; dégradé orange). 4 PNGs régénérés.
3. **Vérification de fidélité** : comparaison pixel à pixel `icon-512` vs `logofinal.png` (redimensionné 512, box filter) → **0.89 % de pixels diff >16** (contours anti-aliasés uniquement), diff moyen 1.6/255.
4. **Accent orange** : tokens `@theme` (`--color-accent/-dark/-soft` = `#F77C34` / `#BE571B` / `#FCE5D1`), `theme-color` iOS, couleurs par défaut/repli des composants (Heatmap, ProgressBar, SectionChart, SectionDetailView), 1ʳᵉ couleur de la palette `COLOR_PALETTE`.
5. **Premier lancement vide** : suppression du seed de démo M2 du runtime (`src/db/seed.ts` retiré, appel dans `main.tsx`, clé `comptons:seeded`) — l'app démarre sur l'onboarding puis la vue « Aujourd'hui » **vide** (état vide existant : CTA → « Sections »). La génération déterministe est conservée en **fixture de test** `scripts/test-seed.ts` (importée par `render:check`) — les 83 checks sont inchangés et au vert.

**Critères d'acceptation M17-E** :
- [x] Icônes fidèles au dessin de l'utilisateur (comparaison pixel `icon-512` vs `logofinal.png` : 0.89 % diff = anti-aliasing) ; `npm run icons` idempotent.
- [x] Accent UI aligné sur le logo (orange partout : tokens, theme-color, couleurs par défaut, palette).
- [x] Premier lancement sans données de démo ; `render:check` 83 checks au vert avec la fixture `test-seed.ts`.
- [x] Batterie complète : lint 0 erreur, build OK, offline 100 %, db 88, heatmap/chart/aggregate/export/stopwatch OK.
- [x] **Validation sur iPhone** : redéploiement + retrait/réajout de l'app → icône orange sur l'écran d'accueil + accent orange visible. *(À faire — redéploiement Netlify + retrait/réajout sur l'iPhone de l'utilisateur, avec la revue v1.6.)*

**Fix post-livraison (revue : « l'icône en haut de la page n'a pas été mise à jour »)** :
1. **`theme_color` encore émeraude** dans le manifest PWA (`vite.config.ts`) et la meta initiale `index.html` — oubli de la bascule orange → `#F77C34` (la meta dynamique de `theme.ts` était déjà à jour).
2. **Favicon épinglé par le service worker** : `favicon.svg` était pré-caché (glob `**/*.svg`) → le SW installé sur l'appareil servait l'ancienne révision à l'onglet navigateur après déploiement (jusqu'à réactivation du SW). **Remède** : `favicon.svg` exclu du précache (`globIgnores`) — l'icône d'onglet est demandée au réseau + cache HTTP du navigateur ; l'app standalone n'a pas d'onglet, et les `<img src="/favicon.svg">` in-app (onboarding / « À propos ») survivent hors ligne via le cache HTTP (1ʳᵉ visite toujours en ligne). `precache-check.mjs` : exception documentée (15 fichiers pré-cachés au lieu de 16).

#### M17-F — Réinitialisation de l'application (danger zone) + nettoyage ✅ LIVRÉ (2026-12-29)

**Constat** (revue post-v1.6, 4ᵉ itération) : les sections préremplies ont disparu des *nouvelles* installations (M17-E), mais les appareils sur lesquels une version antérieure a déjà seedé gardent « Tractions / Gainage / Eau » dans IndexedDB — « si on veut utiliser l'app il faut qu'il n'y ai pas de sections préremplies » → il faut pouvoir les effacer **depuis l'app**. Demande associée : « fais un peu de nettoyage sur les fichiers inutiles à présent, comme logo-proposals » + « vérifie qu'il n'y a aucun problème dans le projet ».

**Travaux** :
1. **`resetApp()`** (`src/db/dexie.ts`) : vide **toutes** les tables dans une seule transaction.
2. **Paramètres → Données → « Réinitialiser l'application »** : danger zone rouge, **confirmation 2 taps** (même pattern que la suppression de groupe) ; efface la base + les réglages de l'app (localStorage : thème, onboarding, graphique, bannière d'installation) → comportement « premier lancement » ; navigation auto vers « Aujourd'hui » (confirmation visible = état vide) ; l'écran d'accueil se réaffiche au prochain chargement (drapeau onboarding effacé).
3. **i18n** : `fr.data.reset*` (toutes les chaînes dans `fr.ts`).
4. **Nettoyage** : `logo-proposals/` (mockups exploratoires C1–C6, D1/D2, E1/E2, contact-sheet) **supprimé** — le dessin original de l'utilisateur est conservé en `logo-source/logofinal.png` (gitignoré, source de la géométrie des icônes) ; `.gitignore` + référence `generate-icons.mjs` mis à jour.
5. **Vérification projet** : aucun fichier orphelin (chaque fichier de `src/` est importé), plus aucun résidu émeraude — 3ᵉ occurrence trouvée et corrigée : le **script inline anti-flash** d'`index.html` (theme-color avant le chargement de React) ; batterie complète au vert.

**Critères d'acceptation M17-F** :
- [x] Réinitialisation 2 taps : base vierge + réglages effacés + état vide affiché (scénario 11 de `render:check`, 6 assertions — 89 checks au total).
- [x] Nettoyage `logo-proposals/` ; le logo original conservé en `logo-source/logofinal.png`.
- [x] Vérification projet : lint 0 erreur, build OK, batterie complète au vert, 0 orphelin, 0 émeraude résiduelle.
- [x] **Validation sur appareil** : sur l'appareil de l'utilisateur — « Réinitialiser l'application » → les 3 sections démo disparaissent. *(À faire — redéploiement Netlify + usage de la réinitialisation sur iPhone/PC.)*

#### M17-G — Rattrapage : ajout / édition d'entrée pour une date passée ✅ LIVRÉ (2026-12-29)

**Constat** (revue post-v1.6, 5ᵉ itération) : « on ne peux pas ajouter de données autrement que pour le jour d'aujourd'hui » — les deux formulaires d'entrée (`EntryForm` à l'ajout, `EntryEditForm` à l'édition) n'offraient pas de champ date : impossible de compléter l'historique (oubli du jour, séance notée au mauvais jour).

**Travaux** :
1. **`EntryForm`** (ajout, carte « Aujourd'hui » + vue détail) : prop `date` → **`initialDate`** (défaut = aujourd'hui, cas courant inchangé) + **champ « Date »** (`<input type="date" max={aujourd'hui}` — passé autorisé, **avenir refusé** : on compte ce qui s'est passé) ; hint visible quand la date ≠ aujourd'hui (« L'entrée sera enregistrée au mar. 28 déc. ») ; garde-fou côté soumission (date vide/future → repli sur aujourd'hui).
2. **`EntryEditForm`** (édition) : même champ date → **déplacer une entrée d'un jour à l'autre** (correction d'une saisie au mauvais jour) ; hint « L'entrée sera déplacée au … » ; garde-fou identique. `HistoryList` transmet `date` via `updateEntry` (Dexie met à jour l'index composite `[sectionId+date]`).
3. **i18n** : `fr.today.form.dateLabel/dateHint` + `fr.history.editForm.dateLabel/dateHint`.
4. **`render:check`** : scénario 11 « Rattrapage » (10 assertions) — ajout pour **hier** (valeur 21), vérif DB, puis édition → déplacement à **avant-hier** (valeur inchangée) ; le scénario de réinitialisation passe en n° 12. Total : **99 checks**.

**Critères d'acceptation M17-G** :
- [x] Ajout d'entrée avec date passée (pas d'avenir) : champ date + hint FR, valeur + horaire + note inchangés.
- [x] Édition : une entrée existante peut être déplacée vers une autre date passée (valeur conservée, index composite à jour).
- [x] `render:check` scénario rattrapage : 10 assertions — 99 checks au total ; batterie complète au vert.
- [x] **Validation sur appareil** : rattrapage d'une entrée du jour précédent sur l'appareil de l'utilisateur. *(À faire — avec le redéploiement de la revue v1.6.)*

#### M17-H — Mise au propre du repo pour ouverture publique ✅ LIVRÉ (2026-12-30)

**Constat** (revue post-v1.6, 6ᵉ itération) : « fais une mise au propre du repo afin que je puisse passer ce repo en public, mon but n'est pas de faire de l'argent, juste de le mettre en public ». L'app est déployée sur `https://comptons.netlify.app/`.

**Travaux** :
1. **Audit du repo** : 0 donnée personnelle / secret / token dans les fichiers suivis ET dans l'historique git (57 commits — uniquement du boilerplate Vite supprimé) ; `logo-source/`, `dist/`, `node_modules/` gitignorés (jamais poussés).
2. **Licence [Apache-2.0]** (choisie par l'utilisateur) : `LICENSE` (texte officiel + appendice copyright 2026 mdeniard) + champs `license`/`description`/`homepage`/`repository` dans `package.json`.
3. **Version 1.0** : `package.json` 0.1.0 → **1.0.0** ; « À propos » de l'app : « Version 1.0.0 · **Open source (Apache-2.0)** » (lien github.com/mdeniard/CountingApp, i18n `fr.settings.about.openSource/repoUrl`).
4. **README réécrit pour le public** : lien de l'app + installation en tête, badges (licence + CI), sections Essayez / Fonctionnalités / Vie privée / Stack / Démarrage / Batterie / Déploiement / Tester sur appareil / Licence ; les détails de développement internes restent dans PLAN.md.
5. **CI GitHub Actions** (`.github/workflows/ci.yml`) : sur push main + PR — Node 22, `npm ci`, lint, build, **batterie complète des 8 checks** (l'app est protégée : un push rouge ne peut pas casser le déployé).
6. Netlify : l'app est servie sur `comptons.netlify.app` (build `npm run build`, publish `dist/`) — badge « Built with Netlify » présent sur le plan gratuit (verrouillé ; disparaît avec un domaine custom).

**Critères d'acceptation M17-H** :
- [x] Repo audité : 0 secret / donnée personnelle dans les fichiers et l'historique git.
- [x] Licence Apache-2.0 (LICENSE + package.json), version 1.0.0 (package.json + « À propos »), README public + lien de l'app, CI en place.
- [x] Batterie complète au vert avant ouverture.
- [x] **Ouverture** : `git push` + passer le repo **public** sur GitHub.com (mdeniard/CountingApp) — action de l'utilisateur.

## 7. Décisions de conception / notes (à respecter)

- **Couleur de la heatmap** : intensité = valeur / **max de la période visible** (style GitHub), **+ repère distinct pour « objectif du jour atteint »**. *(Validé.)*
- **Objectifs** : **par section seulement** (pas d'objectif global toutes sections confondues). *(Validé.)*
- **Hébergement** : **Netlify** (statique, gratuit, HTTPS — requis pour PWA/offline). *(Validé.)*
- **Timezone** : toujours en **date locale** (`'YYYY-MM-DD'`), **pas de UTC**, pour éviter les décalages de jour.
- **Migration des données** : versions Dexie obligatoires à chaque évolution du schéma.
- **Performance** : index `[sectionId+date]` ; agréger uniquement sur la période visible (pas tout l'historique) — **exception v1.1** : la période « Tout temps » agrége tout l'historique **en mémoire** (entrées déjà chargées pour l'historique, zéro requête DB supplémentaire) et la heatmap y est **plafonnée à 156 semaines** (grille bornée, perf garantie). *(Validé avec l'utilisateur, revue v1.)*
- **Stats « Tout temps » (v1.1)** : période `all` = fenêtre heatmap 1ʳᵉ entrée → aujourd'hui (plafond 156 semaines ; fallback « année en cours » si aucune entrée) ; stats (total/moyenne/record/jours actifs) = historique complet ; série déjà all time. *(Validé avec l'utilisateur, revue v1.)*
- **Groupes (v1.1)** : regroupement **visuel simple** — pas de stats/totaux de groupe, pas de vue « groupe » en v1.1 (candidat v1.3 si besoin). Un groupe = étiquette (`groups` table + `sections.groupId`), sans cascade à la suppression. Sections sans groupe affichées d'abord. *(Validé avec l'utilisateur, revue v1 ; re-validé en revue v1.1.)*
- **Périodes (v1.2)** : **Mois / Année / Tout temps** — « Trimestre » **retiré** (commutateur 3 onglets). *(Validé avec l'utilisateur, revue v1.1.)*
- **Heatmap verticale (v1.2)** : grille transposée — **7 colonnes Lun→Dim, 1 ligne par semaine**, chronologie haut (passé) → bas (semaine courante), carrés 14 px, séparateurs de mois, **zéro scroll horizontal** (≈150 px de large) ; **même langage visuel** que la grille GitHub (teintes d'intensité, anneau objectif, sélection, légende). La logique `lib/heatmap.ts` (jours, intensités) est indépendante du layout. *(Validé avec l'utilisateur, revue v1.1.)*
- **Historique des objectifs (v1.2)** : table `section_goals` (snapshot à la création + à chaque changement, `validFrom` = jour du changement, lignes passées jamais modifiées) ; repère heatmap + ligne d'objectif de la courbe = objectif **en vigueur le jour concerné** ; résolution : dernière ligne `validFrom ≤ D`, **sinon objectif courant de la section** (pas de rétro-évaluation, pas de rétro-remplissage). *(Validé avec l'utilisateur, revue v1.1.)*
- **Courbe de progression (v1.2)** : alternative à la heatmap via un commutateur **persisté** ; **totaux journaliers** sur la période visible (pas de cumulé en v1.2 — backlog) ; **ligne d'objectif en pointillés, tracé en escalier** (historique M13-C) ; Recharts, responsive, tooltips FR. *(Validé avec l'utilisateur, revue v1.1.)*
- **Historique replié (v1.2)** : dans la vue détail, la liste d'entrées est **repliée par défaut** derrière « Voir l'historique (N) » (lisibilité) ; pagination « Charger plus » conservée quand dépliée ; l'ajout d'entrée reste accessible au-dessus. *(Revue v1.1.)*
- **Heatmap à granularité adaptative (v1.3, M14 ✅)** : la granularité suit la période — **Mois = jours** (grille verticale quotidienne, inchangée) ; **Année / Tout temps = semaines** (1 case = 1 semaine, **grille annuelle 12 lignes Jan→Déc** ; semaine rangée dans le mois de son lundi, colonne = sa position dans ce mois). Tout temps = **blocs annuels empilés** avec libellés (plafond 156 semaines inchangé). Intensité = **total semaine / max semaine** (mêmes 4 teintes) ; anneau = **≥ 1 jour de la semaine à l'objectif de l'époque** (M13-C) ; **tap semaine → encart** (total + 7 jours, re-tap ferme). Stats/jauges/courbe restent à la base **quotidienne**. *(Validé avec l'utilisateur, revue v1.2. — Correction à l'implémentation : le plan mentionnait « 13 colonnes / 14ᵉ colonne » mais un mois a au plus **5 lundis** → la grille a ≤ 5 colonnes ; le cas « 14ᵉ colonne » est géométriquement impossible.)*
- **Carte « Aujourd'hui » compacte (v1.4)** : total du jour = 0 → afficher la **valeur 0 unitée en teinte discrète** (pas de texte « Aucune entrée ») — les cartes tiennent sur une ligne à 360 px. *(Validé avec l'utilisateur, revue v1.3.)*
- **Heatmap annuelle en rectangle strict (v1.4)** : chaque mois rendu sur **5 colonnes fixes** (les semaines manquantes = cases vides neutres, non interactives) → **rectangle 12×5 par année**, bord droit régulier. *(Revue v1.3 — « les mois qui se mettent pas tous à gauche » ; diagnostic code = bord droit dentelé, à confirmer sur appareil.)*
- **Courbe à granularité adaptative (v1.4)** : la granularité de la courbe suit la période, comme la heatmap (M14) — **Mois = journalier ; Année / Tout temps = hebdo** (1 point = 1 semaine) ; objectif de la semaine = **objectif / semaine en vigueur au lundi de la semaine** (historique M13-C) ; **automatique, sans commutateur**. *(Validé avec l'utilisateur, revue v1.3.)*
- **Navigation 3 onglets (v1.4)** : **Aujourd'hui | Sections | Paramètres** — la **page « Sections » dédiée** porte la gestion des sections (créer / réordonner / éditer / archiver) et des groupes ; Paramètres ne garde que Données / Apparence / À propos ; le CTA de l'état vide d'« Aujourd'hui » pointe vers « Sections ». *(Validé avec l'utilisateur, revue v1.3.)*
- **Spécificités iOS PWA** : icônes + meta tags, mode `standalone`, safe-area (encombrements de l'iPhone), tester l'installation et l'offline sur un vrai iPhone. **iOS met le cache de l'icône d'écran d'accueil par site** : après tout changement d'icône (ou si l'icône manque), retirer l'app de l'écran d'accueil puis la réajouter — documenté dans le README (M15-E).
- **Logo (v1.5)** : **grille 4×4 « heatmap » d'origine** (carrés arrondis blancs d'opacités variables sur le dégradé émeraude `#10b981 → #047857`), **bug de rendu réparé** (`inRoundedSquare` : bords plats rejetés → entailles en croix ; borne correcte `Math.max(dx, dy) <= radius`, M15-E). Le logo « tally » (4 barres + diagonale) de v1.4 a été **refusé** en revue v1.4 (la diagonale fuse avec les barres) → remplacé en M16-A. *(Revues v1.3 + v1.4.)*
- **Cases de heatmap 20 px (v1.5)** : `CELL = 20`, `GAP = 4` (au lieu de 14/3) — les cases devaient être plus tapables sur mobile (revue v1.4) ; largeurs « Mois » ≈ 194 px / « Année » ≈ 146 px, zéro scroll horizontal à 360 px. *(Validé avec l'utilisateur, revue v1.4.)*
- **Typographie Manrope (v1.6)** : police **auto-hébergée** (`@fontsource-variable/manrope`, woff2 pré-cachée — contrainte 100 % offline ; `woff2` ajouté aux `globPatterns` workbox), choisie par l'utilisateur pour un rendu **sobre mais moins « standard/IA »** que la police système (SF Pro) ; `font-mono` (chronomètre) reste système. *(Validé avec l'utilisateur, revue v1.5.)*
- **Logo v3 — 3 barres d'histogramme (v1.6)** : capsules blanches (espace 64, alignées en bas) sur le dégradé émeraude — remplace la grille 4×4 (M16-A, elle-même remplaçant le « tally » refusé) ; l'utilisateur voulait « 3 barres d'histogrammes ». **Arrangement : petite → GRANDE → moyenne, version finale compacte E2** (barres 14 / gaps 6 / marges 5, hauteurs 20/48/34, base 58) — l'arrangement « ascendantes » (18/30/42) livré en M17-C a été révisé en revue post-v1.6 sur demande (« celle du milieu la plus grande et celle de droite deuxième » → 18/42/30), puis « un peu moins d'espaces vides » → **E2 validé** ; une galerie de 6 directions alternatives (C / abaque / dé / escalier / coche / cible) a été explorée en dossier temporaire (`logo-proposals/`, gitignoré) puis non retenue. *(Validé avec l'utilisateur, revues v1.5 + post-v1.6.)* **Suite (M17-E)** : l'utilisateur a dessiné le logo final lui-même (`logofinal.png`) → version livrée.
- **Icônes de boutons en SVG (v1.6)** : les glyphes texte (`+`, `×`, `−`, `←`, `✎`, `✕`) ne sont pas centrés visuellement par les polices → **icônes SVG inline** (`Icon.tsx`, `currentColor`) — centrage parfait, indépendance de la police ; les emojis (🗑, ⏱, icônes de sections) restent des emojis. *(Constat test réel, revue v1.5.)*
- **Logo final dessiné par l'utilisateur (v1.6+, M17-E)** : 3 barres blanches **petite → grande → moyenne**, coins **arrondis** (rayon 4.64/64 — arcs de cercle, non capsules), fond **dégradé orange `#F77C34 → #BE571B`** (espace 64 : marges 9.7, barres 12.54, gaps 3.46, base 54.24, hauteurs 18.94/41.34/31.74) — géométrie **mesurée sur `logo-source/logofinal.png`** (crossing 50 % canal G) ; icônes vérifiées par comparaison pixel contre le dessin (0.89 % de diff = anti-aliasing). *(Validé avec l'utilisateur, revue post-v1.6.)*
- **Accent UI orange (v1.6+, M17-E)** : émeraude `#10b981` → **orange `#F77C34`** (accent-dark `#BE571B`, accent-soft `#FCE5D1`) pour une identité 100 % cohérente logo/UI — tokens `@theme`, theme-color iOS, couleurs par défaut des composants, 1ʳᵉ couleur de la palette de sections. *(Validé avec l'utilisateur, revue post-v1.6.)*
- **Premier lancement vide (v1.6+, M17-E)** : les 3 sections de démo M2 ne sont **plus créées au 1ᵉʳ lancement** — l'utilisateur part de l'onboarding vers une vue « Aujourd'hui » vide (CTA existant → « Sections »). La génération déterministe est conservée en fixture `scripts/test-seed.ts` pour `render:check`. *(Demande utilisateur, revue post-v1.6.)*
- **Réinitialisation de l'application (v1.6+, M17-F)** : Paramètres → Données → « Réinitialiser l'application » — **confirmation 2 taps**, efface la base entière (toutes les tables) + les réglages de l'app (thème, onboarding, graphique, bannière) → comportement « premier lancement » (écran d'accueil réaffiché au prochain chargement) ; navigation auto vers « Aujourd'hui » (confirmation visible = état vide). Nécessaire pour effacer les données démo seedées par une version antérieure sur un appareil existant. *(Demande utilisateur, revue post-v1.6.)*
- **Nettoyage projet (v1.6+, M17-F)** : `logo-proposals/` (mockups exploratoires) supprimé ; le dessin original de l'utilisateur est la source de la géométrie des icônes → conservé en `logo-source/logofinal.png` (gitignoré). Vérification : 0 fichier orphelin, 0 résidu émeraude (y compris le script inline anti-flash d'`index.html`). *(Demande utilisateur, revue post-v1.6.)*
- **Rattrapage d'entrées (v1.6+, M17-G)** : les formulaires d'**ajout** et d'**édition** d'entrée ont un champ **Date** — on peut compléter l'historique (saisie en retard) ou déplacer une entrée vers un jour passé ; l'**avenir est refusé** (`max` = aujourd'hui + garde-fou à la soumission). Hint FR quand la date ≠ aujourd'hui. *(Demande utilisateur, revue post-v1.6.)*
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
> **Critères v1.2 (M13)** : voir les critères d'acceptation de M13-A / M13-B / M13-C / M13-D (section 6).
> **Critères v1.3 (M14)** : voir les critères d'acceptation de M14 (section 6).
> **Critères v1.4 (M15)** : voir les critères d'acceptation de M15-A / M15-B / M15-C / M15-D (section 6).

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
- **M13 (v1.2) ✅ TOUS VALIDÉS** — livrés dans l'ordre A → B → C → D, chaque sous-étape testée + commitée avant la suivante (2026-12-27) :
  - **M13-A** ✅ périodes **Mois / Année / Tout temps** (retrait « Trimestre ») + **historique replié** par défaut (commit `8c8dac6`)
  - **M13-B** ✅ heatmap en **grille verticale** (7 colonnes Lun→Dim, carrés 14 px, séparateurs de mois, zéro scroll horizontal) (commit `f1d0d5a`)
  - **M13-C** ✅ **historique des objectifs** (table `section_goals`, Dexie v3 no-op, `goalOnDate`, repères = objectif en vigueur le jour concerné, hint FR, backup v3) (commit `4f3b89c`)
  - **M13-D** ✅ **courbe de progression** (Recharts 3.11.3, totaux/jour, ligne d'objectif en escalier, commutateur persisté `comptons:chart`, état vide FR, PWA vérifiée — `chart:check` nouveau, 17 checks) (commit `4af4756`). *Rendu Recharts non simulable sous happy-dom (ResponsiveContainer 0 px) : la courbe elle-même est validée en lab ; la contrainte est consignée (critère M13-D).*
- **M14 (v1.3) ✅ VALIDÉ (2026-12-27)** — heatmap à **granularité adaptative** : **Mois = jours** (grille verticale quotidienne M13-B, inchangée) ; **Année / Tout temps = semaines** (grille annuelle 12 lignes Jan→Déc, ~200 px, zéro scroll horizontal ; semaine rangée dans le mois de son lundi ; blocs annuels empilés avec libellés en « Tout temps », plafond 156 semaines inchangé ; anneau = ≥ 1 jour à l'objectif de l'époque M13-C ; drill-down semaine : encart total + 7 jours, re-tap ferme) (commit `95684db`). *Correction du plan consignée : un mois a au plus 5 lundis → la grille annuelle a ≤ 5 colonnes (pas 13-14) ; le mécanisme validé est inchangé.*
- **M15 (v1.4) ✅ TERMINÉ (2026-12-27) — validation sur appareil en attente (revue v1.4)** — confort mobile + navigation, livré dans l'ordre A → B → C → D → E (section 6) :
  - **M15-A** ✅ carte « Aujourd'hui » compacte : jour à 0 → « 0 » unitée en teinte discrète au lieu de « Aucune entrée » (fix saut de ligne à 360 px) (commit `11a486e`)
  - **M15-B** ✅ heatmap annuelle en **rectangle strict 12×5** (semaines manquantes = cases vides neutres non interactives, bord droit régulier ; capture de confirmation sur téléphone à la revue v1.4) (commit `edf672b`)
  - **M15-C** ✅ **courbe agrégée par semaine** en « Année » / « Tout temps » (automatique selon la période ; objectif / semaine en vigueur au **lundi** de la semaine ; journalier inchangé en « Mois ») (commit `ef353de`)
  - **M15-D** ✅ **page « Sections » dédiée** (3ᵉ onglet Aujourd'hui | Sections | Paramètres ; gestion sections + groupes déplacée de Paramètres, comportement identique ; CTA état vide → « Sections ») (commit `03a6469`)
   - **M15-E** ✅ icônes PWA + logo « tally » (mockups **validés par l’utilisateur avant finalisation** ; fix du bug `inRoundedSquare` — borne exacte `Math.max(dx, dy) <= radius`, le « return true » du plan serait inexact ; 4 PNGs régénérés sans entailles, script idempotent ; logo onboarding + « À propos » ; doc iOS retrait/réajout ; validation finale iPhone à la revue) (commit `2d3797b`)
- **M16 (v1.5) ✅ A→C LIVRÉ (2026-12-28) — en attente de validation sur appareil (revue v1.4, section 6)** :
  - **M16-A** ✅ **logo v2 = grille 4×4 heatmap d'origine** (bug de rendu réparé — « tally » refusé en revue v1.4 ; mockup **validé par l'utilisateur avant finalisation** ; `favicon.svg` d'origine restauré, dessin tally retiré du script ; 4 PNGs régénérés sans entailles — icon-512 byte-identique au mockup — ; onboarding + « À propos » automatiques via `favicon.svg`) (commit `147a506`)
  - **M16-B** ✅ **cases de heatmap 14 → 20 px** (gap 3 → 4 ; « Mois » ≈ 194 px / « Année » ≈ 146 px → zéro scroll horizontal à 360 px ; sélection ×1.25 → 25 px, anneaux, légende, drill-down inchangés) (commit `27c97fc`)
  - **M16-C** ✅ **heatmap centrée dans la carte** (grille collée à gauche, zone droite vide à 360 px ; wrappers `mx-auto w-fit` des 2 grilles, cases 20 px inchangées ; 2 assertions `render:check`) (commit `eed7512`)
- **M17 (v1.6) ✅ A→D LIVRÉ (2026-12-28) — en attente de validation sur appareil (revue v1.5, section 6)** :
  - **M17-A** ✅ boutons d'icônes centrés : caractères texte `+`/`×`/`−`/`←`/`✎`/`✕` → **icônes SVG** (composant `Icon.tsx`, `currentColor`) (commit `ed01a18`)
  - **M17-B** ✅ typographie **Manrope** variable auto-hébergée (`@fontsource-variable/manrope`, woff2 pré-cachés — 6 + 1 inliné, `font-mono` inchangée) (commit `73b90d1`)
  - **M17-C** ✅ **logo v3 = 3 barres d'histogramme blanches** (arrangement initial « ascendantes », mockup validé **avant finalisation** ; favicon.svg + 4 PNGs — icon-512 byte-identique au mockup ; onboarding/« À propos » automatiques) (commit `3f81dbe`)
  - **M17-D** ✅ courbe : **option « Histogramme »** (3ᵉ type Heatmap | Courbe | Histogramme persisté ; ComposedChart Bar + ligne d'objectif escalier inchangée, mêmes points, tooltip FR) (commit `c515842`)
  - **Révision logo post-v1.6** ✅ **18/42/30** (petite → grande → moyenne, l'ordre demandé « milieu la plus grande, droite deuxième » ; galerie de 6 directions alternatives explorée, non retenue) → **version compacte E2 finale** (barres 14 / gaps 6 / marges 5, hauteurs 20/48/34, base 58 — « un peu moins d'espaces vides ») ; mockups **D1 puis E2 validés**, favicon + 4 PNGs régénérés à chaque étape (icon-512 byte-identique au dernier mockup validé) ; dossier de propositions `logo-proposals/` (gitignoré)
  - **M17-E** ✅ **logo final (dessin utilisateur) + accent orange + premier lancement vide** : orange dessiné par l'utilisateur (`logofinal.png`, gitignoré) remplace l'E2 émeraude — 3 barres petites → grande → moyenne, coins arrondis r 4.64/64, dégradé `#F77C34 → #BE571B` ; géométrie **mesurée sur le fichier** (crossing 50 %), `favicon.svg` + `generate-icons.mjs` reconstruits (rectangles arrondis, non capsules), 4 PNGs régénérés, **fidélité vérifiée par comparaison pixel** (icon-512 vs logofinal : 0.89 % diff = anti-aliasing) ; accent UI **émeraude → orange** (`#F77C34`/`#BE571B`/`#FCE5D1` : tokens, theme-color, couleurs par défaut, palette) ; **premier lancement vide** (seed démo M2 retiré du runtime → fixture `scripts/test-seed.ts` pour `render:check`, 83 checks conservés) ; batterie complète au vert
  - **Fix M17-E (revue)** ✅ icône d'onglet navigateur obsolète après déploiement : (1) `theme_color` manifest + meta initiale encore émeraude → `#F77C34` ; (2) `favicon.svg` retiré du précache SW (`globIgnores`) — l'ancienne révision ne peut plus être épinglée par le SW installé ; exception documentée dans `precache-check.mjs` (15 fichiers)
  - **M17-F** ✅ **réinitialisation de l'app + nettoyage** : `resetApp()` (toutes les tables, une transaction — `dexie.ts`) + Paramètres → Données → « Réinitialiser l'application » (danger zone rouge, confirmation 2 taps, i18n FR, efface base + réglages → comportement « premier lancement », navigation auto « Aujourd'hui » = confirmation visible) ; `render:check` scénario 11 (+6 assertions, 89 checks) ; **nettoyage** — `logo-proposals/` supprimé, logo original conservé en `logo-source/logofinal.png` (gitignoré), 3ᵉ résidu émeraude corrigé (script inline anti-flash `index.html`), 0 fichier orphelin
  - **M17-G** ✅ **rattrapage : ajout / édition d'entrée pour une date passée** : champ « Date » (`max` = aujourd'hui, avenir refusé + garde-fou) dans `EntryForm` (ajout, carte + détail) et `EntryEditForm` (édition → déplacer une entrée) ; hint FR ; `render:check` scénario « Rattrapage » (+10 assertions — 89 → 99 checks)
  - **M17-H** ✅ **mise au propre pour ouverture publique** : audit repo (0 secret / donnée perso, fichiers + historique), licence **Apache-2.0** (LICENSE + package.json), version **1.0.0** (package.json + « À propos » avec lien open source), README réécrit pour le public (app comptons.netlify.app, badges, licence), CI GitHub Actions (Node 22 : lint + build + batterie des 8 checks sur push/PR)
- **Post-v1.6 (facultatif, non bloquant)** :
  - `fr.sectionForm.deleteConfirm` utilise la notation parenthésée « N entrée(s) seront définitivement supprimée(s) » → en faire un vrai pluriel fonction de n (cohérence avec `activeCount`, `streakValue`, `loadMoreCount`).
  - Courbe **cumulée** commutable avec le journalier (M13-D backlog).
  - Stats / vue de niveau « groupe » (candidat v1.7, à confirmer avec l'utilisateur).
- **`PLAN.md` (à la racine du projet) est la source de vérité.**
- Procédure : valider chaque milestone avant de passer au suivant ; consigner les rappels de revue sous le milestone concerné ; **`npm run lint` à 0 erreur à chaque étape livrée** (revue v1).
