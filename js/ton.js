/* Klang im Astro-Bereich: Schalter-Klick bei jeder Taste, kein Hintergrundgeräusch.
   Er wird im Browser erzeugt (Web Audio), keine Aufnahmen, keine fremden Dateien, nichts wird gespeichert. */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, c = null, an = !/[#&]ton=0\b/.test(location.hash), rausch = null, TX = (window.SPRACHE && window.SPRACHE.ton) || { en: ['Turn key sound off', 'Turn key sound on'], sk: ['Vypnúť zvuk tlačidiel', 'Zapnúť zvuk tlačidiel'], it: ['Disattiva il suono dei tasti', 'Attiva il suono dei tasti'], es: ['Desactivar sonido de teclas', 'Activar sonido de teclas'], hr: ['Isključi zvuk tipki', 'Uključi zvuk tipki'], ru: ['Выключить звук кнопок', 'Включить звук кнопок'] }[(document.documentElement.lang || 'de').slice(0, 2)] || ['Tastenton ausschalten', 'Tastenton einschalten'], T = window.TON = { klick: function () { return; } };
  if (!AC) { return; }
  function lauf(sek) { var n = Math.floor(c.sampleRate * sek), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), i; for (i = 0; i < n; i++) { d[i] = Math.random() * 2 - 1; } return b; }
  function filter(typ, f, q) { var x = c.createBiquadFilter(); x.type = typ; x.frequency.value = f; x.Q.value = q || 0.7; return x; }
  function gain(v) { var g = c.createGain(); g.gain.value = v; return g; }
  function kette() { var a = arguments, i; for (i = 0; i < a.length - 1; i++) { a[i].connect(a[i + 1]); } return a[a.length - 1]; }
  function quelle(b) { var s = c.createBufferSource(); s.buffer = b; return s; }
  T.bau = function (kontext) { c = kontext; rausch = lauf(1); };
  T.schalter = function (t0, ziel) {  /* Leuchttaste: harter Anschlag, dumpfer Körper, Rücksprung */
    function knack(t, f, v, d) { var s = quelle(rausch), g = gain(0); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); kette(s, filter('bandpass', f, 1.1), g, ziel); s.start(t, Math.random() * 0.5, d + 0.02); }
    knack(t0, 2900, 0.5, 0.016); knack(t0 + 0.004, 1150, 0.42, 0.03); var o = c.createOscillator(), g = gain(0); o.frequency.setValueAtTime(210, t0); o.frequency.exponentialRampToValueAtTime(85, t0 + 0.05); g.gain.setValueAtTime(0.34, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.075); kette(o, g, ziel); o.start(t0); o.stop(t0 + 0.09); knack(t0 + 0.078, 3500, 0.22, 0.012); knack(t0 + 0.081, 1700, 0.13, 0.018);
  };
  function starten() { if (!an) { return; } if (!c) { try { T.bau(new AC()); } catch (e) { an = false; return; } } if (c.state !== 'running' && c.resume) { c.resume(); } }
  T.klick = function () { if (an && c && c.state === 'running') { T.schalter(c.currentTime + 0.002, c.destination); } };
  /* Browser erlauben Ton erst nach der ersten Berührung */
  var erst = true; function beruehrt() { if (erst || (an && c && c.state !== 'running')) { erst = false; starten(); } }
  ['pointerup', 'touchend', 'keydown', 'click'].forEach(function (n) { window.addEventListener(n, beruehrt, true); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button,summary,a[href],select,label.ck'); if (b && !b.disabled && b !== k) { if (c && c.state !== 'running' && c.resume) { var p = c.resume(); if (p && p.then) { p.then(T.klick); return; } } T.klick(); } }, true);
  document.addEventListener('change', function (e) { if (/^(select|input)$/i.test(e.target.tagName) && /range|select-one|date/.test(e.target.type)) { T.klick(); } }, true);
  document.addEventListener('visibilitychange', function () { if (!c) { return; } if (document.hidden) { c.suspend(); } else if (an) { c.resume(); } });
  /* Ausgeschaltet bleibt ausgeschaltet: wandert wie der Ort in der Adresse mit */
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'), h, p; if (!a || an) { return; } h = a.getAttribute('href'); if (!/^(\/([a-z]{2}\/)?astro\/|\/milchstrassen-kalender|[a-z]+\.html)/.test(h) || /[#&]ton=0/.test(h)) { return; } p = h.split('#'); a.setAttribute('href', p[0] + '#' + (p[1] && p[1].indexOf('=') < 0 ? 'ton=0&' + p[1] : (p[1] ? p[1].replace(/(&werkzeuge)?$/, '&ton=0$1') : 'ton=0'))); }, true);
  var k = document.createElement('button'); k.type = 'button'; k.className = 'tonk'; k.setAttribute('data-noi18n', ''); function zeig() { k.setAttribute('aria-label', TX[an ? 0 : 1]); k.title = TX[an ? 0 : 1]; k.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z"/>' + (an ? '<path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>') + '</svg>'; k.classList.toggle('an', an); }
  k.addEventListener('click', function () { an = !an; if (an) { erst = false; starten(); T.klick(); } else if (c) { T.schalter(c.currentTime, c.destination); } zeig(); }); zeig(); (document.querySelector('.as-nav') || document.body).appendChild(k);
})();
