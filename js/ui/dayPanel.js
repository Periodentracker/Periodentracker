/** Tages-Panel (Bottom Sheet): Periode, Stimmung, Körper, Bewegung, Selfcare, Notiz. */
import { h, drops } from './dom.js';
import { formatDateWeekday, todayKey } from '../dates.js';
import {
  FLOW_LEVELS, PAIN_LEVELS, OTHER_SYMPTOMS, MOODS, ENERGY_LEVELS, MOVEMENT, SELFCARE, SLEEP_LEVELS,
  WATER_GOAL, WATER_MAX,
} from '../constants.js';
import { emptyDay, isDayEmpty } from '../storage.js';

export function createDayPanel({ dialog, content, titleEl, eyebrowEl, clearBtn, store }) {
  let currentKey = null;
  let day = emptyDay();

  // Jede Änderung wird sofort gespeichert – es kann nichts verloren gehen.
  const commit = () => {
    store.setDay(currentKey, day);
    render();
  };

  const toggleInList = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  function option({ pressed, onClick, children, attrs = {} }) {
    return h('button', { type: 'button', class: 'option', 'aria-pressed': String(pressed), onclick: onClick, ...attrs }, children);
  }

  /** Einfachauswahl; erneutes Tippen hebt die Auswahl auf (außer `required`). */
  function single(items, value, set, { withNone = null } = {}) {
    return h('div', { class: 'segmented' },
      withNone ? option({ pressed: !value, onClick: () => { set(null); commit(); }, children: [withNone] }) : null,
      items.map((it) =>
        option({
          pressed: value === it.id,
          attrs: it.attrs,
          onClick: () => { set(value === it.id && !withNone ? null : it.id); commit(); },
          children: it.children ?? [it.icon ? h('span', { class: 'option-icon', 'aria-hidden': 'true', text: it.icon }) : null, it.label],
        }),
      ),
    );
  }

  /** Mehrfachauswahl als Chips. */
  function multi(items, key) {
    return h('div', { class: 'chips' },
      items.map((it) =>
        option({
          pressed: day[key].includes(it.id),
          onClick: () => { day[key] = toggleInList(day[key], it.id); commit(); },
          children: [h('span', { class: 'option-icon', 'aria-hidden': 'true', text: it.icon }), it.label],
        }),
      ),
    );
  }

  function section(icon, title, hint, ...body) {
    return h('section', { class: 'section', 'aria-label': title },
      h('h3', { class: 'section-title' }, h('span', { 'aria-hidden': 'true', text: icon }), title, hint ? h('small', { text: hint }) : null),
      body,
    );
  }
  const sub = (text) => h('span', { class: 'sub-label', text });

  function render() {
    titleEl.textContent = formatDateWeekday(currentKey);
    eyebrowEl.textContent = currentKey === todayKey() ? 'Heute ✦' : `Eintrag ${currentKey.slice(0, 4)}`;

    const flow = single(
      FLOW_LEVELS.map((f) => ({ id: f.id, attrs: { dataset: { flow: f.id } }, children: [drops(f.drops), f.label] })),
      day.flow, (v) => { day.flow = v; }, { withNone: 'Keine' },
    );

    const pain = single(PAIN_LEVELS.map((p) => ({ id: p.id, label: p.label })), day.pain, (v) => { day.pain = v ?? 0; });
    const energy = single(ENERGY_LEVELS, day.energy, (v) => { day.energy = v; });
    const sleep = single(SLEEP_LEVELS, day.sleep, (v) => { day.sleep = v; });

    const water = h('div', { class: 'segmented' },
      option({ pressed: false, attrs: { 'aria-label': 'Ein Glas weniger', disabled: day.water === 0 }, onClick: () => { day.water -= 1; commit(); }, children: ['−'] }),
      h('span', { class: 'option', 'aria-live': 'polite' }, h('strong', { text: `${day.water} / ${WATER_GOAL}` }), 'Gläser 💧'),
      option({ pressed: false, attrs: { 'aria-label': 'Ein Glas mehr', disabled: day.water >= WATER_MAX }, onClick: () => { day.water += 1; commit(); }, children: ['+'] }),
    );

    const note = h('textarea', { id: 'day-note', placeholder: 'Gedanken, Träume, Dankbarkeit …', maxlength: '2000', 'aria-label': 'Notiz' });
    note.value = day.note;
    // Notiz ohne Re-Render speichern, damit der Cursor nicht springt
    note.addEventListener('input', () => { day.note = note.value; store.setDay(currentKey, day); });

    // Fokus/Scroll-Position beim Neuaufbau erhalten
    const scrollTop = dialog.scrollTop;
    const focusedIndex = [...content.querySelectorAll('button')].indexOf(document.activeElement);
    content.replaceChildren(
      section('🩸', 'Periode', null, flow),
      section('💭', 'Stimmung', 'Mehrfachauswahl', multi(MOODS, 'moods'), sub('Energie'), energy),
      section('🌸', 'Körper', null, sub('Schmerzen / Krämpfe'), pain, sub('Symptome'), multi(OTHER_SYMPTOMS, 'symptoms')),
      section('🏋️‍♀️', 'Bewegung', 'Mehrfachauswahl', multi(MOVEMENT, 'activities')),
      section('🪷', 'Selfcare', null, multi(SELFCARE, 'activities'), sub('Schlaf'), sleep, sub('Wasser'), water),
      section('📝', 'Notiz', 'optional', note),
    );
    dialog.scrollTop = scrollTop;
    if (focusedIndex >= 0) content.querySelectorAll('button')[focusedIndex]?.focus();
  }

  clearBtn.addEventListener('click', () => {
    if (isDayEmpty(day)) return;
    if (!confirm('Alle Einträge für diesen Tag entfernen?')) return;
    day = emptyDay();
    commit();
  });

  // Tippen auf den abgedunkelten Hintergrund schließt das Panel
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  return {
    open(key) {
      currentKey = key;
      day = store.getDay(key);
      render();
      dialog.showModal();
      dialog.scrollTop = 0;
    },
  };
}
