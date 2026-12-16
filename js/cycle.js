/**
 * Zykluslogik – reine Funktionen ohne DOM- oder Storage-Zugriff.
 * Eingabe ist immer das `days`-Objekt ({ "YYYY-MM-DD": { flow, ... } }),
 * Ausgabe sind einfache Datenstrukturen. Dadurch ist alles isoliert testbar.
 */
import { addDays, diffDays, keyToDayNumber } from './dates.js';
import { CYCLE_CONFIG, DEFAULT_SETTINGS } from './constants.js';

/**
 * Fasst Tage mit Blutung zu Perioden zusammen.
 * Einzelne Lücken (≤ maxGapInPeriod Tage) unterbrechen eine Periode nicht.
 * @returns {{start: string, end: string, length: number}[]} chronologisch sortiert
 */
export function findPeriods(days, config = CYCLE_CONFIG) {
  const flowKeys = Object.keys(days)
    .filter((k) => days[k] && days[k].flow)
    .sort();

  const periods = [];
  for (const key of flowKeys) {
    const last = periods[periods.length - 1];
    if (last && diffDays(last.end, key) <= config.maxGapInPeriod + 1) {
      last.end = key;
    } else {
      periods.push({ start: key, end: key });
    }
  }
  return periods.map((p) => ({ ...p, length: diffDays(p.start, p.end) + 1 }));
}

/**
 * Bildet abgeschlossene Zyklen: von einem Periodenstart bis zum Tag vor dem nächsten.
 * @returns {{start, end, length, periodLength, plausible}[]}
 */
export function buildCycles(periods, config = CYCLE_CONFIG) {
  const cycles = [];
  for (let i = 0; i < periods.length - 1; i++) {
    const length = diffDays(periods[i].start, periods[i + 1].start);
    cycles.push({
      start: periods[i].start,
      end: addDays(periods[i + 1].start, -1),
      length,
      periodLength: periods[i].length,
      plausible: length >= config.minPlausibleCycle && length <= config.maxPlausibleCycle,
    });
  }
  return cycles;
}

const mean = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;

/**
 * Kennzahlen aus den erfassten Daten.
 * Durchschnitte basieren auf den letzten (bis zu) 6 plausiblen Zyklen.
 */
export function computeStats(days, today, settings = DEFAULT_SETTINGS, config = CYCLE_CONFIG) {
  const periods = findPeriods(days, config);
  const cycles = buildCycles(periods, config);
  const recent = cycles.filter((c) => c.plausible).slice(-config.maxCyclesForAverage);

  const lastPeriod = periods[periods.length - 1] ?? null;
  // Eine Periode gilt als "laufend", wenn ihr letzter Tag höchstens gestern war.
  const ongoing = !!lastPeriod && diffDays(lastPeriod.end, today) <= 1 && diffDays(lastPeriod.start, today) >= 0;
  const finishedPeriods = ongoing ? periods.slice(0, -1) : periods;
  const recentPeriods = finishedPeriods.slice(-config.maxCyclesForAverage);

  const avgCycleLength = recent.length ? mean(recent.map((c) => c.length)) : null;
  const avgPeriodLength = recentPeriods.length ? mean(recentPeriods.map((p) => p.length)) : null;

  return {
    periods,
    cycles,
    cyclesUsed: recent.length,
    avgCycleLength,
    avgPeriodLength,
    minCycleLength: recent.length ? Math.min(...recent.map((c) => c.length)) : null,
    maxCycleLength: recent.length ? Math.max(...recent.map((c) => c.length)) : null,
    lastPeriod,
    periodOngoing: ongoing,
    currentCycleDay: lastPeriod && diffDays(lastPeriod.start, today) >= 0 ? diffDays(lastPeriod.start, today) + 1 : null,
  };
}

/**
 * Vorhersage für nächsten Periodenstart und fruchtbare Tage.
 * Der Eisprung wird `lutealPhaseLength` Tage vor der nächsten Periode geschätzt,
 * das fruchtbare Fenster umfasst die 5 Tage davor, den Eisprungtag und den Tag danach.
 * @returns {null | object} null, wenn noch keine Periode erfasst ist
 */
export function predict(stats, today, settings = DEFAULT_SETTINGS, config = CYCLE_CONFIG) {
  if (!stats.lastPeriod) return null;

  const usesDefaults = stats.avgCycleLength == null;
  const cycleLength = Math.round(stats.avgCycleLength ?? settings.defaultCycleLength);
  const periodLength = Math.max(1, Math.round(stats.avgPeriodLength ?? settings.defaultPeriodLength));
  const luteal = settings.lutealPhaseLength;

  const nextStart = addDays(stats.lastPeriod.start, cycleLength);
  const daysUntil = diffDays(today, nextStart);
  const overdueDays = daysUntil < 0 ? -daysUntil : 0;

  // Zukünftige Perioden (bei Verspätung wird der überfällige Termin nicht mehr eingezeichnet).
  const futurePeriods = [];
  const fertileWindows = [];
  let prevEnd = stats.lastPeriod.end;
  for (let k = 0; k < config.predictedCyclesAhead; k++) {
    const start = addDays(nextStart, k * cycleLength);
    const end = addDays(start, periodLength - 1);

    const ovulation = addDays(start, -luteal);
    let fertileStart = addDays(ovulation, -5);
    const fertileEnd = addDays(ovulation, 1);
    // Fenster nicht mit der vorherigen Periode überlappen lassen
    if (diffDays(prevEnd, fertileStart) <= 0) fertileStart = addDays(prevEnd, 1);
    if (diffDays(fertileStart, fertileEnd) >= 0) {
      fertileWindows.push({ start: fertileStart, end: fertileEnd, ovulation });
    }
    if (!(overdueDays > 0 && k === 0)) futurePeriods.push({ start, end });
    prevEnd = end;
  }

  const currentFertile = fertileWindows.find((w) => diffDays(today, w.end) >= 0) ?? null;

  return {
    usesDefaults,
    cycleLength,
    periodLength,
    nextStart,
    daysUntil,
    overdueDays,
    futurePeriods,
    fertileWindows,
    nextFertileWindow: currentFertile,
    isFertileToday: !!currentFertile && diffDays(currentFertile.start, today) >= 0,
  };
}

/**
 * Wandelt eine Vorhersage in eine Map für den Kalender um:
 * key -> { predictedPeriod?: true, fertile?: true, ovulation?: true }
 */
export function predictionDayMap(prediction) {
  const map = new Map();
  if (!prediction) return map;
  const mark = (key, flag) => map.set(key, { ...(map.get(key) ?? {}), [flag]: true });
  const each = (start, end, fn) => {
    for (let n = keyToDayNumber(start); n <= keyToDayNumber(end); n++) fn(addDays(start, n - keyToDayNumber(start)));
  };
  for (const p of prediction.futurePeriods) each(p.start, p.end, (k) => mark(k, 'predictedPeriod'));
  for (const w of prediction.fertileWindows) {
    each(w.start, w.end, (k) => mark(k, 'fertile'));
    mark(w.ovulation, 'ovulation');
  }
  return map;
}

/**
 * Aktuelle Zyklusphase ("innere Jahreszeit") für einen Tag.
 * menstruation: Periode läuft bzw. erste Ø-Periodentage
 * ovulation:    2 Tage vor bis 1 Tag nach dem geschätzten Eisprung
 * follicular:   dazwischen davor, luteal: danach
 * @returns {null | {id: string, cycleDay: number, cycleLength: number}}
 */
export function getPhase(stats, prediction, today, settings = DEFAULT_SETTINGS) {
  if (!stats.lastPeriod || !prediction || stats.currentCycleDay == null) return null;
  const day = stats.currentCycleDay;
  const ovulationDay = Math.max(prediction.cycleLength - settings.lutealPhaseLength, prediction.periodLength + 2);
  let id;
  if (stats.periodOngoing || day <= prediction.periodLength) id = 'menstruation';
  else if (day >= ovulationDay - 2 && day <= ovulationDay + 1) id = 'ovulation';
  else if (day < ovulationDay) id = 'follicular';
  else id = 'luteal';
  return { id, cycleDay: day, cycleLength: prediction.cycleLength, ovulationDay };
}
