/* Das „Gehirn“: schwebende, drehende Scheiben mit leuchtendem Kern. Läuft während jeder Berechnung und zeigt den echten Fortschritt.
   var g = GEHIRN(canvas); g.an(); g.stand(0..1); g.impuls(); g.bilder([canvas, …]); g.aus(); */
(function () {
  'use strict';
  var RUHE = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, ROT = '255,45,60', TAU = Math.PI * 2;
  window.GEHIRN = function (cv, klein) {
    var x = cv.getContext('2d'), kf, kc, kb, kp = RUHE ? 1 : 0, W = 0, H = 0, p = 0, ziel = 0, t0 = 0, vor = 0, laeuft = false, kraft = 0, funken = [], fotos = [], fz = 0, bahn = [], i;
    for (i = 0; i < (klein ? 40 : 130); i++) bahn.push([Math.random() * TAU, .75 + Math.random() * .75, .12 + Math.random() * .5, Math.random(), Math.random() - .5]);
    function groesse() { var r = cv.getBoundingClientRect(), d = Math.min(klein ? 2 : 1.6, window.devicePixelRatio || 1); W = Math.max(60, Math.round(r.width * d)); H = Math.max(60, Math.round(r.height * d)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } }
    var K = .34; // Neigung der Scheiben
    function ell(cx, cy, r, a, b) { x.beginPath(); x.ellipse(cx, cy, r, r * K, 0, a === undefined ? 0 : a, b === undefined ? TAU : b); }
    function striche(cx, cy, r1, r2, n, dreh, jede, farbe, breite, teil) { x.strokeStyle = farbe; x.lineWidth = breite; x.beginPath(); for (var k = 0; k < n; k++) { if (teil && (k * 7919 % 100) / 100 > teil) continue; var a = dreh + k / n * TAU, c = Math.cos(a), s = Math.sin(a) * K, q = jede && k % jede === 0 ? 1.06 : 1; x.moveTo(cx + c * r1, cy + s * r1); x.lineTo(cx + c * r2 * q, cy + s * r2 * q); } x.stroke(); }
    function bloecke(cx, cy, r1, r2, n, dreh, farbe, wahl) { x.fillStyle = farbe; for (var k = 0; k < n; k++) { if (!wahl(k)) continue; var a = dreh + k / n * TAU, b = a + TAU / n * .72; x.beginPath(); x.ellipse(cx, cy, r2, r2 * K, 0, a, b); x.ellipse(cx, cy, r1, r1 * K, 0, b, a, true); x.fill(); } }
    function punkte(cx, cy, r, n, dreh, farbe, g, licht) { for (var k = 0; k < n; k++) { var a = dreh + k / n * TAU, s = Math.sin(a), q = .6 + .4 * s, px = cx + Math.cos(a) * r, py = cy + s * r * K; if (licht) { var z = g * 5 * q, gr = x.createRadialGradient(px, py, 0, px, py, z); gr.addColorStop(0, 'rgba(' + farbe + ',.55)'); gr.addColorStop(1, 'rgba(' + farbe + ',0)'); x.fillStyle = gr; x.fillRect(px - z, py - z, 2 * z, 2 * z); } x.fillStyle = 'rgba(' + (licht ? '255,235,235' : farbe) + ',' + (.35 + .65 * q) + ')'; x.beginPath(); x.arc(px, py, g * q, 0, TAU); x.fill(); } }
    function kern(cx, cy, r, st) { var g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,' + Math.min(1, .95 * st) + ')'); g.addColorStop(.1, 'rgba(255,240,240,' + .85 * st + ')'); g.addColorStop(.28, 'rgba(' + ROT + ',' + .5 * st + ')'); g.addColorStop(1, 'rgba(' + ROT + ',0)'); x.save(); x.translate(cx, cy); x.scale(1, .5); x.translate(-cx, -cy); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); x.restore(); }
    function scheibe(cx, cy, R, t, n, st) {
      var e = Math.max(1, R / 210); x.fillStyle = 'rgba(8,3,5,.45)'; ell(cx, cy, R); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.2 * e; ell(cx, cy, R); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.22)'; ell(cx, cy, R * .93); x.stroke();
      striche(cx, cy, R * .94, R * .99, 180, t * .12 * n, 15, 'rgba(255,255,255,.55)', .9 * e);
      bloecke(cx, cy, R * .73, R * .86, 48, -t * .22 * n, 'rgba(255,255,255,.82)', function (k) { return k * 29 % 48 < 17; });
      bloecke(cx, cy, R * .73, R * .86, 48, -t * .22 * n, 'rgba(' + ROT + ',.95)', function (k) { return k * 29 % 48 >= 17 && k * 29 % 48 < 22; });
      x.strokeStyle = 'rgba(255,255,255,.35)'; ell(cx, cy, R * .7); x.stroke(); striche(cx, cy, R * .52, R * .67, 120, t * .35 * n, 0, 'rgba(255,255,255,.4)', .9 * e, .62);
      x.lineWidth = 2.6 * e; x.strokeStyle = 'rgba(' + ROT + ',.95)'; ell(cx, cy, R * .47, t * .8 * n, t * .8 * n + 1.9); x.stroke(); ell(cx, cy, R * .47, t * .8 * n + 3.1, t * .8 * n + 4.1); x.stroke(); x.lineWidth = e; x.strokeStyle = 'rgba(255,255,255,.7)'; ell(cx, cy, R * .4, -t * 1.1 * n, -t * 1.1 * n + 4.4); x.stroke();
      striche(cx, cy, R * .1, R * .36, 36, -t * .5 * n, 0, 'rgba(255,200,204,' + .28 * st + ')', .8 * e); kern(cx, cy, R * .62, st);
    }
    function bild(jetzt) {
      if (!laeuft) return; if (!RUHE) requestAnimationFrame(bild); if (jetzt - vor < 30 && !RUHE) return; var dt = Math.min(.1, (jetzt - vor) / 1000 || .03); vor = jetzt; if (!cv.offsetWidth) return; groesse();
      p += (ziel - p) * Math.min(1, dt * 4); kraft *= Math.pow(.05, dt); var t = RUHE ? 1 : (jetzt - t0) / 1000, cx = W / 2, R = Math.min(W * .4, H * .62), e = Math.max(1, R / 210), oy = H * .37, uy = H * .67, puls = .8 + .12 * Math.sin(t * 3.1) + .5 * kraft, k;
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      var g = x.createRadialGradient(cx, H * .5, 0, cx, H * .5, R * 1.35); g.addColorStop(0, 'rgba(' + ROT + ',' + (.17 + .14 * kraft) + ')'); g.addColorStop(1, 'rgba(' + ROT + ',0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      // Lichtsäule durch beide Kerne
      var s = R * .16, l = x.createLinearGradient(cx - s, 0, cx + s, 0); l.addColorStop(0, 'rgba(' + ROT + ',0)'); l.addColorStop(.5, 'rgba(255,190,195,' + (.16 + .2 * kraft) + ')'); l.addColorStop(1, 'rgba(' + ROT + ',0)'); x.fillStyle = l; x.fillRect(cx - s, 0, 2 * s, uy);
      // Bahnen außen: weiter Kreis mit Lichtpunkten, Fortschritt als dicker Bogen
      x.setLineDash([2 * e, 7 * e]); x.lineWidth = e; x.strokeStyle = 'rgba(255,255,255,.3)'; ell(cx, uy, R * 1.12); x.stroke(); x.setLineDash([]); punkte(cx, uy, R * 1.12, klein ? 18 : 34, -t * .1, ROT, 1.9 * e, !klein); punkte(cx, uy, R * .98, klein ? 20 : 46, t * .16, '255,255,255', 1.2 * e, false);
      x.globalCompositeOperation = 'source-over'; scheibe(cx, uy, R * .62, t, -1, puls * .85); x.globalCompositeOperation = 'lighter';
      // Teilchen steigen vom unteren zum oberen Kern
      for (k = 0; k < bahn.length; k++) { var b = bahn[k]; b[3] += dt * b[2] * (.35 + kraft); if (b[3] > 1) b[3] = 0; var q = b[3], a = b[0] + t * .5 * b[2] + q * 3, rr = R * b[1] * (1 - q) * .8 + R * .04, yy = uy + (oy - uy) * q; x.fillStyle = 'rgba(' + (k % 3 ? '255,255,255' : ROT) + ',' + Math.sin(q * Math.PI) * .8 + ')'; x.fillRect(cx + Math.cos(a) * rr, yy + Math.sin(a) * rr * K, 1.7 * e, 1.7 * e); }
      // Fotos kreisen und werden in den Kern gezogen
      if (!RUHE && fotos.length) for (k = 0; k < Math.min(5, fotos.length); k++) { var ph = (t * .16 + k / 5) % 1, f = fotos[(fz + k + Math.floor(t * .16 + k / 5) * 5) % fotos.length] || fotos[0], w0 = k / 5 * TAU + ph * 5, r1 = R * 1.05 * (1 - ph * ph), gr = R * .24 * (1 - ph * .85), fx = cx + Math.cos(w0) * r1, fy = uy + (oy - uy) * ph + Math.sin(w0) * r1 * K, h = gr * f.height / f.width; x.globalAlpha = Math.min(1, ph * 6) * (1 - ph * ph * ph); x.globalCompositeOperation = 'source-over'; x.drawImage(f, fx - gr / 2, fy - h / 2, gr, h); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = e; x.strokeRect(fx - gr / 2, fy - h / 2, gr, h); x.globalAlpha = 1; x.globalCompositeOperation = 'lighter'; }
      x.globalCompositeOperation = 'source-over'; scheibe(cx, oy, R * .78, t, 1, puls); x.globalCompositeOperation = 'lighter';
      x.lineCap = 'butt'; x.lineWidth = 6 * e; x.strokeStyle = 'rgba(255,255,255,.1)'; ell(cx, oy, R * .87); x.stroke(); x.strokeStyle = '#ff2d3c'; ell(cx, oy, R * .87, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(.004, p)); x.stroke(); var ea = -Math.PI / 2 + TAU * p; punkte(cx + Math.cos(ea) * R * .87, oy + Math.sin(ea) * R * .87 * K, 0, 1, 0, ROT, 3.6 * e, true);
      // Kosmo steht als Hologramm auf der oberen Scheibe
      if (window.KOSMOFIGUR && !klein) { if (kf === undefined) { kc = document.createElement('canvas'); kf = window.KOSMOFIGUR(kc); if (!kf) { kb = new Image(); kb.src = window.KOSMO ? window.KOSMO.BILD : '/bilder/astro/kosmo.webp'; } } if (!RUHE) kp = Math.min(1, kp + dt / 1.8); var kh = Math.round(oy * 1.02), kw = Math.round(kh * .8), ky = oy - kh * .965, kq = Math.min(1, 340 / kh); if (kf) { if (kc.width !== Math.round(kw * kq)) { kc.width = Math.round(kw * kq); kc.height = Math.round(kh * kq); } kf.male({ t: t, blick: [Math.sin(t * .7) * .5, -.35], kopf: [Math.sin(t * .7) * .3, .1, Math.sin(t * .9) * .05], lid: window.KOSMO ? window.KOSMO.lid(t) : 0, froh: .6 + .4 * kraft, wink: 0, mund: .1 + .7 * kraft, da: kp }); }
        x.globalCompositeOperation = 'source-over'; if (kf || kb.complete && kb.naturalWidth) { x.globalAlpha = .94 - .08 * Math.sin(t * 23) * (t % 3.1 < .3 ? 1 : 0); x.drawImage(kf ? kc : kb, cx - kw / 2, ky, kw, kh); x.globalAlpha = 1; } x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(' + ROT + ',.10)'; var kl = oy * (t * .4 % 1); x.fillRect(cx - kw * .4, kl, kw * .8, 2.5 * e); }
      // Funken nach jedem fertigen Teilschritt
      for (k = funken.length - 1; k >= 0; k--) { var u = funken[k]; u[2] += dt * 1.4; if (u[2] >= 1) { funken.splice(k, 1); continue; } x.lineWidth = 2 * e * (1 - u[2]); x.strokeStyle = 'rgba(255,255,255,' + (1 - u[2]) * .8 + ')'; ell(cx, oy, R * (.2 + u[2] * 1.1)); x.stroke(); }
      if (!klein) { x.font = '600 ' + Math.round(9.5 * e) + 'px "JetBrains Mono",monospace'; for (k = 0; k < 8; k++) { a = k / 8 * TAU - t * .1; x.fillStyle = 'rgba(255,255,255,' + (.3 + .25 * Math.sin(a)) + ')'; x.fillText(('00' + Math.round(((k / 8 + p) % 1) * 360)).slice(-3), cx + Math.cos(a) * R * 1.22 - 9 * e, uy + Math.sin(a) * R * 1.22 * K + 3 * e); } }
    }
    return {
      an: function () { if (laeuft) return; laeuft = true; t0 = performance.now(); p = ziel = 0; if (!RUHE) kp = 0; requestAnimationFrame(bild); }, aus: function () { laeuft = false; },
      stand: function (v) { if (v > ziel + .004) { kraft = Math.min(1, kraft + .25); if (funken.length < 4 && !RUHE) funken.push([0, 0, 0]); } ziel = v; if (RUHE && laeuft) { p = v; bild(performance.now()); } },
      impuls: function () { kraft = 1; }, bilder: function (L) { fotos = L.filter(function (c) { return c && c.width; }); }
    };
  };
  /* kleine Ausgabe über einem Bild oder Feld, solange dort gerechnet wird */
  window.GEHIRN.auf = function (feld) {
    var n = 0, takt = 0, d = null, g = null; return { an: function () { n++; if (n > 1) return; takt = setTimeout(function () { if (!d) { d = document.createElement('div'); d.className = 'gh-auf'; d.setAttribute('aria-hidden', 'true'); var c = document.createElement('canvas'); d.appendChild(c); feld.appendChild(d); g = window.GEHIRN(c, true); } d.hidden = false; g.an(); }, 180); }, aus: function () { n = Math.max(0, n - 1); if (n) return; clearTimeout(takt); if (d) { d.hidden = true; g.aus(); } } };
  };
}());
