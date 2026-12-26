/* Seiten ohne js/himmel.js: gewählten Ort (#o=…) an die Astro-Links weitergeben, aktiven Knopf der Leiste zeigen */
(function () {
  'use strict';
  var m = /(?:^#|&)(o=[^&]+)/.exec(location.hash), n = document.querySelector('.as-nav'), a = n && n.querySelector('[aria-current]');
  if (a) { n.scrollLeft = a.offsetLeft - 16; }
  if (m) { [].forEach.call(document.querySelectorAll('main a, .as-nav a'), function (x) { var p = (x.getAttribute('href') || '').split('#'); if ((/^\/astro\/.+/.test(p[0]) || /^\/milchstrassen-kalender/.test(p[0]) || /^[a-z]+\.html$/.test(p[0])) && p[1] !== 'labor') { x.setAttribute('href', p[0] + '#' + m[1] + (p[1] ? '&' + p[1] : '')); } }); }
})();
