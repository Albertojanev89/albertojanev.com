#!/usr/bin/env python3
"""Entfernt das Weihnachtsgeschenk 2026 vollständig (PDF, Bereich, Knopf, Dateien) – frühestens ab 7.1.2027.

Aufruf:  python3 tools/geschenk_entfernen.py            (tut vor dem 7.1.2027 nichts)
         python3 tools/geschenk_entfernen.py --sofort   (ohne Datumsprüfung, zum Testen)
Danach tools/build_pages.py ausführen.
"""
import json, os, re, shutil, sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
if '--sofort' not in sys.argv and datetime.now(timezone.utc) < datetime(2027, 1, 6, 23, 0, tzinfo=timezone.utc):
    print('Noch zu früh: Das Geschenk läuft bis einschließlich 6. Jänner 2027.')
    sys.exit(0)
V = 'tools/vorlage.html'
s = open(V, encoding='utf-8').read()
if 'GESCHENK ANFANG' not in s:
    print('Geschenk ist schon entfernt.')
    sys.exit(0)
for muster in (r'[ \t]*<!-- GESCHENK ANFANG.*?GESCHENK ENDE -->\n?', r'<a class="btn-p gs-hero" id="gsHero".*?</a>',
               r'<link rel="stylesheet" href="/css/geschenk\.css[^"]*">\n', r'<script src="/js/geschenk\.js[^"]*"></script>\n'):
    s, n = re.subn(muster, '', s, flags=re.S)
    if n != 1:
        sys.exit('FEHLER: %s kommt %d-mal vor, nichts geändert' % (muster, n))
p = open('tools/pages.json', encoding='utf-8').read()
p = re.sub(r'\n[^\n]*"css/geschenk\.css"[^\n]*"js/geschenk\.js"[^\n]*', '', p)
json.loads(p)
open(V, 'w', encoding='utf-8').write(s)
open('tools/pages.json', 'w', encoding='utf-8').write(p)
shutil.rmtree('geschenk', ignore_errors=True)
for f in ('css/geschenk.css', 'js/geschenk.js', 'bilder/girlande.svg'):
    if os.path.exists(f):
        os.remove(f)
print('Geschenk entfernt.')
