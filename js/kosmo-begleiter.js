/* Kosmo als kleiner Begleiter im Astro-Bereich: sagt von selbst, was als Nächstes zu tun ist, und beantwortet Fragen in Textform.
   Läuft ganz im Browser, speichert und überträgt nichts. */
(function () {
  'use strict';
  if (!window.KOSMO || document.querySelector('.ko')) return;
  var LG = (window.SPRACHE && window.SPRACHE.lang) || (/[?&]lang=([a-z]{2})/.exec(location.search) || [])[1] || (document.documentElement.lang || 'de').slice(0, 2), P = location.pathname, $ = function (i) { return document.getElementById(i); };
  if (!/^(de|en|sk|it|es|hr|ru)$/.test(LG)) LG = 'de'; var T = null;
  function t(k, a) { return T ? String(T[k]).replace('{a}', a === undefined ? '' : a) : ''; }
  function mk(g, k, x, zu) { var e = document.createElement(g); if (k) e.className = k; if (x) e.textContent = x; if (zu) zu.appendChild(e); return e; }
  function da(e) { return !!(e && e.offsetParent); } function seite(s) { return P.indexOf(s) >= 0; }
  var box = mk('div', 'ko'), kn = mk('button', 'ko-k', '', box), bu = mk('div', 'ko-b'), bt = mk('p', '', '', bu), zu = mk('button', 'ko-x', '×', bu); box.setAttribute('data-noi18n', ''); kn.type = zu.type = 'button'; kn.setAttribute('aria-label', 'Kosmo'); bu.setAttribute('role', 'status'); bu.hidden = true; box.insertBefore(bu, kn);
  if (/\/astro\/milchstrasse\/?$|milchstrasse\.html/.test(P)) box.classList.add('hoch'); var K = KOSMO(mk('canvas', '', '', kn), mk('canvas', '', '', kn), { n: 1700 }); document.body.appendChild(box); setTimeout(function () { K.an(); setTimeout(function () { K.geste('winken'); }, 1500); }, document.querySelector('.mi') ? 3600 : 300);

  /* ---------- Hinweise: was ist jetzt zu tun? ---------- */
  function wert(i) { var e = $(i); return e ? e.textContent.trim() : ''; }
  function rat() {
    var c = $('cockpit'), k;
    if (c) {
      k = c.className; if (/c-flug/.test(k)) return t('t_wahl'); if (/c-ort/.test(k)) return t('t_ort');
      if (/c-mot/.test(k)) { var N = {}, gut; T.motive.split(',').forEach(function (n, i) { N[['milch', 'mond', 'sterne', 'nebel', 'planet', 'meteor'][i]] = n; }); gut = [].filter.call(document.querySelectorAll('.hm.a2'), da).map(function (x) { return N[x.id.slice(3)]; }).filter(Boolean).slice(0, 3); return gut.length ? t('t_mot1', gut.join(', ')) : t('t_mot0'); }
      if (da($('p-r')) && da($('pl-c'))) return t('t_plan'); if (da($('h-kam')) && $('h-obj') && $('h-obj').disabled) return t('t_kam'); if (da($('h-obj'))) return t('t_obj'); return t('t_start');
    }
    if ($('stk')) { if (da($('st-3'))) return t('t_s3'); if (da($('st-4'))) return t('t_s4'); if (!da($('st-2'))) return t('t_s1'); k = +wert('st-n-light') || 0; return !k ? t('t_s2') : k < 2 ? t('t_s2b') : t(k < 8 ? 't_s2c' : 't_s2d', k); }
    return t(seite('milchstrassen-planer') ? 't_planer' : seite('live') ? 't_live' : seite('lernen') ? (document.querySelector('.lq') ? 't_kurs' : 't_kurse') : seite('atlas') ? 't_atlas' : seite('objekte') ? 't_liste' : seite('rechner') ? 't_rech' : seite('ereignisse') ? 't_er' : seite('milchstrasse') ? 't_milch' : seite('wissen') ? 't_wissen' : 't_frei');
  }
  var alt = '', weg = 0, still = false;
  function blase(t) { bt.textContent = t; bu.hidden = false; bu.classList.remove('neu'); void bu.offsetWidth; bu.classList.add('neu'); clearTimeout(weg); weg = setTimeout(function () { bu.hidden = true; }, 4500 + t.length * 75); }
  function pruef() { if (!T || document.hidden || document.querySelector('.mi') || offen) return; var w = rat(); if (w === alt) return; alt = w; if (tipp) tipp.textContent = w; if (!still) { blase(w); K.geste(w === T.t_plan ? 'foto' : w === T.t_s4 ? 'ja' : w === T.t_s3 ? 'denken' : 'reden'); } }
  zu.addEventListener('click', function (e) { e.stopPropagation(); bu.hidden = true; still = true; }); bu.addEventListener('click', function () { auf(); });

  /* ---------- Gespräch ---------- */
  var offen = false, d = null, log, feld, G = null, tipp = null, lade = null, tk = 0;
  function script(u) { return new Promise(function (ja, nein) { var s = document.createElement('script'); s.src = u; s.onload = ja; s.onerror = nein; document.head.appendChild(s); }); }
  function holen() { return lade || (lade = (window.HIMMEL ? Promise.resolve() : script('/js/himmel.js')).then(function () { return Promise.all([window.OBJEKTE ? 0 : script('/js/objekte.js'), window.KAMERAS ? 0 : script('/js/ausruestung.js'), LG === 'de' || window.OSPR ? 0 : script('/js/sprachen/o-' + LG + '.js'), script('/js/kosmo/wissen-' + LG + '.js')]); }).then(function () { return script('/js/kosmo-rat.js'); }).catch(function (e) { lade = null; throw e; })); }
  function ort() { var H = window.HIMMEL, a = null; try { a = H.lesen().ort; } catch (e) { a = null; } return a || (H && H.START); }
  function fett(t, p) { t.split('\n').forEach(function (z) { var a = mk('p', '', '', p); z.split('**').forEach(function (s, i) { if (s) { if (i % 2) mk('b', '', s, a); else a.appendChild(document.createTextNode(s)); } }); }); }
  function zeile(k, t) { var e = mk('div', 'ko-z ' + k, '', log); if (t) fett(t, e); return e; }
  function runter(e) { if (e && e.offsetHeight > log.clientHeight - 30) log.scrollTop = e.offsetTop - log.offsetTop - 6; else log.scrollTop = log.scrollHeight; }
  function chips(L, e) { if (!L || !L.length) return; var c = mk('div', 'ko-c', '', e); L.forEach(function (q) { var b = mk('button', '', q, c); b.type = 'button'; b.addEventListener('click', function () { frage(q); }); }); }
  function frage(q) {
    q = q.trim(); if (!q) return; var nr = ++tk; zeile('ich', q); feld.value = ''; var w = zeile('er warte', '…'); runter(); G.geste('denken'); var t0 = Date.now();
    holen().then(function () { setTimeout(function () {
      if (nr !== tk) { w.remove(); return; } var r; try { r = window.KOSMORAT.antwort(q, { zeit: Date.now(), ort: ort() }); } catch (e) { r = null; } if (!r) r = { a: t('fehler'), form: 'kosmo', mehr: [t('f_heute')] };
      w.className = 'ko-z er'; w.textContent = ''; fett(r.a, w); if (r.l) { var a = mk('a', 'ko-l', r.l[1], w), h = [].filter.call(document.querySelectorAll('a[href]'), function (x) { return x !== a && x.getAttribute('href').split(/[?#]/)[0] === r.l[0]; })[0]; a.href = h ? h.getAttribute('href') : r.l[0]; } if (r.q) mk('small', '', t('nach', r.q), w); chips(r.mehr, w); runter(w);
      if (r.form === 'kamera') { G.zeige('kosmo'); G.geste('foto'); } else { G.zeige(r.form); G.geste(r.sicher === false ? 'nein' : r.form === 'kosmo' ? 'ja' : 'reden'); } d.setAttribute('data-form', r.form === 'kamera' ? 'kosmo' : r.form);
    }, Math.max(0, 650 - (Date.now() - t0))); }).catch(function () { w.className = 'ko-z er'; w.textContent = ''; fett(t('netz'), w); G.geste('nein'); });
  }
  function bauen() {
    d = mk('section', 'ko-p'); d.setAttribute('data-noi18n', ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Kosmo'); d.lang = LG; var k = mk('div', 'ko-kopf', '', d), bi = mk('div', 'ko-bild', '', k), te = mk('div', 'ko-te', '', k), x = mk('button', 'ko-x', '×', k); x.type = 'button'; x.setAttribute('aria-label', t('zu')); x.addEventListener('click', schliessen);
    G = KOSMO(mk('canvas', '', '', bi), mk('canvas', '', '', bi), { n: /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 2800 : 4200, dauer: .9 }); mk('b', '', 'Kosmo', te); tipp = mk('p', '', rat(), te);
    log = mk('div', 'ko-log', '', d); log.setAttribute('aria-live', 'polite'); var f = mk('form', 'ko-f', '', d); feld = mk('input', '', '', f); feld.type = 'text'; feld.maxLength = 200; feld.placeholder = t('feldp'); feld.setAttribute('aria-label', t('feldp')); feld.autocomplete = 'off'; feld.setAttribute('enterkeyhint', 'send'); var s = mk('button', '', t('fragen'), f); s.type = 'submit'; f.addEventListener('submit', function (e) { e.preventDefault(); frage(feld.value); });
    var e = zeile('er', t('hallo')); chips([t('f_heute'), t('f_bel'), t('f_neu')], e); document.body.appendChild(d); d.addEventListener('keydown', function (v) { if (v.key === 'Escape') { v.stopPropagation(); schliessen(); } });
  }
  function auf() { if (offen || !T) return; offen = true; bu.hidden = true; if (!d) bauen(); d.hidden = false; box.classList.add('zu'); K.aus(); G.an(); tipp.textContent = rat(); if (!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) feld.focus(); setTimeout(function () { G.geste('winken'); }, 900); holen().catch(function () {}); }
  function schliessen() { offen = false; d.hidden = true; G.aus(); box.classList.remove('zu'); K.an(); kn.focus({ preventScroll: true }); }
  /* auch ein Tipp neben das Fenster schließt es */
  document.addEventListener('pointerdown', function (e) { if (offen && d && !d.contains(e.target) && !box.contains(e.target)) schliessen(); });
  kn.addEventListener('click', auf); script('/js/kosmo/text-' + LG + '.js').then(function () { T = window.KOSMOTEXT; box.lang = LG; kn.setAttribute('aria-label', t('aria')); zu.setAttribute('aria-label', t('hinweiszu')); pruef(); setInterval(pruef, 900); });
  setInterval(function () { if (!offen && !document.hidden && bu.hidden) K.geste('foto'); }, 26000);
}());
