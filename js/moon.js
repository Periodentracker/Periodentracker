/**
 * Mondphase – reine Berechnung, ohne Internet.
 * Basis: bekannter Neumond (6. Jan. 2000, 18:14 UTC) + synodischer Monat.
 * Genauigkeit: etwa ±1 Tag – für die Anzeige völlig ausreichend.
 */
import { keyToDayNumber } from './dates.js';

const SYNODIC_MONTH = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 86_400_000; // in Tagen

export const MOON_PHASES = [
  { id: 'new', name: 'Neumond', icon: '🌑', text: 'Zeit für Intentionen und stille Neuanfänge.' },
  { id: 'waxing-crescent', name: 'Zunehmende Sichel', icon: '🌒', text: 'Kleine Schritte bringen deine Wünsche ins Wachsen.' },
  { id: 'first-quarter', name: 'Erstes Viertel', icon: '🌓', text: 'Dranbleiben – Entscheidungen fallen jetzt leichter.' },
  { id: 'waxing-gibbous', name: 'Zunehmender Mond', icon: '🌔', text: 'Feinschliff: Was darf noch wachsen?' },
  { id: 'full', name: 'Vollmond', icon: '🌕', text: 'Feiere, was du erreicht hast, und lass Altes los.' },
  { id: 'waning-gibbous', name: 'Abnehmender Mond', icon: '🌖', text: 'Dankbarkeit und Teilen stehen im Vordergrund.' },
  { id: 'last-quarter', name: 'Letztes Viertel', icon: '🌗', text: 'Aufräumen – innen wie außen.' },
  { id: 'waning-crescent', name: 'Abnehmende Sichel', icon: '🌘', text: 'Ruhe, Rückzug und Kraft sammeln.' },
];

/** @returns {{ ...phase, age: number, illumination: number }} age in Tagen seit Neumond */
export function moonPhase(key) {
  const day = keyToDayNumber(key) + 0.5; // Tagesmitte
  const age = (((day - KNOWN_NEW_MOON) % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const index = Math.round((age / SYNODIC_MONTH) * 8) % 8;
  const illumination = (1 - Math.cos((2 * Math.PI * age) / SYNODIC_MONTH)) / 2;
  return { ...MOON_PHASES[index], age, illumination };
}
