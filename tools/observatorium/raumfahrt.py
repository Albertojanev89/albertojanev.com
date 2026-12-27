"""Erzeugt js/raumfahrt.js: alle NASA-Satelliten, -Raumschiffe und -Sonden mit Start, Ende, Bahn.
Quellen: GCAT (Jonathan McDowell, planet4589.org/space/gcat, CC BY 4.0), aktuelle Bahnelemente (TLE) von CelesTrak, Sondenbahnen aus sonden.py.
Aufruf: python3 raumfahrt.py satcat.tsv currentcat.tsv active.tle sonden.json"""
import sys, re, json, zlib, os
from datetime import datetime, timezone, timedelta
sc, cc, tle, so = sys.argv[1:5]
WURZEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
MON = {m: i+1 for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split())}
def lese(f):
    r = [l.rstrip('\n').split('\t') for l in open(f, encoding='utf-8', errors='replace')]; h = [x.strip('#') for x in r[0]]
    return [{k: v.strip() for k, v in zip(h, x)} for x in r[1:] if not x[0].startswith('#')]
def tag(s):
    m = re.match(r'(\d{4})(?:\s+(\w{3}))?(?:\s+(\d+))?(?:\s+(\d\d)(\d\d))?', s or '')
    if not m: return None
    d = datetime(int(m[1]), MON.get(m[2], 7), int(m[3] or 15), int(m[4] or 12), int(m[5] or 0)); return round((d-datetime(2000, 1, 1, 12)).total_seconds()/86400, 2)
NASA = {'GSFC', 'JSC', 'JPL', 'JPLA', 'ARC', 'LARCN', 'MSFC', 'NASA', 'LERC', 'GRC', 'KSC', 'WFF', 'MSC'}
cur = {x['JCAT']: x for x in lese(cc)}
T = {}
z = open(tle).read().split('\n')
for i in range(0, len(z)-2, 3):
    a, b = z[i+1], z[i+2]
    if a[:2] != '1 ': continue
    y = int(a[18:20]); ep = (datetime(2000+y if y < 57 else 1900+y, 1, 1)-datetime(2000, 1, 1, 12)).total_seconds()/86400+float(a[20:32])-1
    T[int(a[2:7])] = [round(ep, 5), float(b[8:16]), float(b[17:25]), float('.'+b[26:33].strip()), float(b[34:42]), float(b[43:51]), float(b[52:63]), float(a[33:43])]
NAME = {'S25544': 'ISS (Raumstation)', 'S33053': 'Fermi', 'S25867': 'Chandra', 'S20580': 'Hubble', 'S06633': 'Skylab', 'S00004': 'Explorer 1', 'S00005': 'Vanguard 1'}
MENSCH = re.compile(r'\(STS-|Gemini (III|IV|V|X)|Gemini-|Skylab SL|Apollo (?!BP|LTA|[1-6]( |$))|Friendship|Aurora 7|Sigma 7|Faith 7|ISS|ASTP|Skylab Orbital|Orion')
E = []; weg = {}
for s in lese(sc):
    if not s['Type'].startswith('P') or not set(re.split(r'[/+]', s['Owner'])) & NASA: continue
    c = cur.get(s['JCAT'], {}); st = c.get('ExpandedStatus', '')
    if s['OpOrbit'] in ('EEO', 'CLO') or re.search(r'solar orbit|Luna|lunar|Mars|Venus|SEL|Mercury|Jupiter|Saturn', st): weg[s['Name']] = weg.get(s['Name'], 0)+1; continue
    try: p, a, i = float(s['Perigee']), float(s['Apogee']), float(s['Inc'])
    except ValueError: continue
    if a < 100 or a < p: continue
    t0 = tag(s['SDate']) or tag(s['LDate']); lt = tag(s['LDate']); t0 = lt if t0 is None or s['SDate'].count(' ') < 3 else t0
    ende = tag(c.get('DDate')) if re.search('Reentered|Landed|Deorbited|Lost', st) or (c.get('DDate', '-') != '-' and not re.search('orbit', st)) else None
    art = 2 if re.search('Landed', st) else 1 if ende else 0
    if s['Status'] in ('ATT', 'DK', 'GRP') and s['JCAT'] not in NAME and not ende and re.search('Module|Node|Destiny|Unity|Harmony|Tranquility|Quest|Truss|MPLM|Cupola', s['Name']+s['PLName']): continue
    if ende is not None and ende < t0: ende = t0+.01
    n = NAME.get(s['JCAT'], s['Name']); k = T.get(int(s['Satcat'])) if s['Satcat'].isdigit() else None
    E.append([n, round(t0, 2), ende or 0, round(p), round(a), round(i, 1), art, 1 if MENSCH.search(n) else 0, k or 0])
E.sort(key=lambda x: x[1]); gl = {}
for e in E: gl[e[0]] = gl.get(e[0], 0)+1
D = json.load(open(so))
def tg(x): return round((datetime.strptime(x, '%Y-%m-%d')-datetime(2000, 1, 1, 12)).total_seconds()/86400+.5, 2)
# Mond: Name, Start, Ankunft, Abflug oder Ende, Rückkehr zur Erde, 0 Landung/Aufschlag 1 Umlaufbahn 2 Vorbeiflug, Menschen
M = [[n, tg(a), tg(b), tg(c) if c else 0, tg(d) if d else 0, k, m] for n, a, b, c, d, k, m in [
 ('Ranger 7', '1964-07-28', '1964-07-31', '1964-07-31', '', 0, 0), ('Ranger 8', '1965-02-17', '1965-02-20', '1965-02-20', '', 0, 0), ('Ranger 9', '1965-03-21', '1965-03-24', '1965-03-24', '', 0, 0),
 ('Surveyor 1', '1966-05-30', '1966-06-02', '1967-01-07', '', 0, 0), ('Lunar Orbiter 1', '1966-08-10', '1966-08-14', '1966-10-29', '', 1, 0), ('Lunar Orbiter 2', '1966-11-06', '1966-11-10', '1967-10-11', '', 1, 0), ('Lunar Orbiter 3', '1967-02-05', '1967-02-08', '1967-10-09', '', 1, 0),
 ('Surveyor 3', '1967-04-17', '1967-04-20', '1967-05-04', '', 0, 0), ('Lunar Orbiter 4', '1967-05-04', '1967-05-08', '1967-07-17', '', 1, 0), ('Explorer 35', '1967-07-19', '1967-07-22', '1973-06-24', '', 1, 0), ('Lunar Orbiter 5', '1967-08-01', '1967-08-05', '1968-01-31', '', 1, 0),
 ('Surveyor 5', '1967-09-08', '1967-09-11', '1967-12-17', '', 0, 0), ('Surveyor 6', '1967-11-07', '1967-11-10', '1967-12-14', '', 0, 0), ('Surveyor 7', '1968-01-07', '1968-01-10', '1968-02-21', '', 0, 0),
 ('Apollo 8', '1968-12-21', '1968-12-24', '1968-12-25', '1968-12-27', 1, 1), ('Apollo 10', '1969-05-18', '1969-05-21', '1969-05-24', '1969-05-26', 1, 1), ('Apollo 11', '1969-07-16', '1969-07-19', '1969-07-22', '1969-07-24', 1, 1), ('Apollo 12', '1969-11-14', '1969-11-18', '1969-11-21', '1969-11-24', 1, 1),
 ('Apollo 13', '1970-04-11', '1970-04-15', '1970-04-15', '1970-04-17', 2, 1), ('Apollo 14', '1971-01-31', '1971-02-04', '1971-02-07', '1971-02-09', 1, 1), ('Apollo 15', '1971-07-26', '1971-07-29', '1971-08-04', '1971-08-07', 1, 1), ('Apollo 16', '1972-04-16', '1972-04-19', '1972-04-25', '1972-04-27', 1, 1), ('Apollo 17', '1972-12-07', '1972-12-10', '1972-12-16', '1972-12-19', 1, 1),
 ('Lunar Prospector', '1998-01-07', '1998-01-11', '1999-07-31', '', 1, 0), ('Lunar Reconnaissance Orbiter', '2009-06-18', '2009-06-23', '', '', 1, 0), ('LCROSS', '2009-06-18', '2009-10-09', '2009-10-09', '', 0, 0), ('ARTEMIS P1', '2010-08-25', '2011-06-27', '', '', 1, 0), ('ARTEMIS P2', '2010-10-22', '2011-07-17', '', '', 1, 0),
 ('GRAIL (Ebb, Flow)', '2011-09-10', '2011-12-31', '2012-12-17', '', 1, 0), ('LADEE', '2013-09-07', '2013-10-06', '2014-04-18', '', 1, 0), ('CAPSTONE', '2022-06-28', '2022-11-14', '', '', 1, 0), ('Artemis I', '2022-11-16', '2022-11-21', '2022-12-05', '2022-12-11', 1, 0), ('Artemis II', '2026-04-01', '2026-04-06', '2026-04-06', '2026-04-10', 2, 1)]]
# Lagrange-Punkte: Name, Start, Ankunft, Ende, 1 oder 2
P = [[n, tg(a), tg(b), tg(c) if c else 0, l] for n, a, b, c, l in [('ISEE-3', '1978-08-12', '1978-11-20', '1982-06-10', 1), ('Wind', '1994-11-01', '2004-05-01', '', 1), ('ACE', '1997-08-25', '1997-12-12', '', 1), ('WMAP', '2001-06-30', '2001-10-01', '2010-10-20', 2), ('Genesis', '2001-08-08', '2001-11-16', '2004-04-22', 1), ('James Webb', '2021-12-25', '2022-01-24', '', 2), ('IMAP', '2025-09-24', '2026-01-10', '', 1), ('Carruthers', '2025-09-24', '2026-01-08', '', 1), ('Roman', '2026-08-30', '2026-09-30', '', 2)]]
hier = datetime.now(timezone.utc)
stand = datetime.strptime(os.environ['STAND'], '%Y-%m-%d') if os.environ.get('STAND') else hier
j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(WURZEL, 'js', 'raumfahrt.js'), 'w', encoding='utf-8').write('/* Erzeugt von tools/observatorium/raumfahrt.py. Satelliten: GCAT (Jonathan McDowell, planet4589.org/space/gcat), CC BY 4.0, Auswahl und gekürzt; Bahnelemente: CelesTrak. Sonden: eigene Berechnung.\n   e: Name, Start, Ende (0 = noch oben), tiefster und höchster Punkt km, Neigung, 0 oben 1 verglüht 2 gelandet, 1 = mit Menschen, [Epoche, Neigung, Knoten, Exzentrizität, Perigäum, Anomalie, Umläufe je Tag, Abbremsung]\n   Zeiten in Tagen seit 1.1.2000, 12 Uhr UTC */\nwindow.RAUMFAHRT={stand:'+j(stand.strftime('%Y-%m-%d'))+',e:['+',\n'.join(j(e) for e in E)+'],\nd:'+j(D)+',\nm:'+j(M)+',\nl:'+j(P)+'};\n')
print(len(E), 'Erdsatelliten,', sum(1 for e in E if not e[2]), 'noch oben,', sum(1 for e in E if e[8]), 'mit aktuellen Elementen,', len(D), 'Sonden,', os.path.getsize(os.path.join(WURZEL, 'js', 'raumfahrt.js')))
if '-v' in sys.argv:
    print([k for k, v in weg.items()]); print([e[0] for e in E if not e[2] and not e[8]][:80]); print([k for k, v in gl.items() if v > 1][:20]); print([e[:8] for e in E if e[7]][:8])
