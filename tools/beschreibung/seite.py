"""Seite /astro/beschreibung/. Texte in text.txt (de|en|sk|it|es|hr|ru, auch Wörterbuch), Bilder macht bilder.py."""
import os
D = os.path.dirname(os.path.abspath(__file__))
T = [z.split('|')[0] for z in open(D + '/text.txt', encoding='utf-8').read().split('\n') if z and z[0] != '#']
def bild(n, alt):
    b, h = (720, 1018) if n == 'plan' else (620, 1240)   # Maße wie in bilder.py
    return f'<figure class="bs-b{" bs-p" if n == "plan" else ""}"><img data-bs="{n}" src="/bilder/astro/beschreibung/de-{n}.webp" width="{b}" height="{h}" alt="{alt}" loading="lazy" decoding="async"></figure>'
def seite(ob, ver):
    i = iter(T); n = lambda: next(i); kurz = n(); titel = n(); desc = n(); h1 = n(); lead = n(); start = n()
    s = f'<div class="w ob ob-kopf"><h1>{h1}</h1><p class="lead">{lead}</p><p class="as-mehr"><a href="/astro/">{start}</a></p></div>\n<div class="w ob bs">'
    s += f'<h2>{n()}</h2><ul class="l">' + ''.join(f'<li>{n()}</li>' for _ in range(4)) + '</ul>'
    s += f'<h2>{n()}</h2>'
    for k in ('ort', 'wetter', 'motiv', 'kamera', 'himmel', 'ergebnis', 'plan'):
        h = n(); s += f'<section class="bs-s"><div><h3>{h}</h3><p>{n()}</p></div>{bild(k, h.split(". ")[1])}</section>'
    h = n(); s += f'<section class="bs-s"><div><h2>{h}</h2><p>{n()}</p></div>{bild("luxi", h)}</section>'
    s += f'<h2>{n()}</h2>'
    for k, u, h in (('live', 'live', 'Live-Himmel'), ('welt', 'milchstrasse', 'Milchstraße in Echtzeit'), ('atlas', 'atlas', 'Milchstraßen-Atlas')):
        s += f'<section class="bs-s"><div><h3><a href="/astro/{u}/">{h}</a></h3><p>{n()}</p></div>{bild(k, h)}</section>'
    s += f'<p>{n()}</p><p class="as-mehr"><a href="/astro/milchstrassen-planer/">Milchstraßen-Planer</a><a href="/astro/ereignisse/">Himmelsereignisse</a><a href="/astro/rechner/">Rechner</a><a href="/astro/lernen/">Lernkurse</a></p>'
    s += f'<h2>{n()}</h2><h3>{n()}</h3><p>{n()}</p><p>{n()}</p><p>{n()}</p>'
    s += f'<h3>{n()}</h3><p>{n()}</p><p>{n()}</p><p class="as-mehr"><a href="/datenschutz/">{n()}</a></p>'
    s += f'<h3>{n()}</h3><p class="warn">{n()}</p><p>{n()}</p>'
    s += f'<h2>{n()}</h2>' + ''.join(f'<details class="fe"><summary>{n()}</summary><p class="tx">{n()}</p></details>' for _ in range(4))
    s += f'<p class="bs-n">{n()}</p><p class="as-mehr"><a href="/astro/">{start}</a></p></div>'
    ob('beschreibung', titel, desc, s, kurz, 'js/leiste.js js/beschreibung.js js/bewegung.js', app=False)
