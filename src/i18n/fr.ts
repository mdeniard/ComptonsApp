/**
 * Toutes les chaînes d'interface de l'app, 100 % françaises (PLAN.md §4/§7).
 * Toute chaîne utilisateur passe par ce fichier.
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

  today: {
    title: "Aujourd'hui",
    goalLabel: 'Objectif du jour',
    goalReached: 'Objectif atteint',
    noEntryToday: 'Aucune entrée',
    add: 'Ajouter',
    form: {
      valueLabel: 'Valeur',
      durationLabel: 'Durée (minutes)',
      timeLabel: 'Horaire',
      noteLabel: 'Note (optionnel)',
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
    },
    about: {
      title: 'À propos',
      text:
        'Comptons est une application 100 % hors ligne : vos données sont stockées uniquement sur cet appareil, sans compte et sans serveur.',
    },
  },

  common: {
    add: 'Ajouter',
    cancel: 'Annuler',
    save: 'Enregistrer',
    delete: 'Supprimer',
    edit: 'Modifier',
    back: 'Retour',
    ok: 'OK',
  },
} as const

export type Strings = typeof fr
