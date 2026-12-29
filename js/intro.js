/* Auftakt: Luxi läuft durchs Bild, schreibt „Willkommen“, steigt in sein Raumschiff, und aus dem Licht der Tür öffnet sich das Programm.
   Der Film ist selbst gerechnet (tools/kosmo/auftakt/), die Schrift entsteht hier passend zur Sprache. Nur beim Öffnen von außen, nicht beim Wechsel
   innerhalb des Programms, beim Neuladen oder Zurückgehen. Es wird nichts gespeichert. Ohne Film (Stromsparmodus, langsames Netz, weniger Bewegung) kommt ein Standbild. */
(function () {
  'use strict';
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0], von = document.referrer, ruhig = false, zu = false, start = false, still = 0;
  if (nav && nav.type !== 'navigate') { return; }
  if (von.indexOf(location.origin + '/') === 0 && /\/(astro|milchstrassen-kalender-2027)\b/.test(von)) { return; }
  if (/[#&?](o|m|nach|ton)=|^#./.test(location.hash)) { return; }   /* geteilte Links gehen direkt zum Ergebnis */
  try { ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData); } catch (e) { ruhig = false; }
  var l = (/[?&]lang=(en|sk|it|es|hr|ru)\b/.exec(location.search) || [])[1] || 'de', T = { de: ['Willkommen', 'Überspringen'], en: ['Welcome', 'Skip'], sk: ['Vitaj', 'Preskočiť'], it: ['Benvenuto', 'Salta'], es: ['Bienvenido', 'Saltar'], hr: ['Dobro došli', 'Preskoči'], ru: ['Добро пожаловать', 'Пропустить'] }[l];
  function mk(g, k, x, z) { var e = document.createElement(g); if (k) { e.className = k; } if (x) { e.textContent = x; } if (z) { z.appendChild(e); } return e; }
  var quer = innerWidth > innerHeight, VW = quer ? 1920 : 1080, VH = quer ? 1080 : 2340, PF = '/bilder/astro/auftakt-' + (quer ? 'quer' : 'hoch'), w = mk('div', 'mi'), bild = mk('img', 'mi-f', '', w), v = ruhig ? null : mk('video', 'mi-f', '', w), cv = mk('canvas', 'mi-c', '', w), g = cv.getContext('2d'), k = mk('button', 'mi-x', T[1], w), ring = mk('i', 'mi-ring'), d = Math.min(2, window.devicePixelRatio || 1), B = [], F = [], fs = 60, last = 0, t0 = 0;
  w.setAttribute('data-noi18n', ''); w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', T[0]); cv.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true'); k.type = 'button'; bild.alt = '';
  function s(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  /* Film füllt den Bildschirm (cover): Punkt im Film -> Punkt auf dem Bildschirm */
  function pkt(x, y) { var m = Math.max(innerWidth / VW, innerHeight / VH); return [innerWidth / 2 + (x - .5) * VW * m, innerHeight / 2 + (y - .5) * VH * m]; }
  function mass() {
    cv.width = innerWidth * d; cv.height = innerHeight * d; var br = Math.min(innerWidth * (quer ? .56 : .84), 900), x, i; fs = 100; g.font = '700 100px "Exo 2","Avenir Next","Segoe UI",Arial,sans-serif'; fs = Math.min(quer ? Math.min(130, innerHeight * .125) : 92, 100 * br / g.measureText(T[0]).width); g.font = '700 ' + fs + 'px "Exo 2","Avenir Next","Segoe UI",Arial,sans-serif';
    B = []; x = innerWidth / 2 - g.measureText(T[0]).width / 2; for (i = 0; i < T[0].length; i++) { B.push({ c: T[0][i], x: x + g.measureText(T[0].slice(0, i)).width, b: g.measureText(T[0][i]).width }); }
  }
  function schrift(t) {
    var a0 = .95, a1 = 2.85, n = B.length, p = (t - a0) / (a1 - a0) * n, hoch = s(2.85, 3.5, t), y = pkt(.5, quer ? .37 : .455)[1] * (1 - hoch) + Math.max(fs * 1.25 + 18, pkt(.5, quer ? .15 : .25)[1]) * hoch, weg2 = 1 - s(6.7, 7.2, t), i, q, st, L = fs * 7, dt = Math.min(.05, Math.max(0, t - last)); last = t;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); if (t < a0 - .1 || !weg2) { return; } g.font = '700 ' + fs + 'px "Exo 2","Avenir Next","Segoe UI",Arial,sans-serif'; g.lineJoin = g.lineCap = 'round'; g.textBaseline = 'alphabetic';
    for (i = 0; i < n; i++) {
      q = Math.max(0, Math.min(1, (p - i) / 1.6)); if (!q || B[i].c === ' ') { continue; } st = Math.max(0, Math.min(1, (p - i - .7) / 1.6));
      g.globalAlpha = weg2; g.shadowColor = 'rgba(255,40,60,' + (.95 - .35 * st) + ')'; g.shadowBlur = fs * (.34 - .12 * st) * d; if (st) { g.globalAlpha = weg2 * st; g.fillStyle = '#fff'; g.fillText(B[i].c, B[i].x, y); }
      g.globalAlpha = weg2 * (1 - .85 * st); g.setLineDash([L * q, L]); g.lineWidth = Math.max(1.6, fs * .035); g.strokeStyle = st > .5 ? '#fff' : '#ffd9dc'; g.strokeText(B[i].c, B[i].x, y); g.setLineDash([]);
    }
    if (t > a0 && t < a1 + .1) {   /* Lichtstift und Funken */
      i = Math.max(0, Math.min(n - 1, Math.floor(p))); q = p - i; var sx = B[i].x + B[i].b * Math.min(1, Math.max(0, q)), sy = y - fs * .36 + Math.sin(t * 26) * fs * .32, kx = pkt(quer ? .5 + (-14.6 + 17.2 * t / 3.1 + 1.15) / 29 : .5 + (-7.6 + 9.7 * t / 3.1 + .62) / 12.5, 0)[0], ky = pkt(0, quer ? .49 : .518)[1], G;
      G = g.createLinearGradient(kx, ky, sx, sy); G.addColorStop(0, 'rgba(255,120,130,.75)'); G.addColorStop(.35, 'rgba(255,70,90,.25)'); G.addColorStop(1, 'rgba(255,235,235,.95)'); g.globalAlpha = 1; g.shadowBlur = 14 * d; g.strokeStyle = G; g.lineWidth = 2.4; g.beginPath(); g.moveTo(kx, ky); g.quadraticCurveTo(kx + (sx - kx) * .15, (ky + sy) / 2, sx, sy); g.stroke();
      G = g.createRadialGradient(sx, sy, 0, sx, sy, fs * .5); G.addColorStop(0, '#fff'); G.addColorStop(.16, 'rgba(255,210,205,.95)'); G.addColorStop(.45, 'rgba(255,50,70,.35)'); G.addColorStop(1, 'rgba(255,30,50,0)'); g.shadowBlur = 0; g.fillStyle = G; g.fillRect(sx - fs, sy - fs, fs * 2, fs * 2);
      for (i = 0; i < 4 && F.length < 260; i++) { var a = Math.random() * 6.3, r = 20 + Math.random() * 110; F.push({ x: sx, y: sy, u: Math.cos(a) * r - 40, v: Math.sin(a) * r - 30, l: 0, m: .5 + Math.random() * .8, g: .8 + Math.random() * 1.7 }); }
    }
    g.shadowBlur = 0; F = F.filter(function (f) { f.l += dt; if (f.l > f.m) { return false; } f.v += 130 * dt; f.x += f.u * dt; f.y += f.v * dt; var h = 1 - f.l / f.m; g.globalAlpha = h; g.fillStyle = h > .55 ? '#fff' : '#ff6a78'; g.beginPath(); g.arc(f.x, f.y, f.g * h + .3, 0, 6.3); g.fill(); return true; });
    if (t > 3.3) { g.globalAlpha = weg2 * s(3.3, 3.8, t); g.fillStyle = '#ff9aa3'; g.font = '500 ' + Math.max(16, fs * .3) + 'px "Exo 2","Avenir Next","Segoe UI",Arial,sans-serif'; if ('letterSpacing' in g) { g.letterSpacing = (fs * .1) + 'px'; } g.textAlign = 'center'; g.fillText('STELLUXIA', innerWidth / 2 + fs * .05, y + fs * .62); g.textAlign = 'left'; if ('letterSpacing' in g) { g.letterSpacing = '0px'; } } g.globalAlpha = 1;
  }
  function iris(q) { var R = Math.hypot(innerWidth, innerHeight) / 2 * 1.15, r = R * q * q * (1.6 - .6 * q), m = 'radial-gradient(circle at 50% 50%,transparent ' + Math.max(0, r - 26) + 'px,#000 ' + (r + 6) + 'px)'; w.style.webkitMaskImage = m; w.style.maskImage = m; ring.style.width = ring.style.height = 2 * r + 'px'; ring.style.opacity = q > 0 ? 1 - s(.6, 1, q) : 0; }
  function fertig() { zu = true; document.removeEventListener('keydown', taste); window.removeEventListener('resize', mass); document.documentElement.classList.remove('mi-offen'); [w, ring].forEach(function (e) { if (e.parentNode) { e.parentNode.removeChild(e); } }); if (v) { v.removeAttribute('src'); v.load(); } }
  function weg() { if (zu) { return; } zu = true; if (ruhig) { fertig(); return; } var a = performance.now(); document.body.appendChild(ring); (function b(n) { var q = Math.min(1, Math.max(0, (n - a) / 620)); iris(q); if (q < 1) { requestAnimationFrame(b); } else { fertig(); } })(a); }
  function taste(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); weg(); } }
  function standbild() { if (start || zu) { return; } start = true; still = performance.now(); if (v && v.parentNode) { v.pause(); v.parentNode.removeChild(v); } }
  function lauf(n) {
    if (zu) { return; } var t;
    if (still) { t = (n - still) / 1000; schrift(ruhig ? 4 : Math.min(4.2, 1.2 + t * 1.6)); if (t > (ruhig ? 2.2 : 3)) { weg(); return; } }
    else if (start) { t = v.currentTime; schrift(t); if (t > 7.45 || v.ended) { weg(); return; } }
    requestAnimationFrame(lauf);
  }
  bild.src = PF + '.webp'; bild.style.opacity = 0; document.documentElement.classList.add('mi-offen'); document.body.appendChild(w); mass(); if (document.fonts && document.fonts.load) { document.fonts.load('700 40px "Exo 2"', T[0]).then(mass, mass); } window.addEventListener('resize', mass); document.addEventListener('keydown', taste); w.addEventListener('click', weg); w.tabIndex = -1; w.focus({ preventScroll: true });
  if (v) {
    v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.addEventListener('playing', function () { if (!still) { start = true; } }); v.addEventListener('error', function () { bild.style.opacity = 1; standbild(); }); v.src = PF + '.mp4';
    var pr = v.play(); if (pr && pr.catch) { pr.catch(function () { if (!zu) { bild.style.opacity = 1; standbild(); } }); } t0 = setTimeout(function () { if (!start) { bild.style.opacity = 1; standbild(); } }, 4000); setTimeout(weg, 15000);
  } else { bild.style.opacity = 1; standbild(); }
  requestAnimationFrame(lauf);
}());
