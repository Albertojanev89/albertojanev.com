#!/usr/bin/env python3
"""Erzeugt js/orte/: alle Städte, Dörfer und Weiler der Welt für die Ortssuche (js/standort.js), aufgeteilt nach Wortanfang.
Quelle: OSMNames v2.0.4 (github.com/OSMNames/OSMNames, planet-latest_geonames.tsv.gz), abgeleitet aus OpenStreetMap, © OpenStreetMap-Mitwirkende, ODbL 1.0.
Die erzeugten Dateien stehen deshalb ebenfalls unter der ODbL 1.0.
Aufruf: orte_welt.py <planet-latest_geonames.tsv.gz oder Zeilenauszug .tsv[.gz] ...> [--ziel Ordner] [--laender at,de,...] [--max Zeichen]
js/orte/g/ stammt aus GeoNames (siehe staedte()) und steht unter CC BY 4.0.
Aufbau: karte.js  window.ORTW = {t: Teile (Schlüssel, die es als Datei gibt), s: Regionen 'Region|Land'}; <schlüssel>.js  Zeilen Name|LLLOOOwSSSk: Breite und Länge (0,01 Grad, je 3 Stellen Basis 36),
Gewicht 0 bis 9, Region (3 Stellen), Bezirk (Rest, Nummer in der eigenen Bezirksliste)."""
import collections, gzip, math, os, re, shutil, sys, unicodedata
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); Z36 = '0123456789abcdefghijklmnopqrstuvwxyz'
def b36(n, k=0):
    s = ''
    while n or not s: n, r = divmod(n, 36); s = Z36[r] + s
    return s.rjust(k, '0')
SON = str.maketrans({'ß': 'ss', 'ł': 'l', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'æ': 'ae', 'œ': 'oe', 'ı': 'i', 'þ': 'th', '-': ' ', '–': ' ', "'": '', '’': '', 'ʻ': '', '`': ''})
def falt(s):   # gleich wie falt() in js/standort.js
    s = re.sub(r'(^|\s)st\.?\s', r'\1sankt ', s.lower().translate(SON)); s = unicodedata.normalize('NFD', s); s = re.sub(r'\s+', ' ', ''.join(c for c in s if not 0x300 <= ord(c) <= 0x36f)); i = 0
    while i < len(s) and not s[i].isalnum(): i += 1
    return s[i:].strip()
def oben(k): return k[0] if k[0] in LAT else '~%x' % (ord(k[0]) >> 7)   # fremde Schriften gruppenweise
LAT = 'abcdefghijklmnopqrstuvwxyz0123456789'
def datei(k): return ''.join(c if 'a' <= c <= 'z' or '0' <= c <= '9' else '_' if c == ' ' else '-%x-' % ord(c) for c in k) if k[0] != '~' else '0-' + k[1:]
REG = {'Upper Austria': 'Oberösterreich', 'Lower Austria': 'Niederösterreich', 'Styria': 'Steiermark', 'Carinthia': 'Kärnten', 'Tyrol': 'Tirol', 'Vienna': 'Wien', 'Bavaria': 'Bayern', 'Lower Saxony': 'Niedersachsen', 'Saxony': 'Sachsen', 'Saxony-Anhalt': 'Sachsen-Anhalt', 'North Rhine-Westphalia': 'Nordrhein-Westfalen', 'Rhineland-Palatinate': 'Rheinland-Pfalz', 'Hesse': 'Hessen', 'Thuringia': 'Thüringen', 'Mecklenburg-Vorpommern': 'Mecklenburg-Vorpommern'}
GEW = {'city': 6, 'town': 4, 'borough': 3, 'village': 2, 'suburb': 2, 'quarter': 1, 'hamlet': 1, 'island': 1}
sauber = lambda s: re.sub(r'[|\\\n\r"]', ' ', s).strip()
def latein(s): return bool(s) and all(ord(c) < 0x250 or 0x1e00 <= ord(c) <= 0x1eff or c in "’'-–" for c in s)
def lesen(dateien, nur):
    for d in dateien:
        for z in (gzip.open(d, 'rt', encoding='utf-8') if d.endswith('.gz') else open(d, encoding='utf-8')):
            a = z.rstrip('\n').split('\t')
            if len(a) < 16 or a[4] not in ('place', 'boundary') or (nur and a[15] not in nur) or not a[15]: continue
            try: lo, la, ra, im = float(a[6]), float(a[7]), int(a[8] or 0), float(a[9] or 0)
            except ValueError: continue
            if a[4] == 'place':
                if a[5] not in GEW: continue
                g = GEW[a[5]]; vor = 0
            else:
                if a[5] != 'administrative': continue
                if not (16 <= ra <= 20 or (12 <= ra < 16 and im >= .5)): continue
                g = 2; vor = 1 if ra >= 16 else 2
            yield sauber(a[0]), a[1], la, lo, min(9, g + max(0, round((im - .28) * 8))), vor, sauber(a[13]), sauber(a[12]), a[15], im
def main():
    A = sys.argv[1:]; opt = lambda n, v: A.pop(A.index(n) + 1) if n in A else v
    ziel = opt('--ziel', R + '/js/orte'); nur = set(filter(None, opt('--laender', '').split(','))); mx = int(opt('--max', '180000')); D = [x for x in A if not x.startswith('--')]
    E = sorted(lesen(D, nur), key=lambda e: (e[5], -e[4])); print(len(E), 'gelesen'); G = collections.defaultdict(list); O = []
    for n, alt, la, lo, w, vor, st, be, cc, im in E:   # gleicher Name in der Nähe: nur einmal (Ort vor Gemeindefläche)
        k = falt(n)
        if len(k) < 1: continue
        r = 6 if vor == 0 else 14 if vor == 1 else 40; x = next((q for q in G[k] if math.hypot((q[0] - la) * 111, (q[1] - lo) * 111 * math.cos(math.radians(la))) < r), None)
        if x: y = O[x[2]]; y[4] = max(y[4], w); y[8] = max(y[8], im); y[1] = y[1] if len(y[1]) >= len(alt) else alt; continue
        G[k].append((la, lo, len(O))); O.append([n, alt, la, lo, w, st, be, cc, im])
    print(len(O), 'Orte'); S, SL = {}, []; T = collections.defaultdict(list)
    for n, alt, la, lo, w, st, be, cc, im in O:
        s = REG.get(st, st) if cc in ('at', 'de') else st; s = s + '|' + cc.upper()
        if s not in S: S[s] = len(SL); SL.append(s)
        namen = [n]; al = [q.strip() for q in alt.split(',') if q.strip()]
        if not latein(n): namen += [sauber(q) + ' (' + n + ')' for q in al if latein(q)][:2]
        for q in re.split(r'\s+[-–/]\s+|/', n)[1:]:
            if len(q) > 2: namen.append(q + ' (' + n + ')')
        ges = set()
        for q in namen:
            k = falt(q)
            if k and k not in ges: ges.add(k); T[oben(k)].append((k, q, la, lo, w, S[s], '' if be in (st, n) else be))
    shutil.rmtree(ziel, ignore_errors=True); ausgabe(ziel, T, SL, mx, 'ORTT', 'ORTW', '/* Automatisch erzeugt mit tools/orte_welt.py. © OpenStreetMap-Mitwirkende, ODbL 1.0 (openstreetmap.org/copyright). Diese Datei: ODbL 1.0 */\n')
    staedte(ziel + '/g', nur)
def staedte(ziel, nur):
    """js/orte/g/: Orte ab 500 Einwohnern mit Zeitzone und Namen in anderen Sprachen (Κέρκυρα, 東京). Eigene Sammlung neben der aus OpenStreetMap, nicht mit ihr vermischt. GeoNames (geonames.org), CC BY 4.0, über pip geonamescache"""
    import geonamescache
    c = geonamescache.GeonamesCache(min_city_population=500); US = {k: v['name'] for k, v in c.get_us_states().items()}; S, SL, T = {}, [], collections.defaultdict(list)
    for o in c.get_cities().values():
        cc = o['countrycode']; ew = o['population'] or 0
        if nur and cc.lower() not in nur: continue
        s = '|'.join((US.get(o['admin1code'], '') if cc == 'US' else '', cc, o['timezone']))
        if s not in S: S[s] = len(SL); SL.append(s)
        n = sauber(o['name']); w = max(0, min(9, round(math.log10(ew + 1) * 1.7 - 2.4))); ges = set(); al = [sauber(q) for q in o['alternatenames'] if len(q) > 1]
        for q in [n] + [q for q in al if latein(q) and ew >= 15000 and q[0].isupper() and not q.isupper()] + [q for q in al if FREMD.match(q)]:
            k = falt(q)
            if k and k not in ges: ges.add(k); T[oben(k)].append((k, q if q == n else q + ' (' + n + ')', o['latitude'], o['longitude'], w, S[s], ''))
    ausgabe(ziel, T, SL, 120000, 'ORTG', 'ORTH', '/* Automatisch erzeugt mit tools/orte_welt.py. Ortsdaten: GeoNames (geonames.org), CC BY 4.0, gekürzt und umgeformt */\n')
FREMD = re.compile('[\u0370-\u052f\u0530-\u06ff\u0900-\u0eff\u10a0-\u10ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]')
def ausgabe(ziel, T, SL, mx, V, W, KOPF):
    os.makedirs(ziel); keys = []; summe = 0
    def teil(k, L):
        nonlocal summe
        gr = sum(len(e[1].encode()) + 14 for e in L)
        n = 0 if k[0] == '~' else len(k); tief = [e for e in L if len(e[0]) > n]
        if ((n == 1 and k in LAT) or gr > mx) and tief and n < 9:
            K = collections.defaultdict(list)
            for e in tief: K[e[0][:n + 1]].append(e)
            rest = [e for e in L if len(e[0]) <= n]
            if rest: schreib(k + '$', rest)
            for q in sorted(K): teil(q, K[q])
        else: schreib(k, L)
    def schreib(k, L):
        nonlocal summe
        B, BL, o = {}, [], []
        for f, n, la, lo, w, s, be in sorted(L, key=lambda e: (e[0], -e[4])):
            if be not in B: B[be] = len(BL); BL.append(be)
            o.append(n + '|' + b36(round(la * 100) + 9000, 3) + b36((round(lo * 100) + 18000) % 36000, 3) + str(w) + b36(s, 3) + (b36(B[be]) if be else ''))
        t = KOPF + '(window.%s=window.%s||{})["%s"]=["%s","%s"];\n' % (V, V, k, '|'.join(BL), '\\n'.join(o)); p = ziel + '/' + datei(k.rstrip('$')) + ('-end' if k.endswith('$') else '') + '.js'; assert not os.path.exists(p), p
        open(p, 'w', encoding='utf-8', newline='\n').write(t); keys.append(k); summe += len(t.encode())
    for k in sorted(T): teil(k, T[k])
    t = KOPF + 'window.%s={t:"%s",s:"%s"};\n' % (W, '|'.join(keys), '\\n'.join(SL)); open(ziel + '/karte.js', 'w', encoding='utf-8', newline='\n').write(t)
    print(len(keys), 'Dateien', round(summe / 1e6, 1), 'MB, größte', max((os.path.getsize(ziel + '/' + f), f) for f in os.listdir(ziel) if f.endswith('.js')), 'karte', len(t.encode()) // 1000, 'kB')
if __name__ == '__main__': main()
