#!/usr/bin/env python3
"""Erzeugt die eigenständigen Seiten /principium/, /en/principium/, /milchstrassen-kalender-2027/
und /astro/milchstrassen-planer/ (Rechnung: js/planer.js, Orte: tools/orte_bauen.py).

Aufruf:  python3 tools/build_extra.py  und danach  python3 tools/build_pages.py  (Sitemap)
Kalenderdaten: tools/milchstrasse-2027.json (aus tools/milchstrassen_kalender.py)
"""
import hashlib, html, json, os, sys
from datetime import date, timedelta
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools/sprachen'))
import woerter; woerter.bauen()
SITE = 'https://albertojanev.com'
APPLE = 'https://books.apple.com/at/book/principium/id6777663924'
SKY = 'https://marketplace.skylum.com/classes/principium-bundle'
VER = lambda f: hashlib.sha1(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()[:8]
V = VER('css/artikel.css')
SV = hashlib.sha1(''.join(VER('js/sprachen/' + n) for n in sorted(os.listdir(os.path.join(ROOT, 'js/sprachen')))).encode()).hexdigest()[:8]
E = lambda s: html.escape(s, quote=True)
ASNAV = (('/astro/', 'Foto planen'), ('/astro/milchstrasse/', 'Milchstraße'), ('/astro/live/', 'Live-Himmel'), ('/astro/#werkzeuge', 'Alles'))
PERSON = {"@type": "Person", "@id": SITE + "/#person", "name": "Alberto Janev", "url": SITE + "/"}


# Kopf, Menü und Fuß der übersetzten Lernseiten (/en/astro/lernen/ …)
RAHMEN = {'en': ('Home', 'Photos', 'Stelluxia', 'Privacy', 'Legal notice', 'Contact', 'Menu', ('Plan photo', 'Milky Way', 'Live sky', 'Stack', 'Everything')),
          'sk': ('Domov', 'Fotky', 'Stelluxia', 'Ochrana súkromia', 'Tiráž', 'Kontakt', 'Ponuka', ('Plán fotky', 'Mliečna cesta', 'Obloha naživo', 'Stacking', 'Všetko')),
          'it': ('Home', 'Foto', 'Stelluxia', 'Privacy', 'Note legali', 'Contatti', 'Menu', ('Pianifica foto', 'Via Lattea', 'Cielo dal vivo', 'Stacking', 'Tutto')),
          'es': ('Inicio', 'Fotos', 'Stelluxia', 'Privacidad', 'Aviso legal', 'Contacto', 'Menú', ('Planear foto', 'Vía Láctea', 'Cielo en vivo', 'Apilar', 'Todo')),
          'hr': ('Početna', 'Fotografije', 'Stelluxia', 'Zaštita podataka', 'Impresum', 'Kontakt', 'Izbornik', ('Planiraj foto', 'Mliječna staza', 'Nebo uživo', 'Stacking', 'Sve')),
          'ru': ('Главная', 'Фото', 'Stelluxia', 'Конфиденциальность', 'Выходные данные', 'Контакты', 'Меню', ('План съёмки', 'Млечный Путь', 'Живое небо', 'Стекинг', 'Всё'))}
OGL = {'de': 'de_AT', 'en': 'en_US', 'sk': 'sk_SK', 'it': 'it_IT', 'es': 'es_ES', 'hr': 'hr_HR', 'ru': 'ru_RU'}


def page(path, lang, title, desc, body, graph, img, alts=(), cur='', css='', js='', netz='', astro=''):
    de = lang == 'de'
    nav = ([('/', 'Start'), ('/bilder/', 'Bilder'), ('/principium/', 'Principium'), ('/astro/', 'Stelluxia'), ('/youtube/', 'YouTube')] if de else
           [('/?lang=en', 'Home'), ('/bilder/?lang=en', 'Photos'), ('/en/principium/', 'Principium'), ('/astro/?lang=en', 'Stelluxia'), ('/youtube/?lang=en', 'YouTube'), ('/principium/', 'Deutsch')])
    foot = ([('/datenschutz/', 'Datenschutz'), ('/impressum/', 'Impressum'), ('/#kontakt', 'Kontakt')] if de else
            [('/datenschutz/?lang=en', 'Privacy'), ('/impressum/?lang=en', 'Legal notice'), ('/?lang=en#kontakt', 'Contact')])
    asn, R = ASNAV, None
    if astro and not de:
        R, q = RAHMEN[lang], '?lang=' + lang
        nav = [('/' + q, R[0]), ('/bilder/' + q, R[1]), ('/en/principium/', 'Principium'), ('/astro/' + q, R[2]), ('/youtube/' + q, 'YouTube')]
        foot = [('/datenschutz/' + q, R[3]), ('/impressum/' + q, R[4]), ('/' + q + '#kontakt', R[5])]
        asn = [(h.split('#')[0] + q + ('#' + h.split('#')[1] if '#' in h else ''), t) for (h, _), t in zip(ASNAV, R[7])]
    u = SITE + path
    if astro:
        js = (js + ' js/ton.js js/befehl.js js/konsole.js js/kosmo-figur.js js/kosmo.js js/kosmo-begleiter.js' + (' js/standort.js' if path in ('/astro/milchstrasse/', '/astro/live/', '/astro/atlas/', '/astro/objekte/', '/astro/milchstrassen-planer/') else '')).strip()
        css = css + ' css/hud.css css/rot.css css/kosmo.css'
    else:
        css = css + ' css/neu.css'
    lern = '/lernen/' in path
    if not lern:   # Übersetzung im Browser, Sprachwahl im Kopf
        js = 'js/uebersetzen.js ' + js
    lade = '' if lern or not de else '<script src="/js/sprachen/laden-a.js?v=%s" data-v="%s" data-w="%s"></script>\n' % (VER('js/sprachen/laden-a.js'), SV, 'a o' if 'objekte.js' in js else 'a')
    zus = ''.join(f'<link rel="stylesheet" href="/{x}?v={VER(x)}">\n' for x in css.split()) + ''.join(f'<script src="/{x}?v={VER(x)}" defer></script>\n' for x in js.split())
    a = ''.join('<link rel="alternate" hreflang="%s" href="%s">\n' % (l, SITE + p) for l, p in alts)
    n = ''.join('<a href="%s"%s>%s</a>' % (h, ' aria-current="page"' if h == path or (astro and h.split('?')[0] == '/astro/') else '', t) for h, t in nav)
    if de and alts and 'principium' in path:
        n += '<a href="/en/principium/" lang="en">English</a>'
    unter = ''
    if astro:
        unter = '<nav class="as-nav" aria-label="' + (R[2] if R else 'Stelluxia') + '"><a class="hm-k" href="' + nav[0][0] + '" aria-label="Home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 12 4l8.5 7.5M6 9.800V20h4.5v-5.5h3V20H18V9.800"/></svg></a>' + ''.join('<a href="%s"%s>%s</a>' % (h, ' aria-current="page"' if h == path or (h.endswith('#werkzeuge') and path not in [x for x, _ in ASNAV]) else '', t) for h, t in asn) + '</nav>\n'
    crumb = {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Start" if de else R[0] if R else "Home", "item": SITE + "/"}, *([{"@type": "ListItem", "position": 2, "name": R[2] if R else "Stelluxia", "item": SITE + "/astro/"}] if astro else []), {"@type": "ListItem", "position": 3 if astro else 2, "name": cur, "item": u}]}
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph + [PERSON, crumb]}, ensure_ascii=False).replace('</', '<\\/')
    out = f'''<!DOCTYPE html>
<html lang="{'de-AT' if de else lang}"><head><meta charset="utf-8">
<!-- Automatisch erzeugt mit tools/build_extra.py – hier nicht bearbeiten. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self';{' connect-src ' + netz + ';' if netz else ''} base-uri 'none'; form-action 'none'; object-src 'none'; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="author" content="Alberto Janev">
<meta name="theme-color" content="#000000">
{a}<link rel="canonical" href="{u}">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="{'book' if 'principium' in path else 'article'}">
<meta property="og:site_name" content="Alberto Janev">
<meta property="og:locale" content="{OGL[lang]}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{SITE + img}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{ld}</script>
<link rel="stylesheet" href="/css/artikel.css?v={V}">
{lade}{zus}</head><body{' class="as"' if astro else ''}>
<header class="top"><div class="w wide"><a href="{nav[0][0]}"><img src="/logo.png" width="184" height="240" alt="Alberto Janev"></a><nav aria-label="{'Menü' if de else R[6] if R else 'Menu'}">{n}</nav></div></header>
{unter}<main>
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
<ul class="l"><li><a href="/astro/">Stelluxia</a>: Nachtfotos planen, Einstellungen berechnen</li><li><a href="/astro/#labor">Astro-Labor</a>: vom Photon zum Pixel</li><li><a href="/milchstrassen-kalender-2027/">Milchstraßen-Kalender 2027 für Österreich</a></li></ul>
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
<ul class="l"><li><a href="/astro/?lang=en">Stelluxia</a>: plan night photos and calculate settings</li><li><a href="/astro/?lang=en#labor">Astro lab</a>: from photon to pixel</li></ul>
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
<p><a class="b1" href="/astro/milchstrassen-planer/">Eigenen Ort prüfen</a></p>
</div><div class="w wide">
<div class="tbl"><table class="cal"><caption>Die beste Nacht rund um jeden Neumond, berechnet für Schärding. Ortszeit, Sommerzeit berücksichtigt. Gold: die drei längsten Zeitfenster.</caption>
<thead><tr><th scope="col">Nacht 2027</th><th scope="col">Neumond</th><th scope="col">Uhrzeit</th><th scope="col">Richtung</th><th scope="col">Höhe</th><th scope="col">Gute Abende</th></tr></thead><tbody>
{tr}</tbody></table></div>
</div><div class="w">
<p>Mitte März und Ende September ist das Zeitfenster kürzer als eine Stunde. Der Planer nennt das „Passt mit Abstrichen“.</p>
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
<h2>Andere Orte und Tage</h2>
<p>Der Planer rechnet dir jede Nacht für jeden Ort aus, mit Wetter, Mondkalender und Animation.</p>
<p class="as-mehr"><a href="/astro/milchstrassen-planer/">Planer starten</a></p>
<h2>Weiter üben</h2>
<p>Im Astro-Labor siehst du, warum mehrere Aufnahmen weniger rauschen als eine. Ausführlich steht die Planung in meinem Buch.</p>
<p class="as-mehr"><a href="/astro/#labor">Astro-Labor</a><a href="/principium/">Buch Principium</a></p>
<h2>Wie der Kalender berechnet ist</h2>
<p class="sm">Berechnet mit der offenen Astronomie-Bibliothek Astropy in Schritten von 5 Minuten für Schärding (48,46° N, 13,43° O). Gezeigt wird je Neumond die Nacht mit langem Zeitfenster, die dem Neumond am nächsten liegt. „Gute Abende“ erreichen mindestens 80 % des längsten Zeitfensters. Stand: Dezember 2026.</p>
</div>''', [{"@type": "Article", "headline": "Milchstraßen-Kalender 2027 für Österreich", "inLanguage": "de-AT", "author": {"@id": SITE + "/#person"}, "datePublished": "2026-12-26", "image": SITE + "/bilder/astro/p2-final.jpg", "mainEntityOfPage": SITE + "/milchstrassen-kalender-2027/"}], '/bilder/astro/p2-final.jpg', (), 'Milchstraßen-Kalender 2027', 'css/astro.css', 'js/leiste.js', astro='kalender')

# ------------------------------------------------------------------ Planer
page('/astro/milchstrassen-planer/', 'de', 'Milchstraßen-Planer: Passt die Nacht? · Alberto Janev', 'Ort und Datum wählen und sofort sehen, ob das Zentrum der Milchstraße zu fotografieren ist: mit Animation, Wetter und Mondkalender. Kostenlos.', f'''
<div class="w pl pl-kopf">
<h1>Milchstraßen-Planer</h1>
<p class="lead">Wähle Ort und Datum. Du siehst sofort, ob die Nacht für die Milchstraße passt.</p>
</div>
<noscript><div class="w"><p>Der Planer braucht JavaScript. Ohne geht es mit dem <a href="/milchstrassen-kalender-2027/">Milchstraßen-Kalender 2027</a>.</p></div></noscript>
<div class="w pl" id="planer" data-szene="{'|'.join('/bilder/astro/%s?v=%s' % (x, VER('bilder/astro/' + x)) for x in ('milchstrasse-karte.jpg', 'land-farbe.jpg', 'land-form.jpg', 'land-maske.png'))}" data-orte="/js/orte.js?v={VER('js/orte.js')}" hidden>
<h2 id="wahl">Wo und wann?</h2>
<div class="pl-wahl">
<div><label for="p-ort">Ort oder Koordinaten</label><div class="pl-z"><input id="p-ort" type="text" role="combobox" aria-expanded="false" aria-controls="p-liste" aria-autocomplete="list" autocomplete="off" spellcheck="false" value="Schärding"><button type="button" id="p-gps">Mein Standort</button><ul id="p-liste" role="listbox" aria-label="Gefundene Orte" hidden></ul></div></div>
<div><label for="p-datum">Datum des Abends</label><div class="pl-z"><button type="button" id="p-vor" aria-label="Ein Tag zurück">‹</button><input id="p-datum" type="date" min="1950-01-01" max="2099-12-31"><button type="button" id="p-nach" aria-label="Ein Tag vor">›</button><button type="button" id="p-heute">Heute</button></div></div>
</div>
<p id="p-info" role="status"></p>
<h2 id="himmel">Dein Himmel in dieser Nacht</h2>
<div class="pl-buehne"><canvas id="p-himmel" aria-hidden="true"></canvas><canvas id="p-bild" role="img" aria-label="Vereinfachte Ansicht des Himmels: Lauf der Milchstraße, Mond und Himmelsrichtungen zur gewählten Uhrzeit"></canvas>
<div class="pl-u" id="p-urteil" tabindex="-1" aria-live="polite"><p id="p-nacht"></p><p id="p-wort"></p><p id="p-beste" hidden></p><p id="p-grund"></p><button type="button" id="p-weiter" hidden></button></div></div>
<div class="pl-leiste">
<div class="pl-jetzt"><button type="button" id="p-play" aria-pressed="false" aria-label="Nacht abspielen"><svg class="pp" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5v17L21 12z"/></svg><svg class="pa" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg></button><div><p id="p-uhr"></p><p id="p-lage"></p></div></div>
<div class="pl-gitter"><div class="pl-namen" aria-hidden="true"><span></span><span>Uhrzeit</span><span>Ganz dunkel</span><span>Zentrum hoch genug</span><span>Mond ist weg</span><span id="b-wolken-n" hidden>Wetter gut</span><b>Alles passt</b></div>
<div class="pl-bars"><div class="pl-spur"><input type="range" id="p-zeit" aria-label="Uhrzeit in der Nacht" min="0" max="287" step="1"></div><div id="p-stunden" aria-hidden="true"></div>
<div class="pl-b" id="b-dunkel" data-n="Ganz dunkel"></div><div class="pl-b" id="b-gc" data-n="Zentrum hoch genug"></div><div class="pl-b" id="b-mond" data-n="Mond ist weg"></div><div class="pl-b" id="b-wolken" data-n="Wetter gut" hidden></div><div class="pl-b gross" id="b-gut" data-n="Alles passt"></div><i id="p-strich"></i></div></div>
<div class="pl-ende"><span id="p-auf"></span><span id="p-unter"></span></div>
</div>
<p class="pl-hilfe">Spiel die Nacht ab oder zieh den Regler. Die gepunktete Linie zeigt den Weg des Zentrums, Gold ist die beste Zeit.</p>
<p class="as-mehr"><a id="p-bogen" href="/astro/live/#z=bogen">Ganzen Milchstraßenbogen ansehen</a></p>
<h2 id="check">Was passt, was stört?</h2>
<p class="pl-hilfe">Für ein gutes Foto müssen alle vier Punkte stimmen.</p>
<ul id="p-checks"></ul>
<h2 id="wetter">Wetter, Luft und Sichtweite</h2>
<div class="pl-w"><p id="w-text" role="status"></p>
<button type="button" id="w-knopf">Wetter laden</button>
<p class="sm" id="w-hinweis">Beim Laden gehen deine IP-Adresse und der gerundete Ort an MET Norway und Bright Sky. Mehr dazu im <a href="/datenschutz/">Datenschutz</a>.</p>
<dl id="w-werte"></dl><div id="w-tage"></div>
<p class="sm" id="w-stand" hidden>Vorhersage, keine Garantie. Schau kurz vor der Abfahrt noch einmal nach. Wetterdaten: <a href="https://api.met.no/" target="_blank" rel="noopener noreferrer">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Sichtweite: Deutscher Wetterdienst über <a href="https://brightsky.dev/" target="_blank" rel="noopener noreferrer">Bright Sky</a>. Werte gemittelt.</p></div>
<div class="pl-mk"><h2 id="mond">Mondkalender</h2><div><button type="button" id="k-vor" aria-label="Voriger Monat">‹</button><span id="k-titel" aria-live="polite"></span><button type="button" id="k-nach" aria-label="Nächster Monat">›</button></div></div>
<p class="pl-hilfe">Gold heißt: Die Milchstraße passt in dieser Nacht. Tippe auf einen Tag. Das Wetter ist hier nicht enthalten.</p>
<div class="pl-wt" aria-hidden="true"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div>
<div id="k-tage"></div>
<p class="pl-leg"><span class="a">passt</span><span class="b">passt mit Abstrichen</span><span class="c">passt nicht</span></p>
</div>
<div class="w">
<details class="mehr"><summary>Wann eine Nacht passt</summary>
<p>Drei Dinge müssen gleichzeitig stimmen: Das Zentrum der Milchstraße steht mindestens 5° über dem Horizont, die Sonne mindestens 18° darunter, und der Mond ist nicht am Himmel. Hast du das Wetter geladen, zählt es beim großen Urteil mit: Ab 60 % Wolken, bei Nebel oder Niederschlag passt die Nacht nicht, ab 26 % Wolken oder bei Dunst nur mit Abstrichen.</p>
<ul class="l">
<li><strong>Passt:</strong> Das Zeitfenster dauert mindestens eine Stunde.</li>
<li><strong>Passt mit Abstrichen:</strong> Das Zeitfenster ist kürzer, aber mindestens 20 Minuten lang. Oder es scheint nur eine schmale Mondsichel, bis 25 % beleuchtet.</li>
<li><strong>Passt nicht:</strong> Zu hell, zu tief oder zu kurz. Der Planer nennt dir den Grund.</li>
</ul>
</details>
<details class="mehr"><summary>Warum die Höhe so wichtig ist</summary>
<p>Je tiefer das Zentrum steht, desto länger ist der Weg des Lichts durch die Luft. Bei 12° ist er fast fünfmal so lang wie senkrecht nach oben. Darum wirkt die Milchstraße über dem Horizont schwächer und wärmer, auch in der Animation. Nimm sie möglichst dann auf, wenn sie am höchsten steht.</p>
</details>
<details class="mehr"><summary>Was der Planer nicht weiß</summary>
<p>Berge, Bäume und das Licht der Städte kennt er nicht. Such dir einen dunklen Platz mit freier Sicht zum Zentrum. In Österreich heißt das: nach Süden.</p>
</details>
<h2>Weiter planen</h2>
<p class="as-mehr"><a href="/milchstrassen-kalender-2027/">Kalender 2027</a><a href="/astro/atlas/">Milchstraßen-Atlas</a><a href="/principium/">Buch Principium</a></p>
<p class="sm">Der Himmel wird in deinem Browser berechnet, in Schritten von 5 Minuten. Uhrzeiten gelten für den gewählten Ort. Die Milchstraße in der Animation stammt aus meinen eigenen Aufnahmen und liegt an der richtigen Stelle zwischen den Sternen. Teile, die in Österreich nicht aufgehen, sind ergänzt. So hell wie auf dem Foto siehst du sie mit freiem Auge nicht. Sterne: Hipparcos-Katalog (ESA). Ortsdaten: <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, gekürzt.</p>
</div>''', [{"@type": "WebApplication", "name": "Milchstraßen-Planer", "url": SITE + "/astro/milchstrassen-planer/", "inLanguage": "de-AT", "applicationCategory": "UtilitiesApplication", "operatingSystem": "Browser", "isAccessibleForFree": True, "author": {"@id": SITE + "/#person"}}], '/bilder/astro/p2-final.jpg', (), 'Milchstraßen-Planer', 'css/planer.css css/astro.css', 'js/sterne.js js/planer.js', 'https://api.met.no https://api.brightsky.dev', astro='planer')


# ------------------------------------------------------------------ Observatorium
def ob(slug, title, desc, body, name, js='', netz='', app=True, lang='de'):
    u = ('' if lang == 'de' else '/' + lang) + f'/astro/{slug}/'
    alts = [(l, ('' if l == 'de' else '/' + l) + f'/astro/{slug}/') for l in ('de', *RAHMEN)] + [('x-default', f'/astro/{slug}/')] if slug.startswith('lernen') else ()
    page(u, lang, title, desc, body, [{"@type": "WebApplication", "name": name, "url": SITE + u, "inLanguage": "de-AT", "applicationCategory": "EducationalApplication", "operatingSystem": "Browser", "isAccessibleForFree": True, "author": {"@id": SITE + "/#person"}} if app else {"@type": "Article", "headline": title.split(' · ')[0], "inLanguage": "de-AT" if lang == 'de' else lang, "author": {"@id": SITE + "/#person"}, "datePublished": "2026-12-27", "mainEntityOfPage": SITE + u}], '/bilder/astro/p2-final.jpg', alts, name, 'css/astro.css css/observatorium.css', js, netz, astro=slug)


KARTE = f'data-karte="/bilder/astro/himmelskarte.jpg?v={VER("bilder/astro/himmelskarte.jpg")}" data-orte="/js/orte.js?v={VER("js/orte.js")}"'
ORTW = '<div class="ob-ort"><label for="o-ort">Ort oder Koordinaten</label><input id="o-ort" type="text" role="combobox" aria-expanded="false" aria-controls="o-liste" aria-autocomplete="list" autocomplete="off" spellcheck="false"><button type="button" id="o-gps">Mein Standort</button><ul id="o-liste" role="listbox" aria-label="Gefundene Orte" hidden></ul></div><p id="o-info" role="status"></p>'
NOJS = '<noscript><div class="w ob"><p>Diese Seite rechnet in deinem Browser und braucht dafür JavaScript.</p></div></noscript>'
Q_ST = 'Sterne: <a href="https://github.com/astronexus/ATHYG-Database" target="_blank" rel="noopener noreferrer">ATHYG-Katalog</a> (Gaia, Hipparcos, Tycho-2), <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Sternbilder: <a href="https://github.com/ofrohn/d3-celestial" target="_blank" rel="noopener noreferrer">d3-celestial</a> von Olaf Frohn, BSD-Lizenz.'
Q_OB = 'Objekte: <a href="https://github.com/mattiaverga/OpenNGC" target="_blank" rel="noopener noreferrer">OpenNGC</a> von Mattia Verga, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>, ergänzt. Entfernungen sind gerundet, besonders bei Nebeln schwanken die Angaben.'
Q_OR = 'Ortsdaten: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap-Mitwirkende</a>, <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL 1.0</a>, <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, gekürzt.'
kn = lambda an, t, on=True, i='': f'<button type="button" data-an="{an}"{" id=" + chr(34) + i + chr(34) if i else ""} aria-pressed="{str(on).lower()}">{t}</button>'
dl = lambda *a: '<dl>' + ''.join(f'<div><dt>{t}</dt><dd id="{i}"></dd></div>' for i, t in a) + '</dl>'

WELT_Q = 'Satelliten: Daten aus <a href="https://planet4589.org/space/gcat" target="_blank" rel="noopener noreferrer">GCAT</a> (J. McDowell, planet4589.org/space/gcat), <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, Auswahl und gekürzt. Bahnelemente: <a href="https://celestrak.org/" target="_blank" rel="noopener noreferrer">CelesTrak</a><span id="bahn-stand"></span>. Planetenkarten: <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer">Solar System Scope</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, angepasst. Mondkarte: NASA/LRO, gemeinfrei. Galaxie und Flugbahnen der Sonden: eigene Berechnung. Kometen und Asteroiden: Bahnen aus Daten von NASA/JPL, <a href="/datenschutz/">Quellen der 3D-Modelle</a>. Diese Webseite gehört nicht zur NASA.'
ob('milchstrasse', 'Milchstraße in Echtzeit: Planeten, Satelliten und Sonden der NASA · Alberto Janev', 'Von der Galaxie bis zur Raumstation: Planeten an ihrer genauen Position, Kometen und Asteroiden in 3D, alle Satelliten und Sonden der NASA seit 1958. Zeit vor- und zurückspulen.', f'''
<div class="vo-k"><h1 id="welt-h">Milchstraße in Echtzeit</h1><p id="welt-p">Von der Galaxie bis zur Raumstation. Dreh die Zeit zurück und sieh jede Mission der NASA starten.</p></div>{NOJS}
<div class="vo"><div class="we-l-w" id="welt-l"></div>
<div class="gx-k we" id="welt" data-planer="/astro/" data-bilder="/bilder/astro/galaxie.webp"></div>
<aside class="vo-i" id="welt-i"></aside><aside class="ms" id="welt-m"></aside>
<section class="vz" id="welt-z"></section></div>
<div class="w ob"><details class="fe mehr"><summary>Wie genau ist das?</summary><p>Die Planeten stehen auf Bogenminuten genau, gerechnet mit den Bahndaten der NASA (JPL) für die Jahre 1800 bis 2050. Tag und Nacht auf der Erde und die Mondphase stimmen zu jedem Zeitpunkt.</p><p>Start, Ende, Höhe und Neigung der Satelliten stammen aus dem Satellitenkatalog von Jonathan McDowell. Für die aktiven Satelliten kommen aktuelle Bahndaten dazu, sie stehen heute an der richtigen Stelle. Für frühere Jahre gibt es frei nur die Bahn, nicht den genauen Punkt darauf: Er ist geschätzt, und das steht bei jedem Satelliten dabei.</p><p>Die Wege der Sonden sind aus den echten Tagen von Start, Vorbeiflügen und Ankunft berechnet. Kleine Kurskorrekturen fehlen. Gezeigt sind Missionen, die die NASA selbst betreibt oder mitbetreibt.</p><p>Kometen und Asteroiden sind mit den Bahndaten der NASA (JPL) und der Anziehung aller Planeten durchgerechnet. Koma und Schweif sind nachgezeichnet, nicht gemessen.</p></details>
<p class="as-mehr"><a href="/astro/milchstrassen-planer/">Milchstraße fotografieren: zum Planer</a><a href="/astro/lernen/">Lernkurse</a><a href="/astro/atlas/">Atlas öffnen</a></p><p class="sm">{WELT_Q}</p></div>''', 'Milchstraße in Echtzeit', 'js/leiste.js js/himmel.js js/raumfahrt.js js/kleinkoerper.js js/welten.js', "'self'")

ob('live', 'Live-Himmel: Milchstraße, Mond und Planeten in Echtzeit · Alberto Janev', 'Der Himmel über deinem Ort in Echtzeit: Sonne, Mond, Planeten, Milchstraße, Sternzeit, Dämmerung und Wetter. Alle Werte laufen im Sekundentakt.', f'''
<div class="w ob ob-kopf"><h1>Live-Himmel</h1><p class="lead">Was gerade über dir am Himmel steht.</p></div>{NOJS}
<div class="w ob" id="live" {KARTE} hidden>
{ORTW}
<p id="l-satz"></p>
<details class="fe mehr"><summary>Uhrzeiten für Teleskop und Technik</summary><dl class="ob-stat"><div><dt>Ortszeit (<span id="l-st" class="ok">Live</span>)</dt><dd id="l-ort"></dd><dd id="l-tag"></dd></div><div><dt>Weltzeit UTC</dt><dd id="l-utc"></dd></div><div><dt>Sternzeit am Ort</dt><dd id="l-lst"></dd></div><div><dt>Julianisches Datum</dt><dd id="l-jd"></dd></div><div><dt>Himmel</dt><dd id="l-him"></dd></div></dl></details>
<h2>Himmel über dir</h2><p class="hi" id="l-hilfe"></p>
<div class="ob-leiste"><button type="button" data-modus="kuppel" aria-pressed="true">Ganzer Himmel</button><button type="button" data-modus="bogen" aria-pressed="false">Milchstraßenbogen</button><span class="tr"></span>{kn('linien', 'Sternbilder')}{kn('namen', 'Namen')}{kn('objekte', 'Nebel und Galaxien')}{kn('gitter', 'Gradnetz', False)}</div>
<div class="hv hv-kuppel" id="l-himmel"></div>
<div class="ob-zeit"><button type="button" id="l-live" aria-pressed="true">Jetzt</button><button type="button" id="l-play" aria-pressed="false" aria-label="Zeitraffer abspielen"><svg class="pp" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5v17L21 12z"/></svg><svg class="pa" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg></button><input type="range" id="l-regler" min="-720" max="720" step="5" value="0" aria-label="Zeit verschieben, bis zu 12 Stunden zurück oder vor"><input type="date" id="l-datum" min="1950-01-01" max="2050-12-31" aria-label="Datum"><p id="l-zt"></p></div>
<p class="ob-unter" id="l-tipp" role="status"></p>
<h2>Genaue Werte</h2><p class="hi">Tippe auf ein Thema, um es zu öffnen.</p>
<div class="ob-felder">
<details class="fe" open><summary>Sonne</summary>{dl(('so-h', 'Höhe'), ('so-a', 'Richtung'), ('so-u', 'Untergang'), ('so-n', 'Ganz dunkel ab'), ('so-m', 'Ganz dunkel bis'), ('so-o', 'Aufgang'))}</details>
<details class="fe" open><summary>Mond</summary><div class="jz-k l-mond" id="l-mond" data-farbe="/bilder/astro/mond-farbe.jpg?v={VER("bilder/astro/mond-farbe.jpg")}" data-hoehe="/bilder/astro/mond-hoehe.jpg?v={VER("bilder/astro/mond-hoehe.jpg")}"></div><p class="jz-l"><i></i>ganz dunkel <i class="m"></i>Mond am Himmel <i class="j"></i>jetzt</p>{dl(('mo-p', 'Phase'), ('mo-k', 'Beleuchtet'), ('mo-h', 'Höhe'), ('mo-a', 'Richtung'), ('mo-o', 'Aufgang'), ('mo-u', 'Untergang'), ('mo-r', 'Entfernung'), ('mo-d', 'Größe am Himmel'), ('mo-alt', 'Alter seit Neumond'), ('mo-n', 'Nächster Neumond'), ('mo-v', 'Nächster Vollmond'))}</details>
<details class="fe" open><summary>Zentrum der Milchstraße</summary><p class="st"><span id="gc-s"></span></p>{dl(('gc-h', 'Höhe'), ('gc-a', 'Richtung'), ('gc-l', 'Weg durch die Luft'), ('gc-o', 'Aufgang'), ('gc-u', 'Untergang'), ('gc-m', 'Höchster Stand'))}<p class="tx">Weg durch die Luft: 1 ist senkrecht nach oben. Je größer die Zahl, desto schwächer das Bild.</p><p class="as-mehr tx"><a href="/astro/milchstrassen-planer/" data-ort>Nacht planen</a></p></details>
<details class="fe br" open><summary>Höhe über 24 Stunden</summary><div id="l-kurve"></div><p class="leg"><span><i></i>Sonne</span><span><i class="m"></i>Mond</span><span><i class="z"></i>Zentrum der Milchstraße</span><span><i class="j"></i>gewählter Zeitpunkt</span></p></details>
<details class="fe br" open><summary>Planeten</summary><div class="tbl"><table class="pl-t"><thead><tr><th scope="col">Planet</th><th scope="col">Höhe</th><th scope="col">Richtung</th><th scope="col">Aufgang</th><th scope="col">Untergang</th><th scope="col">Helligkeit</th><th scope="col">Größe</th><th scope="col">Beleuchtet</th><th scope="col">Entfernung</th></tr></thead><tbody id="pl-b"></tbody></table></div><p class="tx">Weiß hervorgehoben: Der Planet steht über dem Horizont. Helligkeit in Größenklassen: je kleiner die Zahl, desto heller. Entfernung: 1 ist der Abstand von der Erde zur Sonne.</p></details>
<details class="fe br" open><summary>Wetter am Ort</summary><div class="wet"><p id="w-text" role="status">Wolken, Sichtweite, Tau und Wind. Danach aktualisiert sich das Wetter alle 15 Minuten von selbst.</p><button type="button" id="w-knopf" class="haupt">Wetter einschalten</button><div id="w-da" hidden><dl id="w-werte"></dl><p class="tx">Wolken in den nächsten Stunden</p><div id="w-std"></div></div><p class="sm">Dabei gehen deine IP-Adresse und der gerundete Ort an MET Norway und Bright Sky. Mehr dazu im <a href="/datenschutz/">Datenschutz</a>. Wetterdaten: <a href="https://api.met.no/" target="_blank" rel="noopener noreferrer">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Messwerte: Deutscher Wetterdienst über <a href="https://brightsky.dev/" target="_blank" rel="noopener noreferrer">Bright Sky</a>.</p></div></details>
<details class="fe zw" open><summary>Das lohnt sich heute</summary><p class="tx" id="ob-t"></p><div class="tbl"><table class="pl-t"><thead><tr><th scope="col">Objekt</th><th scope="col">Art</th><th scope="col">Höhe</th><th scope="col">Richtung</th><th scope="col">Brennweite</th></tr></thead><tbody id="ob-b"></tbody></table></div></details>
<details class="fe" open><summary>Polarstern einstellen</summary><div class="pol"><svg viewBox="-60 -60 120 120" role="img" aria-label="Lage des Polarsterns im Polsucher"><g fill="none" stroke="#7f9ab5"><circle r="44"/><path d="M-52 0H52M0-52V52" stroke-dasharray="3 4"/></g><circle r="2.5" fill="#58d68d"/><g id="po-z"><circle cy="-44" r="5" fill="#ffc45c"/></g></svg><p>Gelb: So steht der Polarstern mit freiem Auge zum Himmelspol (grün). Viele Polsucher drehen das Bild um 180 Grad.</p></div>{dl(('po-h', 'Höhe'), ('po-s', 'Stundenwinkel'))}</details>
</div></div>
<div class="w ob"><h2>Wie genau ist das?</h2><p>Sonne, Mond und Planeten rechnet dein Browser selbst. Gegen die Bahndaten der NASA (JPL DE421) geprüft, weichen Sonne und Mond höchstens 0,05° ab, die Planeten höchstens 0,14°. Die Höhe ist ohne die Lichtbrechung der Luft angegeben, die Objekte am Horizont um rund ein halbes Grad anhebt. Auf- und Untergänge berücksichtigen sie.</p><p>Die Planetenrechnung gilt für die Jahre 1950 bis 2050.</p><p class="sm">Die Milchstraße ist aus rund 2,5 Millionen Sternen berechnet. {Q_ST} {Q_OB} {Q_OR} Mondkarte: NASA/GSFC/Arizona State University.</p></div>''', 'Live-Himmel', 'js/katalog.js js/objekte.js js/himmel.js js/instrument.js js/live.js js/bewegung.js', 'https://api.met.no https://api.brightsky.dev')

TYPS = [('HII', 'Emissionsnebel', '#ff8c86', '<path d="M12 4l8 8-8 8-8-8z"/>'), ('RN', 'Reflexionsnebel', '#8fc1ff', '<path d="M12 4l8 8-8 8-8-8z"/>'), ('SNR', 'Supernova-Überrest', '#ffb071', '<path d="M12 4l8 8-8 8-8-8z"/>'), ('PN', 'Planetarischer Nebel', '#7fe8d0', '<circle cx="12" cy="12" r="5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'), ('DN', 'Dunkelnebel', '#a9b4c0', '<path stroke-dasharray="4 3" d="M4 4h16v16H4z"/>'), ('OC', 'Offener Sternhaufen', '#ffe37a', '<circle stroke-dasharray="2 3" cx="12" cy="12" r="8"/>'), ('GC', 'Kugelsternhaufen', '#ffc24d', '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4v16"/>'), ('GX', 'Galaxie', '#d9b3ff', '<ellipse cx="12" cy="12" rx="9" ry="4.5" transform="rotate(-28 12 12)"/>')]
LEG = '<ul class="leg2">' + ''.join(f'<li><svg viewBox="0 0 24 24" stroke="{c}" aria-hidden="true">{p}</svg>{n}</li>' for _, n, c, p in TYPS) + '</ul>'
SENS = '<option value="36x24">Vollformat</option><option value="23.5x15.6">APS-C (Sony, Nikon, Fuji)</option><option value="22.3x14.9">APS-C (Canon)</option><option value="17.3x13">Micro Four Thirds</option><option value="11.2x6.3">1/1,2 Zoll</option>'
ob('atlas', 'Milchstraßen-Atlas: Sommer- und Winterseite mit Sternbildern · Alberto Janev', 'Interaktive Karte der ganzen Milchstraße: Sommerseite, Winterseite, 88 Sternbilder, 8.892 Sterne und 335 Nebel, Sternhaufen und Galaxien.', f'''
<div class="w ob ob-kopf"><h1>Milchstraßen-Atlas</h1><p class="lead">Die ganze Milchstraße mit allen 88 Sternbildern, 8.892 Sternen und 335 Zielen für deine Kamera.</p></div>{NOJS}
<div class="w ob" id="atlas" {KARTE} hidden>
<div class="at-such"><label for="a-suche">Objekt, Stern oder Sternbild suchen</label><input id="a-suche" type="search" autocomplete="off" spellcheck="false" placeholder="M42, Orion, Wega"><ul id="a-treffer" hidden></ul><p id="a-leer" role="status"></p></div>
<div class="ob-leiste"><button type="button" data-ans="sommer" aria-pressed="true">Sommerseite</button><button type="button" data-ans="winter" aria-pressed="false">Winterseite</button><button type="button" data-ans="sued" aria-pressed="false">Südseite</button><button type="button" data-ans="ganz" aria-pressed="false">Ganzer Himmel</button></div>
<div class="hv" id="a-karte"><p id="a-lage"></p><div class="at-zoom"><button type="button" id="a-plus" aria-label="Näher heran">+</button><button type="button" id="a-minus" aria-label="Weiter weg">−</button></div></div>
<div class="ob-leiste">{kn('linien', 'Sternbilder')}{kn('namen', 'Namen')}{kn('objekte', 'Objekte', True, 'a-ob')}{kn('muster', 'Sternmuster', False, 'a-mu')}{kn('mitte', 'Mittellinie', False)}{kn('gitter', 'Gradnetz', False)}</div>
<p class="ob-unter" id="a-text"></p>
<div class="at-b"><section class="fe" id="a-info" aria-live="polite"><h2 id="a-name">Daten zum Objekt</h2><p class="tx"><span id="a-art">Tippe in der Karte auf ein Zeichen oder such oben nach einem Namen.</span><br><span id="a-satz"></span></p><dl id="a-daten"></dl></section>
<section class="fe"><h2>Karte einstellen</h2><div class="at-w"><div><label for="a-typ">Welche Objekte?</label><select id="a-typ"><option value="">Automatisch, mehr beim Hineinzoomen</option><option value="neb">Alle Nebel</option><option value="hau">Alle Sternhaufen</option><option value="gal">Alle Galaxien</option><option value="mes">Alle Messier-Objekte</option></select></div><div><label for="a-sensor">Deine Kamera</label><select id="a-sensor">{SENS}</select></div><div><label for="a-brenn">Brennweite in mm</label><input id="a-brenn" type="number" inputmode="numeric" min="5" max="6000" placeholder="zum Beispiel 200"></div><p id="a-feld" role="status"></p></div></section></div>
{LEG}
</div>
<div class="w ob"><h2>So benutzt du die Karte</h2><ul class="l"><li>Am Handy: Mit einem Finger drehst du die Karte zur Seite. Mit zwei Fingern zoomst und verschiebst du sie. Am Computer ziehst du mit der Maus.</li><li>Tippe auf ein Zeichen, um die Daten zum Objekt zu sehen.</li><li>Gib deine Brennweite ein und wähle ein Objekt. Der grüne Rahmen zeigt, was auf dein Foto passt.</li></ul>
<h2>Sommer- und Winterseite</h2><p>Wir sitzen mitten in der Scheibe der Milchstraße, rund 26.000 Lichtjahre vom Zentrum entfernt. Im Sommer schauen wir nachts nach innen, durch den dichtesten Teil der Scheibe. Im Winter schauen wir nach außen. Dort stehen weniger Sterne, darum ist das Band schwächer.</p>
<h2>Woraus die Karte besteht</h2><p>Das Band ist kein Foto. Es ist aus der Lage, Helligkeit und Farbe von rund 2,5 Millionen Sternen berechnet. Das schwache Leuchten der unzähligen fernen Sterne ist nach den Umrissen der Milchstraße ergänzt, die Farben sind verstärkt.</p><p class="sm">{Q_ST} {Q_OB}</p>
<p class="as-mehr"><a href="/astro/objekte/" data-ort>Objekte suchen</a><a href="/astro/live/" data-ort>Himmel live</a></p></div>''', 'Milchstraßen-Atlas', 'js/katalog.js js/objekte.js js/himmel.js js/atlas.js')

ob('objekte', 'Deep-Sky-Objekte: 335 Nebel, Haufen und Galaxien · Alberto Janev', 'Datenbank mit 335 Nebeln, Sternhaufen und Galaxien: alle Messier- und Caldwell-Objekte mit Höhe heute Nacht, bester Zeit und passender Brennweite.', f'''
<div class="w ob ob-kopf"><h1>Deep-Sky-Objekte</h1><p class="lead">335 Ziele für deine Kamera, darunter alle Messier- und Caldwell-Objekte. Die Höhe gilt für deinen Ort und dein Datum.</p></div>{NOJS}
<div class="w ob" id="objekte" {KARTE} hidden>
{ORTW}
<div class="ob-filter"><div><label for="d-suche">Suchen</label><input id="d-suche" type="search" autocomplete="off" spellcheck="false" placeholder="Name, Nummer oder Sternbild"></div>
<div><label for="d-datum">Datum des Abends</label><input id="d-datum" type="date" min="1950-01-01" max="2099-12-31"></div>
<div><label for="d-typ">Art</label><select id="d-typ"><option value="">Alle</option><option value="HII">Emissionsnebel</option><option value="RN">Reflexionsnebel</option><option value="DN">Dunkelnebel</option><option value="PN">Planetarische Nebel</option><option value="SNR">Supernova-Überreste</option><option value="OC">Offene Sternhaufen</option><option value="GC">Kugelsternhaufen</option><option value="GX">Galaxien</option><option value="GCL">Galaxienhaufen</option><option value="AST">Sternmuster</option><option value="DS">Doppelsterne</option></select></div>
<div><label for="d-hoch">Höhe in dieser Nacht</label><select id="d-hoch"><option value="0">Egal</option><option value="15">mindestens 15°</option><option value="30" selected>mindestens 30°</option><option value="50">mindestens 50°</option></select></div>
<div><label for="d-brenn">Deine Brennweite</label><select id="d-brenn"><option value="">Alle</option><option value="10-35">bis 35 mm</option><option value="35-100">35 bis 100 mm</option><option value="100-300">100 bis 300 mm</option><option value="300-800">300 bis 800 mm</option><option value="800-5000">über 800 mm</option></select></div>
<div><label for="d-schwer">Schwierigkeit</label><select id="d-schwer"><option value="">Alle</option><option value="1">nur leichte</option><option value="2">leichte und mittlere</option></select></div>
<div><label for="d-sort">Sortieren</label><select id="d-sort"><option value="">Bekannteste zuerst</option><option value="hoch">Höchster Stand</option><option value="hell">Hellste zuerst</option><option value="gross">Größte zuerst</option></select></div></div>
<p class="ob-unter" id="d-info"></p><p id="d-zahl" role="status"></p><ul id="d-liste"></ul><p id="d-leer" hidden>Nichts gefunden. Ändere die Höhe oder die Art.</p><button type="button" id="d-mehr">Mehr anzeigen</button>
</div><div class="w ob"><h2>Gut zu wissen</h2><p>Je höher ein Objekt steht, desto weniger Luft liegt dazwischen. Ab 30° wird es gut. Die Spalte „Beste Monate“ sagt dir, wann es um Mitternacht am höchsten steht.</p><p class="sm">{Q_OB} {Q_OR}</p></div>''', 'Deep-Sky-Objekte', 'js/katalog.js js/objekte.js js/himmel.js js/objektliste.js')

ob('ereignisse', 'Himmelsereignisse 2027 bis 2035: Finsternisse und Meteore · Alberto Janev', 'Alle Finsternisse, Sternschnuppen, Planeten und Supermonde bis 2035 mit Uhrzeit für Österreich. Berechnet mit den Bahndaten der NASA.', f'''
<div class="w ob ob-kopf"><h1>Himmelsereignisse</h1><p class="lead">Finsternisse, Sternschnuppen und Planeten von 2027 bis 2035. Alle Zeiten gelten für Österreich.</p></div>{NOJS}
<div class="w ob" id="ereignisse" hidden>
<p id="e-next" hidden>Als Nächstes in Österreich zu sehen<b id="e-n"></b><span id="e-c" role="timer"></span></p>
<div class="chips" role="group" aria-label="Art"><button type="button" data-art="" aria-pressed="true">Alle</button><button type="button" data-art="1" aria-pressed="false">Sonnenfinsternisse</button><button type="button" data-art="0" aria-pressed="false">Mondfinsternisse</button><button type="button" data-art="2" aria-pressed="false">Sternschnuppen</button><button type="button" data-art="3" aria-pressed="false">Planeten am besten zu sehen</button><button type="button" data-art="4" aria-pressed="false">Begegnungen</button><button type="button" data-art="5" aria-pressed="false">Merkur und Venus</button><button type="button" data-art="6" aria-pressed="false">Super- und Minimond</button></div>
<div class="ev-w"><div><label for="e-jahr">Jahr</label><select id="e-jahr"></select></div><label class="ck"><input type="checkbox" id="e-nur" checked>Was in Österreich nicht zu sehen ist, ausblenden</label></div>
<div id="e-liste"></div><p id="e-leer" hidden>In diesem Jahr gibt es dazu nichts mehr. Wähle ein anderes Jahr.</p>
</div><div class="w ob"><p class="warn">Schau nie ohne geprüften Sonnenfilter in die Sonne, auch nicht durch den Sucher. Der Filter gehört vor das Objektiv.</p><h2>Woher die Zeiten kommen</h2><p>Die Zeiten sind mit den Bahndaten der NASA (JPL) gerechnet. Höhen und Sichtbarkeit gelten für Oberösterreich, im übrigen Österreich ist es fast gleich. Wie viele Sternschnuppen kommen, kann niemand genau vorhersagen.</p><p class="as-mehr"><a href="/astro/live/">Himmel live</a><a href="/astro/arten/">Alle Arten der Astrofotografie</a></p></div>''', 'Himmelsereignisse', 'js/leiste.js js/ereignisse.js js/ereignisliste.js')

fld = lambda i, t, v, u='': f'<div><label for="{i}">{t}</label><input id="{i}" type="text" inputmode="decimal" value="{v}"></div>'
ob('rechner', 'Astrofotografie-Rechner: Bildfeld, Belichtung, Startrails · Alberto Janev', 'Sechs Rechner für Astrofotografie: Bildfeld, längste Belichtung (NPF und 500er-Regel), Sternspuren, Zeitraffer, Stacking und Teleskop.', f'''
<div class="w ob ob-kopf"><h1>Astrofotografie-Rechner</h1><p class="lead">Gib deine Kamera ein. Die Ergebnisse ändern sich sofort.</p></div>{NOJS}
<div class="w ob" id="rechner" hidden><p id="r-fehler" role="status" hidden>Bitte überall eine Zahl eingeben, die größer als 0 ist.</p><div class="re">
<details class="fe" open><summary>Deine Kamera und dein Bildfeld</summary><div class="ein"><div><label for="r-sensor">Sensor</label><select id="r-sensor">{SENS}</select></div>{fld('r-mp', 'Megapixel', '24')}{fld('r-f', 'Brennweite in mm', '20')}{fld('r-n', 'Blende f/', '2')}</div><div id="b-bild"></div><p class="tx" id="b-was"></p>{dl(('b-feld', 'Bildfeld'), ('b-px', 'Pixelgröße'), ('b-sk', 'Bildmaßstab'), ('b-mond', 'Der Mond auf dem Sensor'))}</details>
<details class="fe" open><summary>Wie lange belichten ohne Striche?</summary><div class="ein"><div><label for="r-de">Himmelsgegend</label><select id="r-de"><option value="0">Himmelsäquator (Orion)</option><option value="29" selected>Zentrum der Milchstraße</option><option value="45">Schwan, Andromeda</option><option value="70">nahe am Polarstern</option></select></div>{fld('r-t', 'Deine Belichtung in Sekunden', '10')}</div>{dl(('n-npf', 'Scharfe Sterne (NPF-Regel)'), ('n-500', 'Grobe 500er-Regel'), ('n-spur', 'So weit wandern die Sterne'))}<p class="tx" id="n-2"></p><p class="tx">Die NPF-Regel rechnet mit Blende und Pixelgröße. Sie ist strenger und passt besser zu modernen Kameras. Sensor, Brennweite und Blende kommen aus dem ersten Feld.</p></details>
<details class="fe" open><summary>Sternspuren</summary><div class="ein">{fld('s-std', 'Dauer in Stunden', '2')}{fld('s-t', 'Belichtung je Bild in Sekunden', '30')}{fld('s-p', 'Pause zwischen den Bildern in Sekunden', '1')}</div>{dl(('s-w', 'Länge der Bögen'), ('s-n', 'Anzahl'), ('s-l', 'Lücke durch die Pause'))}<p class="tx">Die Erde dreht sich in einer Stunde um 15 Grad. Halte die Pause kurz, sonst siehst du Lücken in den Bögen.</p></details>
<details class="fe" open><summary>Zeitraffer</summary><div class="ein">{fld('z-s', 'Länge des Films in Sekunden', '10')}<div><label for="z-fps">Bilder je Sekunde</label><select id="z-fps"><option>24</option><option selected>25</option><option>30</option><option>60</option></select></div>{fld('z-i', 'Abstand zwischen zwei Bildern in Sekunden', '15')}{fld('z-mb', 'Größe einer Aufnahme in MB', '40')}</div>{dl(('z-n', 'Anzahl'), ('z-d', 'So lange stehst du draußen'), ('z-g', 'Speicherplatz'))}</details>
<details class="fe" open><summary>Stacking</summary><div class="ein">{fld('k-n', 'Anzahl der Aufnahmen', '15')}{fld('k-t', 'Belichtung je Bild in Sekunden', '8')}</div>{dl(('k-g', 'Gesamtbelichtung'), ('k-r', 'Rauschen sinkt'), ('k-m', 'Für halb so viel Rauschen'))}<p class="tx">Das Rauschen sinkt mit der Wurzel aus der Anzahl. Viermal so viele Bilder halbieren es.</p></details>
<details class="fe" open><summary>Teleskop</summary><div class="ein">{fld('t-d', 'Öffnung in mm', '80')}{fld('t-f', 'Brennweite in mm', '480')}{fld('t-p', 'Pixelgröße in µm', '3,76')}{fld('t-s', 'Luftunruhe in Bogensekunden', '3')}</div>{dl(('t-o', 'Öffnungsverhältnis'), ('t-r', 'Kleinstes Detail'), ('t-k', 'Bildmaßstab'), ('t-u', 'Pixel zur Luftunruhe'), ('t-l', 'Lichtsammlung'))}</details>
</div></div><div class="w ob"><h2>So wird gerechnet</h2><ul class="l"><li>Bildfeld: 2 × arctan(Sensorseite ÷ 2 ÷ Brennweite), für Motive im Unendlichen.</li><li>NPF-Regel nach Frédéric Michaud, in der genauen Fassung mit Blende, Brennweite, Pixelgröße und Himmelsgegend.</li><li>Kleinstes Detail: Rayleigh-Grenze bei grünem Licht. In der Praxis begrenzt fast immer die Luftunruhe.</li><li>Vergleich mit dem Auge: Pupille mit 7 mm Durchmesser.</li></ul><p class="as-mehr"><a href="/astro/arten/">Alle Arten der Astrofotografie</a></p></div>''', 'Astrofotografie-Rechner', 'js/leiste.js js/rechner.js js/bewegung.js')

ART = [
 ('milchstrasse', 'Milchstraße mit Landschaft', 'Der beste Einstieg. Du brauchst nur Kamera, Stativ und einen dunklen Platz.', [('Ausrüstung', 'Weitwinkel mit großer Blende, Stativ'), ('Brennweite', '12 bis 35 mm'), ('Startwerte', 'f/2 bis f/2,8, 10 bis 20 s, ISO 1600 bis 6400'), ('Beste Zeit', 'Neumond, März bis September'), ('Wichtig', 'Für scharfe Sterne von Hand auf einen hellen Stern fokussieren')], '', [('/astro/milchstrassen-planer/', 'Nacht planen'), ('/astro/rechner/', 'Belichtung ausrechnen')]),
 ('panorama', 'Milchstraßenbogen als Panorama', 'Der ganze Bogen passt auf kein einzelnes Bild. Du nimmst mehrere Bilder nebeneinander auf und setzt sie zusammen.', [('Ausrüstung', 'Panoramakopf oder gut gerades Stativ'), ('Brennweite', '14 bis 35 mm, hochkant'), ('Startwerte', 'wie bei der Milchstraße, überall gleich'), ('Beste Zeit', 'März bis Mai, solange der Bogen flach liegt'), ('Wichtig', 'Ein Drittel Überlappung zwischen den Bildern')], '', [('/astro/live/#z=bogen', 'Bogen live ansehen')]),
 ('startrails', 'Sternspuren', 'Die Kamera bleibt stehen, die Erde dreht sich. So werden aus Sternen Bögen.', [('Ausrüstung', 'Stativ, Fernauslöser, voller Akku'), ('Brennweite', '14 bis 35 mm'), ('Startwerte', 'f/2,8 bis f/4, 30 s, ISO 400 bis 1600, viele Bilder ohne Pause'), ('Beste Zeit', 'jede klare Nacht, etwas Mond darf sein'), ('Wichtig', 'Richtung Polarstern entstehen Kreise')], '', [('/astro/rechner/', 'Bogenlänge ausrechnen')]),
 ('nachfuehrung', 'Mit Nachführung', 'Eine kleine Montierung dreht die Kamera mit dem Himmel. Du belichtest Minuten statt Sekunden.', [('Ausrüstung', 'Reisemontierung, stabiles Stativ'), ('Brennweite', '20 bis 200 mm'), ('Startwerte', 'f/2,8 bis f/4, 1 bis 3 Min., ISO 400 bis 1600'), ('Beste Zeit', 'Neumond, das ganze Jahr'), ('Wichtig', 'Achse genau auf den Himmelspol ausrichten. Der Vordergrund braucht ein eigenes Bild ohne Nachführung')], '', [('/astro/live/', 'Polarstern einstellen')]),
 ('deepsky', 'Nebel und Galaxien', 'Kleine, schwache Ziele mit viel Gesamtbelichtung. Hier zählt jede Stunde.', [('Ausrüstung', 'Tele oder kleines Teleskop, Montierung, Stacking'), ('Brennweite', '135 bis 1000 mm'), ('Startwerte', 'viele Bilder zu 1 bis 5 Min., zusammen mehrere Stunden'), ('Beste Zeit', 'Neumond, Ziel mindestens 30° hoch'), ('Wichtig', 'Dunkelbilder und Weißbilder mit aufnehmen')], '', [('/astro/objekte/', 'Ziel suchen'), ('/astro/atlas/', 'Im Atlas ansehen')]),
 ('mond', 'Mond', 'Der Mond ist hell. Belichte ihn kurz, fast wie bei Tag.', [('Ausrüstung', 'Tele, Stativ, Fernauslöser'), ('Brennweite', 'ab 300 mm'), ('Startwerte', 'f/8, 1/125 bis 1/250 s, ISO 100 bis 200'), ('Beste Zeit', 'rund um Halbmond, dann werfen Krater Schatten'), ('Wichtig', 'Viele kurze Bilder stapeln macht Details schärfer')], '', [('/astro/live/', 'Mond jetzt')]),
 ('planeten', 'Planeten', 'Planeten sind winzig. Du filmst sie und nimmst nur die schärfsten Bilder.', [('Ausrüstung', 'Teleskop mit viel Öffnung, Planetenkamera'), ('Brennweite', 'ab 2000 mm'), ('Startwerte', 'Video, 1 bis 3 Min., sehr kurze Einzelbilder'), ('Beste Zeit', 'Wenn der Planet der Sonne gegenübersteht (Opposition), hoch steht und die Luft ruhig ist'), ('Wichtig', 'Die ruhige Luft zählt mehr als die Dunkelheit')], '', [('/astro/ereignisse/#z=3', 'Beste Zeiten'), ('/astro/live/', 'Planeten jetzt')]),
 ('sonne', 'Sonne und Sonnenfinsternis', 'Sonnenflecken gehen mit jedem Tele, aber nur mit Filter.', [('Ausrüstung', 'Tele und geprüfter Sonnenfilter vor dem Objektiv'), ('Brennweite', 'ab 400 mm'), ('Startwerte', 'f/8, ISO 100, Zeit je nach Filter testen'), ('Beste Zeit', 'vormittags, dann ist die Luft ruhiger'), ('Wichtig', 'Nur bei einer totalen Finsternis darf der Filter ab, und nur während der völligen Bedeckung')], 'Nie ohne Filter vor dem Objektiv in die Sonne zielen. Das Auge kann in Sekunden erblinden, der Sensor kann verbrennen. Ein Graufilter reicht nicht.', [('/astro/ereignisse/#z=1', 'Sonnenfinsternisse')]),
 ('meteore', 'Sternschnuppen', 'Reine Geduld: Die Kamera macht Bild um Bild, bis eine durchs Feld zieht.', [('Ausrüstung', 'Weitwinkel mit großer Blende, Stativ, Intervallauslöser'), ('Brennweite', '14 bis 24 mm'), ('Startwerte', 'f/1,8 bis f/2,8, 10 bis 20 s, ISO 3200 bis 6400, ohne Pause'), ('Beste Zeit', 'nach Mitternacht in der Nacht des Maximums'), ('Wichtig', 'Rund 45° neben den Ausstrahlungspunkt zielen, dort sind die Spuren länger')], '', [('/astro/ereignisse/#z=2', 'Nächste Sternschnuppen')]),
 ('zeitraffer', 'Zeitraffer der Nacht', 'Aus hunderten Bildern wird ein kurzer Film, in dem die Milchstraße wandert.', [('Ausrüstung', 'Stativ, Intervallauslöser, Strom für die ganze Nacht'), ('Brennweite', '12 bis 24 mm'), ('Startwerte', 'wie bei der Milchstraße, alle 15 bis 30 s ein Bild'), ('Beste Zeit', 'Neumond, keine Wolken über Stunden'), ('Wichtig', 'Alles von Hand einstellen, sonst flackert der Film')], '', [('/astro/rechner/', 'Zeitraffer ausrechnen')])]
ob('arten', 'Alle Arten der Astrofotografie: Einstellungen und Ausrüstung · Alberto Janev', 'Zehn Arten der Astrofotografie mit Ausrüstung, Startwerten und bester Zeit: Milchstraße, Sternspuren, Deep-Sky, Mond, Planeten, Sonne und mehr.', '<div class="w ob ob-kopf"><h1>Alle Arten der Astrofotografie</h1><p class="lead">Zehn Wege zum Nachthimmel. Nimm die Werte als Start und passe sie an deine Kamera und deinen Himmel an.</p><div class="chips">' + ''.join(f'<a class="kn" href="#{i}">{t}</a>' for i, t, *_ in ART) + '</div><div class="ar-l">' + ''.join(f'<section class="fe" id="{i}"><h2>{t}</h2><p class="tx">{p}</p>{"<p class=warn>" + w + "</p>" if w else ""}<dl>{"".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in d)}</dl><p class="as-mehr">{"".join(f"<a href={chr(34)}{u}{chr(34)}>{n}</a>" for u, n in l)}</p></section>' for i, t, p, d, w, l in ART) + '</div></div>', 'Alle Arten', 'js/leiste.js js/bewegung.js', app=False)

FARB = [('f1', 'O', 'über 30.000 K', 'Alnitak'), ('f2', 'B', '10.000 bis 30.000 K', 'Rigel'), ('f3', 'A', '7.500 bis 10.000 K', 'Wega'), ('f4', 'F', '6.000 bis 7.500 K', 'Prokyon'), ('f5', 'G', '5.300 bis 6.000 K', 'Sonne'), ('f6', 'K', '3.900 bis 5.300 K', 'Arktur'), ('f7', 'M', 'unter 3.900 K', 'Beteigeuze')]
import sys as _s
_s.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lernen'))
from bauen import seiten as _lernen
_lernen(ob)

_s.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'beschreibung'))
from seite import seite as _beschreibung
_beschreibung(ob, VER)

ob('wissen', 'Milchstraße verstehen: Aufbau, Farben und Nebel · Alberto Janev', 'Wie die Milchstraße aufgebaut ist, warum Nebel rot oder blau leuchten, was Sternfarben verraten und warum die Luft Licht schluckt. Einfach erklärt.', f'''
<div class="w ob ob-kopf wi"><h1>Milchstraße verstehen</h1><p class="lead">Was du auf deinen Fotos siehst und warum es so aussieht.</p>
<figure><img src="/bilder/astro/band.webp" width="2048" height="560" alt="Berechnete Karte der ganzen Milchstraße, in der Mitte das Zentrum, außen die Winterseite"><figcaption>Die ganze Milchstraße, berechnet aus rund 2,5 Millionen Sternen. In der Mitte liegt das Zentrum.</figcaption></figure>
<h2>Der Aufbau</h2><p>So sähe die Milchstraße ungefähr von außen aus.</p><figure><img src="/bilder/astro/galaxie-breit.webp" width="1600" height="700" alt="Berechnetes Bild der Milchstraße von schräg oben, mit Balken und Spiralarmen" loading="lazy" decoding="async"><figcaption>Eigene Berechnung, kein Foto.</figcaption></figure><p class="as-mehr"><a href="/astro/milchstrasse/">In Echtzeit durch die Galaxie fliegen</a></p><p>Die Milchstraße ist eine flache Scheibe aus Sternen, Gas und Staub mit einem Balken in der Mitte und Spiralarmen.</p>
<div class="tbl"><table><tbody><tr><th scope="row">Durchmesser</th><td>rund 100.000 Lichtjahre</td></tr><tr><th scope="row">Dicke der dünnen Scheibe</th><td>rund 1.000 Lichtjahre</td></tr><tr><th scope="row">Abstand der Sonne zum Zentrum</th><td>rund 26.000 Lichtjahre</td></tr><tr><th scope="row">Eine Runde der Sonne</th><td>220 bis 250 Millionen Jahre</td></tr><tr><th scope="row">Sterne</th><td>100 bis 400 Milliarden</td></tr><tr><th scope="row">Schwarzes Loch im Zentrum</th><td>rund 4 Millionen Sonnenmassen</td></tr></tbody></table></div>
<p>Genaue Zahlen sind schwierig, weil wir selbst mitten in der Scheibe sitzen. Unsere Sonne liegt im Orion-Arm. Wie viele große Arme es gibt, darüber sind sich die Fachleute nicht einig.</p>
<h2>Warum man das Zentrum selbst nicht sieht</h2><p>Zwischen uns und dem Zentrum liegt so viel Staub, dass sichtbares Licht fast völlig verschluckt wird. Was du fotografierst, sind die hellen Sternwolken davor. Der dunkle Streifen in der Mitte ist kein Loch, sondern Staub.</p>
<h2>Warum Nebel verschiedene Farben haben</h2><ul class="l"><li><strong>Rot, Emissionsnebel:</strong> Sehr heiße junge Sterne bringen Wasserstoff zum Leuchten, vor allem bei 656 Nanometern. Normale Kameras filtern dieses Rot zum großen Teil weg.</li><li><strong>Blau, Reflexionsnebel:</strong> Staub wirft das Licht naher Sterne zurück, Blau stärker als Rot. Beispiel: die Plejaden.</li><li><strong>Grünblau, Planetarische Nebel:</strong> Hüllen sterbender Sterne. Sauerstoff leuchtet bei rund 500 Nanometern. Mit Planeten haben sie nichts zu tun, sie sehen im Teleskop nur so aus.</li><li><strong>Dunkel, Dunkelnebel:</strong> Kalter Staub, der die Sterne dahinter verdeckt.</li><li><strong>Fäden, Supernova-Überreste:</strong> Trümmer explodierter Sterne, die in den Raum hinausrasen.</li></ul>
<h2>Was die Farbe eines Sterns verrät</h2><p>Blaue Sterne sind heiß, rote kühl. Fachleute ordnen sie mit Buchstaben.</p><div class="farb">{''.join(f'<div class="{c}"><i></i><b>{b}</b>{t}<br>{s}</div>' for c, b, t, s in FARB)}</div>
<h2>Junge und alte Sternhaufen</h2><p>Offene Sternhaufen enthalten einige Dutzend bis einige tausend Sterne, liegen in der Scheibe und sind meist jung. Kugelsternhaufen enthalten hunderttausend und mehr, sind sehr alt und umgeben die Scheibe wie ein Schwarm. Die blauen Sterne sind darin längst verschwunden, darum wirken sie gelblich.</p>
<h2>Was „mag“ bedeutet</h2><p>Die Helligkeit wird in Größenklassen angegeben. Je kleiner die Zahl, desto heller. Fünf Klassen Unterschied sind das Hundertfache an Licht. Unter einem dunklen Himmel siehst du mit freiem Auge Sterne bis etwa 6 mag.</p>
<h2>Warum die Höhe zählt</h2><p>Steht ein Objekt tief, geht sein Licht durch mehr Luft. Senkrecht nach oben ist es eine Luftmasse, bei 30° Höhe sind es zwei, bei 12° fast fünf. Jede zusätzliche Luftmasse kostet bei klarem Himmel rund ein Sechstel des Lichts, Blau mehr als Rot.</p>
<h2>Warum Sterne flimmern</h2><p>Warme und kalte Luft mischen sich und verzerren das Bild ständig. Das nennt man Seeing. Bei uns verschmiert es Sterne auf etwa 2 bis 4 Bogensekunden. Darum bringt mehr Vergrößerung irgendwann nichts mehr.</p>
<p class="as-mehr"><a href="/astro/atlas/">Atlas öffnen</a><a href="/astro/objekte/">Objekte suchen</a><a href="/principium/">Buch Principium</a></p><p class="sm">{Q_ST} Das Bild der Milchstraße ist eine eigene Berechnung.</p></div>''', 'Wissen', 'js/leiste.js js/himmel.js js/bewegung.js', app=False)
