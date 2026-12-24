# Comptons — Plan de développement (CountingApp)

> Document de référence ("le cerveau") pour développer l'app. À suivre par l'agent de codage, milestone par milestone.

## 0. Instructions pour l'agent de codage  👉 À LIRE EN PREMIER

Tu vas coder l'app **« Comptons »**, une PWA de comptage flexible. **Ce fichier (`PLAN.md`, à la racine du projet) EST le cahier des charges** — c'est la source de vérité, maintenue à jour par l'agent « cerveau ». Ne te fiens qu'à lui.

1. **Lis tout le plan** (sections 1 → 10) avant d'écrire une ligne de code : data model, stack, structure de fichiers, identité, contraintes, **et les blocs « Rappels issus de la revue »** ajoutés sous certains milestones.
2. **Stack imposée** : Vite + React + **TypeScript**, **Dexie** (IndexedDB), **@vite-pwa**, **Tailwind**, date-fns (+ **dexie-react-hooks** pour la lecture réactive).
3. **Contraintes** : interface **100 % en français** (toute chaîne utilisateur dans `src/i18n/fr.ts`), données **100 % locales** (IndexedDB, **pas de backend**), **100 % offline**.
4. **Identité** : nom **« Comptons »**, couleur accent **émeraude `#10b981`**, icône grille de points / tally-marks.
5. **Méthode** : déroule **M1 → M11 dans l'ordre** (section 6). Chaque milestone = un livrable testable → termine-le, **valide son critère ✅**, montre le résultat (fait + comment tester), **puis** passe au suivant. Applique les « Rappels » concernés.
6. **Avancement** : **M1 → M11 ✅ TOUS VALIDÉS — la v1 est complète.** (scaffold PWA, données + db-check, vue Aujourd'hui, sections, heatmap, historique, stopwatch global, stats/objectifs, export/import, polish PWA, finitions.)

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

### Index Dexie
- `entries`: `++id`, `sectionId`, `[sectionId+date]`, `date`
- `sections`: `++id`, `sortIndex`, `archived`

### Migrations
Versions Dexie (`.version(n)`) pour évoluer le schéma sans perdre les données. Toujours versionner.

## 4. Architecture / structure de fichiers

```
CountingApp/
  index.html
  public/
    icons/                 # icônes PWA (192, 512) + apple-touch-icon
  src/
    main.tsx
    App.tsx                # routing + layout + barre d'onglets
    types/index.ts         # Section, Entry, enums, types d'objectif
    db/
      dexie.ts             # schéma Dexie + versions/migrations + helpers CRUD
      seed.ts              # données démo optionnelles (1ères lances)
    lib/
      dates.ts             # helper dates locales (YYYY-MM-DD, semaine/mois)
      aggregate.ts         # totaux jour / semaine / mois, moyenne, record, streak
      heatmap.ts           # calcul des intensités de la heatmap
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
      (autres: Modal, EmptyState, TabBar, PeriodSwitch…)
    views/
      TodayView.tsx        # vue « Aujourd'hui »
      SectionDetailView.tsx# détail section (heatmap, stats, objectifs, historique)
      SettingsView.tsx     # paramètres (gestion sections, export/import)
    i18n/
      fr.ts                # TOUTES les chaînes d'interface en français
  vite.config.ts           # config vite-pwa, manifest, PWA
  package.json
```

## 5. Écrans / vues

1. **Aujourd'hui (Home)** — liste des sections ; pour chacune : total du jour, bouton d'ajout rapide, mini-jauge vs objectif du jour.
2. **Détail section** — heatmap (commutateur mois / trimestre / année), stats (total, moyenne, record, série), objectifs jour/semaine/mois avec jauges, historique des entrées (groupé par jour), ajout d'entrée (+ stopwatch si durée).
3. **Paramètres** — gestion des sections (créer, renommer, réordonner, archiver, supprimer, modifier type/unité/couleur/iconne/objectifs), export/import, à propos.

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
## 7. Décisions de conception / notes (à respecter)

- **Couleur de la heatmap** : intensité = valeur / **max de la période visible** (style GitHub), **+ repère distinct pour « objectif du jour atteint »**. *(Validé.)*
- **Objectifs** : **par section seulement** (pas d'objectif global toutes sections confondues). *(Validé.)*
- **Hébergement** : **Netlify** (statique, gratuit, HTTPS — requis pour PWA/offline). *(Validé.)*
- **Timezone** : toujours en **date locale** (`'YYYY-MM-DD'`), **pas de UTC**, pour éviter les décalages de jour.
- **Migration des données** : versions Dexie obligatoires à chaque évolution du schéma.
- **Performance** : index `[sectionId+date]` ; agréger uniquement sur la période visible (pas tout l'historique).
- **Spécificités iOS PWA** : icônes + meta tags, mode `standalone`, safe-area (encombrements de l'iPhone), tester l'installation et l'offline sur un vrai iPhone.
- **Format des durées** : stockées en secondes, affichées en `h min` ou `min s` selon la grandeur.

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

## 9. Identité de l'app (✅ validée)

- **Nom** : **« Comptons »**
- **Couleur d'accent** : **émeraude** `#10b981`
- **Icône** : grille de points carrés (évoque la heatmap) / tally-marks, sur fond émeraude.

> Impacte M1 (manifest) et M10 (icônes). À respecter dans `vite.config.ts`, `public/icons/`, `index.html`.

## 10. Statut
- **M1 → M11 ✅ TOUS VALIDÉS. v1 complète, prête pour déploiement (Netlify) et tests sur vrai iPhone.**
- **Post-v1 (facultatif, non bloquant)** : `fr.sectionForm.deleteConfirm` utilise la notation parenthésée « N entrée(s) seront définitivement supprimée(s) » → en faire un vrai pluriel fonction de n (cohérence avec `activeCount`, `streakValue`, `loadMoreCount`).
- **`PLAN.md` (à la racine du projet) est la source de vérité** — plus de copie dans `.opencode`.
- Procédure : valider chaque milestone avant de passer au suivant ; consigner les rappels de revue sous le milestone concerné.
