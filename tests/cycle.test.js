import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPeriods, buildCycles, computeStats, predict, predictionDayMap } from '../js/cycle.js';
import { addDays, monthGrid } from '../js/dates.js';
import { normalizeData } from '../js/storage.js';
import { DEFAULT_SETTINGS } from '../js/constants.js';

function period(days, start, length, flow = 'medium') {
  for (let i = 0; i < length; i++) days[addDays(start, i)] = { flow };
}

test('findPeriods gruppiert aufeinanderfolgende Tage und toleriert einen Lückentag', () => {
  const days = {};
  period(days, '2026-01-01', 3);
  days['2026-01-05'] = { flow: 'light' }; // Lücke am 04. → gleiche Periode
  period(days, '2026-01-29', 4);
  days['2026-01-10'] = { flow: null, moods: ['sad'] }; // kein Periodentag
  const periods = findPeriods(days);
  assert.deepEqual(periods, [
    { start: '2026-01-01', end: '2026-01-05', length: 5 },
    { start: '2026-01-29', end: '2026-02-01', length: 4 },
  ]);
});

test('buildCycles berechnet Länge und markiert unplausible Zyklen', () => {
  const cycles = buildCycles([
    { start: '2026-01-01', end: '2026-01-05', length: 5 },
    { start: '2026-01-29', end: '2026-02-01', length: 4 },
    { start: '2026-05-01', end: '2026-05-04', length: 4 },
  ]);
  assert.equal(cycles.length, 2);
  assert.equal(cycles[0].length, 28);
  assert.equal(cycles[0].end, '2026-01-28');
  assert.equal(cycles[0].plausible, true);
  assert.equal(cycles[1].plausible, false); // 92 Tage → Erfassungslücke
});

test('computeStats nutzt nur die letzten 6 plausiblen Zyklen', () => {
  const days = {};
  // 8 Zyklen: die ersten beiden 40 Tage, danach 28 Tage
  let start = '2025-01-01';
  const lengths = [40, 40, 28, 28, 28, 28, 28, 28];
  for (const len of lengths) {
    period(days, start, 5);
    start = addDays(start, len);
  }
  period(days, start, 5);
  const stats = computeStats(days, addDays(start, 10));
  assert.equal(stats.cycles.length, 8);
  assert.equal(stats.cyclesUsed, 6);
  assert.equal(stats.avgCycleLength, 28);
  assert.equal(stats.avgPeriodLength, 5);
  assert.equal(stats.currentCycleDay, 11);
  assert.equal(stats.periodOngoing, false);
});

test('laufende Periode zählt nicht in die Periodendauer', () => {
  const days = {};
  period(days, '2026-01-01', 5);
  period(days, '2026-01-29', 2);
  const stats = computeStats(days, '2026-01-30');
  assert.equal(stats.periodOngoing, true);
  assert.equal(stats.avgPeriodLength, 5);
});

test('predict: nächster Start, Eisprung und fruchtbares Fenster', () => {
  const days = {};
  period(days, '2026-01-01', 5);
  period(days, '2026-01-31', 5);
  period(days, '2026-03-02', 5); // Zyklen: 30, 30
  const today = '2026-03-10';
  const stats = computeStats(days, today);
  const p = predict(stats, today, DEFAULT_SETTINGS);
  assert.equal(p.cycleLength, 30);
  assert.equal(p.nextStart, '2026-04-01');
  assert.equal(p.daysUntil, 22);
  assert.equal(p.fertileWindows[0].ovulation, '2026-03-18');
  assert.equal(p.fertileWindows[0].start, '2026-03-13');
  assert.equal(p.fertileWindows[0].end, '2026-03-19');
  assert.equal(p.futurePeriods.length, 3);
  const map = predictionDayMap(p);
  assert.ok(map.get('2026-04-01').predictedPeriod);
  assert.ok(map.get('2026-03-18').ovulation);
});

test('predict ohne Zyklen nutzt Standardwerte, ohne Daten null', () => {
  assert.equal(predict(computeStats({}, '2026-01-01'), '2026-01-01'), null);
  const days = {};
  period(days, '2026-01-01', 4);
  const p = predict(computeStats(days, '2026-01-10'), '2026-01-10', DEFAULT_SETTINGS);
  assert.equal(p.usesDefaults, true);
  assert.equal(p.nextStart, '2026-01-29');
  assert.equal(p.periodLength, 4);
});

test('predict meldet Verspätung und zeichnet überfälligen Termin nicht ein', () => {
  const days = {};
  period(days, '2026-01-01', 5);
  period(days, '2026-01-29', 5);
  const p = predict(computeStats(days, '2026-03-01'), '2026-03-01', DEFAULT_SETTINGS);
  assert.equal(p.nextStart, '2026-02-26');
  assert.equal(p.overdueDays, 3);
  assert.equal(p.futurePeriods[0].start, '2026-03-26');
});

test('fruchtbares Fenster überlappt nicht mit der Periode', () => {
  const days = {};
  period(days, '2026-01-01', 7);
  period(days, '2026-01-22', 7); // 21-Tage-Zyklus
  const p = predict(computeStats(days, '2026-01-25'), '2026-01-25', DEFAULT_SETTINGS);
  assert.equal(p.fertileWindows[0].start, '2026-01-29');
});

test('monthGrid beginnt montags und enthält vollständige Wochen', () => {
  const grid = monthGrid(2026, 11); // Dezember 2026, 1.12. ist ein Dienstag
  assert.equal(grid.length % 7, 0);
  assert.equal(grid[0].key, '2026-11-30');
  assert.equal(grid[1].key, '2026-12-01');
  assert.equal(grid[1].inMonth, true);
});

test('normalizeData verwirft ungültige Einträge', () => {
  const data = normalizeData({
    days: {
      '2026-02-30': { flow: 'heavy' },
      '2026-02-01': { flow: 'extreme', moods: ['good', 'good', 'xyz'], pain: 9 },
      '2026-02-02': { flow: 'light' },
    },
    settings: { showFertile: false, defaultCycleLength: 999 },
  });
  assert.deepEqual(Object.keys(data.days), ['2026-02-01', '2026-02-02']);
  assert.deepEqual(data.days['2026-02-01'].moods, ['good']);
  assert.equal(data.days['2026-02-01'].flow, null);
  assert.equal(data.days['2026-02-01'].pain, 0);
  assert.equal(data.settings.showFertile, false);
  assert.equal(data.settings.defaultCycleLength, 28);
});

import { getPhase } from '../js/cycle.js';
import { moonPhase } from '../js/moon.js';

test('getPhase ordnet Zyklustage den Phasen zu', () => {
  const days = {};
  period(days, '2026-01-01', 5);
  period(days, '2026-01-29', 5);
  period(days, '2026-02-26', 5); // Ø 28 Tage → Eisprung Tag 14
  const phaseOn = (today) => {
    const stats = computeStats(days, today);
    return getPhase(stats, predict(stats, today), today).id;
  };
  assert.equal(phaseOn('2026-02-27'), 'menstruation'); // Tag 2
  assert.equal(phaseOn('2026-03-05'), 'follicular'); // Tag 8
  assert.equal(phaseOn('2026-03-11'), 'ovulation'); // Tag 14
  assert.equal(phaseOn('2026-03-20'), 'luteal'); // Tag 23
  assert.equal(getPhase(computeStats({}, '2026-01-01'), null, '2026-01-01'), null);
});

test('moonPhase erkennt bekannte Voll- und Neumonde', () => {
  assert.equal(moonPhase('2024-04-08').id, 'new'); // Neumond (Sonnenfinsternis)
  assert.equal(moonPhase('2024-04-23').id, 'full'); // Vollmond
});

test('normalizeData übernimmt Bewegung, Wasser und Schlaf', () => {
  const data = normalizeData({ days: { '2026-02-01': { activities: ['gym', 'gym', 'fly'], water: 5, sleep: 'good' }, '2026-02-02': { water: 99 } } });
  assert.deepEqual(data.days['2026-02-01'].activities, ['gym']);
  assert.equal(data.days['2026-02-01'].water, 5);
  assert.equal(data.days['2026-02-01'].sleep, 'good');
  assert.equal(data.days['2026-02-02'], undefined); // ungültiger Wert → leerer Tag
});
