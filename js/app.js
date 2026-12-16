/**
 * Einstiegspunkt: verbindet Store (Daten), Zykluslogik und UI-Module.
 * Ablauf: Store-Änderung → Kennzahlen/Vorhersage neu berechnen → Ansichten neu zeichnen.
 */
import { createStore } from './storage.js';
import { computeStats, predict, predictionDayMap, getPhase } from './cycle.js';
import { todayKey, diffDays } from './dates.js';
import { FLOW_IDS } from './constants.js';
import { renderCalendar, renderCalendarNext, renderWeekdays } from './ui/calendar.js';
import { renderHeader, renderRing, renderTodaySummary, renderWater, renderPhase, renderAffirmation, renderMoon } from './ui/today.js';
import { createDayPanel } from './ui/dayPanel.js';
import { renderTiles, renderChart, renderCycleList, renderHabits } from './ui/stats.js';
import { initSettings } from './ui/settings.js';
import { toast } from './ui/dom.js';

const $ = (id) => document.getElementById(id);
const store = createStore();

const now = new Date();
const ui = {
  year: now.getFullYear(),
  month: now.getMonth(),
  quickMode: false,
  tab: 'today',
};

const dayPanel = createDayPanel({
  dialog: $('day-dialog'),
  content: $('day-content'),
  titleEl: $('day-title'),
  eyebrowEl: $('day-eyebrow'),
  clearBtn: $('day-clear'),
  store,
});
const renderSettings = initSettings(store);

/* ---------- Interaktion Kalender ---------- */

function onDayClick(key) {
  if (diffDays(todayKey(), key) > 0) return; // Zukunft nicht editierbar
  if (ui.quickMode) {
    // Schnellmodus: keine → leicht → mittel → stark → keine
    const day = store.getDay(key);
    const idx = FLOW_IDS.indexOf(day.flow);
    day.flow = idx === FLOW_IDS.length - 1 ? null : FLOW_IDS[idx + 1];
    store.setDay(key, day);
  } else {
    dayPanel.open(key);
  }
}

function shiftMonth(delta) {
  const d = new Date(ui.year, ui.month + delta, 1);
  ui.year = d.getFullYear();
  ui.month = d.getMonth();
  render();
}

$('prev-month').addEventListener('click', () => shiftMonth(-1));
$('next-month').addEventListener('click', () => shiftMonth(1));
$('today-btn').addEventListener('click', () => {
  const t = new Date();
  ui.year = t.getFullYear();
  ui.month = t.getMonth();
  render();
});

// Wischen nach links/rechts wechselt den Monat
(() => {
  const grid = $('calendar-grid');
  let startX = null, startY = null;
  grid.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
  grid.addEventListener('touchend', (e) => {
    if (startX == null) return;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) shiftMonth(dx < 0 ? 1 : -1);
    startX = null;
  });
})();

$('quick-mode').addEventListener('change', (e) => {
  ui.quickMode = e.target.checked;
  $('quick-hint').hidden = !ui.quickMode;
});
$('toggle-predictions').addEventListener('change', (e) => store.updateSettings({ showPredictions: e.target.checked }));
$('toggle-fertile').addEventListener('change', (e) => store.updateSettings({ showFertile: e.target.checked }));

$('log-today-btn').addEventListener('click', () => dayPanel.open(todayKey()));

function setWater(value) {
  const key = todayKey();
  const day = store.getDay(key);
  day.water = value;
  store.setDay(key, day);
}

/* ---------- Tabs ---------- */

function setTab(tab) {
  ui.tab = tab;
  document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
  document.querySelectorAll('.view').forEach((v) => { v.hidden = v.dataset.view !== tab; });
  window.scrollTo({ top: 0 });
  render();
}
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => setTab(t.dataset.tab)));

/* ---------- Rendern ---------- */

function render() {
  const { days, settings } = store.data;
  const today = todayKey();
  const stats = computeStats(days, today, settings);
  const prediction = predict(stats, today, settings);
  const phase = getPhase(stats, prediction, today, settings);

  $('toggle-predictions').checked = settings.showPredictions;
  $('toggle-fertile').checked = settings.showFertile;

  if (ui.tab === 'today') {
    const todayEntry = store.getDay(today);
    renderHeader($('today-date'), $('greeting'), today);
    renderRing($('ring-card'), { stats, prediction, phase, settings, onStart: () => setTab('calendar') });
    renderTodaySummary($('today-summary'), todayEntry);
    renderWater($('water-card'), todayEntry.water, setWater);
    renderPhase($('phase-card'), phase);
    renderAffirmation($('affirmation-card'), phase, today);
    renderMoon($('moon-card'), today);
  } else if (ui.tab === 'calendar') {
    renderCalendar($('calendar-grid'), $('month-title'), {
      year: ui.year,
      month: ui.month,
      today,
      days,
      settings,
      predictionMap: predictionDayMap(prediction),
      onDayClick,
    });
    renderCalendarNext($('calendar-next'), { prediction, settings });
  } else if (ui.tab === 'stats') {
    renderTiles($('stat-tiles'), stats);
    renderChart($('cycle-chart'), stats);
    renderHabits($('habit-summary'), days, today);
    renderCycleList($('cycle-list'), stats, today);
  } else {
    renderSettings(store.data);
  }
}

store.subscribe(render);
renderWeekdays($('weekdays'));
setTab('today');

if (store.storageError) toast('Hinweis: Daten können in diesem Browser nicht dauerhaft gespeichert werden.');

// Beim Zurückkehren in die App (z. B. nach Mitternacht) neu zeichnen
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

// Browser bitten, die Daten nicht automatisch zu löschen (z. B. bei Speicherknappheit)
navigator.storage?.persist?.().catch(() => {});

// Offline-Fähigkeit / "Zum Startbildschirm hinzufügen"
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      // Beim Zurückkehren in die App nach Updates schauen
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    })
    .catch(() => {});
  // Neue Version aktiv → einmal neu laden, damit sie sofort sichtbar ist (nicht beim allerersten Start)
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) {
      reloaded = true;
      location.reload();
    }
  });
}
