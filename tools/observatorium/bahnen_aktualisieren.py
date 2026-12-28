#!/usr/bin/env python3
"""Holt einmal am Tag die aktuellen Bahnelemente von CelesTrak und schreibt sie in js/raumfahrt.js (GitHub-Workflow bahndaten.yml).
Eine einzige Abfrage (alle aktiven Satelliten als CSV, komprimiert), wie es die Nutzungsregeln von CelesTrak verlangen. Regeln: https://celestrak.org/usage-policy.php
Jede Antwort außer 200 bricht ab, ohne neuen Versuch; GitHub meldet den Fehler per E-Mail. Bei einem
Fehler bleibt die alte Datei unverändert. Aufruf: python3 tools/observatorium/bahnen_aktualisieren.py [lokale.csv]"""
import csv, gzip, io, json, os, sys, urllib.request
from datetime import datetime, timezone
D = os.path.dirname(os.path.abspath(__file__)); JS = os.path.join(os.path.dirname(os.path.dirname(D)), 'js/raumfahrt.js')
URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=csv'
if len(sys.argv) > 1: roh = open(sys.argv[1], 'rb').read()
else:
    r = urllib.request.Request(URL, headers={'Accept-Encoding': 'gzip', 'User-Agent': 'albertojanev.com (taegliche Aktualisierung, albertojanev35@gmail.com)'})
    class Halt(urllib.request.HTTPRedirectHandler):   # Regel von CelesTrak: bei 301 die Adresse im Skript ändern
        def redirect_request(self, *x): return None
    with urllib.request.build_opener(Halt).open(r, timeout=90) as a: roh = a.read(); roh = gzip.decompress(roh) if a.headers.get('Content-Encoding') == 'gzip' else roh
N = {}
for z in csv.DictReader(io.StringIO(roh.decode('utf-8'))):
    e = datetime.fromisoformat(z['EPOCH']); ep = (e - datetime(2000, 1, 1, 12)).total_seconds() / 86400
    N[int(z['NORAD_CAT_ID'])] = [round(ep, 5), *(float(z[k]) for k in ('INCLINATION', 'RA_OF_ASC_NODE', 'ECCENTRICITY', 'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'MEAN_MOTION', 'MEAN_MOTION_DOT'))]
if len(N) < 1000 and len(sys.argv) < 2: sys.exit('Zu wenige Datensätze (%d), nichts geändert' % len(N))
s = open(JS, encoding='utf-8').read(); i = s.index('e:[') + 2; j = s.index(',\nd:['); E = json.loads(s[i:j])
NR = {(n, t): k for n, t, k in json.load(open(D + '/daten/satnr.json', encoding='utf-8'))}; neu = 0
for e in E:
    k = NR.get((e[0], e[1]))
    if k and k in N and not e[2] and e[8] and N[k][0] > e[8][0]: e[8] = N[k]; neu += 1
if neu:
    s = s[:i] + '[' + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in E) + ']' + s[j:]
    a = s.index('stand:"') + 7; s = s[:a] + datetime.now(timezone.utc).strftime('%Y-%m-%d') + s[a + 10:]; open(JS, 'w', encoding='utf-8', newline='\n').write(s)
print(neu, 'von', len(NR), 'Satelliten aktualisiert')
