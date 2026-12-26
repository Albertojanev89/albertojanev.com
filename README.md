# albertojanev.com

Webseite von **Alberto Janev**: Fotografie-Mentor, Autor von *Principium*, Skylum Partner & Ambassador.
Live unter <https://albertojanev.com>, gehostet mit GitHub Pages. Ohne Cookies, Tracking oder fremde Server.

## Etwas ändern

| Was | Wo |
|---|---|
| Texte und Aufbau aller Seiten, Menü | `tools/vorlage.html` |
| Seitentitel und Beschreibungen für Google | `tools/pages.json` |
| Fotos, Videos, Produkte, Übersetzungen | `js/app.js` |
| Principium-Seite und Milchstraßen-Kalender | `tools/build_extra.py` |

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
- **Weihnachtsgeschenk entfernen:** am 7. Jänner 2027. Danach kann die Datei `.github/workflows/geschenk-entfernen.yml` gelöscht werden.

## Rechte

© 2026 Alberto Janev. Alle Rechte vorbehalten, siehe [LICENSE](LICENSE).
