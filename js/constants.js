/** Fachliche Definitionen: Blutungsstärken, Symptome, Stimmungen, Standardwerte. */

export const FLOW_LEVELS = [
  { id: 'light', label: 'Leicht', drops: 1 },
  { id: 'medium', label: 'Mittel', drops: 2 },
  { id: 'heavy', label: 'Stark', drops: 3 },
];
export const FLOW_IDS = FLOW_LEVELS.map((f) => f.id);

export const PAIN_LEVELS = [
  { id: 0, label: 'Keine' },
  { id: 1, label: 'Leicht' },
  { id: 2, label: 'Mittel' },
  { id: 3, label: 'Stark' },
];

export const MOODS = [
  { id: 'good', label: 'Gut', icon: '😊' },
  { id: 'calm', label: 'Ausgeglichen', icon: '😌' },
  { id: 'tired', label: 'Müde', icon: '😴' },
  { id: 'irritable', label: 'Gereizt', icon: '😤' },
  { id: 'sad', label: 'Traurig', icon: '😢' },
  { id: 'anxious', label: 'Ängstlich', icon: '😟' },
  { id: 'sensitive', label: 'Sensibel', icon: '🥺' },
  { id: 'loving', label: 'Liebevoll', icon: '🥰' },
  { id: 'motivated', label: 'Motiviert', icon: '✨' },
  { id: 'creative', label: 'Kreativ', icon: '🎨' },
];
export const MOOD_IDS = MOODS.map((m) => m.id);

export const OTHER_SYMPTOMS = [
  { id: 'headache', label: 'Kopfschmerzen', icon: '🤕' },
  { id: 'backache', label: 'Rückenschmerzen', icon: '🦴' },
  { id: 'bloating', label: 'Blähbauch', icon: '🎈' },
  { id: 'tender', label: 'Brustspannen', icon: '💢' },
  { id: 'acne', label: 'Hautunreinheiten', icon: '🔴' },
  { id: 'nausea', label: 'Übelkeit', icon: '🤢' },
  { id: 'cravings', label: 'Heißhunger', icon: '🍫' },
];
export const SYMPTOM_IDS = OTHER_SYMPTOMS.map((s) => s.id);

export const ENERGY_LEVELS = [
  { id: 'low', label: 'Niedrig', icon: '🪫' },
  { id: 'medium', label: 'Mittel', icon: '🔋' },
  { id: 'high', label: 'Hoch', icon: '⚡' },
];
export const ENERGY_IDS = ENERGY_LEVELS.map((e) => e.id);

export const MOVEMENT = [
  { id: 'gym', label: 'Gym', icon: '🏋️‍♀️' },
  { id: 'yoga', label: 'Yoga', icon: '🧘‍♀️' },
  { id: 'pilates', label: 'Pilates', icon: '🤸‍♀️' },
  { id: 'running', label: 'Laufen', icon: '🏃‍♀️' },
  { id: 'walk', label: 'Spaziergang', icon: '🚶‍♀️' },
  { id: 'dance', label: 'Tanzen', icon: '💃' },
  { id: 'swim', label: 'Schwimmen', icon: '🏊‍♀️' },
  { id: 'cycling', label: 'Radfahren', icon: '🚴‍♀️' },
  { id: 'stretching', label: 'Stretching', icon: '🙆‍♀️' },
  { id: 'rest', label: 'Ruhetag', icon: '☁️' },
];

export const SELFCARE = [
  { id: 'meditation', label: 'Meditation', icon: '🪷' },
  { id: 'journaling', label: 'Journaling', icon: '📓' },
  { id: 'skincare', label: 'Skincare', icon: '🧴' },
  { id: 'bath', label: 'Bad', icon: '🛁' },
  { id: 'nature', label: 'Natur', icon: '🌿' },
  { id: 'reading', label: 'Lesen', icon: '📖' },
  { id: 'friends', label: 'Freundinnen', icon: '👯‍♀️' },
];
export const ACTIVITY_IDS = [...MOVEMENT, ...SELFCARE].map((a) => a.id);

export const SLEEP_LEVELS = [
  { id: 'bad', label: 'Unruhig', icon: '😵‍💫' },
  { id: 'ok', label: 'Okay', icon: '🙂' },
  { id: 'good', label: 'Erholsam', icon: '😴' },
];
export const SLEEP_IDS = SLEEP_LEVELS.map((s) => s.id);

export const WATER_GOAL = 8; // Gläser pro Tag
export const WATER_MAX = 12;

/**
 * Zyklusphasen als "innere Jahreszeiten". Texte sind bewusst sanft formuliert –
 * jeder Körper ist anders, das sind Anregungen, keine Regeln.
 */
export const PHASES = {
  menstruation: {
    season: 'Innerer Winter',
    name: 'Menstruation',
    icon: '🌙',
    text: 'Zeit für Rückzug und Ruhe. Dein Körper leistet gerade viel – sei sanft zu dir.',
    movement: 'Sanftes Yoga, Spaziergänge, Wärme & ganz viel Ruhe.',
    affirmations: [
      'Ich darf ruhen, ohne mir Ruhe verdienen zu müssen.',
      'Mein Körper ist weise, und ich höre ihm zu.',
      'Ich lasse los, was ich nicht mehr brauche.',
      'Ich bin sanft mit mir selbst.',
    ],
  },
  follicular: {
    season: 'Innerer Frühling',
    name: 'Follikelphase',
    icon: '🌱',
    text: 'Deine Energie steigt langsam an. Eine schöne Zeit für Neuanfänge, Ideen und Pläne.',
    movement: 'Cardio, Tanzen, Neues ausprobieren.',
    affirmations: [
      'Ich bin offen für alles Schöne, das zu mir kommt.',
      'Jeder Tag ist ein neuer Anfang.',
      'Meine Ideen dürfen wachsen und blühen.',
      'Ich vertraue meinem Weg.',
    ],
  },
  ovulation: {
    season: 'Innerer Sommer',
    name: 'Eisprung',
    icon: '☀️',
    text: 'Viele fühlen sich jetzt besonders strahlend, kommunikativ und selbstbewusst.',
    movement: 'Krafttraining, Gym-Power, intensive Workouts.',
    affirmations: [
      'Ich strahle von innen heraus.',
      'Ich bin genau richtig, so wie ich bin.',
      'Ich ziehe Liebe und Fülle an.',
      'Ich nehme Raum ein – mit Leichtigkeit.',
    ],
  },
  luteal: {
    season: 'Innerer Herbst',
    name: 'Lutealphase',
    icon: '🍂',
    text: 'Zeit, nach innen zu schauen. Erledige Dinge in Ruhe und gönn dir bewusst Pausen.',
    movement: 'Pilates, moderates Training, Stretching.',
    affirmations: [
      'Ich nehme meine Gefühle liebevoll an.',
      'Ich setze Grenzen mit Leichtigkeit.',
      'Ich bin genug – heute und immer.',
      'Ich darf langsamer werden.',
    ],
  },
};
export const PHASE_ORDER = ['menstruation', 'follicular', 'ovulation', 'luteal'];

export const DEFAULT_SETTINGS = {
  showPredictions: true,
  showFertile: true,
  defaultCycleLength: 28, // genutzt, solange noch keine Zyklen erfasst sind
  defaultPeriodLength: 5,
  lutealPhaseLength: 14, // Tage zwischen Eisprung und nächster Periode
};

/** Parameter der Zyklusberechnung. */
export const CYCLE_CONFIG = {
  maxCyclesForAverage: 6, // die letzten 3–6 Zyklen fließen ein
  minPlausibleCycle: 15, // kürzere/längere Zyklen gelten als Erfassungslücke
  maxPlausibleCycle: 60,
  maxGapInPeriod: 1, // ein einzelner Tag ohne Eintrag unterbricht die Periode nicht
  predictedCyclesAhead: 3, // so viele zukünftige Zyklen werden im Kalender gezeigt
};
