export const mockUser = {
  name: 'Victor',
}

// IRI last-30-days history — static values for SSR determinism
const IRI_HISTORY_VALUES = [
  70.2, 70.8, 71.0, 70.5, 71.4, 72.0, 71.8, 72.5, 73.1, 72.8,
  73.6, 74.0, 73.5, 74.2, 74.8, 75.0, 74.6, 75.3, 75.9, 76.2,
  75.8, 76.4, 77.0, 76.7, 77.3, 77.9, 78.1, 77.6, 78.2, 78.0,
]

export const mockIri = {
  current: 78,
  previousWeek: 75,
  trend: +3,
  history: IRI_HISTORY_VALUES.map((iri, i) => {
    const d = new Date(2026, 4, 23 + i) // anchored date for determinism
    return {
      date: d.toLocaleDateString('es-PE', { month: 'short', day: 'numeric' }),
      iri,
    }
  }),
}

export const mockMorningBrief = {
  recoveryScore: 82,
  sleepDuration: '7h 23m',
  priority: 'Alcanzar 143g de proteína hoy',
  decision: 'Proceder con el entrenamiento de fuerza planificado',
}

export const mockIriComponents = [
  { name: 'Composición', key: 'composition', score: 72, weight: 0.20, color: 'var(--color-data-composition)' },
  { name: 'Fuerza',       key: 'strength',    score: 81, weight: 0.25, color: 'var(--color-data-strength)' },
  { name: 'Recuperación', key: 'recovery',    score: 85, weight: 0.20, color: 'var(--color-data-recovery)' },
  { name: 'Cardio',       key: 'cardio',      score: 74, weight: 0.20, color: 'var(--color-data-cardio)' },
  { name: 'Hábitos',      key: 'habits',      score: 79, weight: 0.15, color: 'var(--color-data-habits)' },
]

const WEIGHT_HISTORY = [
  79.5, 79.3, 79.4, 79.2, 79.1, 79.0, 78.9, 78.8, 79.0, 78.7,
  78.7, 78.6, 78.5, 78.8, 78.6, 78.5, 78.4, 78.6, 78.5, 78.4,
  78.5, 78.3, 78.4, 78.5, 78.3, 78.2, 78.4, 78.3, 78.5, 78.4,
]

const BODY_FAT_HISTORY = [
  19.0, 18.9, 18.9, 18.8, 18.8, 18.7, 18.7, 18.6, 18.7, 18.6,
  18.5, 18.5, 18.4, 18.5, 18.4, 18.4, 18.3, 18.4, 18.3, 18.2,
  18.3, 18.2, 18.2, 18.3, 18.2, 18.1, 18.2, 18.1, 18.2, 18.2,
]

export const mockBodyComposition = {
  weight: 78.4,
  bodyFat: 18.2,
  waist: 84,
  weightTrend: -0.3,
  bodyFatTrend: -0.4,
  waistTrend: -1,
  history: WEIGHT_HISTORY.map((weight, i) => {
    const d = new Date(2026, 4, 23 + i)
    return {
      date: d.toLocaleDateString('es-PE', { month: 'short', day: 'numeric' }),
      weight,
      bodyFat: BODY_FAT_HISTORY[i],
    }
  }),
}

export const mockNutrition = {
  calories: { target: 2400, consumed: 1820 },
  protein:  { target: 143,  consumed: 98  },
  carbs:    { target: 280,  consumed: 210 },
  fat:      { target: 80,   consumed: 67  },
}

export const mockTraining = {
  weeklyWorkouts:  { completed: 3, target: 5 },
  weeklyRunning:   { km: 12.4, targetKm: 20 },
  footballSessions:{ completed: 1, target: 2 },
  strengthProgress: [
    { lift: 'Sentadilla', current: 100, previous: 95,   unit: 'kg' },
    { lift: 'Press banca', current: 80, previous: 77.5, unit: 'kg' },
    { lift: 'Peso muerto', current: 130,previous: 125,  unit: 'kg' },
  ],
}

const SLEEP_HOURS = [7.5, 6.8, 7.2, 8.1, 6.5, 7.3, 7.8]
const RECOVERY    = [78,  71,  75,  88,  65,  80,  82]
const WEEKDAYS    = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export const mockSleepRecovery = {
  avgSleep: '7h 18m',
  avgSleepHours: 7.3,
  recoveryScore: 82,
  restingHeartRate: 54,
  hrvTrend: +3,
  history: WEEKDAYS.map((date, i) => ({
    date,
    hours: SLEEP_HOURS[i],
    recovery: RECOVERY[i],
  })),
}

export const mockWeeklyPriority = {
  focus: 'Proteína y fuerza',
  priorities: [
    {
      component: 'Composición',
      action: 'Alcanzar 143g de proteína por día',
      impact: 'high' as const,
      color: 'var(--color-data-composition)',
    },
    {
      component: 'Fuerza',
      action: 'Completar 3 sesiones de fuerza esta semana',
      impact: 'high' as const,
      color: 'var(--color-data-strength)',
    },
    {
      component: 'Cardio',
      action: 'Añadir una sesión de fútbol el jueves',
      impact: 'medium' as const,
      color: 'var(--color-data-cardio)',
    },
  ],
}
