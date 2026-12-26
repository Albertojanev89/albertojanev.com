#!/usr/bin/env python3
"""Erzeugt js/katalog.js: Sterne bis 6,5 mag, Sternnamen, 88 Sternbilder, Sternmuster.
Quellen (vorher klonen, Ordner als 1. Argument): ATHYG (athyg.npy: ra, de, mag, B-V), d3-celestial/data.
Lizenz der erzeugten Datei: CC BY-SA 4.0 (wegen ATHYG)."""
import json, os, sys
import numpy as np
K = sys.argv[1]; D = K + '/d3-celestial/data/'
J = lambda n: json.load(open(D + n))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
a = np.load(K + '/athyg.npy'); a = a[(a[:, 2] > -5) & (a[:, 2] <= 6.5)]; a = a[np.argsort(a[:, 2])]
ci = np.where(np.isfinite(a[:, 3]), a[:, 3], .6)
C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
def b64(v, n):
    s = ''
    for _ in range(n): s = C[v & 63] + s; v >>= 6
    return s
# ra, de je 18 Bit (rund 5 Bogensekunden), mag 0..63 von -1,5 in 1/8, Farbe 0..63 von -0,4 bis 2,2
st = ''.join(b64(int(r / 360 * 262143 + .5), 3) + b64(int((d + 90) / 180 * 262143 + .5), 3) + C[min(63, max(0, round((m + 1.5) * 63 / 8)))] + C[min(63, max(0, round((c + .4) * 63 / 2.6)))] for r, d, m, c in zip(a[:, 0], a[:, 1], a[:, 2], ci))
DE = {'Betelgeuse': 'Beteigeuze', 'Capella': 'Kapella', 'Vega': 'Wega', 'Altair': 'Atair', 'Arcturus': 'Arktur', 'Castor': 'Kastor', 'Procyon': 'Prokyon', 'Alpha Centauri': 'Alpha Centauri', 'Rigil Kentaurus': 'Alpha Centauri', 'Thuban': 'Thuban', 'Polaris': 'Polarstern', 'Pleione': '', 'Alpheratz': 'Sirrah'}
nm = J('starnames.json'); hip = {f['id']: f for f in J('stars.6.json')['features']}
nam = []
for h, v in nm.items():
    f = hip.get(int(h)); n = DE.get(v.get('name'), v.get('name'))
    if not f: continue
    m = f['properties']['mag']
    if n and m <= 4.6 or (v.get('bayer') and m <= 3.5):
        r, d = f['geometry']['coordinates']
        nam.append([round(r % 360, 2), round(d, 2), round(m, 1), n or '', (v.get('bayer') or '')[:3], v.get('c', '')])
nam.sort(key=lambda x: x[2])
ST = {'Goldfisch': 'Schwertfisch', 'Phoenix': 'Phönix', 'Kleine Männliche Wasserschlange': 'Kleine Wasserschlange', 'Kiel des Schiffs': 'Kiel des Schiffs'}
bild = []; L = {f['id']: f['geometry']['coordinates'] for f in J('constellations.lines.json')['features']}
for f in J('constellations.json')['features']:
    p = f['properties']; r, d = f['geometry']['coordinates']
    if f['id'] in [b[0] for b in bild]:
        continue  # Schlange: zweiter Teil, Linien sind schon dabei
    bild.append([f['id'], ST.get(p['de'].replace('\u2005', ' '), p['de'].replace('\u2005', ' ')), p['la'].replace('\u2005', ' '), round(r % 360, 1), round(d, 1), [[c for q in l for c in (round(q[0] % 360, 2), round(q[1], 2))] for l in L.get(f['id'], [])], int(p.get('rank') or 3)])
MU = {'Big Dipper': 'Großer Wagen', 'Little Dipper': 'Kleiner Wagen', "The Queen's 'W'": 'Himmels-W', 'Belt': 'Oriongürtel', 'Winter Hexagon': 'Wintersechseck', 'Great Diamond': 'Diamant der Jungfrau', 'The Sickle': 'Sichel des Löwen', 'Summer Triangle': 'Sommerdreieck', 'Pegasus Square': 'Herbstviereck', 'Teapot': 'Teekanne', 'Southern Cross': 'Kreuz des Südens', 'False Cross': 'Falsches Kreuz', 'Keystone': 'Schlussstein des Herkules', 'Winter Triangle': 'Winterdreieck', 'Circlet of Pisces': 'Ring der Fische'}
mu = []
for f in J('asterisms.json')['features']:
    n = MU.get(f['properties']['n'])
    if n and f['geometry']:
        g = f['geometry']['coordinates']
        mu.append([n, [[c for q in l for c in (round(q[0] % 360, 2), round(q[1], 2))] for l in g]])
js = '/* Automatisch erzeugt mit tools/observatorium/katalog.py. Sterne: ATHYG (astronexus), CC BY-SA 4.0. Sternbilder: d3-celestial (Olaf Frohn), BSD-3. Diese Datei: CC BY-SA 4.0 */\n'
js += 'window.KATALOG=' + json.dumps({'sterne': st, 'namen': nam, 'bilder': bild, 'muster': mu}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(ROOT + '/js/katalog.js', 'w', encoding='utf-8').write(js)
print(len(a), 'Sterne', len(nam), 'Namen', len(bild), 'Bilder', [b[0] for b in bild if not b[5]], len(mu), 'Muster', len(js))
print([b[1] for b in bild])
