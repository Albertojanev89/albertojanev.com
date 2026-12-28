/* /astro/rechner/: Rechner für Astrofotografie */
(function () {
  'use strict';
  var el = document.getElementById('rechner'); if (!el) { return; } el.hidden = false;
  function $(i) { return document.getElementById(i); }
  function n(i, null_) { var e = $(i), m = /^\s*(?:f\s*\/\s*)?(\d*\.?\d+)\s*(?:\/\s*(\d*\.?\d+))?\s*[a-zµ"″]*\s*$/i.exec(String(e.value).replace(',', '.')), v = m ? m[1] / (m[2] || 1) : NaN, ok = isFinite(v) && (v > 0 || (null_ && v === 0)); e.setAttribute('aria-invalid', String(!ok)); if (!ok) { falsch = true; } return ok ? v : NaN; }
  var falsch = false;
  function z(x, k) { return !isFinite(x) ? '–' : x.toFixed(k).replace('.', ','); }
  function t(i, x) { $(i).textContent = x; }
  function zeit(s) { if (!isFinite(s)) { return '–'; } if (s < 10) { return z(s, s < 1 ? 2 : 1) + ' s'; } s = Math.round(s); return s < 90 ? s + ' s' : s < 5400 ? Math.floor(s / 60) + ' Min. ' + (s % 60 ? s % 60 + ' s' : '') : Math.floor(s / 3600) + ' Std. ' + Math.round(s % 3600 / 60) + ' Min.'; }
  var R = Math.PI / 180;
  function rechne() {
    falsch = false;
    var s = $('r-sensor').value.split('x'), b = +s[0], h = +s[1], f = n('r-f'), mp = n('r-mp'), px = Math.sqrt(b * h / (mp * 1e6)) * 1000, N = n('r-n'), zt = n('r-t'), fw = function (x) { return 2 * Math.atan(x / 2 / f) / R; }, sk = 206.265 * px / f;
    t('b-feld', z(fw(b), fw(b) < 10 ? 2 : 1) + '° × ' + z(fw(h), fw(h) < 10 ? 2 : 1) + '°'); t('b-px', z(px, 2) + ' µm'); t('b-sk', z(sk, sk < 10 ? 2 : 1) + '″ je Pixel'); t('b-mond', isFinite(f / px) ? z(0.518 * R * f, 1) + ' mm, das sind ' + Math.round(0.518 * R * f * 1000 / px) + ' Pixel' : '–');
    var v = $('b-bild'), W = fw(b), Hh = fw(h); if (isFinite(W)) { var k = 300 / W, ob = [['Mond', 0.52, 0.52], ['Andromedagalaxie', 2.96, 1.16], ['Orionnebel', 1.5, 1], ['Plejaden', 2.5, 2.5], ['Großer Wagen', 25.7, 10]], q = ob.map(function (o) { return [Math.abs(Math.log(o[1] / W / 0.42)), o]; }).sort(function (a, c) { return a[0] - c[0]; })[0][1]; v.innerHTML = '<svg viewBox="0 0 320 ' + Math.round(Hh * k + 20) + '" role="img" aria-label="' + q[0] + ' im Bildfeld"><rect class="ra" x="10" y="10" width="300" height="' + (Hh * k).toFixed(0) + '"/><ellipse class="ob" cx="160" cy="' + (10 + Hh * k / 2).toFixed(0) + '" rx="' + (q[1] * k / 2).toFixed(1) + '" ry="' + (q[2] * k / 2).toFixed(1) + '"/></svg>'; t('b-was', 'Zum Vergleich: So groß ist ' + ({ Mond: 'der Mond', Andromedagalaxie: 'die Andromedagalaxie', Orionnebel: 'der Orionnebel', Plejaden: 'das Sternfeld der Plejaden', 'Großer Wagen': 'der Große Wagen' })[q[0]] + ' in deinem Bild.'); } else { v.textContent = ''; t('b-was', ''); }
    var de = +$('r-de').value, c = Math.cos(de * R), crop = 36 / b, npf = (16.856 * N + 0.0997 * f + 13.713 * px) / (f * c);
    t('n-npf', zeit(npf)); t('n-2', isFinite(npf) ? 'Diese Regel ist streng. Für Bilder im Netz reicht es meist, wenn du bis zu ' + zeit(npf * 2) + ' belichtest.' : ''); t('n-500', zeit(500 / (f * crop))); t('n-spur', z(15.041 * c * zt / sk, 1) + ' Pixel'); $('n-spur').className = 15.041 * c * zt / sk <= 2 ? 'ok' : 15.041 * c * zt / sk <= 5 ? 'g' : 'r';
    var st = n('s-std'), sz = n('s-t'), sp = n('s-p', true); t('s-w', z(15.041 * st, 1) + '°'); t('s-n', isFinite(st * sz + sp) ? Math.floor(st * 3600 / (sz + sp)) + ' Aufnahmen' : '–'); t('s-l', isFinite(sk) ? z(sp / (sk / 15.041), 1) + ' Pixel Lücke am Himmelsäquator' : '–');
    var zi = n('z-i'), zs = n('z-s'), fps = +$('z-fps').value, mb = n('z-mb'), an = Math.ceil(zs * fps); t('z-n', isFinite(an) ? an + ' Aufnahmen' : '–'); t('z-d', zeit((an - 1) * zi)); t('z-g', z(an * mb / 1000, 1) + ' GB');
    var k2 = n('k-n'), kt = n('k-t'); t('k-g', z(kt * k2 / 60, 1) + ' Minuten'); t('k-r', isFinite(k2) ? 'auf ' + Math.round(100 / Math.sqrt(k2)) + ' %' : '–'); t('k-m', isFinite(k2) ? Math.round(k2 * 4) + ' Aufnahmen' : '–');
    var D = n('t-d'), F = n('t-f'), S = n('t-s'), tp = n('t-p'), ts = 206.265 * tp / F; t('t-r', z(138 / D, 2) + '″'); t('t-o', 'f/' + z(F / D, 1)); t('t-k', z(ts, 2) + '″ je Pixel'); var q2 = S / ts; t('t-u', !isFinite(q2) ? '–' : q2 < 1.5 ? 'Pixel zu grob, Details gehen verloren' : q2 <= 4 ? 'passt gut' : 'sehr fein, je 4 Pixel darfst du zusammenfassen'); $('t-u').className = q2 >= 1.5 && q2 <= 4 ? 'ok' : 'g'; t('t-l', isFinite(D) ? Math.round(D * D / 49).toString().replace(/(\d)(?=(\d{3})+$)/g, '$1.') + '-mal so viel Licht wie das Auge' : '–'); $('r-fehler').hidden = !falsch;
  }
  if (window.innerWidth <= 700) { [].forEach.call(el.querySelectorAll('details'), function (d, i) { d.open = i < 2; }); }
  el.addEventListener('input', rechne); el.addEventListener('change', rechne); rechne();
})();
