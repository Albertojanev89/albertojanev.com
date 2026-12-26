/* /astro/ereignisse/: Finsternisse, Meteore, Planeten bis 2035 */
(function () {
  'use strict';
  var el = document.getElementById('ereignisse'), E = window.EREIGNISSE; if (!el || !E) { return; }
  function $(i) { return document.getElementById(i); }
  el.hidden = false; var ART = ['Mondfinsternis', 'Sonnenfinsternis', 'Sternschnuppen', 'Opposition', 'Begegnung', 'Abstand zur Sonne', 'Mond', 'Jahreszeit'], MON = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], TG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], FM = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Vienna', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  function ort(min) { var o = {}; FM.formatToParts(new Date(min * 60000)).forEach(function (p) { o[p.type] = +p.value; }); return new Date(Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute)); }
  function zz(n) { return (n < 10 ? '0' : '') + n; } function uhr(d) { return zz(d.getUTCHours()) + ':' + zz(d.getUTCMinutes()); }
  var y = $('e-jahr'), art = '', j, jetzt = Date.now() / 60000, J0 = ort(Math.max(jetzt, E[0][0])).getUTCFullYear(); for (j = J0; j <= 2035; j++) { var op = document.createElement('option'); op.value = op.textContent = j; y.appendChild(op); }
  function liste() {
    var nur = $('e-nur').checked, L = E.filter(function (e) { return ort(e[0]).getUTCFullYear() === +y.value && e[0] > jetzt - 1440 && (art === '' || e[1] === +art) && (!nur || e[4]); }), box = $('e-liste'), mon = -1, ul; box.textContent = '';
    L.forEach(function (e) {
      var d = ort(e[5] || e[0]), li = document.createElement('li'), a, m = d.getUTCMonth(); if (m !== mon) { mon = m; a = document.createElement('h3'); a.textContent = MON[m] + ' ' + d.getUTCFullYear(); box.appendChild(a); ul = document.createElement('ul'); box.appendChild(ul); }
      li.className = 'e' + e[1]; a = document.createElement('p'); a.className = 'dt'; a.textContent = TG[d.getUTCDay()] + ', ' + d.getUTCDate() + '. ' + MON[m]; li.appendChild(a); a = document.createElement('p'); a.className = 'zt'; a.textContent = e[1] === 5 ? 'einige Tage lang' : (e[5] ? 'am besten ' : '') + uhr(d) + ' Uhr'; li.appendChild(a);
      a = document.createElement('div'); [['h4', e[2]], ['p', e[3]]].forEach(function (x) { var q = document.createElement(x[0]); q.textContent = x[1]; a.appendChild(q); }); li.appendChild(a); a = document.createElement('span'); a.className = ['r', 'ok', 'g', 'n'][e[4]]; a.textContent = ['In Österreich nicht zu sehen', 'In Österreich sichtbar', 'In Österreich teilweise sichtbar', ART[e[1]]][e[4]]; li.appendChild(a); ul.appendChild(li);
    });
    $('e-leer').hidden = !!L.length;
  }
  [].forEach.call(document.querySelectorAll('[data-art]'), function (b) { b.addEventListener('click', function () { art = b.getAttribute('data-art'); [].forEach.call(document.querySelectorAll('[data-art]'), function (q) { q.setAttribute('aria-pressed', String(q === b)); }); liste(); }); });
  var vor = /(?:^#|&)z=(\d)/.exec(location.hash), vk = vor && document.querySelector('[data-art="' + vor[1] + '"]'); if (vk) { vk.click(); }
  y.addEventListener('change', liste); $('e-nur').addEventListener('change', liste); liste();
  var N = E.filter(function (e) { return (e[5] || e[0]) > jetzt && e[4] === 1; })[0];
  (function tick() { if (!N) { return; } var s = Math.max(0, Math.floor((N[5] || N[0]) * 60 - Date.now() / 1000)); $('e-n').textContent = N[2]; $('e-c').textContent = Math.floor(s / 86400) + ' Tage ' + zz(Math.floor(s / 3600) % 24) + ':' + zz(Math.floor(s / 60) % 60) + ':' + zz(s % 60); $('e-next').hidden = false; setTimeout(tick, 1000 - Date.now() % 1000); })();
})();
