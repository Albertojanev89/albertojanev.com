# Zeichnungen der Lernkurse als SVG (400 x 220). Dieselbe Zeichnung steht auf der Webseite und im PDF, Farben kommen aus dem CSS.
from math import *
def T(x, y, s, k='', a='middle'): return f'<text x="{x:.0f}" y="{y:.0f}" text-anchor="{a}"{f" class=\"{k}\"" if k else ""}>{s}</text>'
def L(x1, y1, x2, y2, k='l'): return f'<path class="{k}" d="M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}"/>'
def P(pts, k='l'): return f'<path class="{k}" d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + '"/>'
def C(x, y, r, k='f'): return f'<circle class="{k}" cx="{x:.1f}" cy="{y:.1f}" r="{r}"/>'
def Pf(x1, y1, x2, y2, k='l'):
    w = atan2(y2 - y1, x2 - x1); return L(x1, y1, x2, y2, k) + P([(x2 - 8 * cos(w - .45), y2 - 8 * sin(w - .45)), (x2, y2), (x2 - 8 * cos(w + .45), y2 - 8 * sin(w + .45))], k)
def svg(name, inhalt, h=220): return f'<svg class="lz" viewBox="0 0 400 {h}" role="img" aria-label="{name}">{inhalt}</svg>'

def licht():
    x = lambda n: 20 + (n - 380) / 340 * 360
    F = [(380, 410, '#7b4dff'), (410, 450, '#4a5cff'), (450, 490, '#2f8dff'), (490, 510, '#20c6c0'), (510, 560, '#3ecf5a'), (560, 590, '#e6d83a'), (590, 620, '#ff9d2e'), (620, 720, '#ff4a3d')]
    s = ''.join(f'<rect x="{x(a):.1f}" y="70" width="{x(b)-x(a)+.4:.1f}" height="54" fill="{c}"/>' for a, b, c in F)
    for n, t, o in ((486, 'H-beta 486', 0), (501, 'O III 501', 1), (589, 'Straßenlicht 589', 1), (656, 'H-alpha 656', 0)):
        yy = 46 - 20 * o; s += L(x(n), yy + 5, x(n), 124, 'l') + T(x(n) + (-6 if n == 486 else 0), yy, t, '', 'end' if n == 486 else 'start' if n == 589 else 'middle')
    s += ''.join(T(x(n), 142, n) for n in (400, 500, 600, 700)) + T(200, 162, 'Wellenlänge in Nanometern', 'g') + T(20, 196, '3,1 Elektronenvolt', 'b', 'start') + T(380, 196, '1,8 Elektronenvolt', 'r', 'end') + T(200, 196, 'Energie', 'g')
    return svg('Sichtbares Licht von 380 bis 720 Nanometern mit wichtigen Linien', s, 210)
def bewegung():
    cx, cy, r = 200, 190, 160; s = P([(cx + r * cos(radians(a)), cy - r * sin(radians(a))) for a in range(0, 181, 3)], 'l d') + L(20, cy, 380, cy) + T(30, 210, 'Süden', 'g') + T(368, 210, 'Norden', 'g') + C(cx, cy, 4)
    for h, t, k in ((12.5, 'Zentrum 12,5°', 'a'), (36.1, 'Orionnebel 36°', 'r'), (82.8, 'Andromeda 83°', 'b')):
        x, y = cx - r * cos(radians(h)), cy - r * sin(radians(h)); s += L(cx, cy, x, y, 'l ' + k) + C(x, y, 5, 'f ' + k) + T(x + (2 if h < 20 else 10 if h < 80 else -8), y + (-12 if h < 20 else -10), t, k, 'start' if h < 80 else 'middle')
    x, y = cx + r * cos(radians(48.5)), cy - r * sin(radians(48.5)); s += L(cx, cy, x, y, 'l d') + C(x, y, 4) + T(x + 9, y - 2, 'Polarstern', '', 'start') + T(x + 9, y + 14, '48,5°', 'g', 'start')
    return svg('Höchste Stellung bekannter Ziele über Schärding', s)
def optik():
    X = lambda D: 50 + 330 * log10(D / 20) / log10(20); Y = lambda b: 180 - 150 * log10(b / .25) / log10(40)
    s = L(50, 180, 385, 180) + L(50, 180, 50, 22) + P([(X(D), Y(.671 * 206.265 / D)) for D in range(20, 401, 10)], 'l b') + f'<rect class="band" x="50" y="{Y(4):.0f}" width="333" height="{Y(2)-Y(4):.0f}"/>'
    s += T(378, Y(2.9) + 5, 'Luft: 2 bis 4 Bogensekunden', 'a', 'end') + T(X(165), Y(.45), 'Grenze durch Beugung', 'b', 'start').replace('text-anchor="start"', 'text-anchor="end"')
    s += ''.join(T(X(D), 197, D) for D in (20, 50, 100, 200, 400)) + T(215, 214, 'Öffnung in Millimetern', 'g') + ''.join(T(44, Y(b) + 5, str(b).replace('.', ','), '', 'end') for b in (.5, 1, 2, 5)) + T(50, 14, 'kleinstes Detail in Bogensekunden', 'g', 'start')
    return svg('Beugung und Luftunruhe im Vergleich', s)
def luft():
    s = '<rect class="band" x="10" y="60" width="380" height="110"/>' + L(10, 170, 390, 170) + L(10, 60, 390, 60, 'l d') + T(384, 54, 'dichte Luft', 'g', 'end') + C(60, 170, 5)
    for h, t, k in ((90, '1-fach', 'b'), (30, '2-fach', 'a')):
        d = 110 / tan(radians(h)) if h < 90 else 0; s += L(60, 170, 60 + d, 60, 'l ' + k); s += T(68 + d * (0 if h == 90 else .5), 105 if h == 90 else 136, t, k, 'start') + T(66 if h == 90 else 60 + d + 6, 34 if h == 90 else 34, f'{h}° hoch', k, 'start' if h == 90 else 'middle') + L(60 + d, 60, 60 + d + (0 if h == 90 else 26), 42, 'l ' + k)
    s += L(60, 170, 390, 170 - 330 * tan(radians(12.4)), 'l r') + T(322, 92, '12° hoch: 4,6-fach', 'r', 'middle') + T(200, 194, 'Je flacher der Blick, desto länger der Weg durch die Luft', 'g')
    return svg('Weg des Lichts durch die Luft bei verschiedenen Höhen', s, 206)
def quanten():
    E = {2: 0, 3: 1.89, 4: 2.55, 5: 2.86}; Y = lambda e: 178 - e * 48; s = ''
    for n, e in E.items(): s += L(80, Y(e), 330, Y(e)) + T(72, Y(e) + 5, f'Stufe {n}', '', 'end')
    for n, x, k, t in ((3, 130, 'r', '656'), (4, 205, 'c', '486'), (5, 280, 'b', '434')): s += Pf(x, Y(E[n]), x, 176, 'l ' + k) + T(x + 8, 150, t, k, 'start') + T(x + 8, 166, 'nm', k, 'start')
    s += T(205, 202, 'Beim Sprung nach unten entsteht Licht mit fester Farbe', 'g') + T(205, 20, 'Wasserstoff', 'g')
    return svg('Energiestufen des Wasserstoffs und ihre Farben', s, 212)
def sensor():
    s = ''
    for i, (k, n) in enumerate((('r', 'Rot'), ('gr', 'Grün'), ('b', 'Blau'))):
        x = 60 + i * 100; s += f'<path class="l" d="M{x} 62Q{x+40} 36 {x+80} 62"/><rect class="ff {k}" x="{x}" y="66" width="80" height="16"/>' + T(x + 40, 79, n, 'inv') + f'<path class="l" d="M{x} 90V170H{x+80}V90"/>'
        m = (5, 11, 3)[i]
        for j in range(m): s += C(x + 14 + (j % 5) * 13, 162 - (j // 5) * 13, 4.5, 'f a')
    for x in (100, 188, 214, 300): s += Pf(x, 8, x, 40, 'l d')
    s += T(366, 30, 'Photonen', 'g') + T(200, 192, 'Jedes gefangene Photon hinterlässt ein Elektron', 'g') + T(376, 134, 'Silizium', 'g').replace('x="376"', 'x="396"').replace('middle', 'end')
    return svg('Querschnitt durch drei Pixel mit Linse, Farbfilter und Silizium', s, 206)
def stacking():
    X = lambda n: 50 + 330 * (n - 1) / 63; Y = lambda v: 176 - 146 * v
    s = L(50, 176, 385, 176) + L(50, 176, 50, 24) + P([(X(1 + i / 4), Y((1 + i / 4) ** -.5)) for i in range(0, 253)], 'l a')
    for n, t in ((1, '100 %'), (4, '50 %'), (16, '25 %'), (64, '12,5 %')): s += C(X(n), Y(n ** -.5), 5, 'f a') + T(X(n) + (10 if n < 64 else 0), Y(n ** -.5) - (2 if n == 1 else 10), t, '', 'start' if n < 64 else 'end')
    s += ''.join(T(X(n), 193, n) for n in (1, 4, 16, 32, 64)) + T(215, 211, 'Anzahl der Bilder', 'g') + T(200, 16, 'Rauschen im Vergleich zum Einzelbild', 'g')
    return svg('Rauschen sinkt mit der Wurzel aus der Bildanzahl', s)
def sterne():
    X = lambda t: 372 - 330 * log10(t / 2700) / log10(40000 / 2700); Y = lambda l: 146 - 21 * log10(l); s = L(38, 192, 385, 192) + L(38, 192, 38, 20)
    s += f'<path class="hr" d="M{X(38000):.0f} {Y(3e5):.0f}C{X(18000):.0f} {Y(3e3):.0f} {X(9000):.0f} {Y(60):.0f} {X(5800):.0f} {Y(1):.0f}S{X(3400):.0f} {Y(.05):.0f} {X(2900):.0f} {Y(.05):.0f}"/>'
    for t, l, n, c, dx, a in ((5772, 1, 'Sonne', '#fff2dc', -8, 'end'), (9600, 40, 'Wega', '#cfdcff', -9, 'end'), (12100, 120000, 'Rigel', '#aac4ff', 10, 'start'), (3500, 90000, 'Beteigeuze', '#ff9b57', 0, 'middle'), (4290, 170, 'Arktur', '#ffb56b', 10, 'start'), (25000, .056, 'Weißer Zwerg', '#bcd0ff', 9, 'start')):
        s += f'<circle class="st" cx="{X(t):.0f}" cy="{Y(l):.0f}" r="{9 if n == "Beteigeuze" else 6 if n in ("Rigel", "Arktur") else 3.5 if n[0] == "W" and n != "Wega" else 5}" fill="{c}"/>' + T(X(t) + dx, Y(l) + (24 if n == 'Beteigeuze' else 5), n, '', a)
    s += T(38, 209, 'heiß, blau', 'b', 'start') + T(385, 209, 'kühl, rot', 'r', 'end') + T(38, 13, 'hell', 'g', 'start') + T(150, 100, 'Hauptreihe', 'g', 'start').replace('x="150"', f'x="{X(14500):.0f}"')
    return svg('Hertzsprung-Russell-Diagramm mit bekannten Sternen', s)
def nebel():
    s = ''
    for i, (t, u, k) in enumerate((('Leuchtet selbst', 'Gas, rot', 'r'), ('Wird beleuchtet', 'Staub, blau', 'b'), ('Verdeckt', 'Staub, dunkel', 'dk'))):
        x = 70 + i * 130; s += C(x, 88, 44, 'wo ' + k)
        if i < 2: s += C(x, 88, 6, 'f') + ''.join(Pf(x + 11 * cos(w), 88 + 11 * sin(w), x + 34 * cos(w), 88 + 34 * sin(w), 'l') for w in (0.5, 1.8, 3.1, 4.3, 5.6))
        else: s += ''.join(C(x + dx, 88 + dy, 2.2) for dx, dy in ((-56, -30), (-50, 22), (52, -26), (56, 14), (-20, -56), (24, -54), (-8, 58), (36, 48)))
        s += T(x, 166, t) + T(x, 184, u, 'g')
    return svg('Drei Arten von Nebeln: Emission, Reflexion, Dunkelnebel', s, 196)
def galaxie():
    s = '<ellipse class="band" cx="200" cy="100" rx="182" ry="13"/><ellipse class="kern" cx="200" cy="100" rx="42" ry="27"/>' + L(18, 100, 382, 100, 'l d')
    for x, y in ((120, 40), (165, 22), (238, 30), (292, 54), (110, 158), (180, 176), (262, 166), (318, 146)): s += C(x, y, 3, 'f a')
    s += C(98, 98, 5, 'f b') + T(98, 128, 'Sonne', 'b') + T(200, 105, 'Zentrum', 'inv') + Pf(108, 82, 158, 82, 'l r') + T(132, 74, 'Sommer', 'r') + Pf(88, 82, 38, 82, 'l b') + T(60, 74, 'Winter', 'b') + Pf(98, 88, 98, 20, 'l a') + T(98, 13, 'Frühling', 'a') + T(300, 34, 'Kugelhaufen', 'g', 'start')
    s += L(18, 192, 382, 192) + L(18, 187, 18, 197) + L(382, 187, 382, 197) + T(200, 210, 'über 100.000 Lichtjahre', 'g')
    return svg('Die Milchstraße von der Seite mit den Blickrichtungen der Jahreszeiten', s)
BILD = {'licht': (licht, 'Sichtbares Licht und die Farben, die in der Nacht wichtig sind.'), 'himmel-in-bewegung': (bewegung, 'So hoch kommen drei Ziele über Schärding.'), 'optik': (optik, 'Ab etwa 70 Millimetern Öffnung begrenzt meist die Luft, nicht das Objektiv.'), 'atmosphaere': (luft, 'Das Zentrum der Milchstraße schaut in Österreich durch mehr als vier Luftschichten.'), 'quantenphysik': (quanten, 'Jeder Sprung hat genau eine Farbe. Darum leuchten Nebel in festen Tönen.'), 'sensor': (sensor, 'Mikrolinse, Farbfilter, Silizium: der Weg eines Photons.'), 'rauschen-und-stacking': (stacking, 'Die ersten Bilder bringen am meisten.'), 'sterne': (sterne, 'Temperatur nach links, Leuchtkraft nach oben. Auf der Hauptreihe leben die meisten Sterne.'), 'nebel': (nebel, 'Dieselbe Wolke kann leuchten, glänzen oder verdecken. Es kommt auf die Sterne in der Nähe an.'), 'milchstrasse-und-galaxien': (galaxie, 'Wohin du nachts schaust, hängt von der Jahreszeit ab.')}
