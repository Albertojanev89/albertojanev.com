/* Kurzer Auftakt mit dem Abzeichen „Astronomical Visibility Model“, wenn man den Bereich von außen öffnet (Menü, Startseite, Link).
   Nicht beim Wechsel innerhalb von Astronomical Visibility Model, nicht beim Neuladen oder Zurückgehen. Es wird nichts gespeichert. */
(function () {
  'use strict';
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0], von = document.referrer, ruhig = false, zu = false;
  if (nav && nav.type !== 'navigate') { return; }
  if (von.indexOf(location.origin + '/') === 0 && /\/(astro|milchstrassen-kalender-2027)\b/.test(von)) { return; }
  if (/[#&?](o|m|nach|ton)=|^#./.test(location.hash)) { return; }   /* geteilte Links gehen direkt zum Ergebnis */
  try { ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { ruhig = false; }
  var l = (/[?&]lang=(en|sk|it|es|hr|ru)\b/.exec(location.search) || [])[1] || 'de', T = {
    de: ['Echtzeit-Orbitdaten und Astrofotografie-Planung', 'Überspringen'], en: ['Real-time orbital data and astrophotography planning', 'Skip'], sk: ['Orbitálne údaje v reálnom čase a plánovanie astrofotografie', 'Preskočiť'],
    it: ['Dati orbitali in tempo reale e pianificazione dell’astrofotografia', 'Salta'], es: ['Datos orbitales en tiempo real y planificación de astrofotografía', 'Saltar'], hr: ['Orbitalni podaci u stvarnom vremenu i planiranje astrofotografije', 'Preskoči'], ru: ['Орбитальные данные в реальном времени и планирование астрофотографии', 'Пропустить'] }[l];
  function mk(g, k, x, zu2) { var e = document.createElement(g); if (k) { e.className = k; } if (x) { e.textContent = x; } if (zu2) { zu2.appendChild(e); } return e; }
  var w = mk('div', 'mi' + (ruhig ? ' ruhig' : '')), b, i, k; w.setAttribute('data-noi18n', ''); b = mk('div', 'mi-b', '', w); mk('span', 'mi-r', '', b); i = mk('img', '', '', b); i.src = '/bilder/astro/astronomical-visibility-model.svg'; i.alt = ''; i.width = i.height = 400;
  mk('span', 'mi-s', '', b); mk('p', 'mi-t', 'Astronomical Visibility Model', w); mk('p', 'mi-u', T[0], w); k = mk('button', 'mi-x', T[1], w); k.type = 'button';
  function weg() { if (zu) { return; } zu = true; w.classList.add('aus'); document.removeEventListener('keydown', taste); setTimeout(function () { if (w.parentNode) { w.parentNode.removeChild(w); } }, ruhig ? 0 : 520); }
  function taste(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); weg(); } }
  document.body.appendChild(w); document.addEventListener('keydown', taste); w.addEventListener('click', weg); setTimeout(weg, ruhig ? 1500 : 3300);
})();
