/** Daten-Tab: Berechnungs-Standardwerte, Export/Import, Löschen. */
import { toast } from './dom.js';
import { todayKey } from '../dates.js';

export function initSettings(store) {
  const inputs = {
    defaultCycleLength: document.getElementById('set-cycle'),
    defaultPeriodLength: document.getElementById('set-period'),
    lutealPhaseLength: document.getElementById('set-luteal'),
  };

  for (const [name, input] of Object.entries(inputs)) {
    input.addEventListener('change', () => {
      const value = Number(input.value);
      const min = Number(input.min);
      const max = Number(input.max);
      if (!Number.isInteger(value) || value < min || value > max) {
        toast(`Bitte einen Wert zwischen ${min} und ${max} eingeben.`);
        input.value = store.data.settings[name];
        return;
      }
      store.updateSettings({ [name]: value });
      toast('Gespeichert');
    });
  }

  document.getElementById('export-btn').addEventListener('click', () => {
    const blob = new Blob([store.exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zyklus-sicherung-${todayKey()}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  document.getElementById('import-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!confirm('Beim Import werden die aktuell gespeicherten Daten ersetzt. Fortfahren?')) return;
    try {
      const count = store.importJSON(await file.text());
      toast(`${count} Tage importiert`);
    } catch (err) {
      toast(`Import fehlgeschlagen: ${err.message}`);
    }
  });

  document.getElementById('clear-btn').addEventListener('click', () => {
    if (!confirm('Wirklich alle Einträge und Einstellungen löschen? Das kann nicht rückgängig gemacht werden.')) return;
    store.clearAll();
    toast('Alle Daten gelöscht');
  });

  return function renderSettings(data) {
    for (const [name, input] of Object.entries(inputs)) {
      if (document.activeElement !== input) input.value = data.settings[name];
    }
    const count = Object.keys(data.days).length;
    const info = document.getElementById('storage-info');
    info.textContent = store.storageError
      ? '⚠️ Speichern im Browser ist nicht möglich (z. B. privater Modus). Bitte exportiere deine Daten regelmäßig.'
      : `${count} ${count === 1 ? 'Tag' : 'Tage'} gespeichert – ausschließlich lokal in diesem Browser. ` +
        'Tipp: Gelegentlich eine Sicherung exportieren, denn beim Löschen der Browserdaten gehen auch die Einträge verloren.';
  };
}
