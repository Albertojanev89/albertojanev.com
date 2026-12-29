/* Milchstraßen-Planer (/astro/milchstrassen-planer/): rechnet im Browser. Nur nach Tipp auf „Wetter laden“ gehen
   gerundete Koordinaten an api.met.no und api.brightsky.dev.
   Gleiche Regeln wie der Milchstraßen-Kalender: Zentrum mindestens 5° hoch, Sonne mindestens 18° unter
   dem Horizont, Mond unter dem Horizont. */
(function () {
  'use strict';
  var R = Math.PI / 180, STEP = 5, N = 288, MINALT = 5, GUT = 60, TEIL = 20;
  var $ = function (i) { return document.getElementById(i); };
  var sin = Math.sin, cos = Math.cos;
  function mod(a, b) { return ((a % b) + b) % b; }

  /* ---------- Astronomie (nach Meeus, gekürzt; Mond auf rund 0,1° genau) ---------- */
  function vec(ra, de) { return [cos(de) * cos(ra), cos(de) * sin(ra), sin(de)]; }
  function ekl(l, b, T) {
    var e = (23.4393 - 0.0130 * T) * R, x = cos(b) * cos(l), y = cos(b) * sin(l), z = sin(b);
    return [x, y * cos(e) - z * sin(e), y * sin(e) + z * cos(e)];
  }
  function tt(ms) { return (ms / 86400000 + 2440587.5 + 0.0008 - 2451545) / 36525; }
  function sonneLon(T) {
    var M = (357.5291 + 35999.0503 * T) * R;
    return (280.4665 + 36000.7698 * T + (1.9146 - 0.0048 * T) * sin(M) + 0.02 * sin(2 * M) - 0.0057) * R;
  }
  function mond(T) {
    var L = 218.3165 + 481267.8813 * T, D = (297.8502 + 445267.1115 * T) * R, M = (357.5291 + 35999.0503 * T) * R,
      m = (134.9634 + 477198.8676 * T) * R, F = (93.2721 + 483202.0175 * T) * R;
    var l = L + 6.2888 * sin(m) + 1.274 * sin(2 * D - m) + 0.6583 * sin(2 * D) + 0.2136 * sin(2 * m) - 0.1851 * sin(M) - 0.1143 * sin(2 * F) +
      0.0588 * sin(2 * D - 2 * m) + 0.0572 * sin(2 * D - M - m) + 0.0533 * sin(2 * D + m) + 0.0458 * sin(2 * D - M) - 0.0409 * sin(M - m) - 0.0347 * sin(D) - 0.0304 * sin(M + m) + 0.0153 * sin(2 * D - 2 * F);
    var b = 5.1281 * sin(F) + 0.2806 * sin(m + F) + 0.2777 * sin(m - F) + 0.1732 * sin(2 * D - F) + 0.0554 * sin(2 * D - m + F) + 0.0463 * sin(2 * D - m - F) + 0.0326 * sin(2 * D + F) + 0.0172 * sin(2 * m + F);
    var r = 385001 - 20905 * cos(m) - 3699 * cos(2 * D - m) - 2956 * cos(2 * D) - 570 * cos(2 * m);
    return { l: l * R, b: b * R, r: r };
  }
  function phase(ms) {            /* Winkel Mond–Sonne 0..360 und beleuchteter Anteil */
    var T = tt(ms), m = mond(T), d = mod((m.l - sonneLon(T)) / R, 360);
    return { d: d, k: (1 - cos(m.b) * cos(d * R)) / 2 };
  }
  function lst(ms, lon) { return mod(280.46062 + 360.98564736629 * (ms / 86400000 + 2440587.5 - 2451545) + lon, 360) * R; }
  function enu(v, th, la) {       /* Richtung am Himmel -> Ost, Nord, Oben */
    var c = cos(th), s = sin(th), h = v[0] * c + v[1] * s;
    return [v[1] * c - v[0] * s, v[2] * cos(la) - h * sin(la), v[2] * sin(la) + h * cos(la)];
  }
  function alt(e) { return Math.asin(Math.max(-1, Math.min(1, e[2]))) / R; }
  function az(e) { return mod(Math.atan2(e[0], e[1]) / R, 360); }
  function praez(T) {             /* Drehmatrix J2000 -> Datum */
    var q = R / 3600, z = (2306.2181 * T + 0.30188 * T * T) * q, y = (2306.2181 * T + 1.09468 * T * T) * q, t = (2004.3109 * T - 0.42665 * T * T) * q,
      a = cos(z), b = sin(z), c = cos(y), d = sin(y), e = cos(t), f = sin(t);
    return [c * e * a - d * b, -c * e * b - d * a, -c * f, d * e * a + c * b, -d * e * b + c * a, -d * f, f * a, -f * b, e];
  }
  function mal(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
  var GC0 = vec(266.4167 * R, -29.0078 * R);
  function gc(T) { return mal(praez(T), GC0); }   /* Zentrum der Milchstraße (Sagittarius A*) */
  function mondEnu(T, th, la) {
    var m = mond(T), e = enu(ekl(m.l, m.b, T), th, la), p = 6371 / m.r;
    e[2] -= p; var n = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
    return [e[0] / n, e[1] / n, e[2] / n];
  }

  /* ---------- Eine Nacht ---------- */
  var ZF = {};
  function teile(ms, z) {         /* Ortszeit eines Zeitpunkts als UTC-Zahl */
    if (!ZF[z]) { ZF[z] = new Intl.DateTimeFormat('en-US', { timeZone: z || undefined, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); }
    var o = {}; ZF[z].formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = +p.value; }); return Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute, o.second);
  }
  function t0(d, ort) {           /* wahrer Mittag nach Längengrad, am Kalendertag des Orts */
    var b = Date.UTC(d.y, d.m, d.d, 12), t = b - ort.lon * 240000, u = b;
    if (ort.tz) { u = b - (teile(b, ort.tz) - b); }
    return Math.round((t + 86400000 * Math.round((u - t) / 86400000)) / 300000) * 300000;
  }
  function lauf(a) {              /* längstes zusammenhängendes Stück */
    var b = null, s = -1, i;
    for (i = 0; i <= a.length; i++) {
      if (a[i]) { if (s < 0) { s = i; } } else if (s >= 0) { if (!b || i - s > b[1] - b[0]) { b = [s, i]; } s = -1; }
    }
    return b;
  }
  function rand(l, f) {           /* genaue Grenzen zwischen den 5-Minuten-Schritten */
    if (!l) { return null; }
    var a = l[0], b = l[1] - 1, x, y;
    if (l[0] > 0) { x = f(l[0]); y = f(l[0] - 1); if (x > y) { a = l[0] - Math.max(0, Math.min(1, x / (x - y))); } }
    if (l[1] < N) { x = f(l[1] - 1); y = f(l[1]); if (x > y) { b = l[1] - 1 + Math.max(0, Math.min(1, x / (x - y))); } }
    return [a, b];
  }
  function nacht(d, ort, voll) {
    var t = t0(d, ort), la = ort.lat * R, g = gc(tt(t + 43200000)), n = { t: t, sun: [], gc: [], gaz: [], moon: [] }, dz = [], frei = [], dunkel = [], so = [], ze = [], i, ms, T, th, s, e, a, m;
    function mo(i) { var T = tt(t + i * 300000); return alt(mondEnu(T, lst(t + i * 300000, ort.lon), la)); }
    for (i = 0; i < N; i++) {
      ms = t + i * STEP * 60000; T = tt(ms); th = lst(ms, ort.lon);
      s = alt(enu(ekl(sonneLon(T), 0, T), th, la)); e = enu(g, th, la); a = alt(e);
      var ok = s <= -18 && a >= MINALT;
      m = ok || voll ? mo(i) : 0;
      dunkel.push(s <= -18); dz.push(ok); frei.push(ok && m <= 0); so.push(s); ze.push(a);
      if (voll) { n.gaz.push(az(e)); n.moon.push(m); }
    }
    if (voll) { n.sun = so; n.gc = ze; }
    var fd = function (i) { return -18 - so[i]; }, fz = function (i) { return Math.min(fd(i), ze[i] - MINALT); }, fr = function (i) { return Math.min(fz(i), -mo(i)); };
    n.dl = lauf(dunkel); n.dunkel = !!n.dl; n.dlz = rand(n.dl, fd);
    n.dz = lauf(dz); n.dzz = rand(n.dz, fz); n.frei = lauf(frei); n.freiz = rand(n.frei, fr);
    n.dzMin = n.dz ? Math.floor((n.dzz[1] - n.dzz[0]) * STEP + 0.01) : 0; n.min = n.frei ? Math.floor((n.freiz[1] - n.freiz[0]) * STEP + 0.01) : 0;
    n.ph = phase(t + 43200000);
    n.urteil = n.min >= GUT ? 2 : (n.min >= TEIL || (n.dzMin >= GUT && n.ph.k <= 0.25)) ? 1 : 0;
    return n;
  }

  /* ---------- Datum und Zeit ---------- */
  var MON = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    TAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  function plus(d, k) { var x = new Date(Date.UTC(d.y, d.m, d.d + k)); return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate() }; }
  function zz(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.y + '-' + zz(d.m + 1) + '-' + zz(d.d); }
  function wtag(d) { return new Date(Date.UTC(d.y, d.m, d.d)).getUTCDay(); }
  /* Abend der laufenden oder kommenden Nacht am gewählten Ort: vor 6 Uhr früh zählt noch der Vortag */
  function heute() { var x = new Date(teile(Date.now(), S.ort.tz) - 6 * 3600000); return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate() }; }
  function nachtName(d) {
    var e = plus(d, 1);
    return d.m === e.m ? d.d + './' + e.d + '. ' + MON[d.m] + ' ' + d.y : d.d + '. ' + MON[d.m] + '/' + e.d + '. ' + MON[e.m] + ' ' + e.y;
  }
  var FMT = {};
  function uhr(ms) {
    var z = S.ort.tz;
    if (!FMT[z]) {
      try { FMT[z] = new Intl.DateTimeFormat('de-AT', { timeZone: z || undefined, hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) { FMT[z] = new Intl.DateTimeFormat('de-AT', { hour: '2-digit', minute: '2-digit', hour12: false }); }
    }
    return FMT[z].format(new Date(ms)).replace(/^24/, '00');
  }
  function datumDort(ms) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: S.ort.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)); } catch (e) { return new Date(ms).toISOString().slice(0, 10); } }
  function dauer(m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + ' Std.' + (r ? ' ' + r + ' Min.' : '') : r + ' Min.'; }
  function spanne(t, z) { return z[1] - z[0] >= N - 2 ? 'ganztägig' : uhr(Math.ceil((t + z[0] * 300000) / 60000 - 0.02) * 60000) + ' bis ' + uhr(Math.floor((t + z[1] * 300000) / 60000 + 0.02) * 60000); }
  function kurzR(a) { return ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][Math.round(a / 45) % 8]; }
  function richtung(a) { return ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'][Math.round(a / 45) % 8]; }
  function phName(p, tg) {
    var k = p.d, m = tg && marken(tg.y, tg.m)[iso(tg)]; if (m) { return m + 'mond'; }
    return k < 82 ? 'Zunehmende Sichel' : k < 98 ? 'Zunehmender Halbmond' : k < 180 ? 'Zunehmender Mond' : k < 262 ? 'Abnehmender Mond' : k < 278 ? 'Abnehmender Halbmond' : 'Abnehmende Sichel';
  }
  var MARK = {};
  function marken(y, m) {         /* genauer Zeitpunkt von Neu- und Vollmond, Datum am gewählten Ort */
    var key = [y, m, S.ort.tz].join('/'), o = {}, tage = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), i; if (MARK[key]) { return MARK[key]; }
    for (i = -1; i <= tage + 1; i++) {
      [0, 180].forEach(function (w) {
        var f = function (t) { return mod(phase(t).d - w + 180, 360) - 180; }, a = Date.UTC(y, m, i, 12), b = a + 86400000, k, q;
        if (f(a) < 0 && f(b) >= 0 && f(b) < 90) { for (k = 0; k < 14; k++) { q = (a + b) / 2; if (f(q) < 0) { a = q; } else { b = q; } } o[datumDort(b)] = w ? 'Voll' : 'Neu'; }
      });
    }
    return (MARK[key] = o);
  }
  function zahl(x) { return String(x).replace('.', ','); }

  /* ---------- Zustand ---------- */
  var S = { ort: { name: 'Schärding', land: 'Oberösterreich, Österreich', lat: 48.46, lon: 13.43, tz: 'Europe/Vienna' }, d: null, i: 0, n: null, mon: null };
  S.d = heute(); S.mon = { y: S.d.y, m: S.d.m };

  function mondSvg(p, gr) {
    var r = 10, k = p.k, zu = p.d < 180, rechts = S.ort.lat >= 0 ? zu : !zu, x = (Math.abs(1 - 2 * k) * r).toFixed(2);
    var a = rechts ? 1 : 0, b = k < 0.5 ? 1 - a : a;
    return '<svg viewBox="-12 -12 24 24" width="' + gr + '" height="' + gr + '" aria-hidden="true"><circle r="10" class="mo0"/><path class="mo1" d="M0-10A10 10 0 0 ' + a + ' 0 10A' + x + ' 10 0 0 ' + b + ' 0-10Z"/></svg>';
  }

  /* ---------- Urteil in Worten ---------- */
  function grund(n) {
    var o = S.ort, max = 90 - Math.abs(o.lat + 29), f = n.frei;
    if (max < MINALT) { return (max > 0 ? 'Von hier aus steigt das Zentrum der Milchstraße nur ' + Math.round(max) + '° über den Horizont.' : 'Von hier aus geht das Zentrum der Milchstraße nie auf.') + ' Du brauchst einen Ort weiter südlich.'; }
    if (n.urteil === 2) {
      return 'Das Zentrum steht ' + dauer(n.min) + ' lang im dunklen, mondfreien Himmel.';
    }
    if (n.urteil === 1) {
      if (n.min >= TEIL) { return 'Das Zeitfenster dauert nur ' + n.min + ' Minuten. ' + (n.dzMin >= n.min + 20 ? 'Den Rest der Zeit stört der Mond.' : 'Bereite alles vorher vor.'); }
      return 'Der Mond steht am Himmel, ist aber nur zu ' + Math.round(n.ph.k * 100) + ' % beleuchtet. Das Zentrum bleibt sichtbar, mit weniger Kontrast.';
    }
    if (!n.dunkel) { return 'In dieser Nacht wird es hier nie ganz dunkel. Die Sonne sinkt nicht 18° unter den Horizont.'; }
    if (n.dzMin >= TEIL && n.ph.k > 0.25) { return 'Der Mond ist zu ' + Math.round(n.ph.k * 100) + ' % beleuchtet und steht am Himmel, während das Zentrum sichtbar wäre. Er überstrahlt die Milchstraße.'; }
    if (n.dz) { return 'Das Zeitfenster ist zu kurz. Das Zentrum steht nur kurz hoch genug, während es dunkel ist.'; }
    return 'Solange es dunkel ist, steht das Zentrum zu tief oder unter dem Horizont.';
  }
  function naechste(ab) {
    if (90 - Math.abs(S.ort.lat + 29) < MINALT) { return null; }
    for (var k = 1; k < 400; k++) { var d = plus(ab, k); if (nacht(d, S.ort).urteil === 2) { return d; } }
    return null;
  }

  /* ---------- Ausgabe ---------- */
  function rechne() {
    var n = S.n = nacht(S.d, S.ort, true), i, f = n.frei && n.min >= TEIL ? n.frei : n.urteil ? n.dz : null;
    S.fen = f; S.fz = !f ? null : f === n.frei ? n.freiz : n.dzz;
    /* sichtbarer Zeitraum: Sonnenuntergang bis Sonnenaufgang */
    var l = lauf(n.sun.map(function (s) { return s < -0.8; }));
    S.von = l ? l[0] : 0; S.bis = l ? l[1] - 1 : N - 1;
    if (f) { S.i = Math.round((f[0] + f[1] - 1) / 2); } else {
      var b = -1e9; S.i = S.von;
      for (i = S.von; i <= S.bis; i++) { var w = n.gc[i] - Math.max(0, n.sun[i] + 18) * 4; if (w > b) { b = w; S.i = i; } }
    }
    $('p-datum').value = iso(S.d);
    urteil();
    var r = $('p-zeit'); r.min = S.von; r.max = S.bis;
    S.ziel = S.i; spur(); balken(); kalender(); wetterZeigen(); fahrt(); laden2();
  }

  /* Großes Urteil und Checkliste (mit Wetter, wenn geladen) */
  function urteil() {
    var n = S.n, f = S.fen, w = S.wn = wetterNacht(S.d, n), zu = w && w.note === 0 && n.urteil > 0, maessig = w && w.note === 1 && n.urteil > 0, u = $('p-urteil'), st = zu ? 0 : maessig ? 1 : n.urteil;
    u.className = 'pl-u u' + st;
    $('p-wort').textContent = zu ? w.art : ['Passt nicht', 'Passt mit Abstrichen', 'Passt'][st];
    var ab = abstand(S.d); $('p-nacht').textContent = (S.start ? 'Heute passt es nicht. Nächste passende Nacht ' : '') + (ab === 0 ? 'Heute Nacht: ' : ab === 1 ? (S.start ? 'morgen: ' : 'Morgen: ') : ab > 1 ? (S.start ? 'in ' : 'In ') + ab + ' Tagen: ' : 'Schon vorbei: ') + TAG[wtag(S.d)] + ', ' + nachtName(S.d) + ', ' + S.ort.name;
    $('p-grund').textContent = zu ? 'Die Milchstraße stünde richtig, aber das Wetter spielt nicht mit: ' + w.grund + '.' : maessig ? (n.urteil === 2 ? 'Die Milchstraße steht richtig, aber das Wetter ist nicht ideal: ' + w.grund + '.' : grund(n) + ' Dazu kommt das Wetter: ' + w.grund + '.') : grund(n) + (w && n.urteil ? ' Das Wetter passt auch.' : '');
    var z = $('p-beste'); z.hidden = !f; if (f) { z.textContent = (zu ? 'Zeitfenster ohne Wetter: ' : 'Beste Zeit: ') + spanne(n.t, S.fz) + (S.fz[1] - S.fz[0] >= N - 2 ? '' : ' Uhr'); }
    var g = $('p-weiter'), nx = null, gutW = false, i, dd, nn, ww;
    if (st < 2) {
      if (w) { for (i = 0; i < WTAGE && !nx; i++) { dd = plus(heute(), i); if (iso(dd) <= iso(S.d)) { continue; } nn = nacht(dd, S.ort, true); ww = wetterNacht(dd, nn); if (nn.urteil === 2 && ww && ww.note === 2) { nx = dd; gutW = true; } } }
      if (!nx) { dd = S.d; if (w && n.urteil === 2) { dd = plus(heute(), WTAGE); if (iso(dd) < iso(S.d)) { dd = S.d; } } var nk = wkey() + iso(dd); if (S.nk !== nk) { S.nk = nk; S.nv = naechste(dd); } nx = S.nv; }
    }
    S.nx = nx; g.hidden = !nx; if (nx) { g.textContent = (gutW ? 'Nächste Nacht mit gutem Wetter: ' : 'Nächste passende Nacht: ') + nachtName(nx); }
    var c = [], dl = n.dl, dz = n.dz;
    if (dz) {
      var a = richtung(n.gaz[dz[0]]), e = richtung(n.gaz[dz[1] - 1]), h = Math.max.apply(null, n.gc.slice(dz[0], dz[1]));
      c.push([n.dzMin >= GUT ? 2 : n.dzMin >= TEIL ? 1 : 0, 'Milchstraße', 'Bis ' + Math.round(h) + '° hoch', 'Schau nach ' + (a === e ? a : a + ' bis ' + e) + '.' + (h < 25 ? ' So tief schluckt die Luft Licht: Bei klarem Himmel kommen rund ' + Math.round(durchlass(h) * 10) * 10 + ' % an.' : '')]);
    } else { c.push([0, 'Milchstraße', 'Zentrum nicht zu sehen', 'Im Dunkeln steht es nie 5° hoch.']); }
    c.push(dl ? [2, 'Dunkelheit', spanne(n.t, n.dlz), 'So lange ist es ganz dunkel.'] : [0, 'Dunkelheit', 'Nie ganz dunkel', 'Die Sonne sinkt nicht tief genug.']);
    var stoert = dz ? n.min < n.dzMin - 5 : null;
    c.push([!dz ? -2 : n.min >= GUT || !stoert ? 2 : n.min >= TEIL || n.ph.k <= 0.25 ? 1 : 0, 'Mond', phName(n.ph, S.d) + ', ' + Math.round(n.ph.k * 100) + ' %', !dz ? 'Spielt in dieser Nacht keine Rolle.' : !stoert ? 'Er stört nicht.' : n.min >= GUT ? 'Zur besten Zeit ist er weg.' : n.min ? 'Er stört einen Teil der Zeit.' : 'Er steht die ganze Zeit am Himmel.']);
    var hier = W.key === wkey();
    c.push(w ? [w.note, 'Wetter', w.wort, w.kurz] : [-1, 'Wetter'].concat(vergangen(S.d) ? ['Nacht ist vorbei', 'Wähle eine kommende Nacht.'] : !wetterMoeglich(S.d) ? ['Noch keine Vorhersage', 'Ab ' + tagKurz(plus(S.d, -WTAGE + 1)) + ' verfügbar.'] :
      hier && W.st === 'lädt' ? ['Wird geladen', 'Einen Moment.'] : hier && W.st === 'fehler' ? ['Nicht erreichbar', 'Versuch es unten noch einmal.'] : hier && W.met ? ['Keine Werte', 'Für diese Nacht fehlt die Vorhersage.'] : ['Noch nicht geladen', 'Tippe unten auf „Wetter laden“.']));
    var ul = $('p-checks'); ul.textContent = '';
    c.forEach(function (x) {
      var li = document.createElement('li'), t = x[0] === -2 ? 'egal' : x[0] < 0 ? 'offen' : ['stört', 'geht so', 'gut'][x[0]]; li.className = 'c' + (x[0] < 0 ? 'x' : x[0]);
      [['span', t], ['b', x[1]], ['strong', x[2]], ['p', x[3]]].forEach(function (y) { var el = document.createElement(y[0]); el.textContent = y[1]; li.appendChild(el); }); ul.appendChild(li);
    });
  }

  /* ---------- Wetter (nur nach Tipp auf „Wetter laden“) ---------- */
  var W = { an: false, key: '', met: null, sicht: null, bis: 0, st: '' }, WTAGE = 9;
  function wkey() { return S.ort.lat.toFixed(2) + ',' + S.ort.lon.toFixed(2); }
  function tagKurz(d) { return d.d + '. ' + MON[d.m] + (d.y !== heute().y ? ' ' + d.y : ''); }
  function abstand(d) { var h = heute(); return Math.round((Date.UTC(d.y, d.m, d.d) - Date.UTC(h.y, h.m, h.d)) / 86400000); }
  function vergangen(d) { return abstand(d) < 0; }
  function wetterMoeglich(d) { var a = abstand(d); return a >= 0 && a < WTAGE; }
  function wert(reihe, ms) {      /* zwischen zwei Vorhersagezeiten geradlinig */
    if (!reihe || !reihe.length || ms < reihe[0].t - 3600000 || ms > reihe[reihe.length - 1].t) { return null; }
    var i = 0; while (i < reihe.length - 2 && reihe[i + 1].t <= ms) { i++; }
    var a = reihe[i], b = reihe[i + 1] || a, x = b.t > a.t ? Math.max(0, Math.min(1, (ms - a.t) / (b.t - a.t))) : 0, o = {};
    if (b.t - a.t > 7 * 3600000) { return null; }
    Object.keys(a).forEach(function (k) { o[k] = typeof a[k] === 'number' && typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * x : null; });
    if (a.regen !== undefined) { o.regen = a.regen; }   /* Niederschlag gilt für den ganzen folgenden Zeitraum */
    return o;
  }
  function guete(v) {             /* 0 schlecht, 1 mittel, 2 gut: gilt für Urteil, Balken und Leiste */
    var c = Math.round(v.wolken), nb = v.nebel || 0, si = typeof v.sicht === 'number' ? v.sicht : 99;
    return c >= 60 || nb > 25 || si < 4 || v.regen >= 0.1 ? 0 : c > 25 || nb > 8 || si < 10 ? 1 : 2;
  }
  function gueteBei(ms) { var a = wert(W.met, ms), b = wert(W.sicht, ms); if (!a || a.wolken === null) { return null; } if (b) { a.sicht = b.sicht; } return guete(a); }
  function wetterNacht(d, n) {
    if (W.key !== wkey() || !W.met) { return null; }
    var f = (n.frei && n.min >= TEIL ? n.frei : n.dz), i, z = {}, k = {}, l, nass = 0, folge = 0, klarMax = 0;
    if (!f) { l = n.sun && n.sun.length ? lauf(n.sun.map(function (x) { return x <= -12; })) : null; f = l || [126, 162]; }
    for (i = f[0]; i <= f[1]; i++) {
      var a = wert(W.met, n.t + i * 300000), b = wert(W.sicht, n.t + i * 300000);
      if (a && b) { a.sicht = b.sicht; }
      if (a) { if (a.regen > nass) { nass = a.regen; } folge = a.wolken !== null && guete(a) === 2 ? folge + 1 : 0; klarMax = Math.max(klarMax, folge); Object.keys(a).forEach(function (q) { if (q !== 't' && a[q] !== null && !isNaN(a[q])) { z[q] = (z[q] || 0) + a[q]; k[q] = (k[q] || 0) + 1; } }); }
    }
    if (!k.wolken) { return null; }
    Object.keys(z).forEach(function (q) { z[q] /= k[q]; });
    var w = z; if (k.regen) { w.regen = nass; }
    var trueb = (w.nebel || 0) > 25 || (w.sicht !== undefined && w.sicht < 4), dunst = (w.nebel || 0) > 8 || (w.sicht !== undefined && w.sicht < 10), c = Math.round(w.wolken), kurzKlar = klarMax * STEP >= 30;
    w.note = guete(w); if (w.note === 0 && kurzKlar && !(w.regen >= 0.1)) { w.note = 1; w.zeitweise = true; }
    w.von = n.t + f[0] * 300000; w.bis = n.t + f[1] * 300000;
    w.wort = w.zeitweise ? 'Zeitweise klar' : w.regen >= 0.1 ? 'Niederschlag' : c >= 85 ? 'Bedeckt' : c >= 60 ? 'Stark bewölkt' : trueb ? 'Nebel oder Dunst' : c > 25 ? 'Teils wolkig' : dunst ? 'Leicht dunstig' : c > 10 ? 'Fast klar' : 'Klar';
    w.art = w.regen >= 0.1 ? 'Zu nass' : c >= 60 ? 'Zu bewölkt' : 'Zu trüb';
    w.kurz = c + ' % Wolken' + (w.sicht !== undefined ? ', Sicht ' + km(w.sicht) : '') + '.';
    w.grund = w.zeitweise ? 'im Schnitt ' + c + ' % Wolken, aber zeitweise klar' : w.regen >= 0.1 ? 'es ist Niederschlag vorhergesagt' : c >= 60 ? c + ' % Wolken' : trueb ? 'es ist Nebel oder Dunst vorhergesagt' : c > 25 ? c + ' % Wolken' : 'die Luft ist leicht dunstig';
    return w;
  }
  function km(x) { return x < 1 ? 'unter 1 km' : x < 10 ? zahl(x.toFixed(1)) + ' km' : x >= 50 ? 'über 50 km' : Math.round(x) + ' km'; }
  function truebe(ms) { if (W.key !== wkey() || !W.met) { return 0; } var a = wert(W.met, ms); return a && a.wolken !== null ? a.wolken / 100 : 0; }
  function holen(url, ok, fehler) {
    var x = new XMLHttpRequest(); x.open('GET', url); x.timeout = 20000;
    x.onload = function () { var j = null; if (x.status >= 200 && x.status < 300) { try { j = JSON.parse(x.responseText); } catch (e) { j = null; } } if (j) { ok(j, x); } else { fehler(x.status); } };
    x.onerror = x.ontimeout = function () { fehler(0); }; x.send();
  }
  function metLesen(j) {
    if (!j.properties.timeseries.length) { throw new Error('leer'); }
    return j.properties.timeseries.map(function (e) {
      var d = e.data.instant.details, r = e.data.next_1_hours || null, r6 = e.data.next_6_hours || null, q = function (v) { return typeof v === 'number' ? v : null; };
      return { t: Date.parse(e.time), wolken: q(d.cloud_area_fraction), tief: q(d.cloud_area_fraction_low), mittel: q(d.cloud_area_fraction_medium), hoch: q(d.cloud_area_fraction_high), nebel: q(d.fog_area_fraction), feuchte: q(d.relative_humidity), temp: q(d.air_temperature), tau: q(d.dew_point_temperature), wind: d.wind_speed === undefined ? null : d.wind_speed * 3.6,
        regen: r && r.details ? q(r.details.precipitation_amount) : r6 && r6.details && typeof r6.details.precipitation_amount === 'number' ? r6.details.precipitation_amount / 6 : null };
    });
  }
  function laden2(neu) {
    if (!W.an) { return; } var key = wkey(); if (!neu && W.key === key && (W.st === 'lädt' || Date.now() < W.bis)) { return; }
    W.key = key; W.met = W.sicht = null; W.st = 'lädt'; W.vs = 'lädt'; W.station = ''; W.bis = Date.now() + 1800000; allesNeu();
    var la = S.ort.lat.toFixed(2), lo = S.ort.lon.toFixed(2);
    if (window.PLANER_BEISPIEL) { var bsp = window.PLANER_BEISPIEL(); W.met = metLesen(bsp.met); W.sicht = bsp.sicht; W.station = bsp.station; W.st = W.vs = 'da'; allesNeu(); return; }
    holen('https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=' + la + '&lon=' + lo, function (j, x) {
      if (W.key !== key) { return; } try { W.met = metLesen(j); W.st = 'da'; } catch (e) { W.st = 'fehler'; W.bis = 0; allesNeu(); return; } var ex = Date.parse(x.getResponseHeader('Expires') || ''); if (ex > W.bis) { W.bis = ex; } allesNeu();
    }, function () { if (W.key === key) { W.st = 'fehler'; W.bis = 0; allesNeu(); } });
    var h = new Date(Date.now() - 3600000), e = new Date(Date.now() + 10.5 * 86400000);
    holen('https://api.brightsky.dev/weather?lat=' + la + '&lon=' + lo + '&date=' + h.toISOString().slice(0, 13) + ':00Z&last_date=' + e.toISOString().slice(0, 13) + ':00Z&max_dist=60000', function (j) {
      if (W.key !== key) { return; } if (!Array.isArray(j.weather)) { W.vs = 'fehler'; if (W.met) { wetterZeigen(); } return; }
      W.sicht = j.weather.map(function (v) { return { t: Date.parse(v.timestamp), sicht: typeof v.visibility === 'number' ? v.visibility / 1000 : null }; }).filter(function (v) { return v.sicht !== null; });
      var q = (j.sources || []).filter(function (v) { return v.observation_type === 'forecast'; })[0]; W.station = q ? q.station_name + ', ' + Math.round(q.distance / 1000) + ' km entfernt' : ''; W.vs = W.sicht.length ? 'da' : 'keine'; if (W.met) { allesNeu(); }
    }, function (st) { if (W.key === key) { W.vs = st === 404 ? 'keine' : 'fehler'; if (W.met) { wetterZeigen(); } } });
  }
  function allesNeu() { urteil(); balken(); wetterZeigen(); bild(); }
  function wetterZeigen() {
    var da = W.key === wkey() && W.met, k = $('w-knopf'), t = $('w-text'), g = $('w-werte'), st = $('w-tage'), w = S.wn;
    k.hidden = !!da || (W.an && W.st === 'lädt'); k.textContent = W.st === 'fehler' ? 'Noch einmal versuchen' : 'Wetter laden'; $('w-hinweis').hidden = k.hidden;
    g.textContent = ''; st.textContent = ''; $('w-stand').hidden = !da;
    if (!da) { t.textContent = W.an && W.st === 'lädt' ? 'Wetter wird geladen …' : W.st === 'fehler' && W.key === wkey() ? 'Das Wetter ist gerade nicht erreichbar. Alles andere stimmt trotzdem.' : 'Wolken, Luft und Sichtweite für ' + S.ort.name + ', für die nächsten ' + WTAGE + ' Nächte.'; return; }
    if (w) {
      t.textContent = TAG[wtag(S.d)] + ', Nacht ' + nachtName(S.d) + ', Durchschnitt von ' + uhr(w.von) + ' bis ' + uhr(w.bis) + ' Uhr';
      var ab = w.temp !== undefined && w.tau !== undefined ? w.temp - w.tau : null, luft = w.sicht !== undefined ? (w.sicht >= 25 ? 'Sehr klar' : w.sicht >= 10 ? 'Klar' : w.sicht >= 4 ? 'Dunstig' : 'Trüb') : null;
      var F = [['Wolken', Math.round(w.wolken) + ' %', w.tief !== undefined ? 'davon tiefe Wolken: ' + Math.round(w.tief) + ' %' : ''],
        ['Niederschlag', w.regen === undefined ? 'keine Angabe' : w.regen < 0.1 ? 'Keiner' : zahl(w.regen.toFixed(1)) + ' mm', w.regen >= 0.1 ? 'höchstens pro Stunde' : ''],
        ['Sichtweite', w.sicht !== undefined ? km(w.sicht) : 'keine Angabe', w.sicht !== undefined ? (W.station ? 'Station ' + W.station : '') : W.vs === 'lädt' ? 'wird geladen' : W.vs === 'fehler' ? 'Dienst gerade nicht erreichbar' : W.vs === 'keine' ? 'Keine Station im Umkreis von 60 km' : 'für diese Nacht nicht vorhanden'],
        ['Luft', luft || (w.feuchte > 90 ? 'Feucht' : w.feuchte > 70 ? 'Mäßig feucht' : 'Trocken'), w.feuchte !== undefined ? Math.round(w.feuchte) + ' % Luftfeuchte' : ''],
        ['Nebel', w.nebel !== undefined ? Math.round(w.nebel) + ' %' : 'keine Angabe', w.nebel !== undefined ? 'der Umgebung im Nebel' : 'nur für die ersten Tage verfügbar'],
        ['Tau auf der Linse', ab === null ? 'keine Angabe' : ab < 2 ? 'Ja, rechne damit' : ab < 4 ? 'Möglich' : 'Kaum', ab !== null && ab < 4 ? 'Nimm eine Objektivheizung mit.' : ''],
        ['Temperatur', w.temp !== undefined ? zahl(w.temp.toFixed(0)).replace('-0', '0').replace('-', '−') + ' °C' : 'keine Angabe', ''],
        ['Wind', w.wind !== undefined ? Math.round(w.wind) + ' km/h' : 'keine Angabe', w.wind > 25 ? 'Beschwere dein Stativ.' : 'Kein Problem fürs Stativ.']];
      F.forEach(function (x) { var e = document.createElement('div'); [['dt', x[0]], ['dd', x[1]], ['dd', x[2]]].forEach(function (y, i) { if (!y[1]) { return; } var q = document.createElement(y[0]); q.textContent = y[1]; if (i === 2) { q.className = 'kl'; } e.appendChild(q); }); g.appendChild(e); });
    } else { t.textContent = vergangen(S.d) ? 'Diese Nacht ist vorbei. Tippe auf eine der nächsten Nächte.' : wetterMoeglich(S.d) ? 'Für diese Nacht liegen keine Werte vor.' : 'Für die Nacht ' + nachtName(S.d) + ' gibt es noch keine Vorhersage. Sie kommt rund 9 Tage vorher, also ab ' + tagKurz(plus(S.d, -WTAGE + 1)) + '. Hier siehst du die nächsten Nächte.'; }
    var h = heute();
    for (var i = 0; i < WTAGE; i++) {
      var d = plus(h, i), n = nacht(d, S.ort, true), v = wetterNacht(d, n), b = document.createElement('button'), gut = v && v.note === 2 && n.urteil === 2; if (!v) { continue; }
      b.type = 'button'; b.setAttribute('data-k', i); b.className = 'w' + v.note + (gut ? ' top' : ''); b.setAttribute('aria-pressed', String(iso(d) === iso(S.d)));
      [['b', i === 0 ? 'Heute' : TAG[wtag(d)].slice(0, 2) + ' ' + d.d + '.'], ['i', ''], ['span', v.wort], ['small', Math.round(v.wolken) + ' % Wolken'], ['em', n.urteil === 2 ? 'Milchstraße passt' : n.urteil ? 'Milchstraße teils' : 'Milchstraße nicht']].forEach(function (y) { var q = document.createElement(y[0]); q.textContent = y[1]; if (y[0] === 'i') { q.style.setProperty('--w', Math.round(v.wolken) + '%'); } b.appendChild(q); }); st.appendChild(b);
    }
  }

  function stueck(el, test) {
    el.textContent = ''; var s = -1, i, w = S.bis - S.von || 1;
    for (i = S.von; i <= S.bis + 1; i++) {
      var on = i <= S.bis && test(i);
      if (on && s < 0) { s = i; }
      if (!on && s >= 0) { var b = document.createElement('i'); b.style.left = (s - S.von) / w * 100 + '%'; b.style.width = Math.max(0.6, (Math.min(i, S.bis) - s) / w * 100) + '%'; el.appendChild(b); s = -1; }
    }
  }
  function balken() {
    var n = S.n;
    stueck($('b-dunkel'), function (i) { return n.sun[i] <= -18; });
    stueck($('b-gc'), function (i) { return n.gc[i] >= MINALT; });
    stueck($('b-mond'), function (i) { return n.moon[i] <= 0; });
    var wd = !!S.wn, wl = function (i) { return gueteBei(n.t + i * 300000) === 2; }; $('b-wolken').hidden = $('b-wolken-n').hidden = !wd;
    if (wd) { stueck($('b-wolken'), wl); }
    stueck($('b-gut'), function (i) { return n.sun[i] <= -18 && n.gc[i] >= MINALT && n.moon[i] <= 0 && (!wd || wl(i)); });
    var sz = rand([S.von, S.bis + 1], function (i) { return -0.833 - n.sun[i]; });
    $('p-auf').textContent = 'Sonnenuntergang ' + uhr(n.t + sz[0] * 300000);
    $('p-unter').textContent = 'Sonnenaufgang ' + uhr(n.t + sz[1] * 300000);
    var st = $('p-stunden'), letzte = '', je = S.bis - S.von > 200 ? 3 : 1; st.textContent = '';
    for (var i = S.von; i <= S.bis; i++) {
      var u = uhr(n.t + i * 300000), hh = u.slice(0, 2);
      if (letzte && hh !== letzte && +hh % je === 0) { var b = document.createElement('span'); b.textContent = +hh; b.style.left = (i - S.von) / (S.bis - S.von || 1) * 100 + '%'; if (+hh % 2) { b.className = 'un'; } st.appendChild(b); }
      letzte = hh;
    }
    var pol = S.bis - S.von >= N - 2; $('p-auf').hidden = $('p-unter').hidden = pol;
  }
  function zeit() {
    var n = S.n, i = Math.round(S.i), u = uhr(n.t + i * 300000), h = n.gc[i], t;
    t = h >= 0 ? 'Zentrum ' + Math.round(h) + '° hoch im ' + richtung(n.gaz[i]) : 'Zentrum unter dem Horizont';
    t += n.sun[i] > -0.83 ? ', Tageslicht' : n.sun[i] > -18 ? ', Dämmerung' : ''; t += n.moon[i] > 0 ? ', Mond am Himmel' : '';
    $('p-uhr').textContent = u + ' Uhr'; $('p-lage').textContent = t;
    $('p-zeit').setAttribute('aria-valuetext', u + ' Uhr, ' + t);
    $('p-zeit').value = i; $('p-strich').style.left = (S.i - S.von) / (S.bis - S.von || 1) * 100 + '%';
    bild();
  }

  /* ---------- Animation: die Nacht läuft ab ---------- */
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0, laeuft = false;
  function halt() { if (raf) { cancelAnimationFrame(raf); raf = 0; } laeuft = false; $('p-play').setAttribute('aria-pressed', 'false'); $('p-play').setAttribute('aria-label', 'Nacht abspielen'); }
  function fahrt() {              /* nach jeder Auswahl: vom Abend zur besten Zeit gleiten */
    halt(); if (ruhig) { zeit(); return; }
    var a = null, von = S.von, d = Math.min(3200, 900 + (S.ziel - von) * 22);
    S.i = von; zeit();
    (function f(t) { if (t) { if (a === null) { a = t; } var x = Math.min(1, (t - a) / d); S.i = von + (S.ziel - von) * (1 - Math.pow(1 - x, 3)); zeit(); if (x === 1) { raf = 0; return; } } raf = requestAnimationFrame(f); })(0);
  }
  function spielen() {
    var war = laeuft; halt(); if (war) { return; }
    laeuft = true; $('p-play').setAttribute('aria-pressed', 'true'); $('p-play').setAttribute('aria-label', 'Animation anhalten');
    if (S.i >= S.bis - 1) { S.i = S.von; }
    var a = null, v = (S.bis - S.von) / 14000;
    (function f(t) { if (t) { if (a !== null) { S.i = Math.min(S.bis, S.i + Math.min(100, t - a) * v); zeit(); } a = t; if (S.i >= S.bis) { halt(); return; } } raf = requestAnimationFrame(f); })(0);
  }

  /* ---------- Mondkalender ---------- */
  function kalender() {
    var y = S.mon.y, m = S.mon.m, erst = { y: y, m: m, d: 1 }, vor = (wtag(erst) + 6) % 7, tage = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), h = heute(), out = '', i, d, n, p;
    $('k-titel').textContent = MON[m] + ' ' + y;
    for (i = 0; i < vor; i++) { out += '<span></span>'; }
    var mk = marken(y, m);
    for (i = 1; i <= tage; i++) {
      d = { y: y, m: m, d: i }; n = nacht(d, S.ort); p = n.ph;
      var mark = mk[iso(d)] || '';
      out += '<button type="button" data-d="' + i + '" class="u' + n.urteil + (iso(d) === iso(h) ? ' heute' : '') + '" aria-pressed="' + (iso(d) === iso(S.d)) + '" aria-label="' + i + '. ' + MON[m] + ', ' + ['passt nicht', 'passt mit Abstrichen', 'passt'][n.urteil] + ', ' + phName(p, d) + ', ' + Math.round(p.k * 100) + ' %">' +
        '<b>' + i + '</b>' + mondSvg(p, 26) + '<small>' + (mark ? mark + '<span>mond</span>' : Math.round(p.k * 100) + ' %') + '</small></button>';
    }
    $('k-tage').innerHTML = out;
  }

  /* ---------- Himmelsbild ---------- */
  var cv = $('p-bild'), cx = cv.getContext('2d'), sterne = [], band = [], staub = [], seed = 7, SP, SD;
  var SCHRIFT = getComputedStyle(document.body).fontFamily;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function gauss() { return (rnd() + rnd() + rnd() + rnd() - 2) * 0.87; }
  function gal(l, b) {            /* galaktisch -> äquatorial (J2000) */
    l *= R; b *= R; var x = cos(b) * cos(l), y = cos(b) * sin(l), z = sin(b);
    return [-0.0548756 * x + 0.4941094 * y - 0.8676661 * z, -0.8734371 * x - 0.4448296 * y - 0.1980764 * z, -0.4838350 * x + 0.7469822 * y + 0.4559838 * z];
  }
  (function () {
    var i, l, f, z;
    (window.STERNE || '').split(';').forEach(function (x) { x = x.split(','); if (x[2] !== undefined) { sterne.push([vec(x[0] / 100 * R, x[1] / 100 * R), x[2] / 10]); } });
    for (i = 0; i < 1500; i++) { l = i < 650 ? gauss() * 26 : rnd() * 360 - 180; f = Math.exp(-l * l / 1800); band.push([gal(l, gauss() * (5 + 7 * f)), 3 + rnd() * 5, 0.05 + 0.13 * f, f]); }
    for (i = 0; i < 260; i++) { l = gauss() * 45; staub.push([gal(l, 1.2 * sin(l / 7) + gauss() * 1.6), 1.2 + rnd() * 2.4, 0.16 + rnd() * 0.2]); }
    function sprite(c) { var k = document.createElement('canvas'), g, q; k.width = k.height = 64; q = k.getContext('2d'); g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(' + c + ',1)'); g.addColorStop(0.4, 'rgba(' + c + ',.42)'); g.addColorStop(1, 'rgba(' + c + ',0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return k; }
    SP = [sprite('150,170,215'), sprite('255,206,150')]; SD = sprite('10,9,14');
  })();
  function misch(a, b, t) { t = Math.max(0, Math.min(1, t)); return 'rgb(' + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(',') + ')'; }
  /* Himmel per Grafikkarte: jeder Bildpunkt wird in galaktische Koordinaten umgerechnet */
  var gl = null, U = {}, gv = $('p-himmel');
  (function () {
    var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', FS = [
      'precision highp float;uniform vec2 res;uniform float bo,k,az,th,la,dk,mo,fo,wo2,neb,zeit,lf0;uniform mat3 GP;uniform vec3 sd,md,gd;uniform sampler2D tx,lf,ln,lm;',
      'float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
      'float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}',
      'float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}',
      'float sonne(){return clamp((asin(clamp(sd.z,-1.,1.))*57.3+18.)/18.,0.,1.);}',
      'vec3 daempf(float u){float a=max(asin(clamp(u,0.,1.))*57.3,0.),X=1./(max(u,0.)+.15*pow(a+3.885,-1.253));return exp(-.921*vec3(.14,.20,.31)*(1.+2.*neb)*(min(X,30.)-1.));}',
      'vec3 luft(vec3 d){float u=max(d.z,0.),hi=pow(clamp(1.-u*1.35,0.,1.),3.);',
      ' vec3 na=mix(vec3(.011,.016,.036),vec3(.046,.056,.088),hi)+mo*mix(vec3(.04,.062,.115),vec3(.085,.11,.155),hi);na*=1.35;na+=vec3(.008,.026,.016)*exp(-pow((u-.17)/.09,2.));',
      ' float t=sonne(),a=.5+.5*dot(normalize(d.xy+1e-5),normalize(sd.xy+1e-5));vec3 wa=vec3(1.,.46,.20)*exp(-u*7.)*pow(a,3.)+vec3(.55,.24,.36)*exp(-u*3.2)*.45*(.4+.6*a);',
      ' vec3 tag=mix(vec3(.15,.28,.52),vec3(.62,.68,.74),hi)+wa*.6;return mix(na+wa*t*t*1.1+vec3(.05,.09,.19)*t*t*t,tag,1.-smoothstep(0.,1.,dk));}',
      'vec3 himmel(vec3 d,float lod){vec3 c=luft(d);float u=max(d.z,0.);float hh=u*cos(la)-d.y*sin(la);vec3 v=vec3(hh*cos(th)-d.x*sin(th),hh*sin(th)+d.x*cos(th),d.y*cos(la)+u*sin(la));vec3 g=GP*v;',
      ' float b=asin(clamp(g.z,-1.,1.)),l=atan(g.y,g.x),ld=l*57.29578,bd=b*57.29578,kr=pow(dk,2.5)*(1.-.88*sqrt(mo))*smoothstep(-.01,.13,u);',
      ' if(kr>.003){float in1=smoothstep(-22.,-13.,ld)*(1.-smoothstep(118.,142.,ld))*fo;vec3 m=vec3(0.);',
      '  if(in1<.999&&abs(b)<.75){float co=exp(-l*l/.32),w=mix(.085,.15,co),wo=fb(g*7.),fe=n(g*46.);float dd=exp(-b*b/(w*w))*(.2+.62*co)*(.45+1.1*wo)+exp(-(l*l/.045+b*b/.012))*.75;float x=(b-.022*sin(l*5.)-(wo-.5)*.09)/(.034+.03*fe);dd*=1.-clamp(exp(-x*x)*smoothstep(.34,.6,wo)*1.2,0.,.9);m=mix(vec3(.60,.68,.95),vec3(1.,.77,.55),clamp(co*1.05,0.,1.))*dd*.75;}',
      '  if(in1>.001&&abs(bd)<36.){vec2 uv=vec2((150.-ld)/174.,(36.-bd)/72.);vec3 p=texture2D(tx,uv,lod).rgb,gl=texture2D(tx,uv,4.5).rgb;p=pow(p,vec3(1.18))*1.42+gl*gl*.35;float y=dot(p,vec3(.3,.5,.2));p=mix(vec3(y),p,1.18);m=mix(m,p,in1);}c+=m*kr*daempf(d.z);}',
      ' float ma=dot(d,md);if(ma>.93&&md.z>-.05){vec3 q=d-md*ma;float ro=length(q)/.021;float hf=mo+.04;c+=vec3(.80,.86,1.)*(exp(-ro*.42)*.55+exp(-ro*.10)*.16)*hf;',
      '  if(ro<1.){vec3 no=normalize(q/.021-md*sqrt(max(0.,1.-ro*ro)));float li=smoothstep(-.03,.12,dot(no,sd));float kra=.74+.36*fb(no*3.1+2.)-.16*smoothstep(.5,.62,n(no*2.3+9.));vec3 mk=vec3(1.,.97,.90)*kra*li+vec3(.045,.055,.075);c=mix(c,mk,smoothstep(1.,.93,ro));}}',
      ' if(wo2>.02){vec2 p=d.xy/(u+.16)*1.15;float a=fb(vec3(p+zeit*.012,zeit*.006)),b2=fb(vec3((p+md.xy*.22)+zeit*.012,zeit*.006));float wd=smoothstep(1.0-wo2,1.34-wo2,a+.17)*smoothstep(-.02,.06,u+.02);float si=clamp((a-b2)*3.+.35,0.,1.);',
      '  vec3 wf=mix(vec3(.040,.046,.060),vec3(.085,.092,.11),a)+mo*(.05+.34*si)*vec3(.82,.9,1.)+sonne()*sonne()*vec3(.34,.20,.17);wf=mix(wf,vec3(.60,.62,.66)*(.7+.5*a),1.-smoothstep(0.,1.,dk));c=mix(c,wf,wd*.95);}',
      ' return c;}',
      'vec2 uvL(vec3 d){return vec2(fract(atan(d.x,d.y)/6.2831853),(8.-asin(clamp(d.z,-1.,1.))*57.29578)/42.);}',
      'vec3 land(vec2 uv,vec3 d){vec3 a=texture2D(lf,uv).rgb;a*=a;vec3 f=texture2D(ln,uv).rgb;vec3 no=vec3(f.xy*2.-1.,0.);no.z=sqrt(max(.02,1.-dot(no.xy,no.xy)));float r=exp(f.z*10.373);',
      ' float t=sonne(),ta=1.-smoothstep(0.,1.,dk);vec3 li=vec3(.050,.068,.115)*(.45+.55*no.z)*(1.-.35*wo2);li+=vec3(.30,.225,.155)*max(dot(no,gd),0.)*(1.-.88*sqrt(mo))*(1.-wo2)*step(0.,gd.z)*dk;',
      ' li+=vec3(.62,.76,1.)*max(dot(no,md),0.)*mo*.95*(1.-.75*wo2)*smoothstep(-.02,.10,md.z);li+=(vec3(.20,.26,.42)*no.z+vec3(.75,.36,.20)*max(dot(no,normalize(vec3(sd.xy,.16))),0.))*t*t*.55;li+=ta*(vec3(.40,.50,.66)*no.z+vec3(1.1,1.,.86)*max(dot(no,sd),0.));',
      ' vec3 c=sqrt(max(a*li*2.3,0.))*1.08;if(r<40.){float sp=pow(max(dot(reflect(d,no),md),0.),24.)*mo*(1.-wo2);c+=vec3(.7,.82,1.)*sp*.35;}',
      ' vec3 ho=luft(vec3(d.xy,.02));float ne=1.-exp(-r/(14000.*(1.-.93*neb)));c=mix(c,ho,ne*.92);',
      ' float ba=exp(-max(d.z,0.)*mix(95.,18.,neb))*smoothstep(60.,1400.,r)*(.35+.65*n(vec3(d.xy*9.,zeit*.03)))*(.42+.58*neb);return mix(c,ho*1.25+vec3(.012,.016,.024),ba*.75);}',
      'vec3 wasser(vec3 d){float t=2.25/max(-d.z,.0012);vec2 p=d.xy*t;float f=1./(1.+t*.02);vec2 e=vec2(.09,0.);',
      ' float a=n(vec3(p*1.3+zeit*.10,zeit*.35)),b=n(vec3((p+e.xy)*1.3+zeit*.10,zeit*.35)),c0=n(vec3((p+e.yx)*1.3+zeit*.10,zeit*.35));float a2=n(vec3(p*.21-zeit*.05,zeit*.12)),b2=n(vec3((p+e.xy*6.)*.21-zeit*.05,zeit*.12)),c2=n(vec3((p+e.yx*6.)*.21-zeit*.05,zeit*.12));',
      ' vec2 w=(vec2(b-a,c0-a)*.10*f+vec2(b2-a2,c2-a2)*.05/(1.+t*.004));vec3 r=normalize(vec3(d.xy+w,abs(-d.z+w.y*.9+w.x*.5)+.002));',
      ' vec2 uv=uvL(r);float co=texture2D(lm,uv).r;vec3 s=himmel(r,1.6);if(co>.01)s=mix(s,land(uv,r),co);float fr=.05+.95*pow(1.-clamp(-d.z,0.,1.),4.2);',
      ' vec3 c=s*fr*.88+luft(vec3(d.xy,.5))*.10*(1.-fr);c+=vec3(.86,.92,1.)*mo*(1.-.8*wo2)*step(-.02,md.z)*pow(max(dot(normalize(vec3(d.xy+w*7.,-d.z+abs(w.x)*5.)),md),0.),260.)*1.1;',
      ' float ne=1.-exp(-t/(9000.*(1.-.95*neb)));return mix(c,luft(vec3(d.xy,.02)),ne*.8);}',
      'void main(){vec2 q=vec2(gl_FragCoord.x-res.x*.5,gl_FragCoord.y-(res.y-bo))/(2.*k);float s=dot(q,q),f=(1.-s)/(1.+s),r=2.*q.x/(1.+s),u=2.*q.y/(1.+s);vec3 d=vec3(r*cos(az)+f*sin(az),f*cos(az)-r*sin(az),u);',
      ' vec3 c;if(lf0<.5){c=u>0.?himmel(d,0.):luft(vec3(d.xy,0.))*.35;}else{vec2 uv=uvL(d);float co=u>.139?0.:texture2D(lm,uv).r;if(co<.995)c=u>=0.?himmel(d,0.):wasser(d);if(co>.005)c=mix(c,land(uv,d),co);}',
      ' c=max(c,0.)*1.12;c=c*(1.+c*.12)/(1.+c*.28);vec2 v=gl_FragCoord.xy/res-.5;c*=1.-dot(v,v)*.42;c+=(h(vec3(gl_FragCoord.xy,fract(zeit)))-.5)*.014;gl_FragColor=vec4(c,1.);}'].join('\n');
    try {
      var o = { alpha: false, antialias: false, preserveDrawingBuffer: false }; gl = gv.getContext('webgl', o) || gv.getContext('experimental-webgl', o); if (!gl) { gv.hidden = true; return; }
      var P = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) { var q = gl.createShader(x[0]); gl.shaderSource(q, x[1]); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(q)); } gl.attachShader(P, q); });
      gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { throw new Error('link'); } gl.useProgram(P);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var l = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      ['res', 'bo', 'k', 'az', 'th', 'la', 'dk', 'mo', 'fo', 'wo2', 'GP', 'tx', 'neb', 'zeit', 'lf0', 'sd', 'md', 'gd', 'lf', 'ln', 'lm'].forEach(function (x) { U[x] = gl.getUniformLocation(P, x); });
      var ord = $('planer').getAttribute('data-szene').split('|'), da = 0;
      ord.forEach(function (src, nr) {
        var bi = new Image(); bi.onload = function () {
          if (!gl) { return; } var form = nr === 3 ? gl.LUMINANCE : gl.RGB; gl.activeTexture(gl.TEXTURE0 + nr); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, nr ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nr ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
          try { gl.texImage2D(gl.TEXTURE_2D, 0, form, form, gl.UNSIGNED_BYTE, bi); if (!nr) { gl.generateMipmap(gl.TEXTURE_2D); S.foto = 1; } else { da++; } if (da === 3) { S.land = 1; } bild(); leben(); } catch (e) { S.foto = S.foto || 0; }
        }; bi.src = src;
      });
      gv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; gv.hidden = true; bild(); });
    } catch (e) { gl = null; }
    if (!gl) { gv.hidden = true; }
  })();
  function galMat(T) {            /* Datum -> galaktisch, spaltenweise fuer WebGL */
    var p = praez(T), g = [-0.0548756, -0.8734371, -0.4838350, 0.4941094, -0.4448296, 0.7469822, -0.8676661, -0.1980764, 0.4559838], m = [], i, j;
    for (j = 0; j < 3; j++) { for (i = 0; i < 3; i++) { m.push(g[i * 3] * p[j * 3] + g[i * 3 + 1] * p[j * 3 + 1] + g[i * 3 + 2] * p[j * 3 + 2]); } }
    return m;
  }
  function zwischen(a, i) { var j = Math.min(N - 2, Math.floor(i)), t = i - j; return a[j] + (a[j + 1] - a[j]) * t; }
  function spur() {               /* Mittelrichtung der Ansicht: beste Zeit */
    S.az0 = S.n.gaz[Math.round(S.i)];
  }
  /* Wasser, Wolken und Sternfunkeln leben weiter, solange das Bild zu sehen ist; die Auflösung passt sich dem Gerät an */
  var qual = 1, start = Date.now(), herz = 0, sichtbar = true, zuletzt = 0, mess = [], profil = (window.PROFIL || '').split(',');
  function malen() { gl.uniform1f(U.zeit, ruhig ? 7 : ((Date.now() - start) / 1000) % 3600); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function leben() {
    if (herz || ruhig || !gl || !sichtbar || document.hidden || !S.land) { return; }
    herz = requestAnimationFrame(function f(t) {
      herz = 0; if (!gl || !sichtbar || document.hidden) { zuletzt = 0; return; }
      if (t - zuletzt > 30) {
        if (zuletzt && t - zuletzt < 400) { mess.push(t - zuletzt); if (mess.length > 24) { var m = mess.sort(function (a, b) { return a - b; })[12]; mess = []; if (m > 48 && qual > 0.45) { qual = Math.max(0.45, qual * 0.8); bild(); } } }
        zuletzt = t; if (!raf) { malen(); }
      }
      herz = requestAnimationFrame(f);
    });
  }
  /* Lichtweg durch die Luft (Luftmasse nach Kasten und Young); Anteil gegenüber senkrecht, 0,2 mag je Luftmasse */
  function luftmasse(a) { a = Math.max(0, a); return 1 / (sin(a * R) + 0.15 * Math.pow(a + 3.885, -1.253)); }
  function durchlass(a) { return Math.pow(10, -0.4 * 0.2 * (luftmasse(a) - 1)); }
  function huegelhoch(e) { return gl && S.land ? (+profil[Math.floor(az(e) / 360 * 512) % 512] || 0) / 10 : -0.3; }
  function bild() {
    var w = cv.clientWidth, h = cv.clientHeight, q = Math.min(2, window.devicePixelRatio || 1); if (!w || !S.n) { return; }
    if (cv.width !== Math.round(w * q) || cv.height !== Math.round(h * q)) { cv.width = Math.round(w * q); cv.height = Math.round(h * q); }
    var n = S.n, i = S.i, ri = Math.round(i), ms = n.t + i * 300000, T = tt(ms), th = lst(ms, S.ort.lon), la = S.ort.lat * R, sun = zwischen(n.sun, i), ma = zwischen(n.moon, i), c,
      hoch = 90 - Math.abs(S.ort.lat + 29), sicht = hoch > 38 ? 100 : 52, boden = h * (gl ? 0.76 : 0.88), k = boden / (2 * Math.tan(sicht * R / 2)), sc, cc;
    var e0 = enu(gc(T), th, la), rand = Math.max(8, 2 * Math.atan(w / (4 * k)) / R * 0.52), ab = mod(az(e0) - S.az0 + 180, 360) - 180;
    c = (S.az0 + (Math.abs(ab) > rand ? ab - (ab < 0 ? -rand : rand) : 0)) * R; sc = sin(c); cc = cos(c);
    function pr(e) { var f = e[1] * cc + e[0] * sc, r = e[0] * cc - e[1] * sc; if (f < -0.3) { return null; } return [w / 2 + 2 * k * r / (1 + f), boden - 2 * k * e[2] / (1 + f)]; }
    cx.setTransform(q, 0, 0, q, 0, 0);
    var mo = n.ph.k * Math.max(0, Math.min(1, (ma + 2) / 6)), dk = Math.max(0, Math.min(1, (-sun - 6) / 12)), g = cx.createLinearGradient(0, 0, 0, boden);
    g.addColorStop(0, misch([64, 98, 150], [5 + mo * 14, 7 + mo * 20, 16 + mo * 34], dk)); g.addColorStop(1, misch([226, 150, 96], [22 + mo * 20, 25 + mo * 26, 40 + mo * 36], dk));
    if (gl) {
      var gq = Math.min(q, 1.5) * qual, gw = Math.round(w * gq), gh = Math.round(h * gq); if (gv.width !== gw || gv.height !== gh) { gv.width = gw; gv.height = gh; gl.viewport(0, 0, gw, gh); }
      var sv = enu(ekl(sonneLon(T), 0, T), th, la), mv = mondEnu(T, th, la), wj = W.key === wkey() ? wert(W.met, ms) : null, wsi = W.key === wkey() ? wert(W.sicht, ms) : null;
      gl.uniform2f(U.res, gw, gh); gl.uniform1f(U.bo, boden * gq); gl.uniform1f(U.k, k * gq); gl.uniform1f(U.az, c); gl.uniform1f(U.th, th); gl.uniform1f(U.la, la); gl.uniform1f(U.dk, dk); gl.uniform1f(U.mo, mo); gl.uniform1f(U.fo, S.foto || 0); gl.uniform1f(U.lf0, S.land || 0); gl.uniform1f(U.wo2, truebe(ms));
      gl.uniform1f(U.neb, Math.min(1, Math.max(wj && wj.nebel ? wj.nebel / 100 : 0, wsi && wsi.sicht !== null ? Math.max(0, 1 - wsi.sicht / 12) : 0)));
      gl.uniform3f(U.sd, sv[0], sv[1], sv[2]); gl.uniform3f(U.md, mv[0], mv[1], mv[2]); gl.uniform3f(U.gd, e0[0], e0[1], e0[2]); gl.uniform1i(U.tx, 0); gl.uniform1i(U.lf, 1); gl.uniform1i(U.ln, 2); gl.uniform1i(U.lm, 3); gl.uniformMatrix3fv(U.GP, false, galMat(T)); malen();
      cx.clearRect(0, 0, w, h);
    } else { cx.fillStyle = g; cx.fillRect(0, 0, w, h); }
    var kraft = Math.pow(dk, 2) * (1 - 0.82 * Math.sqrt(mo)), j, p, s, x;
    if (kraft > 0.01 && !gl) {
      cx.globalCompositeOperation = 'lighter';
      for (j = 0; j < band.length; j += 5) { x = band[j]; p = pr(enu(x[0], th, la)); if (!p || p[1] > boden + 40) { continue; } s = x[1] * R * k * 2.1; cx.globalAlpha = x[2] * kraft * 0.04 * (1 - 0.9 * truebe(ms)); cx.drawImage(SP[x[3] > 0.45 ? 1 : 0], p[0] - s, p[1] - s, 2 * s, 2 * s); }
      cx.globalCompositeOperation = 'source-over';
      for (j = 0; j < staub.length; j++) { x = staub[j]; p = pr(enu(x[0], th, la)); if (!p) { continue; } s = x[1] * R * k * 1.7; cx.globalAlpha = x[2] * kraft * 0.12; cx.drawImage(SD, p[0] - s, p[1] - s, 2 * s, 2 * s); }
    }
    cx.fillStyle = '#fff'; var PM = praez(T), klar = 1 - 0.85 * truebe(ms);
    for (j = 0; j < sterne.length; j++) { x = sterne[j]; p = pr(enu(mal(PM, x[0]), th, la)); if (!p || p[1] > boden || p[0] < -5 || p[0] > w + 5) { continue; } if (p[1] > boden - k * 0.09 && alt(enu(mal(PM, x[0]), th, la)) < huegelhoch(enu(mal(PM, x[0]), th, la))) { continue; } var he = Math.pow(10, -0.16 * (x[1] + 0.2 * (luftmasse(Math.max(0.5, (boden - p[1]) / k / R)) - 1))); cx.globalAlpha = Math.min(1, 0.16 + 1.5 * he) * dk * dk * (1 - 0.6 * mo) * klar; s = Math.min(2.7, 0.55 + 1.9 * he); cx.beginPath(); cx.arc(p[0], p[1], s, 0, 7); cx.fill(); }
    cx.globalAlpha = 1;
    if (ma > -1 && !gl) {
      p = pr(mondEnu(T, th, la));
      if (p) {
        s = 13; g = cx.createRadialGradient(p[0], p[1], s, p[0], p[1], s * 9); g.addColorStop(0, 'rgba(242,242,242,' + (0.1 + 0.4 * n.ph.k) + ')'); g.addColorStop(1, 'rgba(242,242,242,0)'); cx.fillStyle = g; cx.fillRect(p[0] - 130, p[1] - 130, 260, 260);
        cx.save(); cx.translate(p[0], p[1]); var re = (n.ph.d < 180) === (S.ort.lat >= 0); cx.fillStyle = 'rgba(83,83,83,.9)'; cx.beginPath(); cx.arc(0, 0, s, 0, 7); cx.fill();
        if (!re) { cx.scale(-1, 1); }
        cx.fillStyle = '#ededed'; cx.beginPath(); for (j = -90; j <= 90; j += 6) { cx.lineTo(s * cos(j * R), s * sin(j * R)); } for (j = 90; j >= -90; j -= 6) { cx.lineTo(s * (1 - 2 * n.ph.k) * cos(j * R), s * sin(j * R)); } cx.fill(); cx.restore();
      }
    }
    /* Bahn des Zentrums durch die Nacht, volle Stunden beschriftet */
    var kopf = $('p-urteil').offsetHeight, kb = w > 760 ? 600 : w, gg = gc(T), pz = pr(enu(gg, th, la)); cx.textAlign = 'center'; cx.font = '500 13px ' + SCHRIFT;
    for (j = S.von; j <= S.bis; j++) {
      if (n.gc[j] < 0) { continue; } p = pr(enu(gg, lst(n.t + j * 300000, S.ort.lon), la)); if (!p || (p[1] < kopf && p[0] < kb)) { continue; }
      var gut = n.sun[j] <= -18 && n.gc[j] >= MINALT && n.moon[j] <= 0, u = uhr(n.t + j * 300000), voll = j > S.von && u.slice(0, 2) !== uhr(n.t + j * 300000 - 300000).slice(0, 2);
      if (n.gc[j] < huegelhoch(enu(gg, lst(n.t + j * 300000, S.ort.lon), la))) { continue; }
      cx.fillStyle = gut ? '#dedede' : 'rgba(255,255,255,.5)'; cx.beginPath(); cx.arc(p[0], p[1], voll ? 3.6 : gut ? 1.7 : 1.1, 0, 7); cx.fill();
      if (voll && p[1] < boden - 30 && p[0] > 24 && p[0] < w - 24 && !(pz && n.gc[ri] > 0 && Math.abs(p[0] - pz[0]) < 46 && Math.abs(p[1] - pz[1]) < 60)) { cx.fillStyle = gut ? '#ff929a' : 'rgba(255,255,255,.72)'; var pn = pr(enu(gg, lst(n.t + (j + 3) * 300000, S.ort.lon), la)) || p, steil = Math.abs(pn[1] - p[1]) > Math.abs(pn[0] - p[0]); if (steil) { cx.textAlign = 'left'; cx.fillText(+u.slice(0, 2) + ' Uhr', p[0] + 12, p[1] + 5); cx.textAlign = 'center'; } else { cx.fillText(+u.slice(0, 2) + ' Uhr', p[0], p[1] + (p[1] > boden - 60 ? -11 : 20)); } }
    }
    if (!gl) {
    /* Hügel */
    function huegel(hh, f, farbe) {
      cx.fillStyle = farbe; cx.beginPath(); cx.moveTo(0, h);
      for (var px = 0; px <= w + 4; px += 4) { var a = c + 2 * Math.atan((px - w / 2) / (2 * k)); cx.lineTo(px, boden + 3 - Math.max(0, hh * (1.3 + sin(a * 5 + f) + 0.5 * sin(a * 13 + 2 * f) + 0.16 * sin(a * 47))) * k * R); }
      cx.lineTo(w, h); cx.fill();
    }
    huegel(1.05, 1, misch([92, 92, 104], [17 + mo * 18, 20 + mo * 20, 30 + mo * 26], dk)); huegel(0.5, 4, misch([40, 40, 46], [6, 7, 10], dk));
    }
    /* Himmelsrichtungen */
    cx.font = '600 14px ' + SCHRIFT; cx.textAlign = 'center'; cx.fillStyle = '#f0f0f0'; cx.shadowColor = '#000'; cx.shadowBlur = 5;
    ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'].forEach(function (t, b) { p = pr([sin(b * 45 * R), cos(b * 45 * R), 0]); if (p && p[0] > 16 && p[0] < w - 16) { cx.fillText(t, p[0], h - 16); } }); cx.shadowBlur = 0;
    /* Instrumente: Richtungsband und Höhenleiter in echten Grad */
    cx.shadowColor = '#000'; cx.shadowBlur = 4; cx.strokeStyle = 'rgba(238,238,238,.55)'; cx.fillStyle = 'rgba(238,238,238,.85)'; cx.lineWidth = 1; cx.font = '500 12px ' + SCHRIFT; cx.beginPath();
    for (j = 0; j < 360; j += 5) { p = pr([sin(j * R), cos(j * R), 0]); if (!p || p[0] < 34 || p[0] > w - 34) { continue; } cx.moveTo(p[0], h - 40); cx.lineTo(p[0], h - (j % 45 ? j % 15 ? 45 : 50 : 54)); if (j % 15 === 0 && j % 45) { cx.fillText(j + '°', p[0], h - 18); } }
    cx.moveTo(34, h - 40); cx.lineTo(w - 34, h - 40);
    var lx = w - 22, lu = w > 760 ? 30 : kopf + 24; cx.textAlign = 'right';
    for (j = 0; j <= 80; j += 5) { var ly = boden - 2 * k * Math.tan(j * R / 2); if (ly < lu) { break; } cx.moveTo(lx, ly); cx.lineTo(lx + (j % 10 ? 6 : 11), ly); if (j % 10 === 0) { cx.fillText(j + '°', lx - 5, ly + 4); } }
    cx.stroke(); cx.shadowBlur = 0; cx.textAlign = 'center'; cx.font = '600 14px ' + SCHRIFT;
    /* Zentrum */
    p = pr(enu(gc(T), th, la));
    if (p && n.gc[ri] > 0) {
      cx.strokeStyle = '#ff848d'; cx.lineWidth = 1.5; [0, 1, 2, 3].forEach(function (v) { cx.beginPath(); cx.arc(p[0], p[1], 19, (v + 0.14) * Math.PI / 2, (v + 0.86) * Math.PI / 2); cx.stroke(); cx.beginPath(); cx.moveTo(p[0] + 14 * cos(v * Math.PI / 2), p[1] + 14 * sin(v * Math.PI / 2)); cx.lineTo(p[0] + 26 * cos(v * Math.PI / 2), p[1] + 26 * sin(v * Math.PI / 2)); cx.stroke(); });
      var pv = pr(enu(gc(T), lst(ms + 900000, S.ort.lon), la)) || p, st2 = Math.abs(pv[1] - p[1]) > Math.abs(pv[0] - p[0]); cx.textAlign = st2 ? 'right' : 'center'; cx.fillStyle = '#ff929a'; cx.shadowColor = '#000'; cx.shadowBlur = 6; cx.fillText('Zentrum, ' + Math.round(n.gc[ri]) + '° ' + kurzR(n.gaz[ri]), p[0] - (st2 ? 26 : 0), p[1] - (st2 ? -5 : 27)); cx.shadowBlur = 0;
    }
  }

  /* ---------- Ortssuche ---------- */
  var bereit = false, liste = null, zonen = [], warten = [], treffer = [], aktiv = -1, feld = $('p-ort'), box = $('p-liste');
  function rein(s) { s = s.toLowerCase().replace(/ß/g, 'ss').replace(/[-–]/g, ' ').replace(/['’ʻ]/g, '').replace(/(^|\s)st\.?\s/g, '$1sankt '); return s; }
  function ohne(s) { return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
  function falt(s) { return ohne(rein(s)); }
  function falt2(s) { return ohne(rein(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')); }
  function laden(cb) {
    if (liste) { cb(true); return; }
    warten.push(cb); if (warten.length > 1) { return; }
    var s = document.createElement('script'); s.src = document.querySelector('[data-orte]').getAttribute('data-orte');
    s.onload = function () {
      liste = window.ORTE.split('\n').map(function (z) { var a = z.split('|'); return { name: a[0], land: a[1], lat: +a[2], lon: +a[3], tz: window.ORTE_TZ[a[4]], f: falt(a[0]), f2: a[5] ? falt(a[5]) : '', f3: falt2(a[0]) }; });
      zonen = window.ORTE_ZP.split(';').map(function (z) { var a = z.split(','); return { lat: +a[0], lon: +a[1], tz: window.ORTE_TZ[a[2]] }; });
      warten.forEach(function (f) { f(true); }); warten = [];
    };
    s.onerror = function () { var alle = warten; warten = []; alle.forEach(function (f) { f(false); }); meldung('Die Ortsliste konnte nicht geladen werden. Du kannst Koordinaten eingeben, zum Beispiel 48,46 13,43.'); };
    document.head.appendChild(s);
  }
  function meldung(t) { window.KEINORT = /^Kein Ort/.test(t); $('p-info').textContent = t; }
  function koord(s) {             /* 48,46 13,43 | 48.46, 13.43 | 48.46 N 13.43 O | 48°27' N 13°26' O */
    if (!/^[\d\s.,;°'′’"″”\-NSOEW]+$/i.test(s) || !/\d/.test(s)) { return null; }
    s = s.indexOf('.') >= 0 ? s.replace(/,/g, ' ') : s.replace(/,(?=\s)/g, ' ').replace(/,/g, '.');
    var re = /(-?\d+(?:\.\d+)?)\s*°?\s*(?:(\d+(?:\.\d+)?)\s*['′’])?\s*(?:(\d+(?:\.\d+)?)\s*["″”])?\s*([NSOEW])?/gi, m, w = [];
    while ((m = re.exec(s))) { var x = Math.abs(+m[1]) + (+m[2] || 0) / 60 + (+m[3] || 0) / 3600, h = (m[4] || '').toUpperCase(); if (m[1].charAt(0) === '-' || h === 'S' || h === 'W') { x = -x; } w.push([x, h]); }
    if (w.length !== 2) { return null; } if (/[OEW]/.test(w[0][1]) && /[NS]/.test(w[1][1])) { w.reverse(); }
    return Math.abs(w[0][0]) <= 90 && Math.abs(w[1][0]) <= 180 ? { lat: w[0][0], lon: w[1][0] } : null;
  }
  function nahe(a, b, l) { var best = null, w = 1e9; (l || liste).forEach(function (o) { var x = mod(o.lon - b + 180, 360) - 180, y = o.lat - a; x *= cos(a * R); var q = x * x + y * y; if (q < w) { w = q; best = o; } }); return best; }
  function eigeneZone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || S.ort.tz; } catch (e) { return S.ort.tz; } }
  /* Ort steht in der Adresse (#o=Breite~Länge~Zeitzone~Name) und wandert zu den anderen Seiten mit */
  function adresse(m) { return '#o=' + encodeURIComponent([S.ort.lat, S.ort.lon, S.ort.tz, S.ort.name].join('~')) + (m || ''); }
  function links() { [].forEach.call(document.querySelectorAll('.as-nav a'), function (a) { var p = a.getAttribute('href').split('#'); if (/^\/astro\/|^\/milchstrassen-kalender|^[\w-]+\.html/.test(p[0]) && p[1] !== 'labor') { a.setAttribute('href', p[0] + adresse() + (/werkzeuge$/.test(p[1] || '') ? '&werkzeuge' : '')); } }); }
  function anfang() { S.start = false; S.d = heute(); if (nacht(S.d, S.ort).urteil < 2) { var erste = naechste(S.d); if (erste) { S.d = erste; S.start = true; } } S.mon = { y: S.d.y, m: S.d.m }; }
  function setze(o) { if (S.ort !== o && S.start) { S.ort = o; anfang(); } S.ort = o; feld.value = o.name; zu(); meldung(o.land + ', ' + zahl(Math.abs(o.lat).toFixed(2)) + '° ' + (o.lat < 0 ? 'S' : 'N') + ', ' + zahl(Math.abs(o.lon).toFixed(2)) + '° ' + (o.lon < 0 ? 'W' : 'O') + (o.zeig ? '. Uhrzeiten nach Zeitzone ' + o.tz.replace(/^.*\//, '').replace(/_/g, ' ') + '.' : '')); S.info = $('p-info').textContent; if (bereit) { try { history.replaceState(null, '', adresse()); window.dispatchEvent(new Event('stelluxia-ort')); } catch (e) { S.info = S.info; } } if (bereit || S.mit) { links(); } rechne(); }
  function zu() { box.hidden = true; aktiv = -1; feld.setAttribute('aria-expanded', 'false'); feld.removeAttribute('aria-activedescendant'); }
  function ausKoord(k, name) {
    laden(function (ok) {
      if (!ok) { setze({ name: name || 'Koordinaten', land: 'Uhrzeiten in deiner Zeitzone', lat: k.lat, lon: k.lon, tz: eigeneZone() }); return; }
      var o = nahe(k.lat, k.lon), z = nahe(k.lat, k.lon, liste.concat(zonen)).tz;
      setze({ name: name || 'bei ' + o.name, land: (name ? 'nahe ' + o.name : o.land), lat: k.lat, lon: k.lon, tz: name ? eigeneZone() : z, zeig: !name });
    });
  }
  function suche() {
    var s = feld.value, k = koord(s); if (!k && window.STANDORT && window.STANDORT.suchen) { laden(function () { window.STANDORT.suchen(s, function (l, fertig) { if (feld.value !== s) { return; } treffer = l; meldung(S.info || ''); malen(fertig && s.trim().length > 1); }); }); return; }
    laden(function (da) {
      if (feld.value !== s || (!da && !k)) { return; }
      var f = falt(s.trim()); treffer = []; meldung(S.info || '');
      if (k) { treffer = [{ name: 'Koordinaten ' + s.trim(), land: da ? 'nahe ' + nahe(k.lat, k.lon).name : '', k: k }]; } else if (f.length > 1) {
        var ex = [], an = [], mi = [];
        liste.forEach(function (o) { if (o.f === f || o.f2 === f || o.f3 === f) { ex.push(o); } else if (o.f.indexOf(f) === 0 || o.f3.indexOf(f) === 0 || (o.f2 && o.f2.indexOf(f) === 0)) { an.push(o); } else if (o.f.indexOf(' ' + f) > 0) { mi.push(o); } });
        treffer = ex.concat(an, mi).slice(0, 7);
      }
      malen(f.length > 1);
    });
  }
  function malen(leer) {
      box.textContent = ''; aktiv = -1;
      treffer.forEach(function (o, i) { var li = document.createElement('li'), g = document.createElement('span'); li.id = 'ol' + i; li.setAttribute('role', 'option'); li.setAttribute('data-i', i); li.textContent = o.name; g.textContent = o.land; li.appendChild(g); box.appendChild(li); });
      if (!treffer.length && leer) { meldung('Kein Ort gefunden. Nimm die nächste größere Stadt oder gib Koordinaten ein, zum Beispiel 48,46 13,43.'); }
      box.hidden = !treffer.length; feld.setAttribute('aria-expanded', String(!!treffer.length));
  }
  function nimm(i) { var o = treffer[i]; if (!o) { return; } if (o.k) { ausKoord(o.k); } else { setze(o); } }
  feld.addEventListener('focus', function () { feld.select(); laden(function () {}); });
  feld.addEventListener('input', suche);
  feld.addEventListener('blur', function () { setTimeout(function () { zu(); feld.value = S.ort.name; if (window.KEINORT) { meldung(S.info); } }, 180); });
  feld.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { zu(); } else if (e.key === 'ArrowDown' && box.hidden) { suche(); } else if (e.key === 'Enter') { e.preventDefault(); if (!box.hidden) { nimm(Math.max(0, aktiv)); } } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !box.hidden) {
      e.preventDefault(); aktiv = mod(aktiv + (e.key === 'ArrowDown' ? 1 : -1), treffer.length);
      [].forEach.call(box.children, function (li, i) { li.setAttribute('aria-selected', String(i === aktiv)); }); feld.setAttribute('aria-activedescendant', 'ol' + aktiv);
    }
  });
  box.addEventListener('mousedown', function (e) { e.preventDefault(); });
  box.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) { nimm(+li.getAttribute('data-i')); feld.blur(); } });
  if (window.STANDORT) { window.STANDORT.setzen = setzeVon; } else { window.PLANER_SETZE = setzeVon; } function setzeVon(o) { setze({ name: o.name, land: o.land, lat: o.lat, lon: o.lon, tz: o.tz }); }
  $('p-gps').addEventListener('click', function () {
    if (!navigator.geolocation) { meldung('Dein Browser kann den Standort nicht bestimmen. Bitte Ort eintippen.'); return; }
    meldung('Standort wird bestimmt …');
    navigator.geolocation.getCurrentPosition(function (p) { ausKoord({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }, 'Mein Standort'); },
      function () { meldung('Standort nicht freigegeben. Bitte Ort eintippen.'); }, { timeout: 15000, maximumAge: 600000 });
  });

  /* ---------- Bedienung ---------- */
  $('w-knopf').addEventListener('click', function () { W.an = true; laden2(true); });
  $('w-tage').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { var k = b.getAttribute('data-k'); tag(plus(heute(), +k)); var q = $('w-tage').querySelector('[data-k="' + k + '"]'); if (q) { q.focus({ preventScroll: true }); } } });
  function tag(d) { if (d.y < 1950 || d.y > 2099) { return; } S.start = false; S.d = d; S.mon = { y: d.y, m: d.m }; rechne(); }
  $('p-datum').addEventListener('change', function () { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(this.value); if (m) { tag({ y: +m[1], m: m[2] - 1, d: +m[3] }); } });
  $('p-datum').addEventListener('blur', function () { if (!this.value) { this.value = iso(S.d); } });
  $('p-vor').addEventListener('click', function () { tag(plus(S.d, -1)); });
  $('p-nach').addEventListener('click', function () { tag(plus(S.d, 1)); });
  $('p-heute').addEventListener('click', function () { tag(heute()); });
  $('p-weiter').addEventListener('click', function () { if (S.nx) { tag(S.nx); $('p-urteil').focus(); } });
  $('p-play').addEventListener('click', spielen);
  $('p-zeit').addEventListener('input', function () { halt(); S.i = +this.value; zeit(); });
  function monat(k) { var x = plus({ y: S.mon.y, m: S.mon.m + k, d: 1 }, 0); if (x.y < 1950 || x.y > 2099) { return; } S.mon = { y: x.y, m: x.m }; kalender(); }
  $('k-vor').addEventListener('click', function () { monat(-1); });
  $('k-nach').addEventListener('click', function () { monat(1); });
  $('k-tage').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) { return; } var i = b.getAttribute('data-d'); tag({ y: S.mon.y, m: S.mon.m, d: +i }); $('k-tage').querySelector('[data-d="' + i + '"]').focus({ preventScroll: true }); });
  if (window.IntersectionObserver) { new IntersectionObserver(function (e) { sichtbar = e[0].isIntersecting; if (sichtbar) { leben(); } }).observe(cv); }
  document.addEventListener('visibilitychange', function () { zuletzt = 0; leben(); });
  if (window.ResizeObserver) { new ResizeObserver(bild).observe(cv); } else { window.addEventListener('resize', bild); }
  window.PLANER = { nacht: nacht, S: S, uhr: uhr };
  $('planer').hidden = false; var nav = document.querySelector('.as-nav'), akt = nav && nav.querySelector('[aria-current]'); if (akt) { nav.scrollLeft = akt.offsetLeft - 16; }
  (function () {
    var m = /(?:^#|&)o=([^&]+)/.exec(location.hash), a; if (!m) { return; } try { a = decodeURIComponent(m[1]).split('~'); if (a.length !== 4 || !isFinite(a[0]) || !isFinite(a[1]) || Math.abs(a[0]) > 90 || Math.abs(a[1]) > 180) { return; } teile(0, a[2]); } catch (e) { return; }
    S.ort = { name: a[3].slice(0, 60), land: 'Gewählter Ort', lat: +a[0], lon: +a[1], tz: a[2] }; S.d = heute(); S.mon = { y: S.d.y, m: S.d.m }; S.mit = true;
  })();
  /* Beim Öffnen: heute, wenn die Nacht passt, sonst die nächste passende */
  anfang();
  (function () { var m = /(?:^#|&)d=(\d{4})-(\d\d)-(\d\d)/.exec(location.hash); if (m && m[1] >= 1950 && m[1] <= 2099) { S.d = plus({ y: +m[1], m: m[2] - 1, d: +m[3] }, 0); S.mon = { y: S.d.y, m: S.d.m }; S.start = false; } })();
  setze(S.ort); bereit = true;
  var bg = $('p-bogen'); if (bg) { bg.addEventListener('click', function () { bg.setAttribute('href', bg.getAttribute('href').split('#')[0] + adresse('&z=bogen&t=' + Math.round((S.n.t + S.i * 300000) / 60000))); }); }
})();
