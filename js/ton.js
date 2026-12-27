/* Klang im Astro-Bereich: leiser Kontrollraum im Hintergrund und Schalter-Klick bei jeder Taste.
   Alles wird im Browser erzeugt (Web Audio), keine Aufnahmen, keine fremden Dateien, nichts wird gespeichert. */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, c = null, raum = null, an = !/[#&]ton=0\b/.test(location.hash), uhr = 0, rausch = null, LG = (/[?&]lang=(en|sk|it)\b/.exec(location.search) || [0, 'de'])[1], TX = { de: ['Ton ausschalten', 'Ton einschalten'], en: ['Turn sound off', 'Turn sound on'], sk: ['Vypnúť zvuk', 'Zapnúť zvuk'], it: ['Disattiva audio', 'Attiva audio'] }[LG], T = window.TON = { klick: function () { return; }, piep: function () { return; }, fertig: function () { return; } };
  if (!AC) { return; }
  function lauf(sek, art) {        /* Rauschen: 0 weiß, 1 braun */
    var n = Math.floor(c.sampleRate * sek), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), i, l = 0; for (i = 0; i < n; i++) { var w = Math.random() * 2 - 1; if (art) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else { d[i] = w; } }
    if (art) { var u = Math.floor(c.sampleRate * 0.25); for (i = 0; i < u; i++) { d[i] = d[i] * (i / u) + d[n - u + i] * (1 - i / u); } } return b;
  }
  function filter(typ, f, q) { var x = c.createBiquadFilter(); x.type = typ; x.frequency.value = f; x.Q.value = q || 0.7; return x; }
  function gain(v) { var g = c.createGain(); g.gain.value = v; return g; }
  function kette() { var a = arguments, i; for (i = 0; i < a.length - 1; i++) { a[i].connect(a[i + 1]); } return a[a.length - 1]; }
  function quelle(b, schleife) { var s = c.createBufferSource(); s.buffer = b; s.loop = !!schleife; return s; }
  function ton(f, t0, d, v, ziel, typ) { var o = c.createOscillator(), g = gain(0); o.type = typ || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.006); g.gain.setValueAtTime(v, t0 + Math.max(0.007, d - 0.012)); g.gain.linearRampToValueAtTime(0, t0 + d); kette(o, g, ziel); o.start(t0); o.stop(t0 + d + 0.02); }
  T.bau = function (kontext) {     /* Raum: Lüftung, Geräte, fernes Summen */
    c = kontext; rausch = lauf(1, 0); raum = gain(0); raum.connect(c.destination); var br = lauf(7, 1), s = quelle(br, true), h = quelle(br, true), l = c.createOscillator(), lg = gain(0.05);
    kette(s, filter('lowpass', 420), gain(0.5), raum); s.start(); h.playbackRate.value = 1.7; kette(h, filter('bandpass', 1100, 0.6), gain(0.5), raum); h.start();
    [[60, 0.02], [120, 0.026], [240, 0.008], [3150, 0.0012]].forEach(function (x) { var o = c.createOscillator(); o.frequency.value = x[0]; kette(o, gain(x[1]), raum); o.start(); }); l.frequency.value = 0.07; kette(l, lg, raum.gain); l.start(); return raum;
  };
  T.funk = function (t0) {         /* Sprechfunk aus der Ferne: Kennton, unverständliches Murmeln, Kennton */
    var d = 1.6 + Math.random() * 2.2, s = quelle(rausch, true), f = filter('bandpass', 1250, 1.6), g = gain(0), t = t0 + 0.34, k; ton(2525, t0, 0.25, 0.03, raum);
    while (t < t0 + 0.34 + d) { k = 0.07 + Math.random() * 0.13; g.gain.setValueAtTime(0.004, t); g.gain.linearRampToValueAtTime(0.28 + Math.random() * 0.3, t + k * 0.4); g.gain.linearRampToValueAtTime(0.006, t + k); f.frequency.linearRampToValueAtTime(700 + Math.random() * 1300, t + k); t += k + (Math.random() < 0.18 ? 0.16 : 0.015); }
    g.gain.linearRampToValueAtTime(0, t + 0.02); kette(s, f, filter('highpass', 420), g, raum); s.start(t0 + 0.3); s.stop(t + 0.05); ton(2475, t + 0.1, 0.25, 0.03, raum);
  };
  T.geraet = function (t0) { var i, n = 2 + Math.floor(Math.random() * 4), f = 1400 + Math.random() * 900; for (i = 0; i < n; i++) { ton(f, t0 + i * 0.11, 0.045, 0.012, raum); } };
  T.schalter = function (t0, ziel) {  /* Leuchttaste: harter Anschlag, dumpfer Körper, Rücksprung */
    function knack(t, f, v, d) { var s = quelle(rausch), g = gain(0); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); kette(s, filter('bandpass', f, 1.1), g, ziel); s.start(t, Math.random() * 0.5, d + 0.02); }
    knack(t0, 2900, 0.5, 0.016); knack(t0 + 0.004, 1150, 0.42, 0.03); var o = c.createOscillator(), g = gain(0); o.frequency.setValueAtTime(210, t0); o.frequency.exponentialRampToValueAtTime(85, t0 + 0.05); g.gain.setValueAtTime(0.34, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.075); kette(o, g, ziel); o.start(t0); o.stop(t0 + 0.09); knack(t0 + 0.078, 3500, 0.22, 0.012); knack(t0 + 0.081, 1700, 0.13, 0.018);
  };
  function plan() { clearTimeout(uhr); uhr = setTimeout(function () { if (laeuft()) { if (Math.random() < 0.55) { T.funk(c.currentTime + 0.05); } else { T.geraet(c.currentTime + 0.05); } } plan(); }, 6000 + Math.random() * 11000); }
  function laeuft() { return an && c && c.state === 'running' && !document.hidden; }
  function starten() { if (!an) { return; } if (!c) { try { T.bau(new AC()); } catch (e) { an = false; return; } plan(); } if (c.state !== 'running' && c.resume) { c.resume(); } var t = c.currentTime; raum.gain.cancelScheduledValues(t); raum.gain.setValueAtTime(raum.gain.value, t); raum.gain.linearRampToValueAtTime(0.3, t + 2.5); }
  T.klick = function () { if (an && c && c.state === 'running') { T.schalter(c.currentTime + 0.002, c.destination); } };
  T.piep = function (i) { if (laeuft()) { ton(880 + i * 110, c.currentTime + 0.01, 0.07, 0.05, c.destination); } };
  T.fertig = function (u) { if (laeuft()) { var t = c.currentTime + 0.02; (u === 2 ? [784, 1047, 1568] : u ? [784, 784] : [392, 311]).forEach(function (f, i) { ton(f, t + i * 0.13, i === 2 ? 0.34 : 0.12, 0.06, c.destination, 'triangle'); }); } };
  /* Browser erlauben Ton erst nach der ersten Berührung */
  var erst = true; function beruehrt() { if (erst || (an && c && c.state !== 'running')) { erst = false; starten(); } }
  ['pointerup', 'touchend', 'keydown', 'click'].forEach(function (n) { window.addEventListener(n, beruehrt, true); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button,summary,a[href],select,label.ck'); if (b && !b.disabled && b !== k) { if (c && c.state !== 'running' && c.resume) { var p = c.resume(); if (p && p.then) { p.then(T.klick); return; } } T.klick(); } }, true);
  document.addEventListener('change', function (e) { if (/^(select|input)$/i.test(e.target.tagName) && /range|select-one|date/.test(e.target.type)) { T.klick(); } }, true);
  document.addEventListener('visibilitychange', function () { if (!c) { return; } if (document.hidden) { c.suspend(); } else if (an) { c.resume(); } });
  /* Ausgeschaltet bleibt ausgeschaltet: wandert wie der Ort in der Adresse mit */
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'), h, p; if (!a || an) { return; } h = a.getAttribute('href'); if (!/^(\/astro\/|\/milchstrassen-kalender|[a-z]+\.html)/.test(h) || /[#&]ton=0/.test(h)) { return; } p = h.split('#'); a.setAttribute('href', p[0] + '#' + (p[1] && p[1].indexOf('=') < 0 ? 'ton=0&' + p[1] : (p[1] ? p[1].replace(/(&werkzeuge)?$/, '&ton=0$1') : 'ton=0'))); }, true);
  var k = document.createElement('button'); k.type = 'button'; k.className = 'tonk'; function zeig() { k.setAttribute('aria-label', TX[an ? 0 : 1]); k.title = TX[an ? 0 : 1]; k.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z"/>' + (an ? '<path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>') + '</svg>'; k.classList.toggle('an', an); }
  k.addEventListener('click', function () { an = !an; if (an) { erst = false; starten(); T.klick(); } else if (c) { clearTimeout(uhr); T.schalter(c.currentTime, c.destination); raum.gain.cancelScheduledValues(c.currentTime); raum.gain.setTargetAtTime(0, c.currentTime, 0.12); } if (an) { plan(); } zeig(); }); zeig(); document.body.appendChild(k);
  starten();   /* spielt sofort, wo der Browser es erlaubt, sonst ab der ersten Berührung */
})();
