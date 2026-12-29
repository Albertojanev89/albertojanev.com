/* Standortfrage beim Öffnen von Stelluxia: Luxi fragt, wo du bist, sagt warum, und zeigt danach, für welchen Platz alles gerechnet wird.
   Der Ort steht nur in der Adresse hinter # (o=Breite~Länge~Zeitzone~Name). Er wird nicht gespeichert und nicht übertragen; beim Eintippen lädt die Seite nur die Teilliste zum Wortanfang. Die Freigabe fragt der Browser erst nach dem Tipp. */
(function () {
  'use strict';
  var N = document.querySelector('.as-nav'); if (!N || window.STANDORT) { return; }
  var HT = document.documentElement, LG = (/[?&]lang=(en|sk|it|es|hr|ru)\b/.exec(location.search) || [])[1] || (HT.lang || 'de').slice(0, 2), LI = Math.max(0, ['de', 'en', 'sk', 'it', 'es', 'hr', 'ru'].indexOf(LG)), T = {
    f: ['Wo bist du gerade?', 'Where are you right now?', 'Kde si práve teraz?', 'Dove ti trovi adesso?', '¿Dónde estás ahora?', 'Gdje se sada nalaziš?', 'Где ты сейчас?'],
    w: ['Der Himmel sieht an jedem Ort anders aus. Darum richte ich das ganze Programm nach deinem Standort aus: Sterne, Mond, Planeten, Milchstraße, Uhrzeiten und Stadtlicht.', 'The sky looks different from every place. That is why I set the whole program to your location: stars, Moon, planets, Milky Way, times and city light.', 'Obloha vyzerá na každom mieste inak. Preto celý program nastavím podľa tvojej polohy: hviezdy, Mesiac, planéty, Mliečnu cestu, časy aj mestské svetlo.', 'Il cielo cambia da un luogo all’altro. Per questo regolo tutto il programma sulla tua posizione: stelle, Luna, pianeti, Via Lattea, orari e luci della città.', 'El cielo se ve distinto en cada lugar. Por eso ajusto todo el programa a tu ubicación: estrellas, Luna, planetas, Vía Láctea, horas y luz de la ciudad.', 'Nebo izgleda drukčije na svakom mjestu. Zato cijeli program prilagođavam tvojoj lokaciji: zvijezde, Mjesec, planete, Mliječnu stazu, vremena i gradsko svjetlo.', 'Небо в каждом месте выглядит по-своему. Поэтому я настраиваю всю программу по твоему местоположению: звёзды, Луну, планеты, Млечный Путь, время и городской свет.'],
    g: ['Meinen Standort verwenden', 'Use my location', 'Použiť moju polohu', 'Usa la mia posizione', 'Usar mi ubicación', 'Koristi moju lokaciju', 'Использовать моё местоположение'],
    d: ['Dein Browser fragt dich gleich um Erlaubnis. Der Standort wird auf rund 1 km gerundet und bleibt in deinem Browser. Er steht nur in der Adresszeile, gespeichert wird er nicht.', 'Your browser will ask for permission. The location is rounded to about 1 km and stays in your browser. It appears only in the address bar and is not saved.', 'Prehliadač ťa požiada o povolenie. Poloha sa zaokrúhli asi na 1 km a zostane v tvojom prehliadači. Je len v riadku s adresou a neukladá sa.', 'Il browser ti chiederà il permesso. La posizione viene arrotondata a circa 1 km e resta nel tuo browser. Compare solo nella barra degli indirizzi e non viene salvata.', 'Tu navegador te pedirá permiso. La ubicación se redondea a 1 km aproximadamente y se queda en tu navegador. Solo aparece en la barra de direcciones y no se guarda.', 'Preglednik će te pitati za dopuštenje. Lokacija se zaokružuje na oko 1 km i ostaje u tvojem pregledniku. Vidi se samo u adresnoj traci i ne sprema se.', 'Браузер спросит разрешение. Местоположение округляется примерно до 1 км и остаётся в твоём браузере. Оно видно только в адресной строке и не сохраняется.'],
    o: ['Oder Ort eintippen', 'Or type a place', 'Alebo napíš miesto', 'Oppure scrivi il luogo', 'O escribe un lugar', 'Ili upiši mjesto', 'Или введи место'],
    p: ['Stadt, Dorf oder Koordinaten', 'Town, village or coordinates', 'Mesto, obec alebo súradnice', 'Città, paese o coordinate', 'Ciudad, pueblo o coordenadas', 'Grad, selo ili koordinate', 'Город, село или координаты'],
    x: ['Ohne Standort weiter', 'Continue without location', 'Pokračovať bez polohy', 'Continua senza posizione', 'Seguir sin ubicación', 'Nastavi bez lokacije', 'Продолжить без местоположения'],
    xh: ['Dann rechne ich für Schärding in Österreich.', 'Then I calculate for Schärding in Austria.', 'Potom počítam pre Schärding v Rakúsku.', 'Allora calcolo per Schärding, in Austria.', 'Entonces calculo para Schärding, en Austria.', 'Tada računam za Schärding u Austriji.', 'Тогда я считаю для Шердинга в Австрии.'],
    s: ['Standort wird bestimmt …', 'Finding your location …', 'Zisťujem polohu …', 'Cerco la tua posizione …', 'Buscando tu ubicación …', 'Određujem lokaciju …', 'Определяю местоположение …'],
    n: ['Der Standort ist nicht freigegeben. Tippe deinen Ort unten ein, das geht genauso gut.', 'Location access is off. Type your place below, that works just as well.', 'Poloha nie je povolená. Napíš miesto nižšie, funguje to rovnako dobre.', 'La posizione non è autorizzata. Scrivi il luogo qui sotto, funziona altrettanto bene.', 'La ubicación no está permitida. Escribe tu lugar abajo, funciona igual de bien.', 'Lokacija nije dopuštena. Upiši mjesto ispod, radi jednako dobro.', 'Доступ к местоположению закрыт. Введи место ниже, это работает так же хорошо.'],
    q: ['Orte:', 'Places:', 'Miesta:', 'Luoghi:', 'Lugares:', 'Mjesta:', 'Места:'],
    la: ['Suche in allen Orten …', 'Searching all places …', 'Hľadám vo všetkých miestach …', 'Cerco in tutti i luoghi …', 'Buscando en todos los lugares …', 'Tražim u svim mjestima …', 'Ищу среди всех мест …'],
    k: ['Kein Ort gefunden. Prüf die Schreibweise oder gib Koordinaten ein, zum Beispiel 48,46 13,43.', 'No place found. Check the spelling or enter coordinates, for example 48.46 13.43.', 'Miesto sa nenašlo. Skontroluj pravopis alebo zadaj súradnice, napríklad 48,46 13,43.', 'Nessun luogo trovato. Controlla l’ortografia o scrivi le coordinate, per esempio 48,46 13,43.', 'No se encontró el lugar. Revisa la ortografía o escribe coordenadas, por ejemplo 48,46 13,43.', 'Mjesto nije pronađeno. Provjeri pravopis ili upiši koordinate, na primjer 48,46 13,43.', 'Место не найдено. Проверь написание или введи координаты, например 48,46 13,43.'],
    l: ['Die Ortsliste lädt gerade nicht. Koordinaten gehen auch, zum Beispiel 48,46 13,43.', 'The list of places is not loading. Coordinates work too, for example 48.46 13.43.', 'Zoznam miest sa nenačítal. Fungujú aj súradnice, napríklad 48,46 13,43.', 'L’elenco dei luoghi non si carica. Vanno bene anche le coordinate, per esempio 48,46 13,43.', 'La lista de lugares no se carga. También valen coordenadas, por ejemplo 48,46 13,43.', 'Popis mjesta se ne učitava. Rade i koordinate, na primjer 48,46 13,43.', 'Список мест не загрузился. Подойдут и координаты, например 48,46 13,43.'],
    ja: ['Alles ist jetzt auf deinen Platz ausgerichtet', 'Everything is now set to your place', 'Všetko je teraz nastavené na tvoje miesto', 'Ora tutto è regolato sul tuo luogo', 'Todo está ajustado a tu lugar', 'Sve je sada prilagođeno tvojem mjestu', 'Теперь всё настроено на твоё место'],
    jt: ['Ab jetzt gelten alle Zeiten, Höhen und Richtungen für diesen Ort. Oben siehst du ihn immer und kannst ihn ändern.', 'From now on all times, heights and directions are for this place. You see it at the top of the pages and can change it there.', 'Odteraz všetky časy, výšky a smery platia pre toto miesto. Vidíš ho hore na stránkach a môžeš ho tam zmeniť.', 'Da ora orari, altezze e direzioni valgono per questo luogo. Lo vedi in alto nelle pagine e lì puoi cambiarlo.', 'Desde ahora todas las horas, alturas y direcciones valen para este lugar. Lo ves arriba en las páginas y puedes cambiarlo allí.', 'Od sada sva vremena, visine i smjerovi vrijede za ovo mjesto. Vidiš ga na vrhu stranica i ondje ga možeš promijeniti.', 'Теперь все время, высоты и направления указаны для этого места. Оно показано вверху страниц, там его можно изменить.'],
    ko: ['Koordinaten', 'Coordinates', 'Súradnice', 'Coordinate', 'Coordenadas', 'Koordinate', 'Координаты'], ze: ['Uhrzeit dort', 'Time there', 'Čas na mieste', 'Ora locale', 'Hora local', 'Vrijeme ondje', 'Время там'],
    los: ['Los geht’s', 'Let’s go', 'Ideme na to', 'Iniziamo', 'Empezar', 'Krenimo', 'Начать'], an: ['Anderen Ort wählen', 'Choose another place', 'Vybrať iné miesto', 'Scegli un altro luogo', 'Elegir otro lugar', 'Odaberi drugo mjesto', 'Выбрать другое место'],
    ms: ['Mein Standort', 'My location', 'Moja poloha', 'La mia posizione', 'Mi ubicación', 'Moja lokacija', 'Моё местоположение'], na: ['nahe {a}', 'near {a}', 'blízko: {a}', 'vicino a {a}', 'cerca de {a}', 'blizu: {a}', 'рядом: {a}'],
    b: ['Gerechnet für', 'Calculated for', 'Počítané pre', 'Calcolato per', 'Calculado para', 'Izračunato za', 'Расчёт для'], bn: ['Standort noch nicht gewählt. Gerechnet für', 'No location chosen yet. Calculated for', 'Poloha ešte nie je zvolená. Počítané pre', 'Posizione non ancora scelta. Calcolato per', 'Ubicación sin elegir. Calculado para', 'Lokacija još nije odabrana. Izračunato za', 'Местоположение не выбрано. Расчёт для'],
    ae: ['Ändern', 'Change', 'Zmeniť', 'Cambia', 'Cambiar', 'Promijeni', 'Изменить'], zu: ['Schließen', 'Close', 'Zavrieť', 'Chiudi', 'Cerrar', 'Zatvori', 'Закрыть']
  };
  function t(k, a) { return T[k][LI].replace('{a}', a); }
  function mk(g, k, x, z) { var e = document.createElement(g); if (k) { e.className = k; } if (x) { e.textContent = x; } if (g === 'button') { e.type = 'button'; } if (z) { z.appendChild(e); } return e; }
  function lies() { var m = /(?:^#|&)o=([^&]+)/.exec(location.hash), a; if (!m) { return null; } try { a = decodeURIComponent(m[1]).split('~'); if (a.length !== 4 || a[0] === '' || !(Math.abs(a[0]) <= 90) || !(Math.abs(a[1]) <= 180)) { return null; } new Intl.DateTimeFormat('de', { timeZone: a[2] }); return { lat: +a[0], lon: +a[1], tz: a[2], name: a[3].slice(0, 60) }; } catch (e) { return null; } }
  var START = { name: 'Schärding', land: 'Oberösterreich, Österreich', lat: 48.46, lon: 13.43, tz: 'Europe/Vienna' };
  var HR = ['NOSW', 'NESW', 'SVJZ', 'NESO', 'NESO', 'SIJZ', ['с. ш.', 'в. д.', 'ю. ш.', 'з. д.']][LI];
  function grad(x) { var s = Math.abs(x).toFixed(2); return (LI === 1 ? s : s.replace('.', ',')) + '° '; }
  function koo(o) { return grad(o.lat) + HR[o.lat < 0 ? 2 : 0] + ', ' + grad(o.lon) + HR[o.lon < 0 ? 3 : 1]; }

  /* ---------- Ortszeile unter der Leiste ---------- */
  var z = mk('div', 'so-z'), zt = mk('p', '', '', z), zb = mk('button', '', t('ae'), z); z.setAttribute('data-noi18n', ''); N.parentNode.insertBefore(z, N.nextSibling); zb.addEventListener('click', function () { frage(true); });
  function zeile() { var o = lies(), p = o || START; zt.textContent = t(o ? 'b' : 'bn') + ' '; mk('b', '', p.name, zt); mk('span', '', koo(p), zt); }
  zeile(); window.addEventListener('stelluxia-ort', zeile); window.addEventListener('hashchange', zeile);

  /* ---------- Ortssuche ---------- */
  var L = null, Z = [], lade = null;
  function ohne(s) { return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
  function rein(s) { return s.toLowerCase().replace(/ß/g, 'ss').replace(/[-–]/g, ' ').replace(/['’ʻ]/g, '').replace(/(^|\s)st\.?\s/g, '$1sankt '); }
  function falt(s) { return ohne(rein(s)); } function falt2(s) { return ohne(rein(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')); }
  function orte() {
    return lade || (lade = (window.ORTE ? Promise.resolve() : new Promise(function (ja, nein) { var s = document.createElement('script'); s.src = '/js/orte.js'; s.onload = ja; s.onerror = nein; document.head.appendChild(s); })).then(function () {
      L = window.ORTE.split('\n').map(function (q) { var a = q.split('|'); return { name: a[0], land: a[1], lat: +a[2], lon: +a[3], tz: window.ORTE_TZ[a[4]], f: falt(a[0]), f2: a[5] ? falt(a[5]) : '', f3: falt2(a[0]) }; }); Z = window.ORTE_ZP.split(';').map(function (q) { var a = q.split(','); return { lat: +a[0], lon: +a[1], tz: window.ORTE_TZ[a[2]] }; });
    }).catch(function (e) { lade = null; throw e; }));
  }
  function nahe(a, b, l) { var best = null, w = 1e9; l.forEach(function (o) { var x = ((o.lon - b + 540) % 360 + 360) % 360 - 180, y = o.lat - a, q; x *= Math.cos(a * Math.PI / 180); q = x * x + y * y; if (q < w) { w = q; best = o; } }); return best; }
  function zone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || START.tz; } catch (e) { return START.tz; } }
  function koord(s) { if (!/^[\s\d.,;°+-]+$/.test(s)) { return null; } s = s.indexOf('.') >= 0 ? s.replace(/,/g, ' ') : s.replace(/,(?=\s)/g, ' ').replace(/,/g, '.'); var m = s.match(/[+-]?\d+(?:\.\d+)?/g); return m && m.length === 2 && Math.abs(m[0]) <= 90 && Math.abs(m[1]) <= 180 ? { lat: Math.round(m[0] * 100) / 100, lon: Math.round(m[1] * 100) / 100 } : null; }
  var LN = null;
  function land(s) {
    if (!LI || !s) { return s; } var D = window.SPRACHE && window.SPRACHE.seite || window.ASPR && window.ASPR.s || {}, i, c, n, d, e; if (!LN) { LN = {}; try { d = new Intl.DisplayNames(['de'], { type: 'region', fallback: 'none' }); e = new Intl.DisplayNames([LG], { type: 'region', fallback: 'none' }); for (i = 0; i < 676; i++) { c = String.fromCharCode(65 + Math.floor(i / 26), 65 + i % 26); n = d.of(c); if (n && e.of(c)) { LN[n] = LN[n] || e.of(c); } } } catch (x) { LN = {}; } }
    return s.split(', ').map(function (x) { return D[x] || LN[x] || x; }).join(', ');
  }

  /* Alle Städte, Dörfer und Weiler (OpenStreetMap, js/orte/, tools/orte_welt.py): nur der passende Teil zum Wortanfang wird geladen */
  var WT = {}, LA = {}, TZ = {}, SONDER = { 'ß': 'ss', 'ł': 'l', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'æ': 'ae', 'œ': 'oe', 'ı': 'i', 'þ': 'th' };
  function fw(s) { s = ohne(s.toLowerCase().replace(/[ßłøđðæœıþ]/g, function (c) { return SONDER[c]; }).replace(/[-–]/g, ' ').replace(/['’ʻ`]/g, '').replace(/(^|\s)st\.?\s/g, '$1sankt ')).replace(/\s+/g, ' ').trim(); try { return s.replace(new RegExp('^[^\\p{L}\\p{N}]+', 'u'), ''); } catch (e) { return s; } }
  function hol(n) { return LA[n] || (LA[n] = new Promise(function (ja, nein) { var s = document.createElement('script'); s.src = '/js/orte/' + n + '.js'; s.onload = ja; s.onerror = function () { delete LA[n]; nein(); }; document.head.appendChild(s); })); }
  function dname(k) { var e = k.slice(-1) === '$'; if (e) { k = k.slice(0, -1); } return (k.charAt(0) === '~' ? '0-' + k.slice(1) : k.replace(/[^a-z0-9]/g, function (c) { return c === ' ' ? '_' : '-' + c.charCodeAt(0).toString(16) + '-'; })) + (e ? '-end' : ''); }
  /* Zwei Sammlungen: '' = alle Orte (OpenStreetMap), 'g/' = Orte ab 500 Einwohnern mit Zeitzone und Namen in anderen Schriften (GeoNames) */
  function welt(q, v) {            /* q gefaltet -> Teile, die Treffer enthalten können */
    return hol(v + 'karte').then(function () {
      if (!TZ[v]) { var K = window[v ? 'ORTH' : 'ORTW']; TZ[v] = { t: {}, r: K.s.split('\n') }; K.t.split('|').forEach(function (k) { TZ[v].t[k] = 1; }); } var M = TZ[v].t, w = [/[a-z0-9]/.test(q.charAt(0)) ? '' : '~' + (q.charCodeAt(0) >> 7).toString(16)], i, l = [], r; for (i = 1; i <= q.length; i++) { w.push(q.slice(0, i)); } w = w.filter(Boolean); w.forEach(function (k) { if (M[k]) { l.push(k); } }); if (M[q + '$']) { l.push(q + '$'); }
      r = l.length ? [] : Object.keys(M).filter(function (k) { return k.indexOf(q) === 0 && k !== q + '$'; }); if (r.length && r.length <= 4) { l = l.concat(r); }
      return Promise.all(l.map(function (k) { return hol(v + dname(k)).then(function () { return v + k; }, function () { return null; }); }));
    }).then(function (l) { return l.filter(Boolean); });
  }
  function lies36(s, a, n) { return parseInt(s.substr(a, n), 36); }
  function teil(k) {
    if (WT[k]) { return WT[k]; } var g = k.slice(0, 2) === 'g/', d = g ? window.ORTG[k.slice(2)] : window.ORTT[k], B = d[0].split('|'), R = TZ[g ? 'g/' : ''].r; return (WT[k] = d[1].split('\n').map(function (z) { var i = z.lastIndexOf('|'), c = z.slice(i + 1), n = z.slice(0, i), s = R[lies36(c, 7, 3)].split('|'); return { name: n, f: fw(n), lat: lies36(c, 0, 3) / 100 - 90, lon: lies36(c, 3, 3) / 100 - 180, w: +c.charAt(6), s: s, b: c.length > 10 ? B[lies36(c, 10, 9)] : '' }; }));
  }
  var LD = {}; function dland(c) { if (LD[c] === undefined) { try { LD[c] = new Intl.DisplayNames(['de'], { type: 'region' }).of(c); } catch (e) { LD[c] = c; } } return LD[c]; }
  var HEIM; function heim() { if (HEIM === undefined && L) { var z = zone(), o = L.filter(function (x) { return x.tz === z; })[0]; HEIM = o ? o.land.split(', ').pop() : ''; } return HEIM; }
  /* Suche für alle Ortsfelder: s wie eingetippt, auch „Neustift, Passau“; cb(Liste, fertig) kommt sofort mit den großen Orten und noch einmal mit allen */
  function suchen(s, cb) {
    var t2 = s.split(','), a = falt(t2[0].trim()), q = fw(t2[0]), zu = fw(t2.slice(1).join(' ')), q2 = /ae|oe|ue/.test(q) ? q.replace(/([aou])e/g, '$1') : '', gross = [];
    function rang(o) { return (o.x ? o.name.toLowerCase() === t2[0].trim().toLowerCase() ? 0 : 8 : 100) - (o.w + (heim() && o.land.slice(-heim().length) === heim() ? 3.5 : 0)) * 4 + Math.min(9, o.name.length / 4) + (o.g ? 7 : 0); }
    function kern(o) { var m = /\((.+)\)$/.exec(o.name); return fw(m ? m[1] : o.name); }
    function vorn(o) { return fw(o.name.replace(/ \(.+\)$/, '')); }
    function raus(l, fertig) {
      l = l.filter(function (o) { return !zu || fw(o.name + ' ' + o.land + ' ' + land(o.land)).indexOf(zu) >= 0; }); l.forEach(function (o) { o.r = rang(o); }); l.sort(function (x, y) { return x.r - y.r; }); var e = [], i, o; for (i = 0; i < l.length && e.length < 40; i++) { o = l[i]; if (e.some(function (y) { var g = y.g || o.g, s = (kern(y) === kern(o) || vorn(y) === vorn(o) || g && y.x && o.x) && Math.abs(y.lat - o.lat) < 0.16 && Math.abs(y.lon - o.lon) < 0.24; if (s) { y.tz = y.tz || o.tz; if (y.land.length < o.land.length && !o.g) { y.land = o.land; } } return s; })) { continue; } e.push(o); }
      if (L) { e.forEach(function (o) { if (o.tz) { return; } var c = ', ' + o.land.split(', ').pop(), l = L.filter(function (y) { return (', ' + y.land).slice(-c.length) === c; }), n = l.length && nahe(o.lat, o.lon, l), k = nahe(o.lat, o.lon, L.concat(Z)); o.tz = n && Math.abs(n.lat - k.lat) + Math.abs(n.lon - k.lon) < 2.5 ? n.tz : k.tz; }); } else { e.forEach(function (o) { o.tz = o.tz || zone(); }); } cb(e, fertig);
    }
    if (!q) { cb([], true); return; }
    orte().then(function () { L.forEach(function (o) { var x = o.f === a || o.f2 === a || o.f3 === a; if (x || q.length > 1 && (o.f.indexOf(a) === 0 || o.f3.indexOf(a) === 0 || (o.f2 && o.f2.indexOf(a) === 0))) { gross.push({ name: o.name, land: o.land, lat: o.lat, lon: o.lon, tz: o.tz, x: x, w: 9 }); } }); raus(gross.slice(), false); }, function () { /* weiter mit der Weltliste */ }).then(function () { return Promise.all([welt(q, ''), welt(q, 'g/').catch(function () { return []; }), q2 && q2 !== q ? welt(q2, '') : []]); }).then(function (d) {
      var alle = gross.slice(), weg = {}; [[d[0].concat(d[1]), q], [d[2], q2]].forEach(function (y) { y[0].forEach(function (k) { if (weg[k]) { return; } weg[k] = 1; teil(k).forEach(function (o) { if (o.f.indexOf(y[1]) !== 0) { return; } var r = o.s; alle.push({ name: o.name, land: [o.b, r[0], dland(r[1])].filter(function (v, i, A) { return v && A.indexOf(v) === i; }).join(', '), lat: Math.round(o.lat * 100) / 100, lon: Math.round(o.lon * 100) / 100, w: o.w, tz: r[2], g: !!r[2], x: o.f === y[1] || o.f.indexOf(y[1] + ' (') === 0 }); }); }); }); raus(alle, true);
    }).catch(function () { raus(gross.slice(), true); });
  }

  /* ---------- Fenster ---------- */
  var w = null, auf = false, vorher = null;
  function rest(zu) { [].forEach.call(document.body.children, function (e) { if (e !== w && !/\bmi\b/.test(e.className) && e.tagName !== 'SCRIPT') { if (zu) { if (!e.inert) { e.inert = true; e.setAttribute('data-so', ''); } } else if (e.hasAttribute('data-so')) { e.inert = false; e.removeAttribute('data-so'); } } }); }
  function schliessen() { auf = false; rest(false); HT.classList.remove('so-offen'); document.removeEventListener('keydown', taste); if (w) { w.parentNode.removeChild(w); w = null; } if (vorher && vorher.focus) { vorher.focus({ preventScroll: true }); } window.dispatchEvent(new Event('stelluxia-frage')); }
  function taste(e) { if (e.key === 'Escape' && w && w.querySelector('.so-x')) { schliessen(); } }
  function nimm(o) {
    if (window.STANDORT.setzen) { window.STANDORT.setzen(o); schliessen(); return; }   /* Seite rechnet ohne Neuladen um */
    var h = location.hash.slice(1).split('&').filter(function (x) { return x && x.indexOf('o=') !== 0; }); history.replaceState(null, '', location.pathname + location.search + '#o=' + encodeURIComponent([o.lat, o.lon, o.tz, o.name].join('~')) + h.map(function (x) { return '&' + x; }).join('')); location.reload();
  }
  function frage(freiwillig) {
    if (auf) { return; } auf = true; vorher = freiwillig ? document.activeElement : null; w = mk('div', 'so'); w.setAttribute('data-noi18n', ''); w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'so-h'); document.body.appendChild(w); HT.classList.add('so-offen'); rest(true); document.addEventListener('keydown', taste); seite(freiwillig);
    var i = setInterval(function () { if (!auf) { clearInterval(i); return; } if (!document.querySelector('.mi')) { clearInterval(i); if (w) { w.querySelector('h2').focus({ preventScroll: true }); } } }, 120);
  }
  function kopf(h) { w.textContent = ''; var k = mk('div', 'so-k', '', w), b = mk('img', 'so-l', '', k), q; b.src = '/bilder/astro/kosmo.webp'; b.alt = 'Luxi'; b.width = 709; b.height = 900; q = mk('h2', '', h, k); q.id = 'so-h'; q.tabIndex = -1; w.scrollTop = 0; return k; }
  function seite(freiwillig) {
    var k = kopf(t('f')), g, m, l, f, box, tr = [], akt = -1, x; mk('p', 'so-w', t('w'), k); g = mk('button', 'so-g', t('g'), k); mk('p', 'so-d', t('d'), k); m = mk('p', 'so-m', '', k); m.setAttribute('role', 'status');
    l = mk('label', 'so-o', t('o'), k); l.htmlFor = 'so-f'; x = mk('div', 'so-s', '', k); f = mk('input', '', '', x); f.id = 'so-f'; f.type = 'text'; f.placeholder = t('p'); f.autocomplete = 'off'; f.spellcheck = false; f.setAttribute('role', 'combobox'); f.setAttribute('aria-autocomplete', 'list'); f.setAttribute('aria-expanded', 'false'); f.setAttribute('aria-controls', 'so-t'); box = mk('ul', '', '', x); box.id = 'so-t'; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', t('o')); box.hidden = true;
    var qu = mk('p', 'so-q', t('q') + ' © ', k), qa = mk('a', '', 'OpenStreetMap', qu); qa.href = 'https://www.openstreetmap.org/copyright'; qa.target = '_blank'; qa.rel = 'noopener noreferrer'; qu.appendChild(document.createTextNode(', GeoNames'));
    function zu() { box.hidden = true; akt = -1; f.setAttribute('aria-expanded', 'false'); f.removeAttribute('aria-activedescendant'); }
    function wahl(o) { if (!o) { return; } zu(); if (o.k) { var q = L && nahe(o.k.lat, o.k.lon, L); fertig({ name: q ? t('na', q.name) : koo(o.k), lat: o.k.lat, lon: o.k.lon, tz: L ? nahe(o.k.lat, o.k.lon, L.concat(Z)).tz : zone() }); } else { fertig(o); } }
    function suche() {
      var s = f.value, c = koord(s);
      function zeig(l, fertig) {
        if (f.value !== s || !w) { return; } tr = l; box.textContent = ''; akt = -1; tr.forEach(function (o, i) { var li = mk('li', '', o.name, box); li.id = 'so-t' + i; li.setAttribute('role', 'option'); mk('span', '', o.k ? o.land : land(o.land), li); li.addEventListener('click', function () { wahl(o); }); });
        m.textContent = tr.length || (s.trim().length < 3 && !/[^\x00-\u024f]/.test(s)) ? '' : !fertig ? t('la') : t(L ? 'k' : 'l'); box.hidden = !tr.length; f.setAttribute('aria-expanded', String(!!tr.length));
      }
      if (c) { orte().then(function () { zeig([{ name: koo(c), land: t('na', nahe(c.lat, c.lon, L).name), k: c }], true); }, function () { zeig([{ name: koo(c), land: '', k: c }], true); }); } else { suchen(s, zeig); }
    }
    f.addEventListener('focus', function () { orte().catch(function () { /* Meldung kommt beim Suchen */ }); setTimeout(function () { if (w && f === document.activeElement) { l.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }, 300); }); f.addEventListener('input', suche);
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); wahl(tr[Math.max(0, akt)]); } else if (e.key === 'Escape' && !box.hidden) { e.stopPropagation(); zu(); } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && tr.length) { e.preventDefault(); akt = (akt + (e.key === 'ArrowDown' ? 1 : -1) + tr.length) % tr.length; [].forEach.call(box.children, function (li, i) { li.setAttribute('aria-selected', String(i === akt)); }); f.setAttribute('aria-activedescendant', 'so-t' + akt); } });
    g.addEventListener('click', function () {
      function nein() { g.disabled = false; m.textContent = t('n'); } if (!navigator.geolocation) { nein(); return; } g.disabled = true; m.textContent = t('s');
      navigator.geolocation.getCurrentPosition(function (p) { if (!w) { return; } var a = Math.round(p.coords.latitude * 100) / 100, b = Math.round(p.coords.longitude * 100) / 100; function da() { var q = L && nahe(a, b, L); if (w) { fertig({ name: t('ms'), nah: q && q.name, lat: a, lon: b, tz: zone() }); } } orte().then(da, da); }, nein, { timeout: 15000, maximumAge: 600000 });
    });
    if (freiwillig) { x = mk('button', 'so-x so-n', t('zu'), k); x.addEventListener('click', schliessen); } else { x = mk('button', 'so-n', t('x'), k); mk('p', 'so-d', t('xh'), k); x.addEventListener('click', function () { nimm(START); }); }
    function fertig(o) {
      var k = kopf(t('ja')), d, u = ''; mk('p', 'so-ort', o.name + (o.nah ? ', ' + t('na', o.nah) : ''), k); d = mk('dl', '', '', k); function r(a, b) { var q = mk('div', '', '', d); mk('dt', '', a, q); mk('dd', '', b, q); } r(t('ko'), koo(o)); try { u = new Date().toLocaleTimeString(LG, { hour: '2-digit', minute: '2-digit', timeZone: o.tz }); } catch (e) { u = ''; } if (u) { r(t('ze'), u); }
      mk('p', 'so-w', t('jt'), k); var b = mk('button', 'so-g', t('los'), k); b.addEventListener('click', function () { nimm({ name: o.name, land: o.land || (o.nah ? 'nahe ' + o.nah : ''), lat: o.lat, lon: o.lon, tz: o.tz }); }); mk('button', 'so-n', t('an'), k).addEventListener('click', function () { seite(freiwillig); w.querySelector('h2').focus({ preventScroll: true }); }); w.querySelector('h2').focus({ preventScroll: true });
    }
  }
  window.STANDORT = { setzen: window.HIMMEL && window.HIMMEL._setze || window.PLANER_SETZE || null, frage: function () { frage(true); }, lies: lies, koo: koo, suchen: suchen };
  if (!lies() && !/(?:^#|&)(?:w|z|k|m|d|t|nach)=/.test(location.hash)) { frage(false); }   /* Links auf ein bestimmtes Ziel öffnen direkt */
})();
