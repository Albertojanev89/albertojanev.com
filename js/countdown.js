/* Countdown auf der Startseite: erscheint von selbst 7 Tage vor dem nächsten Himmelsereignis und verschwindet, wenn es beginnt.
   Die Liste (js/countdown-daten.js) reicht bis 2035. Alles läuft im Browser, nichts wird gespeichert oder übertragen. */
(function () {
  'use strict';
  var box = document.getElementById('cdw'), E = window.CD_E, N = window.CD_T; if (!box || !E) { return; }
  var LG = ['de', 'en', 'sk', 'it', 'es', 'hr', 'ru'], l = (/[?&]lang=(en|sk|it|es|hr|ru)\b/.exec(location.search) || [])[1] || 'de', i = LG.indexOf(l), q = i ? '?lang=' + l : '', WOCHE = 7 * 1440;
  var T = {
    mehr: ['Mehr erfahren', 'Find out more', 'Zistiť viac', 'Scopri di più', 'Saber más', 'Saznaj više', 'Подробнее'][i],
    alle: ['Alle Himmelsereignisse', 'All sky events', 'Všetky úkazy na oblohe', 'Tutti gli eventi celesti', 'Todos los eventos del cielo', 'Svi nebeski događaji', 'Все небесные события'][i],
    ort: [['In Österreich nicht zu sehen.', 'Not visible from Austria.', 'Z Rakúska neviditeľné.', 'Non visibile dall’Austria.', 'No visible desde Austria.', 'Iz Austrije se ne vidi.', 'В Австрии не видно.'], ['In Österreich sichtbar.', 'Visible from Austria.', 'Viditeľné z Rakúska.', 'Visibile dall’Austria.', 'Visible desde Austria.', 'Vidljivo iz Austrije.', 'Видно в Австрии.'], ['In Österreich teilweise sichtbar.', 'Partly visible from Austria.', 'Z Rakúska čiastočne viditeľné.', 'Visibile in parte dall’Austria.', 'Visible en parte desde Austria.', 'Djelomično vidljivo iz Austrije.', 'В Австрии видно частично.'], ['', '', '', '', '', '', '']],
    art: [['Höhepunkt', 'Maximum', 'Maximum', 'Massimo', 'Máximo', 'Maksimum', 'Максимум'], ['Beginn', 'Start', 'Začiatok', 'Inizio', 'Comienzo', 'Početak', 'Начало'], ['Beste Zeit in Österreich', 'Best time in Austria', 'Najlepší čas v Rakúsku', 'Ora migliore in Austria', 'Mejor hora en Austria', 'Najbolje vrijeme u Austriji', 'Лучшее время в Австрии'], ['Zeitpunkt', 'Time', 'Čas', 'Momento', 'Momento', 'Vrijeme', 'Время']],
    W: [['Tag', 'Tage', 'Stunde', 'Stunden', 'Minute', 'Minuten', 'Sekunde', 'Sekunden'], ['day', 'days', 'hour', 'hours', 'minute', 'minutes', 'second', 'seconds'], ['deň', 'dni', 'dní', 'hodina', 'hodiny', 'hodín', 'minúta', 'minúty', 'minút', 'sekunda', 'sekundy', 'sekúnd'], ['giorno', 'giorni', 'ora', 'ore', 'minuto', 'minuti', 'secondo', 'secondi'], ['día', 'días', 'hora', 'horas', 'minuto', 'minutos', 'segundo', 'segundos'], ['dan', 'dana', 'dana', 'sat', 'sata', 'sati', 'minuta', 'minute', 'minuta', 'sekunda', 'sekunde', 'sekundi'], ['день', 'дня', 'дней', 'час', 'часа', 'часов', 'минута', 'минуты', 'минут', 'секунда', 'секунды', 'секунд']][i],
    bis: ['Countdown bis: ', 'Countdown to: ', 'Odpočet: ', 'Conto alla rovescia: ', 'Cuenta atrás: ', 'Odbrojavanje: ', 'Обратный отсчёт: '][i]
  };
  function mehrzahl(n) { var h = n % 100, z = n % 10; if (l === 'sk') { return n === 1 ? 0 : n > 1 && n < 5 ? 1 : 2; } if (l === 'hr' || l === 'ru') { return h > 10 && h < 15 ? 2 : z === 1 ? 0 : z > 1 && z < 5 ? 1 : 2; } return n === 1 ? 0 : 1; }
  function wort(k, n) { var f = T.W.length / 4; return T.W[k * f + mehrzahl(n)]; }
  function mk(g, k, x, zu) { var e = document.createElement(g); if (k) { e.className = k; } if (x) { e.textContent = x; } if (zu) { zu.appendChild(e); } return e; }
  /* zum Ansehen: ?jetzt=2027-02-19T12:00Z stellt die Uhr dieser Anzeige */
  var vor = /[?&]jetzt=([\dT:Z.-]+)/.exec(location.search), ab = vor && !isNaN(Date.parse(vor[1])) ? Date.parse(vor[1]) - Date.now() : 0;
  function jetzt() { return Date.now() + ab; }
  function naechstes() { var m = jetzt() / 60000, k; for (k = 0; k < E.length; k++) { if (E[k][0] > m) { return E[k][0] - m <= WOCHE ? E[k] : null; } } return null; }
  function zz(n) { return (n < 10 ? '0' : '') + n; }
  var da = null, Z = [], uhr = 0;
  function bau(e) {
    var t = N[e[2]][i], d = new Date(e[0] * 60000), k, a, r, o, zeit; box.textContent = ''; Z = []; k = mk('section', 'cd', '', box); k.setAttribute('data-noi18n', ''); k.setAttribute('aria-labelledby', 'cdH');
    a = mk('img', 'cd-b', '', k); a.src = '/bilder/countdown/' + e[1] + '.webp'; a.alt = ''; a.width = 1800; a.height = 1000; a.decoding = 'async';
    a = mk('p', 'cd-m', '', k); o = mk('img', '', '', a); o.src = '/bilder/astro/astronomical-visibility-model.svg'; o.alt = ''; o.width = o.height = 400; mk('span', '', 'Astronomical Visibility Model', a);
    r = mk('div', 'cd-t', '', k); a = mk('h2', '', t, r); a.id = 'cdH';
    try { zeit = d.toLocaleString(l === 'de' ? 'de-AT' : l, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (x) { zeit = d.toLocaleString(); }
    mk('p', '', T.art[e[4]][i] + ': ' + zeit + (T.ort[e[3]][i] ? '. ' + T.ort[e[3]][i] : ''), r);
    a = mk('a', 'cd-k', T.mehr, r); a.href = '/astro/ereignisse/' + q; a.setAttribute('aria-label', T.mehr + ': ' + T.alle);
    r = mk('div', 'cd-z', '', k); r.setAttribute('role', 'timer'); r.setAttribute('aria-label', T.bis + t); for (a = 0; a < 3; a++) { o = mk('div', '', '', r); Z.push([mk('b', '', '', o), mk('span', '', '', o)]); }
    box.hidden = false; da = e;
  }
  function zeig() {
    clearTimeout(uhr); var e = naechstes(), s, w, a; if (!e) { box.hidden = true; box.textContent = ''; da = null; uhr = setTimeout(zeig, 60000); return; }
    if (e !== da) { bau(e); }
    s = Math.max(0, Math.ceil((e[0] * 60000 - jetzt()) / 1000)); w = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; a = w[0] ? 0 : 1;   /* am letzten Tag Stunden, Minuten, Sekunden */
    Z.forEach(function (z, k) { var n = w[k + a], x = zz(n), y = wort(k + a, n); if (z[0].textContent !== x) { z[0].textContent = x; } if (z[1].textContent !== y) { z[1].textContent = y; } });
    uhr = setTimeout(zeig, 1000 - jetzt() % 1000);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { zeig(); } }); zeig();
})();
