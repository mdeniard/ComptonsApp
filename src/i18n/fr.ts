/**
 * Toutes les chaînes d'interface de l'app, 100 % françaises (PLAN.md §4/§7).
 * Toute chaîne utilisateur (y compris les aria-labels) passe par ce fichier.
 */
export const fr = {
  app: {
    name: 'Comptons',
    tagline: 'Suivi de comptages, 100 % hors ligne',
  },

  tabs: {
    today: "Aujourd'hui",
    sections: 'Sections',
    settings: 'Paramètres',
  },

  /** Accessibilité (rappel de revue M3 — à utiliser partout). */
  a11y: {
    mainNav: 'Navigation principale',
    decrement: 'Décrémenter',
    increment: 'Incrémenter',
    close: 'Fermer',
    back: 'Retour',
    goalReached: 'Objectif atteint',
  },

  /** Libellés des types de section. */
  types: {
    count: 'Compteur',
    duration: 'Durée',
    quantity: 'Quantité',
  },

  /** Périodes du commutateur de la heatmap (M13-A : Trimestre retiré). */
  periods: {
    month: 'Mois',
    year: 'Année',
    /** M12-B : stats all time, heatmap adaptative (plafonnée à 3 ans). */
    all: 'Tout temps',
  },

  heatmap: {
    gridLabel: 'Historique sous forme de heatmap',
    /** M13-B : entête des 7 colonnes de la grille verticale (Lun → Dim). */
    days: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
    less: 'Moins',
    more: 'Plus',
    goalReached: 'Objectif atteint',
    goalLegend: 'Objectif du jour atteint',
    total: 'Total',
    selectedDay: 'Jour sélectionné',
    noValue: 'Aucune valeur',
    /** M14 : grille hebdomadaire (périodes « Année » / « Tout temps »). */
    weekOf: 'Semaine du',
    selectedWeek: 'Semaine sélectionnée',
    weekGoalLegend: '≥ 1 jour objectif atteint',
  },

  /** M13-D : courbe de progression (alternative à la heatmap). */
  chart: {
    /** Commutateur de type de graphique (choix persisté). */
    typeLabel: 'Type de graphique',
    heatmap: 'Heatmap',
    curve: 'Courbe',
    /** M17-D : 3ᵉ type de graphique (barres, mêmes données que la courbe). */
    histogram: 'Histogramme',
    empty: 'Aucune donnée sur cette période.',
    /** Tooltip. */
    total: 'Total',
    goal: 'Objectif',
    /** M15-C : tooltip en mode hebdo (Année / Tout temps). */
    weekGoal: 'Objectif / semaine',
  },

  sectionDetail: {
    notFound: 'Section introuvable.',
  },

  /** Écran d'erreur global (M12-A ErrorBoundary — jamais d'écran noir). */
  error: {
    title: 'Oups…',
    text: 'Une erreur inattendue s’est produite.',
    retry: 'Réessayer',
  },

  /** Statistiques de la période visible (détail section, M8). */
  stats: {
    title: 'Statistiques',
    total: 'Total',
    average: 'Moyenne',
    averageHint: 'par jour actif',
    record: 'Record',
    recordHint: 'meilleur jour',
    streak: 'Série en cours',
    streakValue: (n: number) => (n === 1 ? '1 jour' : `${n} jours`),
    streakHint: 'd’affilée',
  },

  /** Jauges d’objectifs jour / semaine / mois (détail section, M8). */
  goals: {
    title: 'Objectifs',
    day: 'Jour',
    week: 'Semaine',
    month: 'Mois',
    none: 'Aucun objectif défini pour cette section.',
    reached: 'Atteint',
  },

  /** Accueil au 1er lancement (M11 « Onboarding / first-run »). */
  onboarding: {
    title: 'Bienvenue dans Comptons',
    subtitle: 'Suivez n’importe quoi : comptages, durées, quantités.',
    featureSections: 'Vos sections',
    featureSectionsText: 'Créez un compteur pour tractions, gainage, eau, calories…',
    featureProgress: 'Vos progrès',
    featureProgressText: 'Heatmap, statistiques et objectifs par jour, semaine et mois.',
    featurePrivate: 'Vos données',
    featurePrivateText: '100 % stockées sur cet appareil : privé, hors ligne, sans compte.',
    cta: 'Commencer à compter',
  },

  /** Apparence / dark mode (M11). */
  appearance: {
    title: 'Apparence',
    label: 'Thème',
    system: 'Système',
    light: 'Clair',
    dark: 'Sombre',
    hint: 'Le thème « Système » suit celui de votre appareil.',
  },

  /** PWA : suggestion d'installation + hors ligne (M10). */
  pwa: {
    installTitle: 'Installer Comptons',
    installText: 'Ajoutez l’app à votre écran d’accueil : plein écran, plus rapide, 100 % hors ligne.',
    install: 'Installer',
    dismiss: 'Masquer cette suggestion',
    iosStep1: 'Appuyez sur le bouton Partager',
    iosStep2: 'puis sur « Sur l’écran d’accueil ».',
    offline: 'Hors ligne — vos données restent sur cet appareil.',
  },

  /** Données : export / import (paramètres, M9). */
  data: {
    title: 'Données',
    exportJson: 'Exporter le backup (JSON)',
    exportCsv: 'Exporter les entrées (CSV)',
    exportHint:
      'Le backup JSON contient sections + entrées. Le CSV s’ouvre dans Excel ou Numbers (une ligne par entrée).',
    importBtn: 'Importer un backup (JSON)',
    importReview: 'Importer ce backup ?',
    /** M12-C : groupes dans le résumé d'import / l'aperçu du backup. */
    groupsCount: (n: number) => (n === 1 ? '1 groupe' : `${n} groupes`),
    sectionsCount: (n: number) => (n === 1 ? '1 section' : `${n} sections`),
    entriesCount: (n: number) => (n === 1 ? '1 entrée' : `${n} entrées`),
    exportedAt: 'Exporté le',
    modeLabel: 'Mode d’import',
    modeMerge: 'Fusionner',
    modeMergeHint: 'Conserve les données actuelles : celles du backup sont ajoutées ou mises à jour.',
    modeReplace: 'Remplacer',
    modeReplaceHint: 'Efface toutes les données actuelles, puis restaure celles du backup.',
    replaceWarning: 'Attention : les données actuelles seront définitivement effacées.',
    importConfirm: 'Confirmer l’import',
    importSuccess: (what: string) => `Import réussi : ${what}.`,
    importFailed: 'L’import a échoué. Aucune donnée n’a été modifiée.',
    fileReadError: 'Impossible de lire ce fichier.',
    resetBtn: 'Réinitialiser l’application',
    resetHint:
      'Efface définitivement toutes les données locales (sections, entrées, groupes, objectifs) et les réglages, comme au premier lancement.',
    resetConfirmTitle: 'Tout effacer ?',
    resetConfirmText:
      'Cette action est définitive : toutes les données locales et les réglages seront supprimés. Pensez à exporter un backup au préalable.',
    resetConfirmBtn: 'Oui, tout effacer',
    resetDone: 'Application réinitialisée — l’écran d’accueil se réaffichera au prochain chargement.',
  },

  stopwatch: {
    title: 'Chronomètre',
    start: 'Démarrer',
    pause: 'Pause',
    resume: 'Reprendre',
    stop: 'Stopper',
    cancel: 'Annuler',
    cancelConfirm: 'Confirmer ?',
    hint: 'Le temps écoulé sera enregistré comme une entrée (secondes exactes).',
    inProgress: 'Chrono en cours',
    paused: 'en pause',
    otherRunning: (name: string) => `Un chronomètre est déjà en cours pour « ${name} ».`,
    view: 'Voir ce chrono',
  },

  history: {
    title: 'Historique',
    empty: 'Aucune entrée pour cette section.',
    /** M13-A : historique replié par défaut. */
    show: 'Voir l’historique',
    showCount: (n: number) =>
      n === 1 ? 'Voir l’historique (1 entrée)' : `Voir l’historique (${n} entrées)`,
    hide: 'Masquer l’historique',
    today: "Aujourd'hui",
    yesterday: 'Hier',
    noTime: '—',
    addEntry: 'Ajouter une entrée',
    edit: 'Modifier l’entrée',
    delete: 'Supprimer l’entrée',
    deleteConfirm: 'Confirmer ?',
    loadMore: 'Charger plus',
    loadMoreCount: (n: number) => (n === 1 ? '1 entrée plus ancienne' : `${n} entrées plus anciennes`),
    editForm: {
      valueLabel: 'Valeur',
      minutes: 'min',
      seconds: 's',
      minutesLabel: 'Durée en minutes',
      secondsLabel: 'Durée en secondes',
      /** M17-G : l'entrée peut être déplacée vers une autre date (passée). */
      dateLabel: 'Date',
      dateHint: (d: string) => `L’entrée sera déplacée au ${d}.`,
    },
  },

  today: {
    title: "Aujourd'hui",
    goalLabel: 'Objectif du jour',
    goalReached: 'Objectif atteint',
    add: 'Ajouter',
    viewDetail: 'Voir le détail de',
    form: {
      valueLabel: 'Valeur',
      durationLabel: 'Durée (minutes)',
      timeLabel: 'Horaire',
      noteLabel: 'Note (optionnel)',
      quickValues: 'Valeurs rapides',
      /** M17-G : rattrapage — l'entrée peut être ajoutée pour une date passée. */
      dateLabel: 'Date',
      dateHint: (d: string) => `L’entrée sera enregistrée au ${d}.`,
    },
    loading: 'Chargement…',
    noSections: {
      title: 'Aucune section',
      text: 'Créez votre première section pour commencer à suivre (tractions, gainage, calories…).',
      cta: 'Ouvrir « Sections »',
    },
  },

  settings: {
    title: 'Paramètres',
    sections: {
      title: 'Sections',
      empty: 'Aucune section pour l’instant.',
      add: 'Nouvelle section',
      archived: 'Archivée',
      activeCount: (n: number) => (n === 1 ? '1 section active' : `${n} sections actives`),
      moveUp: 'Monter la section',
      moveDown: 'Descendre la section',
      editHint: 'Toucher une section pour la modifier',
    },
    about: {
      title: 'À propos',
      text:
        'Comptons est une application 100 % hors ligne : vos données sont stockées uniquement sur cet appareil, sans compte et sans serveur.',
      /** M17-H : ouverture du projet (repo GitHub + licence Apache-2.0). */
      openSource: 'Open source (Apache-2.0)',
      repoUrl: 'https://github.com/mdeniard/CountingApp',
    },
  },

  /** Groupes de sections (M12-C — regroupement visuel dans « Aujourd'hui »). */
  groups: {
    title: 'Groupes',
    empty: 'Aucun groupe pour l’instant.',
    add: 'Nouveau groupe',
    name: 'Nom',
    namePlaceholder: 'Ex. : Sport, Alimentation, Habitudes…',
    nameRequired: 'Le nom est obligatoire.',
    icon: 'Icône',
    delete: 'Supprimer le groupe',
    deleteConfirm: (n: number) =>
      `Confirmer la suppression ? ${n} section(s) resteront sans groupe.`,
    moveUp: 'Monter le groupe',
    moveDown: 'Descendre le groupe',
  },

  sectionForm: {
    createTitle: 'Nouvelle section',
    editTitle: 'Modifier la section',
    nameLabel: 'Nom',
    namePlaceholder: 'Ex. : Tractions, Gainage, Calories…',
    nameRequired: 'Le nom est obligatoire.',
    typeLabel: 'Type',
    unitLabel: 'Unité',
    unitPlaceholder: 'Ex. : reps, min, kcal, L…',
    iconLabel: 'Icône',
    colorLabel: 'Couleur',
    /** M12-C : affectation d'une section à un groupe. */
    group: 'Groupe',
    groupNone: 'Sans groupe',
    goalsLabel: 'Objectifs',
    goalDaily: 'Par jour',
    goalWeekly: 'Par semaine',
    goalMonthly: 'Par mois',
    goalNoGoal: 'Laisser vide pour ne pas fixer d’objectif.',
    /** M13-C : après un changement d'objectif — l'historique des repères. */
    goalChangedHint:
      'Le nouvel objectif s’applique à partir d’aujourd’hui. Les jours antérieurs conservent l’objectif de l’époque.',
    goalUnitMin: 'min',
    archivedLabel: 'Archiver cette section',
    archivedHint: 'Une section archivée n’apparaît plus dans « Aujourd’hui », mais conserve ses données.',
    typeChangeWarning:
      'Changer le type ne convertit pas les entrées existantes : les valeurs déjà saisies seront réinterprétées.',
    delete: 'Supprimer la section',
    deleteConfirm: (entryCount: number) =>
      `Confirmer la suppression ? ${entryCount} entrée(s) seront définitivement supprimée(s).`,
  },

  common: {
    add: 'Ajouter',
    cancel: 'Annuler',
    save: 'Enregistrer',
    create: 'Créer',
    delete: 'Supprimer',
    edit: 'Modifier',
    back: 'Retour',
    ok: 'OK',
    close: 'Fermer',
  },
} as const

export type Strings = typeof fr
