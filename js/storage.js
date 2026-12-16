/**
 * Datenhaltung. Die App spricht ausschließlich über diese Schnittstelle mit dem Speicher.
 *
 * Standard: LocalStorageAdapter (rein lokal, keine Cloud).
 * Für eine spätere Mehrgeräte-Synchronisation kann ein Adapter mit derselben
 * Schnittstelle ({ load(): object|null, save(data): void }) eingesetzt werden,
 * z. B. ein RemoteAdapter, der gegen einen eigenen kleinen Server synchronisiert (siehe README).
 */
import { DEFAULT_SETTINGS, FLOW_IDS, MOOD_IDS, SYMPTOM_IDS, ENERGY_IDS, ACTIVITY_IDS, SLEEP_IDS, WATER_MAX } from './constants.js';
import { isValidKey } from './dates.js';

export const SCHEMA_VERSION = 1;
const STORAGE_KEY = 'periodTracker.v1';

export class LocalStorageAdapter {
  constructor(key = STORAGE_KEY) {
    this.key = key;
  }
  load() {
    const raw = localStorage.getItem(this.key);
    return raw ? JSON.parse(raw) : null;
  }
  save(data) {
    localStorage.setItem(this.key, JSON.stringify(data));
  }
}

/** Leerer Tageseintrag */
export function emptyDay() {
  return { flow: null, pain: 0, symptoms: [], moods: [], energy: null, activities: [], water: 0, sleep: null, note: '' };
}

export function isDayEmpty(d) {
  return (
    !d ||
    (!d.flow && !d.pain && !d.symptoms.length && !d.moods.length && !d.energy &&
      !d.activities.length && !d.water && !d.sleep && !d.note.trim())
  );
}

/** Bringt einen (evtl. importierten oder alten) Tageseintrag in eine gültige Form. */
function normalizeDay(d) {
  const day = emptyDay();
  if (!d || typeof d !== 'object') return day;
  if (FLOW_IDS.includes(d.flow)) day.flow = d.flow;
  if (Number.isInteger(d.pain) && d.pain >= 0 && d.pain <= 3) day.pain = d.pain;
  if (Array.isArray(d.symptoms)) day.symptoms = [...new Set(d.symptoms.filter((s) => SYMPTOM_IDS.includes(s)))];
  if (Array.isArray(d.moods)) day.moods = [...new Set(d.moods.filter((m) => MOOD_IDS.includes(m)))];
  if (ENERGY_IDS.includes(d.energy)) day.energy = d.energy;
  if (Array.isArray(d.activities)) day.activities = [...new Set(d.activities.filter((a) => ACTIVITY_IDS.includes(a)))];
  if (Number.isInteger(d.water) && d.water >= 0 && d.water <= WATER_MAX) day.water = d.water;
  if (SLEEP_IDS.includes(d.sleep)) day.sleep = d.sleep;
  if (typeof d.note === 'string') day.note = d.note.slice(0, 2000);
  return day;
}

/** Validiert und bereinigt einen kompletten Datenbestand (auch für Import). */
export function normalizeData(input) {
  const data = { version: SCHEMA_VERSION, days: {}, settings: { ...DEFAULT_SETTINGS } };
  if (!input || typeof input !== 'object') return data;
  // Hier könnten künftig Migrationen ablaufen: if (input.version < 2) { ... }
  if (input.days && typeof input.days === 'object') {
    for (const [key, value] of Object.entries(input.days)) {
      if (!isValidKey(key)) continue;
      const day = normalizeDay(value);
      if (!isDayEmpty(day)) data.days[key] = day;
    }
  }
  if (input.settings && typeof input.settings === 'object') {
    const s = input.settings;
    for (const flag of ['showPredictions', 'showFertile']) {
      if (typeof s[flag] === 'boolean') data.settings[flag] = s[flag];
    }
    const intIn = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
    if (intIn(s.defaultCycleLength, 15, 60)) data.settings.defaultCycleLength = s.defaultCycleLength;
    if (intIn(s.defaultPeriodLength, 1, 14)) data.settings.defaultPeriodLength = s.defaultPeriodLength;
    if (intIn(s.lutealPhaseLength, 8, 20)) data.settings.lutealPhaseLength = s.lutealPhaseLength;
  }
  return data;
}

/**
 * Kleiner Store mit Change-Listenern. Jede Änderung wird sofort persistiert.
 */
export function createStore(adapter = new LocalStorageAdapter()) {
  let data;
  let storageError = null;
  try {
    data = normalizeData(adapter.load());
  } catch (err) {
    storageError = err;
    data = normalizeData(null);
  }
  const listeners = new Set();

  function persist() {
    try {
      adapter.save(data);
      storageError = null;
    } catch (err) {
      storageError = err;
    }
    listeners.forEach((fn) => fn(data));
  }

  return {
    get data() {
      return data;
    },
    get storageError() {
      return storageError;
    },
    getDay(key) {
      return data.days[key] ? structuredClone(data.days[key]) : emptyDay();
    },
    setDay(key, day) {
      const clean = normalizeDay(day);
      if (isDayEmpty(clean)) delete data.days[key];
      else data.days[key] = clean;
      persist();
    },
    updateSettings(patch) {
      data = normalizeData({ ...data, settings: { ...data.settings, ...patch } });
      persist();
    },
    exportJSON() {
      return JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2);
    },
    importJSON(text) {
      const parsed = JSON.parse(text); // wirft bei ungültigem JSON
      if (!parsed || typeof parsed !== 'object' || !parsed.days) throw new Error('Keine gültige Sicherungsdatei.');
      data = normalizeData(parsed);
      persist();
      return Object.keys(data.days).length;
    },
    clearAll() {
      data = normalizeData(null);
      persist();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
