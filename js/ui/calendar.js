/** Kalenderansicht: Statuskarte, Monatsraster, Legende/Toggles. */
import { h, drops } from './dom.js';
import { monthGrid, formatMonth, formatDateLong, formatDateShort, diffDays, WEEKDAYS_SHORT } from '../dates.js';
import { FLOW_LEVELS } from '../constants.js';
import { isDayEmpty } from '../storage.js';

const FLOW_BY_ID = Object.fromEntries(FLOW_LEVELS.map((f) => [f.id, f]));

export function renderWeekdays(container) {
  container.replaceChildren(...WEEKDAYS_SHORT.map((d) => h('div', { text: d })));
}

/**
 * @param {object} ctx { year, month, today, days, predictionMap, settings, onDayClick }
 */
export function renderCalendar(container, titleEl, ctx) {
  titleEl.textContent = formatMonth(ctx.year, ctx.month);
  const cells = monthGrid(ctx.year, ctx.month).map(({ key, inMonth }) => {
    const entry = ctx.days[key];
    const pred = ctx.predictionMap.get(key) ?? {};
    const isFuture = diffDays(ctx.today, key) > 0;
    const classes = ['day'];
    const labels = [formatDateLong(key)];

    if (!inMonth) classes.push('outside');
    if (key === ctx.today) { classes.push('today'); labels.push('heute'); }

    if (entry?.flow) {
      classes.push(`flow-${entry.flow}`);
      labels.push(`Blutung ${FLOW_BY_ID[entry.flow].label.toLowerCase()}`);
    } else {
      if (ctx.settings.showPredictions && pred.predictedPeriod) {
        classes.push('predicted');
        labels.push('erwartete Periode');
      } else if (ctx.settings.showFertile && pred.fertile) {
        classes.push('fertile');
        labels.push('fruchtbares Fenster (geschätzt)');
      }
    }
    if (ctx.settings.showFertile && pred.ovulation) {
      classes.push('ovulation');
      labels.push('geschätzter Eisprung');
    }
    const hasDetails = entry && !isDayEmpty({ ...entry, flow: null });
    if (hasDetails) labels.push('mit Einträgen');

    return h(
      'button',
      {
        class: classes.join(' '),
        type: 'button',
        role: 'gridcell',
        'aria-label': labels.join(', '),
        disabled: isFuture,
        dataset: { key },
        onclick: () => ctx.onDayClick(key),
      },
      h('span', { class: 'day-num', text: Number(key.slice(8)) }),
      entry?.flow ? drops(FLOW_BY_ID[entry.flow].drops) : null,
      hasDetails ? h('span', { class: 'has-entry-dot', 'aria-hidden': 'true' }) : null,
    );
  });
  container.replaceChildren(...cells);
}

/** Kurzer Hinweis unter dem Kalender: nächste Periode & fruchtbare Tage. */
export function renderCalendarNext(el, { prediction, settings }) {
  if (!prediction) {
    el.textContent = 'Tippe auf einen Tag, um deine Periode einzutragen 🌸';
    return;
  }
  const parts = [];
  if (prediction.overdueDays > 0) parts.push(`Periode ${prediction.overdueDays} ${prediction.overdueDays === 1 ? 'Tag' : 'Tage'} überfällig`);
  else parts.push(`Nächste Periode ca. ${formatDateShort(prediction.nextStart)}`);
  const fw = prediction.nextFertileWindow;
  if (settings.showFertile && fw) parts.push(`fruchtbar ca. ${formatDateShort(fw.start)} – ${formatDateShort(fw.end)}`);
  el.textContent = parts.join(' · ');
}
