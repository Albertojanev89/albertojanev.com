#!/usr/bin/env python3
"""Baut die Wörterbücher der Astro-Seiten: js/sprachen/a-<l>.js (Sätze, Muster, Sternbilder) und o-<l>.js (335 Objekte).
Quellen: tools/sprachen/de.txt (Zeilennummer = Schlüssel), <l>.txt, obj-<l>.txt, sternbilder.txt. Laufzeit: js/uebersetzen.js"""
import json, os, re, subprocess
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); SP = ('en', 'sk', 'it', 'es', 'hr', 'ru')
def zeilen(f): return [z.rstrip('\n') for z in open(os.path.join(D, f), encoding='utf-8')]
def schreib(n, t):
    p = os.path.join(R, 'js/sprachen', n)
    if not os.path.exists(p) or open(p, encoding='utf-8').read() != t: open(p, 'w', encoding='utf-8', newline='\n').write(t)
def bauen():
    de = zeilen('de.txt'); K = {}
    s = open(R + '/js/katalog.js', encoding='utf-8').read(); i = s.index('"bilder":') + 9; bilder = json.JSONDecoder().raw_decode(s[i:])[0]
    o = open(R + '/js/objekte.js', encoding='utf-8').read(); i = o.index('window.OBJEKTE=') + 15; obj = json.JSONDecoder().raw_decode(o[i:])[0]
    stb = {z.split('|')[0]: z.split('|')[1:] for z in zeilen('sternbilder.txt') if z}
    zus = [z.split('|') for f in ('zusatz.txt', '../beschreibung/text.txt') for z in zeilen(f) if z and z[0] != '#']   # spätere Ergänzungen: de|en|sk|it|es|hr|ru
    for n, l in enumerate(SP):
        S, M = {}, []
        for z in zeilen(l + '.txt'):
            if not z.strip(): continue
            a, t = z.split(' ', 1); k = de[int(a) - 1]
            if re.search(r'\{[abcnmk]\}', k): M.append([k, t])
            elif k != t: S.setdefault(k, t)
            else: S.setdefault(k, 0)
        for z in zus:
            assert len(z) == 7, z
            if re.search(r'\{[abcnmk]\}', z[0]): M.append([z[0], z[n + 1]])
            else: S[z[0]] = z[n + 1]
        B = {b[1]: (b[2] if l == 'en' else stb[b[0]][n - 1]) for b in bilder}
        assert len(B) == 88, len(B)
        j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
        schreib('a-%s.js' % l, '/* Erzeugt mit tools/sprachen/woerter.py. Wörterbuch der Astro-Seiten. */\nwindow.ASPR={l:%s,s:%s,\nm:%s,\nb:%s};\n' % (j(l), j(S), j(M), j(B)))
        t = {z.split('|')[0]: z.split('|') for z in zeilen('obj-%s.txt' % l) if z}; O = {}
        for x in obj:
            q = t[x[0]]
            if x[3]: O[x[3]] = q[1]
            O[x[12]] = q[2]
        schreib('o-%s.js' % l, '/* Erzeugt mit tools/sprachen/woerter.py. Texte zu den Deep-Sky-Objekten. */\nwindow.OSPR=%s;\n' % j(O))
if __name__ == '__main__': bauen(); print('Wörterbücher gebaut')
