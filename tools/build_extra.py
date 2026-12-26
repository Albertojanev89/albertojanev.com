#!/usr/bin/env python3
"""Erzeugt die eigenständigen Seiten /principium/, /en/principium/ und /milchstrassen-kalender-2027/.

Aufruf:  python3 tools/build_extra.py  und danach  python3 tools/build_pages.py  (Sitemap)
Kalenderdaten: tools/milchstrasse-2027.json (aus tools/milchstrassen_kalender.py)
"""
import hashlib, html, json, os
from datetime import date, timedelta
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://albertojanev.com'
APPLE = 'https://books.apple.com/at/book/principium/id6777663924'
SKY = 'https://marketplace.skylum.com/classes/principium-bundle'
V = hashlib.sha1(open(os.path.join(ROOT, 'css/artikel.css'), 'rb').read()).hexdigest()[:8]
E = lambda s: html.escape(s, quote=True)
PERSON = {"@type": "Person", "@id": SITE + "/#person", "name": "Alberto Janev", "url": SITE + "/"}


def page(path, lang, title, desc, body, graph, img, alts=(), cur=''):
    de = lang == 'de'
    nav = ([('/', 'Start'), ('/bilder/', 'Bilder'), ('/principium/', 'Principium'), ('/astro/', 'Astrofotografie'), ('/milchstrassen-kalender-2027/', 'Milchstraße 2027'), ('/youtube/', 'YouTube')] if de else
           [('/?lang=en', 'Home'), ('/bilder/?lang=en', 'Photos'), ('/en/principium/', 'Principium'), ('/astro/?lang=en', 'Astrophotography'), ('/youtube/?lang=en', 'YouTube'), ('/principium/', 'Deutsch')])
    foot = ([('/datenschutz/', 'Datenschutz'), ('/impressum/', 'Impressum'), ('/#kontakt', 'Kontakt')] if de else
            [('/datenschutz/?lang=en', 'Privacy'), ('/impressum/?lang=en', 'Legal notice'), ('/?lang=en#kontakt', 'Contact')])
    u = SITE + path
    a = ''.join('<link rel="alternate" hreflang="%s" href="%s">\n' % (l, SITE + p) for l, p in alts)
    n = ''.join('<a href="%s"%s>%s</a>' % (h, ' aria-current="page"' if h == path else '', t) for h, t in nav)
    if de and alts:
        n += '<a href="/en/principium/" lang="en">English</a>'
    crumb = {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Start" if de else "Home", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": cur, "item": u}]}
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph + [PERSON, crumb]}, ensure_ascii=False).replace('</', '<\\/')
    out = f'''<!DOCTYPE html>
<html lang="{'de-AT' if de else 'en'}"><head><meta charset="utf-8">
<!-- Automatisch erzeugt mit tools/build_extra.py – hier nicht bearbeiten. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="author" content="Alberto Janev">
<meta name="theme-color" content="#0a0a0a">
{a}<link rel="canonical" href="{u}">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="{'book' if 'principium' in path else 'article'}">
<meta property="og:site_name" content="Alberto Janev">
<meta property="og:locale" content="{'de_AT' if de else 'en_US'}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{SITE + img}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{ld}</script>
<link rel="stylesheet" href="/css/artikel.css?v={V}">
</head><body>
<header class="top"><div class="w wide"><a href="{nav[0][0]}"><img src="/logo.png" width="184" height="240" alt="Alberto Janev"></a><nav aria-label="{'Menü' if de else 'Menu'}">{n}</nav></div></header>
<main>
{body}
</main>
<footer class="foot"><div class="w wide"><span>© {date.today().year} Alberto Janev</span>{''.join('<a href="%s">%s</a>' % x for x in foot)}</div></footer>
</body></html>
'''
    f = os.path.join(ROOT, path.strip('/'), 'index.html')
    os.makedirs(os.path.dirname(f), exist_ok=True)
    open(f, 'w', encoding='utf-8', newline='\n').write(out)
    print(path, len(out))


def ext(u, t, c):
    return f'<a class="{c}" href="{u}" target="_blank" rel="noopener noreferrer">{t} <span aria-hidden="true">&nbsp;↗</span></a>'


def book(lang):
    b = {"@type": "Book", "@id": SITE + "/#principium", "name": "Principium", "author": {"@id": SITE + "/#person"}, "bookFormat": "https://schema.org/EBook", "url": SITE + "/principium/",
         "image": SITE + "/bilder/principium.webp",
         "workExample": [{"@type": "Book", "@id": SITE + "/principium/#de", "name": "Principium", "inLanguage": "de", "bookFormat": "https://schema.org/EBook", "numberOfPages": 161, "datePublished": "2026-06-07",
                          "offers": {"@type": "Offer", "url": APPLE, "price": "29.99", "priceCurrency": "EUR"}},
                         {"@type": "Book", "@id": SITE + "/principium/#en", "name": "Principium", "inLanguage": "en", "bookFormat": "https://schema.org/EBook", "numberOfPages": 168}]}
    return [b]


ALT = [('de', '/principium/'), ('en', '/en/principium/'), ('x-default', '/principium/')]
page('/principium/', 'de', 'Principium: Fotobuch über Licht von Alberto Janev', 'Principium erklärt Licht, Blende, Zeit und ISO verständlich, von der Physik bis zum Milchstraßenfoto. eBook auf Deutsch und Englisch von Alberto Janev.', f'''
<div class="w wide hero2"><div class="two"><div>
<p class="k">eBook von Alberto Janev</p>
<h1>Principium: Licht als Gestaltungselement in der Fotografie</h1>
<p class="lead">Mein Leitfaden für alle, die weg von der Automatik wollen. Du lernst, wie Licht funktioniert, und entscheidest danach selbst, wie dein Foto aussieht.</p>
<div class="btns">{ext(APPLE, 'Deutsch bei Apple Books, €29,99', 'b1')}{ext(SKY, 'Bundle auf Englisch, $99', 'b2')}</div>
</div><img src="/bilder/principium.webp" width="737" height="384" alt="Principium Bundle: eBook, Presets und Video-Tutorials von Alberto Janev"></div></div>
<div class="w">
<h2>Worum es in Principium geht</h2>
<p>Fotografie ist Zeichnen mit Licht. Darum beginnt das Buch nicht bei der Kamera, sondern beim Licht selbst und folgt ihm bis zum Sensor. Großartige Bilder hängen mehr von Wissen, Vorbereitung und Sehen ab als von teurer Ausrüstung.</p>
<ul class="l">
<li>Die Physik des Lichts, verständlich erklärt</li>
<li>Wie Blende, Belichtungszeit und ISO zusammenspielen</li>
<li>Landschafts- und Astrofotografie planen, mit Mondkalender</li>
<li>Das Janev Astronomical Visibility Model: wann und wo die Milchstraße steht</li>
<li>Eigene Illustrationen, die das Schwierige zeigen statt nur beschreiben</li>
</ul>
<h2>Deutsche Ausgabe oder englisches Bundle?</h2>
<div class="tbl"><table><thead><tr><td></td><th scope="col">Deutsche Ausgabe</th><th scope="col">Principium Bundle</th></tr></thead><tbody>
<tr><th scope="row">Sprache</th><td>Deutsch</td><td>Englisch</td></tr>
<tr><th scope="row">Buch</th><td>eBook, 161 Seiten</td><td>eBook, 168 Seiten</td></tr>
<tr><th scope="row">Dazu</th><td>nur das Buch</td><td>7 Videos (ca. 70 Minuten), 13 Presets, 8 RAW-Fotos zum Üben</td></tr>
<tr><th scope="row">Wo</th><td><a href="{APPLE}" target="_blank" rel="noopener noreferrer">Apple Books</a></td><td><a href="{SKY}" target="_blank" rel="noopener noreferrer">Skylum Marketplace</a></td></tr>
<tr><th scope="row">Preis</th><td>€29,99</td><td>$99</td></tr></tbody></table></div>
<p class="sm">Preise laut Shop, Stand Dezember 2026. Maßgeblich ist der Preis im jeweiligen Shop. Alberto Janev ist Autor des Buchs und Skylum Partner &amp; Ambassador.</p>
<h2>Häufige Fragen</h2>
<h3>Ist Principium für Anfänger geeignet?</h3>
<p>Ja. Das Buch ist für alle geschrieben, die nicht mehr im Automatikmodus fotografieren wollen. Die Grundlagen wie Blende, Zeit und ISO werden von Anfang an erklärt.</p>
<h3>Brauche ich eine teure Kamera?</h3>
<p>Nein. Wissen, Vorbereitung und Sehen zählen mehr als teure Ausrüstung.</p>
<h3>Worum geht es in den Videos des Bundles?</h3>
<p>Unter anderem um RAW-Dateien und Presets, die Wahl der Kamera, die beste Zeit für Aufnahmen draußen, das Belichtungsdreieck und die Bearbeitung eines Milchstraßenfotos.</p>
<h2>Vorher gratis ausprobieren</h2>
<ul class="l"><li><a href="/belichtungsdreieck/">Belichtungsdreieck</a>: drei Regler, ein Foto</li><li><a href="/quiz/">Foto-Quiz</a>: Was hätte Alberto eingestellt?</li><li><a href="/astro/">Astro-Labor</a>: vom Photon zum Pixel</li><li><a href="/milchstrassen-kalender-2027/">Milchstraßen-Kalender 2027 für Österreich</a></li></ul>
</div>''', book('de'), '/og.jpg', ALT, 'Principium')

page('/en/principium/', 'en', 'Principium: A Photography Book About Light by Alberto Janev', 'Principium explains light, aperture, shutter speed and ISO in plain words, from physics to Milky Way photos. English eBook bundle with videos and presets.', f'''
<div class="w wide hero2"><div class="two"><div>
<p class="k">eBook by Alberto Janev</p>
<h1>Principium: light as a creative element in photography</h1>
<p class="lead">My guide for everyone who wants to leave automatic mode behind. You learn how light works, then decide for yourself what your photo looks like.</p>
<div class="btns">{ext(SKY, 'English bundle, $99', 'b1')}{ext(APPLE, 'German edition, €29.99', 'b2')}</div>
</div><img src="/bilder/principium.webp" width="737" height="384" alt="Principium Bundle: eBook, presets and video tutorials by Alberto Janev"></div></div>
<div class="w">
<h2>What Principium covers</h2>
<p>Photography is drawing with light. So the book starts with light itself, not with the camera, and follows it all the way to the sensor. Great pictures depend more on knowledge, preparation and seeing than on expensive gear.</p>
<ul class="l"><li>The physics of light in plain words</li><li>How aperture, shutter speed and ISO work together</li><li>Planning landscape and astrophotography, with a moon calendar</li><li>The Janev Astronomical Visibility Model: when and where the Milky Way appears</li><li>Original illustrations</li></ul>
<h2>What is in the bundle</h2>
<ul class="l"><li>168-page eBook in English</li><li>7 video tutorials, about 70 minutes in total</li><li>13 presets in three sets: landscape, haze and mist, astro</li><li>8 RAW photos to practise with</li></ul>
<p class="sm">Shop prices as of December 2026; the price shown in the shop applies. Alberto Janev is the author of the book and a Skylum Partner &amp; Ambassador.</p>
<h2>Common questions</h2>
<h3>Is Principium suitable for beginners?</h3><p>Yes. It is written for people who no longer want to shoot in automatic mode, and it explains aperture, shutter speed and ISO from the start.</p>
<h3>Do I need an expensive camera?</h3><p>No. Knowledge, preparation and seeing matter more than expensive gear.</p>
<h2>Try it for free first</h2>
<ul class="l"><li><a href="/belichtungsdreieck/?lang=en">Exposure triangle</a>: three dials, one photo</li><li><a href="/quiz/?lang=en">Photo quiz</a>: what would Alberto have set?</li><li><a href="/astro/?lang=en">Astro lab</a>: from photon to pixel</li></ul>
</div>''', book('en'), '/og.jpg', ALT, 'Principium')

# ------------------------------------------------------------------ Kalender
M = ['', 'Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
D = lambda s: date.fromisoformat(s)


def himmel(a):
    return 'Südost' if a < 157.5 else 'Süden' if a < 202.5 else 'Südwest'


def nacht(d):
    n = d + timedelta(days=1)
    return f'{d.day}./{n.day}. {M[n.month]}' if d.month == n.month else f'{d.day}. {M[d.month]}/{n.day}. {M[n.month]}'


rows = [r for r in json.load(open(os.path.join(ROOT, 'tools/milchstrasse-2027.json'))) if r.get('nacht')]
best = sorted(rows, key=lambda r: -r['minuten'])[:3]
tr = ''
for r in rows:
    a, b = himmel(r['az'][0]), himmel(r['az'][1])
    g, h = D(r['gut_von']), D(r['gut_bis'])
    z = f'{g.day}. {M[g.month]} bis {h.day}. {M[h.month]}' if g.month != h.month else f'{g.day}. bis {h.day}. {M[h.month]}'
    c = [('Neumond', r['neumond'][:6].lstrip('0').replace('.0', '.')), ('Uhrzeit', f"ca. {r['von']} bis {r['bis']}"), ('Richtung', a if a == b else f'{a} bis {b}'),
         ('Höhe', f"bis {r['hoehe']:.0f}°"), ('Gute Abende', z)]
    tr += f'<tr{" class=top3" if r in best else ""}><th scope="row">{nacht(D(r["nacht"]))}</th>' + ''.join(f'<td data-l="{k}">{v}</td>' for k, v in c) + '</tr>\n'
bt = [nacht(D(r['nacht'])) for r in sorted(best, key=lambda r: r['nacht'])]
page('/milchstrassen-kalender-2027/', 'de', 'Milchstraßen-Kalender 2027 für Österreich: die besten Nächte', 'Wann ist die Milchstraße 2027 in Österreich am besten zu fotografieren? Alle Neumondnächte mit Uhrzeit, Richtung und Höhe, berechnet für Oberösterreich.', f'''
<div class="w hero2">
<p class="k">Astrofotografie planen</p>
<h1>Milchstraßen-Kalender 2027 für Österreich</h1>
<p class="lead">Das helle Zentrum der Milchstraße lässt sich 2027 in Österreich von März bis September fotografieren. Die längsten dunklen Zeitfenster haben die Nächte {bt[0]}, {bt[1]} und {bt[2]}.</p>
</div><div class="w wide">
<div class="tbl"><table class="cal"><caption>Die beste Nacht rund um jeden Neumond, berechnet für Schärding. Ortszeit, Sommerzeit berücksichtigt. Gold: die drei längsten Zeitfenster.</caption>
<thead><tr><th scope="col">Nacht 2027</th><th scope="col">Neumond</th><th scope="col">Uhrzeit</th><th scope="col">Richtung</th><th scope="col">Höhe</th><th scope="col">Gute Abende</th></tr></thead><tbody>
{tr}</tbody></table></div>
</div><div class="w">
<p class="sm">„Gute Abende“ nennt das Datum des Abends. Liegt die Uhrzeit nach Mitternacht, fotografierst du also am nächsten Kalendertag. Im Jänner, Februar, Oktober, November und Dezember gibt es kein dunkles Zeitfenster, in dem das Zentrum hoch genug steht.</p>
<h2>So liest du die Tabelle</h2>
<p>Ein Zeitfenster zählt nur, wenn drei Dinge gleichzeitig stimmen: Das Zentrum der Milchstraße steht mindestens 5° über dem Horizont, die Sonne mindestens 18° darunter, und der Mond ist nicht am Himmel. Bewölkung, Berge und Lichtverschmutzung kann keine Tabelle vorhersagen.</p>
<h2>Gilt das für ganz Österreich?</h2>
<p>Ja, mit kleinen Abweichungen. Ganz im Osten steht die Milchstraße rund eine Viertelstunde früher an derselben Stelle, in Vorarlberg rund eine Viertelstunde später. Je weiter südlich du bist, desto höher steigt das Zentrum: in Schärding auf rund 12°, am Attersee auf 13° und in Klagenfurt auf gut 14°.</p>
<figure><img src="/bilder/astro/p2-final.jpg" width="1400" height="934" alt="Milchstraße, fotografiert von Alberto Janev" loading="lazy" decoding="async"><figcaption>Eigene Aufnahme. Foto: Alberto Janev</figcaption></figure>
<h2>Welcher Monat passt zu dir?</h2>
<ul class="l">
<li><strong>März und April:</strong> Du musst früh aufstehen. Das Zentrum steigt erst am Ende der Nacht im Südosten auf.</li>
<li><strong>Mai und Juni:</strong> Die längsten Zeitfenster, mitten in der Nacht. Im Juni wird es nur kurz ganz dunkel.</li>
<li><strong>Juli und August:</strong> Die Milchstraße steht schon steiler, das Zentrum wandert nach Südwesten. Im August geht es bald nach Einbruch der Dunkelheit los.</li>
<li><strong>September:</strong> Das Zentrum steht nur noch kurz am Abend im Südwesten.</li>
</ul>
<h2>Bevor du losfährst</h2>
<ul class="l">
<li>Such einen Platz mit freier Sicht nach Süden. Bei 12° Höhe verdeckt schon ein naher Hügel das Zentrum.</li>
<li>Meide Orte mit einer Stadt im Süden, denn das Licht am Horizont stört dort am meisten.</li>
<li>Schau am selben Tag auf Wolken und Hochnebel.</li>
<li>Richte den Bildausschnitt noch in der Dämmerung ein.</li>
</ul>
<h2>Weiter üben</h2>
<p>Im <a href="/astro/">Astro-Labor</a> siehst du, warum mehrere Aufnahmen weniger rauschen als eine. Das <a href="/belichtungsdreieck/">Belichtungsdreieck</a> erklärt Blende, Zeit und ISO. Ausführlich steht die Planung in meinem Buch <a href="/principium/">Principium</a>.</p>
<h2>Wie der Kalender berechnet ist</h2>
<p class="sm">Berechnet mit der offenen Astronomie-Bibliothek Astropy in Schritten von 5 Minuten für Schärding (48,46° N, 13,43° O). Gezeigt wird je Neumond die Nacht mit langem Zeitfenster, die dem Neumond am nächsten liegt. „Gute Abende“ erreichen mindestens 80 % des längsten Zeitfensters. Stand: Dezember 2026.</p>
</div>''', [{"@type": "Article", "headline": "Milchstraßen-Kalender 2027 für Österreich", "inLanguage": "de-AT", "author": {"@id": SITE + "/#person"}, "datePublished": "2026-12-26", "image": SITE + "/bilder/astro/p2-final.jpg", "mainEntityOfPage": SITE + "/milchstrassen-kalender-2027/"}], '/bilder/astro/p2-final.jpg', (), 'Milchstraßen-Kalender 2027')
