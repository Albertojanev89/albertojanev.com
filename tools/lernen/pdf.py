# Erzeugt die PDFs der Lernkurse (A4, heller Grund zum Ausdrucken). Braucht Playwright mit Chromium. Aufruf: python3 tools/lernen/pdf.py
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bauen import KURSE, BILD, BEI, BUCH, ALLE, pdf, WURZEL
from playwright.sync_api import sync_playwright
W = os.path.abspath(WURZEL); Z = os.path.join(W, 'astro/lernen/pdf'); os.makedirs(Z, exist_ok=True)
CSS = f'''@font-face{{font-family:"Exo 2";src:url(file://{W}/schrift/exo2.woff2);font-weight:100 900}}@font-face{{font-family:Mulish;src:url(file://{W}/schrift/mulish.woff2);font-weight:200 900}}
@page{{size:A4;margin:19mm 20mm 20mm}}*{{box-sizing:border-box}}body{{margin:0;color:#15181c;font:400 11pt/1.52 Mulish,sans-serif}}h1,h2,h3,b.n{{font-family:"Exo 2",sans-serif;line-height:1.15}}
.k{{break-before:page}}.k:first-child{{break-before:auto}}h1{{margin:0 0 3mm;font-size:27pt;font-weight:700}}.kn{{margin:0 0 2mm;color:#8a6400;font:600 11pt "Exo 2"}}.lead{{margin:0 0 5mm;font-size:13pt;line-height:1.4;max-width:150mm}}
.zi{{margin:0 0 7mm;padding:3.5mm 0 3.5mm 6mm;border-block:.4mm solid #15181c}}.zi li{{margin:.8mm 0}}h2{{margin:7mm 0 1.5mm;font-size:15pt;font-weight:700;break-after:avoid}}h2 i{{display:inline-block;min-width:8mm;color:#8a6400;font-style:normal}}
.kern{{margin:0 0 2mm;font-weight:700;break-after:avoid}}p{{margin:0 0 2.4mm;orphans:3;widows:3}}.t{{margin:3mm 0 0;padding:2.6mm 4mm;border-left:1mm solid #d99a00;background:#fbf4e2;break-inside:avoid}}.t b{{display:block;font-family:"Exo 2"}}
figure{{margin:4mm auto;width:128mm;break-inside:avoid}}figcaption{{color:#4c545e;font-size:10pt;text-align:center}}svg{{display:block;width:100%}}
.m{{margin:0;padding-left:5.5mm}}.m li{{margin:1mm 0}}.b{{break-inside:avoid}}ol.q{{margin:0 0 3mm;padding-left:6mm;columns:2;column-gap:10mm;font-size:10.5pt}}ol.q>li{{margin:0 0 3.4mm;break-inside:avoid;font-weight:700}}ol.q ul{{margin:1mm 0 0;padding:0;list-style:none;font-weight:400}}ol.q ul li::before{{content:"";display:inline-block;width:3mm;height:3mm;margin-right:2.5mm;border:.3mm solid #15181c;vertical-align:-.3mm}}
.lo{{padding:3mm 4mm;border:.3mm solid #9aa3ad;font-size:10pt;break-inside:avoid}}.lo p{{margin:0 0 1mm}}dl{{margin:0}}dl div{{display:grid;grid-template-columns:48mm 1fr;gap:4mm;padding:1.4mm 0;border-top:.2mm solid #c4cad1;break-inside:avoid}}dt{{font-weight:700}}dd{{margin:0}}.sm{{margin-top:6mm;color:#4c545e;font-size:10pt;line-height:1.4}}
.ti{{height:255mm;display:flex;flex-direction:column;justify-content:flex-end}}.ti h1{{font-size:44pt;line-height:1.02}}.ti img{{width:100%;height:120mm;object-fit:cover;margin-bottom:12mm}}.iv li{{margin:2.2mm 0;font-size:12.5pt}}.iv small{{display:block;color:#4c545e;font-size:10.5pt}}
.lz text{{fill:#15181c;font:500 14px "Exo 2",sans-serif}}.lz .l{{fill:none;stroke:#15181c;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}}.lz .d{{stroke:#7b8590;stroke-dasharray:4 5}}.lz .f{{fill:#15181c}}.lz text.g{{fill:#4c545e;font-size:13px}}.lz .l.a{{stroke:#c58a00}}.lz .f.a{{fill:#d99a00}}.lz text.a{{fill:#8a6400}}.lz .l.b{{stroke:#1c6fb8}}.lz .f.b,.lz text.b{{fill:#1c6fb8}}.lz .ff.b{{fill:#8cc8f5}}.lz .l.r{{stroke:#c8392b}}.lz .f.r,.lz text.r{{fill:#b93022}}.lz .ff.r{{fill:#f3a096}}.lz .l.c{{stroke:#0e8f88}}.lz text.c{{fill:#0b7a74}}.lz .ff.gr{{fill:#93dba6}}.lz text.inv{{font-weight:700;font-size:13px}}.lz .band{{fill:#e6e9ed}}.lz .kern{{fill:#f6cf73}}.lz .hr{{fill:none;stroke:#dfe3e8;stroke-width:16;stroke-linecap:round}}.lz .st{{stroke:#15181c;stroke-width:.8}}.lz .wo.r{{fill:#f3a096}}.lz .wo.b{{fill:#9fd0f7}}.lz .wo.dk{{fill:#aab2bb}}'''
def kurs(i):
    k = KURSE[i]; f, us = BILD[k['slug']]
    L = ''.join(f'''<h2><i>{j + 1}</i>{t}</h2><p class="kern">{ke}</p>{''.join(f'<p>{a}</p>' for a in ab)}{f'<figure>{f()}<figcaption>{us}</figcaption></figure>' if BEI[k['slug']] == j else ''}<p class="t"><b>Für dein Foto</b>{ti}</p>''' for j, (t, ke, ab, ti) in enumerate(k['lek']))
    return f'''<section class="k"><p class="kn">Kurs {i + 1} von 10</p><h1>{k['titel']}</h1><p class="lead">{k['kurz']}</p><ul class="zi">{''.join(f'<li>{z}</li>' for z in k['ziel'])}</ul>{L}
<div class="b"><h2>Zum Merken</h2><ul class="m">{''.join(f'<li>{m}</li>' for m in k['merk'])}</ul></div><div class="b"><h2>Übung: {k['ueb'][0]}</h2><p>{k['ueb'][1]}</p></div>
<h2>Quiz</h2><ol class="q">{''.join(f"<li>{fr}<ul>{''.join(f'<li>{a}</li>' for a in an)}</ul></li>" for fr, an, r, e in k['quiz'])}</ol>
<div class="lo"><p><b>Lösungen</b></p>{''.join(f'<p>{n + 1}. {an[r]}. {e}</p>' for n, (fr, an, r, e) in enumerate(k['quiz']))}</div>
<h2>Wörter aus diesem Kurs</h2><dl>{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in k['glossar'])}</dl>
<p class="sm">Fachliche Grundlage und zum Weiterlesen: {'; '.join(f'{BUCH[b]} ({s})' for b, s in k['buch'])}. Texte und Zeichnungen: Alberto Janev. Zahlen sind gerundet. Versuche zum Ausprobieren: albertojanev.com/astro/lernen/</p></section>'''
TITEL = f'''<section class="k ti"><img src="file://{W}/bilder/astro/p2-final.jpg" alt=""><h1>Astrofotografie verstehen</h1><p class="lead">Zehn Kurse über Astronomie und Quantenphysik, geschrieben für deine Kamera.</p><p>Alberto Janev, albertojanev.com</p></section><section class="k"><h1>Inhalt</h1><ol class="iv">{''.join(f"<li><b>{k['titel']}</b><small>{k['kurz']}</small></li>" for k in KURSE)}</ol><p class="sm">Die Kurse bauen aufeinander auf, du kannst aber überall einsteigen. © 2026 Alberto Janev. Für den eigenen Gebrauch, Weitergabe nur unverändert und kostenlos.</p></section>'''
def html(t, b): return f'<!DOCTYPE html><html lang="de"><meta charset="utf-8"><title>{t}</title><style>{CSS}</style><body>{b}</body></html>'
def fuss(t): return f'<div style="width:100%;padding:0 20mm;font:8.500pt Arial;color:#4c545e;display:flex;justify-content:space-between"><span>{t}</span><span>albertojanev.com &nbsp; Seite <span class="pageNumber"></span></span></div>'.replace('8.500', '8.5')
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page()
        for n, t, x in [(pdf(i), k['titel'], kurs(i)) for i, k in enumerate(KURSE)] + [(ALLE, 'Astrofotografie verstehen', TITEL + ''.join(kurs(i) for i in range(10)))]:
            h = os.path.join('/tmp', n + '.html'); open(h, 'w', encoding='utf-8').write(html(t + ' · Alberto Janev', x)); g.goto('file://' + h); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200)
            g.pdf(path=os.path.join(Z, n), prefer_css_page_size=True, print_background=True, display_header_footer=True, header_template='<span></span>', footer_template=fuss(t), tagged=True, outline=True); print(n, os.path.getsize(os.path.join(Z, n)))
