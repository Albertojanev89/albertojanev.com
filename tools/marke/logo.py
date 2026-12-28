#!/usr/bin/env python3
"""Zeichnet das Abzeichen „Astronomical Visibility Model“ (bilder/astro/astronomical-visibility-model.svg). Eigener Entwurf: Objektivblende, dahinter
Milchstraße und Berge, ein Stativ mit Kamera und eine Umlaufbahn. Schrift Exo 2 (OFL) als Umrisse.
Aufruf: python3 tools/marke/logo.py"""
import math, os, random
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F = TTFont(R + '/schrift/exo2.woff2')
F = instantiateVariableFont(F, {'wght': 700})
G, C, UPM = F.getGlyphSet(), F.getBestCmap(), F['head'].unitsPerEm
f1 = lambda x: ('%.1f' % x).rstrip('0').rstrip('.')
def bogen(txt, r, gr, mitte, spur=0, unten=False):
    k = gr / UPM; br = [G[C[ord(c)]].width * k + spur for c in txt]; ges = sum(br) - spur; aus = []
    x = -ges / 2
    for c, b in zip(txt, br):
        w = (b - spur) / 2; a = (x + w) / r
        if unten: a = -a
        p = SVGPathPen(G, ntos=lambda v: f1(v)); phi = math.radians(mitte) + a
        px, py = 200 + r * math.sin(phi), 200 - r * math.cos(phi); d = phi + (math.pi if unten else 0)
        co, si = math.cos(d), math.sin(d)
        # Glyphe: Mitte unten auf dem Bogen
        G[C[ord(c)]].draw(TransformPen(p, (k * co, k * si, k * si, -k * co, px - w * co, py - w * si)))
        aus.append(p.getCommands()); x += b
    return ''.join(aus)
P = lambda r, a: (200 + r * math.sin(math.radians(a)), 200 - r * math.cos(math.radians(a)))
pt = lambda p: f1(p[0]) + ' ' + f1(p[1])
rnd = random.Random(7)
# Blende: sechs Lamellen, Kanten laufen am Sechseck vorbei bis zum Rand
RI, RH = 139, 92
hexa = [P(RH, 60 * i + 12) for i in range(6)]
lam = ''
for i in range(6):
    a, b = hexa[i], hexa[(i + 1) % 6]; dx, dy = b[0] - a[0], b[1] - a[1]
    # Schnitt der verlängerten Kante mit dem Kreis
    ox, oy = b[0] - 200, b[1] - 200; A = dx * dx + dy * dy; B = 2 * (ox * dx + oy * dy); Cc = ox * ox + oy * oy - RI * RI
    t = (-B + math.sqrt(B * B - 4 * A * Cc)) / 2 / A
    lam += 'M%sL%s' % (pt(b), pt((b[0] + t * dx, b[1] + t * dy)))
hx = 'M' + 'L'.join(pt(p) for p in hexa) + 'Z'
# Milchstraße als Sternwolke entlang einer Schräge
band, hell = '', ''
def stern(x, y, r): return 'M%s %sh%sv%sh-%sz' % (f1(x - r), f1(y - r), f1(2 * r), f1(2 * r), f1(2 * r))
for i in range(620):
    u = rnd.uniform(-1, 1); q = rnd.gauss(0, 1) * (8 + 9 * math.exp(-(u * 2.2) ** 2))
    x, y = 205 + u * 72 + q * .72, 176 - u * 82 + q * .62
    # dunkler Staubstreifen in der Mitte
    if abs(q + 3 * math.sin(u * 7)) < 2.6 and rnd.random() < .85: continue
    band += stern(x, y, rnd.choice((.45, .6, .8, 1.1)))
for i in range(46):
    x, y = rnd.uniform(118, 282), rnd.uniform(110, 225); hell += stern(x, y, rnd.choice((.5, .7, 1)))
def funkel(x, y, r): return 'M%s %sQ%s %s %s %sQ%s %s %s %sQ%s %s %s %sQ%s %s %s %sZ' % tuple(f1(v) for v in (x, y - r, x, y, x + r, y, x, y, x, y + r, x, y, x - r, y, x, y, x, y - r))
berg = 'M90 262L118 236 131 244 152 214 166 229 178 221 197 242 214 232 236 204 251 222 262 215 288 240 320 262V320H90Z'
berg2 = 'M90 276L140 256 172 266 205 250 246 264 276 252 320 272V330H90Z'
# Kamera auf Stativ, blickt nach oben
kam = '<g transform="translate(180 237) scale(1.3)"><path d="M0 0L-13 25M0 0L13 25M0 0V26" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><g transform="rotate(-38)"><path d="M-10 -11h17a2 2 0 0 1 2 2V1a2 2 0 0 1-2 2H-10a2 2 0 0 1-2-2V-9a2 2 0 0 1 2-2zM9 -8.500h9v9H9zM-6-14h7v3h-7z" fill="#fff"/></g></g>'
# Umlaufbahn: Ellipse um das Abzeichen, vorn über dem Ring, hinten verdeckt
RX, RY, DREH = 187, 92, -22
def bahn(a0, a1): 
    e = lambda a: (RX * math.cos(math.radians(a)), RY * math.sin(math.radians(a)))
    p, q = e(a0), e(a1); return 'M%sA%d %d 0 %d 1 %s' % (pt(p), RX, RY, 1 if a1 - a0 > 180 else 0, pt(q))
sat = '<g transform="translate(%s) rotate(24)"><path d="M-5-5H5V5H-5ZM-20-4H-8V4H-20ZM8-4H20V4H8Z" fill="#e6c67e"/><path d="M-8 0H8M0 5V10M-4 11Q0 8 4 11" stroke="#e6c67e" stroke-width="1.500" fill="none"/></g>' % pt((RX * math.cos(math.radians(38)), RY * math.sin(math.radians(38))))
striche = ''.join('M%sL%s' % (pt(P(RI + 1, a)), pt(P(RI + (9 if a % 30 == 0 else 5), a))) for a in range(0, 360, 6))
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><!-- Astronomical Visibility Model, Entwurf für Alberto Janev; erzeugt mit tools/marke/logo.py -->
<defs><clipPath id="h"><path d="{hx}"/></clipPath><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#000"/><stop offset=".62" stop-color="#15110a"/><stop offset="1" stop-color="#6b4a1c"/></linearGradient><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#262626"/><stop offset="1" stop-color="#0a0a0a"/></linearGradient><radialGradient id="g"><stop stop-color="#ffe2a0" stop-opacity=".62"/><stop offset=".45" stop-color="#d9a24e" stop-opacity=".3"/><stop offset="1" stop-color="#8a5a1c" stop-opacity="0"/></radialGradient></defs>
<circle cx="200" cy="200" r="194" fill="#000" stroke="#fff" stroke-width="4"/>
<circle cx="200" cy="200" r="{RI}" fill="url(#l)" stroke="#e6c67e" stroke-width="2.500"/>
<path d="{striche}" stroke="#e6c67e" stroke-width="1.200" opacity=".75"/>
<g clip-path="url(#h)"><path d="M90 90H310V310H90Z" fill="url(#n)"/><path d="{hell}" fill="#fff" opacity=".8"/><ellipse cx="212" cy="172" rx="106" ry="34" transform="rotate(-49 212 172)" fill="url(#g)"/><path d="{band}" fill="#f6e3b4"/><path d="{funkel(150, 146, 9)}{funkel(258, 168, 6)}" fill="#fff"/><path d="{berg}" fill="#2b2620"/><path d="{berg2}" fill="#000"/>{kam}</g>
<path d="{lam}" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="{hx}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
<g transform="translate(200 200) rotate({DREH})" fill="none"><path d="{bahn(8, 172)}" stroke="#000" stroke-width="7"/><path d="{bahn(8, 172)}" stroke="#e6c67e" stroke-width="2.500" stroke-linecap="round"/>{sat}</g>
<path d="{bogen('ASTRONOMICAL VISIBILITY MODEL', 157, 23, -2, 1.2)}" fill="#fff"/><path d="{bogen('ORBIT', 178, 21, 213, 4, True)}{bogen('PHOTO', 178, 21, 147, 4, True)}" fill="#e6c67e"/><path d="{funkel(200, 364, 10)}" fill="#fff"/>
</svg>
'''
open(R + '/bilder/astro/astronomical-visibility-model.svg', 'w', encoding='utf-8').write(svg); print(len(svg))
