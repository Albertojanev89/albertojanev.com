/* /astro/live/: Leitstand. Alle Werte für den gewählten Ort, jede Sekunde neu gerechnet. */
(function () {
  'use strict';
  var H = window.HIMMEL, el = document.getElementById('live'); if (!H || !el) { return; }
  function $(i) { return document.getElementById(i); }
  function t(i, x) { var e = $(i); if (e && e.textContent !== x) { e.textContent = x; } }
  var g = H.lesen(), S = { ort: g.ort || H.START, live: !g.t, ms: g.t || Date.now(), spiel: 0 }, z = H.zahl, TAG = 86400000;
  el.hidden = false;
  function jetzt() { return S.live ? Date.now() : S.ms; }
  var A = new H.Ansicht($('l-himmel'), { modus: g.z === 'bogen' ? 'bogen' : 'kuppel', ort: S.ort, karte: el.getAttribute('data-karte'), titel: 'Himmel über dem gewählten Ort: Milchstraße, Sterne, Sternbilder, Planeten und Mond', tipp: function (o) { tippen(o); } });
  A.an.mitte = true;
  var lm = $('l-mond'), MB = lm && H.Mond ? new H.Mond(lm, { ort: S.ort, farbe: lm.getAttribute('data-farbe'), hoehe: lm.getAttribute('data-hoehe'), zeit: jetzt }) : null;
  function grad(x) { return z(x, 1) + '°'; }
  function wo(i, u) { t(i + '-h', grad(H.hoehe(u))); t(i + '-a', grad(H.azimut(u)) + ' ' + H.richtung(H.azimut(u))); }
  function him(h) { return h > -0.833 ? ['Tag', 'r'] : h > -6 ? ['Helle Dämmerung', 'r'] : h > -12 ? ['Dämmerung', 'g'] : h > -18 ? ['Fast dunkel', 'g'] : ['Ganz dunkel', 'ok']; }
  /* ---------- jede Sekunde ---------- */
  function schnell() {
    var ms = jetzt(), o = S.ort, sg = H.lst(ms, o.lon) / H.R, u, h, s, m, p, l;
    t('l-ort', H.uhr(ms, o.tz, true)); t('l-tag', H.TAG[H.dort(ms, o.tz).getUTCDay()] + ', ' + H.tag(ms, o.tz)); t('l-utc', H.uhr(ms, 'UTC', true)); t('l-lst', H.hms(sg)); t('l-jd', H.jd(ms).toFixed(5).replace('.', ','));
    s = H.wo('sonne', ms, o); h = him(H.hoehe(s)); t('l-him', h[0]); $('l-him').className = h[1]; wo('so', s);
    m = H.wo('mond', ms, o); p = H.phase(ms); wo('mo', m); t('mo-k', z(p.k * 100, 1) + ' %'); t('mo-r', Math.round(p.r).toString().replace(/(\d)(?=(\d{3})+$)/g, '$1.') + ' km'); t('mo-d', z(2 * Math.asin(1737.4 / p.r) / H.R * 60, 1) + '′'); t('mo-p', H.phName(p)); t('mo-alt', z(p.d / 360 * 29.53, 1) + ' Tage');
    u = H.wo(H.GC, ms, o); wo('gc', u); l = H.luftmasse(H.hoehe(u)); t('gc-l', l && l < 40 ? z(l, 2) : 'unter dem Horizont');
    var sh = H.hoehe(s), gh = H.hoehe(u), mh = H.hoehe(m), gut = sh <= -18 && gh >= 5, wk = S.live && W.d ? wolken() : null; t('gc-s', gh < 0 ? 'Steht unter dem Horizont' : sh > -18 ? 'Himmel noch zu hell' : gh < 5 ? 'Steht zu tief' : mh > 0 ? 'Mond scheint' : wk === null ? 'Himmel passt. Prüfe noch die Wolken' : wk >= 60 ? 'Zu bewölkt' : wk > 25 ? 'Teils wolkig' : 'Jetzt aufnehmen'); $('gc-s').className = gut ? (mh > 0 || (wk > 25 && wk < 60) ? 'g' : wk >= 60 ? 'r' : 'ok') : 'r';
    var pv = H.vec(37.9546 * H.R, 89.2641 * H.R); u = H.wo(pv, ms, o); t('po-h', o.lat > 0 ? grad(H.hoehe(u)) : 'hier nie zu sehen'); var sw = H.mod(sg - H.hoeheRa(pv, ms), 360); t('po-s', H.hms(sw).slice(0, 7)); var ze = $('po-z'); if (ze) { ze.setAttribute('transform', 'rotate(' + (-sw).toFixed(1) + ')'); }
    [].forEach.call(document.querySelectorAll('#pl-b tr'), function (r) { var i = +r.getAttribute('data-p'), v = H.wo(i, ms, o), a = H.hoehe(v); r.children[1].textContent = grad(a); r.children[2].textContent = grad(H.azimut(v)) + ' ' + H.richtung(H.azimut(v)); r.className = a > 0 ? 'auf' : ''; });
  }
  H.hoeheRa = function (v, ms) { var q = H.mal(H.praez(H.tt(ms)), v); return H.mod(Math.atan2(q[1], q[0]) / H.R, 360); };
  /* ---------- alle paar Minuten ---------- */
  function zeile(tb, a) { var r = document.createElement('tr'); a.forEach(function (x, i) { var c = document.createElement(i ? 'td' : 'th'); if (!i) { c.scope = 'row'; } c.textContent = x; r.appendChild(c); }); tb.appendChild(r); return r; }
  function naechst(was, ms, h0) { var k = H.kreuzungen(was, ms, ms + TAG * 1.05, S.ort, h0 === undefined ? H.H0(was) : h0), a = null, u = null; k.forEach(function (x) { if (x[1]) { a = a || x[0]; } else { u = u || x[0]; } }); return [a, u]; }
  function wolken() { var m = W.d.mess, r = W.d.reihe, i = 0; if (m && typeof m.wolken === 'number') { return m.wolken; } while (i < r.length - 1 && r[i + 1].t <= Date.now()) { i++; } return typeof r[i].wolken === 'number' ? r[i].wolken : null; }
  function u2(ms, was) { if (!ms && was !== undefined) { return H.hoch(was, jetzt(), S.ort) > 0 ? 'bleibt oben' : 'bleibt unten'; } return ms ? H.uhr(ms, S.ort.tz) + ' Uhr' : 'heute nicht'; }
  function langsam() {
    var ms = jetzt(), o = S.ort, a, k, T = H.tt(ms);
    a = naechst('sonne', ms); t('so-u', u2(a[1], 'sonne')); t('so-o', u2(a[0], 'sonne')); a = naechst('sonne', ms, -18); t('so-n', a[1] ? u2(a[1]) : H.hoch('sonne', ms, o) < -18 ? 'ist schon dunkel' : 'heute nie'); t('so-m', a[0] ? u2(a[0]) : 'heute nie');
    a = naechst('mond', ms); t('mo-o', u2(a[0], 'mond')); t('mo-u', u2(a[1], 'mond')); a = H.naechstePhase(ms, 0); t('mo-n', a ? H.tag(a, o.tz) + ', ' + H.uhr(a, o.tz) : ''); a = H.naechstePhase(ms, 180); t('mo-v', a ? H.tag(a, o.tz) + ', ' + H.uhr(a, o.tz) : '');
    a = naechst(H.GC, ms, 0); t('gc-o', a[0] ? u2(a[0]) : 'nie'); t('gc-u', a[1] ? u2(a[1]) : 'nie'); k = H.gipfel(H.GC, ms, ms + TAG, o); t('gc-m', k.h > 0 ? grad(k.h) + ' um ' + u2(k.t) + (H.hoch('sonne', k.t, o) > -0.8 ? ', bei Tag' : '') : 'bleibt unter dem Horizont');
    var tb = $('pl-b'); tb.textContent = ''; H.PLAN.forEach(function (i) { var p = H.planet(i, T), n = naechst(i, ms), r = zeile(tb, [p.n, '', '', u2(n[0]).replace(' Uhr', ''), u2(n[1]).replace(' Uhr', ''), z(p.m, 1), z(p.gr, 1) + '″', Math.round(p.k * 100) + ' %', z(p.d, 2)]); r.setAttribute('data-p', i); ['', 'Höhe', 'Richtung', 'Aufgang', 'Untergang', 'Helligkeit', 'Größe', 'Beleuchtet', 'Entfernung'].forEach(function (x, j) { if (j) { r.children[j].setAttribute('data-l', x); } }); });
    satz(ms); kurve(ms); beste(ms); schnell();
  }
  function satz(ms) {               /* das Wichtigste in ganzen Sätzen */
    var o = S.ort, h = H.hoch('sonne', ms, o), d = naechst('sonne', ms, -18), m = naechst('mond', ms), pl = [1, 4, 3, 5].filter(function (i) { return H.hoch(i, ms, o) > 8; }).map(function (i) { return H.planet(i, H.tt(ms)).n; }), s = o.name + ', ' + H.uhr(ms, o.tz) + ' Uhr: ', mo = H.hoch('mond', ms, o) > 0;
    s += h <= -18 ? 'Es ist ganz dunkel' + (d[0] ? ', und zwar bis ' + H.uhr(d[0], o.tz) + ' Uhr.' : '.') : (h > -0.833 ? 'Es ist Tag.' : 'Es dämmert.') + (d[1] ? ' Ganz dunkel wird es um ' + H.uhr(d[1], o.tz) + ' Uhr.' : ' Ganz dunkel wird es heute nicht.');
    s += mo ? ' Der Mond steht am Himmel' + (m[1] ? ' und geht um ' + H.uhr(m[1], o.tz) + ' Uhr unter.' : '.') : m[0] ? ' Der Mond geht um ' + H.uhr(m[0], o.tz) + ' Uhr auf.' : ''; if (h < -4 && pl.length) { s += ' Mit freiem Auge siehst du ' + (pl.length > 1 ? pl.slice(0, -1).join(', ') + ' und ' : '') + pl[pl.length - 1] + '.'; } t('l-satz', s);
  }
  function kurve(ms) {                /* Höhen über 24 Stunden */
    var W = Math.max(300, $('l-kurve').clientWidth - 24), Hh = 300, eng = W < 600, l = 40, o = S.ort, d = H.dort(ms, o.tz), a = ms - ((d.getUTCHours() + 12) % 24) * 3600000 - d.getUTCMinutes() * 60000, i, s = '', b = 270, y = function (h) { return 14 + (90 - Math.max(-6, h)) / 96 * (b - 14); }, x = function (q) { return l + (q - a) / TAG * (W - l - 8); };
    var kl = function (h) { return h > -0.833 ? 'k0' : h > -6 ? 'k1' : h > -12 ? 'k2' : h > -18 ? 'k3' : 'k4'; }, von = a, c = kl(H.hoch('sonne', a, o)), n;
    for (i = 1; i <= 288; i++) { n = kl(H.hoch('sonne', a + i * 300000, o)); if (n !== c || i === 288) { s += '<rect class="' + c + '" x="' + x(von).toFixed(1) + '" y="14" width="' + (x(a + i * 300000) - x(von) + 0.4).toFixed(1) + '" height="' + (b - 14) + '"/>'; von = a + i * 300000; c = n; } }
    [0, 30, 60, 90].forEach(function (h) { s += '<path class="gl" d="M' + l + ' ' + y(h).toFixed(1) + 'H' + (W - 8) + '"/><text x="' + (l - 6) + '" y="' + (y(h) + 5).toFixed(1) + '" text-anchor="end">' + h + '°</text>'; });
    for (i = 0; i <= 24; i += eng ? 6 : 3) { s += '<text x="' + Math.min(W - 22, x(a + i * 3600000)).toFixed(1) + '" y="' + (b + 20) + '" text-anchor="' + (i ? 'middle' : 'start') + '">' + H.uhr(a + i * 3600000, o.tz) + '</text>'; }
    [['sonne', 'c-s'], ['mond', 'c-m'], [H.GC, 'c-g']].forEach(function (q) { var p = '', off = false; for (i = 0; i <= 144; i++) { var h = H.hoch(q[0], a + i * 600000, o); if (h > -5.9) { p += (off ? 'L' : 'M') + x(a + i * 600000).toFixed(1) + ' ' + y(h).toFixed(1); off = true; } else { off = false; } } s += '<path class="' + q[1] + '" d="' + p + '"/>'; });
    s += '<path class="jetzt" d="M' + x(ms).toFixed(1) + ' 8V' + b + '"/>'; $('l-kurve').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Höhe von Sonne, Mond und Milchstraßenzentrum über 24 Stunden">' + s + '</svg>';
  }
  function beste(ms) {
    var o = S.ort, wann = ms, h = H.hoch('sonne', ms, o), k; if (h > -15) { k = H.kreuzungen('sonne', ms, ms + TAG, o, -15).filter(function (x) { return !x[1]; })[0]; if (k) { wann = k[0]; } else { wann = null; } }
    var tb = $('ob-b'); tb.textContent = ''; if (wann === null) { t('ob-t', 'Heute wird es hier nicht dunkel genug für Nebel und Galaxien.'); return; }
    t('ob-t', wann === ms ? 'Stand jetzt, sortiert nach Bekanntheit und Höhe.' : 'Sobald es dunkel ist, um ' + H.uhr(wann, o.tz) + ' Uhr.'); var mk = H.phase(wann).k; if (mk > 0.4 && H.hoch('mond', wann, o) > 0) { $('ob-t').textContent += ' Der Mond scheint (' + Math.round(mk * 100) + ' % beleuchtet): Schwache Nebel und Galaxien gelingen jetzt kaum, Sternhaufen eher.'; }
    H.objekte().map(function (b) { return { b: b, h: H.hoch(b.v, wann, o), a: 0 }; }).filter(function (x) { return x.h > 25 && x.b.rang < 4; }).sort(function (a, b) { return a.b.rang * 40 - a.h - (b.b.rang * 40 - b.h); }).slice(0, 10).forEach(function (x) { var u = H.wo(x.b.v, wann, o), r = zeile(tb, ['', H.TYP[x.b.typ][0], grad(x.h), H.richtung(H.azimut(u)), x.b.brenn + ' mm']), l = document.createElement('a'); l.href = (el.getAttribute('data-atlas') || '/astro/atlas/') + H.adresse(o, '&z=' + encodeURIComponent(x.b.id)); l.textContent = x.b.id + (x.b.name ? ' ' + x.b.name : ''); r.children[0].appendChild(l); ['', 'Art', 'Höhe', 'Richtung', 'Brennweite'].forEach(function (q, j) { if (j) { r.children[j].setAttribute('data-l', q); } }); });
  }
  /* ---------- Wetter ---------- */
  var W = { an: false, d: null, tim: 0 };
  function wladen() { var o = S.ort; W.an = true; $('w-knopf').hidden = true; t('w-text', 'Wetter wird geladen …'); clearTimeout(W.tim); H.wetter(o, function (d) { if (o !== S.ort) { return; } W.d = d; if (!d) { t('w-text', 'Das Wetter ist gerade nicht erreichbar. Alle anderen Werte stimmen trotzdem.'); $('w-knopf').hidden = false; $('w-knopf').textContent = 'Noch einmal versuchen'; return; } wzeigen(); }); W.tim = setTimeout(function () { if (W.an) { wladen(); } }, 900000); }
  function wzeigen() {
    var d = W.d; if (!d) { return; } var n = Date.now(), r = d.reihe, i = 0, m = d.mess, g = $('w-werte'), o = S.ort; while (i < r.length - 1 && r[i + 1].t <= n) { i++; } var v = r[i]; g.textContent = '';
    function w(a, b, c, k) { if (b === null) { return; } var e = document.createElement('div'); [['dt', a], ['dd', b], ['dd', c]].forEach(function (x, j) { if (!x[1]) { return; } var q = document.createElement(x[0]); q.textContent = x[1]; if (j === 1 && k) { q.className = k; } if (j === 2) { q.className = 'kl'; } e.appendChild(q); }); g.appendChild(e); }
    function da(x) { return typeof x === 'number'; }
    var wo = m && da(m.wolken) ? m.wolken : v.wolken, te = m && da(m.temp) ? m.temp : v.temp, ta = m && da(m.tau) ? m.tau : v.tau, fe = m && da(m.feuchte) ? m.feuchte : v.feuchte, ab = da(te) && da(ta) ? te - ta : null, wi = m && da(m.wind) ? m.wind : da(v.wind) ? v.wind * 3.6 : null;
    w('Wolken', da(wo) ? Math.round(wo) + ' %' : null, da(v.tief) ? 'tief ' + Math.round(v.tief) + ' %, mittel ' + Math.round(v.mittel) + ' %, hoch ' + Math.round(v.hoch) + ' %' : '', wo < 26 ? 'ok' : wo < 60 ? 'g' : 'r'); w('Sichtweite', m && da(m.sicht) ? (m.sicht >= 50 ? 'über 50' : z(m.sicht, m.sicht < 10 ? 1 : 0)) + ' km' : null, 'gemessen', m && m.sicht >= 10 ? 'ok' : m && m.sicht >= 4 ? 'g' : 'r');
    w('Temperatur', da(te) ? z(te, 1) + ' °C' : null, da(ta) ? 'Taupunkt ' + z(ta, 1) + ' °C' : ''); w('Tau auf der Linse', ab === null ? null : ab < 2 ? 'Ja, rechne damit' : ab < 4 ? 'Möglich' : 'Kaum', '', ab < 2 ? 'r' : ab < 4 ? 'g' : 'ok'); w('Luftfeuchte', da(fe) ? Math.round(fe) + ' %' : null, ''); w('Wind', wi === null ? null : Math.round(wi) + ' km/h', da(v.boe) ? 'Böen bis ' + Math.round(v.boe * 3.6) + ' km/h' : '', wi > 25 ? 'g' : ''); w('Luftdruck', da(v.druck) ? Math.round(m && da(m.druck) ? m.druck : v.druck) + ' hPa' : null, ''); w('Niederschlag', da(v.regen) ? (v.regen < 0.1 ? 'Keiner' : z(v.regen, 1) + ' mm') : null, 'diese Stunde', v.regen >= 0.1 ? 'r' : 'ok');
    t('w-text', (d.beispiel ? 'Beispielwerte, kein echtes Wetter. ' : '') + (m && m.station ? 'Gemessen um ' + H.uhr(m.t, o.tz) + ' Uhr an der Station ' + m.station + ' (' + m.km + ' km entfernt), Rest aus der Vorhersage.' : 'Aktuelle Vorhersage für ' + H.uhr(v.t, o.tz) + ' Uhr. In der Nähe gibt es keine frei abrufbare Messstation.') + ' Nächster Abruf in 15 Minuten.');
    var tb = $('w-std'); tb.textContent = ''; r.slice(i, i + 16).forEach(function (q) { if (q.t > r[i].t + 15 * 3600000) { return; } var b = document.createElement('div'), c = da(q.wolken) ? Math.round(q.wolken) : 0; b.innerHTML = '<svg viewBox="0 0 20 60" aria-hidden="true"><rect class="' + (c < 26 ? 'w2' : c < 60 ? 'w1' : 'w0') + '" y="' + (58 - c * 0.56).toFixed(1) + '" width="20" height="' + (2 + c * 0.56).toFixed(1) + '"/></svg>'; var e = document.createElement('b'), f = document.createElement('span'); e.textContent = c + ' %'; f.textContent = H.uhr(q.t, o.tz); b.appendChild(e); b.appendChild(f); tb.appendChild(b); });
    $('w-da').hidden = false;
  }
  $('w-knopf').addEventListener('click', wladen);
  /* ---------- Bedienung ---------- */
  function bild() { A.ms = jetzt(); A.ort = S.ort; A.neu(); if (MB && MB.ort !== S.ort) { MB.ort = S.ort; MB.neu(); } }
  function alles() { langsam(); bild(); zeit(); }
  function zeit() { var b = $('l-live'); b.setAttribute('aria-pressed', String(S.live)); t('l-st', S.live ? 'Live' : 'Gewählte Zeit'); $('l-st').className = S.live ? 'ok' : 'g'; var r = $('l-regler'); if (S.live) { r.value = 0; S.anker = Date.now(); } t('l-zt', H.TAG[H.dort(jetzt(), S.ort.tz).getUTCDay()].slice(0, 2) + ', ' + H.tag(jetzt(), S.ort.tz) + ', ' + H.uhr(jetzt(), S.ort.tz) + ' Uhr'); $('l-datum').value = H.iso(jetzt(), S.ort.tz); }
  var trag = 0; function spaeter() { clearTimeout(trag); trag = setTimeout(langsam, 160); }
  H.ortswahl(S.ort, function (o) { S.ort = o; H.schreiben(o); W.d = null; $('w-da').hidden = true; if (W.an) { wladen(); } A.ort = o; A.ms = jetzt(); A.mittig(); alles(); });
  $('l-live').addEventListener('click', function () { S.live = true; stopp(); alles(); });
  S.anker = jetzt();
  $('l-regler').addEventListener('input', function () { S.live = false; stopp(); S.ms = S.anker + this.value * 60000; bild(); schnell(); zeit(); spaeter(); });
  $('l-datum').addEventListener('change', function () { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(this.value); if (!m || m[1] < 1950 || m[1] > 2050) { zeit(); return; } var d = H.dort(jetzt(), S.ort.tz); S.live = false; stopp(); S.ms = S.anker = H.vonOrtszeit(+m[1], m[2] - 1, +m[3], d.getUTCHours(), d.getUTCMinutes(), S.ort.tz); $('l-regler').value = 0; alles(); });
  function stopp() { S.spiel = 0; $('l-play').setAttribute('aria-pressed', 'false'); }
  $('l-play').addEventListener('click', function () { if (S.spiel) { stopp(); langsam(); return; } S.ms = jetzt(); S.live = false; S.spiel = 1; this.setAttribute('aria-pressed', 'true'); var v = 0; (function f(n) { if (!S.spiel) { return; } if (n && v) { S.ms += Math.min(100, n - v) * 1200; S.anker = S.ms; $('l-regler').value = 0; bild(); schnell(); zeit(); } v = n || 0; requestAnimationFrame(f); })(0); });
  [].forEach.call(document.querySelectorAll('[data-modus]'), function (b) { b.addEventListener('click', function () { A.modus = b.getAttribute('data-modus'); A.zoom = 1; if (A.modus === 'bogen') { A.ms = jetzt(); A.mittig(); } modus(); A.neu(); }); });
  function modus() { [].forEach.call(document.querySelectorAll('[data-modus]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-modus') === A.modus)); }); $('l-himmel').className = 'hv hv-' + A.modus; t('l-hilfe', A.modus === 'kuppel' ? 'So sieht der ganze Himmel aus, wenn du dich hinlegst: Die Mitte ist genau über dir, der Rand ist der Horizont. Osten liegt links.' : 'Rundblick um 360 Grad: So liegt der ganze Milchstraßenbogen über der Landschaft. Zieh das Bild zur Seite, um dich umzudrehen.'); }
  [].forEach.call(document.querySelectorAll('[data-an]'), function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-an'); A.an[k] = !A.an[k]; b.setAttribute('aria-pressed', String(!!A.an[k])); A.neu(); }); });
  function tippen(x) { t('l-tipp', !x ? '' : x.objekt ? x.objekt.id + (x.objekt.name ? ' ' + x.objekt.name : '') + ': ' + H.TYP[x.objekt.typ][0] + '. ' + x.objekt.text : x.planet ? x.planet.n + ': ' + z(x.planet.m, 1) + ' mag, ' + z(x.planet.gr, 1) + '″ groß, ' + z(x.planet.d, 2) + ' AE entfernt.' : x.mond ? 'Mond: ' + $('mo-p').textContent + ', ' + $('mo-k').textContent + ' beleuchtet.' : 'Sonne. Fotografiere sie nie ohne Sonnenfilter vor dem Objektiv.'); if (x && x.objekt) { A.wahl = x.objekt; A.neu(); } }
  if (window.innerWidth <= 700) { [].forEach.call(document.querySelectorAll('.ob-felder details'), function (d) { d.open = false; }); }
  $('l-kurve').parentNode.addEventListener('toggle', function () { if (this.open) { kurve(jetzt()); } });
  modus(); if (g.ort) { H.schreiben(S.ort); }
  A.ort = S.ort; A.ms = jetzt(); A.mittig(); alles();
  var min = 0; setInterval(function () { if (document.hidden) { return; } if (S.live) { schnell(); min++; if (min % 10 === 0) { bild(); zeit(); } if (min % 120 === 0) { langsam(); } } }, 1000);
  window.addEventListener('resize', spaeter);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S.live) { alles(); } });
  window.LIVE = { S: S, A: A };
})();
