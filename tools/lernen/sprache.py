# Übersetzungen der Lernkurse: i18n/kurz.txt (kurze Texte, eine Zeile je Text) und i18n/<sprache>.txt (Kurse, feste Zeilenfolge wie in felder()).
import os, re
HIER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'i18n')
LANG = ('en', 'sk', 'it', 'es', 'hr', 'ru')
_K = {}
for _z in open(os.path.join(HIER, 'kurz.txt'), encoding='utf-8'):
    if _z.strip() and not _z.startswith('#'):
        _t = _z.rstrip('\n').split('|'); assert len(_t) == 7, _z; _K[_t[0]] = _t
def tx(l, s, **w):
    x = s if l == 'de' else _K[s][1 + LANG.index(l)] if s in _K else s
    for a, b in w.items(): x = x.replace('{' + a + '}', str(b))
    return x
def tabelle(l): return {k: v[1 + LANG.index(l)] for k, v in _K.items()}
def zeilen(k):
    L = [k['titel'], k['kurz'], *k['ziel']]
    for t, e, ab, ti in k['lek']: L += [t, e, *ab, ti]
    L += [*k['merk'], *k['ueb']]
    return L + ['|'.join([f, *a, e]) for f, a, r, e in k['quiz']] + ['|'.join(g) for g in k['glossar']]
def kurse(l, K):
    if l == 'de': return K
    T, s = {}, None
    for z in open(os.path.join(HIER, l + '.txt'), encoding='utf-8'):
        z = re.sub(r'(?<=\d) (?=\d{3}(?!\d))', '\u00a0', z.rstrip('\n'))   # 26 000 nicht umbrechen
        if z.startswith('# '): s = T.setdefault(z[2:].strip(), [])
        elif z.strip(): s.append(z)
    aus = []
    for k in K:
        z = T[k['slug']]; n = len(zeilen(k)); assert len(z) == n, (l, k['slug'], len(z), n); i = iter(z); g = lambda c: [next(i) for _ in range(c)]
        d = dict(k); d['titel'], d['kurz'] = g(2); d['ziel'] = g(3); d['lek'] = []
        for x in k['lek']: t, e = g(2); ab = g(len(x[2])); d['lek'].append((t, e, ab, next(i)))
        d['merk'] = g(4); d['ueb'] = tuple(g(2)); d['quiz'] = []
        for q in k['quiz']:
            p = next(i).split('|'); assert len(p) == 5, (l, p); d['quiz'].append((p[0], p[1:4], q[2], p[4]))
        d['glossar'] = []
        for _ in range(4): p = next(i).split('|'); assert len(p) == 2, (l, p); d['glossar'].append(tuple(p))
        aus.append(d)
    return aus
def svg(l, s):
    if l == 'de': return s
    s = re.sub(r'(aria-label=")([^"]+)', lambda m: m[1] + tx(l, m[2]), s)
    def f(m):
        t = m[1]; x = tx(l, t)
        return '>' + (re.sub(r'(\d),(\d)', r'\1.\2', x) if l == 'en' and x == t else x) + '</text>'
    return re.sub(r'>([^<>]+)</text>', f, s)
if __name__ == '__main__':
    import sys; from texte1 import K1; from texte2 import K2
    zahl = lambda s: sorted(re.findall(r'\d+', re.sub(r'(?<=\d)[.,   ](?=\d{3}(?!\d))', '', s.replace('\u00a0', ' '))))
    for l in sys.argv[1:] or LANG:
        E = kurse(l, K1 + K2); n = 0
        for a, b in zip(K1 + K2, E):
            for x, y in zip(zeilen(a), zeilen(b)):
                if zahl(x) != zahl(y): n += 1; print(l, a['slug'], '|', x[:70], '|', y[:90], zahl(x), zahl(y))
        print(l, 'ok, Zahlen abweichend:', n)
