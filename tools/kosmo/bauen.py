#!/usr/bin/env python3
"""Baut js/kosmo/wissen-<l>.js und js/kosmo/text-<l>.js (7 Sprachen) aus wissen.txt, i18n/<l>.txt (gleiche Reihenfolge), texte.txt und den Lernkursen.
Alle Texte sind eigene Formulierungen, aus den Fachbüchern stammen nur Fakten. Aufruf: python3 tools/kosmo/bauen.py"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(H)); sys.path.insert(0, os.path.join(R, 'tools/lernen'))
from texte1 import K1
from texte2 import K2
BUCH = {'fa': 'Karttunen u. a., Fundamental Astronomy', 'irw': 'Irwin, Astrophysics: Decoding the Cosmos', 'jain': 'Jain, An Introduction to Astronomy and Astrophysics', 'schn': 'Schneider, Extragalactic Astronomy and Cosmology', 'phil': 'Phillips, Introduction to Quantum Mechanics', 'mill': 'Miller, Quantum Mechanics for Scientists and Engineers', 'sus': 'Susskind und Friedman, Quantum Mechanics: The Theoretical Minimum', 'chou': 'Choudhuri, Astrophysics for Physicists', 'lebl': 'LeBlanc, An Introduction to Stellar Astrophysics', 'nrc': 'National Research Council, Astronomy and Astrophysics in the New Millennium'}
FORM = {'licht': 'welle', 'himmel-in-bewegung': 'spur', 'optik': 'kamera', 'atmosphaere': 'erde', 'quantenphysik': 'atom', 'sensor': 'kamera', 'rauschen-und-stacking': 'haufen', 'sterne': 'sonne', 'nebel': 'nebel', 'milchstrasse-und-galaxien': 'galaxie'}
E = []; teil = ''
for nr, z in enumerate(open(os.path.join(H, 'wissen.txt'), encoding='utf-8'), 1):
    z = z.strip()
    if not z or z.startswith('#'): continue
    if z.startswith('=='): teil = z[2:].strip(); continue
    f = [x.strip() for x in z.split('|', 4)]; assert len(f) == 5, (nr, z[:60])
    q = '; '.join(BUCH[b.split()[0]] + ', Kapitel ' + b.split()[1] for b in f[3].split(';') if b.strip())
    a, _, l = f[4].partition('>> '); e = dict(f=f[0], s=f[1], b=f[2], q=q, a=a.strip(), t=teil)
    if l: e['l'] = l.split(' ', 1)
    E.append(e)
n = len(E); from sprache import LANG, kurse
os.makedirs(os.path.join(R, 'js/kosmo'), exist_ok=True)
def schreib(f, k, x): open(os.path.join(R, 'js/kosmo', f), 'w', encoding='utf-8').write('/* Automatisch erzeugt mit tools/kosmo/bauen.py. Eigene Texte von Alberto Janev, Fakten geprüft an den genannten Fachbüchern. */\nwindow.%s=%s;\n' % (k, json.dumps(x, ensure_ascii=False, separators=(',', ':'))))
SP = ('de',) + tuple(LANG); assert SP == ('de', 'en', 'sk', 'it', 'es', 'hr', 'ru'), SP
T = {l: {'l': l} for l in SP}
for z in open(os.path.join(H, 'texte.txt'), encoding='utf-8'):
    z = z.rstrip('\n')
    if not z or z[0] == '#': continue
    f = z.split('¦'); assert len(f) == 8, z[:60]
    ph = set(re.findall(r'\{[a-e]\}', f[1]))
    for l, t in zip(SP, f[1:]):
        assert f[0].startswith('r_') or set(re.findall(r'\{[a-e]\}', t)) <= ph, (l, z[:60]); T[l][f[0]] = t
ohne = lambda x: re.sub(r'<[^>]+>', '', x)
LINK = {'/astro/': 'l_plan', '/astro/live/': 'l_live', '/astro/lernen/': 'l_kurse', '/astro/objekte/': 'l_obj', '/astro/rechner/': 'l_rech', '/astro/ereignisse/': 'l_er', '/astro/milchstrasse/': 'l_milch', '/principium/': 'l_buch'}
for l in SP:
    if l == 'de': F = [dict(e) for e in E]
    else:
        Z = [z.rstrip('\n').split('|') for z in open(os.path.join(H, 'i18n', l + '.txt'), encoding='utf-8') if z.strip()]; assert [int(z[0]) for z in Z] == list(range(1, n + 1)), l; F = []
        for e, z in zip(E, Z):
            assert len(z) == 4, z; x = dict(e, f=z[1], s=z[2], a=z[3], q=e['q'].replace(' u. a.', ' et al.').replace(' und Friedman', ', Friedman').replace('Kapitel', T[l]['kapitel']))
            if 'l' in e: p = e['l'][0]; x['l'] = [('/en/principium/' if l == 'en' else p + '?lang=' + l) if p == '/principium/' else '/' + l + p if p.startswith('/astro/lernen/') else p + '?lang=' + l, T[l][LINK[p]] if p in LINK else T[l]['l_kurse']]
            F.append(x)
    for k, d in zip(K1 + K2 if l == 'de' else kurse(l, K1 + K2), K1 + K2):
        for ti, kern, abs_, tipp in k['lek']: F.append(dict(f=ti, s='', b=FORM[d['slug']], q='', a=kern + ' ' + ohne(abs_[0]), p=ohne(tipp), t='Kurs ' + d['titel'], l=[('' if l == 'de' else '/' + l) + f'/astro/lernen/{d["slug"]}/', k['titel']]))
    schreib('wissen-%s.js' % l, 'KOSMOWISSEN', F); schreib('text-%s.js' % l, 'KOSMOTEXT', T[l])
print(n, 'Antworten,', len(F) - n, 'Lektionen,', len(SP), 'Sprachen')
