#!/usr/bin/env python3
"""Rechnet den Auftritt von Kosmo. Server auf dem Ordner über dem Repository nötig (Anschluss 8140), Playwright mit Software-WebGL, ffmpeg.
Danach: ffmpeg -framerate 30 -i hoch/%04d.png -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -g 60 -tune film -movflags +faststart -an auftakt-hoch.mp4
film.py probe hoch|quer ZEIT... -> einzelne Bilder; film.py hoch|quer VON BIS -> alle Bilder nach /home/claude/auf/<format>/"""
import base64, os, sys, time
from playwright.sync_api import sync_playwright
G = {'hoch': (1080, 2340), 'quer': (1920, 1080)}; D = '/home/claude/auf/'
def seite(p):
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(); g.on('console', lambda m: 'stall' in m.text or print(m.text[:1500])); g.goto('http://127.0.0.1:8140/albertojanev.com/tools/kosmo/auftakt/szene.html'); assert g.title() == 'ok'; g.set_default_timeout(600000); return b, g
def bild(g, f, t, aus, teil=6, m=1):
    W, H = G[f]; d = g.evaluate('o=>rechne(o)', dict(t=t, W=int(W * m) & ~1, H=int(H * m) & ~1, quer=f == 'quer', n=teil)); open(aus, 'wb').write(base64.b64decode(d.split(',')[1]))
if __name__ == '__main__':
    a = sys.argv[1:]
    with sync_playwright() as p:
        b, g = seite(p)
        if a[0] == 'probe':
            for t in a[2:]: z = time.time(); bild(g, a[1], float(t), D + 'p_%s_%s.png' % (a[1], t), 1, .5 if a[1]=='hoch' else .6); print(t, round(time.time() - z, 1))
        else:
            os.makedirs(D + a[0], exist_ok=True)
            for i in range(int(a[1]), int(a[2])):
                o = D + a[0] + '/%04d.png' % i
                if not os.path.exists(o): bild(g, a[0], i / 30, o + '.neu'); os.rename(o + '.neu', o)
        b.close()
