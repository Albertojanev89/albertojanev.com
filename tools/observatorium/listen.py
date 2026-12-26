#!/usr/bin/env python3
"""Erzeugt js/objekte.js (Deep-Sky, aus daten/objekte.json) und js/ereignisse.js (aus daten/ereignisse.json).
Positionen, Größen: OpenNGC (Mattia Verga), CC BY-SA 4.0, ergänzt und korrigiert; Entfernungen gerundet. Ereignisse: gerechnet mit JPL-Bahndaten."""
import json, os
from datetime import datetime, timezone
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(D))
O = json.load(open(D + '/daten/objekte.json')); E = json.load(open(D + '/daten/ereignisse.json'))
R1 = 'M8 M31 M42 M45 M13 C20 IC1805 C92 LMC RhoOph'.split()
R2 = 'M8 M16 M17 M20 M22 M24 M27 M33 M44 M51 M57 M81 M101 M104 M6 M7 M11 C14 C49 C80 C106 C99 C77 C41 SMC C103 NGC1499 B33 NGC2264 IC1396 Cirrusnebel C63 Sh2-276 SagittariusWolke Schildwolke'.split()
def rang(o):
    if o['id'] in R1: return 1
    if o['id'] in R2: return 2
    m = o['mag'] if o['mag'] is not None else 99
    if o['schwer'] == 1 and (m <= 6.6 or max(o['gr']) >= 40): return 3
    return 4
F = ['id', 'ngc', 'c', 'name', 'typ', 'ra', 'de', 'gr', 'gr2', 'mag', 'stb', 'ly', 'text', 'brenn', 'schwer', 'filter', 'rang']
rows = []
for o in O:
    v = dict(o, gr=o['gr'][0], gr2=o['gr'][1], ra=round(o['ra'], 3), de=round(o['de'], 3), rang=rang(o))
    nm = v['name'] if v['name'].replace(' ', '') not in (v['id'], v.get('ngc')) else ''
    v['name'] = nm; v['filter'] = {'keiner': 0, 'Dualband/Hα hilfreich': 1, 'dunkler Himmel nötig': 2}[v['filter']]
    rows.append([v.get(f) for f in F])
open(ROOT + '/js/objekte.js', 'w', encoding='utf-8').write('/* Automatisch erzeugt mit tools/observatorium/listen.py. Grundlage: OpenNGC (Mattia Verga), CC BY-SA 4.0, ergänzt. Diese Datei: CC BY-SA 4.0 */\nwindow.OBJFELD=%s;\nwindow.OBJEKTE=%s;\n' % (json.dumps(F), json.dumps(rows, ensure_ascii=False, separators=(',', ':'))))
A = {'mofi': 0, 'sofi': 1, 'meteore': 2, 'opposition': 3, 'konjunktion': 4, 'elongation': 5, 'supermond': 6, 'minimond': 6, 'jahreszeit': 7}
S = {'sichtbar': 1, 'teilweise': 2, 'nicht sichtbar': 0, None: 3}
ev = []
for e in E:
    t = int(datetime.strptime(e['t'], '%Y-%m-%dT%H:%MZ').replace(tzinfo=timezone.utc).timestamp() / 60)
    d = e['daten']; x = 0
    if e['art'] == 'meteore' and d.get('beste_zeit_utc'): x = int(datetime.strptime(d['beste_zeit_utc'], '%Y-%m-%dT%H:%MZ').replace(tzinfo=timezone.utc).timestamp() / 60)
    if e['art'] == 'elongation': e['titel'] = '%s am weitesten von der Sonne (%s)' % (d['planet'], d['himmel'])
    ev.append([t, A[e['art']], e['titel'], e['info'].replace('; in Schärding', '; in Oberösterreich'), S[e['oesterreich']], x])
    ev[-1][3] = ev[-1][3].replace('zu Beginn der bürgerlichen Dämmerung', 'rund eine halbe Stunde vor Sonnenaufgang').replace('am Ende der bürgerlichen Dämmerung', 'rund eine halbe Stunde nach Sonnenuntergang').replace('Radiant dann', 'Ausstrahlungspunkt dann')
    if e['art'] == 'opposition': ev[-1][2] = d['planet'] + ' am besten zu sehen (Opposition)'
open(ROOT + '/js/ereignisse.js', 'w', encoding='utf-8').write('/* Automatisch erzeugt mit tools/observatorium/listen.py, gerechnet mit JPL-Bahndaten: Minuten seit 1970 (UTC), Art, Titel, Text, Österreich (1 ja, 2 teilweise, 0 nein, 3 egal), beste Zeit */\nwindow.EREIGNISSE=%s;\n' % json.dumps(ev, ensure_ascii=False, separators=(',', ':')))
print(len(rows), len(ev), [sum(r[-1] == k for r in rows) for k in (1, 2, 3, 4)])
