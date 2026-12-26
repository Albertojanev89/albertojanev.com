# 3D-Szene und Bilder des Astro-Bereichs (nur Quellen, werden auf der Webseite nicht geladen)

- `land.c` + `pack.py`: berechnen die Landschaft (`land-farbe.jpg`, `land-form.jpg`, `land-maske.png`) und die Horizontlinie für `js/sterne.js`.
- `bh.c` + `bhp.py`: berechnen das schwarze Loch (`loch.webp`, `loch-hoch.webp`), Schwarzschild-Metrik, Scheibe ab 3 Schwarzschildradien, dahinter Albertos Milchstraße.
- `karte_*.py`: richten Albertos Fotos an echten Sternen aus und erzeugen `milchstrasse-karte.jpg` (Sternliste aus dem Projekt esa/tetra3).
- Die Szene selbst wird live in `js/planer.js` gezeichnet (WebGL).
