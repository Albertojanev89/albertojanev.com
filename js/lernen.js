/* Lernkurse unter /astro/lernen/: zehn kleine Versuche zum Ausprobieren und das Quiz. Alles rechnet im Browser, nichts wird gespeichert. */
(function () {
  'use strict';
  function mk(n, k, s, zu) { var e = document.createElement(n); if (k) { e.className = k; } if (s !== undefined) { e.textContent = s; } if (zu) { zu.appendChild(e); } return e; }
  var LT = window.LERN || { l: 'de-AT', t: {} };
  /* Text übersetzen: Schlüssel ist der deutsche Text, {a} {b} werden ersetzt */
  function _(s, w) { var x = LT.t[s] || s; Object.keys(w || {}).forEach(function (k) { x = x.replace('{' + k + '}', w[k]); }); return x; }
  function z(x, n) { return x.toLocaleString(LT.l, { maximumFractionDigits: n || 0, minimumFractionDigits: n || 0 }); }
  var lq = /[?&]lang=(en|sk|it|es|hr|ru)\b/.exec(location.search); if (lq && location.pathname.indexOf('/astro/lernen/') === 0) { location.replace('/' + lq[1] + location.pathname + location.hash); return; }
  /* ---------- Quiz ---------- */
  [].forEach.call(document.querySelectorAll('.lq'), function (q) {
    var fr = q.querySelectorAll('.lq-f'), gut = 0, n = 0, st = q.querySelector('.lq-s');
    [].forEach.call(fr, function (f) {
      var b = f.querySelectorAll('button'), r = +f.getAttribute('data-r'), e = f.querySelector('.lq-e');
      [].forEach.call(b, function (x, i) { x.addEventListener('click', function () {
        if (f.classList.contains('fertig')) { return; } f.classList.add('fertig'); n++; if (i === r) { gut++; } else { x.classList.add('falsch'); } b[r].classList.add('richtig');
        [].forEach.call(b, function (y, j) { y.setAttribute('aria-disabled', 'true'); if (j === r) { mk('span', 'lq-m', _('richtig'), y); } else if (j === i) { mk('span', 'lq-m', _('leider nicht'), y); } });
        e.hidden = false; st.textContent = n < fr.length ? _('{a} von {b} beantwortet', { a: n, b: fr.length }) : _('{a} von {b} richtig.', { a: gut, b: fr.length }) + ' ' + _(gut === fr.length ? 'Stark, dieser Kurs sitzt.' : gut >= 3 ? 'Gut. Lies bei den falschen Antworten noch einmal nach.' : 'Geh die Lektionen in Ruhe noch einmal durch.');
      }); });
    });
  });
  /* ---------- Versuche ---------- */
  var v = document.getElementById('versuch'); if (!v) { return; }
  var art = v.getAttribute('data-v'), cv = mk('canvas', '', undefined, v), c = cv.getContext('2d'), B = mk('div', 'lv-b', undefined, v), aus = mk('p', 'lv-t', '', v), W = 0, H = 0, bild = null; aus.setAttribute('aria-live', 'polite'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', v.getAttribute('data-n'));
  function regler(t, a, b, s, w, f) { var l = mk('label', '', undefined, B), k = mk('span', '', _(t), l), o = mk('output', '', '', l), i = mk('input', '', undefined, l); i.type = 'range'; i.min = a; i.max = b; i.step = s; i.value = w; k.id = ''; var r = { v: w }; function h() { r.v = +i.value; o.textContent = f(r.v); i.style.setProperty('--v', (r.v - a) / (b - a) * 100 + '%'); } i.addEventListener('input', function () { h(); los(); }); h(); return r; }
  function wahl(L, w, tu) { var d = mk('div', 'lv-w', undefined, B), r = { v: w }; d.setAttribute('role', 'group'); L.forEach(function (x) { var b = mk('button', '', _(x[1]), d); b.type = 'button'; if (!tu) { b.setAttribute('aria-pressed', String(x[0] === w)); } b.addEventListener('click', function () { if (tu) { tu(x[0]); } else { r.v = x[0]; [].forEach.call(d.children, function (y) { y.setAttribute('aria-pressed', String(y === b)); }); } los(); }); }); return r; }
  function los() { if (bild && W) { c.clearRect(0, 0, W, H); bild(); } }
  function mass() { var d = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); los(); }
  function tx(s, x, y, f, a, g) { c.fillStyle = f || '#f1f5f9'; c.textAlign = a || 'center'; c.font = '500 ' + (g || 15) + 'px "Exo 2",Arial,sans-serif'; c.fillText(s, x, y); }
  function li(x1, y1, x2, y2, f, w) { c.strokeStyle = f || '#94a3b8'; c.lineWidth = w || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function pu(x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  function farbeW(n) { var r = 0, g = 0, b = 0; if (n < 380 || n > 750) { return null; } if (n < 440) { r = (440 - n) / 60; b = 1; } else if (n < 490) { g = (n - 440) / 50; b = 1; } else if (n < 510) { g = 1; b = (510 - n) / 20; } else if (n < 580) { r = (n - 510) / 70; g = 1; } else if (n < 645) { r = 1; g = (645 - n) / 65; } else { r = 1; } var h = n < 420 ? 0.35 + 0.65 * (n - 380) / 40 : n > 700 ? 0.3 + 0.7 * (750 - n) / 50 : 1; return 'rgb(' + [r, g, b].map(function (x) { return Math.round(255 * Math.pow(x * h, 0.8)); }) + ')'; }
  function farbeT(T) { var t = T / 100, r, g, b; if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; } else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; } return 'rgb(' + [r, g, b].map(function (x) { return Math.round(Math.max(0, Math.min(255, x))); }) + ')'; }
  function gauss() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()); }
  function sag(a) { aus.textContent = a.map(function (x) { return typeof x === 'string' ? _(x) : _(x[0], x[1]); }).join(' '); }
  var V = {
    licht: function () {
      var w = regler('Wellenlänge', 300, 1200, 2, 656, function (x) { return z(x) + ' nm'; });
      bild = function () {
        var n = w.v, f = farbeW(n), i, m = H * 0.42, e = 1239.84 / n, L = n / 1200 * W * 0.22; c.lineWidth = 3; c.strokeStyle = f || '#94a3b8'; if (!f) { c.setLineDash([6, 6]); } c.beginPath(); for (i = 0; i <= W; i += 2) { c.lineTo(i, m + Math.sin(i / L * 6.2832) * H * 0.2); } c.stroke(); c.setLineDash([]);
        for (i = 0; i < W; i++) { c.fillStyle = farbeW(300 + i / W * 900) || '#1b2027'; c.fillRect(i, H - 34, 1.5, 14); } pu((n - 300) / 900 * W, H - 27, 8, '#fff'); tx(_('{a} Elektronenvolt', { a: z(e, 2) }), W / 2, 24, '#fbbf24', 'center', 18);
        sag([(Math.abs(n - 656) < 5 ? 'H-alpha: das Rot der Wasserstoffnebel.' : Math.abs(n - 501) < 5 ? 'O III: das Türkis in Planetarischen Nebeln.' : Math.abs(n - 589) < 5 ? 'Natrium: das Orange alter Straßenlampen.' : n < 380 ? 'Ultraviolett: für dich unsichtbar, aber stark genug, um Nebel zum Leuchten zu bringen.' : n > 750 ? 'Infrarot: für dich unsichtbar.' : 'Sichtbares Licht.'), (e < 1.12 ? 'Silizium merkt davon nichts, die Energie reicht nicht.' : 'Die Energie reicht, um im Sensor ein Elektron zu lösen.')]);
      };
    },
    'himmel-in-bewegung': function () {
      var f = regler('Brennweite', 12, 300, 1, 20, function (x) { return x + ' mm'; }), t = regler('Belichtung', 1, 60, 1, 10, function (x) { return x + ' s'; }), d = regler('Deklination des Ziels', 0, 85, 1, 0, function (x) { return x + '°'; });
      bild = function () {
        var px = 15.04 * t.v * Math.cos(d.v * Math.PI / 180) / (206.265 * 4.5 / f.v), g = Math.min(W / 9, 34), i, l = px * g; for (i = 0; i <= W; i += g) { li(i, 0, i, H, 'rgba(148,163,184,.22)', 1); } for (i = 0; i <= H; i += g) { li(0, i, W, i, 'rgba(148,163,184,.22)', 1); }
        c.lineCap = 'round'; li(Math.max(-40, W / 2 - l / 2), H / 2, Math.min(W + 40, W / 2 + l / 2 + 0.1), H / 2, '#fff', g * 1.1); c.lineCap = 'butt'; tx(_('Ein Kästchen ist ein Pixel (4,5 Mikrometer)'), W / 2, H - 12, '#94a3b8', 'center', 14);
        sag([['Der Stern wandert {a} Pixel weit.', { a: z(px, px < 10 ? 1 : 0) }], (px < 1.5 ? 'Er bleibt ein runder Punkt.' : px < 3.5 ? 'In der 100-Prozent-Ansicht leicht länglich, im ganzen Bild noch gut.' : px < 8 ? 'Deutlich länglich. Kürzer belichten oder nachführen.' : 'Ein klarer Strich. Hier brauchst du eine Nachführung.')]);
      };
    },
    optik: function () {
      var D = regler('Öffnung', 10, 300, 5, 70, function (x) { return x + ' mm'; }), f = regler('Brennweite', 20, 2000, 10, 400, function (x) { return z(x) + ' mm'; }), s = regler('Unruhe der Luft', 1, 5, 0.5, 3, function (x) { return z(x, 1) + '″'; });
      bild = function () {
        var b = 1.22 * 550e-6 / D.v * 206265, p = 206.265 * 4.5 / f.v, L = [['Beugung', b, '#6cc4ff'], ['Luft', s.v, '#fbbf24'], ['Zwei Pixel', 2 * p, '#f1f5f9']], m = Math.max(b, s.v, 2 * p), i;
        L.forEach(function (x, k) { var r = Math.max(2, Math.sqrt(x[1] / m) * Math.min(W / 7, H * 0.32)), X = W * (0.18 + k * 0.32); var g = c.createRadialGradient(X, H * 0.42, 0, X, H * 0.42, r); g.addColorStop(0, x[2]); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.beginPath(); c.arc(X, H * 0.42, r, 0, 7); c.fill(); c.strokeStyle = x[2]; c.lineWidth = 1.5; c.stroke(); tx(_(x[0]), X, H - 34, x[2]); tx(z(x[1], x[1] < 10 ? 1 : 0) + '″', X, H - 14, '#cbd5e1', 'center', 14); });
        i = m === 2 * p ? 2 : m === s.v ? 1 : 0; aus.textContent = 'f/' + z(f.v / D.v, 1) + '. ' + _(['Die Schärfe begrenzt hier die Beugung. Eine größere Öffnung bringt mehr Details.', 'Die Schärfe begrenzt hier die Luft. Mehr Brennweite bringt keine Details mehr.', 'Die Schärfe begrenzt hier die Pixelgröße. Mehr Brennweite zeigt mehr Details.'][i]);
      };
    },
    atmosphaere: function () {
      var a = regler('Höhe über dem Horizont', 5, 90, 1, 12, function (x) { return x + '°'; });
      bild = function () {
        var h = a.v, X = 1 / Math.sin((h + 244 / (165 + 47 * Math.pow(h, 1.1))) * Math.PI / 180), k = [['Blau', 0.25, '#6cc4ff'], ['Grün', 0.15, '#5bd67e'], ['Rot', 0.09, '#ff7d6e']], q = k.map(function (x) { return Math.pow(10, -0.4 * x[1] * X); }), bw = W * 0.44, y0 = H - 24, L = W * 0.42, w = h * Math.PI / 180;
        c.fillStyle = 'rgba(148,163,184,.16)'; c.fillRect(0, y0 - 74, W * 0.46, 74); li(0, y0, W * 0.46, y0); var l = Math.min(L / Math.max(0.01, Math.cos(w)), (y0 - 14) / Math.sin(w)); li(18, y0, 18 + l * Math.cos(w), y0 - l * Math.sin(w), '#fff', 2.5); pu(18 + l * Math.cos(w), y0 - l * Math.sin(w), 9, 'rgb(' + [q[2], q[1], q[0]].map(function (x) { return Math.round(255 * x / q[2]); }) + ')');
        k.forEach(function (x, i) { var y = 34 + i * (H - 60) / 3; tx(_(x[0]), W * 0.52, y, x[2], 'left'); tx(z(q[i] * 100) + ' %', W - 4, y, '#fff', 'right'); c.fillStyle = 'rgba(148,163,184,.2)'; c.fillRect(W * 0.52, y + 8, bw, 12); c.fillStyle = x[2]; c.fillRect(W * 0.52, y + 8, bw * q[i], 12); });
        sag([['Weg durch die Luft: {a}-mal so lang wie senkrecht.', { a: z(X, 1) }], (h < 15 ? 'Viel Verlust und ein deutlicher Gelbstich.' : h < 30 ? 'Spürbarer Verlust, vor allem bei Blau.' : h < 60 ? 'Gute Höhe für fast alle Motive.' : 'Beste Bedingungen, kaum Verlust.')]);
      };
    },
    quantenphysik: function () {
      var P = [], n = 0; function wurf() { for (var i = 0; i < 400; i++) { var x = Math.random() * 2 - 1, u = x * 7, s = u === 0 ? 1 : Math.sin(u) / u, p = s * s * Math.pow(Math.cos(x * 24), 2); if (Math.random() < p) { return x; } } return 0; }
      function dazu(k) { if (!k) { P = []; n = 0; return; } for (var i = 0; i < k; i++) { n++; if (P.length < 24000) { P.push([wurf(), Math.random()]); } } }
      wahl([[1, '1 Photon'], [100, '100 Photonen'], [3000, '3.000 Photonen'], [0, 'Neu beginnen']], 0, dazu); dazu(20);
      bild = function () { c.fillStyle = 'rgba(255,255,255,' + (n > 6000 ? 0.45 : n > 1500 ? 0.6 : 0.95) + ')'; var r = n > 1500 ? 1.3 : 2.2; P.forEach(function (q) { c.fillRect(W / 2 + q[0] * W / 2 - r / 2, 8 + q[1] * (H - 16), r, r); }); sag([['Photonen durch zwei Spalte: {a}.', { a: z(n) }], (n < 150 ? 'Noch sieht alles nach Zufall aus.' : n < 2500 ? 'Die ersten Streifen tauchen auf.' : 'Das Wellenmuster ist klar zu sehen, gebaut aus lauter einzelnen Punkten.')]); };
    },
    sensor: function () {
      var p = regler('Belichtung', 1, 60, 1, 8, function (x) { return x + ' s'; }), i = wahl([[100, 'ISO 100'], [800, 'ISO 800'], [3200, 'ISO 3200'], [12800, 'ISO 12800']], 800);
      bild = function () {
        var voll = Math.min(50000, 50000 * 100 / i.v), e = [220, 150, 85].map(function (x) { return x * p.v; }), F = [['Rot', '#ff7d6e'], ['Grün', '#5bd67e'], ['Blau', '#6cc4ff']], b = Math.min(74, W * 0.17), h = H - 62, q = e.map(function (x) { return Math.min(1, x / voll); }), zu = q.filter(function (x) { return x >= 1; }).length, m = Math.max(q[0], q[1], q[2]);
        F.forEach(function (f, k) { var x = W * 0.07 + k * (b + W * 0.045), v2 = h * q[k]; c.fillStyle = f[1]; c.fillRect(x, 20 + h - v2, b, v2); c.strokeStyle = '#f1f5f9'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 20); c.lineTo(x, 20 + h); c.lineTo(x + b, 20 + h); c.lineTo(x + b, 20); c.stroke(); tx(_(f[0]), x + b / 2, H - 20, f[1]); tx(z(e[k]), x + b / 2, H - 3, '#94a3b8', 'center', 13); });
        var X = W * 0.84, g = c.createRadialGradient(X, H * 0.42, 0, X, H * 0.42, Math.min(W * 0.13, 58)), o = 0.35 + 0.65 * Math.min(1, m * 1.4), fr = 'rgba(' + q.map(function (x) { return Math.round(255 * Math.pow(x / m, 0.6)); }) + ','; g.addColorStop(0, fr + o + ')'); g.addColorStop(0.45, fr + o + ')'); g.addColorStop(1, fr + '0)'); c.fillStyle = g; c.fillRect(X - 60, 0, 120, H); tx(_('So sieht der'), X, H - 20, '#94a3b8', 'center', 13); tx(_('Stern aus'), X, H - 3, '#94a3b8', 'center', 13);
        sag([['Ein oranger Stern füllt die drei Farbkanäle. Platz pro Pixel: {a} Elektronen.', { a: z(voll) }], (zu === 0 ? 'Alles passt hinein, die Farbe stimmt.' : zu < 3 ? 'Ein Kanal ist voll. Die Farbe kippt schon.' : 'Alle Kanäle sind voll. Der Stern ist nur noch weiß.')]);
      };
    },
    'rauschen-und-stacking': function () {
      var n = regler('Anzahl der Bilder', 1, 100, 1, 1, function (x) { return z(x); }), h = wahl([[25, 'Dunkler Himmel'], [400, 'Stadthimmel']], 25), N = null, M = null, w = 150, k = 84, t = mk('canvas');
      t.width = w; t.height = k; N = new Float32Array(w * k); M = new Float32Array(w * k); for (var i = 0; i < w * k; i++) { N[i] = gauss(); var x = (i % w - 75) / 34, y = (Math.floor(i / w) - 42) / 20, r = Math.sqrt(x * x + y * y), a = Math.atan2(y, x); M[i] = 11 * Math.exp(-r * r * 1.1) + 7 * Math.exp(-Math.pow(r - 1.15 - 0.18 * Math.sin(3 * a + 1), 2) * 14); } [[20, 14], [128, 20], [112, 66], [34, 60], [64, 8], [88, 74], [140, 52]].forEach(function (s, j) { for (var q = -2; q < 3; q++) { for (var u = -2; u < 3; u++) { M[(s[1] + q) * w + s[0] + u] += (60 - j * 6) * Math.exp(-(q * q + u * u) * 0.8); } } });
      bild = function () { var g = t.getContext('2d'), d = g.createImageData(w, k), s, i, e, vw; for (i = 0; i < w * k; i++) { s = Math.sqrt((M[i] + h.v + 4) / n.v); e = M[i] + N[i] * s; vw = 255 * Math.pow(Math.max(0, Math.min(1, (e + 3) / 20)), 0.8); d.data[i * 4] = vw; d.data[i * 4 + 1] = vw * 0.86; d.data[i * 4 + 2] = vw * 0.9; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); c.imageSmoothingEnabled = true; var f = Math.max(W / w, H / k); c.drawImage(t, (W - w * f) / 2, (H - k * f) / 2, w * f, k * f); var sn = 7 / Math.sqrt((7 + h.v + 4) / n.v); sag([['Signal-Rausch-Verhältnis im Ring: {a}.', { a: z(sn, 1) }], (sn < 3 ? 'Du ahnst höchstens etwas.' : sn < 10 ? 'Der Nebel ist da, aber körnig.' : 'Klar zu sehen und glatt.')]); };
    },
    sterne: function () {
      var T = regler('Temperatur', 2500, 30000, 100, 5800, function (x) { return z(x) + ' K'; });
      bild = function () {
        var t = T.v, m = 2.898e6 / t, x0 = 100, x1 = 1500, i, n, y, X = function (q) { return (q - x0) / (x1 - x0) * W; }, B2 = function (q) { return Math.pow(q, -5) / (Math.exp(1.4388e7 / (q * t)) - 1); }, mx = B2(Math.max(x0, m)), h = H - 34; for (i = Math.floor(X(380)); i < X(750); i++) { c.fillStyle = farbeW(x0 + i / W * (x1 - x0)) || '#000'; c.globalAlpha = 0.4; c.fillRect(i, 10, 1.5, h - 10); } c.globalAlpha = 1;
        c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); for (i = 0; i <= W; i += 2) { n = x0 + i / W * (x1 - x0); y = h - (h - 24) * B2(n) / mx; c.lineTo(i, y); } c.stroke(); li(0, h, W, h); [400, 700, 1000, 1300].forEach(function (q) { tx(q + (q === 1300 ? ' nm' : ''), X(q), H - 12, '#94a3b8', 'center', 13); }); pu(W - 48, 52, 28, farbeT(t));
        var k = t > 28000 ? ['O', 'Mintaka im Orion'] : t > 10000 ? ['B', 'Rigel im Orion'] : t > 7400 ? ['A', 'Wega und Sirius'] : t > 6000 ? ['F', 'Prokyon'] : t > 5200 ? ['G', 'unsere Sonne'] : t > 3800 ? ['K', 'Arktur'] : ['M', 'Beteigeuze']; sag([['Klasse {a}, zum Beispiel {b}.', { a: k[0], b: _(k[1]) }], ['Am stärksten strahlt er bei {a} Nanometern.', { a: z(m) }], (m < 380 ? 'Das ist Ultraviolett.' : m > 750 ? 'Das ist Infrarot.' : 'Das ist sichtbares Licht.')]);
      };
    },
    nebel: function () {
      var a = wahl([['r', 'Roter Gasnebel'], ['b', 'Blauer Staubnebel']], 'r'), f = wahl([[0, 'Ohne Filter'], [1, 'Dualband'], [2, 'Nur H-alpha']], 0);
      bild = function () {
        var X = function (n) { return (n - 400) / 300 * W; }, h = H - 30, i, n, q, off = function (n) { return f.v === 0 || Math.abs(n - 656) < 3.5 || f.v === 1 && Math.abs(n - 501) < 3.5; }, neb = 0, him = 0, st = 1; for (n = 400; n < 700; n++) { var hl = 3.3, nl = a.v === 'b' ? 0.5 - (n - 400) / 300 * 0.3 : (Math.abs(n - 656) < 1 ? 22 : Math.abs(n - 501) < 1 ? 9 : Math.abs(n - 486) < 1 ? 4 : 0); q = off(n); if (q) { neb += nl; him += hl; } c.globalAlpha = q ? 0.55 : 0.1; c.fillStyle = '#94a3b8'; c.fillRect(X(n), h - hl * 14, W / 300 + 0.6, hl * 14); c.globalAlpha = q ? 1 : 0.14; c.fillStyle = farbeW(n); i = nl * (a.v === 'b' ? 40 : (h - 30) / 24); c.fillRect(X(n) - (a.v === 'b' ? 0 : 1), h - i, W / 300 + (a.v === 'b' ? 0.6 : 2), i); } c.globalAlpha = 1;
        li(0, h, W, h); tx(_('Grau: Stadtlicht. Farbig: Nebel'), 8, 20, '#cbd5e1', 'left', 14); [450, 500, 550, 600, 656].forEach(function (q2) { tx(q2, X(q2), H - 10, '#94a3b8', 'center', 13); }); st = neb / him; sag([['Helligkeit des Nebels gegenüber dem Stadtlicht davor: {a} %.', { a: z(st * 100) }], (a.v === 'b' ? (f.v ? ['Der Filter hilft hier fast nicht und kostet {a} % des Nebellichts.', { a: z((1 - neb / 104.9) * 100) }] : 'Hier hilft nur ein dunkler Ort.') : f.v ? 'Der Filter hat den Kontrast stark angehoben.' : 'Probier jetzt einen Filter.'), 'Vereinfachtes Modell.']);
      };
    },
    'milchstrasse-und-galaxien': function () {
      var L = [['Mond', '1,3 Sekunden', 'Du hast gerade geblinzelt.'], ['Sonne', '8,3 Minuten', 'So lange dauert ein Kaffee.'], ['Neptun', 'rund 4 Stunden', 'Ein halber Arbeitstag.'], ['Sirius', '8,6 Jahre', 'Damals hattest du ein anderes Handy.'], ['Plejaden', 'rund 440 Jahre', 'Kurz bevor das Fernrohr erfunden wurde.'], ['Orionnebel', 'rund 1.350 Jahre', 'Frühes Mittelalter in Europa.'], ['Krebsnebel', 'rund 6.500 Jahre', 'Jungsteinzeit in Mitteleuropa.'], ['Zentrum der Milchstraße', 'rund 26.000 Jahre', 'Eiszeit. Menschen malten in Höhlen.'], ['Andromedagalaxie', 'rund 2,5 Millionen Jahre', 'In Afrika lebten die ersten Menschen der Gattung Homo.'], ['Virgo-Galaxienhaufen', 'rund 54 Millionen Jahre', 'Gut zehn Millionen Jahre nach dem Ende der Dinosaurier.']], S = [1.3, 498, 14500, 2.7e8, 1.39e10, 4.26e10, 2.05e11, 8.2e11, 7.9e13, 1.7e15], d = regler('Ziel', 0, 9, 1, 5, function (x) { return _(L[x][0]); });
      bild = function () { var i = d.v, m = H * 0.6, X = function (s) { return 22 + (W - 44) * Math.log(s) / Math.log(1.7e15); }; li(22, m, W - 22, m, 'rgba(148,163,184,.5)'); S.forEach(function (s, k) { pu(X(s), m, k === i ? 10 : 4.5, k === i ? '#fbbf24' : '#94a3b8'); }); li(22, m, X(S[i]), m, '#fbbf24', 3); tx(_(L[i][0]), W / 2, 34, '#fff', 'center', 22); tx(_('Licht unterwegs: {a}', { a: _(L[i][1]) }), W / 2, 60, '#fbbf24', 'center', 16); tx(_('nah'), 22, m + 34, '#94a3b8', 'left', 14); tx(_('fern'), W - 22, m + 34, '#94a3b8', 'right', 14); sag(['Als dieses Licht losflog:', L[i][2], 'Jeder Schritt auf der Linie ist ein Vielfaches des vorigen.']); };
    }
  };
  if (V[art]) { V[art](); if (window.ResizeObserver) { new ResizeObserver(mass).observe(cv); } else { window.addEventListener('resize', mass); mass(); } if (document.fonts && document.fonts.ready) { document.fonts.ready.then(los); } }
})();
