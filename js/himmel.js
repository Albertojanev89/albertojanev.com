/* Observatorium: gemeinsame Rechnung und Himmelsansicht für /astro/. Rechnet alles im Browser, ohne fremde Dienste.
   Nur wetter() ruft nach Zustimmung api.met.no und api.brightsky.dev auf.
   Sonne/Mond nach Meeus (gekürzt), Planeten mit den Bahnelementen der JPL-Näherung (Standish, 1800–2050). */
(function () {
  'use strict';
  var R = Math.PI / 180, sin = Math.sin, cos = Math.cos, H = window.HIMMEL = {};
  function mod(a, b) { return ((a % b) + b) % b; }
  function vec(ra, de) { return [cos(de) * cos(ra), cos(de) * sin(ra), sin(de)]; }
  function mal(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
  function mm(a, b) { var o = [], i, j; for (i = 0; i < 3; i++) { for (j = 0; j < 3; j++) { o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]); } } return o; }
  function tr(m) { return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; }
  function norm(v) { var n = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return [v[0] / n, v[1] / n, v[2] / n]; }
  function asin(x) { return Math.asin(Math.max(-1, Math.min(1, x))) / R; }
  function tt(ms) { return (ms / 86400000 + 2440587.5 + 0.0008 - 2451545) / 36525; }
  function jd(ms) { return ms / 86400000 + 2440587.5; }
  function eps(T) { return (23.4393 - 0.0130 * T) * R; }
  function ekl(l, b, T) { var e = eps(T), x = cos(b) * cos(l), y = cos(b) * sin(l), z = sin(b); return [x, y * cos(e) - z * sin(e), y * sin(e) + z * cos(e)]; }
  function sonneLon(T) { var M = (357.5291 + 35999.0503 * T) * R; return (280.4665 + 36000.7698 * T + (1.9146 - 0.0048 * T) * sin(M) + 0.02 * sin(2 * M) - 0.0057) * R; }
  function mondEkl(T) {
    var L = 218.3165 + 481267.8813 * T, D = (297.8502 + 445267.1115 * T) * R, M = (357.5291 + 35999.0503 * T) * R, m = (134.9634 + 477198.8676 * T) * R, F = (93.2721 + 483202.0175 * T) * R;
    var l = L + 6.2888 * sin(m) + 1.274 * sin(2 * D - m) + 0.6583 * sin(2 * D) + 0.2136 * sin(2 * m) - 0.1851 * sin(M) - 0.1143 * sin(2 * F) +
      0.0588 * sin(2 * D - 2 * m) + 0.0572 * sin(2 * D - M - m) + 0.0533 * sin(2 * D + m) + 0.0458 * sin(2 * D - M) - 0.0409 * sin(M - m) - 0.0347 * sin(D) - 0.0304 * sin(M + m) + 0.0153 * sin(2 * D - 2 * F);
    var b = 5.1281 * sin(F) + 0.2806 * sin(m + F) + 0.2777 * sin(m - F) + 0.1732 * sin(2 * D - F) + 0.0554 * sin(2 * D - m + F) + 0.0463 * sin(2 * D - m - F) + 0.0326 * sin(2 * D + F) + 0.0172 * sin(2 * m + F);
    return { l: l * R, b: b * R, r: 385001 - 20905 * cos(m) - 3699 * cos(2 * D - m) - 2956 * cos(2 * D) - 570 * cos(2 * m) };
  }
  function phase(ms) { var T = tt(ms), m = mondEkl(T), d = mod((m.l - sonneLon(T)) / R, 360); return { d: d, k: (1 - cos(m.b) * cos(d * R)) / 2, r: m.r }; }
  function lst(ms, lon) { return mod(280.46062 + 360.98564736629 * (jd(ms) - 2451545) + lon, 360) * R; }
  function praez(T) {
    var q = R / 3600, z = (2306.2181 * T + 0.30188 * T * T) * q, y = (2306.2181 * T + 1.09468 * T * T) * q, t = (2004.3109 * T - 0.42665 * T * T) * q,
      a = cos(z), b = sin(z), c = cos(y), d = sin(y), e = cos(t), f = sin(t);
    return [c * e * a - d * b, -c * e * b - d * a, -c * f, d * e * a + c * b, -d * e * b + c * a, -d * f, f * a, -f * b, e];
  }
  /* Matrix: Äquator des Datums -> Ost, Nord, Oben */
  function horizont(ms, ort) { var t = lst(ms, ort.lon), c = cos(t), s = sin(t), a = sin(ort.lat * R), b = cos(ort.lat * R); return [-s, c, 0, -a * c, -a * s, b, b * c, b * s, a]; }
  function hoehe(u) { return asin(u[2]); }
  function azimut(u) { return mod(Math.atan2(u[0], u[1]) / R, 360); }
  var GAL = [-0.0548755604, -0.8734370902, -0.4838350155, 0.4941094279, -0.4448296300, 0.7469822445, -0.8676661490, -0.1980763734, 0.4559837762];
  var GC = vec(266.4167 * R, -29.0078 * R);
  /* a, e, i, L, Länge des Perihels, Knoten und Änderung je Jahrhundert */
  var EL = [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
    [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
    [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
    [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
    [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]];
  function bahn(i, T) {
    var q = EL[i], a = q[0] + q[6] * T, e = q[1] + q[7] * T, I = (q[2] + q[8] * T) * R, L = q[3] + q[9] * T, w = q[4] + q[10] * T, O = q[5] + q[11] * T, M = (mod(L - w + 180, 360) - 180) * R, E = M + e * sin(M), k, x, y;
    for (k = 0; k < 8; k++) { E -= (E - e * sin(E) - M) / (1 - e * cos(E)); }
    x = a * (cos(E) - e); y = a * Math.sqrt(1 - e * e) * sin(E); w = (w - O) * R; O *= R;
    return [(cos(w) * cos(O) - sin(w) * sin(O) * cos(I)) * x + (-sin(w) * cos(O) - cos(w) * sin(O) * cos(I)) * y, (cos(w) * sin(O) + sin(w) * cos(O) * cos(I)) * x + (-sin(w) * sin(O) + cos(w) * cos(O) * cos(I)) * y, sin(w) * sin(I) * x + cos(w) * sin(I) * y];
  }
  var PN = ['Merkur', 'Venus', '', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptun'], PG = [6.74, 16.92, 0, 9.36, 196.94, 165.6, 70.5, 68.3], PF = ['#c9b8a3', '#fff3d6', '', '#ff9a6b', '#ffe0b5', '#f0d9a0', '#a8e6ee', '#8fb4ff'];
  function lang(v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
  function planet(i, T) {          /* v: Richtung J2000 (Äquator) */
    var e = bahn(2, T), p = bahn(i, T), g = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], d = lang(g); p = bahn(i, T - d * 0.0057755 / 36525); g = [p[0] - e[0], p[1] - e[1], p[2] - e[2]]; d = lang(g);
    var r = lang(p), s = lang(e), ph = Math.acos(Math.max(-1, Math.min(1, (r * r + d * d - s * s) / (2 * r * d)))) / R, x = 5 * Math.log(r * d) / Math.LN10, m, B, la, be, c = cos(23.43928 * R), n = sin(23.43928 * R);
    if (i === 5) { la = Math.atan2(g[1], g[0]); be = Math.asin(g[2] / d); B = Math.abs(sin(28.06 * R) * cos(be) * sin(la - 169.51 * R) - cos(28.06 * R) * sin(be)); }
    m = i === 0 ? -0.42 + x + 0.038 * ph - 0.000273 * ph * ph + 0.000002 * ph * ph * ph : i === 1 ? -4.4 + x + 0.0009 * ph + 0.000239 * ph * ph - 0.00000065 * ph * ph * ph : i === 3 ? -1.52 + x + 0.016 * ph : i === 4 ? -9.4 + x + 0.005 * ph : i === 5 ? -8.88 + x + 0.044 * ph * 0.9 - 2.6 * B + 1.25 * B * B : i === 6 ? -7.19 + x : -6.87 + x;
    var se = Math.acos(Math.max(-1, Math.min(1, (s * s + d * d - r * r) / (2 * s * d)))) / R;
    return { n: PN[i], i: i, v: norm([g[0], g[1] * c - g[2] * n, g[1] * n + g[2] * c]), d: d, r: r, m: m, gr: PG[i] / d, k: (1 + cos(ph * R)) / 2, f: PF[i], ring: B === undefined ? null : Math.asin(B) / R, el: se };
  }
  H.PLAN = [0, 1, 3, 4, 5, 6, 7];
  function sternbild(v) { return H.bildVon ? H.bildVon(v) : ''; }

  /* ---------- Stand des Himmels für einen Augenblick ---------- */
  function sonneU(ms, h) { var T = tt(ms); return mal(h, ekl(sonneLon(T), 0, T)); }
  function mondU(ms, h) { var T = tt(ms), m = mondEkl(T), e = mal(h, ekl(m.l, m.b, T)); e[2] -= 6378.14 / m.r; return norm(e); }
  H.wo = function (was, ms, ort) {  /* Richtung am Horizont: 'sonne', 'mond', Planetennummer oder J2000-Vektor */
    var h = horizont(ms, ort); if (was === 'sonne') { return sonneU(ms, h); } if (was === 'mond') { return mondU(ms, h); }
    var T = tt(ms); return mal(h, mal(praez(T), typeof was === 'number' ? planet(was, T).v : was));
  };
  H.vonDatum = function (v, ms, ort) { return mal(horizont(ms, ort), v); };
  H.hoch = function (was, ms, ort) { return hoehe(H.wo(was, ms, ort)); };
  /* nächste Über-/Unterschreitung von h0 zwischen a und b: [Zeit, steigt] */
  H.kreuzungen = function (was, a, b, ort, h0) {
    var o = [], st = 600000, t, x = H.hoch(was, a, ort) - h0, y, p, q, k, m; for (t = a; t < b; t += st) { y = H.hoch(was, t + st, ort) - h0; if ((x < 0) !== (y < 0)) { p = t; q = t + st; for (k = 0; k < 14; k++) { m = (p + q) / 2; if ((H.hoch(was, m, ort) - h0 < 0) === (x < 0)) { p = m; } else { q = m; } } o.push([q, x < 0]); } x = y; }
    return o;
  };
  H.gipfel = function (was, a, b, ort) { var t, w = -99, z = a, x, k, s = 600000; for (t = a; t <= b; t += s) { x = H.hoch(was, t, ort); if (x > w) { w = x; z = t; } } for (k = 0; k < 9; k++) { s /= 2; [z - s, z + s].forEach(function (u) { x = H.hoch(was, u, ort); if (x > w) { w = x; z = u; } }); } return { t: z, h: w }; };
  H.H0 = function (was) { return was === 'sonne' ? -0.833 : was === 'mond' ? -0.833 : -0.567; };
  H.luftmasse = function (a) { return a <= 0 ? null : 1 / (sin(a * R) + 0.50572 * Math.pow(a + 6.07995, -1.6364)); };

  /* ---------- Zeit und Ort ---------- */
  var ZF = {}, MON = H.MON = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], TAG = H.TAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  function teile(ms, z) {          /* Ortszeit als UTC-Zahl */
    if (!ZF[z]) { ZF[z] = new Intl.DateTimeFormat('en-US', { timeZone: z || undefined, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); }
    var o = {}; ZF[z].formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = +p.value; }); return Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute, o.second);
  }
  function zz(n) { return (n < 10 ? '0' : '') + n; }
  H.dort = function (ms, z) { return new Date(teile(ms, z)); };
  H.uhr = function (ms, z, sek) { var d = z === 'UTC' ? new Date(ms) : H.dort(ms, z); return zz(d.getUTCHours()) + ':' + zz(d.getUTCMinutes()) + (sek ? ':' + zz(d.getUTCSeconds()) : ''); };
  H.tag = function (ms, z) { var d = H.dort(ms, z); return d.getUTCDate() + '. ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  H.iso = function (ms, z) { var d = H.dort(ms, z); return d.getUTCFullYear() + '-' + zz(d.getUTCMonth() + 1) + '-' + zz(d.getUTCDate()); };
  H.vonOrtszeit = function (y, m, d, h, mi, z) { var b = Date.UTC(y, m, d, h, mi), t = b - (teile(b, z) - b); return b - (teile(t, z) - t); };
  H.zahl = function (x, n) { return (x < 0 && +x.toFixed(n) !== 0 ? '−' : '') + Math.abs(x).toFixed(n).replace('.', ','); };
  H.richtung = function (a) { return ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(a / 22.5) % 16]; };
  H.hms = function (g) { var s = Math.round(mod(g, 360) / 15 * 3600) % 86400; return zz(Math.floor(s / 3600)) + 'h ' + zz(Math.floor(s / 60) % 60) + 'm ' + zz(s % 60) + 's'; };
  H.gms = function (g) { var m = Math.round(Math.abs(g) * 60); return (g < 0 ? '−' : '+') + zz(Math.floor(m / 60)) + '° ' + zz(m % 60) + '′'; };
  H.phName = function (p) { var k = p.d; return k < 6 || k > 354 ? 'Neumond' : Math.abs(k - 180) < 6 ? 'Vollmond' : k < 84 ? 'Zunehmende Sichel' : k < 96 ? 'Zunehmender Halbmond' : k < 180 ? 'Zunehmender Mond' : k < 264 ? 'Abnehmender Mond' : k < 276 ? 'Abnehmender Halbmond' : 'Abnehmende Sichel'; };
  H.naechstePhase = function (ms, w) { var f = function (t) { return mod(phase(t).d - w + 180, 360) - 180; }, a = ms, b, k, q; for (; a < ms + 31 * 86400000; a += 43200000) { b = a + 43200000; if (f(a) < 0 && f(b) >= 0 && f(b) < 90) { for (k = 0; k < 16; k++) { q = (a + b) / 2; if (f(q) < 0) { a = q; } else { b = q; } } return b; } } return null; };
  H.START = { name: 'Schärding', land: 'Oberösterreich, Österreich', lat: 48.46, lon: 13.43, tz: 'Europe/Vienna' };
  /* Ort und Zeit wandern in der Adresse mit (#o=…&t=…), nichts wird am Gerät gespeichert */
  H.lesen = function () {
    var o = {}, h = {}; location.hash.slice(1).split('&').forEach(function (x) { x = x.split('='); if (x[1]) { try { h[x[0]] = decodeURIComponent(x[1]); } catch (e) { h[x[0]] = ''; } } });
    var a = (h.o || '').split('~'); if (a.length === 4 && isFinite(a[0]) && isFinite(a[1]) && a[0] !== '' && Math.abs(a[0]) <= 90 && Math.abs(a[1]) <= 180) { try { teile(0, a[2]); o.ort = { lat: +a[0], lon: +a[1], tz: a[2], name: a[3].slice(0, 60), land: '' }; } catch (e) { o.ort = null; } }
    if (/^\d{4}-\d\d-\d\d$/.test(h.d || '')) { o.d = h.d; } o.z = h.z || ''; if (/^\d{7,9}$/.test(h.t || '')) { o.t = h.t * 60000; } return o;
  };
  H.adresse = function (ort, mehr) { return '#o=' + encodeURIComponent([ort.lat, ort.lon, ort.tz, ort.name].join('~')) + (mehr || ''); };
  H.schreiben = function (ort, mehr) {
    var h = H.adresse(ort, mehr); try { history.replaceState(null, '', h); } catch (e) { return; }
    [].forEach.call(document.querySelectorAll('.as-nav a, a[data-ort]'), function (a) { var p = a.getAttribute('href').split('#'); if (/^\/astro\/|^\/milchstrassen-kalender|^[\w-]+\.html/.test(p[0]) && p[1] !== 'labor') { a.setAttribute('href', p[0] + H.adresse(ort) + (/werkzeuge$/.test(p[1] || '') ? '&werkzeuge' : '')); } });
    window.dispatchEvent(new Event('stelluxia-ort'));
  };

  /* ---------- Ortswahl ---------- */
  var liste = null, zonen = [], warten = [];
  function rein(s) { return s.toLowerCase().replace(/ß/g, 'ss').replace(/[-–]/g, ' ').replace(/['’ʻ]/g, '').replace(/(^|\s)st\.?\s/g, '$1sankt '); }
  function ohne(s) { return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
  function falt(s) { return ohne(rein(s)); }
  function falt2(s) { return ohne(rein(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')); }
  function laden(cb) {
    if (liste) { cb(true); return; } warten.push(cb); if (warten.length > 1) { return; }
    var s = document.createElement('script'); s.src = document.querySelector('[data-orte]').getAttribute('data-orte');
    s.onload = function () {
      liste = window.ORTE.split('\n').map(function (z) { var a = z.split('|'); return { name: a[0], land: a[1], lat: +a[2], lon: +a[3], tz: window.ORTE_TZ[a[4]], f: falt(a[0]), f2: a[5] ? falt(a[5]) : '', f3: falt2(a[0]) }; });
      zonen = window.ORTE_ZP.split(';').map(function (z) { var a = z.split(','); return { lat: +a[0], lon: +a[1], tz: window.ORTE_TZ[a[2]] }; }); var w = warten; warten = []; w.forEach(function (f) { f(true); });
    };
    s.onerror = function () { var w = warten; warten = []; w.forEach(function (f) { f(false); }); }; document.head.appendChild(s);
  }
  function koord(s) {
    if (!/^[\d\s.,;°'′’"″”\-NSOEW]+$/i.test(s) || !/\d/.test(s)) { return null; }
    s = s.indexOf('.') >= 0 ? s.replace(/,/g, ' ') : s.replace(/,(?=\s)/g, ' ').replace(/,/g, '.');
    var re = /(-?\d+(?:\.\d+)?)\s*°?\s*(?:(\d+(?:\.\d+)?)\s*['′’])?\s*(?:(\d+(?:\.\d+)?)\s*["″”])?\s*([NSOEW])?/gi, m, w = [];
    while ((m = re.exec(s))) { var x = Math.abs(+m[1]) + (+m[2] || 0) / 60 + (+m[3] || 0) / 3600, h = (m[4] || '').toUpperCase(); if (m[1].charAt(0) === '-' || h === 'S' || h === 'W') { x = -x; } w.push([x, h]); }
    if (w.length !== 2) { return null; } if (/[OEW]/.test(w[0][1]) && /[NS]/.test(w[1][1])) { w.reverse(); }
    return Math.abs(w[0][0]) <= 90 && Math.abs(w[1][0]) <= 180 ? { lat: w[0][0], lon: w[1][0] } : null;
  }
  function nahe(a, b, l) { var best = null, w = 1e9; l.forEach(function (o) { var x = mod(o.lon - b + 180, 360) - 180, y = o.lat - a; x *= cos(a * R); var q = x * x + y * y; if (q < w) { w = q; best = o; } }); return best; }
  /* Ortsangaben in der gewählten Sprache, wo js/uebersetzen.js nicht läuft (/astro/) */
  var OL = null;
  function ot(s) {
    var P = window.SPRACHE, D = P && P.seite, LG = P && P.lang, m, k; if (!D || !LG || LG === 'de' || window.UEBERSETZEN || !s) { return s; }
    if (!OL) { OL = {}; try { var d = new Intl.DisplayNames(['de'], { type: 'region', fallback: 'none' }), z = new Intl.DisplayNames([LG], { type: 'region', fallback: 'none' }), i, c, n; for (i = 0; i < 676; i++) { c = String.fromCharCode(65 + Math.floor(i / 26), 65 + i % 26); n = d.of(c); if (n && z.of(c)) { OL[n] = OL[n] || z.of(c); } } } catch (e) { OL = {}; } }
    if (D[s]) { return D[s]; } if (OL[s]) { return OL[s]; }
    if ((m = /^(bei|nahe|Koordinaten) (.+)$/.exec(s)) && D[m[1] + ' {a}']) { return D[m[1] + ' {a}'].replace('{a}', m[2]); }
    k = s.lastIndexOf(', '); return k > 0 ? ot(s.slice(0, k)) + ', ' + ot(s.slice(k + 2)) : s;
  }
  function hr(c) { var P = window.SPRACHE, X = P && !window.UEBERSETZEN && { en: 'NESW', sk: 'SVJZ', it: 'NESO', es: 'NESO', hr: 'SIJZ', ru: ['с. ш.', 'в. д.', 'ю. ш.', 'з. д.'] }[P.lang]; return X ? X['NOSW'.indexOf(c)] : c; }
  H.ortswahl = function (ort, cb) {
    var feld = document.getElementById('o-ort'), box = document.getElementById('o-liste'), info = document.getElementById('o-info'), treffer = [], aktiv = -1, jetzt = ort;
    function meldung(t) { window.KEINORT = /^Kein Ort/.test(t); info.textContent = t; }
    function gz(x, n) { var q = H.zahl(x, n); return window.SPRACHE && window.SPRACHE.lang === 'en' && !window.UEBERSETZEN ? q.replace(',', '.') : q; }
    function zeig(o) { meldung((o.land ? ot(o.land) + ', ' : '') + gz(Math.abs(o.lat), 2) + '° ' + hr(o.lat < 0 ? 'S' : 'N') + ', ' + gz(Math.abs(o.lon), 2) + '° ' + hr(o.lon < 0 ? 'W' : 'O')); }
    function zu() { box.hidden = true; aktiv = -1; feld.setAttribute('aria-expanded', 'false'); feld.removeAttribute('aria-activedescendant'); }
    function setze(o) { jetzt = o; feld.value = o.name; zu(); zeig(o); cb(o); }
    function eigene() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || jetzt.tz; } catch (e) { return jetzt.tz; } }
    function ausKoord(k, name) { laden(function (ok) { if (!ok) { setze({ name: ot(name || 'Koordinaten'), land: 'Uhrzeiten in deiner Zeitzone', lat: k.lat, lon: k.lon, tz: eigene() }); return; } var o = nahe(k.lat, k.lon, liste); setze({ name: ot(name || 'bei ' + o.name), land: name ? 'nahe ' + o.name : o.land, lat: k.lat, lon: k.lon, tz: name ? eigene() : nahe(k.lat, k.lon, liste.concat(zonen)).tz }); }); }
    function nimm(i) { var o = treffer[i]; if (o) { if (o.k) { ausKoord(o.k); } else { setze({ name: o.name, land: o.land, lat: o.lat, lon: o.lon, tz: o.tz }); } } }
    function suche() {
      var s = feld.value, k = koord(s); if (!k && window.STANDORT && window.STANDORT.suchen) { laden(function () { window.STANDORT.suchen(s, function (l, fertig) { if (feld.value !== s) { return; } treffer = l; malen(fertig && s.trim().length > 1); }); }); return; } laden(function (da) {
        if (feld.value !== s) { return; } if (!da && !k) { meldung('Die Ortsliste lädt gerade nicht. Koordinaten gehen auch, zum Beispiel 48,46 13,43.'); return; }
        var f = falt(s.trim()), ex = [], an = [], mi = []; treffer = [];
        if (k) { treffer = [{ name: 'Koordinaten ' + s.trim(), land: da ? 'nahe ' + nahe(k.lat, k.lon, liste).name : '', k: k }]; } else if (f.length > 1) { liste.forEach(function (o) { if (o.f === f || o.f2 === f || o.f3 === f) { ex.push(o); } else if (o.f.indexOf(f) === 0 || o.f3.indexOf(f) === 0 || (o.f2 && o.f2.indexOf(f) === 0)) { an.push(o); } else if (o.f.indexOf(' ' + f) > 0) { mi.push(o); } }); treffer = ex.concat(an, mi).slice(0, 7); }
        malen(f.length > 1);
      });
    }
    function malen(leer) {
        box.textContent = ''; aktiv = -1; treffer.forEach(function (o, i) { var li = document.createElement('li'), g = document.createElement('span'); li.id = 'ol' + i; li.setAttribute('role', 'option'); li.setAttribute('data-i', i); li.textContent = o.k ? ot(o.name) : o.name; g.textContent = ot(o.land); li.appendChild(g); box.appendChild(li); });
        if (!treffer.length && leer) { meldung('Kein Ort gefunden. Nimm die nächste größere Stadt oder gib Koordinaten ein, zum Beispiel 48,46 13,43.'); } else { zeig(jetzt); }
        box.hidden = !treffer.length; feld.setAttribute('aria-expanded', String(!!treffer.length));
    }
    feld.value = ort.name; zeig(ort); if (window.STANDORT) { window.STANDORT.setzen = setze; } else { H._setze = setze; }
    feld.addEventListener('focus', function () { feld.select(); laden(function () {}); }); feld.addEventListener('input', suche);
    feld.addEventListener('blur', function () { setTimeout(function () { zu(); feld.value = jetzt.name; if (window.KEINORT) { zeig(jetzt); } }, 180); });
    feld.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { zu(); } else if (e.key === 'ArrowDown' && box.hidden) { suche(); } else if (e.key === 'Enter') { e.preventDefault(); if (!box.hidden) { nimm(Math.max(0, aktiv)); } } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !box.hidden) {
        e.preventDefault(); aktiv = mod(aktiv + (e.key === 'ArrowDown' ? 1 : -1), treffer.length); [].forEach.call(box.children, function (li, i) { li.setAttribute('aria-selected', String(i === aktiv)); }); feld.setAttribute('aria-activedescendant', 'ol' + aktiv);
      }
    });
    box.addEventListener('mousedown', function (e) { e.preventDefault(); }); box.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) { nimm(+li.getAttribute('data-i')); feld.blur(); } });
    document.getElementById('o-gps').addEventListener('click', function () {
      if (!navigator.geolocation) { meldung('Dein Browser kann den Standort nicht bestimmen. Bitte Ort eintippen.'); return; } meldung('Standort wird bestimmt …');
      navigator.geolocation.getCurrentPosition(function (p) { ausKoord({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }, 'Mein Standort'); }, function () { meldung('Standort nicht freigegeben. Bitte Ort eintippen.'); }, { timeout: 15000, maximumAge: 600000 });
    });
  };

  /* ---------- Himmelsansicht: Milchstraße (WebGL) und Sterne, Bilder, Objekte (2D) ---------- */
  var KAT = null, FARBE = ['#9db8ff', '#b4c8ff', '#d3dfff', '#f4f6ff', '#fff6e6', '#ffe6c0', '#ffd09a', '#ffb67c'];
  H.TYP = { HII: ['Emissionsnebel', '#ff8c86'], RN: ['Reflexionsnebel', '#8fc1ff'], DN: ['Dunkelnebel', '#a9b4c0'], PN: ['Planetarischer Nebel', '#7fe8d0'], SNR: ['Supernova-Überrest', '#ffb071'], OC: ['Offener Sternhaufen', '#ffe37a'], GC: ['Kugelsternhaufen', '#ffc24d'], GX: ['Galaxie', '#d9b3ff'], GCL: ['Galaxienhaufen', '#c49bf0'], AST: ['Sternmuster', '#b8c6d6'], DS: ['Doppelstern', '#b8c6d6'] };
  function katalog() {
    if (KAT) { return KAT; } var K = window.KATALOG, C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', w = {}, i, s = K.sterne, st = [];
    for (i = 0; i < 64; i++) { w[C.charAt(i)] = i; } function z(k, n) { var v = 0; while (n--) { v = v * 64 + w[s.charAt(k++)]; } return v; }
    for (i = 0; i < s.length; i += 8) { st.push([vec(z(i, 3) / 262143 * 2 * Math.PI, (z(i + 3, 3) / 262143 * 180 - 90) * R), z(i + 6, 1) * 8 / 63 - 1.5, Math.min(7, Math.floor(z(i + 7, 1) / 6.2))]); }
    function lin(l) { return l.map(function (p) { var o = [], j, k, a, b, n; for (j = 0; j < p.length; j += 2) { o.push(vec(p[j] * R, p[j + 1] * R)); } return o; }); }
    return (KAT = { sterne: st, namen: K.namen.map(function (n) { return { v: vec(n[0] * R, n[1] * R), m: n[2], n: n[3], b: n[4], c: n[5] }; }), bilder: K.bilder.map(function (b) { return { id: b[0], n: b[1], la: b[2], v: vec(b[3] * R, b[4] * R), l: lin(b[5]), g: b[6] }; }), muster: K.muster.map(function (m) { var l = lin(m[1]), s = [0, 0, 0]; l.forEach(function (p) { p.forEach(function (q) { s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; }); }); return { n: m[0], l: l, v: norm(s) }; }) });
  }
  H.katalog = katalog;
  H.objekte = function () { var O = window.OBJEKTE; if (!O || H._ob) { return H._ob || []; } return (H._ob = O.map(function (a, i) { var o = {}; window.OBJFELD.forEach(function (f, k) { o[f] = a[k]; }); o.v = vec(o.ra * R, o.de * R); o.nr = i; return o; })); };
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = '#extension GL_OES_standard_derivatives : enable\nprecision highp float;uniform vec2 res;uniform vec4 V;uniform mat3 M;uniform mat3 F;uniform int mo;uniform sampler2D tx;uniform vec3 su;uniform float hs;uniform float ml;uniform float he;' +
    'const float P=3.14159265;void main(){vec2 q=vec2(gl_FragCoord.x-res.x*.5,gl_FragCoord.y-res.y*.5);vec3 u;float a=1.,al=1.;' +
    'if(mo==0){float r=length(q)/V.z;a=1.-smoothstep(1.-1.5/V.z,1.,r);r=min(r,1.);float z=r*P*.5;vec2 d=q/max(length(q),1e-4);u=vec3(-d.x*sin(z),d.y*sin(z),cos(z));al=P*.5-z;}' +
    'else if(mo==1){float az=V.x+q.x/V.z;al=(gl_FragCoord.y-V.w)/V.z;if(al>P*.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}u=vec3(cos(al)*sin(az),cos(al)*cos(az),sin(al));}' +
    'else if(mo==2){float l=V.x-q.x/V.z,b=V.y+q.y/V.z;if(abs(b)>P*.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}u=vec3(cos(b)*cos(l),cos(b)*sin(l),sin(b));}' +
    'else{vec2 s=q/V.z*.5;float r2=dot(s,s);u=F*(vec3(1.-r2,-2.*s.x,2.*s.y)/(1.+r2));}' +
    'vec3 g=M*u;float x=.5-atan(g.y,g.x)/(2.*P),y=.5-asin(clamp(g.z,-1.,1.))/P,xa=fract(x),xb=fract(x+.5)-.5;x=fwidth(xa)<=fwidth(xb)+.002?xa:xb;vec3 c=texture2D(tx,vec2(x,y)).rgb;c=pow(c,vec3(1.12))*he;c=c/(1.+c*.28);' +
    'if(mo<2){float X=1./(max(sin(max(al,0.)),0.)+.15*pow(max(al,0.)*57.3+3.885,-1.253));vec3 e=pow(vec3(10.),-.4*vec3(.16,.22,.34)*(min(X,38.)-1.));float tag=smoothstep(-16.,2.,hs),n=1.-tag*.86;c*=e*n*(1.-ml*.55);' +
    'float hz=exp(-max(al,0.)*5.);vec3 nacht=vec3(.014,.020,.032)+vec3(.022,.032,.046)*hz;vec3 blau=mix(vec3(.05,.13,.27),vec3(.17,.31,.46),hz);float ds=max(dot(normalize(u),su),0.);float da=smoothstep(-18.,-3.,hs)*(1.-smoothstep(0.,12.,hs));' +
    'c+=mix(nacht,blau,tag)+vec3(.9,.42,.16)*da*hz*pow(ds,3.)*.55+ml*vec3(.035,.05,.075)*(1.-tag);if(al<0.)c=vec3(.020,.031,.051);}' +
    'gl_FragColor=vec4(mix(vec3(.020,.031,.051),c,a),1.);}';
    function zeichen(c, t, x, y, r) {
      c.beginPath(); if (t === 'OC') { c.setLineDash([2, 3]); c.arc(x, y, r, 0, 7); } else if (t === 'GC') { c.arc(x, y, r, 0, 7); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); } else if (t === 'GX' || t === 'GCL') { c.ellipse(x, y, r, r * 0.5, -0.5, 0, 7); } else if (t === 'PN') { c.arc(x, y, r * 0.6, 0, 7); [0, 1, 2, 3].forEach(function (k) { var s = sin(k * Math.PI / 2), q = cos(k * Math.PI / 2); c.moveTo(x + q * r * 0.6, y + s * r * 0.6); c.lineTo(x + q * r * 1.15, y + s * r * 1.15); }); } else if (t === 'DN') { c.setLineDash([4, 3]); c.rect(x - r, y - r, 2 * r, 2 * r); } else if (t === 'AST' || t === 'DS') { r = Math.min(r, 8); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); } else if (r > 18) { c.arc(x, y, r, 0, 7); } else { c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); }
      c.stroke(); c.setLineDash([]);
    }
  H.zeichen = zeichen;
  H.Ansicht = function (el, o) {
    var A = this, gv = document.createElement('canvas'), cv = document.createElement('canvas'), cx, gl = null, U = {}, bereit = false, w = 0, h = 0, dpr = 1, soll = false;
    A.modus = o.modus; A.ort = o.ort || H.START; A.ms = o.ms || Date.now(); A.l0 = 0; A.b0 = 0; A.az0 = 180; A.zoom = 1; A.an = { linien: true, namen: true, objekte: true, planeten: true, gitter: false, muster: false }; A.wahl = null; A.filter = null; A.rand = o.rand || 0;
    gv.className = 'hv-gl'; cv.className = 'hv-2d'; gv.setAttribute('aria-hidden', 'true'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.titel || 'Himmelskarte'); el.appendChild(gv); el.appendChild(cv); cx = cv.getContext('2d');
    try { gl = gv.getContext('webgl', { antialias: false, alpha: false }); } catch (e) { gl = null; }
    if (gl && gl.getExtension('OES_standard_derivatives')) {
      var P = gl.createProgram(), ok = true; [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { ok = false; if (window.console) { console.warn(gl.getShaderInfoLog(s)); } } gl.attachShader(P, s); }); gl.linkProgram(P);
      if (ok && gl.getProgramParameter(P, gl.LINK_STATUS)) {
        gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); var pl = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
        ['res', 'V', 'M', 'F', 'mo', 'su', 'hs', 'ml', 'he'].forEach(function (x) { U[x] = gl.getUniformLocation(P, x); });
        var b = new Image(); b.onload = function () {
          var q = b, m = gl.getParameter(gl.MAX_TEXTURE_SIZE); if (m < b.width) { q = document.createElement('canvas'); q.width = 2048; q.height = 1024; q.getContext('2d').drawImage(b, 0, 0, 2048, 1024); }
          gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, q); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); bereit = true; A.neu();
        }; b.src = o.karte;
      } else { gl = null; }
    } else { gl = null; }
    gv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; gv.hidden = true; });
    function mass() { var r = el.getBoundingClientRect(); if (!r.width) { return false; } dpr = Math.min(2, window.devicePixelRatio || 1); w = r.width; h = r.height; [cv, gv].forEach(function (c, i) { var f = i ? Math.min(dpr, 1.5) : dpr, x = Math.round(w * f), y = Math.round(h * f); if (c.width !== x || c.height !== y) { c.width = x; c.height = y; } }); return true; }
    var Q = {};                     /* Projektion der aktuellen Ansicht */
    function einrichten() {
      var T = tt(A.ms), hz = mm(horizont(A.ms, A.ort), praez(T)); Q.hz = hz; Q.gal = A.modus === 'ganz' || A.modus === 'gal';
      Q.M = Q.gal ? GAL : hz; Q.zg = Q.gal ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : mm(GAL, tr(hz));
      if (A.modus === 'kuppel') { Q.s = Math.min(w, h) / 2 - 22; } else if (A.modus === 'bogen') { Q.f = 34; Q.s = Math.max((h - Q.f) / 90, w / 360) * A.zoom; } else if (A.modus === 'ganz') { Q.s = Math.max(w / 360, h / 180) * A.zoom; if (A.fit) { Q.s = w / A.fit; } } else {
        Q.s = Math.min(w, h * 1.9) / 150 * A.zoom; var l = A.l0 * R, b = A.b0 * R, f = [cos(b) * cos(l), cos(b) * sin(l), sin(b)], li = [-sin(l), cos(l), 0], up = [-sin(b) * cos(l), -sin(b) * sin(l), cos(b)]; Q.F = [f, li, up];
      }
    }
    function pr(v) {                /* J2000-Vektor -> Bildpunkt oder null */
      var u = mal(Q.M, v), a, r, f; if (A.modus === 'kuppel') { a = hoehe(u); if (a < 0) { return null; } r = (90 - a) / 90 * Q.s; f = Math.sqrt(u[0] * u[0] + u[1] * u[1]) || 1; return [w / 2 - r * u[0] / f, h / 2 - r * u[1] / f, a]; }
      if (A.modus === 'bogen') { a = hoehe(u); if (a < 0) { return null; } return [w / 2 + (mod(azimut(u) - A.az0 + 180, 360) - 180) * Q.s, h - Q.f - a * Q.s, a]; }
      if (A.modus === 'ganz') { return [w / 2 - (mod(Math.atan2(u[1], u[0]) / R - A.l0 + 180, 360) - 180) * Q.s, h / 2 - (asin(u[2]) - A.b0) * Q.s, 90]; }
      f = u[0] * Q.F[0][0] + u[1] * Q.F[0][1] + u[2] * Q.F[0][2]; if (f < -0.35) { return null; } a = 2 * Q.s / R / (1 + f); return [w / 2 - a * (u[0] * Q.F[1][0] + u[1] * Q.F[1][1]), h / 2 - a * (u[0] * Q.F[2][0] + u[1] * Q.F[2][1] + u[2] * Q.F[2][2]), 90];
    }
    function drin(p, r) { return p && p[0] > -r && p[0] < w + r && p[1] > -r && p[1] < h + r; }
    var belegt = [];
    function text(t, x, y, farbe, gr, mitte, zwang) { cx.font = gr; var b = cx.measureText(t).width, z = parseInt(gr.replace(/^\D*(\d+)px.*$/, '$1'), 10) || 13, l = mitte ? x - b / 2 : x, i, k, q = [l - 3, y - z, l + b + 3, y + 4]; if (/^\d{3} /.test(gr)) { z = +gr.slice(4).replace(/px.*/, ''); q[1] = y - z; } if (q[0] < 2 || q[2] > w - 2 || q[1] < 2 || q[3] > h - 2) { if (!zwang) { return false; } } if (!zwang) { for (i = 0; i < belegt.length; i++) { k = belegt[i]; if (q[0] < k[2] && q[2] > k[0] && q[1] < k[3] && q[3] > k[1]) { return false; } } } belegt.push(q); cx.fillStyle = farbe; cx.fillText(t, l, y); return true; }
    var SF = '13px Mulish,"Avenir Next",Avenir,Arial,sans-serif', SK = '500 14px Mulish,"Avenir Next",Avenir,Arial,sans-serif', MF = '13px Mulish,"Avenir Next",Avenir,Arial,sans-serif';
    function linie(l) { l.forEach(function (p) { var i, a = null, b; for (i = 0; i < p.length; i++) { b = pr(p[i]); if (a && b && Math.abs(a[0] - b[0]) < w * 0.45 + 200 && Math.abs(a[0] - b[0]) < 180 * Q.s && (drin(a, 200) || drin(b, 200))) { cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); } a = b; } }); }
    function grosskreis(m, br, st) { var i, p, a = null; for (i = 0; i <= 360; i += 3) { p = pr(mal(tr(m), [cos(br * R) * cos(i * R), cos(br * R) * sin(i * R), sin(br * R)])); if (p && a && Math.abs(a[0] - p[0]) < 80 * st + 40 && Math.abs(a[0] - p[0]) < w * 0.5) { cx.moveTo(a[0], a[1]); cx.lineTo(p[0], p[1]); } a = p; } }
    function malen() {
      soll = false; if (!mass()) { return; } einrichten(); A.treffer = [];
      var K = katalog(), hs = 0, ml = 0, su = [0, 0, 1], i, p, st, pt = !Q.gal, mp;
      if (pt) { var hd = horizont(A.ms, A.ort); su = sonneU(A.ms, hd); hs = hoehe(su); mp = mondU(A.ms, hd); var mh = hoehe(mp); ml = mh > 0 ? phase(A.ms).k * Math.min(1, mh / 25 + 0.2) : 0; }
      if (gl && bereit) {
        var f = gv.width / w; gl.viewport(0, 0, gv.width, gv.height); gl.uniform2f(U.res, gv.width, gv.height); gl.uniformMatrix3fv(U.M, false, tr(Q.zg)); gl.uniform1i(U.mo, { kuppel: 0, bogen: 1, ganz: 2, gal: 3 }[A.modus]);
        var V = A.modus === 'kuppel' ? [0, 0, Q.s * f, 0] : A.modus === 'bogen' ? [A.az0 * R, 0, Q.s * f / R, Q.f * f] : A.modus === 'ganz' ? [A.l0 * R, A.b0 * R, Q.s * f / R, 0] : [0, 0, Q.s * f / R, 0]; gl.uniform4f(U.V, V[0], V[1], V[2], V[3]);
        if (Q.F) { gl.uniformMatrix3fv(U.F, false, Q.F[0].concat(Q.F[1].map(function (x) { return x; }), Q.F[2])); }
        gl.uniform3f(U.su, su[0], su[1], su[2]); gl.uniform1f(U.hs, pt ? hs : -40); gl.uniform1f(U.ml, ml); gl.uniform1f(U.he, (A.hell || 1.5) * Math.max(0.55, Math.min(1, 16 / (V[2] / f * R)))); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h); belegt = [];
      var tag = pt ? Math.max(0, Math.min(1, (hs + 16) / 18)) : 0, sicht = 1 - tag * 0.62, pxg = Q.s;   /* Bildpunkte je Grad */
      if (A.modus === 'kuppel') { pxg = Q.s / 90; }
      if (A.an.gitter) {
        cx.lineWidth = 1; cx.strokeStyle = 'rgba(255,96,108,.24)'; cx.beginPath();
        if (pt) { [30, 60].forEach(function (a) { if (A.modus === 'kuppel') { cx.moveTo(w / 2 + (90 - a) * pxg, h / 2); cx.arc(w / 2, h / 2, (90 - a) * pxg, 0, 7); } else { cx.moveTo(0, h - Q.f - a * Q.s); cx.lineTo(w, h - Q.f - a * Q.s); } }); for (i = 0; i < 360; i += 45) { if (A.modus === 'kuppel') { cx.moveTo(w / 2, h / 2); cx.lineTo(w / 2 - Q.s * sin(i * R), h / 2 - Q.s * cos(i * R)); } else { p = w / 2 + (mod(i - A.az0 + 180, 360) - 180) * Q.s; cx.moveTo(p, 0); cx.lineTo(p, h - Q.f); } } }
        else { [-60, -30, 30, 60].forEach(function (b) { grosskreis(GAL, b, pxg); }); for (i = 0; i < 360; i += 30) { p = []; for (var bb = -80; bb <= 80; bb += 5) { p.push(mal(tr(GAL), [cos(bb * R) * cos(i * R), cos(bb * R) * sin(i * R), sin(bb * R)])); } linie([p]); } }
        cx.stroke();
        cx.beginPath(); cx.strokeStyle = 'rgba(208,208,208,.65)'; cx.setLineDash([6, 6]); grosskreis([1, 0, 0, 0, cos(23.4393 * R), sin(23.4393 * R), 0, -sin(23.4393 * R), cos(23.4393 * R)], 0, pxg); cx.stroke();
        cx.beginPath(); cx.strokeStyle = 'rgba(255,127,136,.55)'; grosskreis([1, 0, 0, 0, 1, 0, 0, 0, 1], 0, pxg); cx.stroke(); cx.setLineDash([]);
      }
      if (A.an.mitte) { cx.beginPath(); cx.strokeStyle = 'rgba(255,141,149,.8)'; cx.lineWidth = 1.4; cx.setLineDash([3, 7]); grosskreis(GAL, 0, pxg); cx.stroke(); cx.setLineDash([]); }
      if (A.an.linien) { cx.lineWidth = 1; cx.strokeStyle = 'rgba(255,132,141,' + 0.5 * sicht + ')'; cx.beginPath(); K.bilder.forEach(function (b) { linie(b.l); }); cx.stroke(); }
      if (A.an.muster) { cx.lineWidth = 1.6; cx.strokeStyle = 'rgba(120,235,170,.75)'; cx.beginPath(); K.muster.forEach(function (b) { linie(b.l); }); cx.stroke(); }
      var gr = pt ? (pxg < 3.2 ? 5.2 : 6) - tag * 3.4 : pxg < 2.2 ? 4.6 : pxg < 5 ? 5.4 : 6.6, sk = Math.min(1.7, 0.62 + pxg * 0.05), letzte = -1; st = K.sterne;
      for (i = 0; i < st.length; i++) {
        if (st[i][1] > gr) { break; } p = pr(st[i][0]); if (!drin(p, 6)) { continue; }
        var m = st[i][1], r = Math.max(0.45, (4.9 - m * 0.72) * sk * 0.62), al = Math.min(1, (6.9 - m) / 3.4) * (p[2] < 12 ? 0.35 + p[2] / 19 : 1) * sicht; cx.globalAlpha = Math.max(0.12, al);
        if (st[i][2] !== letzte) { letzte = st[i][2]; cx.fillStyle = FARBE[letzte]; } if (r < 0.9) { cx.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); } else { cx.beginPath(); cx.arc(p[0], p[1], r, 0, 7); cx.fill(); if (m < 1.6) { cx.globalAlpha = 0.16 * sicht; cx.beginPath(); cx.arc(p[0], p[1], r * 2.7, 0, 7); cx.fill(); } }
      }
      cx.globalAlpha = 1;
      if (A.an.planeten) {
        var T = tt(A.ms), L = H.PLAN.map(function (n) { return planet(n, T); }); L.forEach(function (q) { if (q.m > 6.3 && pxg < 5) { return; } p = pr(q.v); if (!drin(p, 4)) { return; } var r = Math.max(2.2, 4.4 - q.m * 0.55); cx.fillStyle = q.f; cx.beginPath(); cx.arc(p[0], p[1], r, 0, 7); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 1; cx.beginPath(); cx.arc(p[0], p[1], r + 3.5, 0, 7); cx.stroke(); text(q.n, p[0] + r + 7, p[1] + 5, '#fff', SK); A.treffer.push([p[0], p[1], { planet: q }]); });
        var pm = tr(praez(T)), sv = mal(pm, ekl(sonneLon(T), 0, T)), me = mondEkl(T), mv = pt ? mal(tr(horizont(A.ms, A.ort)), mp) : ekl(me.l, me.b, T); mv = mal(pm, mv);
        p = pr(sv); if (drin(p, 10)) { cx.fillStyle = '#f4f4f4'; cx.beginPath(); cx.arc(p[0], p[1], Math.max(8, pxg * 0.27), 0, 7); cx.fill(); text('Sonne', p[0] + 14, p[1] + 5, '#e1e1e1', SK); A.treffer.push([p[0], p[1], { sonne: 1 }]); }
        p = pr(mv); if (drin(p, 10)) { mondbild(p[0], p[1], Math.max(8, pxg * 0.26), sv, mv); text('Mond', p[0] + 14, p[1] + 5, '#fff', SK); A.treffer.push([p[0], p[1], { mond: 1 }]); }
      }
      p = pr(GC); if (p && A.an.zentrum !== false && drin(p, 0)) { cx.strokeStyle = '#ff6c77'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(p[0], p[1], 11, 0, 7); cx.moveTo(p[0] - 17, p[1]); cx.lineTo(p[0] - 7, p[1]); cx.moveTo(p[0] + 7, p[1]); cx.lineTo(p[0] + 17, p[1]); cx.moveTo(p[0], p[1] - 17); cx.lineTo(p[0], p[1] - 7); cx.moveTo(p[0], p[1] + 7); cx.lineTo(p[0], p[1] + 17); cx.stroke(); text('Zentrum', p[0], p[1] + 31, '#d2d2d2', SK, true); }
      if (A.an.objekte) {
        var ob = H.objekte(), grenze = pxg < 3 ? 1 : pxg < 8.5 ? 2 : pxg < 14 ? 3 : 9; ob.forEach(function (b) {
          if (A.filter ? !A.filter(b) : (b.rang > grenze && b !== A.wahl)) { return; } p = pr(b.v); if (!drin(p, 4)) { return; } var r = Math.max(5, Math.min(900, (b.gr || 0) / 120 * pxg)); cx.strokeStyle = (H.TYP[b.typ] || H.TYP.AST)[1]; cx.globalAlpha = 0.95 * Math.max(0.5, sicht); cx.lineWidth = 1.3; zeichen(cx, b.typ, p[0], p[1], r); cx.globalAlpha = 1; A.treffer.push([p[0], p[1], { objekt: b }, r]);
          b._p = p; b._r = r;
        });
        ob.forEach(function (b) { if (b._p) { text(pxg > 9 && b.name ? b.id + ' ' + b.name : b.id, b._p[0] + Math.min(b._r, 60) + 4, b._p[1] + 4, 'rgba(236,236,236,.92)', MF); b._p = null; } });
      }
      if (A.an.namen) {
        K.namen.forEach(function (n) { if (!n.n || n.m > (pxg < 2.2 ? 0.9 : pxg < 4 ? 1.7 : pxg < 9 ? 2.6 : 4.6)) { return; } p = pr(n.v); if (drin(p, 0)) { text(n.n, p[0] + 7, p[1] - 5, 'rgba(236,236,236,' + (0.5 + sicht * 0.45) + ')', SF); } });
        K.bilder.forEach(function (b) { if (b.g > (pxg < 1.6 ? 1 : pxg < 3 ? 2 : 3)) { return; } p = pr(b.v); if (drin(p, 0)) { text(b.n, p[0], p[1], 'rgba(255,125,134,' + (0.5 + sicht * 0.45) + ')', SF, true); } });
        if (pxg > 11) { K.namen.forEach(function (n) { if (n.b && !n.n && n.m < 4) { p = pr(n.v); if (drin(p, 0)) { text(n.b, p[0] + 6, p[1] - 4, 'rgba(238,238,238,.7)', SF); } } }); }
      }
      if (A.an.muster) { K.muster.forEach(function (b) { p = pr(b.v); if (drin(p, 0)) { text(b.n, p[0], p[1], '#8ff0b8', SF, true); } }); }
      if (A.wahl && A.wahl.v) { p = pr(A.wahl.v); if (p) { cx.strokeStyle = '#fff'; cx.lineWidth = 1.6; [0, 1, 2, 3].forEach(function (k) { var r = Math.max(18, Math.min(150, (A.wahl.gr || 0) / 120 * pxg + 10)), a = [1, -1, -1, 1][k] * r, b = [1, 1, -1, -1][k] * r; cx.beginPath(); cx.moveTo(p[0] + a, p[1] + b * 0.55); cx.lineTo(p[0] + a, p[1] + b); cx.lineTo(p[0] + a * 0.55, p[1] + b); cx.stroke(); }); } }
      if (A.rahmen && A.wahl) { p = pr(A.wahl.v); if (p) { cx.strokeStyle = '#58d68d'; cx.lineWidth = 1.5; cx.strokeRect(p[0] - A.rahmen[0] * pxg / 2, p[1] - A.rahmen[1] * pxg / 2, A.rahmen[0] * pxg, A.rahmen[1] * pxg); } }
      if (A.modus === 'kuppel') { cx.strokeStyle = 'rgba(255,69,82,.85)'; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(w / 2, h / 2, Q.s, 0, 7); for (i = 0; i < 360; i += 10) { var q = i % 30 ? 4 : 8; cx.moveTo(w / 2 - Q.s * sin(i * R), h / 2 - Q.s * cos(i * R)); cx.lineTo(w / 2 - (Q.s + q) * sin(i * R), h / 2 - (Q.s + q) * cos(i * R)); } cx.stroke(); ['N', 'O', 'S', 'W'].forEach(function (t, k) { var d = Q.s - 13; text(t, w / 2 - d * sin(k * 90 * R), h / 2 - d * cos(k * 90 * R) + 5, '#fff', '700 15px Mulish,"Avenir Next",Avenir,Arial,sans-serif', true, true); }); }
      if (A.modus === 'bogen') { cx.fillStyle = '#0e0c08'; cx.fillRect(0, h - Q.f, w, Q.f); cx.strokeStyle = 'rgba(255,69,82,.85)'; cx.beginPath(); cx.moveTo(0, h - Q.f + 0.5); cx.lineTo(w, h - Q.f + 0.5); for (i = 0; i < 360; i += 15) { p = w / 2 + (mod(i - A.az0 + 180, 360) - 180) * Q.s; cx.moveTo(p, h - Q.f); cx.lineTo(p, h - Q.f + (i % 45 ? 4 : 8)); } cx.stroke(); ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'].forEach(function (t, k) { p = w / 2 + (mod(k * 45 - A.az0 + 180, 360) - 180) * Q.s; if (p > 12 && p < w - 12) { text(t, p, h - 9, '#fff', '700 14px Mulish,"Avenir Next",Avenir,Arial,sans-serif', true, true); } }); }
      if (o.nach) { o.nach(A, cx, w, h, pr, pxg); }
    }
    function mondbild(x, y, r, s, m) { var k = phase(A.ms).k, a = pr(norm([m[0] + (s[0] - m[0]) * 0.06, m[1] + (s[1] - m[1]) * 0.06, m[2] + (s[2] - m[2]) * 0.06])), t; t = a ? Math.atan2(a[1] - y, a[0] - x) : 0; cx.save(); cx.translate(x, y); cx.rotate(t); cx.fillStyle = '#2b3138'; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); cx.fillStyle = '#f6f3ea'; cx.beginPath(); cx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); cx.ellipse(0, 0, Math.abs(1 - 2 * k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k < 0.5); cx.fill(); cx.restore(); }
    /* Milchstraßenbogen in die Bildmitte: Richtung des höchsten Punkts der Mittellinie */
    A.mittig = function () { var m = null, i, best = -99, q, P = mm(horizont(A.ms, A.ort), praez(tt(A.ms))); for (i = 0; i < 360; i += 2) { q = mal(P, mal(tr(GAL), [cos(i * R), sin(i * R), 0])); if (hoehe(q) > best) { best = hoehe(q); m = q; } } A.az0 = azimut(m); };
    A.neu = function () { if (!soll) { soll = true; requestAnimationFrame(malen); } };
    A.punkt = function (v) { return pr(v); };
    /* Bedienung: ziehen, zwei Finger, Mausrad */
    var Z = {}, start = null, bewegt = 0;
    function grenzen() { A.b0 = Math.max(-88, Math.min(88, A.b0)); A.zoom = Math.max(1, Math.min(A.modus === 'gal' ? 24 : 5, A.zoom)); if (A.modus === 'ganz') { var r = Math.max(0, 90 - h / 2 / (Math.max(w / 360, h / 180) * A.zoom)); A.b0 = Math.max(-r, Math.min(r, A.b0)); } A.l0 = mod(A.l0, 360); A.az0 = mod(A.az0, 360); }
    A.grenzen = grenzen;
    if (!gl && window.document.createElement) { var oh = document.createElement('p'); oh.className = 'hv-ohne'; oh.textContent = 'Dein Browser kann das Milchstraßenband nicht zeigen. Sterne und Daten stimmen trotzdem.'; el.appendChild(oh); }
    if (!o.fest) {
      cv.tabIndex = 0; cv.setAttribute('aria-label', (o.titel || 'Himmelskarte') + '. Mit den Pfeiltasten verschieben, mit Plus und Minus zoomen.');
      cv.addEventListener('keydown', function (e) {
        var k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (A.modus === 'kuppel' || (!k && !/^[+\-]$/.test(e.key)) || (k && k[1] && A.modus === 'bogen')) { return; } e.preventDefault(); einrichten(); var st = 60 / Q.s;
        if (!k) { A.zoom *= e.key === '+' ? 1.25 : 0.8; } else if (A.modus === 'bogen') { A.az0 -= k[0] * st; } else { A.l0 += k[0] * st / Math.max(0.25, cos(A.b0 * R)); A.b0 += k[1] * st; }
        grenzen(); if (o.zug) { o.zug(); } A.neu();
      });
      cv.addEventListener('pointerdown', function (e) { Z[e.pointerId] = [e.clientX, e.clientY]; bewegt = 0; start = null; try { cv.setPointerCapture(e.pointerId); } catch (x) { start = null; } });
      cv.addEventListener('pointermove', function (e) {
        var a = Z[e.pointerId]; if (!a) { return; } var k = Object.keys(Z), dx = e.clientX - a[0], dy = e.clientY - a[1]; bewegt += Math.abs(dx) + Math.abs(dy); Z[e.pointerId] = [e.clientX, e.clientY]; einrichten();
        if (k.length === 2) { var b = Z[k[0]], c = Z[k[1]], d = Math.sqrt(Math.pow(b[0] - c[0], 2) + Math.pow(b[1] - c[1], 2)); if (start && d > 10) { A.zoom *= d / start; } start = d; if (A.modus === 'gal' || A.modus === 'ganz') { A.l0 += dx / 2 / Q.s / Math.max(0.25, cos(A.b0 * R)); A.b0 += dy / 2 / Q.s; } }
        else if (A.modus === 'bogen') { A.az0 -= dx / Q.s; } else if (A.modus !== 'kuppel') { A.l0 += dx / Q.s / Math.max(0.25, cos(A.b0 * R)); if (e.pointerType !== 'touch') { A.b0 += dy / Q.s; } }
        grenzen(); if (A.modus !== 'kuppel') { if (o.zug) { o.zug(); } A.neu(); }
      });
      ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function (e) { var da = Z[e.pointerId]; delete Z[e.pointerId]; start = null; if (da && n === 'pointerup' && bewegt < 8 && o.tipp) { var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, wd = 26; (A.treffer || []).forEach(function (t) { var d = Math.sqrt(Math.pow(t[0] - x, 2) + Math.pow(t[1] - y, 2)); if (d < wd) { wd = d; best = t[2]; } }); o.tipp(best, x, y, A); } }); });
      cv.addEventListener('wheel', function (e) { if (A.modus === 'kuppel' || !(e.ctrlKey || o.rad)) { return; } e.preventDefault(); A.zoom *= Math.exp(-e.deltaY * 0.0016); grenzen(); A.neu(); }, { passive: false });
    }
    if (window.ResizeObserver) { new ResizeObserver(function () { A.neu(); }).observe(el); } else { window.addEventListener('resize', function () { A.neu(); }); }
    /* Bildpunkt -> galaktische Länge/Breite (nur Karte) */
    A.zurueck = function (x, y) { einrichten(); return [mod(A.l0 - (x - w / 2) / Q.s, 360), Math.max(-88, Math.min(88, A.b0 - (y - h / 2) / Q.s))]; };
    A.neu(); if (H.schrift && H.schrift.then) { H.schrift.then(function () { A.neu(); }); }
  };

  /* ---------- Wetter ---------- */
  function holen(url, ok, nein) { var x = new XMLHttpRequest(); x.open('GET', url); x.timeout = 20000; x.onload = function () { var j = null; if (x.status >= 200 && x.status < 300) { try { j = JSON.parse(x.responseText); } catch (e) { j = null; } } if (j) { ok(j, x); } else { nein(x.status); } }; x.onerror = x.ontimeout = function () { nein(0); }; x.send(); }
  H.wetter = function (ort, cb) {
    var la = ort.lat.toFixed(2), lo = ort.lon.toFixed(2), o = { ort: ort, reihe: null, mess: null, zeit: Date.now() };
    function reihe(j) { o.reihe = j.properties.timeseries.map(function (e) { var d = e.data.instant.details, n = e.data.next_1_hours; return { t: Date.parse(e.time), wolken: d.cloud_area_fraction, tief: d.cloud_area_fraction_low, mittel: d.cloud_area_fraction_medium, hoch: d.cloud_area_fraction_high, nebel: d.fog_area_fraction, feuchte: d.relative_humidity, temp: d.air_temperature, tau: d.dew_point_temperature, wind: d.wind_speed, boe: d.wind_speed_of_gust, wr: d.wind_from_direction, druck: d.air_pressure_at_sea_level, regen: n && n.details ? n.details.precipitation_amount : undefined }; }); o.stand = j.properties.meta && j.properties.meta.updated_at; }
    if (window.PLANER_BEISPIEL) { var b = window.PLANER_BEISPIEL(); try { reihe(b.met); } catch (e) { cb(null); return; } o.beispiel = true; o.mess = b.mess || null; cb(o); return; }
    holen('https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=' + la + '&lon=' + lo, function (j) { try { reihe(j); cb(o); } catch (e) { cb(null); } }, function () { cb(null); });
    holen('https://api.brightsky.dev/current_weather?lat=' + la + '&lon=' + lo + '&max_dist=60000', function (j) { if (!j.weather) { return; } var v = j.weather, q = (j.sources || []).filter(function (s) { return s.id === v.source_id; })[0] || (j.sources || [])[0]; o.mess = { t: Date.parse(v.timestamp), temp: v.temperature, tau: v.dew_point, feuchte: v.relative_humidity, wolken: v.cloud_cover, sicht: v.visibility === null || v.visibility === undefined ? null : v.visibility / 1000, wind: v.wind_speed_10, druck: v.pressure_msl, station: q ? q.station_name : '', km: q ? Math.round(q.distance / 1000) : null }; if (o.reihe) { cb(o); } }, function () { return; });
  };

  var nav = document.querySelector && document.querySelector('.as-nav'), akt = nav && nav.querySelector('[aria-current]'); if (akt) { nav.scrollLeft = akt.offsetLeft - 16; }
  if (document.fonts && document.fonts.load) { H.schrift = document.fonts.load('400 14px Mulish'); }
  H.R = R; H.mod = mod; H.vec = vec; H.mal = mal; H.tt = tt; H.jd = jd; H.phase = phase; H.lst = lst; H.praez = praez; H.hoehe = hoehe; H.azimut = azimut; H.planet = planet; H.GC = GC; H.GAL = GAL; H.tr = tr; H.sonneLon = sonneLon; H.ekl = ekl; H.mondEkl = mondEkl; H.bahn = bahn; H.umlauf = function (i) { return 360 / EL[i][9]; };
})();
