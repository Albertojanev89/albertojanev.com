/* Hero 3D – Alberto Janev
   ES5, keine externen Ressourcen, keine Speicherung.
   - Sternenhimmel (Canvas) mit Funkeln und gelegentlicher Sternschnuppe
   - Parallax/Tiefe bei Maus (fein) bzw. sanftem Driften (Touch) und beim Scrollen
   - Name wird an die Breite angepasst (nie abgeschnitten)
   - läuft nur, wenn der Hero sichtbar ist; pausiert bei verstecktem Tab
   - prefers-reduced-motion: keine Bewegung, Sterne einmal statisch gezeichnet */
(function () {
  'use strict';
  var root = document.querySelector('[data-h3]');
  if (!root) return;

  var w = window, doc = document;
  var mm = w.matchMedia ? function (q) { return w.matchMedia(q); } : function () { return { matches: false }; };
  var RMq = mm('(prefers-reduced-motion: reduce)');
  var RM = RMq.matches;
  var FINE = mm('(hover: hover) and (pointer: fine)').matches;
  var raf = w.requestAnimationFrame || function (f) { return w.setTimeout(function () { f(+new Date()); }, 16); };
  var caf = w.cancelAnimationFrame || w.clearTimeout;

  var canvas = root.querySelector('.h3-stars');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var nameEl = root.querySelector('.hero-name');
  var ghostEl = root.querySelector('.h3-ghost span');

  var visible = true, running = false, rafId = 0;
  var tx = 0, ty = 0, cx = 0, cy = 0;       /* Ziel / aktueller Wert Maus */
  var sp = 0, csp = -1;                      /* Scroll-Fortschritt */
  var lastX = 9, lastY = 9, lastS = 9;
  var W = 0, H = 0, DPR = 1, stars = [], meteor = null, nextMeteor = 0, t0 = 0, frame = 0;

  function setVar(k, v) { root.style.setProperty(k, v); }

  /* ---------- Name einpassen ---------- */
  function fit() {
    if (!nameEl) return;
    setVar('--h3fit', '1');
    var avail = root.clientWidth * 0.94;
    var need = nameEl.scrollWidth;
    var f = 1;
    /* bei Umbruch (Hochformat) die längste Zeile prüfen */
    if (need > avail && need > 0) f = Math.max(0.5, avail / need);
    setVar('--h3fit', f.toFixed(3));
  }

  /* ---------- Sterne ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function makeStars() {
    if (!ctx) return;
    var r = canvas.getBoundingClientRect();
    DPR = Math.min(w.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var n = Math.min(520, Math.round(W * H / 2300));
    stars = [];
    for (var i = 0; i < n; i++) {
      /* dichter oben links – dorthin geht Albertos Blick */
      var x = Math.pow(Math.random(), 1.25) * W;
      var y = Math.pow(Math.random(), 1.6) * H * 0.92;
      var big = Math.random() < 0.06;
      var c = Math.random();
      stars.push({
        x: x, y: y,
        r: big ? rnd(0.9, 1.6) : rnd(0.25, 0.85),
        a: big ? rnd(0.7, 1) : rnd(0.25, 0.75),
        s: rnd(0.6, 2.2), p: rnd(0, 6.283),
        c: c < 0.12 ? '255,214,150' : (c < 0.22 ? '200,215,255' : '255,255,255'),
        big: big
      });
    }
  }
  function drawStars(t) {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    var i, s, a;
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      a = RM ? s.a : s.a * (0.65 + 0.35 * Math.sin(t * 0.001 * s.s + s.p));
      ctx.fillStyle = 'rgba(' + s.c + ',' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      if (s.big) {
        ctx.fillStyle = 'rgba(' + s.c + ',' + (a * 0.12).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 4, 0, 6.283); ctx.fill();
      }
    }
    if (RM) return;
    /* Sternschnuppe */
    if (!meteor && t > nextMeteor) {
      meteor = { x: rnd(W * 0.25, W * 0.7), y: rnd(H * 0.04, H * 0.3), vx: -rnd(0.55, 0.85), vy: rnd(0.22, 0.36), l: 0, life: rnd(900, 1300), t: t };
    }
    if (meteor) {
      var k = (t - meteor.t) / meteor.life;
      if (k >= 1) { meteor = null; nextMeteor = t + rnd(6000, 13000); }
      else {
        var d = (t - meteor.t) * 0.9;
        var hx = meteor.x + meteor.vx * d, hy = meteor.y + meteor.vy * d;
        var len = 140 * Math.sin(Math.PI * k);
        var ex = hx - meteor.vx * len, ey = hy - meteor.vy * len;
        var g = ctx.createLinearGradient(hx, hy, ex, ey);
        var al = Math.sin(Math.PI * k) * 0.9;
        g.addColorStop(0, 'rgba(255,240,210,' + al.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(242,181,68,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
      }
    }
  }

  /* ---------- Scroll ---------- */
  function readScroll() {
    var r = root.getBoundingClientRect();
    var h = r.height || 1;
    sp = Math.max(0, Math.min(1, -r.top / h));
  }

  /* ---------- Schleife ---------- */
  function tick(t) {
    rafId = 0;
    if (!running) return;
    if (!t0) t0 = t;
    frame++;
    if (!FINE) { /* Touch: ruhiges Atmen der Ebenen */
      var e = (t - t0) * 0.00025;
      tx = Math.sin(e) * 0.45; ty = Math.cos(e * 0.8) * 0.3;
    }
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    csp = csp < 0 ? sp : csp + (sp - csp) * 0.22;
    if (Math.abs(cx - lastX) > 0.0015 || Math.abs(cy - lastY) > 0.0015) {
      lastX = cx; lastY = cy;
      setVar('--h3mx', cx.toFixed(4)); setVar('--h3my', cy.toFixed(4));
    }
    if (Math.abs(csp - lastS) > 0.0008) { lastS = csp; setVar('--h3sp', csp.toFixed(4)); }
    if (frame % 2 === 0) drawStars(t);  /* 30 fps reichen fürs Funkeln */
    rafId = raf(tick);
  }
  function start() {
    if (RM || running || !visible || doc.hidden) return;
    running = true; t0 = 0; rafId = raf(tick);
  }
  function stop() {
    running = false;
    if (rafId) { caf(rafId); rafId = 0; }
  }

  /* ---------- Ereignisse ---------- */
  function onMove(ev) {
    var r = root.getBoundingClientRect();
    if (!r.width) return;
    tx = Math.max(-1, Math.min(1, ((ev.clientX - r.left) / r.width) * 2 - 1));
    ty = Math.max(-1, Math.min(1, ((ev.clientY - r.top) / r.height) * 2 - 1));
  }
  function onLeave() { tx = 0; ty = 0; }
  var rzT = 0;
  function onResize() {
    w.clearTimeout(rzT);
    rzT = w.setTimeout(function () { fit(); makeStars(); drawStars(+new Date()); readScroll(); }, 120);
  }

  function init() {
    root.className += ' h3-on';
    fit();
    makeStars();
    nextMeteor = 2500;
    drawStars(0);
    readScroll();
    if (RM) { setVar('--h3sp', '0'); return; }

    if (FINE) {
      root.addEventListener('mousemove', onMove, false);
      root.addEventListener('mouseleave', onLeave, false);
    }
    w.addEventListener('scroll', readScroll, { passive: true });
    if ('IntersectionObserver' in w) {
      new w.IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) start(); else stop();
      }, { threshold: 0 }).observe(root);
    }
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); }, false);
    start();
  }

  w.addEventListener('resize', onResize, false);
  w.addEventListener('orientationchange', onResize, false);
  if (RMq.addEventListener) {
    RMq.addEventListener('change', function (e) {
      RM = e.matches;
      if (RM) { stop(); setVar('--h3mx', '0'); setVar('--h3my', '0'); setVar('--h3sp', '0'); drawStars(0); }
      else start();
    });
  }
  /* Schrift kann spät laden: danach erneut einpassen */
  if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) doc.fonts.ready.then(fit);
  /* Der Hero kann versteckt starten (andere Unterseite): beim Sichtbarwerden neu messen */
  w.addEventListener('hashchange', function () { w.setTimeout(onResize, 60); }, false);

  init();
})();
