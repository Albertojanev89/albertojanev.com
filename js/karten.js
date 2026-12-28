/* Fotos als stehende 3D-Karten: Bühne zum Durchblättern (Ziehen, Pfeile, Tasten) und Reihen, deren Karten sich beim Scrollen aufstellen. */
(function () {
  'use strict';
  var RUHE = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, LG = (window.SPRACHE && window.SPRACHE.lang) || (/[?&]lang=([a-z]{2})/.exec(location.search) || [])[1] || 'de';
  var T = { de: ['Vorheriges Bild', 'Nächstes Bild', 'Fotos zum Durchblättern'], en: ['Previous photo', 'Next photo', 'Photos to flip through'], sk: ['Predchádzajúca fotka', 'Ďalšia fotka', 'Fotky na listovanie'], it: ['Foto precedente', 'Foto successiva', 'Foto da sfogliare'], es: ['Foto anterior', 'Foto siguiente', 'Fotos para hojear'], hr: ['Prethodna fotografija', 'Sljedeća fotografija', 'Fotografije za listanje'], ru: ['Предыдущее фото', 'Следующее фото', 'Фото для просмотра'] }[LG] || ['Previous photo', 'Next photo', 'Photos'];
  function mk(g, k, zu) { var e = document.createElement(g); if (k) { e.className = k; } if (zu) { zu.appendChild(e); } return e; }
  function buehne(el) {
    var q = el.getAttribute('data-quelle'), L = [], K = {}, pos = 0, ziel = 0, raf = 0, W = 0, H = 0, zug = null, v = 0, alt = 0;
    el.setAttribute('role', 'group'); el.setAttribute('aria-roledescription', (window.SPRACHE && window.SPRACHE.seite && window.SPRACHE.seite.Karussell) || 'Karussell'); el.setAttribute('aria-label', T[2]); el.tabIndex = 0;
    var raum = mk('div', 'k3-r', el), boden = mk('div', 'k3-g', raum), welt = mk('div', 'k3-w', raum), leiste = mk('div', 'k3-l', el), zu = mk('button', 'k3-p', leiste), tx = mk('p', 'k3-t', leiste), vor = mk('button', 'k3-p', leiste); boden.setAttribute('aria-hidden', 'true');
    zu.type = vor.type = 'button'; zu.setAttribute('aria-label', T[0]); vor.setAttribute('aria-label', T[1]); zu.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'; vor.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'; tx.setAttribute('aria-live', 'polite');
    function lies() {
      L = [].map.call(document.querySelectorAll(q), function (f) { var i = f.querySelector('img'), b = f.querySelector('i'), c = f.querySelector('figcaption'), p = b && parseFloat(b.style.paddingBottom); return { s: i.getAttribute('src'), a: i.alt, o: c ? c.textContent : '', r: p ? 100 / p : 0 }; });
      Object.keys(K).forEach(function (k) { welt.removeChild(K[k].e); }); K = {}; pos = ziel = Math.min(Math.floor(L.length / 2), 6); el.hidden = !L.length; mass();
    }
    function mass() { W = el.clientWidth; H = Math.round(Math.max(210, Math.min(430, W * 0.34 + 80))); raum.style.height = H + Math.round(H * 0.42) + 46 + 'px'; Object.keys(K).forEach(function (k) { form(K[k]); }); zeig(); }
    function form(k) { var r = k.d.r || 1.5, h = H, w = h * r, m = Math.min(W * 0.74, 640); if (w > m) { w = m; h = w / r; } k.w = w; k.h = h; k.e.style.width = w.toFixed(1) + 'px'; k.e.style.height = h.toFixed(1) + 'px'; k.e.style.marginLeft = (-w / 2).toFixed(1) + 'px'; }
    function karte(n) {
      var d = L[n], e = mk('div', 'k3-k', welt), i = mk('img', '', e), k = { e: e, d: d }; mk('b', 'li', e); mk('b', 're', e); mk('b', 'ob', e); i.alt = d.a; i.draggable = false; i.decoding = 'async';
      i.onload = function () { if (!d.r) { d.r = i.naturalWidth / i.naturalHeight; form(k); zeig(); } }; i.src = d.s; e.setAttribute('data-n', n); form(k); return k;
    }
    function zeig() {
      if (!L.length || !W) { return; } var a = Math.max(0, Math.floor(pos) - 6), z = Math.min(L.length - 1, Math.ceil(pos) + 6), n, d, s, x, u, k, m = W < 700, erst = Math.min(W * 0.4, 430), weit = m ? 62 : Math.min(150, W * 0.105);
      Object.keys(K).forEach(function (y) { if (+y < a || +y > z) { welt.removeChild(K[y].e); delete K[y]; } });
      for (n = a; n <= z; n++) {
        k = K[n] || (K[n] = karte(n)); d = n - pos; s = d < 0 ? -1 : 1; u = Math.min(1, Math.abs(d)); x = s * (u * erst + Math.max(0, Math.abs(d) - 1) * weit);
        k.e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + (-u * (m ? 150 : 230) - Math.max(0, Math.abs(d) - 1) * 70).toFixed(1) + 'px) rotateY(' + (-s * u * 56).toFixed(2) + 'deg)'; k.e.style.zIndex = 100 - Math.round(Math.abs(d) * 10); k.e.style.opacity = Math.max(0, Math.min(1, 6.2 - Math.abs(d))).toFixed(2); k.e.style.setProperty('--du', (u * 0.42 + Math.max(0, Math.abs(d) - 1) * 0.07).toFixed(2));
        k.e.classList.toggle('vorn', Math.abs(d) < 0.5); k.e.setAttribute('aria-hidden', String(Math.abs(d) >= 0.5));
      }
      n = Math.max(0, Math.min(L.length - 1, Math.round(pos))); d = L[n]; s = ('00' + (n + 1)).slice(-String(L.length).length) + ' / ' + L.length; if (tx.getAttribute('data-s') !== s + d.o) { tx.setAttribute('data-s', s + d.o); tx.innerHTML = ''; mk('b', '', tx).textContent = d.o; mk('span', '', tx).textContent = s; } zu.disabled = n === 0; vor.disabled = n === L.length - 1;
    }
    function lauf(t) { raf = 0; var d = ziel - pos, dt = alt ? Math.min(64, t - alt) : 16; alt = t; if (Math.abs(d) < 0.002) { pos = ziel; alt = 0; zeig(); return; } pos += d * (1 - Math.exp(-dt / 115)); zeig(); raf = requestAnimationFrame(lauf); }
    function geh(n) { ziel = Math.max(0, Math.min(L.length - 1, n)); if (RUHE) { pos = ziel; zeig(); } else if (!raf) { raf = requestAnimationFrame(lauf); } }
    zu.addEventListener('click', function () { geh(Math.round(ziel) - 1); }); vor.addEventListener('click', function () { geh(Math.round(ziel) + 1); });
    el.addEventListener('keydown', function (e) { var s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); geh(Math.round(ziel) + s); } });
    raum.addEventListener('pointerdown', function (e) { if (e.button) { return; } zug = { x: e.clientX, p: pos, n: e.target.closest('.k3-k'), w: 0, id: e.pointerId }; v = 0; });
    raum.addEventListener('pointermove', function (e) { if (!zug || e.pointerId !== zug.id) { return; } var d = e.clientX - zug.x; if (!zug.w && Math.abs(d) > 6) { zug.w = 1; if (raum.setPointerCapture) { raum.setPointerCapture(e.pointerId); } cancelAnimationFrame(raf); raf = 0; alt = 0; } if (zug.w) { var n = Math.max(-0.35, Math.min(L.length - 0.65, zug.p - d / Math.max(120, W * 0.17))); v = v * 0.6 + (n - pos) * 0.4; pos = ziel = n; zeig(); } });
    function los(e) { if (!zug) { return; } if (zug.w) { geh(Math.round(pos + v * 9)); } else if (e.type === 'pointerup' && zug.n) { geh(+zug.n.getAttribute('data-n')); } zug = null; } raum.addEventListener('pointerup', los); raum.addEventListener('pointercancel', los);
    raum.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); ziel = Math.max(0, Math.min(L.length - 1, ziel + e.deltaX / 160)); geh(ziel); clearTimeout(buehne.w); buehne.w = setTimeout(function () { geh(Math.round(ziel)); }, 160); } }, { passive: false });
    window.addEventListener('resize', function () { if (el.clientWidth !== W) { mass(); } }); lies(); el.classList.add('an'); return lies;
  }
  var gal = document.getElementById('gal'), io = null;
  function reihen() { if (!gal || RUHE || !window.IntersectionObserver) { return; } if (io) { io.disconnect(); } gal.classList.add('stehen'); io = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('da'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -8% 0px' }); [].forEach.call(gal.querySelectorAll('.grow'), function (r) { io.observe(r); }); }
  function start() { [].forEach.call(document.querySelectorAll('.k3[data-quelle]'), function (el) { var neu = buehne(el); if (el.id === 'k3' && gal && window.MutationObserver) { new MutationObserver(function () { neu(); reihen(); }).observe(gal, { childList: true }); } }); reihen(); }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
