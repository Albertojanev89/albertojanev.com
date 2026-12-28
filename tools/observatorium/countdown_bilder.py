#!/usr/bin/env python3
"""Rechnet die Hintergrundbilder des Countdowns (bilder/countdown/*.webp) aus den Planetenkarten in bilder/astro/.
Karten: Solar System Scope (CC BY 4.0), Mond: LRO (NASA/GSFC/ASU, gemeinfrei). Feine Oberfläche ergänzt (Rauschen), Licht und Dunst gerechnet."""
import numpy as np, cv2, os, sys
R0 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); A = R0 + '/bilder/astro/'; Z = R0 + '/bilder/countdown/'; os.makedirs(Z, exist_ok=True)
W, H = 1800, 1000
rng = np.random.default_rng(5); GIT = rng.random((64, 64, 64), dtype=np.float32)
def lies(n, f=cv2.IMREAD_COLOR): return cv2.imread(A + n, f)
def rausch(P, f):
    q = P * f + 31.7; i = np.floor(q).astype(np.int32); t = (q - i).astype(np.float32); t = t * t * (3 - 2 * t); i &= 63; j = (i + 1) & 63; r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
                r = r + w * GIT[(j if a else i)[..., 0], (j if b else i)[..., 1], (j if c else i)[..., 2]]
    return r
def drehen(P, lon, lat):
    a, b = np.radians(lon), np.radians(lat); x, y, z = P[..., 0], P[..., 1], P[..., 2]
    y, z = y * np.cos(b) - z * np.sin(b), y * np.sin(b) + z * np.cos(b)
    return np.stack([x * np.cos(a) + z * np.sin(a), y, -x * np.sin(a) + z * np.cos(a)], -1).astype(np.float32)
def karte(T, P):
    h, w = T.shape[:2]; u = (np.arctan2(P[..., 0], P[..., 2]) / 2 / np.pi + .5) * w - .5; v = (.5 - np.arcsin(np.clip(P[..., 1], -1, 1)) / np.pi) * h - .5
    return cv2.remap(T, u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP).astype(np.float32) / 255
def krater(P, n, r0, r1, samen):
    g = np.random.default_rng(samen); h = np.zeros(P.shape[:2], np.float32); c = g.normal(size=(n, 3)); c /= np.linalg.norm(c, axis=1)[:, None]
    for k in range(n):
        r = r0 * (r1 / r0) ** (g.random() ** 2.2); d = P @ c[k].astype(np.float32); m = d > np.cos(r * 1.9)
        if not m.any(): continue
        x = np.arccos(np.clip(d[m], -1, 1)) / r; h[m] += r * np.where(x < 1, .32 * (x * x - 1) + .1, .1 * np.exp(-(x - 1) * 5))
    return h
def bild(name, tex, lon, lat, art='fels', mitte=(.26, 1.98), rad=.98, licht=(.3, .86, -.46), dunst=(1., .75, .5), kraft=1.5, ton=None, d=.012, tiefe=1., kr=0, hoehe=None):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); R = rad * W; x = (x - mitte[0] * W) / R; y = (mitte[1] * H - y) / R
    rr = x * x + y * y; r = np.sqrt(rr); z = np.sqrt(np.clip(1 - rr, 0, None)); L = np.array(licht, np.float32); L /= np.linalg.norm(L)
    N = np.stack([x, y, z], -1); P = drehen(N, lon, lat); al = np.clip((1 - r) * R + .5, 0, 1); C = karte(lies(tex), P)
    if ton is not None: C = ton(C)
    n = N
    if art == 'fels':
        h = sum(rausch(P, f) * .5 ** i for i, f in enumerate((14, 28, 56, 112, 224, 448))) * .02 * tiefe
        if kr: h = h + krater(P, kr, .006, .05, 11) * tiefe
        if hoehe: h = h + karte(lies(hoehe, 0), P) * .05
        gx = cv2.Sobel(h, cv2.CV_32F, 1, 0) / 8 * R; gy = -cv2.Sobel(h, cv2.CV_32F, 0, 1) / 8 * R
        gz = 0; n = N - np.stack([gx, gy, np.zeros_like(gx)], -1) * np.clip(z * 2.2, .12, 1)[..., None]; n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6
        C = C * (.8 + .4 * rausch(P, 90) + .12 * (rausch(P, 300) - .5))[..., None]
    g = np.clip(N @ L, 0, 1); s = np.clip(n @ L, 0, 1) * np.clip((N @ L) * 6 + .15, 0, 1)
    if art == 'erde':
        w = karte(cv2.merge([lies('p-wolken.webp', 0)] * 3), P)[..., :1]; w = np.clip(w * 1.1 + (sum(rausch(P, f) * .5 ** i for i, f in enumerate((40, 80, 160, 320)))[..., None] - .95) * .35 * (w > .03), 0, 1); C = C * (1 - w) + w * .95
    B = C * (s ** .85 * kraft)[..., None]; D = np.array(dunst[::-1], np.float32)
    rand = np.exp(-(1 - np.minimum(r, 1)) / d) * g ** .6; B = B + D * (rand * .9)[..., None]
    aus = np.exp(-np.clip(r - 1, 0, None) / (d * .55)) * np.clip((x * L[0] + y * L[1]) / np.maximum(r, 1e-3), 0, 1) ** 1.4
    I = B * al[..., None] + D * (aus * (1 - al) * .85)[..., None]
    return I, (x, y, z, r, L)
def sterne(I, r, n=260, samen=3):
    g = np.random.default_rng(samen)
    for _ in range(n):
        px, py, h = int(g.random() * W), int(g.random() * H), g.random() ** 5 * .8 + .1
        if r[py, px] > 1.03: cv2.circle(I, (px, py), 1 if h > .4 else 0, (h, h, h), -1, cv2.LINE_AA)
    return I
def ab(name, I):
    I = np.clip(I, 0, None); I = I / (1 + np.clip(I - .75, 0, None)); I = np.clip(I, 0, 1) ** (1 / 1.12); cv2.imwrite(Z + name + '.webp', (I * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 72]); print(name, os.path.getsize(Z + name + '.webp'))
def farbe(m, sat=1.): 
    m = np.array(m[::-1], np.float32)
    def f(C): g = C.mean(-1, keepdims=True); return np.clip(g + (C - g) * sat, 0, 1.3) * m
    return f
grau = lambda m, k=1.: (lambda C: (np.clip((C.mean(-1, keepdims=True) - .1) * k + .1, 0, 1)) * np.array(m[::-1], np.float32))
J = {
 'mars': lambda: bild('mars', 'p-mars.webp', 40, 45, ton=farbe((1.75, .82, .45), 1.1), dunst=(1., .62, .34), kr=420, tiefe=1.0),
 'mond': lambda: bild('mond', 'mond-farbe.jpg', 10, 45, ton=grau((1.25, 1.22, 1.16), 1.25), dunst=(.9, .88, .84), d=.0025, kr=900, tiefe=.9),
 'blutmond': lambda: bild('blutmond', 'mond-farbe.jpg', 10, 45, ton=grau((1.5, .5, .24), 1.25), dunst=(1., .42, .16), d=.003, kr=900, tiefe=.8, licht=(.3, .86, -.42), kraft=1.6),
 'merkur': lambda: bild('merkur', 'p-merkur.webp', 60, 40, ton=grau((1.3, 1.16, 1.), 1.3), dunst=(.95, .85, .7), d=.0025, kr=1200, tiefe=.9),
 'venus': lambda: bild('venus', 'p-venus.webp', 0, 10, 'gas', ton=farbe((.84, .80, .72), .22), dunst=(1., .96, .86), d=.02),
 'jupiter': lambda: bild('jupiter', 'p-jupiter.webp', 110, 38, 'gas', mitte=(.27, 1.52), rad=.74, ton=farbe((1.3, 1.05, .85), 1.2), dunst=(1., .8, .6), d=.012, licht=(.34, .84, -.3)),
 'uranus': lambda: bild('uranus', 'p-uranus.webp', 0, 0, 'gas', ton=farbe((.8, 1.05, 1.1)), dunst=(.65, .95, 1.), d=.018),
 'neptun': lambda: bild('neptun', 'p-neptun.webp', 0, 0, 'gas', ton=farbe((.9, 1.05, 1.3)), dunst=(.45, .65, 1.), d=.018),
 'erde': lambda: bild('erde', 'p-erde.webp', 15, 5, 'erde', ton=farbe((1.1, 1.1, 1.15), 1.1), dunst=(.42, .7, 1.), d=.014, licht=(.3, .86, -.4), mitte=(.26, 2.1))}
def saturn():
    I, (x, y, z, r, L) = bild('saturn', 'p-saturn.webp', 0, 14, 'gas', mitte=(.36, .66), rad=.3, ton=farbe((1.3, 1.1, .8)), dunst=(1., .85, .6), d=.01, licht=(.62, .5, .3), kraft=1.35)
    n = np.array([-.3, .9, .32], np.float32); n /= np.linalg.norm(n); zz = -(x * n[0] + y * n[1]) / n[2]; q = np.sqrt(x * x + y * y + zz * zz)
    T = cv2.imread(A + 'p-ring.png', cv2.IMREAD_UNCHANGED); T = (T if T.shape[1] >= T.shape[0] else cv2.rotate(T, cv2.ROTATE_90_CLOCKWISE)).astype(np.float32) / 255; T = T[T.shape[0] // 2][None]
    k = np.clip((q - 1.24) / (2.27 - 1.24), 0, 1); u = (k * (T.shape[1] - 1)).astype(np.float32); C = cv2.remap(T, u, np.zeros_like(u), cv2.INTER_LINEAR)
    a = (C[..., 3] if C.shape[-1] == 4 else C.mean(-1)) * ((q > 1.24) & (q < 2.27)) * np.where((r < 1) & (zz < z), 0, 1); 
    P3 = np.stack([x, y, zz], -1); t = P3 @ L; schatten = (t < 0) & (np.sqrt(np.clip((P3 ** 2).sum(-1) - t * t, 0, None)) < 1); a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), .7)
    F = C[..., :3] * np.array((.8, 1., 1.15), np.float32) * np.where(schatten, .06, 1.05)[..., None]; return I * (1 - a[..., None]) + F * a[..., None], (x, y, z, r, L)
def finsternis():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); R = .5 * W; x = (x - .33 * W) / R; y = (.86 * H * 1.0 - y) / R + .12; r = np.hypot(x, y); w = np.arctan2(y, x)
    s = sum(np.interp(w, np.linspace(-np.pi, np.pi, n), np.random.default_rng(n).random(n)) / k for k, n in ((1, 24), (1.6, 60), (2.6, 170), (4, 420)))
    e = np.clip(r - 1, 0, None); K = np.exp(-e / .02) * 1.1 + np.exp(-e / (.05 + .09 * s)) * .5 * s + np.exp(-e / .5) * .1; K = K * (r > 1); K = cv2.GaussianBlur(K, (0, 0), 1.2)
    I = K[..., None] * np.array((.5, .78, 1.08), np.float32); dx, dy = x - np.cos(.95), y - np.sin(.95); q = np.hypot(dx, dy)
    I = I + (np.exp(-q / .02) * 2.2 + np.exp(-q / .1) * .5)[..., None] * np.array((.7, .9, 1.), np.float32); return I, (x, y, r, r, None)
J['saturn'] = saturn; J['finsternis'] = finsternis
for n in (sys.argv[1:] or J):
    I, g = J[n](); I = I.astype(np.float32).copy(); I = sterne(I, g[3])
    if n == 'erde':   # Sternschnuppen
        S = np.zeros_like(I)
        for (a, b, c, d, h) in ((1290, 60, 1130, 190, 1.), (1560, 210, 1470, 282, .7), (960, 40, 890, 97, .55), (1690, 60, 1580, 150, .45)):
            for k in range(60): t = k / 60; p = (int((a + (c - a) * t) * 8), int((b + (d - b) * t) * 8)); q = (int((a + (c - a) * (t + .02)) * 8), int((b + (d - b) * (t + .02)) * 8)); cv2.line(S, p, q, (h * t, h * t, h * t), 2 if t > .6 else 1, cv2.LINE_AA, 3)
        I = I + S + cv2.GaussianBlur(S, (0, 0), 5) * 1.4
    ab(n, I)
