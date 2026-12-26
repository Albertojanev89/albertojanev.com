/* Countdown auf /astro/ bis zur nächsten passenden Nacht in Schärding.
   Liste: Beginn (Minuten seit 1.1.1970 UTC), Dauer in Minuten; berechnet mit js/planer.js, gilt bis Ende August 2028. */
(function () {
  'use strict';
  var el = document.getElementById('asTm'); if (!el) { return; }
  var L = '30109061,61;30110497,76;30111933,77;30113369,79;30114805,80;30116241,82;30117678,83;30119114,84;30120550,86;30121986,87;30123422,89;30124858,90;30126294,91;30127756,66;30149271,74;30150707,96;30152143,114;30153579,115;30155015,116;30156451,117;30157887,119;30159324,120;30160760,121;30162196,122;30163632,123;30165068,124;30166516,113;30167989,77;30188045,63;30189481,86;30190917,107;30192353,126;30193792,141;30195235,138;30196678,132;30198121,127;30199564,121;30201007,115;30202450,109;30203893,103;30205337,97;30206780,91;30208223,86;30209679,66;30239917,68;30241354,73;30242791,79;30244229,84;30245666,90;30247104,96;30248541,101;30249978,107;30251415,113;30252853,119;30254290,125;30255736,115;30257200,87;30280159,81;30281596,104;30283033,103;30284471,102;30285908,101;30287345,100;30288782,99;30290219,97;30291657,96;30293094,95;30294531,94;30295968,93;30297432,66;30320402,72;30321839,71;30323277,70;30324714,68;30326151,67;30327589,66;30329026,65;30330464,63;30331901,62;30333338,61;30621738,60;30623174,62;30624610,63;30626046,65;30627482,67;30628918,68;30630354,70;30631790,71;30633226,73;30634662,74;30636098,76;30637534,77;30638970,78;30660511,69;30661947,92;30663384,101;30664820,102;30666256,104;30667692,105;30669128,106;30670564,107;30672000,109;30673436,110;30674872,111;30676308,112;30677744,113;30679199,96;30680668,64;30700721,81;30702157,102;30703593,122;30705029,135;30706466,136;30707902,137;30709338,139;30710774,140;30712210,141;30713646,142;30715082,143;30716518,144;30717960,140;30719431,106;30720896,78;30764080,61;30765517,66;30766966,61;30791388,92;30792825,116;30794262,115;30795700,113;30797137,112;30798574,111;30800011,110;30801448,109;30802885,108;30804323,107;30805760,106;30807197,104;30808668,69;30831630,85;30833067,84;30834504,83;30835942,81;30837379,80;30838816,79;30840253,78;30841691,76;30843128,75;30844565,74;30846003,73;30847440,71'.split(';').map(function (x) { var a = x.split(','); return [a[0] * 60000, a[1] * 60000]; });
  function $(i) { return document.getElementById(i); }
  function zz(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var t = Date.now(), n = null, i; for (i = 0; i < L.length && !n; i++) { if (L[i][0] + L[i][1] * 60000 > t) { n = L[i]; } }
    if (!n) { el.hidden = true; return; }
    var jt = n[0] <= t; $('tmN').hidden = $('tmR').hidden = jt; $('tmJ').hidden = !jt; if (jt) { el.hidden = false; setTimeout(tick, 20000); return; }
    var s = Math.floor((n[0] - t) / 1000); $('tmT').textContent = Math.floor(s / 86400); $('tmS').textContent = zz(Math.floor(s / 3600) % 24); $('tmM').textContent = zz(Math.floor(s / 60) % 60); $('tmX').textContent = zz(s % 60);
    el.hidden = false; setTimeout(tick, 1000 - t % 1000);
  }
  tick();
})();
/* Live-Werte und Himmelskarte im Kopf der Übersicht */
(function () {
  'use strict';
  var H = window.HIMMEL, k = document.getElementById('asKarte'), z = H && H.zahl, o; if (!H || !k || !document.getElementById('hT')) { return; }
  o = H.START; function t(i, x) { document.getElementById(i).textContent = x; }
  function wo(w, ms) { var u = H.wo(w, ms, o); return z(H.hoehe(u), 1) + '° ' + H.richtung(H.azimut(u)); }
  function tick() { if (!document.hidden) { var ms = Date.now(); t('hT', H.uhr(ms, o.tz, true)); t('hU', H.uhr(ms, 'UTC', true)); t('hS', H.hms(H.lst(ms, o.lon) / H.R)); t('hA', wo('sonne', ms)); t('hM', wo('mond', ms) + ', ' + Math.round(H.phase(ms).k * 100) + ' %'); t('hG', wo(H.GC, ms)); } setTimeout(tick, 1000 - Date.now() % 1000); }
  tick(); var A = new H.Ansicht(k, { modus: 'ganz', karte: k.getAttribute('data-karte'), titel: 'Karte der ganzen Milchstraße mit Sternbildern' }); A.an.planeten = A.an.objekte = false; A.hell = 1.35; if (window.innerWidth > 760) { A.b0 = -19; }
})();
