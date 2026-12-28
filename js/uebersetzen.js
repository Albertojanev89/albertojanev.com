/* Übersetzt die Astro-Seiten im Browser (?lang=en|sk|it|es|hr|ru) und setzt die Sprachwahl in den Kopf.
   Wörterbücher: js/sprachen/a-<l>.js und o-<l>.js, erzeugt mit tools/sprachen/woerter.py. Es wird nichts gespeichert oder übertragen. */
(function () {
  'use strict';
  var NAMEN = [['de', 'Deutsch'], ['en', 'English'], ['sk', 'Slovenčina'], ['it', 'Italiano'], ['es', 'Español'], ['hr', 'Hrvatski'], ['ru', 'Русский']], WAHL = { de: 'Sprache', en: 'Language', sk: 'Jazyk', it: 'Lingua', es: 'Idioma', hr: 'Jezik', ru: 'Язык' };
  var A = window.ASPR, HT = document.documentElement, eigen = /^\/(en|sk|it|es|hr|ru)\//.exec(location.pathname), LG = A ? A.l : eigen ? eigen[1] : 'de', PR = /\/(en\/)?principium\b/.test(location.pathname) || /^\/?principium/.test(location.pathname.split('/').pop());
  /* Sprachwahl im Kopf (nicht auf den Lernseiten, dort stehen Links) */
  (function () {
    var w = document.querySelector('.top .w'), l, s; if (!w || document.querySelector('.lsp')) { return; }
    l = document.createElement('label'); l.className = 'spw'; l.setAttribute('data-noi18n', ''); s = document.createElement('select'); s.setAttribute('aria-label', WAHL[LG]);
    NAMEN.forEach(function (n) { var o = document.createElement('option'); o.value = n[0]; o.textContent = n[1]; o.lang = n[0]; o.selected = n[0] === LG; s.appendChild(o); });
    s.addEventListener('change', function () { var p = location.pathname, q = s.value === 'de' ? '' : '?lang=' + s.value; if (PR) { p = s.value === 'en' ? '/en/principium/' : '/principium/'; q = s.value === 'en' ? '' : q; if (!/^\/(en\/)?principium/.test(location.pathname)) { p = s.value === 'en' ? 'principium-en.html' : 'principium.html'; } } location.href = p + q + location.hash; });
    l.appendChild(s); w.appendChild(l);
  })();
  if (!A) { return; }

  var S = A.s, O = window.OSPR || {}, B = A.b, KN = {}, EN = LG === 'en', SL = LG === 'sk' || LG === 'ru';
  function hat(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function norm(s) { return s.replace(/[\s\u00a0]+/g, ' ').trim(); }
  /* Zahlen, Monate, Wochentage, Himmelsrichtungen */
  function zahlen(s) {
    if (LG === 'it' || LG === 'es' || LG === 'hr') { return s; }
    return s.replace(/(^|[^\d.,:/])(\d{1,3}(?:\.\d{3})+|\d+)(,\d+)?(?![\d:]|\.\d)/g, function (m, v, g, d) { if (g.indexOf('.') > 0) { g = g.replace(/\./g, EN ? ',' : '\u00a0'); } return v + g + (d ? (EN ? '.' + d.slice(1) : d) : ''); });
  }
  var MD = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], MK = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'], WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], WK = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  var X = {
    en: ['January February March April May June July August September October November December', '', 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday', 'Sun Mon Tue Wed Thu Fri Sat', 'NESW', 'h', 'min'],
    sk: ['január február marec apríl máj jún júl august september október november december', 'januára februára marca apríla mája júna júla augusta septembra októbra novembra decembra', 'jan feb mar apr máj jún júl aug sep okt nov dec', 'nedeľa pondelok utorok streda štvrtok piatok sobota', 'ne po ut st št pi so', 'SVJZ', 'h', 'min'],
    it: ['gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre', '', 'gen feb mar apr mag giu lug ago set ott nov dic', 'domenica lunedì martedì mercoledì giovedì venerdì sabato', 'dom lun mar mer gio ven sab', 'NESO', 'h', 'min'],
    es: ['enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', '', 'ene feb mar abr may jun jul ago sep oct nov dic', 'domingo lunes martes miércoles jueves viernes sábado', 'dom lun mar mié jue vie sáb', 'NESO', 'h', 'min'],
    hr: ['siječanj veljača ožujak travanj svibanj lipanj srpanj kolovoz rujan listopad studeni prosinac', 'siječnja veljače ožujka travnja svibnja lipnja srpnja kolovoza rujna listopada studenoga prosinca', 'sij velj ožu tra svi lip srp kol ruj lis stu pro', 'nedjelja ponedjeljak utorak srijeda četvrtak petak subota', 'ned pon uto sri čet pet sub', 'SIJZ', 'h', 'min'],
    ru: ['январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь', 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря', 'янв фев мар апр май июн июл авг сен окт ноя дек', 'воскресенье понедельник вторник среда четверг пятница суббота', 'вс пн вт ср чт пт сб', 'СВЮЗ', 'ч', 'мин'] }[LG].map(function (x, i) { return i < 5 ? x.split(' ') : x; });
  if (!X[1][0]) { X[1] = X[0]; }
  function gross(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function mon(n) { var i = MD.indexOf(n); if (i < 0) { i = MK.indexOf(n); } if (n === 'Januar') { i = 0; } return i; }
  var P = LG === 'sk' || LG === 'hr' ? '.' : '', DE = LG === 'es' ? ' de ' : ' ';
  function tag(d, m, j) { return d + P + DE + X[1][m] + (j ? DE + j + (LG === 'hr' ? '.' : '') : ''); }
  var MO = '(' + MD.concat('Januar').join('|') + ')', RD = new RegExp('^(\\d{1,2})\\. ' + MO + '(?: (\\d{4}))?$'), RP = new RegExp('^(\\d{1,2})\\.(?: ?/ ?| bis | – )(\\d{1,2})\\. ' + MO + '(?: (\\d{4}))?$'), RM = new RegExp('^' + MO + '(?: (\\d{4}))?$'), RQ = new RegExp('^(\\d{1,2}\\. ' + MO + '(?: \\d{4})?)/(\\d{1,2}\\. ' + MO + '(?: \\d{4})?)$'), RW = new RegExp('^(' + WD.concat(WK).join('|') + ')(,?) (.+)$');
  function zeit(s) {                       /* Datum, Uhrzeit, Dauer, Koordinaten; sonst null */
    var m, a, b;
    if ((m = RD.exec(s))) { return tag(m[1], mon(m[2]), m[3]); }
    if ((m = RP.exec(s))) { return m[1] + P + (s.indexOf('/') > 0 ? '/' : '–') + tag(m[2], mon(m[3]), m[4]); }
    if ((m = RQ.exec(s))) { return zeit(m[1]) + ' / ' + zeit(m[3]); }
    if ((m = RM.exec(s))) { return gross(X[0][mon(m[1])]) + (m[2] ? ' ' + m[2] : ''); }
    if (MK.indexOf(s) >= 0) { return X[2][MK.indexOf(s)]; }
    if (WD.indexOf(s) >= 0) { return gross(X[3][WD.indexOf(s)]); }
    if (WK.indexOf(s) >= 0 && s !== 'So') { return gross(X[4][WK.indexOf(s)]); }
    if ((m = RW.exec(s))) { a = WD.indexOf(m[1]); a = a >= 0 ? X[3][a] : X[4][WK.indexOf(m[1])]; b = zeit(m[3]); if (b !== null) { return gross(a) + m[2] + ' ' + b; } }
    if ((m = /^(\d{1,2})(?::(\d\d))?(?::(\d\d))? Uhr$/.exec(s))) { return m[1] + ':' + (m[2] || '00') + (m[3] ? ':' + m[3] : ''); }
    if ((m = /^(?:(\d+) Std\.? ?)?(?:(\d+) Min\.?)?$/.exec(s)) && (m[1] || m[2])) { return (m[1] ? m[1] + ' ' + X[6] : '') + (m[1] && m[2] ? ' ' : '') + (m[2] ? m[2] + ' ' + X[7] : ''); }
    if (/^(?:[NOSW]|NO|SO|SW|NW|NNO|ONO|OSO|SSO|SSW|WSW|WNW|NNW)$/.test(s)) { return s.replace(/[NOSW]/g, function (c) { return X[5].charAt('NOSW'.indexOf(c)); }); }
    if ((m = /^([−-]?\d+(?:,\d+)?°) ([NOSW])$/.exec(s))) { return zahlen(m[1]) + ' ' + zeit(m[2]); }
    if ((m = /^(.*\d°(?: ?\d+[′'])?) ([NS])(, .*\d°(?: ?\d+[′'])?) ([OW])$/.exec(s)) && !/[a-zäöü]{3}/.test(m[1])) { return zahlen(m[1]) + ' ' + zeit(m[2]) + zahlen(m[3]) + ' ' + zeit(m[4]); }
    return null;
  }
  /* Länder: deutsche Namen rückwärts über die Namensliste des Browsers */
  var LD = null;
  function land(s) {
    if (!LD) { LD = {}; try { var d = new Intl.DisplayNames(['de'], { type: 'region', fallback: 'none' }), z = new Intl.DisplayNames([LG], { type: 'region', fallback: 'none' }), e = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' }), i, k, c, n, t; for (i = 65; i < 91; i++) { for (k = 65; k < 91; k++) { c = String.fromCharCode(i, k); n = d.of(c); t = z.of(c); if (n && t) { LD[n] = LD[n] || t; if (e.of(c)) { LD[e.of(c)] = LD[e.of(c)] || t; } } } } } catch (x) { LD = {}; } }
    return hat(LD, s) ? LD[s] : null;
  }
  /* Muster mit Platzhaltern: {a} {b} {c} beliebig, {n} {m} {k} Zahl */
  var MU = A.m.map(function (m) { var n = [], f = m[0].replace(/\{\w\}/g, ''), r = m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{(\w)\\\}/g, function (x, k) { n.push(k); return /[nmk]/.test(k) ? '([−+-]?\\d+(?:[.,]\\d+)*)' : '(.+?)'; }); return { r: new RegExp('^' + r + '$'), n: n, z: m[1], g: f.replace(/[\s.,:;()]/g, '').length, o: m[0] }; }).sort(function (a, b) { return b.g - a.g; });
  /* Eigennamen: Sterne aus dem Katalog, Objektnummern, gewählter Ort */
  var EIG = {}, voll = 0; function eig(s) { if (!voll && window.KATALOG && window.OBJEKTE) { voll = 1; (KATALOG.namen || []).forEach(function (n) { EIG[n[3]] = 1; }); OBJEKTE.forEach(function (o) { EIG[o[0]] = 1; }); } return hat(EIG, s); }
  ['Apple Books', 'Skylum Marketplace', 'Principium Bundle', 'English', 'Micro Four Thirds', 'APS-C (Sony, Nikon, Fuji)', 'APS-C (Canon)', 'Sydney'].forEach(function (n) { EIG[n] = 1; });
  function ortname() { var f = document.querySelector('main [role=combobox]'); return f && f.value || 'Schärding'; }
  function neutral(s) { return !/[A-Za-zÄÖÜäöüß]{3}/.test(s.replace(/\b(?:NGC|HCG|Abell|UTC|MESZ|MEZ|GPS|ISO|APS|Mission|Astronomical|Visibility|Model|Sky|Alberto|Janev|Principium|YouTube|NASA|km\/h|hPa|mag)\b/g, '')); }
  function muster(s, streng, t) {
    var i, k, m, u, w, r, gut; for (i = 0; i < MU.length; i++) {
      u = MU[i]; if (!streng && u.g < 6) { break; } m = u.r.exec(s); if (!m) { continue; } w = {}; gut = true;
      for (k = 0; k < u.n.length && gut; k++) { r = /[nmk]/.test(u.n[k]) ? zahlen(m[k + 1]) : such(m[k + 1], t + 1); if (r === null) { if (streng) { gut = false; } else { fehlt(m[k + 1]); r = zahlen(m[k + 1]); } } w[u.n[k]] = r; }
      if (gut) { return u.z.replace(/\{(\w)\}/g, function (x, q) { return w[q]; }); }
    } return null;
  }
  function teile(s) { var aus = [], a = 0, re = /[.!?]\s+(?=[A-ZÄÖÜ„<\d])/g, m, v; while ((m = re.exec(s))) { v = s.slice(a, m.index); if (!/\b(?:19|20)\d\d$/.test(v) && /(\d|ca|Std|Min|Mio|J|\bz|\bB)$/.test(v) || (v.match(/<\d+>/g) || []).length % 2) { continue; } aus.push(s.slice(a, m.index + 1)); a = m.index + m[0].length; } aus.push(s.slice(a)); return aus; }
  function lokal(s) { var n = {}, z = 0; return s.replace(/<(\d+)>/g, function (x, k) { if (!n[k]) { n[k] = ++z; } return '<' + n[k] + '>'; }); }
  function tagsZurueck(orig, neu) { var l = [], n = {}; orig.replace(/<(\d+)>/g, function (x, k) { if (!n[k]) { n[k] = 1; l.push(k); } }); return neu.replace(/<(\d+)>/g, function (x, k) { return '<' + l[k - 1] + '>'; }); }
  function such(s, t) {                     /* Übersetzung oder null */
    var m, r, l, q, i; t = t || 0; if (!s) { return s; } if (hat(KN, s)) { return KN[s]; }
    if (hat(S, s)) { return S[s] || s; } if (hat(O, s)) { return O[s]; } if (hat(B, s)) { return B[s]; }
    if (hat(S, '<1>' + s)) { return S['<1>' + s].replace(/^<1>/, ''); } if (s.indexOf('& ') > 0 && hat(S, s.replace(/& /g, '&amp; '))) { return S[s.replace(/& /g, '&amp; ')].replace(/&amp;/g, '&'); }
    if ((r = zeit(s)) !== null) { return r; }
    if (s.indexOf('<') >= 0) {
      l = lokal(s); if (hat(S, l)) { return tagsZurueck(s, S[l] || l); }
      if ((m = /^((?:<\d+>\s*)+)(.*)$/.exec(s)) && (r = such(m[2], t + 1)) !== null) { return m[1] + r; }
      if ((m = /^(.*?)((?:\s*<\d+>)+)$/.exec(s)) && (r = such(m[1], t + 1)) !== null) { return r + m[2]; }
      if (l !== s && (r = muster(l, true, t)) !== null) { return tagsZurueck(s, r); }
    }
    if (t > 6) { return null; }
    if ((r = land(s)) !== null) { return r; }
    if (eig(s) || s === ortname()) { return s; }
    q = teile(s); if (q.length > 1) { l = q.map(function (x) { return such(x, t + 1); }); if (l.every(function (x) { return x !== null; })) { return l.join(' '); } }
    if ((r = muster(s, true, t)) !== null) { return r; }
    if (neutral(s)) { return zahlen(s); }
    if (!t && q.length > 1 && l.some(function (x) { return x !== null; })) { return q.map(function (x, k) { return l[k] !== null ? l[k] : grob(x, 1); }).join(' '); }
    if ((m = /^((?:M|C|NGC|IC|B|Sh2-|vdB|LDN|Cr|Mel|HCG|Abell|CTB|Kemble|Jones|Simeis)[\d-]+A?|[A-Z][A-Za-z]+(?:-SNR)?) (.+)$/.exec(s)) && hat(O, m[2])) { r = hat(S, m[1]) ? S[m[1]] : m[1]; return O[m[2]].indexOf(r) === 0 ? O[m[2]] : r + ' ' + O[m[2]]; }
    if ((m = /^(.*[^.])([.:!?…])$/.exec(s)) && (r = such(m[1], t + 1)) !== null) { return r + m[2]; }
    if ((m = /^[(„](.*)[)“]$/.exec(s)) && (r = such(m[1], t + 1)) !== null) { return s.charAt(0) + r + s.slice(-1); }
    for (i = 0; i < 6; i++) { l = [' · ', ': ', ' | ', ' – ', ', ', ' ('][i]; if (s.indexOf(l) > 0) { q = s.split(l).map(function (x) { return i === 5 && x.slice(-1) === ')' ? (r = such(x.slice(0, -1), t + 1)) === null ? null : r + ')' : such(x, t + 1); }); if (q.every(function (x) { return x !== null; })) { return q.join(l); } } }
    return null;
  }
  function grob(s, t) { var r = muster(s, false, t || 0), q; if (r !== null) { return r; } if (s.length < 70 && s.indexOf(', ') > 0) { q = s.split(', '); r = q.map(function (x) { return such(x, 3); }); if (r.some(function (x, k) { return x !== null && x !== q[k]; })) { return r.map(function (x, k) { return x === null ? q[k] : x; }).join(', '); } } fehlt(s); return zahlen(s); }
  var F = window.__fehlt = {}; function fehlt(s) { if (/[a-zäöüß]{3}/.test(s)) { F[s] = 1; } }
  var anz = 0; function tr(s) { var r; if (hat(KN, s)) { return KN[s]; } r = such(s); if (r === null) { r = grob(s); } if (++anz > 6000) { KN = {}; anz = 0; } KN[s] = r; return r; }
  function trT(s) { var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); if (!m[2]) { return s; } var n = norm(m[2]), r = tr(n); return r === n ? s : m[1] + r + m[3]; }

  /* Seite durchgehen */
  var BL = /^(P|LI|H1|H2|H3|H4|H5|H6|DIV|UL|OL|TABLE|TR|SECTION|ARTICLE|NAV|HEADER|FOOTER|BLOCKQUOTE|FIGURE|FORM|MAIN|DETAILS|SUMMARY|DL)$/, AT = ['aria-label', 'alt', 'title', 'placeholder', 'data-l', 'data-n', 'aria-valuetext', 'aria-roledescription'], WAR = new WeakMap(), TAG = /<[^>]+>/g;
  function block(el) { for (var c = el.firstElementChild; c; c = c.nextElementSibling) { if (BL.test(c.tagName) || block(c)) { return true; } } return false; }
  function attr(el) { AT.forEach(function (a) { var v = el.getAttribute(a), w; if (!v) { return; } w = WAR.get(el) || {}; if (w[a] === v) { return; } v = trT(v); w[a] = v; WAR.set(el, w); if (v !== el.getAttribute(a)) { el.setAttribute(a, v); } }); }
  function text(n) { if (WAR.get(n) === n.nodeValue) { return; } var v = trT(n.nodeValue); WAR.set(n, v); if (v !== n.nodeValue) { n.nodeValue = v; } }
  function aus(el) { return !el || el.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName) || (el.closest && el.closest('[data-noi18n],.lsp')); }
  function merke(el) { for (var n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3) { WAR.set(n, n.nodeValue); } else if (n.nodeType === 1) { attr(n); merke(n); } } }
  function link(a) {
    var h = a.getAttribute('href'), p, q; if (!h || /[?]/.test(h) || !(/^\/(?!\/)/.test(h) || /^[a-z][a-z-]*\.html/.test(h))) { return; } p = h.split('#'); q = p[1] !== undefined ? '#' + p.slice(1).join('#') : '';
    if (/\.\w+$/.test(p[0]) && !/\.html$/.test(p[0])) { return; } if (/^\/(en|sk|it|es|hr|ru)\//.test(p[0]) || /^lernen-(en|sk|it|es|hr|ru)\b|^principium-en/.test(p[0])) { return; }
    if (p[0].indexOf('/astro/lernen/') === 0) { h = '/' + LG + p[0] + q; } else if (/^lernen(-[a-z-]+)?\.html$/.test(p[0])) { h = p[0].replace('lernen', 'lernen-' + LG) + q; } else if (EN && p[0] === '/principium/') { h = '/en/principium/' + q; } else if (EN && p[0] === 'principium.html') { h = 'principium-en.html' + q; } else { h = p[0] + '?lang=' + LG + q; }
    a.setAttribute('href', h);
  }
  function geh(el) {
    if (aus(el)) { return; } attr(el); if (el.tagName === 'A') { link(el); }
    var n, eig = 0, kind = 0; for (n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3 && /[A-Za-zÄÖÜäöü\d]/.test(n.nodeValue)) { eig++; } else if (n.nodeType === 1) { kind++; } }
    if (eig && kind && !block(el) && el.namespaceURI === HT.namespaceURI && !/^(SELECT|LABEL)$/.test(el.tagName)) {
      var T = [], h = norm(el.innerHTML), k, r; if (WAR.get(el) && WAR.get(el).h === h) { return; } k = h.replace(TAG, function (m) { T.push(m); return '<' + T.length + '>'; }); r = null;
      if (k.length < 1500 && /[A-Za-zÄÖÜäöü]{2}/.test(k.replace(TAG, ''))) { r = ganz(k); }
      if (r !== null) { r = r.replace(/<(\d+)>/g, function (x, q) { return T[q - 1]; }); if (norm(r) !== h) { el.innerHTML = r; } n = WAR.get(el) || {}; n.h = norm(el.innerHTML); WAR.set(el, n); merke(el); [].forEach.call(el.querySelectorAll('a[href]'), link); return; }
    }
    for (n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3) { if (/\S/.test(n.nodeValue)) { text(n); } } else if (n.nodeType === 1) { geh(n); } }
  }
  /* Satz mit Marken: nur wenn jeder Satz vollständig bekannt ist */
  function ganz(k) { var q = teile(k), r = q.map(function (x) { var l = lokal(x); return hat(S, l) ? tagsZurueck(x, S[l] || l) : x.indexOf('<') < 0 ? such(x, 1) : (l = muster(l, true, 1)) !== null ? tagsZurueck(x, l) : rand(x); }); return r.every(function (x) { return x !== null; }) ? r.join(' ') : null; }
  function rand(x) { var m = /^((?:<\d+>\s*)*)([^<]+)((?:\s*<\d+>)*)$/.exec(x), r; return m && (r = such(m[2], 1)) !== null ? m[1] + r + m[3] : null; }

  /* Himmelskarten: Beschriftung beim Zeichnen übersetzen */
  var nurEinmal = /milchstrasse(\/|\.html)?$/.test(location.pathname) || !!document.getElementById('welt');
  if (!nurEinmal && window.CanvasRenderingContext2D) { ['fillText', 'strokeText', 'measureText'].forEach(function (f) { var p = CanvasRenderingContext2D.prototype, alt = p[f]; p[f] = function (s) { arguments[0] = typeof s === 'string' ? trT(s) : s; return alt.apply(this, arguments); }; }); }

  function start() {
    HT.lang = LG; document.title = trT(document.title); var m = document.querySelector('meta[name="description"]'); if (m) { m.content = trT(m.content); }
    geh(document.body); HT.className = HT.className.replace(/ ?\bspl\b/, '');
    document.addEventListener('pointerdown', klick, true); document.addEventListener('click', klick, true);
    if (nurEinmal) { return; }
    var mo = new MutationObserver(function (l) { l.forEach(function (x) { var z = x.target; if (x.type === 'attributes') { if (!aus(z)) { if (x.attributeName === 'href') { if (z.tagName === 'A') { link(z); } } else { attr(z); } } } else if (x.type === 'characterData') { if (z.parentNode && !aus(z.parentNode)) { text(z); } } else if (x.addedNodes.length && !aus(z)) { if ([].some.call(x.addedNodes, function (n) { return n.nodeType === 3; })) { geh(z); } else { [].forEach.call(x.addedNodes, geh); } } }); mo.takeRecords(); });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: AT.concat('href') });
    var ti = document.querySelector('title'); if (ti) { new MutationObserver(function () { var t = trT(document.title); if (t !== document.title) { document.title = t; } }).observe(ti, { childList: true }); }
  }
  function klick(e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) { link(a); } }
  window.UEBERSETZEN = tr; start();
})();
