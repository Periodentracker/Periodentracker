# Zyklus – Periodentracker

Schlanke, private Perioden-Tracker-Webapp. Reines HTML/CSS/JavaScript (ES-Module),
**kein Build-Schritt, keine Abhängigkeiten, kein Konto, keine Cloud**. Alle Daten
bleiben im `localStorage` des Browsers.

## Starten

ES-Module funktionieren nicht über `file://`, daher braucht es einen einfachen
lokalen Webserver, z. B.:

```bash
npm start            # = npx serve -l 5173 .
# oder
python3 -m http.server 5173
```

Dann `http://localhost:5173` öffnen.

**Am Smartphone nutzen:** Den Ordner auf einen beliebigen statischen Hoster legen
(GitHub Pages, Netlify, eigener Webspace – HTTPS nötig für Offline-Modus) und die
Seite im Handy-Browser über „Zum Home-Bildschirm hinzufügen“ installieren. Danach
läuft die App offline wie eine native App (Service Worker + Manifest).
Die Daten verlassen dabei nie das Gerät – der Hoster liefert nur die Programmdateien aus.

## Tests

```bash
npm test             # node --test – testet Zykluslogik, Datumsraster, Datenvalidierung
```

## Funktionen

- **Heute** (Startseite): Zyklus-Ring mit aktuellem Zyklustag und Phase („innere Jahreszeiten“:
  Winter/Frühling/Sommer/Herbst), nächste Periode, fruchtbare Tage, großer „Heute eintragen“-Button,
  Wasser-Tracker zum Antippen, Phasen-Karte mit Bewegungstipps, Affirmation des Tages und Mondphase
  (lokal berechnet, ohne Internet).

- **Kalender**: Monatsansicht (Wochenstart Montag), Vor/Zurück per Pfeil oder Wischen,
  „Heute“-Button. Tippen öffnet das Tages-Panel.
  **Schnell eintragen** (Schalter): Tippen wechselt direkt keine → leicht → mittel → stark.
  Blutungsstärke = Farbintensität + 1–3 Tropfen-Symbole.
  Erwartete Periode (gestrichelter Rahmen), fruchtbares Fenster (gepunktet, lila),
  geschätzter Eisprung (Punkt) – jeweils ein-/ausblendbar.
- **Tages-Panel**: Blutung, Stimmung & Energie, Schmerzen/Krämpfe und Symptome inkl.
  Kopfschmerzen, Bewegung (Gym, Yoga, Pilates, Laufen …), Selfcare (Meditation, Journaling,
  Skincare …), Schlaf, Wasser und eine optionale Notiz.
  Jede Änderung wird sofort gespeichert.
- **Vorhersage**: Ø aus den letzten bis zu 6 Zyklen; Hinweis, dass es nur eine Schätzung ist.
- **Insights**: Ø Zykluslänge/Periodendauer, Spanne, Säulendiagramm der letzten 12 Zyklen
  mit Durchschnittslinie, Häufigkeiten der letzten 30 Tage (Bewegung, Selfcare, Stimmung, Körper,
  Wasser), Tabelle aller Zyklen.
- **Daten**: Standardwerte, JSON-Export/-Import, alles löschen.
- Hell-/Dunkelmodus automatisch, offlinefähig, große Touch-Ziele (≥ 44 px).

## Wie wird gerechnet? (`js/cycle.js`)

| Schritt | Regel |
|---|---|
| Periode | Aufeinanderfolgende Tage mit Blutung; **ein** fehlender Tag dazwischen unterbricht nicht. |
| Zyklus | Von einem Periodenstart bis zum Tag vor dem nächsten Start. |
| Durchschnitt | Letzte **bis zu 6** Zyklen. Zyklen < 15 oder > 60 Tage gelten als Erfassungslücke und werden ignoriert. Eine noch laufende Periode zählt nicht zur Ø-Periodendauer. |
| Nächste Periode | Letzter Start + Ø Zykluslänge (gerundet). Ohne vollständigen Zyklus: Standardwert aus den Einstellungen (28 Tage). |
| Eisprung | Nächster Start − Lutealphase (Standard 14 Tage). |
| Fruchtbares Fenster | 5 Tage vor dem Eisprung bis 1 Tag danach. |
| Zyklusphase | Menstruation (Periode läuft bzw. erste Ø-Periodentage) → Follikelphase → Eisprung-Phase (2 Tage vor bis 1 Tag nach dem geschätzten Eisprung) → Lutealphase. |
| Verspätung | Liegt der erwartete Start in der Vergangenheit, zeigt die Statuskarte „X Tage später als erwartet“. |

Alle Parameter stehen zentral in `js/constants.js` (`CYCLE_CONFIG`, `DEFAULT_SETTINGS`).

> ⚠️ Vorhersagen sind Schätzungen und **nicht zur Verhütung geeignet**.

## Projektstruktur

```
index.html              Markup aller Ansichten + Tages-Dialog
css/styles.css          Design-Tokens (Farben), mobile-first Layout, Dark Mode
js/
  app.js                Einstieg: verbindet Store, Logik und UI; Tabs, Monatsnavigation
  constants.js          Fachliche Definitionen (Stärken, Symptome, Stimmungen, Bewegung,
                        Selfcare, Phasen-Texte & Affirmationen) & Parameter
  moon.js               Mondphasen-Berechnung (offline)
  dates.js              Datums-Hilfen (ISO-Schlüssel "YYYY-MM-DD", DST-sicher)
  cycle.js              ★ Zykluslogik – reine Funktionen, ohne DOM/Storage
  storage.js            ★ Datenhaltung – Adapter, Validierung, Export/Import, Store
  ui/
    dom.js              Mini-Helfer zum Erzeugen von DOM/SVG (kein innerHTML)
    today.js            Startseite: Zyklus-Ring, Wasser, Phase, Affirmation, Mond
    calendar.js         Monatsraster
    dayPanel.js         Tages-Panel (Bottom Sheet)
    stats.js            Kennzahlen, SVG-Diagramm, Zyklustabelle
    settings.js         Daten-Tab
tests/cycle.test.js     Unit-Tests (node:test)
fonts/                  Cormorant Garamond & Nunito (lokal, SIL Open Font License)
sw.js, manifest.webmanifest, icons/   PWA / Offline
```

Datenfluss: **UI → `store.setDay()` → localStorage → Listener → `computeStats()`/`predict()` → Re-Render.**

### Datenformat (localStorage-Schlüssel `periodTracker.v1`)

```json
{
  "version": 1,
  "days": {
    "2026-12-11": {
      "flow": "heavy",                 // null | light | medium | heavy
      "pain": 2,                       // 0–3
      "symptoms": ["headache"],
      "moods": ["tired", "irritable"],
      "energy": "low",                 // null | low | medium | high
      "activities": ["yoga", "journaling"],
      "water": 6,                      // Gläser, 0–12
      "sleep": "good",                 // null | bad | ok | good
      "note": "Wärmflasche hilft"
    }
  },
  "settings": { "showPredictions": true, "showFertile": true,
                "defaultCycleLength": 28, "defaultPeriodLength": 5, "lutealPhaseLength": 14 }
}
```

Leere Tage werden nicht gespeichert. Importierte Dateien werden vollständig validiert
(`normalizeData`); `version` ist für spätere Migrationen vorgesehen.

## Datensicherheit & Speicherung

- Die App fordert per `navigator.storage.persist()` dauerhaften Speicher an.
- **Safari/iOS** kann Website-Daten nach 7 Tagen ohne Besuch löschen – das gilt **nicht**
  für Apps, die zum Home-Bildschirm hinzugefügt wurden. Darum: installieren.
- „Browserdaten löschen“ löscht auch die Einträge → ab und zu im Tab **Daten**
  eine JSON-Sicherung exportieren.

## Option: Mehrere Geräte / Backend

Bewusst nicht eingebaut (keine Account-Pflicht, keine Cloud). Möglichkeiten:

1. **Ohne Server (empfohlen):** Export auf Gerät A → Datei z. B. per AirDrop/Messenger an
   Gerät B → Import. Die Datei enthält Gesundheitsdaten – nur über vertrauenswürdige Wege teilen.
2. **Eigener kleiner Server:** `storage.js` kapselt den Speicher über einen Adapter mit
   der Schnittstelle `{ load(): object | null, save(data): void }`. Ein Sync-Adapter könnte
   weiterhin lokal speichern (offline-first) und zusätzlich den Datenbestand an einen
   selbst gehosteten Endpoint senden, etwa:

   ```js
   class SyncAdapter extends LocalStorageAdapter {
     constructor(url, token) { super(); this.url = url; this.token = token; }
     save(data) {
       super.save(data);                         // lokal bleibt die Quelle der Wahrheit
       fetch(this.url, {                         // Fire-and-forget-Sync
         method: 'PUT',
         headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` },
         body: JSON.stringify(data),
       }).catch(() => {});
     }
     async pull() {                              // beim Start: Serverstand holen
       const res = await fetch(this.url, { headers: { Authorization: `Bearer ${this.token}` } });
       return res.ok ? res.json() : null;
     }
   }
   ```

   Serverseitig genügt ein Endpoint mit `GET`/`PUT`, der eine JSON-Datei pro Nutzer
   ablegt (z. B. Node/Express, PocketBase oder Supabase). Wichtig dabei:
   **nur HTTPS, Authentifizierung**, und idealerweise die Daten im Browser verschlüsseln
   (Web Crypto API, AES-GCM mit Schlüssel aus einer Passphrase), sodass der Server nur
   verschlüsselte Daten sieht. Für Konflikte reicht bei einer Person meist
   „pro Tag gewinnt der neueste Eintrag“ (dazu ein `updatedAt` je Tag ergänzen).
