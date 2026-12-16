/** "Heute"-Ansicht: Zyklus-Ring, Tageszusammenfassung, Wasser, Phase, Affirmation, Mond. */
import { h, s } from './dom.js';
import { formatDate, formatDateLong, formatDateShort, keyToDayNumber } from '../dates.js';
import {
  PHASES, PHASE_ORDER, FLOW_LEVELS, MOODS, ENERGY_LEVELS, MOVEMENT, SELFCARE, SLEEP_LEVELS, OTHER_SYMPTOMS,
  WATER_GOAL, WATER_MAX,
} from '../constants.js';
import { moonPhase } from '../moon.js';

const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const FLOW = byId(FLOW_LEVELS);
const MOOD = byId(MOODS);
const ENERGY = byId(ENERGY_LEVELS);
const ACTIVITY = byId([...MOVEMENT, ...SELFCARE]);
const SLEEP = byId(SLEEP_LEVELS);
const SYMPTOM = byId(OTHER_SYMPTOMS);

const GENERAL_AFFIRMATIONS = [
  'Ich bin genau da, wo ich sein soll.',
  'Mein Körper verdient Liebe und Geduld.',
  'Ich darf mir selbst eine gute Freundin sein.',
  'Heute wähle ich Sanftheit.',
];

export function greetingParts(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return ['Gute', 'Nacht'];
  if (hour < 11) return ['Guten', 'Morgen'];
  if (hour < 18) return ['Schönen', 'Tag'];
  if (hour < 22) return ['Guten', 'Abend'];
  return ['Gute', 'Nacht'];
}

export function renderHeader(dateEl, titleEl, today) {
  dateEl.textContent = formatDateLong(today);
  const [a, b] = greetingParts();
  titleEl.replaceChildren(`${a} `, h('em', { text: b }), ' ✨');
}

/* ---------- Zyklus-Ring ---------- */

const CX = 100, CY = 100, R = 84;
function point(frac) {
  const angle = frac * 2 * Math.PI - Math.PI / 2;
  return [CX + R * Math.cos(angle), CY + R * Math.sin(angle)];
}
function arc(from, to) {
  const f = Math.max(0, Math.min(from, 0.9999));
  const t = Math.max(f + 0.0001, Math.min(to, 0.9999));
  const [x1, y1] = point(f);
  const [x2, y2] = point(t);
  const large = t - f > 0.5 ? 1 : 0;
  return `M${x1.toFixed(2)},${y1.toFixed(2)} A${R},${R} 0 ${large} 1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
}

function ringSvg(phase, prediction) {
  const C = phase.cycleLength;
  const P = prediction.periodLength;
  const O = phase.ovulationDay;
  // Phasenbereiche in Zyklustagen (1-basiert) → Anteil am Kreis
  const ranges = {
    menstruation: [0, P],
    follicular: [P, O - 3],
    ovulation: [O - 3, O + 1],
    luteal: [O + 1, C],
  };
  const gap = 0.006;
  const phaseArcs = PHASE_ORDER.filter((id) => ranges[id][1] > ranges[id][0]).map((id) =>
    s('path', {
      class: 'ring-phase',
      d: arc(ranges[id][0] / C + gap, ranges[id][1] / C - gap),
      style: `stroke: var(--phase-${id})`,
    }),
  );
  const progress = Math.min(phase.cycleDay - 0.5, C) / C;
  const [mx, my] = point(Math.min(progress, 0.9999));

  return s('svg', { viewBox: '0 0 200 200', role: 'img', 'aria-label': `Zyklustag ${phase.cycleDay} von etwa ${C}` },
    s('defs', {},
      s('linearGradient', { id: 'ring-gradient', x1: '0', y1: '0', x2: '1', y2: '1' },
        s('stop', { offset: '0%', style: 'stop-color: var(--accent)' }),
        s('stop', { offset: '100%', style: 'stop-color: var(--accent-2)' }),
      ),
    ),
    s('circle', { class: 'ring-track', cx: CX, cy: CY, r: R }),
    phaseArcs,
    s('path', { class: 'ring-progress', d: arc(0, progress), stroke: 'url(#ring-gradient)' }),
    s('circle', { class: 'ring-marker', cx: mx.toFixed(2), cy: my.toFixed(2), r: 9 }),
  );
}

export function renderRing(container, { stats, prediction, phase, settings, onStart }) {
  if (!phase) {
    container.replaceChildren(
      h('div', { class: 'ring-wrap' },
        s('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' }, s('circle', { class: 'ring-track', cx: CX, cy: CY, r: R })),
        h('div', { class: 'ring-center' },
          h('span', { class: 'ring-empty-icon', 'aria-hidden': 'true', text: '🌸' }),
          h('span', { class: 'ring-season', text: 'Willkommen' }),
        ),
      ),
      h('p', { class: 'ring-info', text: 'Lass uns deinen Zyklus kennenlernen' }),
      h('p', { class: 'ring-sub', text: 'Trag den ersten Tag deiner letzten Periode im Kalender ein.' }),
      h('div', { class: 'pills' }, h('button', { class: 'chip-btn', type: 'button', onclick: onStart, text: 'Zum Kalender →' })),
    );
    return;
  }

  const info = PHASES[phase.id];
  let main;
  let sub;
  if (stats.periodOngoing) {
    main = `Periode – Tag ${stats.currentCycleDay}`;
    sub = 'Sei heute besonders lieb zu dir 🤍';
  } else if (prediction.overdueDays > 0) {
    main = `Periode ${prediction.overdueDays} ${prediction.overdueDays === 1 ? 'Tag' : 'Tage'} später als erwartet`;
    sub = `Erwartet war sie am ${formatDate(prediction.nextStart)}.`;
  } else if (prediction.daysUntil === 0) {
    main = 'Periode wird heute erwartet';
    sub = 'Halte alles bereit, was dir guttut.';
  } else {
    main = `Periode in ca. ${prediction.daysUntil} ${prediction.daysUntil === 1 ? 'Tag' : 'Tagen'}`;
    sub = `voraussichtlich am ${formatDate(prediction.nextStart)}`;
  }

  const pills = [];
  const fw = prediction.nextFertileWindow;
  if (settings.showFertile && fw) {
    pills.push(h('span', {
      class: 'pill pill-fertile',
      text: prediction.isFertileToday ? `✦ Fruchtbar bis ${formatDateShort(fw.end)}` : `✦ Fruchtbar ca. ${formatDateShort(fw.start)} – ${formatDateShort(fw.end)}`,
    }));
  }
  pills.push(h('span', {
    class: 'pill pill-estimate',
    text: prediction.usesDefaults ? 'Schätzung mit Standardwerten' : `Schätzung aus ${stats.cyclesUsed} ${stats.cyclesUsed === 1 ? 'Zyklus' : 'Zyklen'}`,
  }));

  container.replaceChildren(
    h('div', { class: 'ring-wrap' },
      ringSvg(phase, prediction),
      h('div', { class: 'ring-center' },
        h('span', { class: 'ring-kicker', text: 'Zyklustag' }),
        h('span', { class: 'ring-day', text: phase.cycleDay }),
        h('span', { class: 'ring-season', text: `${info.season} ${info.icon}` }),
      ),
    ),
    h('p', { class: 'ring-info', text: main }),
    h('p', { class: 'ring-sub', text: sub }),
    h('div', { class: 'pills' }, pills),
  );
}

/* ---------- Zusammenfassung heute ---------- */

export function renderTodaySummary(container, day) {
  const items = [];
  if (day.flow) items.push(['🩸', `Blutung ${FLOW[day.flow].label.toLowerCase()}`]);
  if (day.pain) items.push(['🌸', 'Krämpfe']);
  day.symptoms.forEach((id) => items.push([SYMPTOM[id].icon, SYMPTOM[id].label]));
  day.moods.forEach((id) => items.push([MOOD[id].icon, MOOD[id].label]));
  if (day.energy) items.push([ENERGY[day.energy].icon, `Energie ${ENERGY[day.energy].label.toLowerCase()}`]);
  day.activities.forEach((id) => items.push([ACTIVITY[id].icon, ACTIVITY[id].label]));
  if (day.sleep) items.push([SLEEP[day.sleep].icon, `Schlaf ${SLEEP[day.sleep].label.toLowerCase()}`]);
  if (day.note.trim()) items.push(['📝', 'Notiz']);
  container.replaceChildren(...items.map(([icon, label]) => h('span', { class: 'pill' }, h('span', { 'aria-hidden': 'true', text: icon }), label)));
}

/* ---------- Wasser ---------- */

export function renderWater(container, water, onChange) {
  const glasses = Array.from({ length: WATER_GOAL }, (_, i) =>
    h('button', {
      type: 'button',
      class: 'glass',
      'aria-pressed': String(water > i),
      'aria-label': `${i + 1} ${i === 0 ? 'Glas' : 'Gläser'}`,
      onclick: () => onChange(water === i + 1 ? i : i + 1),
    }),
  );
  container.replaceChildren(
    h('div', { class: 'water-head' },
      h('h2', { class: 'card-title', text: 'Wasser 💧' }),
      h('span', { class: 'water-count', text: `${water} / ${WATER_GOAL} Gläser` }),
    ),
    h('div', { class: 'glasses' }, glasses),
    h('div', { class: 'glass-extra' },
      h('button', { type: 'button', class: 'chip-btn', 'aria-label': 'Ein Glas weniger', disabled: water === 0, onclick: () => onChange(water - 1), text: '− 1' }),
      h('button', { type: 'button', class: 'chip-btn', 'aria-label': 'Ein Glas mehr', disabled: water >= WATER_MAX, onclick: () => onChange(water + 1), text: '+ 1 Glas' }),
    ),
  );
}

/* ---------- Phase, Affirmation, Mond ---------- */

export function renderPhase(container, phase) {
  container.hidden = !phase;
  if (!phase) return;
  const info = PHASES[phase.id];
  container.style.setProperty('--phase-color', `var(--phase-${phase.id})`);
  container.replaceChildren(
    h('div', { class: 'phase-top' },
      h('span', { class: 'bubble', 'aria-hidden': 'true', text: info.icon }),
      h('div', {},
        h('h2', { class: 'card-title', text: info.season }),
        h('p', { class: 'phase-name', text: `${info.name} · Tag ${phase.cycleDay}` }),
      ),
    ),
    h('p', { class: 'phase-text', text: info.text }),
    h('p', { class: 'phase-move' }, h('strong', { text: 'Bewegung, die jetzt guttut: ' }), info.movement),
  );
}

export function renderAffirmation(container, phase, today) {
  const list = phase ? PHASES[phase.id].affirmations : GENERAL_AFFIRMATIONS;
  const text = list[keyToDayNumber(today) % list.length];
  container.replaceChildren(
    h('p', { class: 'eyebrow', text: 'Affirmation des Tages' }),
    h('p', { class: 'affirmation', text: `„${text}“` }),
    h('p', { class: 'sparkles', 'aria-hidden': 'true', text: '✦ ✧ ✦' }),
  );
}

export function renderMoon(container, today) {
  const moon = moonPhase(today);
  container.replaceChildren(
    h('span', { class: 'moon-icon', 'aria-hidden': 'true', text: moon.icon }),
    h('div', {},
      h('p', { class: 'eyebrow', text: 'Mondphase' }),
      h('h2', { class: 'card-title', text: moon.name }),
      h('p', { text: moon.text }),
    ),
  );
}
