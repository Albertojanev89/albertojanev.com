# Baut die Lernseiten unter /astro/lernen/. Wird von tools/build_extra.py aufgerufen. PDFs macht tools/lernen/pdf.py (vorher laufen lassen).
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from texte1 import K1
from texte2 import K2
from bilder import BILD
from sprache import LANG, tx, kurse, svg, tabelle
import json, re
KURSE = K1 + K2
WURZEL = os.path.join(os.path.dirname(__file__), '..', '..')
BUCH = {'fa': 'Karttunen u. a., Fundamental Astronomy', 'irw': 'Irwin, Astrophysics: Decoding the Cosmos', 'jain': 'Jain, An Introduction to Astronomy and Astrophysics', 'schn': 'Schneider, Extragalactic Astronomy and Cosmology', 'phil': 'Phillips, Introduction to Quantum Mechanics', 'mill': 'Miller, Quantum Mechanics for Scientists and Engineers', 'sus': 'Susskind und Friedman, Quantum Mechanics: The Theoretical Minimum', 'chou': 'Choudhuri, Astrophysics for Physicists', 'lebl': 'LeBlanc, An Introduction to Stellar Astrophysics', 'nrc': 'National Research Council, Astronomy and Astrophysics in the New Millennium'}
BEI = {'licht': 1, 'himmel-in-bewegung': 2, 'optik': 3, 'atmosphaere': 0, 'quantenphysik': 3, 'sensor': 1, 'rauschen-und-stacking': 2, 'sterne': 2, 'nebel': 1, 'milchstrasse-und-galaxien': 1}
VERSUCH = {'licht': ('Dreh an der Wellenlänge', 'Vom Ultraviolett bis ins Infrarot: Farbe, Energie und was dein Sensor davon merkt.'), 'himmel-in-bewegung': ('Punkt oder Strich?', 'Stell Brennweite, Zeit und Ziel ein und sieh, wie weit der Stern über die Pixel wandert.'), 'optik': ('Was begrenzt deine Schärfe?', 'Beugung, Luft oder Pixel: Der größte Kreis gewinnt.'), 'atmosphaere': ('Lass das Ziel sinken', 'Beobachte, welche Farbe in der Luft zuerst verloren geht.'), 'quantenphysik': ('Photon für Photon', 'Schick Licht durch zwei Spalte und schau zu, wie aus Zufall ein Muster wird.'), 'sensor': ('Füll die Pixel', 'Finde die Grenze, ab der ein Stern seine Farbe verliert.'), 'rauschen-und-stacking': ('Stapel dein eigenes Bild', 'Erhöhe die Anzahl der Bilder und hol den Nebel aus dem Rauschen.'), 'sterne': ('Heiz einen Stern auf', 'Temperatur, Farbe und Klasse hängen direkt zusammen.'), 'nebel': ('Welcher Filter hilft?', 'Zwei Nebel, drei Filter und Stadtlicht davor.'), 'milchstrasse-und-galaxien': ('Reise in die Vergangenheit', 'Wie lange war das Licht unterwegs, das du heute fotografierst?')}
SPR = ('de',) + LANG
NAME = {'de': 'Deutsch', 'en': 'English', 'sk': 'Slovenčina', 'it': 'Italiano', 'es': 'Español', 'hr': 'Hrvatski', 'ru': 'Русский'}
LOC = {'de': 'de-AT', 'en': 'en-GB', 'sk': 'sk-SK', 'it': 'it-IT', 'es': 'es-ES', 'hr': 'hr-HR', 'ru': 'ru-RU'}
KL = {l: kurse(l, KURSE) for l in SPR}
VOR = lambda l: '' if l == 'de' else '/' + l
AST = lambda l: '/astro/' if l == 'de' else f'/astro/?lang={l}'
END = lambda l: '' if l == 'de' else '-' + l
def pdf(i, l='de'): return f'kurs-{i + 1:02d}-{KURSE[i]["slug"]}{END(l)}.pdf'
def alle(l='de'): return f'astro-lernkurse-alberto-janev{END(l)}.pdf'
def ordner(l='de'): return f'{VOR(l)}/astro/lernen/pdf/'
def mb(n, l='de'):
    p = os.path.join(WURZEL, ordner(l).strip('/'), n)
    if not os.path.exists(p): return 'PDF'
    g = os.path.getsize(p); x = f'{g / 1e6:.1f} MB'; return 'PDF, ' + ((x if l == 'en' else x.replace('.', ',')) if g > 95e4 else f'{round(g / 1000)} KB')
def min_(k): return max(10, 5 * round(sum(len(' '.join([l[1], *l[2], l[3]]).split()) for l in k['lek']) / 150 / 5) + 10)
MIN = [min_(k) for k in KURSE]
PLURAL = dict(zip(LANG, ('chapters', 'kapitoly', 'capitoli', 'capítulos', 'poglavlja', 'главы')))
def stelle(l, s):
    """Buchstelle wie „Abschnitte 2.5 und 2.6“ übersetzen."""
    if l == 'de' or tx(l, s) != s: return tx(l, s)
    if s.startswith('Kapitel') and ' und ' in s: s = s.replace('Kapitel', PLURAL[l])
    return re.sub(r'\b(Abschnitte|Abschnitt|Kapitel|Anhang|Kasten|und)\b', lambda m: tx(l, m[1]), s)
def buch(l, b): return BUCH[b] if l == 'de' else BUCH[b].replace(' u. a.', ' et al.').replace('Susskind und Friedman', 'Susskind, Friedman')
def quellen(l, k): return '; '.join(f'{buch(l, b)} ({stelle(l, s)})' for b, s in k['buch'])
def wahl(l, slug): return '<nav class="lsp" aria-label="Sprache / Language">' + ''.join(f'<a href="{VOR(x)}/astro/lernen/{slug}" hreflang="{x}" lang="{x}"{" aria-current=" + chr(34) + "true" + chr(34) if x == l else ""} aria-label="{NAME[x]}" title="{NAME[x]}">{x.upper()}</a>' for x in SPR) + '</nav>'

def kurs(i, l='de'):
    KU = KL[l]; k = KU[i]; f, us = BILD[k['slug']]; v = VERSUCH[k['slug']]; t_ = lambda s, **w: tx(l, s, **w); B = VOR(l) + '/astro/lernen/'
    L = ''.join(f'''<details class="le"{' open' if j == 0 else ''}><summary><i>{j + 1}</i><span><b>{t}</b><small>{kern}</small></span></summary><div>{''.join(f'<p>{a}</p>' for a in ab)}{f'<figure class="lb">{svg(l, f())}<figcaption>{t_(us)}</figcaption></figure>' if BEI[k['slug']] == j else ''}<p class="lt"><b>{t_('Für dein Foto')}</b>{tipp}</p></div></details>''' for j, (t, kern, ab, tipp) in enumerate(k['lek']))
    Q = ''.join(f'''<div class="lq-f" data-r="{r}"><h3>{fr}</h3>{''.join(f'<button type="button">{a}</button>' for a in an)}<p class="lq-e" hidden>{e}</p></div>''' for fr, an, r, e in k['quiz'])
    nach = f'<a class="lw" href="{B}{KU[i + 1]["slug"]}/"><small>{t_("Nächster Kurs")}</small><b>{KU[i + 1]["titel"]}</b></a>' if i < 9 else f'<a class="lw" href="{AST(l)}"><small>{t_("Geschafft. Jetzt raus damit")}</small><b>{t_("Deine nächste Nacht planen")}</b></a>'
    vor = f'<a class="lw" href="{B}{KU[i - 1]["slug"]}/"><small>{t_("Voriger Kurs")}</small><b>{KU[i - 1]["titel"]}</b></a>' if i else f'<a class="lw" href="{B}"><small>{t_("Zurück")}</small><b>{t_("Alle Lernkurse")}</b></a>'
    return f'''
<div class="w ob ob-kopf lk">{wahl(l, k['slug'] + '/')}<p class="lz-w"><a href="{B}">{t_('Alle Lernkurse')}</a><span>{t_('Kurs {a} von 10, rund {b} Minuten', a=i + 1, b=MIN[i])}</span></p><h1>{k['titel']}</h1><p class="lead">{k['kurz']}</p>
<ul class="lzi">{''.join(f'<li>{z}</li>' for z in k['ziel'])}</ul>
<p class="as-mehr"><a href="{ordner(l)}{pdf(i, l)}" download>{t_('Kurs herunterladen ({a})', a=mb(pdf(i, l), l))}</a><a href="#quiz">{t_('Zum Quiz')}</a></p>
<h2>{t_('Lektionen')}</h2>{L}
<h2>{t_(v[0])}</h2><p class="lp">{t_(v[1])}</p><div class="lv" id="versuch" data-v="{k['slug']}" data-n="{t_(v[0])}"></div><noscript><p>{t_('Dieser Versuch braucht JavaScript.')}</p></noscript>
<div class="l2"><section><h2>{t_('Zum Merken')}</h2><ul class="lm">{''.join(f'<li>{m}</li>' for m in k['merk'])}</ul></section><section><h2>{t_('Übung: {a}', a=k['ueb'][0])}</h2><p>{k['ueb'][1]}</p></section></div>
<div class="lq" id="quiz"><h2>{t_('Quiz')}</h2>{Q}<p class="lq-s" role="status">{t_('Fünf Fragen. Tippe auf eine Antwort.')}</p></div>
<h2>{t_('Wörter aus diesem Kurs')}</h2><dl class="lg">{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in k['glossar'])}</dl>
<nav class="ln" aria-label="{t_('Weiter')}">{vor}{nach}</nav>
<p class="sm">{t_('Fachliche Grundlage und zum Weiterlesen: {a}. Texte, Zeichnungen und Versuche: Alberto Janev. Zahlen sind gerundet.', a=quellen(l, k))}</p></div>'''

def start(l='de'):
    t_ = lambda s, **w: tx(l, s, **w); KU = KL[l]; B = VOR(l) + '/astro/lernen/'
    G = (('Den Himmel lesen', 'Licht, Bewegung, Optik und Luft.', range(0, 4)), ('In die Tiefe', 'Quanten, Sensor und Rauschen.', range(4, 7)), ('Die Motive verstehen', 'Sterne, Nebel und Galaxien.', range(7, 10)))
    T = ''.join(f'<h2>{t_(t)}</h2><p class="lp">{t_(u)}</p><div class="lka">' + ''.join(f'''<article><i>{i + 1}</i><div><h3><a href="{B}{KU[i]['slug']}/">{KU[i]['titel']}</a></h3><p>{KU[i]['kurz']}</p><p class="lkf"><span>{t_('rund {b} Minuten', b=MIN[i])}</span><a href="{ordner(l)}{pdf(i, l)}" download aria-label="{t_('{a} als PDF herunterladen', a=KU[i]['titel'])}">{mb(pdf(i, l), l)}</a></p></div></article>''' for i in r) + '</div>' for t, u, r in G)
    return f'''
<div class="w ob ob-kopf lk">{wahl(l, '')}<h1>{t_('Astrofotografie verstehen')}</h1><p class="lead">{t_('Zehn Kurse über Astronomie und Quantenphysik, geschrieben für deine Kamera. Kurze Lektionen, Versuche zum Ausprobieren, Übungen für draußen und ein Quiz.')}</p>
<p class="as-mehr"><a href="{B}{KU[0]['slug']}/">{t_('Mit Kurs 1 beginnen')}</a><a href="{ordner(l)}{alle(l)}" download>{t_('Alle 10 Kurse herunterladen ({a})', a=mb(alle(l), l))}</a></p>
{T}
<p class="sm">{t_('Die Kurse bauen aufeinander auf, du kannst aber überall einsteigen. Du brauchst keine Mathematik über Grundrechnen hinaus. Fachliche Grundlage: {a}. Alle Texte und Zeichnungen sind eigene Arbeit.', a='; '.join(buch(l, b) for b in BUCH))}</p></div>'''

def seiten(ob):
    js = open(os.path.join(WURZEL, 'js/lernen.js'), encoding='utf-8').read()
    for l in LANG:   # Tabelle für die Versuche: nur Texte, die js/lernen.js wirklich benutzt
        t = {k: v for k, v in tabelle(l).items() if "'" + k + "'" in js}
        open(os.path.join(WURZEL, f'js/lernen-{l}.js'), 'w', encoding='utf-8', newline='\n').write('/* Automatisch erzeugt mit tools/build_extra.py aus tools/lernen/i18n/kurz.txt */\nwindow.LERN = ' + json.dumps({'l': LOC[l], 't': t}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    for l in SPR:
        J = 'js/lernen.js' if l == 'de' else f'js/lernen-{l}.js js/lernen.js'; t_ = lambda s, **w: tx(l, s, **w)
        ob('lernen', t_('Astrofotografie lernen: 10 Kurse über Himmel, Licht und Quanten') + ' · Alberto Janev', t_('Zehn kostenlose Lernkurse für Astrofotografen: Licht, Optik, Sensor, Rauschen, Sterne, Nebel und Galaxien. Mit Versuchen, Quiz und PDF zum Herunterladen.'), start(l), t_('Astrofotografie verstehen') if l != 'de' else 'Astrofotografie lernen', J, app=False, lang=l)
        for i, k in enumerate(KL[l]):
            ob('lernen/' + k['slug'], t_('{a}: Lernkurs {b} für Astrofotografen', a=k['titel'], b=i + 1) + ' · Alberto Janev', k['kurz'] + ' ' + t_('Mit Versuch, Übung, Quiz und PDF.'), kurs(i, l), k['titel'], J, app=False, lang=l)
