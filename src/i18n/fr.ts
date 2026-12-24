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
    settings: 'Paramètres',
  },

  /** Accessibilité (rappel de revue M3 — à utiliser partout). */
  a11y: {
    mainNav: 'Navigation principale',
    decrement: 'Décrémenter',
    increment: 'Incrémenter',
    close: 'Fermer',
    back: 'Retour',
  },

  /** Libellés des types de section. */
  types: {
    count: 'Compteur',
    duration: 'Durée',
    quantity: 'Quantité',
  },

  /** Périodes du commutateur de la heatmap. */
  periods: {
    month: 'Mois',
    quarter: 'Trimestre',
    year: 'Année',
  },

  heatmap: {
    gridLabel: 'Historique sous forme de heatmap',
    less: 'Moins',
    more: 'Plus',
    goalReached: 'Objectif atteint',
    goalLegend: 'Objectif du jour atteint',
    total: 'Total',
    selectedDay: 'Jour sélectionné',
    noValue: 'Aucune valeur',
  },

  sectionDetail: {
    notFound: 'Section introuvable.',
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
    streakHint: 'jours d’affilée',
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

  stopwatch: {
    title: 'Chronomètre',
    start: 'Démarrer',
    pause: 'Pause',
    resume: 'Reprendre',
    stop: 'Stopper',
    reset: 'Réinitialiser',
    cancel: 'Annuler',
    hint: 'Le temps écoulé sera enregistré comme une entrée (secondes exactes).',
  },

  history: {
    title: 'Historique',
    empty: 'Aucune entrée pour cette section.',
    today: "Aujourd'hui",
    yesterday: 'Hier',
    noTime: '—',
    addEntry: 'Ajouter une entrée',
    edit: 'Modifier l’entrée',
    delete: 'Supprimer l’entrée',
    deleteConfirm: 'Confirmer ?',
    editForm: {
      valueLabel: 'Valeur',
      minutes: 'min',
      seconds: 's',
    },
  },

  today: {
    title: "Aujourd'hui",
    goalLabel: 'Objectif du jour',
    goalReached: 'Objectif atteint',
    noEntryToday: 'Aucune entrée',
    add: 'Ajouter',
    viewDetail: 'Voir le détail de',
    form: {
      valueLabel: 'Valeur',
      durationLabel: 'Durée (minutes)',
      timeLabel: 'Horaire',
      noteLabel: 'Note (optionnel)',
      quickValues: 'Valeurs rapides',
    },
    loading: 'Chargement…',
    noSections: {
      title: 'Aucune section',
      text: 'Créez votre première section pour commencer à suivre (tractions, gainage, calories…).',
      cta: 'Ouvrir les paramètres',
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
    },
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
    goalsLabel: 'Objectifs',
    goalDaily: 'Par jour',
    goalWeekly: 'Par semaine',
    goalMonthly: 'Par mois',
    goalNoGoal: 'Laisser vide pour ne pas fixer d’objectif.',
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
  },
} as const

export type Strings = typeof fr
