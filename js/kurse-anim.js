/*
 * Kurse – Zeichentrick-Animation „Die Werft“
 * Kleine weiße Helfer-Roboter bauen unter dem Sternenhimmel eine riesige Kamera.
 * Canvas 2D, ES5, keine externen Ressourcen.
 * Einbau: <div id="kuAnim" class="ku-anim"></div> + dieses Script.
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var GOLD = '#f2b544';
  var WORLD_H = 600;

  /* ---------- kleine Helfer ---------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(u, a, b) { return clamp((u - a) / (b - a), 0, 1); }
  function ease(t) { return t * t * (3 - 2 * t); }
  function easeIO(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function makeRnd(seed) {
    var s = (seed % 2147483647) || 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }
  function oval(c, x, y, rx, ry) {
    c.beginPath();
    if (c.ellipse) { c.ellipse(x, y, rx, ry, 0, 0, TAU); }
    else { c.save(); c.translate(x, y); c.scale(rx, ry); c.arc(0, 0, 1, 0, TAU); c.restore(); }
  }
  function newCanvas(w, h) {
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h));
    return cv;
  }
  /* Sprite in Welt-Einheiten: Ursprung ox/oy, Größe w/h, Auflösung px pro Einheit */
  function sprite(x0, y0, w, h, px, fn) {
    var cv = newCanvas(w * px, h * px), c = cv.getContext('2d');
    c.scale(px, px); c.translate(-x0, -y0); fn(c);
    return { cv: cv, x: x0, y: y0, w: w, h: h };
  }
  function put(c, s, dx, dy, sc) {
    sc = sc || 1;
    c.drawImage(s.cv, dx + s.x * sc, dy + s.y * sc, s.w * sc, s.h * sc);
  }

  /* ================================================================ */
  function KursAnim(root) {
    this.root = root;
    this.cv = document.createElement('canvas');
    this.cv.className = 'ku-anim-cv';
    this.cv.setAttribute('aria-hidden', 'true');
    root.appendChild(this.cv);
    this.ctx = this.cv.getContext('2d');
    this.t = 0; this.last = 0; this.raf = 0;
    this.inView = false; this.W = 0; this.H = 0;
    this.sparks = []; this.puffs = [];
    this.swing = 0; this.swingV = 0; this.prevTx = null;
    this.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var self = this;
    this._loop = function (ts) { self.frame(ts); };
    this.bind();
    this.resize();
  }

  KursAnim.prototype.bind = function () {
    var self = this;
    var check = function () { self.resize(); self.update(); };
    if (window.ResizeObserver) {
      this.ro = new ResizeObserver(check); this.ro.observe(this.root);
    }
    window.addEventListener('resize', check);
    window.addEventListener('hashchange', function () { setTimeout(check, 40); });
    window.addEventListener('popstate', function () { setTimeout(check, 40); });
    document.addEventListener('visibilitychange', function () { self.update(); });
    if (window.IntersectionObserver) {
      this.io = new IntersectionObserver(function (en) {
        for (var i = 0; i < en.length; i++) self.inView = en[i].isIntersecting;
        self.update();
      }, { rootMargin: '80px' });
      this.io.observe(this.root);
    } else { this.inView = true; }
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      var onMq = function () { self.reduced = mq.matches; self.drawStill(); self.update(); };
      if (mq.addEventListener) mq.addEventListener('change', onMq);
      else if (mq.addListener) mq.addListener(onMq);
    }
  };

  KursAnim.prototype.shouldRun = function () {
    return !this.reduced && this.inView && !document.hidden && this.W > 0 && this.H > 0 &&
      this.root.offsetParent !== null;
  };

  KursAnim.prototype.update = function () {
    if (this.shouldRun()) {
      if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this._loop); }
    } else if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  };

  KursAnim.prototype.frame = function (ts) {
    this.raf = 0;
    if (!this.shouldRun()) return;
    var dt = this.last ? (ts - this.last) / 1000 : 0.016;
    this.last = ts;
    dt = clamp(dt, 0, 0.05);
    this.t += dt;
    this.step(dt);
    this.draw();
    this.raf = requestAnimationFrame(this._loop);
  };

  /* ---------- Layout & vorgerenderte Ebenen ---------- */
  KursAnim.prototype.resize = function () {
    var W = this.root.clientWidth, H = this.root.clientHeight;
    if (!W || !H) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    dpr = Math.min(dpr, Math.sqrt(4.2e6 / (W * H)));
    if (W === this.W && H === this.H && dpr === this.dpr) return;
    this.W = W; this.H = H; this.dpr = dpr;
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
    this.k = this.cv.height / WORLD_H;
    this.layout();
    this.buildSprites();
    this.buildStatic();
    if (this.reduced || !this.raf) this.drawStill();
  };

  KursAnim.prototype.layout = function () {
    var w = WORLD_H * this.W / this.H, L = {};
    L.w = w; L.narrow = w < 720;
    L.FY = 452;               /* hintere Bodenkante */
    L.CGY = 486;              /* Standlinie der Kamera */
    L.CY = 548;               /* Förderband oben */
    L.GY = 62;                /* Kranschiene */
    L.cw = L.narrow ? Math.min(w * 0.7, 420) : Math.min(w * 0.46, 520);
    L.ch = L.cw * 0.56;
    L.cx = L.narrow ? w * 0.5 + 6 : w * 0.5 + 10;
    L.camB = L.CGY - 16; L.camT = L.camB - L.ch;
    L.camL = L.cx - L.cw / 2; L.camR = L.cx + L.cw / 2;
    L.R = L.ch * 0.43;                         /* Objektiv außen */
    L.lx = L.cx + L.cw * 0.04; L.ly = L.camT + L.ch * 0.54;
    L.RG = L.R * 0.7;                          /* Frontlinse */
    L.hump = L.cw * 0.1;
    /* Gerüst links */
    L.sx1 = L.camL - 3; L.sw = clamp(L.camL - 18, 46, 100); L.sx0 = L.sx1 - L.sw;
    L.d1 = L.camB - L.ch * 0.36; L.d2 = L.camB - L.ch * 0.72;
    /* Kran rechts */
    L.gcx = w - (L.narrow ? 22 : 34);
    L.xr = Math.min((L.camR + L.gcx) / 2, L.gcx - 44);
    L.py = 514;                                /* Sockel steht hier */
    L.dr = L.RG * 0.42;                        /* Linsen-Element am Haken */
    L.yTop = L.GY + 34;
    /* offenes Paneel rechts */
    L.px0 = L.lx + L.R * 1.1 + 6; L.px1 = L.camR - 8;
    L.py0 = L.camT + L.ch * 0.12; L.py1 = L.camB - L.ch * 0.14;
    L.seam = L.py0 + (L.py1 - L.py0) * 0.46;
    L.panelOk = L.px1 - L.px0 > 30;
    this.bs = L.narrow ? 1.22 : 1.45;
    this.L = L;
  };

  KursAnim.prototype.buildSprites = function () {
    var px = this.k * 2.4, S = {};
    /* goldener Schein */
    S.glow = (function () {
      var cv = newCanvas(64, 64), c = cv.getContext('2d');
      var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,232,170,1)'); g.addColorStop(0.18, 'rgba(242,181,68,.7)');
      g.addColorStop(0.5, 'rgba(242,150,40,.18)'); g.addColorStop(1, 'rgba(242,150,40,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64); return cv;
    })();
    S.wglow = (function () {
      var cv = newCanvas(64, 64), c = cv.getContext('2d');
      var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(210,225,255,.55)');
      g.addColorStop(1, 'rgba(160,190,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64); return cv;
    })();
    /* Körper (Ei-Form mit Gürtel) */
    var bodyPath = function (c) {
      c.beginPath();
      c.moveTo(0, -19.4);
      c.bezierCurveTo(4.3, -19.4, 6.5, -14.4, 6.5, -11.2);
      c.bezierCurveTo(6.5, -7.6, 3.9, -5.4, 0, -5.4);
      c.bezierCurveTo(-3.9, -5.4, -6.5, -7.6, -6.5, -11.2);
      c.bezierCurveTo(-6.5, -14.4, -4.3, -19.4, 0, -19.4);
      c.closePath();
    };
    S.body = sprite(-8, -21, 16, 17, px, function (c) {
      bodyPath(c);
      var g = c.createRadialGradient(-2.4, -15.5, 0.5, 0, -12, 8.4);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#e8edf6'); g.addColorStop(1, '#93a3c2');
      c.fillStyle = g; c.fill();
      c.save(); bodyPath(c); c.clip();
      c.fillStyle = '#1a2645'; c.fillRect(-8, -9.9, 16, 1.9);
      c.fillStyle = GOLD; rr(c, -1.3, -10.3, 2.6, 2.6, 0.6); c.fill();
      /* warmes Randlicht von der Kamera */
      c.strokeStyle = 'rgba(242,181,68,.45)'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(0.8, -12, 6.6, -0.2, 1.25); c.stroke();
      /* Brustlicht */
      c.fillStyle = 'rgba(120,150,200,.35)'; rr(c, -3.2, -16.4, 6.4, 3.4, 1.4); c.fill();
      c.restore();
    });
    S.head = sprite(-10, -33, 20, 17, px, function (c) {
      c.fillStyle = '#b9c4d8';
      c.beginPath(); c.arc(-6.6, -24.6, 2.2, 0, TAU); c.fill();
      c.beginPath(); c.arc(6.6, -24.6, 2.2, 0, TAU); c.fill();
      c.fillStyle = 'rgba(242,181,68,.8)';
      c.beginPath(); c.arc(6.9, -24.6, 0.9, 0, TAU); c.fill();
      c.beginPath(); c.arc(-6.9, -24.6, 0.9, 0, TAU); c.fill();
      c.beginPath(); c.arc(0, -25, 6.9, 0, TAU);
      var g = c.createRadialGradient(-2.6, -27.8, 0.4, 0, -25, 7.2);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#e7ecf5'); g.addColorStop(1, '#8e9ebd');
      c.fillStyle = g; c.fill();
      c.save(); c.beginPath(); c.arc(0, -25, 6.9, 0, TAU); c.clip();
      c.strokeStyle = 'rgba(242,181,68,.4)'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(0.6, -25, 6.8, -0.1, 1.3); c.stroke();
      c.restore();
      c.fillStyle = 'rgba(255,255,255,.9)'; oval(c, -2.8, -28.6, 1.6, 1.0); c.fill();
    });
    S.hat = sprite(-9, -34, 18, 8, px, function (c) {
      c.beginPath(); c.arc(0, -26.6, 7.3, Math.PI, TAU); c.closePath();
      var g = c.createLinearGradient(-6, -33, 6, -27);
      g.addColorStop(0, '#ffe3a3'); g.addColorStop(0.5, GOLD); g.addColorStop(1, '#b7801c');
      c.fillStyle = g; c.fill();
      c.fillStyle = '#c98a1c'; rr(c, -8.4, -27.4, 16.8, 1.8, 0.9); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, -0.6, -33.6, 1.2, 6, 0.6); c.fill();
    });
    /* Linsen-Element (Frontansicht) */
    var dr = this.L.dr;
    S.disc = sprite(-dr - 2, -dr - 2, dr * 2 + 4, dr * 2 + 4, this.k * 1.05, function (c) {
      c.beginPath(); c.arc(0, 0, dr, 0, TAU);
      var g = c.createLinearGradient(-dr, -dr, dr, dr);
      g.addColorStop(0, '#ffe3a3'); g.addColorStop(0.5, '#c98a1c'); g.addColorStop(1, '#7a5212');
      c.fillStyle = g; c.fill();
      c.beginPath(); c.arc(0, 0, dr * 0.84, 0, TAU);
      var g2 = c.createRadialGradient(-dr * 0.3, -dr * 0.3, 1, 0, 0, dr);
      g2.addColorStop(0, '#5f86d6'); g2.addColorStop(0.45, '#1d3a7a'); g2.addColorStop(1, '#081430');
      c.fillStyle = g2; c.fill();
      c.strokeStyle = 'rgba(190,140,255,.35)'; c.lineWidth = dr * 0.05;
      c.beginPath(); c.arc(0, 0, dr * 0.7, 0.3, 1.6); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = dr * 0.09; c.lineCap = 'round';
      c.beginPath(); c.arc(0, 0, dr * 0.62, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.9)';
      c.beginPath(); c.arc(dr * 0.32, dr * 0.3, dr * 0.07, 0, TAU); c.fill();
    });
    /* Glas-Overlay der großen Frontlinse */
    var RG = this.L.RG;
    S.glass = sprite(-RG, -RG, RG * 2, RG * 2, this.k, function (c) {
      c.beginPath(); c.arc(0, 0, RG, 0, TAU); c.clip();
      var g = c.createRadialGradient(0, 0, RG * 0.4, 0, 0, RG);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(60,40,140,.12)');
      g.addColorStop(0.92, 'rgba(40,120,110,.18)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
      c.fillStyle = g; c.fillRect(-RG, -RG, RG * 2, RG * 2);
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = RG * 0.07;
      c.beginPath(); c.arc(0, 0, RG * 0.84, Math.PI * 1.04, Math.PI * 1.46); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = RG * 0.035;
      c.beginPath(); c.arc(0, 0, RG * 0.66, Math.PI * 1.1, Math.PI * 1.34); c.stroke();
      c.strokeStyle = 'rgba(242,181,68,.5)'; c.lineWidth = RG * 0.03;
      c.beginPath(); c.arc(0, 0, RG * 0.86, 0.15, 0.7); c.stroke();
      c.strokeStyle = 'rgba(180,120,255,.25)'; c.lineWidth = RG * 0.05;
      c.beginPath(); c.arc(0, 0, RG * 0.5, 0.35, 1.05); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.08)';
      c.save(); c.rotate(-0.6); rr(c, -RG * 0.55, -RG * 0.78, RG * 0.5, RG * 0.26, RG * 0.08); c.fill(); c.restore();
      var r = makeRnd(77);
      for (var i = 0; i < 18; i++) {
        var a = r() * TAU, d = Math.sqrt(r()) * RG * 0.9;
        c.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.5).toFixed(2) + ')';
        c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, 0.4 + r() * 0.8, 0, TAU); c.fill();
      }
    });
    /* RAW-Kisten */
    var crate = function (w, h, fs) {
      return sprite(-w / 2 - 1, -h - 1, w + 2, h + 2, px, function (c) {
        rr(c, -w / 2, -h, w, h, 1.6);
        var g = c.createLinearGradient(0, -h, 0, 0);
        g.addColorStop(0, '#2a3557'); g.addColorStop(1, '#141b33');
        c.fillStyle = g; c.fill();
        c.strokeStyle = 'rgba(242,181,68,.9)'; c.lineWidth = 0.9; c.stroke();
        c.strokeStyle = 'rgba(242,181,68,.35)'; c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(-w / 2 + 2, -h + 2.4); c.lineTo(w / 2 - 2, -h + 2.4);
        c.moveTo(-w / 2 + 2, -2.4); c.lineTo(w / 2 - 2, -2.4); c.stroke();
        c.fillStyle = GOLD; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 ' + fs + 'px "Helvetica Neue",Arial,sans-serif';
        c.fillText('RAW', 0, -h / 2 + 0.3);
      });
    };
    S.crateB = crate(30, 21, 8.4);
    S.crateS = crate(17, 12, 5.2);
    S.crateW = crate(32, 20, 8.4);
    this.S = S;
  };

  /* ---------- statische Ebene: Himmel, Station, Boden, Gerüst, Kamera ---------- */
  KursAnim.prototype.buildStatic = function () {
    var L = this.L, w = L.w, k = this.k;
    var cv = this.stat || document.createElement('canvas');
    cv.width = this.cv.width; cv.height = this.cv.height;
    var c = cv.getContext('2d');
    c.setTransform(k, 0, 0, k, 0, 0);
    var r = makeRnd(20261225);

    /* Himmel */
    var g = c.createLinearGradient(0, 0, 0, L.FY);
    g.addColorStop(0, '#010208'); g.addColorStop(0.5, '#050b1f'); g.addColorStop(1, '#0d1a3c');
    c.fillStyle = g; c.fillRect(0, 0, w, WORLD_H);
    var neb = function (x, y, rad, col) {
      var ng = c.createRadialGradient(x, y, 0, x, y, rad);
      ng.addColorStop(0, col); ng.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = ng; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    };
    neb(w * 0.22, 140, 260, 'rgba(40,70,160,.20)');
    neb(w * 0.78, 90, 220, 'rgba(90,60,160,.13)');
    neb(L.cx, L.camT + 40, 330, 'rgba(242,181,68,.07)');
    /* Milchstraßen-Band */
    var i, x, y, s;
    for (i = 0; i < w * 1.3; i++) {
      var tt = r(); x = tt * w; y = 40 + tt * 260 + (r() - 0.5) * 120 * (0.6 + r());
      c.fillStyle = 'rgba(200,215,255,' + (0.08 + r() * 0.28).toFixed(2) + ')';
      c.fillRect(x, y, 0.7, 0.7);
    }
    neb(w * 0.5, 170, 150, 'rgba(120,140,220,.06)');
    /* Sterne */
    this.tw = [];
    for (i = 0; i < w * 0.42; i++) {
      x = r() * w; y = r() * (L.FY - 40); s = r();
      var a = 0.25 + r() * 0.7;
      c.fillStyle = s > 0.92 ? 'rgba(255,226,160,' + a + ')' : 'rgba(235,240,255,' + a + ')';
      c.beginPath(); c.arc(x, y, 0.4 + s * s * 1.3, 0, TAU); c.fill();
      var free = (y < L.camT - L.hump - 8 || x < L.sx0 - 6 || x > L.camR + 6) && y < 360 &&
        !(y > L.GY - 12 && y < L.GY + 12);
      if (s > 0.55 && free && this.tw.length < (L.narrow ? 22 : 44)) this.tw.push([x, y, r() * TAU, 1 + r() * 2.5, 0.8 + s]);
    }
    /* Planet mit goldenem Rand */
    var plx = L.narrow ? w * 0.18 : w * 0.12, ply = L.narrow ? 170 : 172, plr = L.narrow ? 34 : 46;
    neb(plx, ply, plr * 2.4, 'rgba(242,181,68,.10)');
    c.beginPath(); c.arc(plx, ply, plr, 0, TAU);
    var pg = c.createRadialGradient(plx + plr * 0.5, ply - plr * 0.4, plr * 0.1, plx, ply, plr);
    pg.addColorStop(0, '#2a3a6a'); pg.addColorStop(0.6, '#0e1735'); pg.addColorStop(1, '#060a18');
    c.fillStyle = pg; c.fill();
    c.save(); c.beginPath(); c.arc(plx, ply, plr, 0, TAU); c.clip();
    c.strokeStyle = 'rgba(120,150,220,.12)'; c.lineWidth = 3;
    for (i = -3; i <= 3; i++) { c.beginPath(); c.ellipse ? c.ellipse(plx, ply + i * plr * 0.28, plr * 1.1, plr * 0.12, -0.25, 0, TAU) : 0; c.stroke(); }
    c.restore();
    c.strokeStyle = 'rgba(242,181,68,.85)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(plx, ply, plr, -1.2, 0.4); c.stroke();
    c.strokeStyle = 'rgba(242,181,68,.25)'; c.lineWidth = 5;
    c.beginPath(); c.arc(plx, ply, plr + 1.5, -1.1, 0.3); c.stroke();
    /* Mond */
    c.fillStyle = '#cfd8ea'; c.beginPath(); c.arc(plx + plr * 1.7, ply - plr * 0.9, plr * 0.12, 0, TAU); c.fill();

    /* ferne Station am Horizont */
    var hz = L.FY;
    c.fillStyle = '#0a1431';
    x = -10;
    var rs = makeRnd(9);
    var lights = [];
    while (x < w + 10) {
      var bw = 14 + rs() * 40, bh = 12 + rs() * 70, kind = rs();
      if (kind < 0.18) {
        c.fillRect(x + bw * 0.45, hz - bh - 40, 2, 40);
        lights.push([x + bw * 0.45 + 1, hz - bh - 40, 1]);
      }
      if (kind > 0.8) { c.beginPath(); c.arc(x + bw / 2, hz - bh * 0.4, bw / 2, Math.PI, TAU); c.fill(); }
      else c.fillRect(x, hz - bh, bw, bh);
      for (var j = 0; j < bh / 12; j++) if (rs() > 0.55) lights.push([x + 3 + rs() * (bw - 6), hz - bh + 5 + j * 10, 0]);
      x += bw + rs() * 6;
    }
    var hg = c.createLinearGradient(0, hz - 60, 0, hz);
    hg.addColorStop(0, 'rgba(242,181,68,0)'); hg.addColorStop(1, 'rgba(242,181,68,.06)');
    c.fillStyle = hg; c.fillRect(0, hz - 60, w, 60);
    for (i = 0; i < lights.length; i++) {
      c.fillStyle = lights[i][2] ? 'rgba(255,120,80,.9)' : (rs() > 0.3 ? 'rgba(242,181,68,.55)' : 'rgba(180,210,255,.45)');
      c.fillRect(lights[i][0], lights[i][1], 1.4, 1.1);
    }

    /* Boden */
    g = c.createLinearGradient(0, L.FY, 0, WORLD_H);
    g.addColorStop(0, '#111c3a'); g.addColorStop(0.35, '#0a1128'); g.addColorStop(1, '#04060e');
    c.fillStyle = g; c.fillRect(0, L.FY, w, WORLD_H - L.FY);
    c.save(); c.beginPath(); c.rect(0, L.FY, w, WORLD_H - L.FY); c.clip();
    var vx = L.cx, vy = L.FY - 120;
    c.strokeStyle = 'rgba(242,181,68,.07)'; c.lineWidth = 0.8;
    for (i = -40; i <= 40; i++) {
      c.beginPath(); c.moveTo(vx + i * 14, L.FY); c.lineTo(vx + i * 14 * 6, WORLD_H + 300 / 2); c.stroke();
    }
    for (i = 0; i < 9; i++) {
      y = L.FY + Math.pow(i / 8, 1.8) * (WORLD_H - L.FY);
      c.globalAlpha = 0.5 + i / 16;
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }
    c.globalAlpha = 1;
    /* Lichtpfütze unter der Kamera */
    var lg = c.createRadialGradient(L.cx, L.CGY + 4, 0, L.cx, L.CGY + 4, L.cw * 0.75);
    lg.addColorStop(0, 'rgba(242,181,68,.20)'); lg.addColorStop(1, 'rgba(242,181,68,0)');
    c.save(); c.translate(0, L.CGY + 4); c.scale(1, 0.22); c.translate(0, -(L.CGY + 4));
    c.fillStyle = lg; c.fillRect(L.cx - L.cw, L.CGY + 4 - L.cw, L.cw * 2, L.cw * 2); c.restore();
    c.restore();
    c.strokeStyle = 'rgba(150,180,255,.25)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, L.FY + 0.5); c.lineTo(w, L.FY + 0.5); c.stroke();
    /* Bodenlampen */
    for (x = 18; x < w; x += 64) {
      c.drawImage(this.S.glow, x - 7, L.FY + 2 - 7, 14, 14);
      c.fillStyle = '#ffe2a0'; c.fillRect(x - 1, L.FY + 1, 2, 1.6);
    }

    /* Kranschiene mit Fachwerk */
    this.drawGantry(c);
    /* Gerüst */
    this.drawScaffold(c);
    /* Kamera */
    this.drawCamera(c);
    /* Sockel für das Linsen-Element */
    this.drawPedestal(c);
    /* Vignette */
    var vg = c.createRadialGradient(w / 2, 300, Math.min(w, 600) * 0.45, w / 2, 300, Math.max(w, 600) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = vg; c.fillRect(0, 0, w, WORLD_H);
    this.stat = cv;
  };

  KursAnim.prototype.drawGantry = function (c) {
    var L = this.L, w = L.w, y0 = L.GY - 9, y1 = L.GY + 9, x;
    /* Hänger zur Decke */
    c.strokeStyle = '#1b2440'; c.lineWidth = 3;
    for (x = 60; x < w; x += 220) { c.beginPath(); c.moveTo(x, -5); c.lineTo(x, y0); c.stroke(); }
    c.fillStyle = '#141c33'; c.fillRect(-10, y0, w + 20, y1 - y0);
    c.fillStyle = '#26314f'; c.fillRect(-10, y0, w + 20, 2.2); c.fillRect(-10, y1 - 2.2, w + 20, 2.2);
    c.strokeStyle = '#2a3658'; c.lineWidth = 1.4;
    c.beginPath();
    for (x = -10; x < w + 20; x += 18) { c.moveTo(x, y1 - 2); c.lineTo(x + 9, y0 + 2); c.lineTo(x + 18, y1 - 2); }
    c.stroke();
    c.strokeStyle = 'rgba(242,181,68,.55)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-10, y0 + 0.4); c.lineTo(w + 10, y0 + 0.4); c.stroke();
    /* Laufschiene darunter */
    c.fillStyle = '#0d1326'; c.fillRect(-10, y1, w + 20, 3);
    /* Säule rechts */
    var cx = L.gcx, cw = 14, top = y1, bot = L.CGY + 6;
    c.fillStyle = '#121a30'; c.fillRect(cx - cw / 2, top, cw, bot - top);
    c.fillStyle = '#26314f'; c.fillRect(cx - cw / 2, top, 2, bot - top); c.fillRect(cx + cw / 2 - 2, top, 2, bot - top);
    c.strokeStyle = '#2a3658'; c.lineWidth = 1.2; c.beginPath();
    for (var y = top; y < bot - 12; y += 14) { c.moveTo(cx - cw / 2 + 2, y); c.lineTo(cx + cw / 2 - 2, y + 7); c.lineTo(cx - cw / 2 + 2, y + 14); }
    c.stroke();
    /* Warnstreifen am Fuß */
    this.hazard(c, cx - cw / 2 - 4, bot - 12, cw + 8, 12);
    /* Seilwinde */
    var wx = cx - 6, wy = bot - 22;
    c.fillStyle = '#1d2747'; rr(c, wx - 12, wy - 10, 24, 20, 3); c.fill();
    c.strokeStyle = 'rgba(242,181,68,.6)'; c.lineWidth = 0.8; c.stroke();
    c.fillStyle = '#0b1022'; c.beginPath(); c.arc(wx, wy, 7.5, 0, TAU); c.fill();
    c.strokeStyle = '#3a4670'; c.lineWidth = 1; c.beginPath(); c.arc(wx, wy, 5.5, 0, TAU); c.stroke();
    L.wx = wx; L.wy = wy;
  };

  KursAnim.prototype.hazard = function (c, x, y, w, h) {
    c.save(); rr(c, x, y, w, h, 1.5); c.clip();
    c.fillStyle = '#121212'; c.fillRect(x, y, w, h);
    c.fillStyle = GOLD;
    for (var i = -h; i < w + h; i += 7) {
      c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + 3.5, y + h); c.lineTo(x + i + 3.5 + h, y); c.lineTo(x + i + h, y); c.closePath(); c.fill();
    }
    c.restore();
  };

  KursAnim.prototype.drawScaffold = function (c) {
    var L = this.L, x0 = L.sx0, x1 = L.sx1, top = L.d2 - 20, bot = L.CGY + 4;
    var tube = '#3a4a74', tubeHi = '#6f84b8';
    var post = function (x) {
      c.fillStyle = tube; c.fillRect(x - 1.6, top, 3.2, bot - top);
      c.fillStyle = tubeHi; c.fillRect(x - 1.6, top, 0.9, bot - top);
    };
    /* Kreuzstreben hinten */
    c.strokeStyle = '#26345a'; c.lineWidth = 1.6;
    var lv = [bot, L.d1, L.d2];
    c.beginPath();
    for (var i = 0; i < 2; i++) { c.moveTo(x0, lv[i]); c.lineTo(x1, lv[i + 1]); c.moveTo(x1, lv[i]); c.lineTo(x0, lv[i + 1]); }
    c.stroke();
    post(x0 + 2); post(x1 - 2); post((x0 + x1) / 2);
    /* Plattformen */
    var deck = function (y) {
      c.fillStyle = '#1c2542'; c.fillRect(x0 - 4, y, x1 - x0 + 6, 4);
      c.fillStyle = '#8a6a2a'; c.fillRect(x0 - 4, y, x1 - x0 + 6, 1.4);
      c.fillStyle = '#0b1020'; c.fillRect(x0 - 4, y + 4, x1 - x0 + 6, 1.2);
      /* Geländer */
      c.strokeStyle = tube; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x0 - 3, y - 12); c.lineTo(x1 - 6, y - 12); c.stroke();
    };
    deck(L.d1); deck(L.d2);
    /* Leiter */
    var lx = x0 + 8;
    c.strokeStyle = '#4d5f90'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(lx - 4, bot); c.lineTo(lx - 4, L.d1 - 10); c.moveTo(lx + 4, bot); c.lineTo(lx + 4, L.d1 - 10);
    for (var y = bot - 6; y > L.d1 - 8; y -= 6) { c.moveTo(lx - 4, y); c.lineTo(lx + 4, y); }
    c.stroke();
    L.ladderX = lx;
    /* Lampe am Gerüst */
    c.drawImage(this.S.glow, x0 - 14, top - 14, 28, 28);
    c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(x0, top, 1.6, 0, TAU); c.fill();
    /* Gold-Wimpel */
    c.strokeStyle = tube; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x1 - 2, top); c.lineTo(x1 - 2, top - 16); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.moveTo(x1 - 2, top - 16); c.lineTo(x1 - 2 - 10, top - 13); c.lineTo(x1 - 2, top - 10); c.fill();
  };

  KursAnim.prototype.drawCamera = function (c) {
    var L = this.L, x = L.camL, y = L.camT, w = L.cw, h = L.ch, i;
    /* Standböcke */
    this.hazard(c, x + w * 0.1, L.camB, w * 0.16, 16);
    this.hazard(c, x + w * 0.74, L.camB, w * 0.16, 16);
    c.fillStyle = 'rgba(0,0,0,.5)'; oval(c, L.cx, L.CGY + 1, w * 0.52, 5); c.fill();
    /* Sucherbuckel */
    var hx = L.lx, hb = w * 0.36, ht = w * 0.22, hh = L.hump;
    c.beginPath();
    c.moveTo(hx - hb / 2, y + 4); c.lineTo(hx - ht / 2, y - hh + 3);
    c.quadraticCurveTo(hx - ht / 2, y - hh, hx - ht / 2 + 4, y - hh);
    c.lineTo(hx + ht / 2 - 4, y - hh); c.quadraticCurveTo(hx + ht / 2, y - hh, hx + ht / 2, y - hh + 3);
    c.lineTo(hx + hb / 2, y + 4); c.closePath();
    var g = c.createLinearGradient(0, y - hh, 0, y);
    g.addColorStop(0, '#343a4c'); g.addColorStop(1, '#171a24');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(hx - ht / 2 + 4, y - hh + 0.5); c.lineTo(hx + ht / 2 - 4, y - hh + 0.5); c.stroke();
    /* Blitzschuh */
    c.fillStyle = '#5b6274'; c.fillRect(hx - ht * 0.22, y - hh - 4, ht * 0.44, 4);
    c.fillStyle = '#2a2f3c'; c.fillRect(hx - ht * 0.18, y - hh - 2.5, ht * 0.36, 1.5);
    /* goldene Zierlinie am Buckel (kein Logo) */
    c.fillStyle = 'rgba(242,181,68,.8)'; c.fillRect(hx - ht * 0.18, y - hh * 0.42, ht * 0.36, 1.4);
    /* Einstellrad oben rechts */
    var dx = x + w * 0.76, dw = w * 0.11, dh = w * 0.045;
    c.fillStyle = '#2b303e'; rr(c, dx - dw / 2, y - dh, dw, dh + 3, 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 0.8; c.beginPath();
    for (i = 1; i < 12; i++) { var xx = dx - dw / 2 + (dw / 12) * i; c.moveTo(xx, y - dh + 1.5); c.lineTo(xx, y); }
    c.stroke();
    c.fillStyle = GOLD; c.fillRect(dx - dw * 0.08, y - dh - 1.2, dw * 0.16, 1.2);
    /* Auslöser auf dem Griff */
    var sx = x + w * 0.1;
    c.fillStyle = '#3a4050'; rr(c, sx - w * 0.04, y - 6, w * 0.08, 7, 2); c.fill();
    c.fillStyle = '#a7adbb'; rr(c, sx - w * 0.025, y - 9, w * 0.05, 4, 2); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 1; c.beginPath(); c.moveTo(sx - w * 0.04, y - 5.5); c.lineTo(sx + w * 0.04, y - 5.5); c.stroke();
    /* Gehäuse */
    rr(c, x, y, w, h, w * 0.05);
    g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#2c3140'); g.addColorStop(0.18, '#1b1f2a'); g.addColorStop(1, '#0a0c12');
    c.fillStyle = g; c.fill();
    c.save(); rr(c, x, y, w, h, w * 0.05); c.clip();
    /* Belederung */
    var ly0 = y + h * 0.2, ly1 = y + h * 0.9;
    c.fillStyle = '#11141c'; c.fillRect(x, ly0, w, ly1 - ly0);
    var rt = makeRnd(5);
    c.fillStyle = 'rgba(255,255,255,.035)';
    for (i = 0; i < w * h * 0.02; i++) c.fillRect(x + rt() * w, ly0 + rt() * (ly1 - ly0), 0.8, 0.8);
    c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x, ly0, w, 0.8);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, ly1, w, 1);
    /* Griff */
    var gw = w * 0.17;
    g = c.createLinearGradient(x, 0, x + gw, 0);
    g.addColorStop(0, '#07080c'); g.addColorStop(0.35, '#1d2130'); g.addColorStop(0.7, '#0d0f16'); g.addColorStop(1, '#050608');
    c.fillStyle = g; rr(c, x - 4, y + h * 0.06, gw + 4, h * 0.9, w * 0.04); c.fill();
    c.fillStyle = 'rgba(255,255,255,.03)';
    for (i = 0; i < 260; i++) c.fillRect(x + rt() * gw, y + h * 0.1 + rt() * h * 0.82, 0.8, 0.8);
    /* oberes Kantenlicht */
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x, y + 0.5, w, 1);
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; rr(c, x + 0.5, y + 0.5, w - 1, h - 1, w * 0.05); c.stroke();
    /* goldener Rand-Schimmer rechts unten */
    c.strokeStyle = 'rgba(242,181,68,.25)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x + w * 0.3, y + h - 0.8); c.lineTo(x + w - w * 0.05, y + h - 0.8); c.stroke();
    /* Kantenlicht rechts (Gold) und Nieten */
    g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(242,181,68,0)'); g.addColorStop(0.5, 'rgba(242,181,68,.5)'); g.addColorStop(1, 'rgba(242,181,68,.1)');
    c.strokeStyle = g; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x + w - 0.8, y + w * 0.05); c.lineTo(x + w - 0.8, y + h - w * 0.05); c.stroke();
    c.strokeStyle = 'rgba(160,190,255,.22)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x + 0.6, y + w * 0.06); c.lineTo(x + 0.6, y + h * 0.7); c.stroke();
    /* Trageriemen-Ösen */
    c.strokeStyle = '#8f97a8'; c.lineWidth = 2;
    c.beginPath(); c.arc(x - 3, y + h * 0.12, 4, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
    c.beginPath(); c.arc(x + w + 3, y + h * 0.12, 4, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
    c.fillStyle = 'rgba(200,210,230,.35)';
    for (i = 0; i < 4; i++) { c.beginPath(); c.arc(x + w * (0.25 + i * 0.17), y + h * 0.955, 1.1, 0, TAU); c.fill(); }
    /* AF-Hilfslicht-Fenster */
    L.ledX = x + w * 0.21; L.ledY = y + h * 0.13;
    c.fillStyle = '#05060a'; c.beginPath(); c.arc(L.ledX, L.ledY, w * 0.012 + 1.5, 0, TAU); c.fill();

    /* offenes Paneel: Innenleben */
    if (L.panelOk) {
      var px0 = L.px0, px1 = L.px1, py0 = L.py0, py1 = L.py1, s = L.seam;
      c.fillStyle = '#070b1c'; rr(c, px0, py0, px1 - px0, s - py0, 3); c.fill();
      c.save(); rr(c, px0, py0, px1 - px0, s - py0, 3); c.clip();
      c.strokeStyle = 'rgba(242,181,68,.25)'; c.lineWidth = 0.7; c.beginPath();
      for (i = px0; i < px1; i += 7) { c.moveTo(i, py0); c.lineTo(i, s); }
      for (i = py0; i < s; i += 7) { c.moveTo(px0, i); c.lineTo(px1, i); }
      c.stroke();
      /* Zahnräder */
      var gear = function (gx, gy, gr, teeth) {
        c.fillStyle = '#4a3a18'; c.beginPath();
        for (var t = 0; t < teeth * 2; t++) {
          var a = t / (teeth * 2) * TAU, rad = t % 2 ? gr : gr * 0.78;
          c.lineTo(gx + Math.cos(a) * rad, gy + Math.sin(a) * rad);
        }
        c.closePath(); c.fill();
        c.fillStyle = '#070b1c'; c.beginPath(); c.arc(gx, gy, gr * 0.3, 0, TAU); c.fill();
      };
      var pw = px1 - px0;
      gear(px0 + pw * 0.32, py0 + (s - py0) * 0.42, pw * 0.2, 10);
      gear(px0 + pw * 0.68, py0 + (s - py0) * 0.62, pw * 0.14, 8);
      /* Kabel */
      c.strokeStyle = '#2c5a9a'; c.lineWidth = 1.6; c.beginPath();
      c.moveTo(px0, s - 4); c.bezierCurveTo(px0 + pw * 0.3, s - 14, px0 + pw * 0.6, s + 2, px1, s - 10); c.stroke();
      c.strokeStyle = '#9a3a2c'; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(px0, py0 + 8); c.bezierCurveTo(px0 + pw * 0.5, py0 + 2, px0 + pw * 0.4, py0 + 22, px1, py0 + 14); c.stroke();
      c.restore();
      /* Rahmen + Nieten */
      c.strokeStyle = '#5a6275'; c.lineWidth = 1.4; rr(c, px0, py0, px1 - px0, py1 - py0, 3); c.stroke();
      c.fillStyle = '#8f97a8';
      for (i = px0 + 4; i < px1 - 2; i += 8) { c.fillRect(i, py1 - 3, 1.4, 1.4); c.fillRect(i, py0 + 2, 1.4, 1.4); }
      /* fertige Platte unten */
      g = c.createLinearGradient(0, s, 0, py1);
      g.addColorStop(0, '#262b39'); g.addColorStop(1, '#11141c');
      c.fillStyle = g; c.fillRect(px0 + 1, s, px1 - px0 - 2, py1 - s - 1);
      c.fillStyle = 'rgba(242,181,68,.55)'; c.fillRect(px0 + 1, s, px1 - px0 - 2, 1.2);
    }

    /* Bajonett + Objektiv */
    var X = L.lx, Y = L.ly, R = L.R;
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(X + 3, Y + 5, R * 1.09, 0, TAU); c.fill();
    c.beginPath(); c.arc(X, Y, R * 1.08, 0, TAU);
    g = c.createLinearGradient(X - R, Y - R, X + R, Y + R);
    g.addColorStop(0, '#d9dde6'); g.addColorStop(0.45, '#6d7484'); g.addColorStop(1, '#2a2e38');
    c.fillStyle = g; c.fill();
    c.beginPath(); c.arc(X, Y, R * 1.04, 0, TAU); c.fillStyle = '#0c0e14'; c.fill();
    /* Entriegelungsknopf */
    c.fillStyle = '#9aa1b0'; c.beginPath(); c.arc(X - R * 1.2, Y + R * 0.55, R * 0.06, 0, TAU); c.fill();
    /* Fokusring mit Riffelung */
    c.beginPath(); c.arc(X, Y, R, 0, TAU);
    g = c.createRadialGradient(X - R * 0.3, Y - R * 0.4, R * 0.2, X, Y, R);
    g.addColorStop(0, '#2a2f3c'); g.addColorStop(1, '#0d0f15');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.1; c.beginPath();
    var n = Math.round(R * 1.4);
    for (i = 0; i < n; i++) {
      var a = i / n * TAU;
      c.moveTo(X + Math.cos(a) * R * 0.88, Y + Math.sin(a) * R * 0.88);
      c.lineTo(X + Math.cos(a) * R * 0.98, Y + Math.sin(a) * R * 0.98);
    }
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1;
    c.beginPath(); c.arc(X, Y, R * 0.995, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
    /* Goldring */
    c.strokeStyle = GOLD; c.lineWidth = R * 0.022;
    c.beginPath(); c.arc(X, Y, R * 0.85, 0, TAU); c.stroke();
    /* innerer Ring mit Skala */
    c.beginPath(); c.arc(X, Y, R * 0.83, 0, TAU); c.fillStyle = '#07080d'; c.fill();
    c.strokeStyle = 'rgba(230,235,245,.5)'; c.lineWidth = 0.8; c.beginPath();
    for (i = 0; i < 48; i++) {
      a = i / 48 * TAU;
      var l2 = i % 4 === 0 ? 0.755 : 0.775;
      c.moveTo(X + Math.cos(a) * R * l2, Y + Math.sin(a) * R * l2);
      c.lineTo(X + Math.cos(a) * R * 0.8, Y + Math.sin(a) * R * 0.8);
    }
    c.stroke();
    c.fillStyle = GOLD;
    for (i = 0; i < 4; i++) { a = -Math.PI / 2 + i * 0.32 - 0.48; c.beginPath(); c.arc(X + Math.cos(a) * R * 0.79, Y + Math.sin(a) * R * 0.79, R * 0.011, 0, TAU); c.fill(); }
    /* Glas-Grund */
    c.beginPath(); c.arc(X, Y, L.RG, 0, TAU); c.fillStyle = '#03050b'; c.fill();
  };

  KursAnim.prototype.drawPedestal = function (c) {
    var L = this.L, x = L.xr, y = L.py;
    c.fillStyle = 'rgba(0,0,0,.45)'; oval(c, x, y + 1, 18, 3.5); c.fill();
    c.fillStyle = '#1d2747'; rr(c, x - 12, y - 10, 24, 10, 2); c.fill();
    c.fillStyle = '#26314f'; rr(c, x - 6, y - 16, 12, 7, 1.5); c.fill();
    c.fillStyle = GOLD; c.fillRect(x - 12, y - 10, 24, 1.2);
    /* Halterung */
    c.strokeStyle = '#4d5f90'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 6, y - 16); c.lineTo(x - L.dr * 0.55, y - 20); c.moveTo(x + 6, y - 16); c.lineTo(x + L.dr * 0.55, y - 20); c.stroke();
    L.discRestY = y - 16 - L.dr * 0.92;
  };

  KursAnim.prototype.drawConveyorFrame = function (c) {
    var L = this.L, w = L.w, y = L.CY;
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(-10, y + 26, w + 20, 6);
    c.fillStyle = '#18213c';
    for (var x = 20; x < w; x += 90) { c.fillRect(x, y + 12, 4, 20); c.fillRect(x - 3, y + 30, 10, 2); }
    c.fillStyle = '#1a2444'; c.fillRect(-10, y + 5, w + 20, 11);
    c.fillStyle = '#2b3962'; c.fillRect(-10, y + 5, w + 20, 1.2);
    c.fillStyle = 'rgba(242,181,68,.6)'; c.fillRect(-10, y + 15, w + 20, 0.9);
  };

  /* ================================================================
     Roboter
     o: f (Blickrichtung -1/0/1), wp (Laufphase), la/ra (Armwinkel),
        tilt, bob, back (Rückansicht), smile, hat, sit, hover, ant, eye
     ================================================================ */
  KursAnim.prototype.bot = function (c, x, y, s, o) {
    var S = this.S, f = o.f || 0, bob = o.bob || 0, i;
    s *= this.bs;
    c.save(); c.translate(x, y); c.scale(s, s);
    if (!o.noShadow && !o.hover) {
      c.fillStyle = 'rgba(0,0,0,.38)'; oval(c, 0, 0.6, 8.5, 2.2); c.fill();
    }
    if (o.fall) c.translate(0, -Math.max(0, Math.sin(o.tilt || 0)) * 5.5);
    if (o.tilt) c.rotate(o.tilt);
    c.lineCap = 'round';
    /* Beine */
    if (o.sit) {
      c.strokeStyle = '#d5dce8'; c.lineWidth = 3.2;
      var sw = Math.sin((o.kick || 0)) * 1.5;
      c.beginPath(); c.moveTo(-2.5, -7); c.lineTo(-2.5 + f * 3, -2 + sw); c.moveTo(2.5, -7); c.lineTo(2.5 + f * 3, -2 - sw); c.stroke();
      c.fillStyle = '#aeb9cc';
      oval(c, -2.5 + f * 3.4, -1.6 + sw, 2.2, 1.4); c.fill(); oval(c, 2.5 + f * 3.4, -1.6 - sw, 2.2, 1.4); c.fill();
    } else if (o.hover) {
      c.drawImage(S.glow, -6, -10, 12, 12);
      c.fillStyle = '#c3cddd'; oval(c, 0, -5.6, 3.4, 1.6); c.fill();
    } else {
      var p = o.wp, l1 = 0, l2 = 0, u1 = 0, u2 = 0;
      if (p != null) {
        l1 = Math.sin(p) * 2.8; l2 = -l1;
        u1 = Math.max(0, Math.cos(p)) * 1.8; u2 = Math.max(0, -Math.cos(p)) * 1.8;
      }
      if (o.legs) { l1 = o.legs[0]; l2 = o.legs[1]; }
      c.strokeStyle = '#d5dce8'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(-2.6, -7 + bob); c.lineTo(-2.6 + l1, -1.4 - u1); c.stroke();
      c.beginPath(); c.moveTo(2.6, -7 + bob); c.lineTo(2.6 + l2, -1.4 - u2); c.stroke();
      c.fillStyle = '#aeb9cc';
      oval(c, -2.6 + l1 + f * 0.8, -1.2 - u1, 2.3, 1.3); c.fill();
      oval(c, 2.6 + l2 + f * 0.8, -1.2 - u2, 2.3, 1.3); c.fill();
    }
    c.translate(0, bob);
    var la = o.la == null ? 0.18 : o.la, ra = o.ra == null ? -0.18 : o.ra;
    /* Arm hinter dem Körper bei Seitenansicht */
    var arm = function (sx, a, len, far, near) {
      len = len || 7;
      var ex = sx + Math.sin(a) * len, ey = -15 + Math.cos(a) * len;
      if (near) { c.strokeStyle = '#8e9bb5'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(sx, -15); c.lineTo(ex, ey); c.stroke(); }
      c.strokeStyle = far ? '#c9d2e2' : '#eef2f8'; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(sx, -15); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = '#c3cddd'; c.beginPath(); c.arc(ex, ey, 1.8, 0, TAU); c.fill();
      return [ex, ey];
    };
    var hands = [], side = f !== 0 && !o.back;
    if (o.item && o.itemBehind) o.item(c);
    if (side) hands[0] = arm(f * 0.6, la, o.armLen, true);
    put(c, S.body, 0, 0);
    if (o.item && !o.itemBehind) o.item(c);
    if (side) hands[1] = arm(-f * 0.6, ra, o.armLen, false, true);
    else { hands[0] = arm(-5.2, la, o.armLen); hands[1] = arm(5.2, ra, o.armLen); }
    /* Kopf */
    c.save();
    c.translate(o.hx || 0, o.hy || 0);
    if (o.ht) { c.translate(0, -20); c.rotate(o.ht); c.translate(0, 20); }
    /* Antenne */
    var ant = o.ant || 0;
    c.strokeStyle = '#c3cddd'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, -31.4); c.quadraticCurveTo(ant * 0.3, -34, ant, -36.4); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(ant, -36.6, 1.15, 0, TAU); c.fill();
    put(c, S.head, 0, 0);
    if (!o.back) {
      var fx = f * 2.3;
      c.fillStyle = '#0b1430';
      oval(c, fx, -25.2, 4.3 - Math.abs(f) * 0.7, 3.1); c.fill();
      c.fillStyle = 'rgba(120,160,255,.25)'; oval(c, fx - 1.2, -26.6, 1.8, 0.7); c.fill();
      var ex2 = fx + f * 0.7, eb = o.eye == null ? 1 : o.eye;
      if (o.smile) {
        c.strokeStyle = GOLD; c.lineWidth = 1.1;
        c.beginPath(); c.arc(ex2, -24.4, 1.7, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      } else if (o.blink) {
        c.fillStyle = GOLD; c.fillRect(ex2 - 1.5, -25.5, 3, 0.7);
      } else {
        c.fillStyle = GOLD; c.beginPath(); c.arc(ex2, -25.2, 1.3, 0, TAU); c.fill();
        c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(ex2 - 0.35, -25.6, 0.45, 0, TAU); c.fill();
      }
      c.globalAlpha = 0.55 * eb;
      c.drawImage(S.glow, ex2 - 4, -29.2, 8, 8);
      c.globalAlpha = 1;
    } else {
      c.fillStyle = 'rgba(140,155,185,.5)'; rr(c, -2.6, -22.6, 5.2, 1.4, 0.7); c.fill();
    }
    if (o.hat) put(c, S.hat, 0, 0);
    c.restore();
    if (o.tool) o.tool(c, hands);
    c.restore();
    var out = [];
    for (i = 0; i < 2; i++) if (hands[i]) out[i] = [x + hands[i][0] * s, y + (hands[i][1] + bob) * s];
    return out;
  };

  /* ---------- Funken ---------- */
  KursAnim.prototype.emit = function (x, y, n, dir, floorY, spread) {
    if (this.sparks.length > 260) return;
    for (var i = 0; i < n; i++) {
      var a = (dir == null ? -Math.PI / 2 : dir) + (Math.random() - 0.5) * (spread || 2.6);
      var v = 40 + Math.random() * 110;
      this.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: 0.35 + Math.random() * 0.6, fy: floorY || 600 });
    }
  };

  KursAnim.prototype.step = function (dt) {
    var sp = this.sparks, i, p;
    for (i = sp.length - 1; i >= 0; i--) {
      p = sp[i];
      p.l += dt;
      if (p.l > p.m) { sp[i] = sp[sp.length - 1]; sp.pop(); continue; }
      p.px = p.x; p.py = p.y;
      p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > p.fy) { p.y = p.fy; p.vy *= -0.35; p.vx *= 0.6; }
    }
    var pf = this.puffs;
    for (i = pf.length - 1; i >= 0; i--) { pf[i].l += dt; if (pf[i].l > 0.7) { pf.splice(i, 1); } }
    /* Emitter */
    var t = this.t, L = this.L;
    var st = this.state(t);
    if (st.weld1) this.emit(st.weld1[0], st.weld1[1], Math.random() < 0.7 ? 2 : 1, -Math.PI * 0.75, L.d1, 2.4);
    if (st.weld2) this.emit(st.weld2[0], st.weld2[1], Math.random() < 0.6 ? 2 : 1, -Math.PI / 2, L.CGY + 6, 3);
    if (st.seat) this.emit(L.lx, L.ly, 3, null, L.CGY, TAU);
    /* Pendel des Linsen-Elements */
    var tx = st.tx;
    if (this.prevTx != null && dt > 0) {
      var v = (tx - this.prevTx) / dt;
      var acc = this.prevV == null ? 0 : (v - this.prevV) / dt;
      this.prevV = v;
      this.swingV += (-acc * 0.0009 - this.swing * 9 - this.swingV * 1.6) * dt;
      this.swing += this.swingV * dt;
      this.swing = clamp(this.swing, -0.35, 0.35);
    }
    this.prevTx = tx;
  };

  /* ---------- Zeitplan aller Figuren ---------- */
  var CRANE_T = 14;
  KursAnim.prototype.state = function (t) {
    var L = this.L, s = {}, u = (t % CRANE_T) / CRANE_T;
    var xr = L.xr, xl = L.lx;
    var yPick = (L.discRestY || L.py - 40) - L.dr - 4, yLens = L.ly - L.dr - 4, yT = L.yTop;
    var tx, hy, carry = true, seatK = 0;
    if (u < 0.05) { tx = xr; hy = yPick; }
    else if (u < 0.2) { tx = xr; hy = lerp(yPick, yT, easeIO(seg(u, 0.05, 0.2))); }
    else if (u < 0.38) { tx = lerp(xr, xl, easeIO(seg(u, 0.2, 0.38))); hy = yT; }
    else if (u < 0.52) { tx = xl; hy = lerp(yT, yLens, easeIO(seg(u, 0.38, 0.52))); }
    else if (u < 0.62) { tx = xl; hy = yLens; seatK = seg(u, 0.53, 0.6); }
    else if (u < 0.74) { tx = xl; hy = lerp(yLens, yT, easeIO(seg(u, 0.62, 0.74))); carry = false; }
    else if (u < 0.88) { tx = lerp(xl, xr, easeIO(seg(u, 0.74, 0.88))); hy = yT; carry = false; }
    else { tx = xr; hy = lerp(yT, yPick, easeIO(seg(u, 0.88, 1))); carry = false; }
    s.u = u; s.tx = tx; s.hy = hy; s.carry = carry; s.seatK = seatK;
    s.seat = u > 0.575 && u < 0.6;
    s.pulse = u >= 0.58 ? seg(u, 0.58, 0.8) : (u < 0.02 ? 1 : -1);
    /* Linse liegt auf dem Sockel? */
    s.onPedestal = u > 0.66 || u < 0.05;
    s.pedestalVisible = u > 0.6;
    /* Schweißer Gerüst unten */
    var w1 = (t * 0.42) % 1;
    s.weld1on = w1 < 0.62;
    if (s.weld1on) s.weld1 = [L.camL + 1, L.d1 - 14.6 * 0.9 * this.bs + Math.sin(t * 1.3) * 0.25];
    /* Schweißer am Paneel (Schwebeplattform) */
    if (L.panelOk) {
      s.px = lerp(L.px0 + 8, L.px1 - 8, 0.5 + 0.5 * Math.sin(t * 0.33));
      var w2 = (t * 0.5 + 0.3) % 1;
      s.weld2on = w2 < 0.7;
      if (s.weld2on) s.weld2 = [s.px + 1, L.seam];
    }
    /* Hammer */
    var hm = (t * 1.1) % 1;
    s.hammer = hm;
    return s;
  };

  /* ---------- Zeichnen ---------- */
  KursAnim.prototype.draw = function () {
    var c = this.ctx, L = this.L, S = this.S, t = this.t, i, k = this.k;
    if (!this.stat) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.stat, 0, 0);
    c.setTransform(k, 0, 0, k, 0, 0);
    var st = this.state(t);

    /* funkelnde Sterne */
    for (i = 0; i < this.tw.length; i++) {
      var s = this.tw[i], a = 0.5 + 0.5 * Math.sin(t * s[3] + s[2]);
      if (a < 0.25) continue;
      var r = s[4] * (0.8 + a * 1.4);
      c.globalAlpha = a * 0.8;
      c.strokeStyle = '#dfe8ff'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(s[0] - r * 2.2, s[1]); c.lineTo(s[0] + r * 2.2, s[1]);
      c.moveTo(s[0], s[1] - r * 2.2); c.lineTo(s[0], s[1] + r * 2.2); c.stroke();
      c.drawImage(S.wglow, s[0] - r * 1.5, s[1] - r * 1.5, r * 3, r * 3);
    }
    c.globalAlpha = 1;
    /* Sternschnuppe */
    var ss = t % 11;
    if (ss < 1.1) {
      var q = ss / 1.1, seed = Math.floor(t / 11);
      var sx0 = L.w * (0.15 + ((seed * 0.37) % 0.6)), sy0 = 14 + (seed * 13) % 24;
      var hx = sx0 + q * 200, hy = sy0 + q * 26;
      var gr = c.createLinearGradient(hx - 70, hy - 9, hx, hy);
      gr.addColorStop(0, 'rgba(255,230,170,0)'); gr.addColorStop(1, 'rgba(255,240,210,' + (Math.sin(q * Math.PI) * 0.9).toFixed(2) + ')');
      c.strokeStyle = gr; c.lineWidth = 1.2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(hx - 70, hy - 9); c.lineTo(hx, hy); c.stroke();
    }

    this.drawLens(c, st);
    this.drawCameraLive(c, st);
    this.drawScaffoldBots(c, st);
    this.drawCrane(c, st);
    this.drawFloorBots(c, st);
    this.drawConveyor(c, st);
    this.drawSparks(c);
    this.drawFront(c, st);
  };

  KursAnim.prototype.drawLens = function (c, st) {
    var L = this.L, S = this.S, t = this.t, X = L.lx, Y = L.ly, RG = L.RG, i;
    var pulse = st.pulse;
    /* Blende öffnet beim Einsetzen */
    var open = 0.42 + 0.08 * Math.sin(t * 0.6);
    if (pulse >= 0) open += Math.sin(Math.min(1, pulse * 1.4) * Math.PI) * 0.42;
    var n = 7, rot = 0.3 + open * 1.1, a = RG * (0.12 + 0.72 * open), Rr = RG;
    c.save();
    c.beginPath(); c.arc(X, Y, Rr, 0, TAU); c.clip();
    var v = [], d = [];
    for (i = 0; i < n; i++) { var an = rot + i * TAU / n; v.push([X + Math.cos(an) * a, Y + Math.sin(an) * a]); }
    for (i = 0; i < n; i++) {
      var nx = v[(i + 1) % n][0] - v[i][0], ny = v[(i + 1) % n][1] - v[i][1], ln = Math.sqrt(nx * nx + ny * ny) || 1;
      d.push([nx / ln, ny / ln]);
    }
    c.fillStyle = '#0a0d17'; c.fillRect(X - Rr, Y - Rr, Rr * 2, Rr * 2);
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n, E = Rr * 2.4;
      c.beginPath();
      c.moveTo(v[i][0], v[i][1]);
      c.lineTo(v[i][0] - d[i][0] * E, v[i][1] - d[i][1] * E);
      c.lineTo(v[j][0] - d[j][0] * E, v[j][1] - d[j][1] * E);
      c.lineTo(v[j][0], v[j][1]); c.closePath();
      c.fillStyle = i % 2 ? '#121827' : '#0c111d'; c.fill();
      c.strokeStyle = 'rgba(150,170,220,.22)'; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(v[i][0], v[i][1]); c.lineTo(v[i][0] - d[i][0] * E, v[i][1] - d[i][1] * E); c.stroke();
    }
    /* Öffnung */
    c.beginPath();
    for (i = 0; i < n; i++) c[i ? 'lineTo' : 'moveTo'](v[i][0], v[i][1]);
    c.closePath();
    var og = c.createRadialGradient(X - a * 0.2, Y - a * 0.2, 0, X, Y, a * 1.1);
    og.addColorStop(0, '#2f56a8'); og.addColorStop(0.6, '#13285e'); og.addColorStop(1, '#081333');
    c.fillStyle = og; c.fill();
    c.strokeStyle = 'rgba(242,181,68,.35)'; c.lineWidth = 0.8; c.stroke();
    /* Sensor-Lichtpunkt */
    c.globalCompositeOperation = 'lighter';
    var sg = 0.6 + 0.4 * Math.sin(t * 2.1);
    if (pulse >= 0) sg += (1 - pulse) * 2;
    c.globalAlpha = Math.min(1, 0.35 * sg);
    c.drawImage(S.glow, X - a * 0.7, Y - a * 0.7, a * 1.4, a * 1.4);
    c.globalAlpha = 1;
    /* wandernder Glanz */
    var gx = X + Math.cos(t * 0.35) * RG * 0.5, gy = Y - RG * 0.45 + Math.sin(t * 0.35) * RG * 0.15;
    c.globalAlpha = 0.18;
    c.drawImage(S.wglow, gx - RG * 0.5, gy - RG * 0.5, RG, RG);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.restore();
    put(c, S.glass, X, Y);
    /* Einsetz-Puls */
    if (pulse >= 0 && pulse < 1) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(242,181,68,' + (1 - pulse).toFixed(3) + ')';
      c.lineWidth = 3 * (1 - pulse) + 0.5;
      c.beginPath(); c.arc(X, Y, L.R * (0.85 + pulse * 0.6), 0, TAU); c.stroke();
      c.globalAlpha = (1 - pulse) * 0.9;
      c.strokeStyle = '#ffe3a3'; c.lineWidth = L.R * 0.03;
      c.beginPath(); c.arc(X, Y, L.R * 0.85, 0, TAU); c.stroke();
      c.drawImage(S.glow, X - L.R * 1.2, Y - L.R * 1.2, L.R * 2.4, L.R * 2.4);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
  };

  KursAnim.prototype.drawCameraLive = function (c, st) {
    var L = this.L, S = this.S, t = this.t;
    /* AF-Licht blinkt */
    var on = (t % 2.4) < 0.18 || ((t % 2.4) > 0.32 && (t % 2.4) < 0.46);
    c.fillStyle = on ? '#ffd27a' : '#3a2a10';
    c.beginPath(); c.arc(L.ledX, L.ledY, L.cw * 0.012, 0, TAU); c.fill();
    if (on) { c.globalCompositeOperation = 'lighter'; c.drawImage(S.glow, L.ledX - 9, L.ledY - 9, 18, 18); c.globalCompositeOperation = 'source-over'; }
    /* Linse auf dem Sockel */
    if (st.onPedestal && L.discRestY) put(c, S.disc, L.xr, L.discRestY);
    /* Schweißnaht glüht */
    if (L.panelOk) {
      c.globalCompositeOperation = 'lighter';
      var gl = c.createLinearGradient(L.px0, 0, L.px1, 0);
      var p = (st.px - L.px0) / (L.px1 - L.px0);
      gl.addColorStop(0, 'rgba(242,181,68,0)');
      gl.addColorStop(clamp(p - 0.25, 0, 1), 'rgba(242,181,68,.05)');
      gl.addColorStop(clamp(p, 0, 1), 'rgba(255,220,150,.9)');
      gl.addColorStop(clamp(p + 0.04, 0, 1), 'rgba(242,181,68,0)');
      gl.addColorStop(1, 'rgba(242,181,68,0)');
      c.fillStyle = gl; c.fillRect(L.px0, L.seam - 0.6, L.px1 - L.px0, 2.2);
      c.globalCompositeOperation = 'source-over';
    }
  };

  KursAnim.prototype.platform = function (c, x, y, wdt, t) {
    var S = this.S;
    c.globalCompositeOperation = 'lighter';
    var fl = 0.7 + 0.3 * Math.sin(t * 31) * Math.sin(t * 17);
    c.globalAlpha = fl;
    c.drawImage(S.glow, x - wdt * 0.5, y - 2, wdt, wdt * 0.6);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#26314f'; rr(c, x - wdt / 2, y - 1, wdt, 5, 2.5); c.fill();
    c.fillStyle = '#d9dfea'; rr(c, x - wdt / 2, y - 1.5, wdt, 2, 1); c.fill();
    c.fillStyle = GOLD; c.fillRect(x - wdt / 2 + 3, y + 2.4, 2, 1); c.fillRect(x + wdt / 2 - 5, y + 2.4, 2, 1);
    c.fillStyle = '#ffe3a3'; oval(c, x, y + 4.5, wdt * 0.18, 1); c.fill();
  };

  KursAnim.prototype.drawScaffoldBots = function (c, st) {
    var L = this.L, S = this.S, t = this.t, self = this;
    /* Schweißer, unteres Deck */
    var wx = L.sx1 - 10 * this.bs;
    var h = this.bot(c, wx, L.d1, 0.9, {
      f: 1, la: 1.45 + Math.sin(t * 1.3) * 0.08, ra: -0.1, eye: 1,
      ant: Math.sin(t * 2) * 0.6,
      tool: function (c2, hh) { if (hh[0]) { c2.fillStyle = '#5b6274'; c2.fillRect(hh[0][0], hh[0][1] - 1, 4.6, 2); c2.fillStyle = '#9aa1b0'; c2.fillRect(hh[0][0] + 4, hh[0][1] - 0.6, 1.6, 1.2); } }
    });
    if (st.weld1on && st.weld1) {
      c.globalCompositeOperation = 'lighter';
      var fl = 0.6 + Math.random() * 0.6;
      c.globalAlpha = fl; c.drawImage(S.glow, st.weld1[0] - 14, st.weld1[1] - 14, 28, 28);
      c.globalAlpha = fl * 0.22; c.drawImage(S.glow, st.weld1[0] - 55, st.weld1[1] - 55, 110, 110);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#fff'; c.beginPath(); c.arc(st.weld1[0], st.weld1[1], 1.2, 0, TAU); c.fill();
    }
    /* Hämmerer, oberes Deck */
    var hm = st.hammer, ang;
    if (hm < 0.45) ang = lerp(1.4, 3.0, ease(hm / 0.45));
    else if (hm < 0.5) ang = lerp(3.0, 1.35, (hm - 0.45) / 0.05);
    else ang = 1.35 + Math.sin((hm - 0.5) * 30) * 0.05 * (1 - (hm - 0.5) * 2);
    this.bot(c, L.sx1 - 10 * this.bs, L.d2, 0.85, {
      f: 1, la: ang, ra: -0.25, hat: true, bob: hm > 0.5 && hm < 0.56 ? 0.6 : 0,
      tool: function (c2, hh) {
        var p = hh[0]; if (!p) return;
        c2.save(); c2.translate(p[0], p[1]); c2.rotate(-ang + Math.PI / 2 + Math.PI);
        c2.fillStyle = '#8a6a2a'; c2.fillRect(-0.6, -1, 1.2, 0);
        c2.fillStyle = '#c3cddd'; c2.fillRect(-0.6, -6, 1.2, 6);
        c2.fillStyle = GOLD; rr(c2, -2.6, -8, 5.2, 2.6, 0.6); c2.fill();
        c2.restore();
      }
    });
    if (hm > 0.48 && hm < 0.55) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 1 - (hm - 0.48) / 0.07;
      c.drawImage(S.glow, L.camL - 12, L.d2 - 13 * 0.85 * this.bs - 12, 24, 24);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if (!this._hitDone) { this.emit(L.camL + 1, L.d2 - 13 * 0.85 * this.bs, 7, -Math.PI * 0.62, L.d2, 1.6); this._hitDone = true; }
    } else this._hitDone = false;
    /* Kletterer an der Leiter */
    if (L.sw >= 56) {
      var cy = (t % 10), y, back = true, f = 0, la, ra, wp = null;
      var yb = L.CGY + 2, yt = L.d1;
      if (cy < 4) { y = lerp(yb, yt + 2, ease(cy / 4)); }
      else if (cy < 5.4) { y = yt; back = false; f = cy < 4.7 ? -1 : 1; }
      else if (cy < 8.4) { y = lerp(yt + 2, yb, ease((cy - 5.4) / 3)); }
      else { y = yb; back = false; f = 0; }
      var climbing = (cy < 4 || (cy > 5.4 && cy < 8.4));
      var ph = y * 0.5;
      if (climbing) { la = Math.PI - 0.5 + Math.sin(ph) * 0.35; ra = -Math.PI + 0.5 + Math.sin(ph) * 0.35; }
      else { la = 0.2; ra = -0.2; }
      this.bot(c, L.ladderX, y, 0.82, {
        f: f, back: climbing, la: la, ra: ra, legs: climbing ? [Math.sin(ph) * 1.4, -Math.sin(ph) * 1.4] : null,
        noShadow: climbing, ant: Math.sin(t * 3) * 0.8, smile: !climbing && cy > 8.4, ht: !climbing && cy < 5.4 ? Math.sin(t * 4) * 0.12 : 0
      });
    }
  };

  KursAnim.prototype.drawCrane = function (c, st) {
    var L = this.L, S = this.S, t = this.t;
    var tx = st.tx, ty = L.GY + 12;
    /* Seil von der Winde zur Säule und entlang der Schiene */
    c.strokeStyle = 'rgba(200,210,230,.5)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(L.wx, L.wy - 7); c.lineTo(L.gcx - 6, L.GY + 11); c.lineTo(tx + 6, L.GY + 11); c.stroke();
    /* Laufkatze */
    c.fillStyle = '#26314f'; rr(c, tx - 16, L.GY + 9, 32, 12, 2.5); c.fill();
    c.fillStyle = GOLD; c.fillRect(tx - 16, L.GY + 18.5, 32, 1.2);
    c.fillStyle = '#0d1326';
    c.beginPath(); c.arc(tx - 9, L.GY + 10, 2.6, 0, TAU); c.arc(tx + 9, L.GY + 10, 2.6, 0, TAU); c.fill();
    var lamp = (t % 1.2) < 0.6;
    c.fillStyle = lamp ? '#ffb347' : '#5a3a10'; c.beginPath(); c.arc(tx, L.GY + 14, 1.6, 0, TAU); c.fill();
    if (lamp) { c.globalCompositeOperation = 'lighter'; c.drawImage(S.glow, tx - 8, L.GY + 6, 16, 16); c.globalCompositeOperation = 'source-over'; }
    /* Seil zum Haken (pendelt) */
    var len = st.hy - ty, sw = this.reduced ? 0 : this.swing;
    var hx = tx + Math.sin(sw) * len, hy = ty + Math.cos(sw) * len;
    c.strokeStyle = 'rgba(220,228,240,.75)'; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(tx, ty + 8); c.lineTo(hx, hy); c.stroke();
    /* Haken-Block */
    c.save(); c.translate(hx, hy); c.rotate(-sw);
    c.fillStyle = '#2b3962'; rr(c, -4, -2, 8, 7, 1.5); c.fill();
    c.fillStyle = GOLD; c.fillRect(-4, 2.2, 8, 1);
    c.strokeStyle = GOLD; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(0, 5); c.lineTo(0, 7); c.arc(-1.6, 7.5, 1.6, 0, Math.PI * 0.9); c.stroke();
    /* Linsen-Element am Haken */
    if (st.carry) {
      var sc = 1 - ease(st.seatK) * 0.75, dr = L.dr;
      c.globalAlpha = 1 - ease(st.seatK);
      c.strokeStyle = 'rgba(220,228,240,.7)'; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(0, 8); c.lineTo(-dr * 0.7 * sc, 8 + dr * 0.35); c.moveTo(0, 8); c.lineTo(dr * 0.7 * sc, 8 + dr * 0.35); c.stroke();
      put(c, S.disc, 0, 4 + dr, sc);
      c.globalAlpha = 1;
    }
    c.restore();
    /* Kurbel der Winde – dreht mit der Seillänge */
    var ang = (st.hy - L.yTop) * 0.09;
    var px = L.wx + Math.cos(ang) * 6, py = L.wy + Math.sin(ang) * 6;
    c.strokeStyle = '#9aa1b0'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(L.wx, L.wy); c.lineTo(px, py); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(px, py, 1.6, 0, TAU); c.fill();
    c.fillStyle = '#c3cddd'; c.beginPath(); c.arc(L.wx, L.wy, 1.8, 0, TAU); c.fill();
    /* Kurbel-Roboter */
    var Sb = 0.95 * this.bs, bx = L.wx - 10.5 * Sb, by = L.CGY + 4;
    var sx = bx - 0.6 * Sb, sy = by - 15 * Sb;
    var dx = px - sx, dy = py - sy;
    var a = Math.atan2(dx, dy);
    var reach = Math.min(10, Math.sqrt(dx * dx + dy * dy) / Sb);
    var moving = (st.u > 0.05 && st.u < 0.2) || (st.u > 0.38 && st.u < 0.52) || (st.u > 0.62 && st.u < 0.74) || st.u > 0.88;
    this.bot(c, bx, by, 0.95, {
      f: 1, ra: a, la: a - 0.15, armLen: reach, bob: moving ? Math.sin(ang) * 0.6 : 0,
      ht: moving ? 0 : -0.25, hat: true, ant: Math.sin(t * 2.4) * 0.8
    });
  };

  /* Läufer mit Linse, der stolpert */
  var LAP = 17;
  KursAnim.prototype.drawFloorBots = function (c, st) {
    var L = this.L, S = this.S, t = this.t, w = L.w, self = this;

    /* ferne Mini-Arbeiter am hinteren Boden (Anzahl nach Breite) */
    var nBack = Math.max(1, Math.floor(w / 380));
    for (var b = 0; b < nBack; b++) {
      var dir = b % 2 ? -1 : 1, spd = 11 + b * 3, span = w + 60;
      var xx = ((t * spd + b * 237) % span) - 30; if (dir < 0) xx = w - xx;
      this.bot(c, xx, L.FY + 10, 0.55, { f: dir, wp: t * 7 + b, bob: -Math.abs(Math.sin(t * 7 + b)) * 0.6, la: -0.3 * dir + Math.sin(t * 7) * 0.3, ra: 0.2 * dir - Math.sin(t * 7) * 0.3 });
    }

    /* Kistenschieber (hintere Reihe), mit Mitfahrer */
    var py = L.CGY + 14, span2 = w + 160;
    var cxp = w + 60 - ((t * 21 + w * 0.6) % span2);
    put(c, S.crateB, cxp, py);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(cxp - 15, py, 30, 1.5);
    this.bot(c, cxp + 20, py, 0.92, {
      f: -1, wp: t * 6, tilt: -0.22, la: -1.45, ra: -1.25, bob: -Math.abs(Math.sin(t * 6)) * 0.5,
      ant: Math.sin(t * 6) * 1.2
    });
    var look = Math.sin(t * 0.7);
    this.bot(c, cxp + 2, py - 21, 0.8, {
      f: look > 0.3 ? 1 : (look < -0.3 ? -1 : 0), sit: true, kick: t * 5, noShadow: true,
      la: 0.5, ra: -0.5 - (look < -0.3 ? Math.max(0, Math.sin(t * 9)) * 2.2 : 0), smile: look < -0.3, ant: Math.sin(t * 5) * 1
    });

    /* Lader: bringt neue Linse zum Sockel */
    var u = st.u, lx, f = -1, carry = false, wp = null, la = 0.2, ra = -0.2, smile = false;
    var from = w + 24, to = L.xr + 15;
    if (u > 0.22 && u < 0.5) { lx = lerp(from, to, seg(u, 0.22, 0.5)); carry = true; wp = t * 8; la = -1.15; ra = -1.15; }
    else if (u >= 0.5 && u < 0.62) {
      lx = to; carry = u < 0.6; var lift = seg(u, 0.5, 0.6);
      la = -1.15 - lift * 0.6; ra = la; f = -1;
    }
    else if (u >= 0.62 && u < 0.7) { lx = to; f = 0; smile = true; ra = Math.PI - 0.95 + Math.sin(t * 16) * 0.4; la = 0.2; }
    else if (u >= 0.7 && u < 0.9) { lx = lerp(to, from, seg(u, 0.7, 0.9)); f = 1; wp = t * 8; la = 0.4 * Math.sin(t * 8); ra = -la; }
    if (lx != null) {
      var lift2 = (u >= 0.5 && u < 0.6) ? seg(u, 0.5, 0.6) : 0;
      this.bot(c, lx, L.py + 2, 0.95, {
        f: f, wp: wp, la: la, ra: ra, smile: smile, bob: wp != null ? -Math.abs(Math.sin(wp)) * 0.8 : 0,
        ant: Math.sin(t * 5) * 1,
        item: carry ? function (c2) { put(c2, S.disc, -9 - lift2 * 3, -13 - lift2 * 7, 0.3); } : null
      });
    }

    /* Stolperer */
    this.drawStumbler(c);
  };

  KursAnim.prototype.drawStumbler = function (c) {
    var L = this.L, S = this.S, t = this.t, w = L.w, self = this;
    var y = L.CGY + 34, lt = t % LAP, sp = (w + 80) / (LAP - 4.2);
    var xT = w * 0.36;                      /* hier stolpert er */
    var tT = (xT + 40) / sp;                /* Zeitpunkt des Stolperns */
    var x, o = { f: 1, ant: 0 }, discX = null, discRot = 0, discY = y - 11;
    var dr = 0.3;                           /* Maßstab der kleinen Linse */
    var rad = L.dr * dr;
    if (lt < tT) {
      x = -40 + lt * sp; o.wp = lt * 9; o.bob = -Math.abs(Math.sin(o.wp)) * 0.8;
      o.la = 1.15; o.ra = 1.15; o.item = function (c2) { put(c2, S.disc, 8, -12.5, dr / self.bs); };
      o.ant = Math.sin(lt * 9) * 1.2;
      /* fast gestolpert-Wackler kurz vorher */
    } else {
      var k = lt - tT; x = xT;
      var rollD = 80;                       /* Strecke, die die Linse rollt */
      if (k < 0.35) {                       /* Stolpern */
        var q = ease(k / 0.35);
        o.tilt = q * 1.25; o.fall = true; o.la = 1.15 + q * 1.7; o.ra = 1.15 + q * 2.1; o.legs = [-q * 3, q * 2]; o.ant = -q * 3;
        discX = x + (8 + q * 16) * self.bs; discY = y - 12.5 * self.bs + q * 10; discRot = q * 2;
      } else if (k < 1.25) {                /* liegt platt */
        var q2 = (k - 0.35) / 0.9;
        o.tilt = 1.42 - Math.sin(q2 * Math.PI) * 0.04; o.fall = true; o.la = 2.75; o.ra = 2.95 + Math.sin(k * 14) * 0.2; o.legs = [-3, 2 + Math.sin(k * 10) * 1.5]; o.ant = -2.5 + Math.sin(k * 9) * 0.5;
        o.noShadow = false; o.blink = true;
        if (!this._puffed) { this._puffed = true; this.puffs.push({ x: x + 16, y: y, l: 0 }); this.puffs.push({ x: x + 6, y: y, l: 0.08 }); }
      } else if (k < 1.75) {                /* rappelt sich auf */
        var q3 = ease((k - 1.25) / 0.5);
        o.tilt = 1.42 * (1 - q3); o.fall = true; o.la = lerp(2.75, 0.3, q3); o.ra = lerp(2.95, -0.3, q3);
        o.blink = true;
      } else if (k < 2.35) {                /* schüttelt den Kopf, Sternchen */
        o.ht = Math.sin((k - 1.75) * 30) * 0.22; o.la = 0.2; o.ra = -0.2; o.f = 0;
        o.stars = true;
      } else if (k < 3.6) {                 /* rennt hinterher */
        var q4 = (k - 2.35) / 1.25;
        x = xT + q4 * rollD; o.wp = k * 15; o.bob = -Math.abs(Math.sin(o.wp)) * 1.2; o.tilt = 0.18;
        o.la = 0.6 + Math.sin(k * 15) * 0.8; o.ra = 0.6 - Math.sin(k * 15) * 0.8;
      } else if (k < 4.2) {                 /* hebt auf, stolz */
        x = xT + rollD; var q5 = seg(k, 3.6, 3.9);
        o.la = lerp(0.5, 1.15, q5); o.ra = o.la; o.smile = k > 3.85; o.tilt = (1 - q5) * 0.35;
        o.item = function (c2) { put(c2, S.disc, 8, lerp(-4, -12.5, q5), dr / self.bs); };
      } else {
        x = xT + rollD + (k - 4.2) * sp; o.wp = k * 9; o.bob = -Math.abs(Math.sin(o.wp)) * 0.8;
        o.la = 1.15; o.ra = 1.15; o.item = function (c2) { put(c2, S.disc, 8, -12.5, dr / self.bs); }; o.smile = true;
      }
      if (k >= 0.35 && k < 3.6) {
        /* Linse rollt davon und wackelt aus */
        var rk = k - 0.35;
        var dist = rollD * (1 - Math.exp(-rk * 1.8)) / (1 - Math.exp(-3.25 * 1.8));
        discX = xT + 24 * self.bs + Math.min(dist, rollD - 6);
        discRot = 2 + dist / rad;
        discY = y - rad;
        var wob = Math.exp(-rk * 2) * Math.sin(rk * 12) * 0.15;
        discRot += wob;
      }
    }
    if (x > w + 40) return;
    this.bot(c, x, y, 1, o);
    if (o.stars) {
      for (var i = 0; i < 3; i++) {
        var a = t * 5 + i * TAU / 3, sx = x + Math.cos(a) * 8, sy = y - 37 + Math.sin(a) * 2.5;
        this.star4(c, sx, sy, 2.4, 1);
      }
    }
    if (discX != null) {
      c.save(); c.translate(discX, discY); c.rotate(discRot);
      c.fillStyle = 'rgba(0,0,0,.4)'; oval(c, 0, rad, rad, 1.4); c.fill();
      put(c, S.disc, 0, 0, dr); c.restore();
    }
    for (var p = 0; p < this.puffs.length; p++) {
      var pf = this.puffs[p], ql = pf.l / 0.7;
      c.fillStyle = 'rgba(170,185,215,' + (0.45 * (1 - ql)).toFixed(3) + ')';
      for (var j = -1; j <= 1; j++) { c.beginPath(); c.arc(pf.x + j * (4 + ql * 8), pf.y - 2 - ql * 4, 2 + ql * 3, 0, TAU); c.fill(); }
    }
    if (lt < 0.2) this._puffed = false;
  };

  KursAnim.prototype.star4 = function (c, x, y, r, a) {
    c.globalAlpha = a;
    c.fillStyle = '#ffe3a3';
    c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
    c.globalAlpha = 1;
  };

  KursAnim.prototype.drawConveyor = function (c, st) {
    var L = this.L, S = this.S, t = this.t, w = L.w, y = L.CY, i;
    var spd = 26, off = (t * spd) % 12;
    /* Prüfer hinter dem Band */
    var chkX = L.narrow ? w * 0.7 : w * 0.64, scanning = false;
    var spacing = 74, n = Math.ceil((w + 80) / spacing) + 1;
    var items = [];
    for (i = 0; i < n; i++) {
      var ix = ((i * spacing + t * spd) % (n * spacing)) - 40;
      var idx = (i + Math.floor((t * spd) / (n * spacing)) * 3) % 4;
      items.push([ix, i % 4]);
      if (Math.abs(ix - chkX) < 7) scanning = true;
    }
    if (!L.narrow || w > 400) {
      this.bot(c, chkX, y + 4, 0.92, {
        f: 0, la: 0.25, ra: scanning ? -1.9 : -0.3, eye: scanning ? 1.6 : 1,
        ht: Math.sin(t * 1.4) * 0.06, ant: Math.sin(t * 2) * 0.7, smile: scanning,
        tool: function (c2, h) {
          var p = h[1]; if (!p) return;
          c2.fillStyle = '#2b3962'; rr(c2, p[0] - 1, p[1] - 3, 4, 5, 1); c2.fill();
          c2.fillStyle = scanning ? GOLD : '#6b5420'; c2.fillRect(p[0] - 0.5, p[1] + 1.4, 3, 0.8);
        }
      });
    }
    this.drawConveyorFrame(c);
    /* Band */
    c.fillStyle = '#0b1020'; c.fillRect(-10, y, w + 20, 5.5);
    c.strokeStyle = 'rgba(130,150,200,.28)'; c.lineWidth = 0.8; c.beginPath();
    for (var x = -12 + off; x < w + 10; x += 12) { c.moveTo(x, y + 0.6); c.lineTo(x + 3, y + 5); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-10, y, w + 20, 0.7);
    /* Rollen */
    for (x = 10; x < w; x += 30) {
      c.fillStyle = '#0d1326'; c.beginPath(); c.arc(x, y + 10.5, 3.6, 0, TAU); c.fill();
      var ra = t * spd / 3.6;
      c.strokeStyle = '#6f84b8'; c.lineWidth = 0.8; c.beginPath();
      c.moveTo(x - Math.cos(ra) * 3, y + 10.5 - Math.sin(ra) * 3); c.lineTo(x + Math.cos(ra) * 3, y + 10.5 + Math.sin(ra) * 3); c.stroke();
    }
    /* Waren: RAW-Kisten, Linsen, Filmdosen */
    for (i = 0; i < items.length; i++) {
      var ix2 = items[i][0], kind = items[i][1];
      if (kind === 0 || kind === 2) put(c, S.crateS, ix2, y);
      else if (kind === 1) put(c, S.disc, ix2, y - L.dr * 0.24 - 0.5, 0.24);
      else {
        /* Filmdose */
        c.fillStyle = '#20283f'; rr(c, ix2 - 4.5, y - 12, 9, 12, 1.5); c.fill();
        c.fillStyle = GOLD; c.fillRect(ix2 - 4.5, y - 9, 9, 5);
        c.fillStyle = '#9aa1b0'; c.fillRect(ix2 - 2, y - 14, 4, 2);
        c.fillStyle = '#20283f'; c.fillRect(ix2 + 4.5, y - 7, 3, 4);
      }
    }
    /* Scan-Strahl */
    if (scanning) {
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = 'rgba(242,181,68,.25)';
      c.beginPath(); c.moveTo(chkX + 5, y - 17); c.lineTo(chkX - 6, y); c.lineTo(chkX + 10, y); c.closePath(); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
  };

  KursAnim.prototype.drawSparks = function (c) {
    var sp = this.sparks;
    if (!sp.length) return;
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    for (var i = 0; i < sp.length; i++) {
      var p = sp[i], q = p.l / p.m;
      var px = p.px == null ? p.x : p.px, py = p.py == null ? p.y : p.py;
      c.strokeStyle = q < 0.3 ? 'rgba(255,245,215,' + (1 - q).toFixed(2) + ')' : 'rgba(242,181,68,' + (1 - q).toFixed(2) + ')';
      c.lineWidth = 1.1 - q * 0.6;
      c.beginPath(); c.moveTo(px - (p.x - px) * 0.8, py - (p.y - py) * 0.8); c.lineTo(p.x, p.y); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  };

  /* Vordergrund: Winker, Polierer, Schweißer am Paneel, Drohne, Vorarbeiter */
  KursAnim.prototype.drawFront = function (c, st) {
    var L = this.L, S = this.S, t = this.t, w = L.w, self = this;

    /* Vorarbeiter oben auf der Kamera */
    var fx = L.camL + L.cw * 0.3, dirig = st.u > 0.36 && st.u < 0.62;
    this.bot(c, fx, L.camT + 0.5, 0.85, {
      f: dirig ? 1 : (Math.sin(t * 0.8) > 0 ? 1 : -1), hat: true,
      ra: -0.2, la: dirig ? 2.3 + Math.sin(t * 6) * 0.5 : 0.9 * (Math.sin(t * 0.8) > 0 ? 1 : -1),
      smile: st.pulse >= 0 && st.pulse < 0.6, ant: Math.sin(t * 3) * 0.8,
      tool: function (c2, h) {
        if (dirig || !h[0]) return;
        c2.fillStyle = '#d9dfea'; c2.fillRect(h[0][0] - 1, h[0][1] - 5, 5, 6.5);
        c2.fillStyle = GOLD; c2.fillRect(h[0][0] + 0.2, h[0][1] - 5.6, 2.6, 1.2);
        c2.fillStyle = '#7d8aa8'; c2.fillRect(h[0][0], h[0][1] - 3, 3, 0.5); c2.fillRect(h[0][0], h[0][1] - 1.6, 3, 0.5);
      }
    });

    /* Polierer auf Schwebeplattform vor dem Objektiv */
    var plx = L.lx - L.R * 0.62, ply = L.ly + L.R * 0.78 + Math.sin(t * 1.6) * 2;
    var ph = t * 4.2;
    var hand = this.bot(c, plx, ply, 0.8, {
      back: true, f: 0, hover: false, noShadow: true,
      ra: Math.PI - 0.55 + Math.cos(ph) * 0.35, la: 0.3, armLen: 8 + Math.sin(ph) * 1.2, ant: Math.sin(t * 2) * 0.6,
      tool: function (c2, h) {
        var p = h[1]; if (!p) return;
        c2.fillStyle = '#f4f6fb'; c2.save(); c2.translate(p[0], p[1] - 1); c2.rotate(Math.sin(ph) * 0.4);
        rr(c2, -2.6, -2.2, 5.2, 4.4, 1.2); c2.fill(); c2.restore();
      }
    });
    this.platform(c, plx, ply + 0.5, 22 * this.bs * 0.8, t);
    if (Math.sin(ph * 0.5) > 0.96) this.star4(c, plx + 6 + Math.cos(ph) * 3, ply - 26, 3.2, 0.9);

    /* Schweißer am Paneel */
    if (L.panelOk) {
      var Sw = 0.78 * this.bs, bob2 = Math.sin(t * 1.3) * 0.25;
      var sx = st.px - 14.2 * Sw, sy = L.seam + 25.7 * Sw + bob2;
      this.bot(c, sx, sy, 0.78, {
        back: true, noShadow: true, la: 0.3 + Math.sin(t * 0.9) * 0.1, ra: Math.PI - 0.7, armLen: 8, ant: Math.sin(t * 2.6) * 0.7,
        tool: function (c2, h) {
          var p = h[1]; if (!p) return;
          c2.save(); c2.translate(p[0], p[1]); c2.rotate(Math.atan2(-0.765, 0.644));
          c2.fillStyle = '#5b6274'; c2.fillRect(-0.5, -1.1, 6, 2.2); c2.fillStyle = '#9aa1b0'; c2.fillRect(5, -0.7, 1.4, 1.4);
          c2.restore();
        }
      });
      this.platform(c, sx, sy + 0.5, 20 * this.bs * 0.8, t + 1);
      if (st.weld2on) {
        sx = st.px;
        c.globalCompositeOperation = 'lighter';
        var fl = 0.6 + Math.random() * 0.6;
        c.globalAlpha = fl; c.drawImage(S.glow, sx - 10, L.seam - 10, 20, 20);
        c.globalAlpha = fl * 0.2; c.drawImage(S.glow, sx - 50, L.seam - 50, 100, 100);
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
    }

    /* Schwebe-Schlitten mit Fracht quer durchs Bild */
    var SL = 26, sq = (t % SL) / SL, slx = lerp(w + 90, -90, sq);
    var sly = (L.narrow ? L.camT - 40 : L.camT - 34) + Math.sin(t * 1.1) * 3;
    var slw = 70;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 23);
    c.drawImage(S.glow, slx - slw * 0.45 - 9, sly + 2, 18, 18); c.drawImage(S.glow, slx + slw * 0.45 - 9, sly + 2, 18, 18);
    c.globalAlpha = 0.25; c.drawImage(S.glow, slx - slw * 0.7, sly - 10, slw * 1.4, 40);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    put(c, S.crateB, slx - 6, sly - 1);
    put(c, S.crateS, slx + 16, sly - 1);
    this.bot(c, slx - slw * 0.36, sly, 0.72, { f: -1, la: -0.4, ra: Math.sin(t * 1.7) > 0.6 ? -2.6 + Math.sin(t * 14) * 0.3 : 0.3, ant: Math.sin(t * 3) * 1, noShadow: true, hat: true });
    this.bot(c, slx + slw * 0.38, sly - 13, 0.62, { f: -1, sit: true, kick: t * 4, la: 0.4, ra: -0.4, noShadow: true, ant: Math.sin(t * 2.5) * 1, blink: (t % 4.3) < 0.15 });
    c.fillStyle = '#26314f'; rr(c, slx - slw / 2, sly - 1, slw, 6, 3); c.fill();
    c.fillStyle = '#d9dfea'; rr(c, slx - slw / 2, sly - 1.6, slw, 2.2, 1.1); c.fill();
    c.fillStyle = GOLD; c.fillRect(slx - slw / 2 + 6, sly + 2.6, slw - 12, 0.9);
    c.fillStyle = '#ffe3a3'; oval(c, slx - slw * 0.45, sly + 5.6, 4, 1.2); c.fill(); oval(c, slx + slw * 0.45, sly + 5.6, 4, 1.2); c.fill();

    /* Foto-Drohne mit Blitz */
    var dx = (L.narrow ? w * 0.3 : L.camL - 70) + Math.sin(t * 0.45) * 26;
    var dy = (L.narrow ? L.camT - 90 : L.camT - 10) + Math.sin(t * 0.9) * 8;
    var face = L.lx > dx ? 1 : -1;
    var fl2 = (t % 6.5);
    var dh = this.bot(c, dx, dy, 0.8, {
      f: face, hover: true, la: 1.5 * face, ra: 1.2 * face, ant: Math.sin(t * 3) * 1,
      smile: fl2 > 0.2 && fl2 < 1, blink: fl2 < 0.2,
      tool: function (c2, h) {
        var p = h[0] || h[1]; if (!p) return;
        c2.fillStyle = '#1b1f2a'; rr(c2, p[0] - 1, p[1] - 4, 7, 5, 1); c2.fill();
        c2.fillStyle = '#5b6274'; c2.fillRect(p[0] + 1, p[1] - 5.2, 2.2, 1.2);
        c2.fillStyle = '#0b1430'; c2.beginPath(); c2.arc(p[0] + 2.6, p[1] - 1.5, 1.6, 0, TAU); c2.fill();
        c2.strokeStyle = GOLD; c2.lineWidth = 0.5; c2.stroke();
      }
    });
    if (fl2 < 0.35) {
      var hp = dh[0] || dh[1] || [dx, dy - 15], fq = fl2 / 0.35, fxx = hp[0] + face * 3, fyy = hp[1] - 2;
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 1 - fq;
      c.drawImage(S.wglow, fxx - 40, fyy - 40, 80, 80);
      c.strokeStyle = '#ffffff'; c.lineWidth = 1;
      c.beginPath();
      for (var i = 0; i < 8; i++) { var a = i / 8 * TAU; c.moveTo(fxx + Math.cos(a) * 5, fyy + Math.sin(a) * 5); c.lineTo(fxx + Math.cos(a) * (10 + fq * 14), fyy + Math.sin(a) * (10 + fq * 14)); }
      c.stroke();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }

    /* Winker im Vordergrund auf einer Kiste */
    var wx = L.narrow ? 46 : Math.max(70, w * 0.09), wy = 594;
    put(c, S.crateW, wx, wy + 1, 1.15);
    var wt = t % 9, wf = 1, wra = -0.2, wla = 0.2, sm = false, jump = 0, ht = Math.sin(t * 1.6) * 0.06;
    if (wt > 4.6 && wt < 8.2) {
      wf = 0; sm = wt > 4.9;
      wra = Math.PI - 0.7 + Math.sin((wt - 4.6) * 13) * 0.38;
      jump = wt < 5.1 ? Math.sin((wt - 4.6) / 0.5 * Math.PI) * 4 : 0;
      ht = Math.sin((wt - 4.6) * 6.5) * 0.1;
    } else { wla = 0.25; wra = -0.15; }
    this.bot(c, wx, wy - 23 - jump, 1.25, {
      f: wf, la: wla, ra: wra, armLen: wf === 0 ? 8.4 : 7, smile: sm, ht: ht, ant: Math.sin(t * 2.2) * 1.2, noShadow: jump > 0.5,
      blink: !sm && (t % 3.7) < 0.12
    });
  };

  /* Standbild für reduced motion bzw. vor dem Start */
  KursAnim.prototype.drawStill = function () {
    if (!this.stat) return;
    var keep = this.t;
    this.t = this.reduced ? 5.7 : (this.t || 5.7);
    if (this.reduced) {
      /* Funken vorsimulieren, damit das Standbild lebendig wirkt */
      this.sparks = [];
      var t0 = this.t - 0.9;
      for (var tt = t0; tt < this.t; tt += 1 / 60) { this.t = tt; this.step(1 / 60); }
      this.t = 5.7;
    }
    this.draw();
    if (!this.reduced) this.t = keep;
  };

  /* ---------- Start ---------- */
  function mount(el) {
    if (!el || el.__kuAnim) return el && el.__kuAnim;
    if (!el.getContext && !document.createElement('canvas').getContext) return null;
    el.__kuAnim = new KursAnim(el);
    return el.__kuAnim;
  }
  window.KursAnim = { mount: mount };
  function auto() { var el = document.getElementById('kuAnim'); if (el) mount(el); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto);
  else auto();
})();
