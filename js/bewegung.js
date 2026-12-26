/* Bereiche blenden sich beim Scrollen ein. Ohne JavaScript oder mit reduzierter Bewegung ist alles sofort sichtbar. */
(function () {
  'use strict';
  if (!window.IntersectionObserver || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches)) { return; }
  var e = [].slice.call(document.querySelectorAll('.as-mod,.jz>*,.gx-t,.mband-t,.astro .ax-tile,.ar-l .fe,.re .fe,.ob-felder .fe,.wi h2,.wi figure,.wi .farb>div')), O = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('da'); O.unobserve(x.target); } }); }, { rootMargin: '0px 0px -7% 0px' });
  e.forEach(function (x) { if (x.getBoundingClientRect().top > window.innerHeight * 0.9) { x.classList.add('kommt'); x.style.transitionDelay = ([].indexOf.call(x.parentNode.children, x) % 5) * 70 + 'ms'; O.observe(x); } });
  var m = document.querySelector('.as-mods'); if (m) { m.classList.add('zeichnet'); new IntersectionObserver(function (l, o) { if (l[0].isIntersecting) { m.classList.add('fertig'); o.disconnect(); } }, { threshold: 0.18 }).observe(m); }
})();
