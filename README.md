# albertojanev.com

Webseite von **Alberto Janev**: Fotografie-Mentor, Autor von *Principium*, Skylum Partner & Ambassador.
Live unter <https://albertojanev.com>, gehostet mit GitHub Pages. Ohne Cookies und Tracking. Fremde Server nur in der Astro-Übersicht, im Milchstraßen-Planer und im Live-Himmel nach Tipp auf „Wolken prüfen“, „Wetter laden“ oder „Wetter einschalten“ (api.met.no, api.brightsky.dev).

## Etwas ändern

| Was | Wo |
|---|---|
| Texte und Aufbau aller Seiten, Menü | `tools/vorlage.html` |
| Seitentitel und Beschreibungen für Google | `tools/pages.json` |
| Fotos, Videos, Produkte, Übersetzungen | `js/app.js` |
| Principium-Seite, Milchstraßen-Kalender und Texte im Planer | `tools/build_extra.py` |
| Milchstraßen-Planer: Rechnung und Animation | `js/planer.js`, `css/planer.css` |
| Milchstraße im Planer (aus Albertos Fotos entzerrt) | `bilder/astro/milchstrasse-karte.jpg` |
| Himmelshelligkeit und Filter im Planer | `js/lichtrat.js` (Filterliste `FI`), Orte `js/licht/` aus `tools/licht_bauen.py`, Zahlenwerte aus `tools/licht_eichen.py`; Light Pollution Map ist nur verlinkt (Daten CC BY-NC) |
| Standortfrage und Ortszeile | `js/standort.js` (Texte 7 Sprachen, Ort nur in der Adresse) |
| Seite `/astro/beschreibung/` | Texte `tools/beschreibung/text.txt`, Aufbau `seite.py`, Bildschirmfotos `bilder.py` (nach Änderungen am Design neu laufen lassen) |
| Ortsliste im Planer (GeoNames, CC BY 4.0) | `tools/orte_bauen.py` erzeugt `js/orte.js` |
| Alle Orte der Welt für die Ortssuche (OpenStreetMap über OSMNames, ODbL 1.0; ab 500 Einwohnern GeoNames, CC BY 4.0) | `tools/orte_welt.py` erzeugt `js/orte/` (von Hand, nicht im Bau) |

Danach immer:

```
python3 tools/build_extra.py    # nur wenn build_extra.py geändert wurde
python3 tools/build_pages.py    # erzeugt alle Seiten, css/seite.css, Sitemap und 404-Seite
python3 tools/pruefen.py        # findet kaputte Links und fehlende Bilder
```

`index.html` und die Dateien in den Seitenordnern werden erzeugt, dort nichts von Hand ändern.

## Automatik (Reiter „Actions“)

- **Webseite prüfen:** nach jeder Änderung.
- **YouTube-Aufrufzahlen:** täglich, für die Seite YouTube.
- **Satelliten-Bahndaten:** täglich eine Abfrage bei CelesTrak (`tools/observatorium/bahnen_aktualisieren.py`, Katalognummern in `daten/satnr.json`).
- **Weihnachtsgeschenk entfernen:** am 7. Jänner 2027. Danach kann die Datei `.github/workflows/geschenk-entfernen.yml` gelöscht werden.

## Rechte

© 2026 Alberto Janev. Alle Rechte vorbehalten, siehe [LICENSE](LICENSE).

## Stelluxia (/astro/)

Luxi, der Begleiter: Figur `js/kosmo-figur.js` (WebGL, eigener Entwurf), Teilchen und Formen `js/kosmo.js`, Hinweise und Gespräch `js/kosmo-begleiter.js`, Ratgeber `js/kosmo-rat.js`. Wissen in `tools/kosmo/wissen.txt`, danach `python3 tools/kosmo/bauen.py`. Eigene Texte, aus Fachbüchern nur Fakten. Ersatzbild ohne WebGL: `bilder/astro/kosmo.webp`.
- Abzeichen `bilder/astro/stelluxia.svg` (Entwurf in `tools/marke/logo.py`), Auftakt `js/intro.js` + `css/intro.css`: nur beim Öffnen von außen, überspringbar, nichts gespeichert.
- **Countdown** auf der Startseite: `js/countdown.js`, `css/countdown.css`. Erscheint 7 Tage vor dem nächsten Ereignis und verschwindet bei Beginn. Liste bis 2035: `tools/observatorium/countdown.py` erzeugt `js/countdown-daten.js`, Bilder `countdown_bilder.py`. Vorschau mit `/?jetzt=2027-02-19T12:00:00Z`.
- **Übersetzung der Unterseiten** (live, atlas, objekte, ereignisse, rechner, arten, wissen, Planer, Kalender, Principium): `js/uebersetzen.js` mit `js/sprachen/a-<l>.js` und `o-<l>.js`, gebaut von `tools/sprachen/woerter.py` aus `de.txt` (Zeilennummer = Schlüssel), `<l>.txt`, `obj-<l>.txt`, `sternbilder.txt`. Neue Texte kommen in `zusatz.txt`. Fehlendes zeigt `window.__fehlt` in der Konsole.
- **Heute-Planer** auf der Übersicht: `js/heute.js` (Rechnung, Texte in vier Sprachen), `css/heute.css`. Motiv, Ort und Nacht wählen, Antwort lesen. Belichtung, ISO, Himmelshelligkeit: `js/belichtung.js`. Kameras, Objektive, Teleskope: `tools/observatorium/ausruestung.py` erzeugt `js/ausruestung.js` (Objektive teils Lensfun, CC BY-SA 3.0, Nennung nicht entfernen). Milchstraßen-Regeln müssen gleich bleiben wie in `js/planer.js`.
- **Plan zum Herunterladen**: `js/plan.js` zeichnet eine A4-Seite (PDF oder JPG) im Browser; Daten und Texte liefert `planDaten()` in `js/heute.js`. Ablauf: Ort, Wetter (nur nach Tipp), Motiv, Kamera, Plan.
- `js/buehne.js`: Fenster ins All (WebGL, eine Szene je Motiv). `js/warum.js`: Erklärung „Warum dieses Ergebnis?“ mit den eigenen Zahlen.
- **Sprachen** DE, EN, SK, IT, ES, HR, RU: Wörterbücher in `js/sprachen/<sprache>.js` (Teile `seite`, `heute`, `warum`, `namen`), geladen von `js/sprachen/laden.js`. Schlüssel in `seite` = deutscher Text; wer Deutsch ändert, ändert den Schlüssel in allen sechs Dateien mit. EN/SK/IT des Planers stehen direkt in `js/heute.js`.
- `js/ton.js`: Klang im Astro-Bereich (nur Schalter-Klick bei Tasten, kein Hintergrundgeräusch), vollständig im Browser erzeugt, keine Aufnahmen. Ausschalter unten rechts, Zustand nur in der Adresse (`ton=0`).
- Übersicht: `tools/vorlage.html` (Section `astro`). Unterseiten live, atlas, objekte, ereignisse, rechner, arten, wissen: `tools/build_extra.py`, Funktion `ob()`.
- `js/himmel.js`: Rechnung (Sonne, Mond, Planeten), Ortswahl, Himmelsansicht (WebGL + Canvas), Wetterabruf. Darauf bauen `live.js`, `atlas.js`, `objektliste.js` auf. `ereignisliste.js` und `rechner.js` sind eigenständig.
- Daten: `js/katalog.js` (`tools/observatorium/katalog.py`), `js/objekte.js` und `js/ereignisse.js` (`tools/observatorium/listen.py` aus `daten/*.json`), `bilder/astro/himmelskarte.jpg` (`tools/observatorium/karte_*.py`, aus dem ATHYG-Sternkatalog).
- Lizenzen: ATHYG und OpenNGC CC BY-SA 4.0 (gilt auch für `katalog.js`, `objekte.js` und `himmelskarte.jpg`), d3-celestial BSD-3. Nennung auf den Seiten nicht entfernen.
- Der gewählte Ort wandert in der Adresse mit (`#o=…`), es wird nichts gespeichert.
- Look: Kontrollraum in kühlem Dunkelblau (#05080d) mit Eisblau (#6fcbff), kein Gold; Grün, Gelb und Rot nur für Status. Kein NASA-Logo. Schriften Mulish und B612 für Werte (SIL Open Font License, liegen lokal). Auftakt ist Albertos Panorama `pano-nachher.jpg`.
- Bewegung: `js/instrument.js` (Mond im Messring mit echter Lage und Beleuchtung, 3D-Modell der Milchstraße), `js/bewegung.js` (Einblenden), funkelnde Sterne und Sternschnuppe im Auftakt in `js/astro.js`. Alles respektiert `prefers-reduced-motion`. Mondkarte `mond-farbe.jpg`/`mond-hoehe.jpg`: NASA/GSFC/Arizona State University, gemeinfrei.

## Reise durch Galaxie und Sonnensystem
- `js/welten.js` (Übersicht und /astro/wissen/), Planetenszene im Planer in `js/buehne.js`.
- Lernkurse `/astro/lernen/`: Texte in `tools/lernen/texte1.py` und `texte2.py`, Zeichnungen in `bilder.py`, Seiten in `bauen.py`, Versuche und Quiz in `js/lernen.js`. Nach Textänderungen zuerst `python3 tools/lernen/pdf.py` (braucht Playwright), dann `build_extra.py` und `build_pages.py`. Alle Texte sind selbst geschrieben; aus den Fachbüchern stammen nur Fakten. Übersetzungen stehen in `tools/lernen/i18n/` (`kurz.txt` für Oberfläche und Zeichnungen, je eine Datei pro Sprache für die Kurse, gleiche Zeilenfolge wie im Deutschen); prüfen mit `python3 tools/lernen/sprache.py`. Die Seiten liegen unter `/en/astro/lernen/`, `/sk/…` usw., `js/lernen-<sprache>.js` wird erzeugt.
- Raumfahrtdaten `js/raumfahrt.js`: GCAT (Jonathan McDowell), CC BY 4.0, Auswahl und gekürzt; Bahnelemente von CelesTrak (Stand steht in der Datei). Nennung muss auf `/astro/milchstrasse/` bleiben. Neu erzeugen: `tools/observatorium/sonden.py` (Sondenbahnen nach Lambert), danach `tools/observatorium/raumfahrt.py`.
- Planetenkarten `bilder/astro/p-*.webp`, `p-ring.png`, `planeten.webp`: Solar System Scope (aus NASA-Bilddaten), CC BY 4.0, Größe und Farben angepasst. Nennung muss auf den Seiten bleiben. Venuswolken selbst berechnet. Mond: NASA/LRO, gemeinfrei.
- Kometen, Asteroiden und Sternschnuppenströme: `js/kleinkoerper.js` und `bilder/astro/klein/`, erzeugt mit `tools/observatorium/klein/` (Bahnen `bahnen.py` und `daten.py`, Formen `formen.py`; Rohdaten von NASA, CelestiaContent und Stellarium liegen nicht im Repository). Lizenzen je Datei stehen in `LICENSE`; Nennung muss im Datenschutz Punkt 10 und in der Ansicht bleiben.
- Galaxie: `tools/szene/galaxie.c` erzeugt `galaxie.webp` und `galaxie-staub.webp`.

## Luxi, Auftakt, Rechtliches

- Design des Astro-Bereichs: `css/rot.css` (Farben oben), `js/konsole.js` (Himmelskonsole), `js/gehirn.js` (Anzeige während jeder Berechnung).
- Luxi in sieben Sprachen: Antworten `tools/kosmo/wissen.txt` (Deutsch) und `tools/kosmo/i18n/<l>.txt` (gleiche Reihenfolge), Sätze und Suchmuster `tools/kosmo/texte.txt`; `python3 tools/kosmo/bauen.py` erzeugt `js/kosmo/`. Kein KI-Dienst (Entscheidung Alberto, 29.12.2026).
- Auftakt `js/intro.js`: Film `bilder/astro/auftakt-hoch.mp4` und `-quer.mp4`, gerechnet mit `tools/kosmo/auftakt/` (`film.py`, danach ffmpeg, siehe Kopf der Datei). Die Schrift entsteht im Browser in der gewählten Sprache.
- Gerätespeicher: Die Seite speichert nichts auf dem Gerät. Wer etwas speichert oder abruft, muss Datenschutz Punkt 4 anpassen, auch in `js/sprachen/<l>.js`.
