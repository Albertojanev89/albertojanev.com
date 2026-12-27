#!/usr/bin/env python3
"""Erzeugt alle Seiten der Webseite aus tools/vorlage.html.

Aufruf (im Hauptordner der Webseite):   python3 tools/build_pages.py
Prüfen ohne zu schreiben:               python3 tools/build_pages.py --check

Bearbeitet wird nur tools/vorlage.html (alle Seiten in einer Datei) und tools/pages.json.
Was das Skript macht (mehrfaches Ausführen ist unschädlich):
  1. css/seite.css: alle <style>-Blöcke aus dem <body> der Vorlage, in derselben Reihenfolge
  2. für jede Seite NAME/index.html (Home: index.html) mit eigenem Titel, Beschreibung und
     Canonical und NUR der eigenen Section; zusätzliche CSS-/JS-Dateien nur dort, wo sie
     gebraucht werden ("assets" in tools/pages.json)
  3. Pfade absolut machen, ?v=... an CSS/JS auf den aktuellen Dateiinhalt setzen (Cache)
  4. sitemap.xml und 404.html neu schreiben

Nur Python 3 (ohne Zusatzpakete) wird gebraucht.
"""
import hashlib
import html
import json
import os
import re
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECK = '--check' in sys.argv
CHANGED = []


def rd(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()


def wr(rel, text):
    path = os.path.join(ROOT, rel)
    old = None
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            old = f.read()
    if old == text:
        return False
    CHANGED.append(rel)
    if not CHECK:
        d = os.path.dirname(path)
        if d and not os.path.isdir(d):
            os.makedirs(d)
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
    return True


CFG = json.loads(rd('tools/pages.json'))
for _p in CFG['pages']:
    if _p['slug'] and '/' + _p['slug'] + '/' in CFG.get('extra_urls', []):
        sys.exit('FEHLER: Slug "%s" ist ein eigenständiger Ordner (extra_urls) und darf nicht erzeugt werden' % _p['slug'])
SITE = CFG['site'].rstrip('/')
PAGES = CFG['pages']
BY = {p['page']: p for p in PAGES}
ESC = lambda s: html.escape(s, quote=True)


def path_of(p):
    return '/' + (p['slug'] + '/' if p['slug'] else '')


def url_of(p):
    return SITE + path_of(p)


# ---------------------------------------------------------------- Pfade
SCHEME = re.compile(r'^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|/|#|\?)')


def fix_links(s):
    """href="#seite" -> href="/slug/"; relative Dateipfade -> absolut."""
    def hash_link(m):
        name = m.group(2)
        if name in BY:
            return m.group(1) + path_of(BY[name]) + m.group(1)[-1:]
        return m.group(0)
    s = re.sub(r'(href=")#([A-Za-z][\w-]*)"', lambda m: (hash_link(m)), s)

    def rel(m):
        v = m.group(3)
        if not v or SCHEME.match(v) or v.startswith('{'):
            return m.group(0)
        return m.group(1) + m.group(2) + '/' + v + m.group(2)
    return re.sub(r'(\b(?:src|href|poster)=)(")([^"]*)"', rel, s)


def fix_js(s):
    # "bilder/x.jpg", 'galerie/x.jpg', \"bilder/x.png\" -> mit führendem /
    s = re.sub(r'(?<=["\'(])(bilder|galerie|geschenk)/', r'/\1/', s)
    # href=\"#dreieck\" (in Übersetzungen) und link:"#luminar"
    def h(m):
        name = m.group(2)
        return m.group(1) + path_of(BY[name]) if name in BY else m.group(0)
    s = re.sub(r'(href=\\?["\']|link:\s*["\'])#([A-Za-z][\w-]*)(?=\\?["\'])', h, s)
    return s


def sha8(rel):
    with open(os.path.join(ROOT, rel.lstrip('/')), 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]


def fix_versions(s):
    def v(m):
        return m.group(1) + '?v=' + sha8(m.group(1))
    return re.sub(r'(/(?:css|js)/[\w.-]+\.(?:css|js))(?:\?v=[0-9a-f]*)?(?=")', v, s)


# ---------------------------------------------------------------- Kopf
def build_graph(base_graph, p):
    graph = [n for n in base_graph if n.get('@type') not in ('Book', 'WebPage', 'BreadcrumbList')]
    b = CFG.get('book')
    if b and p['page'] == 'home':
        graph.append({
            "@type": "Book", "@id": SITE + "/#principium",
            "name": b['name'], "alternativeHeadline": b['alternativeHeadline'],
            "author": {"@id": SITE + "/#person"}, "inLanguage": b['inLanguage'],
            "bookFormat": b['bookFormat'], "numberOfPages": b['numberOfPages'],
            "datePublished": b['datePublished'], "url": SITE + '/principium/',
            "offers": {"@type": "Offer", "url": b['url'], "price": b['price'],
                       "priceCurrency": b['priceCurrency']}})
    page = {"@type": "WebPage", "@id": url_of(p) + "#webpage", "url": url_of(p),
            "name": p['title'], "description": p['description'], "inLanguage": "de-AT",
            "isPartOf": {"@id": SITE + "/#website"}}
    if p['page'] == 'home':
        page["about"] = {"@id": SITE + "/#person"}
    else:
        page["breadcrumb"] = {"@id": url_of(p) + "#breadcrumb"}
    graph.append(page)
    if p['page'] != 'home':
        graph.append({"@type": "BreadcrumbList", "@id": url_of(p) + "#breadcrumb", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Start", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": p['name'], "item": url_of(p)}]})
    return {"@context": "https://schema.org", "@graph": graph}


LD_RE = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)


def set_head(s, p):
    u = url_of(p)
    t = p['title']
    d = p['description']
    s = re.sub(r'<title>.*?</title>', '<title>' + ESC(t) + '</title>', s, count=1, flags=re.S)
    s = re.sub(r'<meta name="description" content="[^"]*">',
               '<meta name="description" content="' + ESC(d) + '">', s, count=1)
    s = re.sub(r'<meta property="og:title" content="[^"]*">',
               '<meta property="og:title" content="' + ESC(p.get('og_title', t)) + '">', s, count=1)
    s = re.sub(r'<meta property="og:description" content="[^"]*">',
               '<meta property="og:description" content="' + ESC(p.get('og_description', d)) + '">', s, count=1)
    s = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="' + u + '">', s, count=1)
    s = re.sub(r'(?:<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?)+', '', s)
    s = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="' + u + '">', s, count=1)
    m = LD_RE.search(s)
    if m:
        base = json.loads(m.group(1))
        g = build_graph(base.get('@graph', []), p)
        txt = json.dumps(g, ensure_ascii=False).replace('</', '<\\/')
        s = s[:m.start(1)] + txt + s[m.end(1):]
    return s


SEC_RE = re.compile(r'<section class="page[^"]*"[^>]*\bdata-page="([\w-]+)"[^>]*>')


def slim(s, show):
    """Nur die eigene Section behalten, fremde CSS-/JS-Dateien weglassen."""
    a = s.index('<section class="page')
    e = s.index('<section class="band contact"')
    mine = [t for t in re.split(r'(?=<section class="page)', s[a:e]) if SEC_RE.match(t) and SEC_RE.match(t).group(1) == show]
    if len(mine) != 1:
        sys.exit('FEHLER: Seite "%s" kommt %d-mal in der Vorlage vor' % (show, len(mine)))
    sec = mine[0][:mine[0].rindex('</section>') + 10]
    s = s[:a] + sec + '\n\n' + s[e:]
    for f, pages in CFG.get('assets', {}).items():
        if show not in pages:
            s = re.sub(r'<link rel="stylesheet" href="/%s(?:\?[^"]*)?">\n|<script src="/%s(?:\?[^"]*)?"></script>\n' % (re.escape(f), re.escape(f)), '', s)
    if show == 'astro':  # Wetter nur nach Tipp auf „Wolken prüfen“
        s = s.replace("connect-src 'none'", 'connect-src https://api.met.no https://api.brightsky.dev', 1)
    # Wörterbücher: gemeinsame Versionsnummer aus allen Sprachdateien
    sv = hashlib.sha1(''.join(sha8('js/sprachen/' + n) for n in sorted(os.listdir(os.path.join(ROOT, 'js/sprachen')))).encode()).hexdigest()[:8]
    s = re.sub(r'<script src="/js/sprachen/laden\.js[^"]*" data-v="[^"]*">', '<script src="/js/sprachen/laden.js?v=%s" data-v="%s">' % (sv, sv), s)
    # Ortsliste mit Versionsnummer
    s = re.sub(r'(data-(?:orte|gear|objekte))="(/js/\w+\.js)"', lambda m: '%s="%s?v=%s"' % (m.group(1), m.group(2), sha8(m.group(2))), s)
    return re.sub(r'\n{3,}', '\n\n', s)


def extract_css(s):
    """<style>-Blöcke aus dem <body> nach css/seite.css auslagern."""
    k = s.index('</head>')
    head, body = s[:k], s[k:]
    css = [c.strip('\n') for c in re.findall(r'<style[^>]*>(.*?)</style>', body, re.S)]
    body = re.sub(r'<style[^>]*>.*?</style>\n?', '', body, flags=re.S)
    wr('css/seite.css', '/* Automatisch erzeugt aus tools/vorlage.html – hier nicht bearbeiten. */\n' + '\n'.join(css) + '\n')
    seiten = ' '.join(p['page'] + ':' + p['slug'] for p in PAGES)
    body = body.replace('<body>', '<body data-seiten="%s">' % ESC(seiten), 1)
    return head.rstrip('\n') + '\n<link rel="stylesheet" href="/css/seite.css">\n' + body


def set_sections(s, show):
    def f(m):
        tag = m.group(0)
        name = m.group(1)
        p = BY.get(name)
        if p is None:
            print('WARNUNG: Section data-page="%s" fehlt in tools/pages.json' % name)
            return tag
        tag = re.sub(r'\s(?:data-slug|data-title)="[^"]*"', '', tag)
        tag = re.sub(r'\shidden(?=[\s>])', '', tag)
        extra = ' data-slug="%s" data-title="%s"' % (ESC(p['slug']), ESC(p['title']))
        tag = tag[:-1] + extra + (' hidden' if name != show else '') + '>'
        return tag
    s = SEC_RE.sub(f, s)
    # Genau eine H1 pro Datei: die mit data-h1 markierte Überschrift der sichtbaren Seite
    parts = re.split(r'(?=<section class="page)', s)
    for i, part in enumerate(parts):
        m = SEC_RE.match(part)
        lvl = 'h1' if m and m.group(1) == show else 'h2'
        parts[i] = re.sub(r'<h[12]([^>]*\bdata-h1\b[^>]*)>(.*?)</h[12]>',
                          lambda k: '<%s%s>%s</%s>' % (lvl, k.group(1), k.group(2), lvl), part, flags=re.S)
    return ''.join(parts)


GEN_NOTE = '<!-- Automatisch erzeugt aus tools/vorlage.html mit tools/build_pages.py – hier nicht bearbeiten. -->\n'


# ---------------------------------------------------------------- 404
def page_404():
    li = []
    for p in PAGES:
        al = ' '.join(p.get('aliases', []))
        li.append('<li><a href="%s" data-slug="%s"%s>%s</a></li>' % (
            path_of(p), ESC(p['slug']), (' data-alias="%s"' % ESC(al)) if al else '', ESC(p['name'])))
    for k, v in CFG.get('anchors', {}).items():
        li.append('<li hidden><a href="%s" data-slug="%s">%s</a></li>' % (ESC(v), ESC(k), ESC(k)))
    return ('<!DOCTYPE html>\n<html lang="de"><head><meta charset="utf-8">\n'
            '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\'; base-uri \'none\'; form-action \'none\'; object-src \'none\'">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
            '<meta name="robots" content="noindex">\n'
            '<title>Seite nicht gefunden · Alberto Janev</title>\n'
            '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n'
            '<style>html{background:#060606;color-scheme:dark}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0b0b;color:#ececec;font:400 16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;text-align:center;padding:40px 20px;box-sizing:border-box}'
            'main{max-width:640px}img{height:56px;width:auto;margin:0 auto 28px;display:block}h1{font-weight:400;letter-spacing:.2em;text-transform:uppercase;font-size:1.4rem;margin:0 0 12px}p{color:#9a9a9a;margin:0 0 28px}'
            'ul{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;justify-content:center;gap:10px}a{color:#ececec;text-decoration:none;border:1px solid #2c2c2c;padding:8px 14px;display:inline-block}a:hover,a:focus-visible{border-color:#f2b544;color:#f2b544}</style>\n'
            '</head><body>\n<main>\n<a href="/" style="border:0;padding:0"><img src="/logo.png" alt="Alberto Janev"></a>\n'
            '<h1>Seite nicht gefunden</h1>\n<p id="nf">Diese Adresse gibt es nicht (mehr). Hier geht es weiter:</p>\n'
            '<ul id="nfl">\n' + '\n'.join(li) + '\n</ul>\n</main>\n'
            '<script src="/js/404.js?v=' + sha8('js/404.js') + '"></script>\n</body></html>\n')


# ---------------------------------------------------------------- Sitemap
def sitemap(lastmods):
    rows = []
    for p in PAGES:
        u = url_of(p)
        rows.append('  <url><loc>%s</loc><lastmod>%s</lastmod></url>' % (u, lastmods[u]))
    # eigenständige Unterordner (z. B. /horus-sky/): nur in die Sitemap, werden nie erzeugt/überschrieben
    for x in CFG.get('extra_urls', []):
        u = SITE + x
        f = os.path.join(ROOT, x.strip('/'), 'index.html')
        if u not in lastmods:
            lastmods[u] = date.fromtimestamp(os.path.getmtime(f)).isoformat() if os.path.exists(f) else date.today().isoformat()
        rows.append('  <url><loc>%s</loc><lastmod>%s</lastmod></url>' % (u, lastmods[u]))
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(rows) + '\n</urlset>\n')


def old_lastmods():
    try:
        sm = rd('sitemap.xml')
    except IOError:
        return {}
    return dict(re.findall(r'<loc>([^<]+)</loc>\s*<lastmod>([^<]+)</lastmod>', sm))


def main():
    today = date.today().isoformat()
    # JS-Dateien
    for fn in sorted(os.listdir(os.path.join(ROOT, 'js'))):
        if fn.endswith('.js'):
            rel = 'js/' + fn
            wr(rel, fix_js(rd(rel)))
    src = extract_css(fix_links(rd('tools/vorlage.html')))
    src = fix_versions(src)
    src = src.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + GEN_NOTE.rstrip('\n'), 1)
    for n in SEC_RE.findall(src):
        if n not in BY:
            print('WARNUNG: Section data-page="%s" fehlt in tools/pages.json' % n)
    lm = old_lastmods()
    for p in PAGES:
        out = set_head(set_sections(slim(src, p['page']), p['page']), p)
        # Nur geänderter Inhalt zählt als Änderung für Google, nicht eine neue ?v=-Nummer
        rel = path_of(p).lstrip('/') + 'index.html'
        try:
            old = re.sub(r'\?v=[0-9a-f]+', '', rd(rel))
        except IOError:
            old = None
        if (wr(rel, out) and old != re.sub(r'\?v=[0-9a-f]+', '', out)) or url_of(p) not in lm:
            lm[url_of(p)] = today
    wr('sitemap.xml', sitemap(lm))
    wr('404.html', page_404())
    print(('Würde ändern: ' if CHECK else 'Geändert: ') + (', '.join(CHANGED) if CHANGED else 'nichts'))
    if CHECK and CHANGED:
        sys.exit(1)


if __name__ == '__main__':
    main()
