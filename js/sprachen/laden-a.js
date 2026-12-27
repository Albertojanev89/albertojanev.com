/* Lädt auf den Astro-Seiten das Wörterbuch der gewählten Sprache (?lang=…) vor allen anderen Skripten. Deutsch braucht keines. */
(function () {
  var m = /[?&]lang=(en|sk|it|es|ru|hr)\b/.exec(location.search), s = document.currentScript, w = s && s.getAttribute('data-w'), v = s && s.getAttribute('data-v'), b;
  if (!m || !s || !w) { return; }
  document.documentElement.className += ' spl'; b = s.src.replace(/laden-a\.js.*$/, '');
  w.split(' ').forEach(function (x) { document.write('<script defer src="' + b + x + '-' + m[1] + '.js?v=' + v + '"><\/script>'); });
})();
