/* Belichtungsrechnung für den Planer auf /astro/. Reine Physik, ohne Anzeige.
   Grundlagen: Magnituden und Extinktion m = m0 + k·X, Öffnungsverhältnis, Beugung 1,22 λ/D (Karttunen u. a., Fundamental Astronomy, Kap. 3 und 4),
   ISO nach ISO 12232 (Sättigung 78/ISO lx·s), Sterne ohne Striche nach der NPF-Regel (F. Michaud), Mondlicht nach Krisciunas und Schaefer (1991),
   Dämmerung nach Patat u. a. (2006), beste Einzelbelichtung aus Himmelslicht und Ausleserauschen. */
(function () {
  'use strict';
  var B = window.BELICHTUNG = {}, R = Math.PI / 180, K = 0.2, ST = [1 / 8000, 1 / 6400, 1 / 5000, 1 / 4000, 1 / 3200, 1 / 2500, 1 / 2000, 1 / 1600, 1 / 1250, 1 / 1000, 1 / 800, 1 / 640, 1 / 500, 1 / 400, 1 / 320, 1 / 250, 1 / 200, 1 / 160, 1 / 125, 1 / 100, 1 / 80, 1 / 60, 1 / 50, 1 / 40, 1 / 30, 1 / 25, 1 / 20, 1 / 15, 1 / 13, 1 / 10, 1 / 8, 1 / 6, 1 / 5, 1 / 4, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.3, 1.6, 2, 2.5, 3.2, 4, 5, 6, 8, 10, 13, 15, 20, 25, 30, 45, 60, 90, 120, 180, 240, 300],
    IS = [100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 12800, 16000, 20000, 25600], NS = [0.95, 1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22, 25, 29, 32];
  function lg(x) { return Math.log(x) / Math.LN10; }
  B.dicht = function (m) { return 108000 * Math.pow(10, -0.4 * m); };        /* mag/arcsec² -> cd/m² */
  B.mag = function (l) { return -2.5 * lg(l / 108000); };
  B.luft = function (h) { return h <= 0 ? 38 : 1 / (Math.sin(h * R) + 0.50572 * Math.pow(h + 6.07995, -1.6364)); };
  /* eingestellte Blende eines Zooms bei dieser Brennweite */
  B.offen = function (o, f) { if (!o.n2 || o.n2 === o.n1 || o.f2 === o.f1) { return o.n1; } var x = Math.max(0, Math.min(1, Math.log(f / o.f1) / Math.log(o.f2 / o.f1))); return Math.round(10 * o.n1 * Math.pow(o.n2 / o.n1, x)) / 10; };
  B.blenden = function (n, nmax) { var l = [n]; NS.forEach(function (x) { if (x > n * 1.04 && x <= nmax + 0.01) { l.push(x); } }); return l; };
  /* Himmelshelligkeit am Ziel in cd/m²: Grundhelligkeit des Orts + Mondlicht + Dämmerung */
  B.himmel = function (o) {
    var X = Math.min(2.5, B.luft(o.h)), l = B.dicht(o.dunkel) * X * Math.pow(10, -0.4 * K * (X - 1)), m = 0, d = 0, z = -o.sonne;
    if (o.mond && o.mond.h > 0) {
      var a = Math.abs(180 - o.mond.d), I = Math.pow(10, -0.4 * (3.84 + 0.026 * a + 4e-9 * Math.pow(a, 4))), r = Math.max(5, o.mond.ab), f = Math.pow(10, 5.36) * (1.06 + Math.pow(Math.cos(r * R), 2)) + Math.pow(10, 6.15 - r / 40), Q = function (h) { return 1 / Math.sqrt(1 - 0.96 * Math.pow(Math.cos(h * R), 2)); };
      m = 3.183e-6 * f * I * Math.pow(10, -0.4 * K * Q(o.mond.h)) * (1 - Math.pow(10, -0.4 * K * Q(Math.max(1, o.h))));
    }
    if (z < 18) { d = B.dicht(z >= 5 ? 11.84 + 1.518 * (z - 5) - 0.057 * Math.pow(Math.min(z, 16) - 5, 2) : 11.84 + 1.518 * (z - 5)); if (z > 16) { d *= (18 - z) / 2; } }
    return { l: l + m + d, mond: m, daemmer: d, grund: l };
  };
  /* Flächenhelligkeit des Mondes (mag/arcsec², außerhalb der Luft), d = Winkel seit Neumond, r = Entfernung in km */
  B.mondS = function (d, k, r) { var a = Math.abs(180 - d), m = -12.73 + 0.026 * a + 4e-9 * Math.pow(a, 4) + 5 * lg(r / 384400), g = 2 * Math.asin(1737.4 / r) / R * 3600; return m + 2.5 * lg(Math.PI / 4 * g * g * Math.max(0.02, k)); };
  B.flaeche = function (m, a, b) { return m + 2.5 * lg(Math.PI / 4 * a * b); };   /* a, b in Bogensekunden */
  function unten(t) { var i, b = ST[0]; for (i = 0; i < ST.length; i++) { if (ST[i] <= t * 1.06) { b = ST[i]; } } return b; }
  function iso(x, max) { var b = IS[0], i; for (i = 0; i < IS.length; i++) { if (IS[i] <= max && Math.abs(Math.log(IS[i] / x)) < Math.abs(Math.log(b / x))) { b = IS[i]; } } return b; }
  /* o: art (sterne|mond|scheibe), k {w,h,mp,iso,r,farbe,astro,smart,handy}, f, n, t (Durchlass), crop, de, bild (kürzeste Bildseite in Grad zählt bei art sterne + rand), himmel (cd/m²), S (Ziel, mag/arcsec²), X, nachf, tmax */
  B.rechne = function (o) {
    var k = o.k, w = k.w / o.crop, h = k.h / o.crop, mp = k.mp / o.crop / o.crop; if (k.handy && mp > 20) { mp /= mp > 100 ? 16 : 4; }
    var p = Math.sqrt(w * h / mp), s = 206.265 * p / o.f, T = o.t, N = o.n, e = { p: p, s: s, w: w, h: h, mp: mp, fw: 2 * Math.atan(w / 2 / o.f) / R, fh: 2 * Math.atan(h / 2 / o.f) / R };
    if (o.fisch) { e.fw = w / o.f / R; e.fh = h / o.f / R; }
    e.D = o.f / N; e.airy = 1.22 * 550e-9 / (e.D / 1000) / R * 3600; e.beugung = 2.44 * 0.55 * N;           /* Radius in ″, Durchmesser in µm */
    e.hyp = o.f * o.f / (N * Math.sqrt(w * w + h * h) / 1500) / 1000;                                         /* Hyperfokale Entfernung in m */
    var qe = (k.farbe === false ? 7500 : 2500) * (!k.astro && k.r >= 2.6 ? 0.8 : 1), E = Math.PI / 4 * T / N / N, lz = o.S === null || o.S === undefined ? 0 : B.dicht(o.S + K * o.X);
    e.eHim = E * o.himmel * p * p * qe; e.eZiel = E * lz * p * p * qe * (o.ha || 1); e.lux = E * (o.himmel + lz);
    var max = Math.min(k.iso || 12800, o.max || 25600), t, soll, I, cosd = Math.max(0.03, Math.cos(o.de * R));
    if (o.art === 'mond' || o.art === 'scheibe') {
      if (o.spitze) { lz *= o.spitze; e.lux = E * (o.himmel + lz); }      /* auf die helle Seite belichten, nicht auf den Mittelwert mit der dunklen Schattengrenze */
      soll = o.art === 'mond' ? 25 : 12; var tm = o.art === 'mond' ? Math.min(o.nachf ? 1 : s * 0.5 / 15.04, 1 / 125) : Math.min(o.nachf ? 1 : s * 0.7 / 15.04, 1 / 60);   /* Mond: höchstens ein halber Pixel Bewegung, damit Krater scharf bleiben */ I = 100; t = soll / 100 / (E * lz);
      if (t > tm) { t = tm; I = soll / (E * lz * t); } t = unten(t); I = k.astro ? null : iso(soll / (E * lz * t), max); e.grenze = tm; e.v = [{ t: t, iso: I, n: 0 }]; e.unter = I ? lg(soll / (E * lz * t) / I) / lg(2) : 0; return e;
    }
    e.npf = (16.856 * N + 0.0997 * o.f + 13.713 * p) / (o.f * cosd); e.r500 = 500 / (o.f * 36 / w); soll = 2.5; e.v = [];
    function eine(t, art) { var x = soll / (e.lux * t), u; if (!k.astro && !k.smart && x < 80) { t = unten(soll / (e.lux * 100)); x = soll / (e.lux * t); } if (art === 'netz' && e.v.length && t <= e.v[0].t) { return; } u = { art: art, t: t, iso: k.astro || k.smart ? null : iso(o.tief && art === 'nach' ? Math.min(x, 1600) : x, max) }; u.unter = u.iso && !(o.tief && art === 'nach') ? lg(x / u.iso) / lg(2) : 0; u.spur = art === 'nach' ? 0 : 15.041 * cosd * t / s;
      if (o.S !== null && o.S !== undefined) { var bin = Math.max(1, mp / 2), zi = k.smart ? 15 : o.ziel || 40; u.n = Math.max(1, Math.ceil(zi * zi * ((e.eZiel + e.eHim) * t + k.r * k.r) / (Math.pow(e.eZiel * t, 2) * bin))); u.n = Math.max(u.n, o.mind || 1, o.minz ? Math.ceil(o.minz / t) : 1); u.snr = Math.sqrt(bin) * e.eZiel * t / Math.sqrt((e.eZiel + e.eHim) * t + k.r * k.r); }
      e.v.push(u); }
    e.schwamm = 10 * k.r * k.r / (e.eHim + (o.tief ? 0 : e.eZiel));     /* ab hier zählt das Ausleserauschen gegen das Himmelslicht kaum noch (unter 5 %); bei Nebeln zählt nur der Himmel, sonst gehen schwache Ränder verloren */
    if (!o.nachf) { eine(unten(e.npf), 'fest'); eine(unten(e.npf * 2), 'netz'); }
    t = e.schwamm; if (!k.astro && !k.smart) { t = Math.max(t, o.tief ? Math.min(30, soll / (e.lux * 800)) : soll / (e.lux * 400)); } t = Math.max(k.astro || k.smart ? 5 : 1, Math.min(t, o.tmax)); if (o.nachf || t > e.npf * 2.2) { eine(unten(t), 'nach'); }
    if (o.nachf) { e.v = [e.v[e.v.length - 1]]; } return e;
  };
  B.K = K;
})();
