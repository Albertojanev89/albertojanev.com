/* Leitpult auf /astro/: Drehregler mit Leuchtskala und Zeigerinstrumente. Alle zeigen echte Werte des gewählten Ziels. */
(function () {
  'use strict';
  var R = Math.PI / 180, l = document.getElementById('p-l'), r = document.getElementById('p-r'), D = {}, nr = 0; if (!l) { return; }
  function pt(m, w) { return [(100 + m * Math.sin(w * R)).toFixed(1), (100 - m * Math.cos(w * R)).toFixed(1)]; }
  function bogen(m, a, b) { var p = pt(m, a), q = pt(m, b); return 'M' + p + 'A' + m + ' ' + m + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + q; }
  function knopf(g) {               /* geriffelter Drehknopf, r = 52 */
    var s = '', i; for (i = 0; i < 40; i++) { var a = pt(52, i * 9), b = pt(45, i * 9); s += 'M' + a + 'L' + b; }
    return '<circle cx="100" cy="106" r="54" fill="#000" opacity=".5"/><circle cx="100" cy="100" r="52" fill="url(#kn' + g + ')"/><path d="' + s + '" stroke="#0b0c0d" stroke-width="2.4"/><circle cx="100" cy="100" r="42" fill="url(#kc' + g + ')" stroke="#0b0c0d" stroke-width="1.5"/>';
  }
  function verlauf(g) { return '<defs><linearGradient id="kn' + g + '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6b6f74"/><stop offset=".5" stop-color="#303336"/><stop offset="1" stop-color="#141517"/></linearGradient><radialGradient id="kc' + g + '" cx=".42" cy=".3" r=".8"><stop stop-color="#5a5e63"/><stop offset=".5" stop-color="#2c2f32"/><stop offset="1" stop-color="#17181a"/></radialGradient></defs>'; }
  function regler(id, name, a, b, zahlen, zu) {
    var s = '', i, w, p, g = ++nr, e = document.createElement('div'); e.className = 'dr'; for (i = 0; i <= 36; i++) { w = -135 + i * 7.5; s += 'M' + pt(82, w) + 'L' + pt(i % 6 ? 87 : 91, w); }
    p = zahlen.map(function (z) { var w = -135 + (z[0] - a) / (b - a) * 270, q = pt(77 + 25, w); return '<text x="' + q[0] + '" y="' + (+q[1] + 4) + '">' + z[1] + '</text>'; }).join('');
    e.innerHTML = '<svg viewBox="-10 -8 220 200" role="img">' + verlauf(g) + '<path d="' + s + '" class="ti"/>' + p + '<path d="' + bogen(68, -135, 135) + '" class="r0"/><path d="' + bogen(68, -135, 135) + '" class="ra" pathLength="100" stroke-dasharray="0 200"/>' + knopf(g) + '<g class="ze"><path d="M100 51V80" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g></svg><b></b><span></span>';
    zu.appendChild(e); D[id] = { a: a, b: b, e: e, z: e.querySelector('.ze'), r: e.querySelector('.ra') }; e.lastChild.setAttribute('data-n', name);
  }
  function zeiger(id, zahlen, zonen, a, b, zu) {
    var s = '', i, w, g = ++nr, e = document.createElement('div'); e.className = 'zi'; for (i = 0; i <= 20; i++) { w = -50 + i * 5; var p = [100 + 78 * Math.sin(w * R), 118 - 78 * Math.cos(w * R)], q = [100 + (i % 5 ? 84 : 89) * Math.sin(w * R), 118 - (i % 5 ? 84 : 89) * Math.cos(w * R)]; s += 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
    function bo(x, y, f) { var u = (-50 + (x - a) / (b - a) * 100) * R, v = (-50 + (y - a) / (b - a) * 100) * R; return '<path d="M' + (100 + 73 * Math.sin(u)).toFixed(1) + ' ' + (118 - 73 * Math.cos(u)).toFixed(1) + 'A73 73 0 0 1 ' + (100 + 73 * Math.sin(v)).toFixed(1) + ' ' + (118 - 73 * Math.cos(v)).toFixed(1) + '" fill="none" stroke="' + f + '" stroke-width="5"/>'; }
    e.innerHTML = '<svg viewBox="0 0 200 150" role="img"><defs><radialGradient id="zi' + g + '" cx=".5" cy=".35" r=".8"><stop stop-color="#fff3df"/><stop offset=".6" stop-color="#ecd6b8"/><stop offset="1" stop-color="#b08d6c"/></radialGradient><clipPath id="zc' + g + '"><rect x="14" y="14" width="172" height="112" rx="16"/></clipPath></defs><rect x="4" y="4" width="192" height="142" rx="24" fill="#17181a" stroke="#4d5156" stroke-width="2"/><rect x="14" y="14" width="172" height="112" rx="16" fill="url(#zi' + g + ')"/><g clip-path="url(#zc' + g + ')">' + zonen.map(function (z) { return bo(z[0], z[1], z[2]); }).join('') + '<path d="' + s + '" stroke="#2a221a" stroke-width="1.6"/>' + zahlen.map(function (z) { var w = (-50 + (z - a) / (b - a) * 100) * R; return '<text x="' + (100 + 60 * Math.sin(w)).toFixed(1) + '" y="' + (122 - 60 * Math.cos(w)).toFixed(1) + '">' + String(z).replace('-', '−') + '</text>'; }).join('') + '<g class="ze"><path d="M100 118V32" stroke="#b3200c" stroke-width="2.6"/></g><circle cx="100" cy="122" r="15" fill="#17181a"/></g></svg><b></b><span></span>';
    zu.appendChild(e); D[id] = { a: a, b: b, e: e, z: e.querySelector('.ze'), g: 1 };
  }
  var dl = document.createElement('div'), dr = document.createElement('div'), z = document.createElement('div'); dl.className = dr.className = 'drs'; z.className = 'drs'; l.insertBefore(dl, l.firstChild); r.appendChild(dr); r.appendChild(z);
  regler('ra', '', 0, 24, [[0, '0'], [6, '6'], [12, '12'], [18, '18'], [24, '24']], dl); regler('de', '', -90, 90, [[-90, '−90'], [-45, '−45'], [0, '0'], [45, '45'], [90, '90']], dl);
  regler('h', '', -90, 90, [[-90, '−90'], [-45, '−45'], [0, '0'], [45, '45'], [90, '90']], dr); regler('az', '', 0, 360, [[0, 'N'], [90, 'O'], [180, 'S'], [270, 'W'], [360, 'N']], dr);
  zeiger('mond', [0, 25, 50, 75, 100], [[0, 25, '#3f8f6a'], [25, 60, '#c98a2c'], [60, 100, '#b3402a']], 0, 100, z); zeiger('sonne', [-60, -30, 0, 30, 60], [[-60, -18, '#3f8f6a'], [-18, 0, '#c98a2c'], [0, 60, '#b3402a']], -60, 60, z);
  function setz(id, wert, text, name) {
    var d = D[id], p = Math.max(0, Math.min(1, (wert - d.a) / (d.b - d.a))); d.z.style.transform = 'rotate(' + (d.g ? -50 + p * 100 : -135 + p * 270).toFixed(2) + 'deg)'; if (d.r) { d.r.setAttribute('stroke-dasharray', (p * 100).toFixed(2) + ' 200'); }
    d.e.children[1].textContent = text; d.e.children[2].textContent = name; d.e.firstChild.setAttribute('aria-label', name + ': ' + text);
  }
  /* Drehregler zum Bedienen: ziehen, Mausrad oder Pfeiltasten; rastet auf jedem Wert ein */
  function wahl(zu, liste, i, name, text, cb) {
    var g = ++nr, e = document.createElement('div'), n = liste.length, von = null, start = 0, s = ''; e.className = 'dr dreh-r'; e.tabIndex = 0; e.setAttribute('role', 'slider'); e.setAttribute('aria-label', name); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', n - 1);
    function wi(k) { return n < 2 ? 0 : -135 + k / (n - 1) * 270; } liste.forEach(function (x, k) { s += 'M' + pt(80, wi(k)) + 'L' + pt(90, wi(k)); });
    e.innerHTML = '<svg viewBox="0 0 200 184" aria-hidden="true">' + verlauf(g) + '<path d="' + s + '" class="ti"/><path d="' + bogen(68, -135, 135) + '" class="r0"/><path d="' + bogen(68, -135, 135) + '" class="ra" pathLength="100"/>' + knopf(g) + '<g class="ze"><path d="M100 51V80" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g></svg>'; zu.appendChild(e);
    function zeig() { e.querySelector('.ze').style.transform = 'rotate(' + wi(i) + 'deg)'; e.querySelector('.ra').setAttribute('stroke-dasharray', (n < 2 ? 0 : i / (n - 1) * 100) + ' 200'); e.setAttribute('aria-valuenow', i); e.setAttribute('aria-valuetext', text(liste[i])); }
    function auf(k) { k = Math.max(0, Math.min(n - 1, k)); if (k !== i) { i = k; zeig(); if (window.TON) { window.TON.klick(); } cb(liste[i]); } }
    function winkel(ev) { var b = e.getBoundingClientRect(); return Math.atan2(ev.clientX - b.left - b.width / 2, b.top + b.height * 0.54 - ev.clientY) / R; }
    e.addEventListener('pointerdown', function (ev) { von = winkel(ev); start = i; if (e.setPointerCapture) { e.setPointerCapture(ev.pointerId); } ev.preventDefault(); e.focus({ preventScroll: true }); });
    e.addEventListener('pointermove', function (ev) { if (von === null) { return; } var d = winkel(ev) - von; if (d > 180) { d -= 360; } if (d < -180) { d += 360; } auf(Math.round(start + d / 270 * (n - 1) * 1.15)); if (Math.abs(d) > 100) { von = winkel(ev); start = i; } });
    ['pointerup', 'pointercancel'].forEach(function (x) { e.addEventListener(x, function () { von = null; }); }); e.addEventListener('wheel', function (ev) { ev.preventDefault(); auf(i + (ev.deltaY > 0 ? 1 : -1)); }, { passive: false });
    e.addEventListener('keydown', function (ev) { var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (d) { ev.preventDefault(); auf(i + d); } }); zeig(); return { setz: function (k) { i = k; zeig(); } };
  }
  window.PULT = { setz: setz, wahl: wahl };
})();
