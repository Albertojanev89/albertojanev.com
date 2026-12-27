/* Blendenring auf /astro/: bedienbarer Regler als feiner Messring. */
(function () {
  'use strict';
  var R = Math.PI / 180, nr = 0;
  function pt(m, w) { return [(100 + m * Math.sin(w * R)).toFixed(1), (100 - m * Math.cos(w * R)).toFixed(1)]; }
  function bogen(m, a, b) { var p = pt(m, a), q = pt(m, b); return 'M' + p + 'A' + m + ' ' + m + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + q; }
  function knopf() { var s = '', i; for (i = 0; i < 60; i++) { s += 'M' + pt(54, i * 6) + 'L' + pt(i % 5 ? 51 : 47, i * 6); } return '<circle cx="100" cy="100" r="57" class="k0"/><path d="' + s + '" class="k1"/><circle cx="100" cy="100" r="30" class="k2"/>'; }
  function verlauf(g) { return '<defs><linearGradient id="kn' + g + '"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#fbbf24"/></linearGradient></defs>'; }
  /* Drehregler zum Bedienen: ziehen, Mausrad oder Pfeiltasten; rastet auf jedem Wert ein */
  function wahl(zu, liste, i, name, text, cb) {
    var g = ++nr, e = document.createElement('div'), n = liste.length, von = null, start = 0, s = ''; e.className = 'dr dreh-r'; e.tabIndex = 0; e.setAttribute('role', 'slider'); e.setAttribute('aria-label', name); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', n - 1);
    function wi(k) { return n < 2 ? 0 : -135 + k / (n - 1) * 270; } liste.forEach(function (x, k) { s += 'M' + pt(80, wi(k)) + 'L' + pt(90, wi(k)); });
    e.innerHTML = '<svg viewBox="0 0 200 184" aria-hidden="true">' + verlauf(g) + '<path d="' + s + '" class="ti"/><path d="' + bogen(68, -135, 135) + '" class="r0"/><path d="' + bogen(68, -135, 135) + '" class="ra" pathLength="100" stroke="url(#kn' + g + ')"/>' + knopf(g) + '<g class="ze"><path d="M100 20V62" stroke="#f1f5f9" stroke-width="2"/><path d="M95 14h10l-5 9z" fill="#fbbf24"/></g></svg>'; zu.appendChild(e);
    function zeig() { e.querySelector('.ze').style.transform = 'rotate(' + wi(i) + 'deg)'; e.querySelector('.ra').setAttribute('stroke-dasharray', (n < 2 ? 0 : i / (n - 1) * 100) + ' 200'); e.setAttribute('aria-valuenow', i); e.setAttribute('aria-valuetext', text(liste[i])); }
    function auf(k) { k = Math.max(0, Math.min(n - 1, k)); if (k !== i) { i = k; zeig(); if (window.TON) { window.TON.klick(); } cb(liste[i]); } }
    function winkel(ev) { var b = e.getBoundingClientRect(); return Math.atan2(ev.clientX - b.left - b.width / 2, b.top + b.height * 0.54 - ev.clientY) / R; }
    e.addEventListener('pointerdown', function (ev) { von = winkel(ev); start = i; if (e.setPointerCapture) { e.setPointerCapture(ev.pointerId); } ev.preventDefault(); e.focus({ preventScroll: true }); });
    e.addEventListener('pointermove', function (ev) { if (von === null) { return; } var d = winkel(ev) - von; if (d > 180) { d -= 360; } if (d < -180) { d += 360; } auf(Math.round(start + d / 270 * (n - 1) * 1.15)); if (Math.abs(d) > 100) { von = winkel(ev); start = i; } });
    ['pointerup', 'pointercancel'].forEach(function (x) { e.addEventListener(x, function () { von = null; }); }); e.addEventListener('wheel', function (ev) { ev.preventDefault(); auf(i + (ev.deltaY > 0 ? 1 : -1)); }, { passive: false });
    e.addEventListener('keydown', function (ev) { var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (d) { ev.preventDefault(); auf(i + d); } }); zeig(); return { setz: function (k) { i = k; zeig(); } };
  }
  window.PULT = { wahl: wahl };
})();
