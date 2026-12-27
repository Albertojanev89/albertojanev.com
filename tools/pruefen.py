#!/usr/bin/env python3
"""Prüft die ganze Webseite: kaputte Links, fehlende Dateien/Bilder/Anker, eine H1 pro Seite, Sitemap.

Aufruf:  python3 tools/pruefen.py     (Ende mit Fehlercode 1, wenn etwas nicht stimmt)
"""
import json, os, re, sys
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOST = 'albertojanev.com'
FEHLER = []


class Seite(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.refs, self.h1, self.ohne_alt = set(), [], 0, 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'):
            self.ids.add(a['id'])
        self.h1 += tag == 'h1'
        self.ohne_alt += tag == 'img' and 'alt' not in a
        for k in ('href', 'src', 'poster'):
            if a.get(k):
                self.refs.append(a[k])


def datei(pfad):
    p = os.path.join(ROOT, unquote(pfad).lstrip('/'))
    return os.path.join(p, 'index.html') if os.path.isdir(p) else p


seiten = {}
for d, ordner, namen in os.walk(ROOT):
    ordner[:] = [o for o in ordner if o not in ('.git', '.github', 'tools')]
    for n in namen:
        if n.endswith('.html') and not n.startswith('google'):
            p = os.path.join(d, n)
            s = Seite()
            s.feed(open(p, encoding='utf-8').read())
            seiten[p] = s

for p, s in sorted(seiten.items()):
    rel = os.path.relpath(p, ROOT)
    if s.h1 != 1:
        FEHLER.append('%s: %d Hauptüberschriften (H1) statt 1' % (rel, s.h1))
    if s.ohne_alt:
        FEHLER.append('%s: %d Bilder ohne alt-Text' % (rel, s.ohne_alt))
    for r in s.refs:
        u = urlsplit(r)
        if u.scheme in ('mailto', 'tel', 'data') or (u.netloc and u.netloc != HOST):
            continue
        ziel = datei(u.path) if u.path.startswith('/') or u.netloc else (
            os.path.join(os.path.dirname(p), unquote(u.path)) if u.path else p)
        if not os.path.isfile(ziel):
            FEHLER.append('%s: %s gibt es nicht' % (rel, r))
        elif u.fragment and ziel in seiten and unquote(u.fragment) not in seiten[ziel].ids and '=' not in r.split('#')[1]:  # #z=… sind Einstellungen, keine Anker
            FEHLER.append('%s: Anker %s gibt es nicht' % (rel, r))

# Bilder und Dateien, die in CSS/JS genannt werden
for ordner in ('js', 'css'):
    for n in sorted(os.listdir(os.path.join(ROOT, ordner))):
        if os.path.isdir(os.path.join(ROOT, ordner, n)):
            continue
        t = open(os.path.join(ROOT, ordner, n), encoding='utf-8').read()
        for r in sorted(set(re.findall(r'/(?:bilder|galerie)/[\w./-]+\.(?:jpe?g|png|webp|svg|mp4|webm)', t))):
            if not os.path.isfile(datei(r)):
                FEHLER.append('%s/%s: %s gibt es nicht' % (ordner, n, r))
            if r.startswith('/galerie/') and '/t/' not in r and not os.path.isfile(datei(r.replace('/galerie/', '/galerie/t/'))):
                FEHLER.append('%s/%s: Vorschaubild für %s fehlt' % (ordner, n, r))

sm = open(os.path.join(ROOT, 'sitemap.xml'), encoding='utf-8').read()
for u in re.findall(r'<loc>([^<]+)</loc>', sm):
    if not os.path.isfile(datei(urlsplit(u).path)):
        FEHLER.append('sitemap.xml: %s gibt es nicht' % u)
json.load(open(os.path.join(ROOT, 'tools/pages.json'), encoding='utf-8'))

print('%d Seiten geprüft, %d Fehler' % (len(seiten), len(FEHLER)))
for f in FEHLER:
    print(('::error::' if os.environ.get('GITHUB_ACTIONS') else ' - ') + f)
sys.exit(1 if FEHLER else 0)
