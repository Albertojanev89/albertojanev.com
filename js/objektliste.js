/* /astro/objekte/: Deep-Sky-Datenbank mit Höhe in der heutigen Nacht */
(function () {
  'use strict';
  var H = window.HIMMEL, el = document.getElementById('objekte'); if (!H || !el) { return; }
  function $(i) { return document.getElementById(i); }
  el.hidden = false; var g = H.lesen(), ort = g.ort || H.START, O = H.objekte(), z = H.zahl, NM = {}, zeig = 30, nacht = null; window.KATALOG.bilder.forEach(function (b) { NM[b[0]] = b[1]; });
  function norm(s) { s = s.toLowerCase().replace(/ß/g, 'ss'); s = s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; return ' ' + s.replace(/[^a-z0-9\s-]/g, ' ').replace(/([a-z])\s+(\d)/g, '$1$2').replace(/\s+/g, ' ').trim() + ' '; }
  O.forEach(function (o) { o.s = norm([o.id, o.ngc, o.c, o.name, NM[o.stb], H.TYP[o.typ][0]].join(' ')); });
  function rechne() {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($('d-datum').value), a = m ? H.vonOrtszeit(+m[1], m[2] - 1, +m[3], 12, 0, ort.tz) : Date.now(), t, dunkel = [], i;
    for (t = a; t < a + 86400000; t += 900000) { if (H.hoch('sonne', t, ort) <= -15) { var P = H.praez(H.tt(t)), l = H.lst(t, ort.lon); dunkel.push([t, l, P]); } }
    nacht = dunkel.length; var sl = Math.sin(ort.lat * H.R), cl = Math.cos(ort.lat * H.R);
    O.forEach(function (o) { o.h = -99; var v = dunkel.length ? H.mal(dunkel[0][2], o.v) : o.v; for (i = 0; i < dunkel.length; i++) { var q = dunkel[i], h = v[2] * sl + (v[0] * Math.cos(q[1]) + v[1] * Math.sin(q[1])) * cl; if (h > o.h) { o.h = h; o.t = q[0]; } } o.h = dunkel.length ? Math.asin(o.h) / H.R : -99; });
    $('d-info').textContent = nacht ? 'Dunkel von ' + H.uhr(dunkel[0][0], ort.tz) + ' bis ' + H.uhr(dunkel[nacht - 1][0], ort.tz) + ' Uhr (Sonne mindestens 15° unter dem Horizont).' : 'In dieser Nacht wird es hier nicht dunkel genug.'; if (nacht) { i = dunkel.filter(function (q) { return H.hoch('mond', q[0], ort) > 0; }).length; var mk = H.phase(dunkel[nacht >> 1][0]).k; if (mk > 0.4 && i > nacht / 3) { $('d-info').textContent += ' Der Mond ist zu ' + Math.round(mk * 100) + ' % beleuchtet: Schwache Nebel und Galaxien gelingen kaum, Sternhaufen eher.'; } } liste();
  }
  function monate(o) { var d = Math.round(H.mod(o.ra / 360 * 365.25 + 265, 365.25)), m = Math.floor(d / 30.44) % 12, k = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']; return k[(m + 11) % 12] + ' bis ' + k[(m + 1) % 12]; }
  function ly(x) { return x === null || x === undefined ? 'unbekannt' : x >= 1e6 ? z(x / 1e6, x < 1e7 ? 1 : 0) + ' Mio. Lj' : String(Math.round(x)).replace(/(\d)(?=(\d{3})+$)/g, '$1.') + ' Lj'; }
  function gr(o) { return o.gr >= 60 ? z(o.gr / 60, 1) + '°' : z(o.gr, o.gr < 10 ? 1 : 0) + '′'; }
  function liste() {
    var f = norm($('d-suche').value).trim(), ff = f.replace(/ /g, ''), ty = $('d-typ').value, sw = $('d-schwer').value, br = $('d-brenn').value, mi = +$('d-hoch').value, so = $('d-sort').value;
    var L = O.filter(function (o) { if (f && o.s.indexOf(' ' + f) < 0 && !(ff.length > 3 && o.s.replace(/ /g, '').indexOf(ff) >= 0)) { return false; } if (ty && o.typ !== ty) { return false; } if (sw && o.schwer > +sw) { return false; } if (mi && o.h < mi) { return false; } if (br) { var b = String(o.brenn).match(/\d+/g) || [0], a = br.split('-'); if (+b[0] > +a[1] || +(b[1] || b[0]) < +a[0]) { return false; } } return true; });
    L.sort(so === 'hoch' ? function (a, b) { return b.h - a.h; } : so === 'hell' ? function (a, b) { return (a.mag === null ? 99 : a.mag) - (b.mag === null ? 99 : b.mag); } : so === 'gross' ? function (a, b) { return b.gr - a.gr; } : function (a, b) { return a.rang - b.rang || a.nr - b.nr; });
    $('d-zahl').textContent = L.length === 1 ? '1 Objekt' : L.length + ' Objekte'; var ul = $('d-liste'); ul.textContent = '';
    L.slice(0, zeig).forEach(function (o) {
      var li = document.createElement('li'), c = document.createElement('canvas'), d = document.createElement('div'), a, dl = document.createElement('dl'); c.width = c.height = 112; c.setAttribute('aria-hidden', 'true'); var x = c.getContext('2d'); x.scale(2, 2); x.lineWidth = 1.8; x.strokeStyle = H.TYP[o.typ][1]; H.zeichen(x, o.typ, 28, 28, 17); li.appendChild(c);
      a = document.createElement('h3'); a.textContent = o.id + (o.name ? ' ' + o.name : ''); d.appendChild(a); a = document.createElement('p'); a.className = 'ar'; a.textContent = H.TYP[o.typ][0] + ' in ' + (NM[o.stb] || o.stb); d.appendChild(a); a = document.createElement('p'); a.textContent = o.text; d.appendChild(a); li.appendChild(d);
      [['In dieser Nacht', !nacht ? 'nicht dunkel' : o.h < 1 ? 'nicht zu sehen' : z(o.h, 0) + '° um ' + H.uhr(o.t, ort.tz), !nacht || o.h < 10 ? 'r' : o.h < 30 ? 'g' : 'ok'], ['Beste Monate', monate(o)], ['Helligkeit', o.mag === null ? 'keine Angabe' : z(o.mag, 1) + ' mag'], ['Größe', gr(o)], ['Entfernung', ly(o.ly)], ['Brennweite', o.brenn + ' mm'], ['Schwierigkeit', ['', 'leicht', 'mittel', 'schwer'][o.schwer]]].forEach(function (w) { var e = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = w[0]; v.textContent = w[1]; if (w[2]) { v.className = w[2]; } e.appendChild(t); e.appendChild(v); dl.appendChild(e); }); li.appendChild(dl);
      a = document.createElement('a'); a.className = 'kn'; a.href = (el.getAttribute('data-atlas') || '/astro/atlas/') + H.adresse(ort, '&z=' + encodeURIComponent(o.id)); a.textContent = 'Im Atlas zeigen'; a.setAttribute('aria-label', o.id + ' im Atlas zeigen'); li.appendChild(a); ul.appendChild(li);
    });
    $('d-mehr').hidden = L.length <= zeig; $('d-leer').hidden = !!L.length; $('d-leer').textContent = nacht ? 'Nichts gefunden. Ändere die Höhe oder die Art.' : 'Hier wird es in dieser Nacht nicht dunkel. Wähle ein anderes Datum.';
  }
  $('d-datum').value = H.iso(Date.now() - 21600000, ort.tz); H.ortswahl(ort, function (o) { ort = o; H.schreiben(o); rechne(); });
  ['d-typ', 'd-schwer', 'd-brenn', 'd-hoch', 'd-sort'].forEach(function (i) { $(i).addEventListener('change', function () { zeig = 30; liste(); }); }); $('d-suche').addEventListener('input', function () { zeig = 30; liste(); }); $('d-datum').addEventListener('change', rechne);
  $('d-mehr').addEventListener('click', function () { var n = zeig; zeig += 30; liste(); var k = $('d-liste').children[n]; if (k) { k.querySelector('a').focus(); } });
  if (g.ort) { H.schreiben(ort); } rechne(); window.addEventListener('pageshow', function () { setTimeout(rechne, 0); });
})();
