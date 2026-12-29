/* Plan zum Herunterladen auf /astro/: zeichnet eine A4-Seite im Design der Webseite und speichert sie als PDF oder JPG.
   Alles entsteht im Browser, nichts wird übertragen. Die Daten kommen fertig übersetzt aus js/heute.js (planDaten). */
window.PLAN = (function () {
  'use strict';
  var B = 1240, HO = 1754, RA = 70, WE = '#fff', TX = '#cbd5e1', MU = '#94a3b8', CY = '#ff6470', GO = '#ff4350', AM = ['#fb7185', '#fbbf24', '#34d399'], DS = '"Exo 2",Arial,sans-serif', MN = '"JetBrains Mono",Menlo,monospace', SA = 'Mulish,Arial,sans-serif', BI = {}, R = Math.PI / 180;
  function bild(u, cb) { var b = BI[u]; if (b && b.fertig) { cb(b.ok ? b : null); return; } if (b) { b.rufe.push(cb); return; } b = BI[u] = new Image(); b.rufe = [cb]; function ende(ok) { b.fertig = true; b.ok = ok; b.rufe.forEach(function (f) { f(ok ? b : null); }); } b.onload = function () { ende(true); }; b.onerror = function () { ende(false); }; b.src = u; }
  function schrift(d, cb) {        /* nur die Zeichen laden, die der Plan wirklich braucht */
    var s = JSON.stringify(d); if (!document.fonts || !document.fonts.load) { cb(); return; } var an = false; function los() { if (!an) { an = true; cb(); } } setTimeout(los, 4000);
    Promise.all(['700 40px "Exo 2"', '600 40px "Exo 2"', '400 30px "JetBrains Mono"', '600 30px "JetBrains Mono"', '400 30px Mulish'].map(function (f) { return document.fonts.load(f, s); })).then(los, los);
  }
  function kugel(g, karte, x0, y0, r, d) {   /* Mond oder Planet aus der Karte, beleuchtet wie in dieser Nacht */
    var n = Math.round(r * 2), k = document.createElement('canvas'), c = document.createElement('canvas'), W = Math.min(1024, karte.width), H = W / 2, a, o, q, i, j, X, Y, Z, u, v, l, p, e; k.width = W; k.height = H; q = k.getContext('2d'); q.drawImage(karte, 0, 0, W, H); a = q.getImageData(0, 0, W, H).data; c.width = c.height = n; q = c.getContext('2d'); o = q.createImageData(n, n);
    for (j = 0; j < n; j++) { for (i = 0; i < n; i++) { X = (i + 0.5) / r - 1; Y = 1 - (j + 0.5) / r; l = X * X + Y * Y; if (l >= 1) { continue; } Z = Math.sqrt(1 - l); u = Math.min(W - 1, Math.floor((0.5 + Math.atan2(X, Z) / 6.28319) * W)); v = Math.min(H - 1, Math.floor((0.5 - Math.asin(Y) / Math.PI) * H)); p = (v * W + u) * 4; l = Math.max(0, X * Math.sin(d * R) - Z * Math.cos(d * R)); l = 0.03 + 1.05 * Math.pow(l, 0.6); e = (j * n + i) * 4; o.data[e] = a[p] * l; o.data[e + 1] = a[p + 1] * l; o.data[e + 2] = a[p + 2] * l; o.data[e + 3] = 255 * Math.min(1, (1 - Math.sqrt(X * X + Y * Y)) * r); } }
    q.putImageData(o, 0, 0); g.drawImage(c, x0 - r, y0 - r);
  }
  function malen(cv, d, foto, abz, karte, sk, kosmo) {
    var g = cv.getContext('2d'), y, i, x; cv.width = Math.round(B * sk); cv.height = Math.round(HO * sk); g.scale(sk, sk); g.fillStyle = '#000'; g.fillRect(0, 0, B, HO); g.textBaseline = 'alphabetic';
    function f(w, s, a) { g.font = w + ' ' + s + 'px ' + a; }
    function txt(s, a, b, w, gr, art, farbe, max, ri) { g.textAlign = ri || 'left'; f(w, gr, art); while (max && gr > 15 && g.measureText(s).width > max) { gr -= 1; f(w, gr, art); } g.fillStyle = farbe; g.fillText(s, a, b); return g.measureText(s).width; }
    function zeilen(s, max, n) { var o = [], z = '', w = String(s).split(' '), k; for (k = 0; k < w.length; k++) { if (z && g.measureText(z + ' ' + w[k]).width > max) { o.push(z); z = w[k]; } else { z = z ? z + ' ' + w[k] : w[k]; } } o.push(z); if (o.length > n) { o = o.slice(0, n); z = o[n - 1]; while (g.measureText(z + ' …').width > max) { z = z.slice(0, -1); } o[n - 1] = z.replace(/[\s.,]+$/, '') + ' …'; } return o; }
    function absatz(s, a, b, max, n, gr, zh, farbe, w, art) { f(w || 400, gr, art || SA); var o = zeilen(s, max, n); g.textAlign = 'left'; g.fillStyle = farbe; o.forEach(function (z, k) { g.fillText(z, a, b + k * zh); }); return b + (o.length - 1) * zh; }
    function kasten(a, b, w, h, ti) { g.save(); g.shadowColor = 'rgba(255,255,255,.28)'; g.shadowBlur = 26 * sk; g.fillStyle = '#010203'; g.fillRect(a, b, w, h); g.restore(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.5; g.strokeRect(a, b, w, h); g.strokeStyle = WE; g.lineWidth = 4; g.beginPath(); g.moveTo(a, b + 34); g.lineTo(a, b); g.lineTo(a + 34, b); g.moveTo(a + w - 34, b + h); g.lineTo(a + w, b + h); g.lineTo(a + w, b + h - 34); g.stroke(); txt(ti, a + 34, b + 50, 600, 27, DS, CY, w - 68); }
    /* Kopf: Foto von Alberto Janev, bei Mond und Planeten dazu der Himmelskörper */
    if (foto) { g.save(); g.beginPath(); g.rect(0, 0, B, 560); g.clip(); g.globalAlpha = karte ? 0.32 : 0.95; i = B * 1.06; g.drawImage(foto, -B * 0.03, -40, i, i * foto.height / foto.width); g.restore(); }
    x = g.createLinearGradient(0, 0, 0, 562); x.addColorStop(0, 'rgba(0,0,0,.62)'); x.addColorStop(0.3, 'rgba(0,0,0,.12)'); x.addColorStop(0.62, 'rgba(0,0,0,.55)'); x.addColorStop(1, '#000'); g.fillStyle = x; g.fillRect(0, 0, B, 562);
    if (karte) { i = d.m === 'planet' && d.p === 5 ? 104 : 168; x = function (a, e) { if (i < 168) { [[1.38, '#8d7f69'], [1.55, '#c9b48e'], [1.72, '#dcc9a2'], [2.05, '#a8967a']].forEach(function (q, n) { g.strokeStyle = q[1]; g.lineWidth = n === 2 ? 20 : 13; g.beginPath(); g.ellipse(1000, 262, i * q[0], i * q[0] * 0.3, -0.18, a, e); g.stroke(); }); } }; x(Math.PI, 2 * Math.PI); kugel(g, karte, 1000, 262, i, d.m === 'mond' ? d.phase : 160); x(0, Math.PI); }
    if (abz) { g.drawImage(abz, RA - 6, 44, 104, 104); } txt('STELLUXIA', RA + 118, 92, 700, 31, DS, WE, 640); txt(d.titel, RA + 118, 126, 400, 23, MN, GO, 640);
    i = karte ? 700 : kosmo ? 745 : B - 2 * RA; g.save(); g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = 30 * sk; txt((d.ziel || d.motiv).toUpperCase(), RA - 3, 318, 700, 88, DS, WE, i); g.restore(); txt(d.nacht, RA, 368, 600, 32, DS, WE, i); txt(d.ort, RA, 410, 400, 27, MN, TX, i);
    /* Luxi steht auf dem Kasten „Wann“ und winkt */
    if (kosmo) { var kh = karte ? 250 : 430, kb = kh * kosmo.width / kosmo.height, kx = karte ? 1010 : 830; g.save(); x = g.createRadialGradient(kx + kb / 2, 606 - kh * 0.5, 0, kx + kb / 2, 606 - kh * 0.5, kh * 0.62); x.addColorStop(0, 'rgba(255,45,60,.3)'); x.addColorStop(1, 'rgba(255,45,60,0)'); g.fillStyle = x; g.fillRect(kx - kb * 0.3, 606 - kh * 1.15, kb * 1.6, kh * 1.15); g.drawImage(kosmo, kx, 606 - kh, kb, kh); g.restore(); }
    /* Urteil */
    g.fillStyle = AM[d.u]; g.save(); g.shadowColor = AM[d.u]; g.shadowBlur = 24 * sk; g.beginPath(); g.arc(RA + 14, 475, 13, 0, 7); g.fill(); g.restore(); txt(d.wort, RA + 46, 489, 700, 42, DS, WE, kosmo ? 700 : B - 2 * RA - 46); absatz(d.grund, RA, 531, kosmo ? (karte ? 900 : 770) : B - 2 * RA, 2, 26, 35, TX);
    /* Wann */
    y = 598; kasten(RA, y, 1100, 352, d.tWann); txt(d.fenster, RA + 34, y + 122, 600, 46, DS, WE, 400); txt(d.dauer, RA + 34, y + 164, 400, 27, MN, TX, 400); if (d.best) { txt(d.best, RA + 34, y + 206, 400, 27, MN, GO, 400); }
    (function () {
      var k = d.kurve, X0 = 580, X1 = 1130, Y0 = y + 44, Y1 = y + 268, m = Math.min(90, Math.max(20, Math.ceil((Math.max.apply(null, k.k.map(function (q) { return q[1]; })) + 6) / 10) * 10)), s = m > 40 ? 30 : 10, a, b;
      function px(t) { return X0 + (t - k.a) / (k.e - k.a) * (X1 - X0); } function py(h) { return Y1 - h / m * (Y1 - Y0); }
      function weg(l) { g.beginPath(); l.forEach(function (q, n) { g[n ? 'lineTo' : 'moveTo'](px(q[0]), py(q[1])); }); }
      g.fillStyle = '#1b1416'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0); if (k.dk) { a = px(Math.max(k.dk[0], k.a)); b = px(Math.min(k.dk[1], k.e)); g.fillStyle = '#020304'; g.fillRect(a, Y0, b - a, Y1 - Y0); }
      a = px(k.w[0]); b = px(k.w[1]); g.fillStyle = 'rgba(255,45,60,.26)'; g.fillRect(a, Y0, Math.max(3, b - a), Y1 - Y0);
      g.setLineDash([3, 8]); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.24)'; for (a = s; a < m; a += s) { g.beginPath(); g.moveTo(X0, py(a)); g.lineTo(X1, py(a)); g.stroke(); txt(a + '°', X0 - 12, py(a) + 8, 400, 21, MN, MU, 0, 'right'); } g.setLineDash([]);
      g.save(); g.beginPath(); g.rect(X0, Y0 - 6, X1 - X0, Y1 - Y0 + 6); g.clip(); g.lineJoin = 'round'; g.strokeStyle = WE; g.lineWidth = 3; g.shadowColor = 'rgba(255,255,255,.7)'; g.shadowBlur = 12 * sk; weg(k.k); g.stroke(); g.beginPath(); g.rect(px(k.w[0]), Y0 - 6, Math.max(3, px(k.w[1]) - px(k.w[0])), Y1 - Y0 + 6); g.clip(); g.strokeStyle = GO; g.lineWidth = 6; weg(k.k); g.stroke(); g.restore();
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X0, Y1); g.lineTo(X1, Y1); g.stroke(); k.z.forEach(function (q) { a = px(q[0]); if (a > X0 + 6 && a < X1 - 6) { g.beginPath(); g.moveTo(a, Y1); g.lineTo(a, Y1 + 8); g.stroke(); txt(q[1], a, Y1 + 34, 400, 21, MN, MU, 0, 'center'); } });
      if (!k.pol) { a = px(k.best); b = py(k.h); g.fillStyle = '#000'; g.strokeStyle = GO; g.lineWidth = 4; g.beginPath(); g.arc(a, b, 9, 0, 7); g.fill(); g.stroke(); txt(k.uhr, Math.max(X0 + 44, Math.min(X1 - 44, a)), b - 20 < Y0 + 14 ? b + 38 : b - 20, 600, 23, MN, WE, 0, 'center'); }
      txt(d.horiz, X0 - 12, Y1 + 8, 400, 19, MN, MU, 84, 'right');
    })();
    if (d.hinw) { absatz(d.hinw, RA + 34, y + 242, 376, 5, 20, 25, TX); }
    /* Wohin */
    y = 980; kasten(RA, y, 400, 366, d.tWo);
    (function () {
      var cx = RA + 200, cy = y + 168, r = 72; if (d.az !== null && d.az !== undefined) {
        g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); for (i = 0; i < 72; i++) { g.beginPath(); g.moveTo(cx + Math.sin(i * 5 * R) * (r - (i % 9 ? 6 : 13)), cy - Math.cos(i * 5 * R) * (r - (i % 9 ? 6 : 13))); g.lineTo(cx + Math.sin(i * 5 * R) * r, cy - Math.cos(i * 5 * R) * r); g.stroke(); }
        [[0, -r - 14], [r + 24, 8], [0, r + 32], [-r - 24, 8]].forEach(function (q, n) { txt(d.ros[n], cx + q[0], cy + q[1], 600, 23, MN, n ? MU : WE, 0, 'center'); });
        g.save(); g.translate(cx, cy); g.rotate(d.az * R); g.shadowColor = GO; g.shadowBlur = 18 * sk; g.fillStyle = GO; g.beginPath(); g.moveTo(0, -r + 16); g.lineTo(17, 26); g.lineTo(0, 13); g.lineTo(-17, 26); g.closePath(); g.fill(); g.restore();
      } else { g.strokeStyle = GO; g.lineWidth = 4; g.beginPath(); for (i = 0; i < 8; i++) { g.moveTo(cx + Math.sin(i * 45 * R) * 24, cy - Math.cos(i * 45 * R) * 24); g.lineTo(cx + Math.sin(i * 45 * R) * 64, cy - Math.cos(i * 45 * R) * 64); } g.stroke(); }
      txt(d.richt + (d.hoch ? ', ' + d.hoch : ''), cx, y + 306, 600, 34, DS, WE, 340, 'center'); if (d.hochW) { txt(d.hochW, cx, y + 340, 400, 23, SA, TX, 350, 'center'); }
    })();
    /* Kamera */
    x = RA + 430; kasten(x, y, 670, 366, d.tWie); d.werte.slice(0, 4).forEach(function (w, n) { var a = x + 34 + n * 153, v = w.replace(/^ISO /, ''); g.strokeStyle = n ? 'rgba(255,255,255,.4)' : WE; g.lineWidth = 2; g.strokeRect(a, y + 74, 143, 96); txt(v, a + 71, y + 119, 600, 34, MN, n ? WE : GO, 128, 'center'); txt(/^Gain/.test(w) && n === 2 ? 'Gain' : d.wn[n], a + 71, y + 152, 400, 19, SA, MU, 130, 'center'); });
    (function () { var l = d.zeilen.slice(0, 6), h = Math.min(38, 171 / l.length); l.forEach(function (z, n) { var b = y + 208 + n * h, w = txt(z[0], x + 34, b, 400, 23, SA, MU, 230); txt(z[1], x + 636, b, 400, 22, MN, WE, 602 - w - 20, 'right'); if (n) { g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 34, b - h + (h < 34 ? 7 : 10)); g.lineTo(x + 636, b - h + (h < 34 ? 7 : 10)); g.stroke(); } }); })();
    /* Bedingungen und Checkliste */
    y = 1376; var uh = d.filter ? 294 : 274; kasten(RA, y, 530, uh, d.tBed); d.bed.forEach(function (z, n) { var b = y + 98 + n * 46, w = txt(z[0], RA + 34, b, 400, 24, SA, MU, 190); f(400, 23, MN); if (g.measureText(z[1]).width > (462 - w - 18) * 1.25) { f(400, 19, SA); var zz = zeilen(z[1], 462 - w - 26, 2); g.textAlign = 'right'; g.fillStyle = WE; zz.forEach(function (q, k) { g.fillText(q, RA + 496, b - (zz.length > 1 ? 11 : 0) + k * 22); }); } else { txt(z[1], RA + 496, b, 400, 23, MN, WE, 462 - w - 18, 'right'); } if (n) { g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(RA + 34, b - 32); g.lineTo(RA + 496, b - 32); g.stroke(); } });
    x = RA + 560; kasten(x, y, 540, uh, d.tChk); if (d.filter) { g.strokeStyle = GO; g.lineWidth = 2; g.strokeRect(x + 34, y + 70, 21, 21); absatz(d.filter, x + 72, y + 88, 440, 2, 21, 26, WE, 600); } d.liste.forEach(function (z, n) { var b = d.filter ? y + 150 + n * 32 : y + 94 + n * 38; g.strokeStyle = WE; g.lineWidth = 2; g.strokeRect(x + 34, b - 19, 21, 21); txt(z, x + 72, b, 400, 24, SA, WE, 440); });
    txt(d.fuss, RA, 1702, 400, 19, SA, MU, 760); txt('albertojanev.com/astro', B - RA, 1702, 600, 25, DS, WE, 330, 'right');
  }
  function zeichne(cv, d, gilt, sk, cb) {
    var karte = d.m === 'mond' ? '/bilder/astro/mond-farbe.jpg' : d.m === 'planet' ? '/bilder/astro/p-' + ['merkur', 'venus', '', 'mars', 'jupiter', 'saturn', 'uranus', 'neptun'][d.p] + '.webp' : '', n = karte ? 5 : 4, f = null, a = null, k = null, ko = null;
    function da() { if (--n) { return; } if (gilt && !gilt()) { return; } try { malen(cv, d, f, a, k, sk || 0.5, ko); } catch (e) { if (cb) { cb(false); } return; } if (cb) { cb(true); } }
    schrift(d, da); bild('/bilder/astro/pano-nachher.jpg', function (b) { f = b; da(); }); bild('/bilder/astro/stelluxia-rot.svg', function (b) { a = b; da(); }); bild('/bilder/astro/kosmo.webp', function (b) { ko = b; da(); }); if (karte) { bild(karte, function (b) { k = b; da(); }); }
  }
  function pdf(jpg, w, h, d) {     /* eine A4-Seite: Bild plus Link zum Plan */
    var T = [], P = [], n = 0; function s(x) { var u = new Uint8Array(x.length), i; for (i = 0; i < x.length; i++) { u[i] = x.charCodeAt(i) & 255; } T.push(u); n += u.length; } function hex(x) { var o = 'FEFF', i; for (i = 0; i < x.length; i++) { o += ('000' + x.charCodeAt(i).toString(16)).slice(-4); } return '<' + o + '>'; } function ob(x) { P.push(n); s(P.length + ' 0 obj\n' + x + '\nendobj\n'); }
    var c = 'q 595.28 0 0 841.89 0 0 cm /B Do Q', u = d.url.replace(/[^\x21-\x7e]/g, encodeURIComponent).replace(/[()\\]/g, function (z) { return '\\' + z; }); s('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'); ob('<</Type/Catalog/Pages 2 0 R/Lang(' + d.lg + ')>>'); ob('<</Type/Pages/Kids[3 0 R]/Count 1>>'); ob('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</B 5 0 R>>>>/Contents 4 0 R/Annots[6 0 R]>>'); ob('<</Length ' + c.length + '>>\nstream\n' + c + '\nendstream');
    P.push(n); s('5 0 obj\n<</Type/XObject/Subtype/Image/Width ' + w + '/Height ' + h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpg.length + '>>\nstream\n'); T.push(jpg); n += jpg.length; s('\nendstream\nendobj\n'); ob('<</Type/Annot/Subtype/Link/Rect[400 15 562 42]/Border[0 0 0]/A<</S/URI/URI(' + u + ')>>>>'); ob('<</Title' + hex(d.titel + ': ' + (d.ziel || d.motiv) + ', ' + d.nacht + ', ' + d.ort) + '/Author' + hex('Alberto Janev') + '>>');
    c = n; s('xref\n0 ' + (P.length + 1) + '\n0000000000 65535 f \n' + P.map(function (z) { return ('000000000' + z).slice(-10) + ' 00000 n \n'; }).join('') + 'trailer\n<</Size ' + (P.length + 1) + '/Root 1 0 R/Info 7 0 R>>\nstartxref\n' + c + '\n%%EOF\n'); return new Blob(T, { type: 'application/pdf' });
  }
  function sichern(b, name) { if (window.claude && window.claude.use) { window.claude.use('downloads').then(function (d) { if (d) { d.save({ filename: name, data: b }).catch(function () { /* abgebrochen */ }); } else { sichernNormal(b, name); } }, function () { sichernNormal(b, name); }); return; } sichernNormal(b, name); }
  function sichernNormal(b, name) { var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); }
  function laden(art, d, cb) {
    var cv = document.createElement('canvas'); zeichne(cv, d, null, 2, function (ok) {
      if (!ok || !cv.toBlob) { cb(false); return; } cv.toBlob(function (b) { if (!b) { cb(false); return; } if (art !== 'pdf') { sichern(b, d.datei + '.jpg'); cb(true); return; } var r = new FileReader(); r.onerror = function () { cb(false); }; r.onload = function () { sichern(pdf(new Uint8Array(r.result), cv.width, cv.height, d), d.datei + '.pdf'); cb(true); }; r.readAsArrayBuffer(b); }, 'image/jpeg', 0.92);
    });
  }
  return { zeichne: zeichne, laden: laden };
})();
