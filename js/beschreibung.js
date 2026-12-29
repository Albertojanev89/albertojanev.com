/* /astro/beschreibung/: Bildschirmfotos in der gewählten Sprache */
(function () {
  'use strict';
  var l = (/[?&]lang=(en|sk|it|es|hr|ru)\b/.exec(location.search) || [])[1]; if (!l) { return; }
  [].forEach.call(document.querySelectorAll('img[data-bs]'), function (b) { var de = b.src; b.addEventListener('error', function () { if (b.src !== de) { b.src = de; } }, { once: true }); b.src = '/bilder/astro/beschreibung/' + l + '-' + b.getAttribute('data-bs') + '.webp'; });
})();
