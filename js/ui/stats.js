/** Statistik-Tab: Kennzahlen, Verlaufsdiagramm, Zyklusliste. */
import { h, s, fmtNum } from './dom.js';
import { formatDate, formatDateShort, addDays } from '../dates.js';
import { CYCLE_CONFIG, MOVEMENT, SELFCARE, MOODS, OTHER_SYMPTOMS } from '../constants.js';

function tile(label, value, unit) {
  return h('div', { class: 'stat-tile' },
    h('p', { class: 'stat-label', text: label }),
    h('p', { class: 'stat-value' }, value, unit ? h('span', { class: 'stat-unit', text: ` ${unit}` }) : null),
  );
}

export function renderTiles(container, stats) {
  const range = stats.minCycleLength == null ? '–' : stats.minCycleLength === stats.maxCycleLength
    ? String(stats.minCycleLength) : `${stats.minCycleLength}–${stats.maxCycleLength}`;
  container.replaceChildren(
    tile('Ø Zykluslänge', fmtNum(stats.avgCycleLength), 'Tage'),
    tile('Ø Periodendauer', fmtNum(stats.avgPeriodLength), 'Tage'),
    tile('Spanne (Zyklen)', range, 'Tage'),
    tile('Ausgewertete Zyklen', String(stats.cyclesUsed), `von max. ${CYCLE_CONFIG.maxCyclesForAverage}`),
  );
}

/** Säulendiagramm: Länge der letzten (bis zu 12) Zyklen, gestrichelte Linie = Durchschnitt. */
export function renderChart(container, stats) {
  const cycles = stats.cycles.slice(-12);
  if (cycles.length < 2) {
    container.replaceChildren(h('p', { class: 'empty-state', text: 'Sobald mindestens zwei Zyklen erfasst sind, erscheint hier der Verlauf.' }));
    return;
  }

  const W = 340, H = 200;
  const pad = { top: 16, right: 40, bottom: 28, left: 28 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const maxVal = Math.max(35, ...cycles.map((c) => c.length), stats.avgCycleLength ?? 0);
  const yMax = Math.ceil((maxVal + 2) / 7) * 7;
  const y = (v) => pad.top + plotH - (v / yMax) * plotH;
  const slot = plotW / cycles.length;
  const barW = Math.min(28, slot - 6);

  const tooltip = h('div', { class: 'chart-tooltip', role: 'presentation' });
  const showTip = (c, x, barEl) => {
    container.querySelectorAll('.bar.active').forEach((b) => b.classList.remove('active'));
    barEl.classList.add('active');
    tooltip.textContent = `${formatDateShort(c.start)} – ${formatDateShort(c.end)}: ${c.length} Tage${c.plausible ? '' : ' (nicht gewertet)'}`;
    const rect = container.getBoundingClientRect();
    const scale = rect.width / W;
    tooltip.style.left = `${Math.min(Math.max(x * scale, 80), rect.width - 80)}px`;
    tooltip.style.top = `${y(c.length) * scale - 6}px`;
    tooltip.classList.add('visible');
  };
  const hideTip = () => {
    tooltip.classList.remove('visible');
    container.querySelectorAll('.bar.active').forEach((b) => b.classList.remove('active'));
  };

  const grid = [];
  for (let v = 0; v <= yMax; v += 7) {
    grid.push(
      s('line', { class: 'grid-line', x1: pad.left, x2: W - pad.right, y1: y(v), y2: y(v) }),
      s('text', { class: 'axis-text', x: pad.left - 6, y: y(v) + 4, 'text-anchor': 'end', text: v }),
    );
  }

  // Nur jedes n-te Datum beschriften (immer inkl. des neuesten), damit sich nichts überlappt
  const step = Math.ceil(cycles.length / 6);
  const showLabel = (i) => (cycles.length - 1 - i) % step === 0;

  const bars = cycles.flatMap((c, i) => {
    const cx = pad.left + slot * i + slot / 2;
    const top = y(c.length);
    const base = y(0);
    const r = Math.min(4, barW / 2);
    const x0 = cx - barW / 2;
    // Säule mit abgerundetem oberem Ende, unten bündig an der Grundlinie
    const d = `M${x0},${base} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + barW - r} Q${x0 + barW},${top} ${x0 + barW},${top + r} V${base} Z`;
    const bar = s('path', { class: 'bar', d, opacity: c.plausible ? 1 : 0.35 });
    const hit = s('rect', {
      class: 'bar-hit', x: pad.left + slot * i, y: pad.top, width: slot, height: plotH, fill: 'transparent',
      onmouseenter: () => showTip(c, cx, bar),
      onmouseleave: hideTip,
      onclick: () => showTip(c, cx, bar),
    });
    const label = showLabel(i)
      ? s('text', { class: 'axis-text', x: cx, y: H - pad.bottom + 16, 'text-anchor': 'middle', text: formatDateShort(c.start) })
      : null;
    return [bar, label, hit];
  });

  const avg = stats.avgCycleLength;
  const avgEls = avg == null ? [] : [
    s('line', { class: 'avg-line', x1: pad.left, x2: W - pad.right, y1: y(avg), y2: y(avg) }),
    s('text', { class: 'avg-label', x: W - pad.right + 4, y: y(avg) + 4, 'text-anchor': 'start', text: `Ø ${fmtNum(avg)}` }),
  ];

  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Säulendiagramm der letzten ${cycles.length} Zykluslängen. Durchschnitt ${fmtNum(avg)} Tage.` },
    grid, bars, avgEls,
  );

  const note = cycles.some((c) => !c.plausible)
    ? h('p', { class: 'hint', text: `Blasse Säulen: Zyklen unter ${CYCLE_CONFIG.minPlausibleCycle} oder über ${CYCLE_CONFIG.maxPlausibleCycle} Tagen – vermutlich fehlt ein Eintrag; sie fließen nicht in den Durchschnitt ein.` })
    : null;
  container.replaceChildren(...[svg, tooltip, note].filter(Boolean));
  svg.addEventListener('mouseleave', hideTip);
}

export function renderCycleList(container, stats, today) {
  if (!stats.periods.length) {
    container.replaceChildren(h('p', { class: 'empty-state', text: 'Noch keine Perioden erfasst.' }));
    return;
  }
  const rows = stats.cycles.map((c) =>
    h('tr', {},
      h('td', {}, formatDate(c.start), c.plausible ? null : h('span', { class: 'tag-warn', text: 'nicht gewertet' })),
      h('td', { text: formatDate(c.end) }),
      h('td', { class: 'num', text: `${c.periodLength} T.` }),
      h('td', { class: 'num', text: `${c.length} T.` }),
    ),
  );
  const last = stats.lastPeriod;
  rows.push(
    h('tr', { class: 'current' },
      h('td', { text: formatDate(last.start) }),
      h('td', { text: 'laufend' }),
      h('td', { class: 'num', text: `${last.length} T.` }),
      h('td', { class: 'num', text: stats.currentCycleDay ? `${stats.currentCycleDay} T.` : '–' }),
    ),
  );
  rows.reverse(); // neueste zuerst

  container.replaceChildren(
    h('table', { class: 'cycle-table' },
      h('thead', {}, h('tr', {},
        h('th', { scope: 'col', text: 'Start' }),
        h('th', { scope: 'col', text: 'Ende' }),
        h('th', { scope: 'col', class: 'num', text: 'Periode' }),
        h('th', { scope: 'col', class: 'num', text: 'Zyklus' }),
      )),
      h('tbody', {}, rows),
    ),
  );
}

/** Häufigkeiten der letzten 30 Tage: Bewegung, Selfcare, Stimmung, Symptome. */
export function renderHabits(container, days, today) {
  const counts = {};
  let waterSum = 0, waterDays = 0;
  for (let i = 0; i < 30; i++) {
    const d = days[addDays(today, -i)];
    if (!d) continue;
    for (const id of [...d.activities, ...d.moods, ...d.symptoms]) counts[id] = (counts[id] ?? 0) + 1;
    if (d.pain) counts.pain = (counts.pain ?? 0) + 1;
    if (d.water) { waterSum += d.water; waterDays++; }
  }

  const group = (label, items) => {
    const found = items.filter((it) => counts[it.id]).sort((a, b) => counts[b.id] - counts[a.id]).slice(0, 6);
    if (!found.length) return null;
    return h('div', { class: 'habit-group' },
      h('p', { class: 'habit-label', text: label }),
      h('div', { class: 'habit-list' },
        found.map((it) => h('span', { class: 'pill' }, h('span', { 'aria-hidden': 'true', text: it.icon }), `${it.label} `, h('strong', { text: `${counts[it.id]}×` }))),
      ),
    );
  };

  const groups = [
    group('Bewegung', MOVEMENT),
    group('Selfcare', SELFCARE),
    group('Stimmung', MOODS),
    group('Körper', [{ id: 'pain', label: 'Krämpfe', icon: '🌸' }, ...OTHER_SYMPTOMS]),
    waterDays ? h('div', { class: 'habit-group' },
      h('p', { class: 'habit-label', text: 'Wasser' }),
      h('div', { class: 'habit-list' }, h('span', { class: 'pill' }, '💧 Ø ', h('strong', { text: fmtNum(waterSum / waterDays) }), ' Gläser an Tagen mit Eintrag')),
    ) : null,
  ].filter(Boolean);

  container.replaceChildren(...(groups.length ? groups : [h('p', { class: 'empty-state', text: 'Noch keine Einträge in den letzten 30 Tagen – trag Stimmung, Bewegung & Co. ein, dann siehst du hier deine Muster ✨' })]));
}
