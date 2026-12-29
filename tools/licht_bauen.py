#!/usr/bin/env python3
"""Erzeugt js/licht/0.js bis 11.js: alle Orte der Welt ab 3000 Einwohnern in Streifen von 30 Grad Länge, für die Schätzung der Himmelshelligkeit
(js/lichtrat.js). Orte und Einwohner: GeoNames (geonames.org), CC BY 4.0. Braucht: pip install geonamescache. Stadtteile innerhalb größerer Städte entfallen.
tools/licht_laender.json: wie hell Orte eines Landes je Einwohner leuchten, verglichen mit Deutschland und Österreich, begrenzt auf 0,3 bis 2,5;
gemessen an der Nachtlichterkarte der NASA (gemeinfrei, Fassung mit 4096 x 2048 Punkten).
Format je Ort: Breite (Differenz, Schritt 0,02 Grad), Länge (Schritt 0,02 Grad), Einwohner in Hundert zur Basis 36, letzte Stelle = 12 + 4 log2(Länderfaktor)."""
import collections, glob, json, math, os, geonamescache
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = json.load(open(R + '/tools/licht_laender.json'))
Z = '0123456789abcdefghijklmnopqrstuvwxyz'
def b36(n):
    s = ''
    while True:
        n, r = divmod(n, 36); s = Z[r] + s
        if not n: return s
def orte(ab=3000):
    o = json.load(open(os.path.join(os.path.dirname(geonamescache.__file__), 'data', 'cities500.json'))); o = list(o.values()) if isinstance(o, dict) else o; G = collections.defaultdict(list)
    for x in sorted(o, key=lambda x: -x['population']):
        la, lo, p = x['latitude'], x['longitude'], x['population']
        if p < ab: break
        k = (int(la // .5), int(lo // .5))
        if any(math.hypot((la - q[0]) * 110.57, (lo - q[1]) * 111.32 * math.cos(math.radians(la))) < 1.1 * math.sqrt(q[2] / 2500 / math.pi) for a in (-1, 0, 1) for b in (-1, 0, 1) for q in G[(k[0] + a, k[1] + b)]): continue
        G[k].append((la, lo, p)); yield la, lo, p, x['countrycode']
if __name__ == '__main__':
    B = collections.defaultdict(list); n = 0
    for la, lo, p, c in orte(): B[int((lo + 180) // 30) % 12].append((round((la + 90) * 50), round((lo + 180) * 50), round(p / 100), 12 + round(4 * math.log2(F.get(c, 1))))); n += 1
    os.makedirs(R + '/js/licht', exist_ok=True)
    for b in range(12):
        v, aus = 0, []
        for a, l, p, f in sorted(B[b]): aus.append((b36(a - v) if a > v else '') + ',' + b36(l) + ',' + b36(p) + Z[f]); v = a
        open(R + '/js/licht/%d.js' % b, 'w').write('/* Automatisch erzeugt mit tools/licht_bauen.py. Einwohnerzahlen: GeoNames (geonames.org), CC BY 4.0, gerundet */\n(window.LICHTORTE=window.LICHTORTE||{})[%d]="%s";\n' % (b, ';'.join(aus)))
    print(n, 'Orte', {b: os.path.getsize(R + '/js/licht/%d.js' % b) // 1000 for b in range(12)}, 'kB')
