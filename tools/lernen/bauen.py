# Baut die Lernseiten unter /astro/lernen/. Wird von tools/build_extra.py aufgerufen. PDFs macht tools/lernen/pdf.py (vorher laufen lassen).
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from texte1 import K1
from texte2 import K2
from bilder import BILD
KURSE = K1 + K2
WURZEL = os.path.join(os.path.dirname(__file__), '..', '..')
BUCH = {'fa': 'Karttunen u. a., Fundamental Astronomy', 'irw': 'Irwin, Astrophysics: Decoding the Cosmos', 'jain': 'Jain, An Introduction to Astronomy and Astrophysics', 'schn': 'Schneider, Extragalactic Astronomy and Cosmology', 'phil': 'Phillips, Introduction to Quantum Mechanics', 'mill': 'Miller, Quantum Mechanics for Scientists and Engineers', 'sus': 'Susskind und Friedman, Quantum Mechanics: The Theoretical Minimum', 'chou': 'Choudhuri, Astrophysics for Physicists', 'lebl': 'LeBlanc, An Introduction to Stellar Astrophysics', 'nrc': 'National Research Council, Astronomy and Astrophysics in the New Millennium'}
BEI = {'licht': 1, 'himmel-in-bewegung': 2, 'optik': 3, 'atmosphaere': 0, 'quantenphysik': 3, 'sensor': 1, 'rauschen-und-stacking': 2, 'sterne': 2, 'nebel': 1, 'milchstrasse-und-galaxien': 1}
VERSUCH = {'licht': ('Dreh an der Wellenlänge', 'Vom Ultraviolett bis ins Infrarot: Farbe, Energie und was dein Sensor davon merkt.'), 'himmel-in-bewegung': ('Punkt oder Strich?', 'Stell Brennweite, Zeit und Ziel ein und sieh, wie weit der Stern über die Pixel wandert.'), 'optik': ('Was begrenzt deine Schärfe?', 'Beugung, Luft oder Pixel: Der größte Kreis gewinnt.'), 'atmosphaere': ('Lass das Ziel sinken', 'Beobachte, welche Farbe in der Luft zuerst verloren geht.'), 'quantenphysik': ('Photon für Photon', 'Schick Licht durch zwei Spalte und schau zu, wie aus Zufall ein Muster wird.'), 'sensor': ('Füll die Pixel', 'Finde die Grenze, ab der ein Stern seine Farbe verliert.'), 'rauschen-und-stacking': ('Stapel dein eigenes Bild', 'Erhöhe die Anzahl der Bilder und hol den Nebel aus dem Rauschen.'), 'sterne': ('Heiz einen Stern auf', 'Temperatur, Farbe und Klasse hängen direkt zusammen.'), 'nebel': ('Welcher Filter hilft?', 'Zwei Nebel, drei Filter und Stadtlicht davor.'), 'milchstrasse-und-galaxien': ('Reise in die Vergangenheit', 'Wie lange war das Licht unterwegs, das du heute fotografierst?')}
def pdf(i): return f'kurs-{i + 1:02d}-{KURSE[i]["slug"]}.pdf'
ALLE = 'astro-lernkurse-alberto-janev.pdf'
def mb(n):
    p = os.path.join(WURZEL, 'astro/lernen/pdf', n)
    if not os.path.exists(p): return 'PDF'
    g = os.path.getsize(p); return 'PDF, ' + (f'{g / 1e6:.1f} MB'.replace('.', ',') if g > 95e4 else f'{round(g / 1000)} KB')
def min_(k): return max(10, 5 * round(sum(len(' '.join([l[1], *l[2], l[3]]).split()) for l in k['lek']) / 150 / 5) + 10)

def kurs(i):
    k = KURSE[i]; f, us = BILD[k['slug']]; v = VERSUCH[k['slug']]
    L = ''.join(f'''<details class="le"{' open' if j == 0 else ''}><summary><i>{j + 1}</i><span><b>{t}</b><small>{kern}</small></span></summary><div>{''.join(f'<p>{a}</p>' for a in ab)}{f'<figure class="lb">{f()}<figcaption>{us}</figcaption></figure>' if BEI[k['slug']] == j else ''}<p class="lt"><b>Für dein Foto</b>{tipp}</p></div></details>''' for j, (t, kern, ab, tipp) in enumerate(k['lek']))
    Q = ''.join(f'''<div class="lq-f" data-r="{r}"><h3>{fr}</h3>{''.join(f'<button type="button">{a}</button>' for a in an)}<p class="lq-e" hidden>{e}</p></div>''' for fr, an, r, e in k['quiz'])
    nach = f'<a class="lw" href="/astro/lernen/{KURSE[i + 1]["slug"]}/"><small>Nächster Kurs</small><b>{KURSE[i + 1]["titel"]}</b></a>' if i < 9 else '<a class="lw" href="/astro/"><small>Geschafft. Jetzt raus damit</small><b>Deine nächste Nacht planen</b></a>'
    return f'''
<div class="w ob ob-kopf lk"><p class="lz-w"><a href="/astro/lernen/">Alle Lernkurse</a><span>Kurs {i + 1} von 10, rund {min_(k)} Minuten</span></p><h1>{k['titel']}</h1><p class="lead">{k['kurz']}</p>
<ul class="lzi">{''.join(f'<li>{z}</li>' for z in k['ziel'])}</ul>
<p class="as-mehr"><a href="/astro/lernen/pdf/{pdf(i)}" download>Kurs herunterladen ({mb(pdf(i))})</a><a href="#quiz">Zum Quiz</a></p>
<h2>Lektionen</h2>{L}
<h2>{v[0]}</h2><p class="lp">{v[1]}</p><div class="lv" id="versuch" data-v="{k['slug']}" data-n="{v[0]}"></div><noscript><p>Dieser Versuch braucht JavaScript.</p></noscript>
<div class="l2"><section><h2>Zum Merken</h2><ul class="lm">{''.join(f'<li>{m}</li>' for m in k['merk'])}</ul></section><section><h2>Übung: {k['ueb'][0]}</h2><p>{k['ueb'][1]}</p></section></div>
<div class="lq" id="quiz"><h2>Quiz</h2>{Q}<p class="lq-s" role="status">Fünf Fragen. Tippe auf eine Antwort.</p></div>
<h2>Wörter aus diesem Kurs</h2><dl class="lg">{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in k['glossar'])}</dl>
<nav class="ln" aria-label="Weiter">{f'<a class="lw" href="/astro/lernen/{KURSE[i - 1]["slug"]}/"><small>Voriger Kurs</small><b>{KURSE[i - 1]["titel"]}</b></a>' if i else '<a class="lw" href="/astro/lernen/"><small>Zurück</small><b>Alle Lernkurse</b></a>'}{nach}</nav>
<p class="sm">Fachliche Grundlage und zum Weiterlesen: {'; '.join(f'{BUCH[b]} ({s})' for b, s in k['buch'])}. Texte, Zeichnungen und Versuche: Alberto Janev. Zahlen sind gerundet.</p></div>'''

def start():
    G = (('Den Himmel lesen', 'Licht, Bewegung, Optik und Luft.', range(0, 4)), ('In die Tiefe', 'Quanten, Sensor und Rauschen.', range(4, 7)), ('Die Motive verstehen', 'Sterne, Nebel und Galaxien.', range(7, 10)))
    T = ''.join(f'<h2>{t}</h2><p class="lp">{u}</p><div class="lka">' + ''.join(f'''<article><i>{i + 1}</i><div><h3><a href="/astro/lernen/{KURSE[i]['slug']}/">{KURSE[i]['titel']}</a></h3><p>{KURSE[i]['kurz']}</p><p class="lkf"><span>rund {min_(KURSE[i])} Minuten</span><a href="/astro/lernen/pdf/{pdf(i)}" download aria-label="{KURSE[i]['titel']} als PDF herunterladen">{mb(pdf(i))}</a></p></div></article>''' for i in r) + '</div>' for t, u, r in G)
    return f'''
<div class="w ob ob-kopf lk"><h1>Astrofotografie verstehen</h1><p class="lead">Zehn Kurse über Astronomie und Quantenphysik, geschrieben für deine Kamera. Kurze Lektionen, Versuche zum Ausprobieren, Übungen für draußen und ein Quiz.</p>
<p class="as-mehr"><a href="/astro/lernen/{KURSE[0]['slug']}/">Mit Kurs 1 beginnen</a><a href="/astro/lernen/pdf/{ALLE}" download>Alle 10 Kurse herunterladen ({mb(ALLE)})</a></p>
{T}
<p class="sm">Die Kurse bauen aufeinander auf, du kannst aber überall einsteigen. Du brauchst keine Mathematik über Grundrechnen hinaus. Fachliche Grundlage: {'; '.join(BUCH.values())}. Alle Texte und Zeichnungen sind eigene Arbeit.</p></div>'''

def seiten(ob):
    ob('lernen', 'Astrofotografie lernen: 10 Kurse über Himmel, Licht und Quanten · Alberto Janev', 'Zehn kostenlose Lernkurse für Astrofotografen: Licht, Optik, Sensor, Rauschen, Sterne, Nebel und Galaxien. Mit Versuchen, Quiz und PDF zum Herunterladen.', start(), 'Astrofotografie lernen', app=False)
    for i, k in enumerate(KURSE):
        ob('lernen/' + k['slug'], f'{k["titel"]}: Lernkurs {i + 1} für Astrofotografen · Alberto Janev', k['kurz'] + ' Mit Versuch, Übung, Quiz und PDF.', kurs(i), k['titel'], 'js/lernen.js', app=False)
