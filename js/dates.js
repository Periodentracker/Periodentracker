/**
 * Datums-Hilfsfunktionen.
 * Alle Tage werden als lokale ISO-Schlüssel "YYYY-MM-DD" behandelt.
 * Für Arithmetik werden sie in ganzzahlige "Tagesnummern" (Tage seit 1970-01-01, UTC)
 * umgerechnet – so gibt es keine Probleme mit Sommer-/Winterzeit.
 */

const MS_PER_DAY = 86_400_000;

export function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayKey() {
  return toKey(new Date());
}

export function keyToDayNumber(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

export function dayNumberToKey(n) {
  const date = new Date(n * MS_PER_DAY);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(key, days) {
  return dayNumberToKey(keyToDayNumber(key) + days);
}

/** Anzahl Tage von a nach b (b - a). */
export function diffDays(a, b) {
  return keyToDayNumber(b) - keyToDayNumber(a);
}

export function isValidKey(key) {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && dayNumberToKey(keyToDayNumber(key)) === key;
}

const dateFmt = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short', year: 'numeric' });
const dateFmtShort = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' });
const dateFmtLong = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dateFmtWeekday = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const monthFmt = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });

function keyToLocalDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export const formatDate = (key) => dateFmt.format(keyToLocalDate(key));
export const formatDateShort = (key) => dateFmtShort.format(keyToLocalDate(key));
export const formatDateLong = (key) => dateFmtLong.format(keyToLocalDate(key));
export const formatDateWeekday = (key) => dateFmtWeekday.format(keyToLocalDate(key));
export const formatMonth = (year, month) => monthFmt.format(new Date(year, month, 1, 12));

export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/**
 * Liefert die Tage für ein Monatsraster (Wochenstart Montag).
 * Rückgabe: Array mit { key, inMonth } – immer vollständige Wochen.
 */
export function monthGrid(year, month) {
  const first = new Date(year, month, 1, 12);
  const offset = (first.getDay() + 6) % 7; // Montag = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstKey = toKey(first);
  const total = Math.ceil((offset + daysInMonth) / 7) * 7;
  const cells = [];
  for (let i = 0; i < total; i++) {
    const key = addDays(firstKey, i - offset);
    cells.push({ key, inMonth: i >= offset && i < offset + daysInMonth });
  }
  return cells;
}
