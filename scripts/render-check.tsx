/**
 * Check de RENDU React (PLAN.md §6-M12-A) — premier check qui couvre le
 * chemin de rendu complet (les autres checks ne testent que les libs pures).
 *
 * Environnement : happy-dom (DOM simulé) + fake-indexeddb (IndexedDB en
 * mémoire) + `seedIfEmpty` (fixture déterministe de scripts/test-seed.ts —
 * ex-données de démo M2, retirées du runtime : l'app démarre vide).
 *
 * Scénario 1 — navigation Aujourd'hui → détail → retour :
 *   1. monter l'app → assert vue « Aujourd'hui » : 3 cartes de sections
 *   2. CLIC sur une section → assert vue détail (en-tête, heatmap, stats,
 *      historique) — C'EST ICI QUE LA v1 PLANTAIT (hooks après early return
 *      → « Rendered more hooks than during the previous render » → tout
 *      l'arbre démonté → écran noir/blanc)
 *   3. « Retour » → assert retour à « Aujourd'hui »
 *
 * Scénario 2 — ErrorBoundary (M12-A) :
 *   1. erreur forcée dans un enfant → écran d'erreur FR (« Oups… » + « Réessayer »)
 *   2. « Réessayer » (erreur résolue) → l'app est remise en état
 *
 * Usage : npm run render:check   (exit 0 = OK, 1 = échec)
 */
import 'fake-indexeddb/auto'
import { Window } from 'happy-dom'

/* ------------------------------------------------------------------ */
/* Le script est bundlé en CJS (esbuild --format=cjs) : pas de         */
/* top-level await possible → tout se déroule dans `main()`.           */
/* ------------------------------------------------------------------ */

let pass = 0
let fail = 0
function check(name: string, cond: boolean): void {
  if (cond) {
    pass++
    console.log(`  ✓ ${name}`)
  } else {
    fail++
    console.error(`  ✗ ${name}`)
  }
}

/** Attends (polling) que `cond` passe, avec un timeout. */
async function waitFor(cond: () => boolean, timeoutMs = 15000): Promise<boolean> {
  const t0 = Date.now()
  while (Date.now() - t0 < timeoutMs) {
    if (cond()) return true
    await new Promise((r) => setTimeout(r, 25))
  }
  return cond()
}

async function main(): Promise<void> {
  /* ---------------------------------------------------------------- */
  /* DOM simulé — à installer AVANT tout import du code de l'app       */
  /* (le store appelle loadTheme() → localStorage dès son import)      */
  /* ---------------------------------------------------------------- */
  const win = new Window()
  globalThis.window = win
  globalThis.document = win.document
  Object.defineProperty(globalThis, 'navigator', { value: win.navigator, configurable: true })
  globalThis.localStorage = win.localStorage

  /** Clic simulant un utilisateur (événement bubble → délégation React). */
  const click = (el: Element | null): void => {
    if (!el) return
    el.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, view: win }))
  }

  /* ---------------------------------------------------------------- */
  /* Imports du code de l'app (après installation des globals)         */
  /* ---------------------------------------------------------------- */
  const { seedIfEmpty } = await import('./test-seed.ts')
  const App = (await import('../src/App.tsx')).default
  const ErrorBoundary = (await import('../src/components/ErrorBoundary.tsx')).default
  const { createRoot } = await import('react-dom/client')
  const { StrictMode } = await import('react')

  const cardTitles = () =>
    Array.from(document.querySelectorAll('article h3')).map((h) => h.textContent ?? '')
  const bodyText = () => document.body.textContent ?? ''

  /* ---------------------------------------------------------------- */
  console.log('\n1. Aujourd’hui : montage + cartes de sections')
  await seedIfEmpty()

  const container = document.createElement('div')
  document.body.appendChild(container)
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

  // 1er lancement : onboarding (M11) → le valider avant de voir « Aujourd’hui ».
  const onboardingShown = await waitFor(() => bodyText().includes('Bienvenue dans Comptons'))
  check('onboarding affiché au 1er lancement', onboardingShown)
  // M15-E (design M16-A : grille 4×4) : logo (favicon.svg) à la place de l'emoji 📊.
  check(
    'M15-E : logo (favicon.svg) dans l\'onboarding',
    !!document.querySelector('img[src="/favicon.svg"]'),
  )
  const cta = Array.from(document.querySelectorAll('button')).find((b) =>
    (b.textContent ?? '').includes('Commencer à compter'),
  )
  check('onboarding : bouton « Commencer à compter » présent', cta !== undefined)
  click(cta ?? null)

  const homeRendered = await waitFor(() => cardTitles().length >= 3)
  check('vue « Aujourd’hui » rendue (pas de page blanche)', homeRendered)
  check(
    'les 3 sections démo sont listées',
    ['Tractions', 'Gainage', 'Eau'].every((n) => cardTitles().includes(n)),
  )
  // M17-A : bouton « Ajouter » = icône SVG (le glyphe texte « + » n'était
  // pas centré visuellement dans le cercle).
  const addButton = document.querySelector('article button[aria-label^="Ajouter :"]')
  check(
    'M17-A : bouton d’ajout = icône SVG (pas de glyphe texte « + »)',
    addButton !== null &&
      addButton.querySelector('svg') !== null &&
      (addButton.textContent ?? '').trim() === '',
  )

  /* ---------------------------------------------------------------- */
  console.log('\n2. Clic sur une section → vue détail (le bug écran noir de la v1)')
  const firstCardButton = document.querySelector('article button[aria-label^="Voir le détail de"]')
  check('bouton de détail présent sur la 1re carte', firstCardButton !== null)
  click(firstCardButton)

  const detailRendered = await waitFor(() => {
    const h1 = document.querySelector('main h1')
    return h1?.textContent === 'Tractions'
  })
  check('détail de la section affiché après le clic (PAS d’écran noir)', detailRendered)
  check('détail : heatmap présente (role="grid")', !!document.querySelector('main [role="grid"]'))
  check('détail : bloc « Statistiques » présent', bodyText().includes('Statistiques'))
  check('détail : bloc « Historique » présent', bodyText().includes('Historique'))
  check('détail : bouton « Retour » présent', !!document.querySelector('main button[aria-label="Retour"]'))

  // M14 : la grille verticale **quotidienne** se rend en période « Mois »
  // (« Année » / « Tout temps » = grille hebdomadaire — scénario 9).
  const tabByName = (name: string) =>
    Array.from(document.querySelectorAll('main button[role="tab"]')).find(
      (b) => (b.textContent ?? '').trim() === name,
    )
  check('détail : onglet « Mois » présent', tabByName('Mois') !== undefined)
  click(tabByName('Mois') ?? null)
  await waitFor(
    () => document.querySelector('main [role="grid"]')?.style.gridTemplateColumns === '30px repeat(7, 20px)',
  )

  // M13-B : heatmap verticale (7 colonnes L→D, 1 ligne/semaine, bas = semaine courante)
  const gridEl = document.querySelector('main [role="grid"]')
  const headerRow = gridEl?.previousElementSibling
  const headerLetters = headerRow
    ? Array.from(headerRow.querySelectorAll('span'))
        .map((s) => s.textContent ?? '')
        .filter((t) => t.length === 1)
        .join('')
    : ''
  check('heatmap verticale : entête L M M J V S D alignée sur la grille', headerLetters === 'LMMJVSD')
  check(
    'heatmap verticale : 7 colonnes de 20 px (M16-B, largeur fixe ≈ 194 px)',
    gridEl?.style.gridTemplateColumns === '30px repeat(7, 20px)',
  )
  check(
    'heatmap verticale : aucun conteneur de scroll horizontal',
    !gridEl?.closest('.overflow-x-auto'),
  )
  check(
    'heatmap verticale : grille centrée dans la carte (M16-C)',
    gridEl?.parentElement?.classList.contains('mx-auto') === true,
  )
  // Le séparateur du mois de la semaine courante est toujours étiqueté
  // (text en lowercase dans le DOM — la capitale est CSS-only). Robuste
  // quelle que soit la date d'exécution.
  const currentMonthLabel = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(new Date())
  check(
    'heatmap verticale : séparateurs de mois (mois courant étiqueté)',
    bodyText().includes(currentMonthLabel),
  )
  const cells = document.querySelectorAll('main [role="grid"] button[role="gridcell"]')
  const todayPrefix = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(
    new Date(),
  )
  const lastCell = cells[cells.length - 1]
  check(
    'heatmap verticale : semaine courante en bas (dernier jour = aujourd’hui)',
    (lastCell?.getAttribute('aria-label') ?? '').startsWith(todayPrefix),
  )
  // Tap → encart « Jour sélectionné » ; 2ᵉ tap → désélection
  click(cells[0] ?? null)
  const selectedShown = await waitFor(() => bodyText().includes('Jour sélectionné'))
  check('heatmap verticale : tap → encart « Jour sélectionné » affiché', selectedShown)
  click(cells[0] ?? null)
  const selectedHidden = await waitFor(() => !bodyText().includes('Jour sélectionné'))
  check('heatmap verticale : re-tap → jour désélectionné', selectedHidden)

  // M13-A : historique replié par défaut, dépliable / repliable
  const historyToggle = Array.from(document.querySelectorAll('main button')).find(
    (b) => (b.textContent ?? '').trim().startsWith('Voir l’historique'),
  )
  check(
    'détail : historique replié par défaut (bouton « Voir l’historique (N entrées) »)',
    historyToggle !== undefined,
  )
  check(
    'détail : liste repliée (aucune ligne d’entrée, pas de bouton de modif)',
    !document.querySelector('main button[aria-label="Modifier l’entrée"]'),
  )
  click(historyToggle ?? null)
  const historyExpanded = await waitFor(
    () => !!document.querySelector('main button[aria-label="Modifier l’entrée"]'),
  )
  check('historique : « Voir » déplie la liste (lignes d’entrée présentes)', historyExpanded)
  check('historique : en-tête de jour « Aujourd’hui » affiché', bodyText().includes("Aujourd'hui"))
  const hideHistory = Array.from(document.querySelectorAll('main button')).find(
    (b) => (b.textContent ?? '').trim() === 'Masquer l’historique',
  )
  check('historique : libellé bascule sur « Masquer l’historique »', hideHistory !== undefined)
  click(hideHistory ?? null)
  const historyCollapsed = await waitFor(
    () => !document.querySelector('main button[aria-label="Modifier l’entrée"]'),
  )
  check('historique : « Masquer » replie la liste', historyCollapsed)

  /* ---------------------------------------------------------------- */
  console.log('\n3. Bascule de période : Mois → Tout temps (M12-B)')
  const allTab = tabByName('Tout temps')
  check('détail : onglet « Tout temps » présent', allTab !== undefined)
  click(allTab ?? null)
  const allShown = await waitFor(() => {
    const spans = Array.from(document.querySelectorAll('main span'))
    return spans.some((s) => (s.textContent ?? '').trim() === 'Tout temps')
  })
  check('« Tout temps » : libellé de période affiché', allShown)
  check('« Tout temps » : heatmap rendue', !!document.querySelector('main [role="grid"]'))
  // M14 : « Tout temps » = grille **hebdomadaire** (1 case = 1 semaine).
  const cellCount = document.querySelectorAll('main [role="grid"] [role="gridcell"]').length
  check('« Tout temps » : cases = semaines, plafonnées (≤ 157)', cellCount <= 157 && cellCount > 0)
  check('« Tout temps » : lignes de mois (blocs annuels, année partielle OK)', document.querySelectorAll('main [role="grid"] .hm-month').length > 0 && document.querySelectorAll('main [role="grid"] .hm-month').length <= 12)
  // retour à « Mois » pour la suite du scénario
  click(tabByName('Mois') ?? null)

  /* ---------------------------------------------------------------- */
  console.log('\n4. « Retour » → retour à Aujourd’hui')
  click(document.querySelector('main button[aria-label="Retour"]'))
  const backHome = await waitFor(() => {
    const h1 = document.querySelector('main h1')
    return h1?.textContent === 'Comptons' && cardTitles().length >= 3
  })
  check('retour à la vue « Aujourd’hui »', backHome)

  /* ---------------------------------------------------------------- */
  console.log('\n5. Groupes (M12-C) : vue Aujourd’hui groupée')
  // Un groupe + 1 section attachée → la vue se regroupe EN DIRECT
  // (useLiveQuery) : en-tête de groupe, sections sans groupe d'abord.
  const { createGroup, setSectionGroup, db } = await import('../src/db/dexie.ts')
  const sportId = await createGroup({ name: 'Sport', icon: '🏋️', sortIndex: 0 })
  const tractionsSec = (await db.sections.toArray()).find((s) => s.name === 'Tractions')
  check('groupe « Sport » créé (couche db)', Number.isInteger(sportId) && tractionsSec !== undefined)
  await setSectionGroup(tractionsSec.id, sportId)

  const groupHeaderShown = await waitFor(() => bodyText().includes('Sport'))
  check('Aujourd’hui : en-tête de groupe affiché (icône + nom)', groupHeaderShown)
  const body = bodyText()
  check(
    'Aujourd’hui : sections sans groupe d’abord (Gainage avant « Sport »)',
    body.includes('Gainage') && body.indexOf('Gainage') < body.indexOf('Sport'),
  )
  check(
    'Aujourd’hui : sections sans groupe d’abord (Eau avant « Sport »)',
    body.includes('Eau') && body.indexOf('Eau') < body.indexOf('Sport'),
  )
  check('Aujourd’hui : les 3 cartes sont toujours présentes', cardTitles().length === 3)

  /* ---------------------------------------------------------------- */
  console.log('\n6. ErrorBoundary : erreur forcée → écran FR → « Réessayer »')
  let shouldThrow = true
  function Flaky() {
    if (shouldThrow) throw new Error('boom (test M12-A)')
    return <p>enfant OK</p>
  }

  const c2 = document.createElement('div')
  document.body.appendChild(c2)
  createRoot(c2).render(
    <ErrorBoundary>
      <Flaky />
    </ErrorBoundary>,
  )

  const errorShown = await waitFor(() => (c2.textContent ?? '').includes('Oups'))
  check('erreur de rendu → écran d’erreur FR (« Oups… »)', errorShown)
  check(
    'écran d’erreur : texte explicatif présent',
    (c2.textContent ?? '').includes('erreur inattendue'),
  )
  check('écran d’erreur : bouton « Réessayer » présent', (c2.textContent ?? '').includes('Réessayer'))

  shouldThrow = false
  click(c2.querySelector('button'))
  const recovered = await waitFor(() => (c2.textContent ?? '').includes('enfant OK'))
  check('« Réessayer » (erreur résolue) → l’enfant est de nouveau rendu', recovered)

  /* ---------------------------------------------------------------- */
  console.log('\n7. Changement d’objectif (M13-C) : historique + hint')
  // M15-D : la gestion des sections est dans l’onglet « Sections » (3ᵉ onglet).
  // Sections → éditer « Tractions » → changer l'objectif / jour → enregistrer.
  const navTabs = Array.from(document.querySelectorAll('nav button[role="tab"]'))
  check(
    'M15-D : barre basse 3 onglets (Aujourd’hui | Sections | Paramètres)',
    navTabs.length === 3 &&
      navTabs.map((t) => (t.textContent ?? '').trim()).join(' | ') ===
        "Aujourd'hui | Sections | Paramètres",
  )
  const tabSections = navTabs.find((b) => (b.textContent ?? '').trim() === 'Sections')
  check('M15-D : onglet « Sections » présent', tabSections !== undefined)
  click(tabSections ?? null)

  const sectionsRendered = await waitFor(
    () => !!document.querySelector('main button[aria-label="Modifier : Tractions"]'),
  )
  check('M15-D : liste des sections rendue (bouton « Modifier »)', sectionsRendered)
  check(
    'M15-D : compteur de sections actives + bloc « Groupes » rendus',
    bodyText().includes('3 sections actives') && bodyText().includes('Groupes'),
  )
  click(document.querySelector('main button[aria-label="Modifier : Tractions"]'))

  const formShown = await waitFor(() => !!document.querySelector('form input[aria-label="Par jour"]'))
  check('formulaire : édition de « Tractions » affichée', formShown)
  const goalInput = document.querySelector('form input[aria-label="Par jour"]') as HTMLInputElement
  check('formulaire : objectif / jour initialisé (30 — données démo)', goalInput.value === '30')

  // Saisie « utilisateur » : setter natif + événement input (contrôle React).
  const setNativeValue = (el: HTMLInputElement, value: string) => {
    const setter = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')!.set!
    setter.call(el, value)
    el.dispatchEvent(new win.Event('input', { bubbles: true }))
  }
  setNativeValue(goalInput, '40')

  const saveBtn = Array.from(document.querySelectorAll('form button[type="submit"]')).find(
    (b) => (b.textContent ?? '').includes('Enregistrer'),
  )
  check('formulaire : bouton « Enregistrer » présent', saveBtn !== undefined)
  click(saveBtn ?? null)

  const hintShown = await waitFor(() =>
    bodyText().includes('Le nouvel objectif s’applique à partir d’aujourd’hui'),
  )
  check('après enregistrement : hint FR « objectif de l’époque » affiché', hintShown)
  const backToList = await waitFor(
    () => !!document.querySelector('main button[aria-label="Modifier : Tractions"]'),
  )
  check('après enregistrement : retour à la liste des sections', backToList)

  // Historique en base : 1ʳᵉ ligne (seed, objectif 30) + 2ᵉ ligne (changement, 40).
  const { listSectionGoals } = await import('../src/db/dexie.ts')
  const { todayISO } = await import('../src/lib/dates.ts')
  const tractions = (await db.sections.toArray()).find((s) => s.name === 'Tractions')
  const goalLines = tractions ? await listSectionGoals(tractions.id) : []
  check('base : 2 lignes d’historique (création + changement)', tractions !== undefined && goalLines.length === 2)
  check('base : 1ʳᵉ ligne inchangée (objectif ancien 30)', goalLines[0]?.goalDaily === 30)
  check(
    'base : 2ᵉ ligne = nouvel objectif (40, validFrom = aujourd’hui)',
    goalLines[1]?.goalDaily === 40 && goalLines[1]?.validFrom === todayISO(),
  )
  check('base : objectif courant de la section mis à jour (40)', tractions !== undefined && (await db.sections.get(tractions.id))?.goalDaily === 40)

  /* ---------------------------------------------------------------- */
  console.log('\n8. Courbe (M13-D) : commutateur Heatmap | Courbe + état vide')
  // Revenir à « Aujourd’hui » → ouvrir « Tractions » (dans le groupe Sport).
  const tabToday = Array.from(document.querySelectorAll('nav button[role="tab"]')).find(
    (b) => (b.textContent ?? '').trim() === "Aujourd'hui",
  )
  click(tabToday ?? null)
  const cardVisible = await waitFor(
    () =>
      Array.from(document.querySelectorAll('article')).find(
        (a) => a.querySelector('h3')?.textContent === 'Tractions',
      ) !== undefined,
  )
  check('carte « Tractions » présente (groupée)', cardVisible)
  const tractionsCard = Array.from(document.querySelectorAll('article')).find(
    (a) => a.querySelector('h3')?.textContent === 'Tractions',
  )
  const tractionsDetailBtn = tractionsCard?.querySelector(
    'button[aria-label^="Voir le détail de"]',
  )
  check('carte « Tractions » : bouton de détail présent (groupée)', tractionsDetailBtn !== null)
  click(tractionsDetailBtn)

  const chartDetail = await waitFor(() => document.querySelector('main h1')?.textContent === 'Tractions')
  check('détail « Tractions » affiché (heatmap par défaut)', chartDetail && !!document.querySelector('main [role="grid"]'))

  // Commutateur Heatmap | Courbe
  const chartTabs = () =>
    Array.from(document.querySelectorAll('main div[aria-label="Type de graphique"] button[role="tab"]'))
  const curveTab = chartTabs().find((b) => (b.textContent ?? '').trim() === 'Courbe')
  check('commutateur : bouton « Courbe » présent', curveTab !== undefined)
  click(curveTab ?? null)

  const curveShown = await waitFor(() => !!document.querySelector('main .section-chart'))
  check('courbe : heatmap remplacée par la courbe (conteneur .section-chart)', curveShown && !document.querySelector('main [role="grid"]'))
  check('courbe : choix persisté en localStorage (comptons:chart = chart)', localStorage.getItem('comptons:chart') === 'chart')

  // M17-D : 3ᵉ option « Histogramme » (mêmes données que la courbe).
  const histTab = chartTabs().find((b) => (b.textContent ?? '').trim() === 'Histogramme')
  check('M17-D : commutateur 3 options — bouton « Histogramme » présent', histTab !== undefined)
  click(histTab ?? null)
  const histShown = await waitFor(() => !!document.querySelector('main .section-chart'))
  check(
    'M17-D : « Histogramme » affiché (même conteneur, plus de grille)',
    histShown && !document.querySelector('main [role="grid"]'),
  )
  check(
    'M17-D : choix persisté (comptons:chart = histogram)',
    localStorage.getItem('comptons:chart') === 'histogram',
  )
  // Retour « Courbe » (les tests de période M15-C suivent sur la courbe).
  click(curveTab ?? null)
  await waitFor(() => !!document.querySelector('main .section-chart'))

  // M15-C : agrégation automatique selon la période — la courbe se rend
  // aussi en « Mois » (mode journalier), retour « Année » (mode hebdo).
  click(tabByName('Mois') ?? null)
  const curveMonth = await waitFor(() => !!document.querySelector('main .section-chart'))
  check('M15-C : courbe rendue en « Mois » (mode journalier)', curveMonth)
  click(tabByName('Année') ?? null)

  // Persistance : recharger la vue (retour + réouverture) → courbe conservée
  click(document.querySelector('main button[aria-label="Retour"]'))
  await waitFor(() => document.querySelector('main h1')?.textContent === 'Comptons')
  const tractionsCard2 = Array.from(document.querySelectorAll('article')).find(
    (a) => a.querySelector('h3')?.textContent === 'Tractions',
  )
  click(tractionsCard2?.querySelector('button[aria-label^="Voir le détail de"]'))
  const curvePersisted = await waitFor(() => !!document.querySelector('main .section-chart'))
  check('courbe : choix conservé à la réouverture (persistance)', curvePersisted)

  // État vide : supprimer les entrées de « Tractions » → message FR
  await db.entries.where('sectionId').equals(tractions.id).delete()
  const emptyChart = await waitFor(() => bodyText().includes('Aucune donnée sur cette période.'))
  check('état vide : « Aucune donnée sur cette période. » (FR)', emptyChart && !document.querySelector('main .section-chart'))

  // Retour à la heatmap (la grille se remonte)
  const heatmapTab = chartTabs().find((b) => (b.textContent ?? '').trim() === 'Heatmap')
  click(heatmapTab ?? null)
  const heatmapBack = await waitFor(() => !!document.querySelector('main [role="grid"]'))
  check('commutateur : retour « Heatmap » → la grille se remonte', heatmapBack)

  /* ---------------------------------------------------------------- */
  console.log('\n9. Grille hebdomadaire (M14) : Année/Tout temps = semaines, Mois = jours')
  // Revenir à « Aujourd’hui » → ouvrir « Eau » (entrées de seed).
  click(document.querySelector('main button[aria-label="Retour"]'))
  await waitFor(() => document.querySelector('main h1')?.textContent === 'Comptons')
  // M15-A : carte à 0 (Traction sans entrées depuis le scénario 8) → valeur
  // « 0 reps » en teinte discrète, plus de chaîne « Aucune entrée ».
  const zeroCard = await waitFor(() => bodyText().includes('0 reps'))
  check('M15-A : carte à 0 → « 0 » unitée (et non « Aucune entrée »)', zeroCard && !bodyText().includes('Aucune entrée'))
  const eauCard = Array.from(document.querySelectorAll('article')).find(
    (a) => a.querySelector('h3')?.textContent === 'Eau',
  )
  click(eauCard?.querySelector('button[aria-label^="Voir le détail de"]'))
  await waitFor(() => document.querySelector('main h1')?.textContent === 'Eau')

  // Période « Année » (défaut à l'ouverture) → grille hebdomadaire
  // (1 case = 1 semaine, 12 lignes Jan→Déc).
  const gridCells = () => Array.from(document.querySelectorAll('main [role="grid"] [role="gridcell"]'))
  check('année : légende hebdo affichée (≥ 1 jour objectif atteint)', bodyText().includes('≥ 1 jour objectif atteint'))
  check('année : 12 lignes de mois (Jan→Déc)', document.querySelectorAll('main [role="grid"] .hm-month').length === 12)
  check('année : cases = semaines (≤ 53, pas des jours)', gridCells().length > 0 && gridCells().length <= 53)
  // M15-B : rectangle strict 12×5 (semaines + cases vides = 60 par bloc),
  // cases vides = <span> neutres (non tapables, non focusables).
  check(
    'M15-B : rectangle 12×5, cases vides non tapables (span neutres)',
    (() => {
      const grids = Array.from(document.querySelectorAll('main [role="grid"]'))
      const empties = Array.from(document.querySelectorAll('main [role="grid"] .hm-empty'))
      return (
        grids.length > 0 &&
        grids.every((g) => g.querySelectorAll('[role="gridcell"], .hm-empty').length === 12 * 5) &&
        empties.length > 0 &&
        empties.every((e) => e.tagName === 'SPAN')
      )
    })(),
  )
  check(
    'M16-C : grilles (Mois/Année) centrées dans la carte',
    Array.from(document.querySelectorAll('main [role="grid"]')).every(
      (g) => g.parentElement?.classList.contains('mx-auto') === true,
    ),
  )

  // Tap sur la dernière semaine (semaine en cours) → encart « Semaine du … »
  // (total + 7 jours) ; re-tap = fermer.
  click(gridCells()[gridCells().length - 1] ?? null)
  const weekPanel = await waitFor(() => !!document.querySelector('main .week-selection'))
  check('année : tap semaine → encart « Semaine sélectionnée »', weekPanel && bodyText().includes('Semaine du'))
  check('année : encart semaine = 7 jours détaillés', document.querySelectorAll('main .week-selection li').length === 7)
  click(gridCells()[gridCells().length - 1] ?? null)
  const weekClosed = await waitFor(() => !document.querySelector('main .week-selection'))
  check('année : re-tap sur la semaine → encart fermé', weekClosed)

  // Bascule « Mois » → grille quotidienne verticale inchangée (sélection jour).
  const monthTab = Array.from(document.querySelectorAll('main button[role="tab"]')).find(
    (b) => (b.textContent ?? '').trim() === 'Mois',
  )
  click(monthTab ?? null)
  await waitFor(() => !bodyText().includes('≥ 1 jour objectif atteint'))
  check('mois : légende quotidienne revenue (objectif du jour atteint)', bodyText().includes('Objectif du jour atteint'))
  check('mois : plus de lignes de mois (grille quotidienne)', document.querySelectorAll('main [role="grid"] .hm-month').length === 0)
  check('mois : cases = jours (≤ 31)', gridCells().length > 0 && gridCells().length <= 31)
  click(gridCells()[0] ?? null)
  const dayPanel = await waitFor(() => bodyText().includes('Jour sélectionné'))
  check('mois : tap jour → encart « Jour sélectionné » (inchangé)', dayPanel)

  /* ---------------------------------------------------------------- */
  console.log('\n10. M15-E : logo (favicon.svg) dans « À propos »')
  // Paramètres → À propos : logo (favicon.svg, asset pré-caché) + nom + tagline.
  const tabSettings2 = Array.from(document.querySelectorAll('nav button[role="tab"]')).find(
    (b) => (b.textContent ?? '').trim() === 'Paramètres',
  )
  click(tabSettings2 ?? null)
  const aboutLogo = await waitFor(() => !!document.querySelector('main img[src="/favicon.svg"]'))
  check('M15-E : logo (favicon.svg) rendu dans « À propos »', aboutLogo)
  check('M15-E : « À propos » nom + tagline à côté du logo', bodyText().includes('Comptons'))

  /* ---------------------------------------------------------------- */
  console.log('\n11. Rattrapage (M17-G) : ajout + édition d’entrée pour une date passée')
  // Le scénario 10 nous a laissés sur « Paramètres » ; « Tractions » est
  // vide depuis le scénario 8 (entrées supprimées pour l'état vide).
  const tabToday2 = Array.from(document.querySelectorAll('nav button[role="tab"]')).find(
    (b) => (b.textContent ?? '').trim() === "Aujourd'hui",
  )
  click(tabToday2 ?? null)
  await waitFor(
    () =>
      Array.from(document.querySelectorAll('article')).find(
        (a) => a.querySelector('h3')?.textContent === 'Tractions',
      ) !== undefined,
  )
  const tractionsCard3 = Array.from(document.querySelectorAll('article')).find(
    (a) => a.querySelector('h3')?.textContent === 'Tractions',
  )
  check('rattrapage : carte « Tractions » présente', tractionsCard3 !== undefined)
  click(tractionsCard3?.querySelector('button[aria-label^="Voir le détail de"]'))
  await waitFor(() => document.querySelector('main h1')?.textContent === 'Tractions')

  const addEntryBtn = Array.from(document.querySelectorAll('main button')).find(
    (b) => (b.textContent ?? '').includes('Ajouter une entrée'),
  )
  check('rattrapage : bouton « Ajouter une entrée » présent', addEntryBtn !== undefined)
  click(addEntryBtn ?? null)

  const dateInputReady = await waitFor(() => !!document.querySelector('form input[type="date"]'))
  const dateInput = document.querySelector('form input[type="date"]')
  check('rattrapage : champ « Date » présent dans le formulaire d’ajout', dateInputReady && dateInput !== null)

  const { todayISO: todayISO2, shiftDate } = await import('../src/lib/dates.ts')
  const yesterday = shiftDate(todayISO2(), -1)
  const setNativeDate = (el: HTMLInputElement, value: string) => {
    const setter = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')!.set!
    setter.call(el, value)
    el.dispatchEvent(new win.Event('input', { bubbles: true }))
  }
  setNativeDate(dateInput as HTMLInputElement, yesterday)
  const dateHintShown = await waitFor(() => bodyText().includes('sera enregistrée au'))
  check(
    'rattrapage : hint « L’entrée sera enregistrée au … » quand la date change',
    dateHintShown,
  )

  // Valeur = 1 (défaut) + rapide +20 → 21 (le seed ne génère que 6 → 20).
  click(document.querySelector('form button[aria-label="+20"]'))
  // Le re-render du stepper doit être appliqué AVANT la soumission
  // (React 18 : un clic ne flush pas l'état au clic suivant, sans attente).
  const valueStepped = await waitFor(
    () => (document.querySelector('#value-1') as HTMLInputElement | null)?.value === '21',
  )
  check('rattrapage : valeur incrémentée à 21 (+20 sur le 1 par défaut)', valueStepped)
  const saveBtn2 = Array.from(document.querySelectorAll('form button[type="submit"]')).find(
    (b) => (b.textContent ?? '').includes('Enregistrer'),
  )
  click(saveBtn2 ?? null)

  const tractions3 = (await db.sections.toArray()).find((s) => s.name === 'Tractions')
  const entrySaved = await (async () => {
    for (let i = 0; i < 400; i++) {
      const es = await db.entries.where('sectionId').equals(tractions3.id).toArray()
      if (es.some((e) => e.date === yesterday && e.value === 21)) return true
      await new Promise((r) => setTimeout(r, 25))
    }
    return false
  })()
  check('rattrapage : entrée enregistrée pour hier (valeur 21)', entrySaved)

  // Édition : déplie l'historique → change la date de l'entrée (avant-hier).
  // useLiveQuery : le bouton « Voir l'historique » n'apparaît qu'après le
  // re-render déclenché par l'ajout (asynchrone d'avec le polling DB).
  const historyToggleReady = await waitFor(() =>
    Array.from(document.querySelectorAll('main button')).some(
      (b) => (b.textContent ?? '').trim().startsWith('Voir l’historique'),
    ),
  )
  check('rattrapage : bouton « Voir l’historique » présent', historyToggleReady)
  const historyToggle2 = Array.from(document.querySelectorAll('main button')).find(
    (b) => (b.textContent ?? '').trim().startsWith('Voir l’historique'),
  )
  click(historyToggle2 ?? null)
  await waitFor(() => !!document.querySelector('main button[aria-label="Modifier l’entrée"]'))
  click(document.querySelector('main button[aria-label="Modifier l’entrée"]'))

  const editDateReady = await waitFor(() => !!document.querySelector('form input[type="date"]'))
  const editDateInput = document.querySelector('form input[type="date"]')
  check('rattrapage : champ « Date » présent dans le formulaire d’édition', editDateReady && editDateInput !== null)
  const dayBefore = shiftDate(todayISO2(), -2)
  setNativeDate(editDateInput as HTMLInputElement, dayBefore)
  const moveHintShown = await waitFor(() => bodyText().includes('sera déplacée au'))
  check(
    'rattrapage : hint « L’entrée sera déplacée au … » à l’édition',
    moveHintShown,
  )
  const saveBtn3 = Array.from(document.querySelectorAll('form button[type="submit"]')).find(
    (b) => (b.textContent ?? '').includes('Enregistrer'),
  )
  click(saveBtn3 ?? null)

  const entryMoved = await (async () => {
    for (let i = 0; i < 400; i++) {
      const es = await db.entries.where('sectionId').equals(tractions3.id).toArray()
      if (es.length === 1 && es[0].date === dayBefore && es[0].value === 21) return true
      await new Promise((r) => setTimeout(r, 25))
    }
    return false
  })()
  check('rattrapage : entrée déplacée à avant-hier (valeur inchangée)', entryMoved)

  /* ---------------------------------------------------------------- */
  console.log('\n12. Réinitialisation (M17-F) : danger zone → confirmation 2 taps → base vierge')
  // Le scénario 11 nous a laissés dans la vue détail → retour « Paramètres ».
  const tabSettings3 = Array.from(document.querySelectorAll('nav button[role="tab"]')).find(
    (b) => (b.textContent ?? '').trim() === 'Paramètres',
  )
  click(tabSettings3 ?? null)
  const resetPage = await waitFor(() => bodyText().includes('Réinitialiser l’application'))
  const resetBtn = Array.from(document.querySelectorAll('main button')).find(
    (b) => (b.textContent ?? '').includes('Réinitialiser l’application'),
  )
  check(
    'Paramètres → Données : « Réinitialiser l’application » présent',
    resetPage && resetBtn !== undefined,
  )
  click(resetBtn ?? null)

  const resetPanelShown = await waitFor(() => bodyText().includes('Tout effacer ?'))
  check('réinitialisation : panneau de confirmation 2 taps affiché', resetPanelShown)
  const confirmReset = Array.from(document.querySelectorAll('main button')).find(
    (b) => (b.textContent ?? '').trim() === 'Oui, tout effacer',
  )
  check('réinitialisation : bouton « Oui, tout effacer » présent', confirmReset !== undefined)
  click(confirmReset ?? null)

  // Attend la fin de la transaction de réinitialisation (le clic est
  // fire-and-forget) : poll des compteurs jusqu'à ce que tout soit à 0.
  const waitDbEmpty = async (): Promise<number[]> => {
    let counts: number[] = []
    for (let i = 0; i < 400; i++) {
      counts = await Promise.all(db.tables.map((t) => t.count()))
      if (counts.every((n) => n === 0)) return counts
      await new Promise((r) => setTimeout(r, 25))
    }
    return counts
  }
  const allCounts = await waitDbEmpty()
  check(
    'réinitialisation : base vierge (toutes les tables vides)',
    allCounts.length > 0 && allCounts.every((n) => n === 0),
  )
  const settingsCleared = await waitFor(
    () => localStorage.getItem('comptons:onboarded') === null,
  )
  check('réinitialisation : réglages effacés (drapeau onboarding retiré)', settingsCleared)

  // L'app revient sur « Aujourd'hui » : l'état vide est la confirmation visible.
  const emptyAfterReset = await waitFor(() => bodyText().includes('Aucune section'))
  check(
    'après réinitialisation : état vide « Aujourd’hui » + CTA « Sections »',
    emptyAfterReset && bodyText().includes('Ouvrir « Sections »'),
  )

  /* ---------------------------------------------------------------- */
  console.log(fail === 0 ? `✅ render: OK (${pass} checks)` : `❌ ${fail} échec(s)`)
  process.exit(fail === 0 ? 0 : 1)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
