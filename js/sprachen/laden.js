/* Lädt vor allen anderen Skripten nur das Wörterbuch der gewählten Sprache (?lang=…). Deutsch braucht keines. */
(function () {
  var m = /[?&]lang=(en|sk|it|es|ru|hr)\b/.exec(location.search), s = document.currentScript;
  if (m && s) { document.write('<script src="' + s.src.replace(/laden\.js.*$/, m[1] + '.js') + '?v=' + (s.getAttribute('data-v') || '') + '"><\/script>'); }
})();
