/*
 * Kurse – Zeichentrick-Animation „Die Werft“ (Version 2: echter Aufbau)
 * Kleine weiße Helfer-Roboter bauen in einer Raumwerft Schritt für Schritt eine Kamera:
 * Gerüst → Fundament → Rückwand → Chassis → Platine → Sensor → Akku/Karte → Verschluss →
 * Bajonett → Frontschale → Griff → Röntgen → Top-Plate → Sucher → Objektiv → Abbau → Boot, Foto, Jubel → Reset.
 * Canvas 2D, ES5, keine externen Ressourcen.
 * Einbau: <div id="kuAnim" class="ku-anim"></div> + dieses Script (startet selbst) oder KursAnim.mount(el).
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var GOLD = '#f2b544';
  var WORLD_H = 600;
  var SCRIPT_T = 63;        /* Länge des Drehbuchs in Drehbuch-Sekunden */
  var RATE = 1.09;          /* Drehbuch-Sekunden pro echter Sekunde → Schleife ≈ 58 s */
  var BELT = 34;            /* Förderband-Geschwindigkeit */
  var STILL_S = 60.3;       /* Standbild (reduced motion): fertige Kamera, Jubel */

  /* ---------- kleine Helfer ---------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(u, a, b) { return clamp((u - a) / (b - a), 0, 1); }
  function ease(t) { return t * t * (3 - 2 * t); }
  function easeIO(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutBack(t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function makeRnd(seed) {
    var s = (seed % 2147483647) || 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }
  function ellPath(c, x, y, rx, ry) {
    if (c.ellipse) c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, TAU);
    else { c.save(); c.translate(x, y); c.scale(Math.max(0.01, rx), Math.max(0.01, ry)); c.arc(0, 0, 1, 0, TAU); c.restore(); }
  }
  function oval(c, x, y, rx, ry) { c.beginPath(); ellPath(c, x, y, rx, ry); }
  function newCanvas(w, h) {
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h));
    return cv;
  }
  /* Sprite in Welt-Einheiten: Ursprung x0/y0, Größe w/h, Auflösung px pro Einheit */
  function sprite(x0, y0, w, h, px, fn) {
    var cv = newCanvas(w * px, h * px), c = cv.getContext('2d');
    c.scale(px, px); c.translate(-x0, -y0); fn(c);
    return { cv: cv, x: x0, y: y0, w: w, h: h };
  }
  function put(c, s, dx, dy, sc) {
    sc = sc || 1;
    c.drawImage(s.cv, dx + s.x * sc, dy + s.y * sc, s.w * sc, s.h * sc);
  }
  function hazard(c, x, y, w, h) {
    c.save(); rr(c, x, y, w, h, 1.5); c.clip();
    c.fillStyle = '#121212'; c.fillRect(x, y, w, h);
    c.fillStyle = GOLD;
    for (var i = -h; i < w + h; i += 7) {
      c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + 3.5, y + h); c.lineTo(x + i + 3.5 + h, y); c.lineTo(x + i + h, y); c.closePath(); c.fill();
    }
    c.restore();
  }

  /* ================================================================ */
  function KursAnim(root) {
    this.root = root;
    this.cv = document.createElement('canvas');
    this.cv.className = 'ku-anim-cv';
    this.cv.setAttribute('aria-hidden', 'true');
    root.appendChild(this.cv);
    this.ctx = this.cv.getContext('2d');
    this.t = 0; this.last = 0; this.raf = 0; this.prevS = -1;
    this.inView = false; this.W = 0; this.H = 0;
    this.sparks = []; this.puffs = []; this.rings = []; this.confetti = [];
    this.bakedSig = null; this.cheer = 0;
    this.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var self = this;
    this._loop = function (ts) { self.frame(ts); };
    this.bind();
    this.resize();
  }

  KursAnim.prototype.bind = function () {
    var self = this;
    var check = function () { self.resize(); self.update(); };
    if (window.ResizeObserver) { this.ro = new ResizeObserver(check); this.ro.observe(this.root); }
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
  /* Drehbuch-Zeit */
  KursAnim.prototype.S = function () { return (this.t * RATE) % SCRIPT_T; };

  /* ---------- Layout ---------- */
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
    this.buildBg();
    this.buildParts();
    this.buildXray();
    this.cache = this.cache || document.createElement('canvas');
    this.cache.width = this.cv.width; this.cache.height = this.cv.height;
    this.bakedSig = null;
    if (this.reduced || !this.raf) this.drawStill();
  };

  KursAnim.prototype.layout = function () {
    var w = WORLD_H * this.W / this.H, L = {};
    L.w = w; L.narrow = w < 720;
    L.FY = 452; L.CGY = 486; L.CY = 548; L.GY = 62;
    L.lane = L.CGY + 22;        /* Lauflinie der Träger */
    L.slane = L.CGY + 40;       /* Lauflinie des Stolperers */
    L.cw = L.narrow ? Math.min(w * 0.74, 420) : Math.min(w * 0.46, 520);
    L.ch = L.cw * 0.56;
    L.cx = L.narrow ? w * 0.5 + 8 : w * 0.5 + 10;
    L.camB = L.CGY - 16; L.camT = L.camB - L.ch;
    L.camL = L.cx - L.cw / 2; L.camR = L.cx + L.cw / 2;
    L.R = L.ch * 0.43;
    L.lx = L.cx + L.cw * 0.04; L.ly = L.camT + L.ch * 0.54;
    L.RG = L.R * 0.7;
    L.hump = L.cw * 0.1;
    L.sx1 = L.camL - 4; L.sw = clamp(L.camL - 18, 44, 100); L.sx0 = L.sx1 - L.sw;
    L.d1 = L.camB - L.ch * 0.36; L.d2 = L.camB - L.ch * 0.72;
    L.stop = L.d2 - 20; L.sbot = L.CGY + 4;
    L.ladderX = L.sx0 + 9;
    L.gcx = w - (L.narrow ? 20 : 34);
    L.yTop = L.GY + 30;
    L.ledX = L.camL + L.cw * 0.21; L.ledY = L.camT + L.ch * 0.13;
    this.bs = L.narrow ? 1.2 : 1.42;
    this.L = L;
  };

  /* ---------- Sprites für Roboter & Effekte ---------- */
  KursAnim.prototype.buildSprites = function () {
    var px = this.k * 2.4, S = {};
    var mk = function (stops) {
      var cv = newCanvas(64, 64), c = cv.getContext('2d');
      var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
      c.fillStyle = g; c.fillRect(0, 0, 64, 64); return cv;
    };
    S.glow = mk([[0, 'rgba(255,232,170,1)'], [0.18, 'rgba(242,181,68,.7)'], [0.5, 'rgba(242,150,40,.18)'], [1, 'rgba(242,150,40,0)']]);
    S.wglow = mk([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(210,225,255,.55)'], [1, 'rgba(160,190,255,0)']]);
    S.cglow = mk([[0, 'rgba(200,250,255,1)'], [0.25, 'rgba(90,200,255,.5)'], [1, 'rgba(60,160,255,0)']]);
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
      c.strokeStyle = 'rgba(242,181,68,.45)'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(0.8, -12, 6.6, -0.2, 1.25); c.stroke();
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
    var dr = 12;
    S.disc = sprite(-dr - 1, -dr - 1, dr * 2 + 2, dr * 2 + 2, this.k * 2, function (c) {
      c.beginPath(); c.arc(0, 0, dr, 0, TAU);
      var g = c.createLinearGradient(-dr, -dr, dr, dr);
      g.addColorStop(0, '#ffe3a3'); g.addColorStop(0.5, '#c98a1c'); g.addColorStop(1, '#7a5212');
      c.fillStyle = g; c.fill();
      c.beginPath(); c.arc(0, 0, dr * 0.84, 0, TAU);
      var g2 = c.createRadialGradient(-dr * 0.3, -dr * 0.3, 1, 0, 0, dr);
      g2.addColorStop(0, '#5f86d6'); g2.addColorStop(0.45, '#1d3a7a'); g2.addColorStop(1, '#081430');
      c.fillStyle = g2; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = dr * 0.09; c.lineCap = 'round';
      c.beginPath(); c.arc(0, 0, dr * 0.62, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
    });
    S.discR = dr;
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
    S.crateS = crate(17, 12, 5.2);
    S.crateW = crate(32, 20, 8.4);
    this.SP = S;
  };

  /* ---------- Hintergrund: Himmel, Station, Boden, Kranschiene, Bauplan ---------- */
  KursAnim.prototype.buildBg = function () {
    var L = this.L, w = L.w, k = this.k, S = this.SP;
    var cv = this.bg || document.createElement('canvas');
    cv.width = this.cv.width; cv.height = this.cv.height;
    var c = cv.getContext('2d');
    c.setTransform(k, 0, 0, k, 0, 0);
    var r = makeRnd(20261225), i, x, y, s;
    var g = c.createLinearGradient(0, 0, 0, L.FY);
    g.addColorStop(0, '#010208'); g.addColorStop(0.5, '#050b1f'); g.addColorStop(1, '#0d1a3c');
    c.fillStyle = g; c.fillRect(0, 0, w, WORLD_H);
    var neb = function (nx, ny, rad, col) {
      var ng = c.createRadialGradient(nx, ny, 0, nx, ny, rad);
      ng.addColorStop(0, col); ng.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = ng; c.fillRect(nx - rad, ny - rad, rad * 2, rad * 2);
    };
    neb(w * 0.22, 140, 260, 'rgba(40,70,160,.20)');
    neb(w * 0.78, 90, 220, 'rgba(90,60,160,.13)');
    neb(L.cx, L.camT + 60, 340, 'rgba(242,181,68,.06)');
    for (i = 0; i < w * 1.3; i++) {
      var tt = r(); x = tt * w; y = 40 + tt * 260 + (r() - 0.5) * 120 * (0.6 + r());
      c.fillStyle = 'rgba(200,215,255,' + (0.08 + r() * 0.28).toFixed(2) + ')';
      c.fillRect(x, y, 0.7, 0.7);
    }
    this.tw = [];
    for (i = 0; i < w * 0.42; i++) {
      x = r() * w; y = r() * (L.FY - 40); s = r();
      var a = 0.25 + r() * 0.7;
      c.fillStyle = s > 0.92 ? 'rgba(255,226,160,' + a + ')' : 'rgba(235,240,255,' + a + ')';
      c.beginPath(); c.arc(x, y, 0.4 + s * s * 1.3, 0, TAU); c.fill();
      var free = (y < L.camT - L.hump - 14 || x < L.sx0 - 8 || x > L.camR + 30) && y < 360 && !(y > L.GY - 12 && y < L.GY + 14);
      if (s > 0.55 && free && this.tw.length < (L.narrow ? 22 : 44)) this.tw.push([x, y, r() * TAU, 1 + r() * 2.5, 0.8 + s]);
    }
    /* Planet */
    var plx = L.narrow ? w * 0.2 : w * 0.11, ply = L.narrow ? 160 : 168, plr = L.narrow ? 32 : 44;
    neb(plx, ply, plr * 2.4, 'rgba(242,181,68,.10)');
    c.beginPath(); c.arc(plx, ply, plr, 0, TAU);
    var pg = c.createRadialGradient(plx + plr * 0.5, ply - plr * 0.4, plr * 0.1, plx, ply, plr);
    pg.addColorStop(0, '#2a3a6a'); pg.addColorStop(0.6, '#0e1735'); pg.addColorStop(1, '#060a18');
    c.fillStyle = pg; c.fill();
    c.save(); c.beginPath(); c.arc(plx, ply, plr, 0, TAU); c.clip();
    c.strokeStyle = 'rgba(120,150,220,.12)'; c.lineWidth = 3;
    for (i = -3; i <= 3; i++) { oval(c, plx, ply + i * plr * 0.28, plr * 1.1, plr * 0.12); c.stroke(); }
    c.restore();
    c.strokeStyle = 'rgba(242,181,68,.85)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(plx, ply, plr, -1.2, 0.4); c.stroke();
    c.strokeStyle = 'rgba(242,181,68,.25)'; c.lineWidth = 5;
    c.beginPath(); c.arc(plx, ply, plr + 1.5, -1.1, 0.3); c.stroke();
    c.fillStyle = '#cfd8ea'; c.beginPath(); c.arc(plx + plr * 1.7, ply - plr * 0.9, plr * 0.12, 0, TAU); c.fill();
    /* ferne Station */
    var hz = L.FY, rs = makeRnd(9), lights = [];
    x = -10;
    while (x < w + 10) {
      var bw = 14 + rs() * 40, bh = 12 + rs() * 70, kind = rs();
      c.fillStyle = '#0a1431';
      if (kind < 0.18) { c.fillRect(x + bw * 0.45, hz - bh - 40, 2, 40); lights.push([x + bw * 0.45 + 1, hz - bh - 40, 1]); }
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
    var vx = L.cx;
    c.strokeStyle = 'rgba(242,181,68,.07)'; c.lineWidth = 0.8;
    for (i = -40; i <= 40; i++) { c.beginPath(); c.moveTo(vx + i * 14, L.FY); c.lineTo(vx + i * 14 * 6, WORLD_H + 150); c.stroke(); }
    for (i = 0; i < 9; i++) {
      y = L.FY + Math.pow(i / 8, 1.8) * (WORLD_H - L.FY);
      c.globalAlpha = 0.5 + i / 16;
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }
    c.globalAlpha = 1;
    /* Montagefläche */
    var mx0 = L.camL - 14, mx1 = L.camR + 14;
    c.fillStyle = 'rgba(242,181,68,.05)';
    c.beginPath(); c.moveTo(mx0 + 10, L.CGY - 6); c.lineTo(mx1 - 10, L.CGY - 6); c.lineTo(mx1 + 6, L.CGY + 12); c.lineTo(mx0 - 6, L.CGY + 12); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(242,181,68,.35)'; c.lineWidth = 1; if (c.setLineDash) c.setLineDash([6, 5]); c.stroke(); if (c.setLineDash) c.setLineDash([]);
    var lg = c.createRadialGradient(L.cx, L.CGY + 4, 0, L.cx, L.CGY + 4, L.cw * 0.75);
    lg.addColorStop(0, 'rgba(242,181,68,.18)'); lg.addColorStop(1, 'rgba(242,181,68,0)');
    c.save(); c.translate(0, L.CGY + 4); c.scale(1, 0.22); c.translate(0, -(L.CGY + 4));
    c.fillStyle = lg; c.fillRect(L.cx - L.cw, L.CGY + 4 - L.cw, L.cw * 2, L.cw * 2); c.restore();
    c.restore();
    c.strokeStyle = 'rgba(150,180,255,.25)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, L.FY + 0.5); c.lineTo(w, L.FY + 0.5); c.stroke();
    for (x = 18; x < w; x += 64) {
      c.drawImage(S.glow, x - 7, L.FY + 2 - 7, 14, 14);
      c.fillStyle = '#ffe2a0'; c.fillRect(x - 1, L.FY + 1, 2, 1.6);
    }
    /* Lichtkegel der Hallenlampen */
    var cones = L.narrow ? [w * 0.28, w * 0.72] : [w * 0.2, w * 0.5, w * 0.8];
    for (i = 0; i < cones.length; i++) {
      var cg = c.createLinearGradient(0, L.GY, 0, L.CGY + 30);
      cg.addColorStop(0, 'rgba(242,181,68,.10)'); cg.addColorStop(1, 'rgba(242,181,68,0)');
      c.fillStyle = cg; c.beginPath();
      c.moveTo(cones[i] - 6, L.GY + 10); c.lineTo(cones[i] + 6, L.GY + 10); c.lineTo(cones[i] + 120, L.CGY + 30); c.lineTo(cones[i] - 120, L.CGY + 30); c.closePath(); c.fill();
    }
    this.blueprint(c);
    this.drawGantry(c);
    for (i = 0; i < cones.length; i++) {
      c.fillStyle = '#26314f'; rr(c, cones[i] - 7, L.GY + 8, 14, 5, 2); c.fill();
      c.drawImage(S.glow, cones[i] - 9, L.GY + 6, 18, 14);
    }
    var vg = c.createRadialGradient(w / 2, 300, Math.min(w, 600) * 0.45, w / 2, 300, Math.max(w, 600) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
    c.fillStyle = vg; c.fillRect(0, 0, w, WORLD_H);
    this.bg = cv;
    /* Vordergrund-Träger in den oberen Ecken (Tiefe) */
    var fw = L.narrow ? 90 : 150, fh = L.narrow ? 70 : 110;
    var girder = function (c2, flip) {
      c2.save(); if (flip) { c2.translate(fw, 0); c2.scale(-1, 1); }
      c2.fillStyle = '#02030a';
      c2.beginPath(); c2.moveTo(0, fh); c2.lineTo(fw, 0); c2.lineTo(fw * 0.72, 0); c2.lineTo(0, fh * 0.66); c2.closePath(); c2.fill();
      c2.strokeStyle = 'rgba(242,181,68,.35)'; c2.lineWidth = 1;
      c2.beginPath(); c2.moveTo(0, fh); c2.lineTo(fw, 0); c2.stroke();
      c2.strokeStyle = 'rgba(40,55,95,.9)'; c2.lineWidth = 1.2; c2.beginPath();
      for (var q = 0.1; q < 1; q += 0.16) { c2.moveTo(fw * q, fh * (1 - q)); c2.lineTo(fw * q * 0.72 + fw * 0.08, fh * 0.66 * (1 - q) + 2); }
      c2.stroke();
      c2.fillStyle = 'rgba(242,181,68,.5)';
      for (q = 0.15; q < 1; q += 0.32) { c2.beginPath(); c2.arc(fw * q, fh * (1 - q) - 3, 1.1, 0, TAU); c2.fill(); }
      c2.restore();
    };
    this.fgL = sprite(0, 0, fw, fh, k, function (c2) { girder(c2, false); });
    this.fgR = sprite(0, 0, fw, fh, k, function (c2) { girder(c2, true); });
  };

  /* Bauplan-Hologramm: zeigt, wo die Kamera entsteht */
  KursAnim.prototype.blueprint = function (c) {
    var L = this.L, x = L.camL, y = L.camT, w = L.cw, h = L.ch, i;
    c.save();
    c.fillStyle = 'rgba(80,140,255,.035)'; rr(c, x, y, w, h, w * 0.05); c.fill();
    c.strokeStyle = 'rgba(120,180,255,.06)'; c.lineWidth = 0.6; c.beginPath();
    for (i = x + 12; i < x + w; i += 12) { c.moveTo(i, y + 2); c.lineTo(i, y + h - 2); }
    for (i = y + 12; i < y + h; i += 12) { c.moveTo(x + 2, i); c.lineTo(x + w - 2, i); }
    c.stroke();
    if (c.setLineDash) c.setLineDash([5, 4]);
    c.lineWidth = 1; c.strokeStyle = 'rgba(242,181,68,.34)';
    rr(c, x, y, w, h, w * 0.05); c.stroke();
    var hx = L.lx, hb = w * 0.36, ht = w * 0.22;
    c.beginPath(); c.moveTo(hx - hb / 2, y); c.lineTo(hx - ht / 2, y - L.hump); c.lineTo(hx + ht / 2, y - L.hump); c.lineTo(hx + hb / 2, y); c.stroke();
    c.beginPath(); c.arc(L.lx, L.ly, L.R * 1.08, 0, TAU); c.stroke();
    c.beginPath(); c.arc(L.lx, L.ly, L.RG, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(120,180,255,.3)';
    c.beginPath(); c.rect(L.lx - L.R * 0.53, L.ly - L.R * 0.39, L.R * 1.06, L.R * 0.78); c.stroke();
    c.beginPath(); c.rect(x + 2, y + h * 0.2, w * 0.15, h * 0.7); c.stroke();
    if (c.setLineDash) c.setLineDash([]);
    c.strokeStyle = 'rgba(242,181,68,.3)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(x, y + h + 26); c.lineTo(x + w, y + h + 26);
    c.moveTo(x, y + h + 22); c.lineTo(x, y + h + 30); c.moveTo(x + w, y + h + 22); c.lineTo(x + w, y + h + 30);
    c.stroke();
    c.fillStyle = 'rgba(242,181,68,.55)';
    var corner = function (cx, cy, dx, dy) { c.fillRect(cx, cy, dx * 8, 1); c.fillRect(cx, cy, 1, dy * 8); };
    corner(x - 6, y - 6, 1, 1); corner(x + w + 6, y - 6, -1, 1); corner(x - 6, y + h + 6, 1, -1); corner(x + w + 6, y + h + 6, -1, -1);
    c.restore();
  };

  KursAnim.prototype.drawGantry = function (c) {
    var L = this.L, w = L.w, y0 = L.GY - 9, y1 = L.GY + 9, x;
    c.strokeStyle = '#1b2440'; c.lineWidth = 3;
    for (x = 60; x < w; x += 220) { c.beginPath(); c.moveTo(x, -5); c.lineTo(x, y0); c.stroke(); }
    c.fillStyle = '#141c33'; c.fillRect(-10, y0, w + 20, y1 - y0);
    c.fillStyle = '#26314f'; c.fillRect(-10, y0, w + 20, 2.2); c.fillRect(-10, y1 - 2.2, w + 20, 2.2);
    c.strokeStyle = '#2a3658'; c.lineWidth = 1.4; c.beginPath();
    for (x = -10; x < w + 20; x += 18) { c.moveTo(x, y1 - 2); c.lineTo(x + 9, y0 + 2); c.lineTo(x + 18, y1 - 2); }
    c.stroke();
    c.strokeStyle = 'rgba(242,181,68,.55)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-10, y0 + 0.4); c.lineTo(w + 10, y0 + 0.4); c.stroke();
    c.fillStyle = '#0d1326'; c.fillRect(-10, y1, w + 20, 3);
    var cx = L.gcx, cw = 14, top = y1, bot = L.CGY + 6;
    c.fillStyle = '#121a30'; c.fillRect(cx - cw / 2, top, cw, bot - top);
    c.fillStyle = '#26314f'; c.fillRect(cx - cw / 2, top, 2, bot - top); c.fillRect(cx + cw / 2 - 2, top, 2, bot - top);
    c.strokeStyle = '#2a3658'; c.lineWidth = 1.2; c.beginPath();
    for (var y = top; y < bot - 12; y += 14) { c.moveTo(cx - cw / 2 + 2, y); c.lineTo(cx + cw / 2 - 2, y + 7); c.lineTo(cx - cw / 2 + 2, y + 14); }
    c.stroke();
    hazard(c, cx - cw / 2 - 4, bot - 12, cw + 8, 12);
    var wx = cx - 6, wy = bot - 22;
    c.fillStyle = '#1d2747'; rr(c, wx - 12, wy - 10, 24, 20, 3); c.fill();
    c.strokeStyle = 'rgba(242,181,68,.6)'; c.lineWidth = 0.8; c.stroke();
    c.fillStyle = '#0b1022'; c.beginPath(); c.arc(wx, wy, 7.5, 0, TAU); c.fill();
    c.strokeStyle = '#3a4670'; c.lineWidth = 1; c.beginPath(); c.arc(wx, wy, 5.5, 0, TAU); c.stroke();
    L.wx = wx; L.wy = wy;
  };

  /* ================================================================
     BAUTEILE
     jedes Teil: bb (Endlage), z, Zeichenfunktion, Anlieferung (inn) und ggf. Abbau (out)
     via: crane | carry | hover | belt | weld
     ================================================================ */
  KursAnim.prototype.buildParts = function () {
    var L = this.L, self = this, X = L.camL, Y = L.camT, W = L.cw, H = L.ch, R = L.R, RG = L.RG, lx = L.lx, ly = L.ly;
    var parts = [], byId = {};
    var add = function (id, z, bb, inn, draw, extra) {
      var p = { id: id, z: z, bb: bb, inn: inn, draw: draw };
      if (extra) for (var key in extra) if (extra.hasOwnProperty(key)) p[key] = extra[key];
      p.cx = (bb[0] + bb[2]) / 2; p.cy = (bb[1] + bb[3]) / 2;
      p.hw = (bb[2] - bb[0]) / 2; p.hh = (bb[3] - bb[1]) / 2;
      p.ts = inn.ts;
      parts.push(p); byId[id] = p;
      return p;
    };
    var metal = function (c, x0, y0, x1, y1) {
      var g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#dfe3ea'); g.addColorStop(0.45, '#7a8192'); g.addColorStop(1, '#2a2e38');
      return g;
    };

    /* ---- Gerüst ---- */
    var tube = '#3a4a74', tubeHi = '#6f84b8';
    var post = function (x) {
      return function (c) {
        c.fillStyle = tube; c.fillRect(x - 1.7, L.stop, 3.4, L.sbot - L.stop);
        c.fillStyle = tubeHi; c.fillRect(x - 1.7, L.stop, 1, L.sbot - L.stop);
        c.fillStyle = '#1b2440'; c.fillRect(x - 3, L.sbot - 3, 6, 3);
        c.fillStyle = GOLD; c.fillRect(x - 2.2, L.d1 - 1, 4.4, 2); c.fillRect(x - 2.2, L.d2 - 1, 4.4, 2);
      };
    };
    var pA = L.sx0 + 2, pB = L.sx1 - 2, pC = (L.sx0 + L.sx1) / 2;
    var pbb = function (x) { return [x - 3, L.stop, x + 3, L.sbot]; };
    add('postA', 1, pbb(pA), { via: 'carry', side: -1, n: 2, t0: 0.9, ts: 3.6, rise: 0.9, rot0: Math.PI / 2 }, post(pA),
      { out: { via: 'carry', t0: 56.4, t1: 59.4 } });
    add('postB', 1, pbb(pB), { via: 'carry', side: -1, n: 2, t0: 1.9, ts: 4.6, rise: 0.9, rot0: Math.PI / 2 }, post(pB),
      { out: { via: 'carry', t0: 56.8, t1: 59.8 } });
    add('postC', 0.9, pbb(pC), { via: 'carry', side: -1, n: 2, t0: 2.9, ts: 5.6, rise: 0.9, rot0: Math.PI / 2 }, post(pC),
      { out: { via: 'carry', t0: 57.2, t1: 60.2 } });
    var deck = function (y, top) {
      return function (c) {
        var x0 = L.sx0, x1 = L.sx1;
        c.fillStyle = '#1c2542'; c.fillRect(x0 - 4, y, x1 - x0 + 6, 4);
        c.fillStyle = '#8a6a2a'; c.fillRect(x0 - 4, y, x1 - x0 + 6, 1.4);
        c.fillStyle = '#0b1020'; c.fillRect(x0 - 4, y + 4, x1 - x0 + 6, 1.2);
        c.strokeStyle = tube; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(x0 - 3, y - 12); c.lineTo(x1 - 6, y - 12); c.stroke();
        c.beginPath(); c.moveTo(x0 - 2, y - 12); c.lineTo(x0 - 2, y); c.moveTo(x1 - 7, y - 12); c.lineTo(x1 - 7, y); c.stroke();
        if (top) {
          c.drawImage(self.SP.glow, x0 - 16, y - 34, 28, 28);
          c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(x0 - 2, y - 20, 1.6, 0, TAU); c.fill();
          c.strokeStyle = tube; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x1 - 7, y - 12); c.lineTo(x1 - 7, y - 30); c.stroke();
          c.fillStyle = GOLD; c.beginPath(); c.moveTo(x1 - 7, y - 30); c.lineTo(x1 - 18, y - 27); c.lineTo(x1 - 7, y - 24); c.fill();
        }
      };
    };
    add('deck1', 1.2, [L.sx0 - 4, L.d1 - 13, L.sx1 + 2, L.d1 + 5.5], { via: 'crane', t0: 3.6, ts: 6.3 }, deck(L.d1, false),
      { out: { via: 'hover', side: -1, t0: 55.8, t1: 58.2 } });
    add('deck2', 1.2, [L.sx0 - 18, L.d2 - 36, L.sx1 + 2, L.d2 + 5.5], { via: 'crane', t0: 8.6, ts: 11.2 }, deck(L.d2, true),
      { out: { via: 'hover', side: -1, t0: 55.4, t1: 57.8 } });
    add('braces', 0.8, [L.sx0, L.d2, L.sx1, L.sbot], { via: 'weld', t0: 6.6, ts: 8.2, line: [[L.sx0 + 2, L.sbot - 2], [L.sx1 - 2, L.d2 + 2]] }, function (c) {
      c.strokeStyle = '#26345a'; c.lineWidth = 1.6;
      var lv = [L.sbot, L.d1, L.d2]; c.beginPath();
      for (var i = 0; i < 2; i++) { c.moveTo(L.sx0 + 2, lv[i]); c.lineTo(L.sx1 - 2, lv[i + 1]); c.moveTo(L.sx1 - 2, lv[i]); c.lineTo(L.sx0 + 2, lv[i + 1]); }
      c.stroke();
    }, { out: { via: 'weld', t0: 55.0, t1: 55.9 } });
    add('ladder', 1.3, [L.ladderX - 5, L.d1 - 10, L.ladderX + 5, L.sbot], { via: 'carry', side: -1, n: 1, t0: 7.0, ts: 9.6, rise: 0.7, rot0: Math.PI / 2 }, function (c) {
      var x = L.ladderX;
      c.strokeStyle = '#4d5f90'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x - 4, L.sbot); c.lineTo(x - 4, L.d1 - 10); c.moveTo(x + 4, L.sbot); c.lineTo(x + 4, L.d1 - 10);
      for (var y = L.sbot - 6; y > L.d1 - 8; y -= 6) { c.moveTo(x - 4, y); c.lineTo(x + 4, y); }
      c.stroke();
    }, { out: { via: 'carry', t0: 54.9, t1: 57.6 } });

    /* ---- Fundament ---- */
    var cradle = function (x0) {
      return function (c) {
        hazard(c, x0, L.camB, W * 0.16, 16);
        c.fillStyle = '#2a3150'; c.fillRect(x0 - 2, L.camB - 1, W * 0.16 + 4, 2.5);
      };
    };
    add('cradleL', 2, [X + W * 0.1 - 2, L.camB - 1, X + W * 0.26 + 2, L.camB + 16], { via: 'carry', side: 1, n: 1, t0: 9.6, ts: 11.6, rise: 0.4, drop: true }, cradle(X + W * 0.1));
    add('cradleR', 2, [X + W * 0.74 - 2, L.camB - 1, X + W * 0.9 + 2, L.camB + 16], { via: 'carry', side: 1, n: 1, t0: 10.3, ts: 12.0, rise: 0.4, drop: true }, cradle(X + W * 0.74));
    add('base', 3, [X + 3, L.camB - H * 0.11, X + W - 3, L.camB + 1], { via: 'crane', t0: 13.6, ts: 16.2 }, function (c) {
      var y0 = L.camB - H * 0.11;
      rr(c, X + 3, y0, W - 6, H * 0.11 + 1, 4);
      var g = c.createLinearGradient(0, y0, 0, L.camB);
      g.addColorStop(0, '#3a4152'); g.addColorStop(0.3, '#1d2230'); g.addColorStop(1, '#0b0d13');
      c.fillStyle = g; c.fill();
      c.fillStyle = GOLD; c.fillRect(X + 8, y0 + 1, W - 16, 1);
      c.fillStyle = 'rgba(200,210,230,.5)';
      for (var i = 0; i < 9; i++) { c.beginPath(); c.arc(X + 14 + i * (W - 28) / 8, y0 + H * 0.065, 1.3, 0, TAU); c.fill(); }
    }, { fx: 'edge' });

    /* ---- Rückwand (Innenseite) + Display-Seite für den Transport ---- */
    var bodyClip = function (c) { rr(c, X, Y, W, H, W * 0.05); };
    add('back', 4, [X, Y, X + W, Y + H], { via: 'carry', side: -1, n: 4, t0: 13.0, ts: 17.6, rise: 1.5, flip: true }, function (c) {
      bodyClip(c);
      var g = c.createLinearGradient(0, Y, 0, Y + H);
      g.addColorStop(0, '#1a1e2a'); g.addColorStop(1, '#07080c');
      c.fillStyle = g; c.fill();
      c.save(); bodyClip(c); c.clip();
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1;
      for (var i = 1; i < 8; i++) { c.beginPath(); c.moveTo(X, Y + H * i / 8); c.lineTo(X + W, Y + H * i / 8); c.stroke(); }
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, X + W * 0.26, Y + H * 0.18, W * 0.6, H * 0.62, 6); c.fill();
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; rr(c, X + 0.5, Y + 0.5, W - 1, H - 1, W * 0.05); c.stroke();
    }, { fx: 'edge' });
    byId.back.alt = function (c) {
      bodyClip(c);
      var g = c.createLinearGradient(0, Y, 0, Y + H);
      g.addColorStop(0, '#2c3140'); g.addColorStop(1, '#0d0f15');
      c.fillStyle = g; c.fill();
      c.fillStyle = '#0c0e14'; rr(c, X + W * 0.84, Y + H * 0.06, W * 0.17, H * 0.9, W * 0.04); c.fill();
      var dx = X + W * 0.14, dy = Y + H * 0.17, dw = W * 0.6, dh = H * 0.64, i;
      c.fillStyle = '#05060a'; rr(c, dx - 4, dy - 4, dw + 8, dh + 8, 6); c.fill();
      var dg = c.createLinearGradient(dx, dy, dx + dw, dy + dh);
      dg.addColorStop(0, '#2a62c8'); dg.addColorStop(0.6, '#123272'); dg.addColorStop(1, '#0a1838');
      c.fillStyle = dg; rr(c, dx, dy, dw, dh, 3); c.fill();
      c.save(); rr(c, dx, dy, dw, dh, 3); c.clip();
      var r2 = makeRnd(3);
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (i = 0; i < 40; i++) c.fillRect(dx + r2() * dw, dy + r2() * dh * 0.6, 1, 1);
      c.fillStyle = '#081024'; c.beginPath(); c.moveTo(dx, dy + dh);
      c.lineTo(dx + dw * 0.25, dy + dh * 0.62); c.lineTo(dx + dw * 0.42, dy + dh * 0.74); c.lineTo(dx + dw * 0.66, dy + dh * 0.5);
      c.lineTo(dx + dw, dy + dh * 0.78); c.lineTo(dx + dw, dy + dh); c.fill();
      c.strokeStyle = 'rgba(242,181,68,.55)'; c.lineWidth = 0.7; c.beginPath();
      c.moveTo(dx + dw / 3, dy); c.lineTo(dx + dw / 3, dy + dh); c.moveTo(dx + dw * 2 / 3, dy); c.lineTo(dx + dw * 2 / 3, dy + dh);
      c.moveTo(dx, dy + dh / 3); c.lineTo(dx + dw, dy + dh / 3); c.moveTo(dx, dy + dh * 2 / 3); c.lineTo(dx + dw, dy + dh * 2 / 3); c.stroke();
      c.strokeStyle = GOLD; c.lineWidth = 1.2;
      var fx = dx + dw * 0.5, fy = dy + dh * 0.42, fs = dw * 0.07;
      c.beginPath(); c.moveTo(fx - fs, fy - fs + 4); c.lineTo(fx - fs, fy - fs); c.lineTo(fx - fs + 4, fy - fs);
      c.moveTo(fx + fs - 4, fy - fs); c.lineTo(fx + fs, fy - fs); c.lineTo(fx + fs, fy - fs + 4);
      c.moveTo(fx - fs, fy + fs - 4); c.lineTo(fx - fs, fy + fs); c.lineTo(fx - fs + 4, fy + fs);
      c.moveTo(fx + fs - 4, fy + fs); c.lineTo(fx + fs, fy + fs); c.lineTo(fx + fs, fy + fs - 4); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(dx + dw * 0.72, dy + dh * 0.95);
      for (i = 0; i <= 20; i++) c.lineTo(dx + dw * (0.72 + i * 0.012), dy + dh * (0.95 - 0.16 * Math.exp(-Math.pow((i - 7) / 4, 2)) - 0.04 * r2()));
      c.lineTo(dx + dw * 0.96, dy + dh * 0.95); c.fill();
      c.restore();
      c.fillStyle = '#3a4050';
      for (i = 0; i < 4; i++) { c.beginPath(); c.arc(X + W * 0.79, Y + H * (0.3 + i * 0.13), W * 0.018, 0, TAU); c.fill(); }
      c.fillStyle = GOLD; c.beginPath(); c.arc(X + W * 0.79, Y + H * 0.3, W * 0.01, 0, TAU); c.fill();
      c.fillStyle = '#0c0e14'; rr(c, X + W * 0.4, Y - L.hump * 0.5, W * 0.18, L.hump * 0.6 + 4, 4); c.fill();
    };

    /* ---- Chassis ---- */
    add('chassis', 5, [X, Y, X + W, Y + H], { via: 'crane', t0: 18.6, ts: 21.2 }, function (c) {
      c.lineCap = 'round';
      c.strokeStyle = '#59627a'; c.lineWidth = 4; rr(c, X + 6, Y + 6, W - 12, H - 12, W * 0.04); c.stroke();
      c.strokeStyle = '#9aa3b8'; c.lineWidth = 1; rr(c, X + 5, Y + 5, W - 10, H - 10, W * 0.04); c.stroke();
      c.strokeStyle = '#4a5269'; c.lineWidth = 3; c.beginPath();
      c.moveTo(X + W * 0.18, Y + 8); c.lineTo(X + W * 0.18, Y + H - 8);
      c.moveTo(X + W * 0.86, Y + 8); c.lineTo(X + W * 0.86, Y + H - 8);
      c.moveTo(X + 8, Y + H * 0.16); c.lineTo(X + W - 8, Y + H * 0.16);
      c.moveTo(X + 8, Y + H * 0.88); c.lineTo(X + W - 8, Y + H * 0.88);
      c.moveTo(X + W * 0.18, Y + H * 0.16); c.lineTo(lx - R * 0.6, ly - R * 0.5);
      c.moveTo(X + W * 0.86, Y + H * 0.16); c.lineTo(lx + R * 0.6, ly - R * 0.5);
      c.moveTo(X + W * 0.18, Y + H * 0.88); c.lineTo(lx - R * 0.6, ly + R * 0.5);
      c.moveTo(X + W * 0.86, Y + H * 0.88); c.lineTo(lx + R * 0.6, ly + R * 0.5);
      c.stroke();
      c.strokeStyle = '#b98a33'; c.lineWidth = 3.4; c.beginPath(); c.arc(lx, ly, R * 0.8, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,230,170,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(lx, ly, R * 0.8, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
      c.fillStyle = '#c7ced9';
      var jn = [[X + W * 0.18, Y + H * 0.16], [X + W * 0.86, Y + H * 0.16], [X + W * 0.18, Y + H * 0.88], [X + W * 0.86, Y + H * 0.88]];
      for (var i = 0; i < jn.length; i++) { c.beginPath(); c.arc(jn[i][0], jn[i][1], 2.2, 0, TAU); c.fill(); }
    }, { fx: 'edge' });

    /* ---- Platine ---- */
    var pw = W * 0.5, ph = H * 0.66, px0 = lx - pw / 2, py0 = ly - ph / 2;
    add('pcb', 6, [px0, py0, px0 + pw, py0 + ph], { via: 'hover', side: 1, t0: 20.8, ts: 22.8 }, function (c) {
      rr(c, px0, py0, pw, ph, 4);
      var g = c.createLinearGradient(px0, py0, px0 + pw, py0 + ph);
      g.addColorStop(0, '#123058'); g.addColorStop(1, '#081a33');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(242,181,68,.7)'; c.lineWidth = 0.8; c.stroke();
      c.save(); rr(c, px0, py0, pw, ph, 4); c.clip();
      var r3 = makeRnd(41), i;
      c.strokeStyle = 'rgba(242,181,68,.55)'; c.lineWidth = 0.6;
      for (i = 0; i < 40; i++) {
        var x = px0 + r3() * pw, y = py0 + r3() * ph;
        c.beginPath(); c.moveTo(x, y);
        for (var s2 = 0; s2 < 3; s2++) { if (r3() > 0.5) x += (r3() - 0.5) * 50; else y += (r3() - 0.5) * 40; c.lineTo(x, y); }
        c.stroke();
        c.fillStyle = 'rgba(242,181,68,.8)'; c.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
      }
      var chip = function (x, y, s, gold) {
        c.fillStyle = gold ? '#c9952e' : '#0b0d12'; rr(c, x - s / 2, y - s / 2, s, s, 1); c.fill();
        c.fillStyle = '#a7adbb';
        for (var q = -s / 2 + 2; q < s / 2 - 1; q += 2.4) { c.fillRect(x + q, y - s / 2 - 1.6, 0.9, 1.6); c.fillRect(x + q, y + s / 2, 0.9, 1.6); }
        if (gold) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - s / 2 + 1, y - s / 2 + 1, s * 0.4, 1); }
      };
      chip(px0 + pw * 0.15, py0 + ph * 0.2, 12, false);
      chip(px0 + pw * 0.85, py0 + ph * 0.22, 14, true);
      chip(px0 + pw * 0.84, py0 + ph * 0.8, 10, false);
      chip(px0 + pw * 0.16, py0 + ph * 0.8, 9, false);
      c.fillStyle = '#5b6274';
      for (i = 0; i < 6; i++) { rr(c, px0 + pw * 0.3 + i * 6, py0 + ph * 0.92, 3.5, 5, 1); c.fill(); }
      c.restore();
    });

    /* ---- Akku & Speicherkarte ---- */
    var bx0 = X + W * 0.035, by0 = Y + H * 0.24, bw = W * 0.11, bh = H * 0.56;
    add('battery', 6.2, [bx0, by0 - 4, bx0 + bw, by0 + bh], { via: 'belt', t0: 20.0, ts: 27.0, rise: 1.1 }, function (c) {
      rr(c, bx0, by0, bw, bh, 3);
      var g = c.createLinearGradient(bx0, 0, bx0 + bw, 0);
      g.addColorStop(0, '#1a1e28'); g.addColorStop(0.4, '#3a4152'); g.addColorStop(1, '#12151d');
      c.fillStyle = g; c.fill();
      c.fillStyle = GOLD; c.fillRect(bx0, by0 + bh * 0.14, bw, bh * 0.08);
      c.fillStyle = '#c9cfdb'; rr(c, bx0 + bw * 0.3, by0 - 4, bw * 0.4, 5, 1.5); c.fill();
      c.fillStyle = GOLD; c.beginPath();
      var cx = bx0 + bw / 2, cy = by0 + bh * 0.55, s = bw * 0.32;
      c.moveTo(cx + s * 0.2, cy - s * 1.2); c.lineTo(cx - s * 0.7, cy + s * 0.15); c.lineTo(cx - s * 0.05, cy + s * 0.15);
      c.lineTo(cx - s * 0.25, cy + s * 1.2); c.lineTo(cx + s * 0.7, cy - s * 0.2); c.lineTo(cx + s * 0.05, cy - s * 0.2); c.closePath(); c.fill();
    });
    var cdw = W * 0.055, cdh = W * 0.07, cdx = X + W * 0.185, cdy = Y + H * 0.58;
    add('card', 6.3, [cdx, cdy, cdx + cdw, cdy + cdh], { via: 'carry', side: -1, n: 1, t0: 26.0, ts: 28.0, rise: 0.7 }, function (c) {
      c.beginPath(); c.moveTo(cdx, cdy); c.lineTo(cdx + cdw * 0.72, cdy); c.lineTo(cdx + cdw, cdy + cdw * 0.28);
      c.lineTo(cdx + cdw, cdy + cdh); c.lineTo(cdx, cdy + cdh); c.closePath();
      c.fillStyle = '#1d2a4d'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.6; c.stroke();
      c.fillStyle = GOLD; for (var i = 0; i < 5; i++) c.fillRect(cdx + 1.5 + i * cdw * 0.16, cdy + 1.5, cdw * 0.1, cdh * 0.18);
      c.fillStyle = '#e8ecf3'; c.fillRect(cdx + 1, cdy + cdh * 0.5, cdw - 2, cdh * 0.22);
    });

    /* ---- Sensor ---- */
    var sw = R * 1.06, sh = R * 0.78, sx0 = lx - sw / 2, sy0 = ly - sh / 2;
    var aw = sw * 0.8, ah = sh * 0.74, ax0 = lx - aw / 2, ay0 = ly - ah / 2;
    L.sensorA = [ax0, ay0, aw, ah];
    add('sensor', 7, [sx0, sy0, sx0 + sw, sy0 + sh], { via: 'carry', side: 1, n: 4, t0: 21.2, ts: 26.4, rise: 1.7, tray: true, hats: true }, function (c) {
      rr(c, sx0, sy0, sw, sh, 3);
      var g = c.createLinearGradient(sx0, sy0, sx0 + sw, sy0 + sh);
      g.addColorStop(0, '#e2b45a'); g.addColorStop(0.5, '#9a6c22'); g.addColorStop(1, '#c79a46');
      c.fillStyle = g; c.fill();
      c.fillStyle = '#ffe3a3';
      for (var i = 0; i < 14; i++) { c.fillRect(sx0 + 4 + i * (sw - 8) / 13 - 0.6, sy0 + 1, 1.2, 2.2); c.fillRect(sx0 + 4 + i * (sw - 8) / 13 - 0.6, sy0 + sh - 3.2, 1.2, 2.2); }
      c.fillStyle = '#14100a'; rr(c, ax0 - 3, ay0 - 3, aw + 6, ah + 6, 2); c.fill();
      var ig = c.createLinearGradient(ax0, ay0, ax0 + aw, ay0 + ah);
      ig.addColorStop(0, '#3b2a6e'); ig.addColorStop(0.18, '#1f6f8b'); ig.addColorStop(0.36, '#3aa06a');
      ig.addColorStop(0.52, '#c9b23a'); ig.addColorStop(0.68, '#b04a7a'); ig.addColorStop(0.84, '#3a4fb0'); ig.addColorStop(1, '#20225a');
      c.fillStyle = ig; c.fillRect(ax0, ay0, aw, ah);
      c.fillStyle = 'rgba(10,12,30,.3)'; c.fillRect(ax0, ay0, aw, ah);
      c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 0.4; c.beginPath();
      for (var x = ax0; x < ax0 + aw; x += 2.4) { c.moveTo(x, ay0); c.lineTo(x, ay0 + ah); }
      for (var y = ay0; y < ay0 + ah; y += 2.4) { c.moveTo(ax0, y); c.lineTo(ax0 + aw, y); }
      c.stroke();
      var hg = c.createLinearGradient(ax0, ay0, ax0 + aw * 0.6, ay0 + ah);
      hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.45, 'rgba(255,255,255,.28)'); hg.addColorStop(0.55, 'rgba(255,255,255,0)');
      c.fillStyle = hg; c.fillRect(ax0, ay0, aw, ah);
    }, { fx: 'big' });

    /* ---- Verschluss ---- */
    var shw = R * 1.24, shh = R * 0.98, shx = lx - shw / 2, shy = ly - shh / 2;
    L.shutterA = [ax0 - 2, ay0 - 2, aw + 4, ah + 4];
    add('shutter', 8, [shx, shy, shx + shw, shy + shh], { via: 'hover', side: -1, t0: 27.6, ts: 29.4 }, function (c) {
      c.save();
      rr(c, shx, shy, shw, shh, 4);
      var g = c.createLinearGradient(shx, shy, shx, shy + shh);
      g.addColorStop(0, '#3a4152'); g.addColorStop(1, '#161a23');
      c.fillStyle = g; c.fill();
      c.globalCompositeOperation = 'destination-out';
      c.fillRect(ax0 - 2, ay0 - 2, aw + 4, ah + 4);
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = 'rgba(242,181,68,.6)'; c.lineWidth = 0.8; c.strokeRect(ax0 - 2, ay0 - 2, aw + 4, ah + 4);
      c.fillStyle = '#0c0e14';
      for (var i = 0; i < 4; i++) c.fillRect(ax0, ay0 + ah + 3 + i * 2.2, aw, 1.4);
      c.fillStyle = '#9aa1b0'; c.beginPath(); c.arc(shx + 6, shy + 6, 1.5, 0, TAU); c.arc(shx + shw - 6, shy + 6, 1.5, 0, TAU); c.fill();
      c.restore();
    });

    /* ---- Bajonett ---- */
    add('mount', 9.5, [lx - R * 1.09, ly - R * 1.09, lx + R * 1.09, ly + R * 1.09], { via: 'crane', t0: 28.2, ts: 30.8 }, function (c) {
      var i, a;
      c.beginPath(); c.arc(lx, ly, R * 1.08, 0, TAU); c.arc(lx, ly, R * 0.9, 0, TAU, true);
      c.fillStyle = metal(c, lx - R, ly - R, lx + R, ly + R); c.fill();
      c.beginPath(); c.arc(lx, ly, R * 1.0, 0, TAU); c.arc(lx, ly, R * 0.9, 0, TAU, true);
      c.fillStyle = 'rgba(10,12,18,.55)'; c.fill();
      c.fillStyle = '#8a91a2';
      for (i = 0; i < 3; i++) {
        var a0 = i * TAU / 3 + 0.3;
        c.beginPath(); c.arc(lx, ly, R * 0.9, a0, a0 + 0.6); c.arc(lx, ly, R * 0.84, a0 + 0.6, a0, true); c.closePath(); c.fill();
      }
      c.fillStyle = GOLD;
      for (i = 0; i < 8; i++) { a = Math.PI * 0.62 + i * 0.07; c.beginPath(); c.arc(lx + Math.cos(a) * R * 0.95, ly + Math.sin(a) * R * 0.95, 1.1, 0, TAU); c.fill(); }
      c.beginPath(); c.arc(lx + R * 1.04 * Math.cos(-1.1), ly + R * 1.04 * Math.sin(-1.1), 1.8, 0, TAU); c.fill();
    }, { fx: 'ring' });

    /* ---- Frontschale (mit Loch fürs Bajonett) ---- */
    add('front', 9, [X, Y, X + W, Y + H], { via: 'crane', t0: 33.0, ts: 35.8 }, function (c) {
      var i;
      c.save();
      bodyClip(c);
      var g = c.createLinearGradient(0, Y, 0, Y + H);
      g.addColorStop(0, '#2c3140'); g.addColorStop(0.18, '#1b1f2a'); g.addColorStop(1, '#0a0c12');
      c.fillStyle = g; c.fill();
      c.save(); bodyClip(c); c.clip();
      var ly0 = Y + H * 0.2, ly1 = Y + H * 0.9;
      c.fillStyle = '#11141c'; c.fillRect(X, ly0, W, ly1 - ly0);
      var rt = makeRnd(5);
      c.fillStyle = 'rgba(255,255,255,.035)';
      for (i = 0; i < W * H * 0.02; i++) c.fillRect(X + rt() * W, ly0 + rt() * (ly1 - ly0), 0.8, 0.8);
      c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(X, ly0, W, 0.8);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(X, ly1, W, 1);
      c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(X, Y + 0.5, W, 1);
      c.restore();
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 5; c.beginPath(); c.arc(lx + 1.5, ly + 2.5, R * 1.13, 0, TAU); c.stroke();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.arc(lx, ly, R * 1.1, 0, TAU); c.fill();
      c.globalCompositeOperation = 'source-over';
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; rr(c, X + 0.5, Y + 0.5, W - 1, H - 1, W * 0.05); c.stroke();
      g = c.createLinearGradient(0, Y, 0, Y + H);
      g.addColorStop(0, 'rgba(242,181,68,0)'); g.addColorStop(0.5, 'rgba(242,181,68,.5)'); g.addColorStop(1, 'rgba(242,181,68,.1)');
      c.strokeStyle = g; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(X + W - 0.8, Y + W * 0.05); c.lineTo(X + W - 0.8, Y + H - W * 0.05); c.stroke();
      c.strokeStyle = 'rgba(242,181,68,.25)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(X + W * 0.3, Y + H - 0.8); c.lineTo(X + W - W * 0.05, Y + H - 0.8); c.stroke();
      c.fillStyle = '#05060a'; c.beginPath(); c.arc(L.ledX, L.ledY, W * 0.012 + 1.5, 0, TAU); c.fill();
      c.fillStyle = '#3a2a10'; c.beginPath(); c.arc(L.ledX, L.ledY, W * 0.012, 0, TAU); c.fill();
      c.fillStyle = '#9aa1b0'; c.beginPath(); c.arc(lx - R * 1.24, ly + R * 0.55, R * 0.06, 0, TAU); c.fill();
      c.fillStyle = 'rgba(200,210,230,.35)';
      for (i = 0; i < 4; i++) { c.beginPath(); c.arc(X + W * (0.3 + i * 0.17), Y + H * 0.955, 1.1, 0, TAU); c.fill(); }
    }, { fx: 'edge' });

    /* ---- Griff ---- */
    var gw = W * 0.17;
    add('grip', 10, [X - 4, Y + H * 0.06, X + gw, Y + H * 0.96], { via: 'hover', side: -1, t0: 35.6, ts: 37.4 }, function (c) {
      var g = c.createLinearGradient(X - 4, 0, X + gw, 0);
      g.addColorStop(0, '#07080c'); g.addColorStop(0.35, '#1d2130'); g.addColorStop(0.7, '#0d0f16'); g.addColorStop(1, '#050608');
      c.fillStyle = g; rr(c, X - 4, Y + H * 0.06, gw + 4, H * 0.9, W * 0.04); c.fill();
      var rt = makeRnd(8);
      c.fillStyle = 'rgba(255,255,255,.035)';
      for (var i = 0; i < 300; i++) c.fillRect(X + rt() * gw, Y + H * 0.1 + rt() * H * 0.82, 0.8, 0.8);
      c.strokeStyle = 'rgba(160,190,255,.22)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(X - 3, Y + H * 0.14); c.lineTo(X - 3, Y + H * 0.8); c.stroke();
    });

    /* ---- Top-Plate: Rad, Auslöser, Schulterdisplay, Ösen ---- */
    var dwid = W * 0.11, dhei = W * 0.045, dx = X + W * 0.76;
    L.lcd = [X + W * 0.2, Y - 7.5, W * 0.1, 6];
    add('top', 11, [X - 10, Y - dhei - 10, X + W + 10, Y + H * 0.2], { via: 'crane', t0: 40.4, ts: 43.0 }, function (c) {
      var i;
      c.fillStyle = '#2b303e'; rr(c, dx - dwid / 2, Y - dhei, dwid, dhei + 3, 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 0.8; c.beginPath();
      for (i = 1; i < 12; i++) { var xx = dx - dwid / 2 + (dwid / 12) * i; c.moveTo(xx, Y - dhei + 1.5); c.lineTo(xx, Y); }
      c.stroke();
      c.fillStyle = GOLD; c.fillRect(dx - dwid * 0.08, Y - dhei - 1.2, dwid * 0.16, 1.2);
      var sx = X + W * 0.1;
      c.fillStyle = '#3a4050'; rr(c, sx - W * 0.04, Y - 6, W * 0.08, 7, 2); c.fill();
      c.fillStyle = '#a7adbb'; rr(c, sx - W * 0.025, Y - 9, W * 0.05, 4, 2); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 1; c.beginPath(); c.moveTo(sx - W * 0.04, Y - 5.5); c.lineTo(sx + W * 0.04, Y - 5.5); c.stroke();
      c.fillStyle = '#1b1f2a'; rr(c, L.lcd[0] - 2, L.lcd[1] - 1.5, L.lcd[2] + 4, L.lcd[3] + 3, 1.5); c.fill();
      c.fillStyle = '#0a0d14'; c.fillRect(L.lcd[0], L.lcd[1], L.lcd[2], L.lcd[3]);
      c.fillStyle = '#5b6274'; rr(c, X + W * 0.62, Y - 4, W * 0.05, 5, 1.5); c.fill();
      c.strokeStyle = '#8f97a8'; c.lineWidth = 2;
      c.beginPath(); c.arc(X - 3, Y + H * 0.12, 4, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
      c.beginPath(); c.arc(X + W + 3, Y + H * 0.12, 4, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(X + W * 0.06, Y + 0.4, W * 0.88, 1.2);
    });

    /* ---- Sucherbuckel mit Blitzfenster ---- */
    var hb = W * 0.36, ht = W * 0.22, hh = L.hump;
    L.flashX = lx; L.flashY = Y - hh * 0.62;
    add('hump', 12, [lx - hb / 2, Y - hh - 5, lx + hb / 2, Y + 5], { via: 'hover', side: 1, t0: 43.2, ts: 45.0 }, function (c) {
      c.beginPath();
      c.moveTo(lx - hb / 2, Y + 4); c.lineTo(lx - ht / 2, Y - hh + 3);
      c.quadraticCurveTo(lx - ht / 2, Y - hh, lx - ht / 2 + 4, Y - hh);
      c.lineTo(lx + ht / 2 - 4, Y - hh); c.quadraticCurveTo(lx + ht / 2, Y - hh, lx + ht / 2, Y - hh + 3);
      c.lineTo(lx + hb / 2, Y + 4); c.closePath();
      var g = c.createLinearGradient(0, Y - hh, 0, Y);
      g.addColorStop(0, '#343a4c'); g.addColorStop(1, '#171a24');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(lx - ht / 2 + 4, Y - hh + 0.5); c.lineTo(lx + ht / 2 - 4, Y - hh + 0.5); c.stroke();
      c.fillStyle = '#5b6274'; c.fillRect(lx - ht * 0.22, Y - hh - 4, ht * 0.44, 4);
      c.fillStyle = '#2a2f3c'; c.fillRect(lx - ht * 0.18, Y - hh - 2.5, ht * 0.36, 1.5);
      var fw = ht * 0.42, fh = hh * 0.28;
      var fg = c.createLinearGradient(0, L.flashY - fh / 2, 0, L.flashY + fh / 2);
      fg.addColorStop(0, '#dfe8f5'); fg.addColorStop(1, '#7c8aa3');
      c.fillStyle = fg; rr(c, lx - fw / 2, L.flashY - fh / 2, fw, fh, 1.5); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.5; c.beginPath();
      for (var i = 1; i < 6; i++) { c.moveTo(lx - fw / 2 + fw * i / 6, L.flashY - fh / 2); c.lineTo(lx - fw / 2 + fw * i / 6, L.flashY + fh / 2); }
      c.stroke();
      c.strokeStyle = GOLD; c.lineWidth = 0.8; rr(c, lx - fw / 2, L.flashY - fh / 2, fw, fh, 1.5); c.stroke();
      c.fillStyle = 'rgba(242,181,68,.8)'; c.fillRect(lx - ht * 0.18, Y - hh * 0.25, ht * 0.36, 1.2);
    });

    /* ---- Objektiv ---- */
    add('barrel', 13, [lx - R, ly - R, lx + R, ly + R], { via: 'crane', t0: 45.2, ts: 47.8 }, function (c) {
      var i, a;
      c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(lx + 2, ly + 3, R * 0.99, 0, TAU); c.fill();
      c.beginPath(); c.arc(lx, ly, R * 0.98, 0, TAU);
      var g = c.createRadialGradient(lx - R * 0.3, ly - R * 0.4, R * 0.2, lx, ly, R);
      g.addColorStop(0, '#2a2f3c'); g.addColorStop(1, '#0d0f15');
      c.fillStyle = g; c.fill();
      c.strokeStyle = GOLD; c.lineWidth = R * 0.022;
      c.beginPath(); c.arc(lx, ly, R * 0.85, 0, TAU); c.stroke();
      c.beginPath(); c.arc(lx, ly, R * 0.83, 0, TAU); c.fillStyle = '#07080d'; c.fill();
      c.strokeStyle = 'rgba(230,235,245,.5)'; c.lineWidth = 0.8; c.beginPath();
      for (i = 0; i < 48; i++) {
        a = i / 48 * TAU; var l2 = i % 4 === 0 ? 0.755 : 0.775;
        c.moveTo(lx + Math.cos(a) * R * l2, ly + Math.sin(a) * R * l2);
        c.lineTo(lx + Math.cos(a) * R * 0.8, ly + Math.sin(a) * R * 0.8);
      }
      c.stroke();
      c.fillStyle = GOLD;
      for (i = 0; i < 4; i++) { a = -Math.PI / 2 + i * 0.32 - 0.48; c.beginPath(); c.arc(lx + Math.cos(a) * R * 0.79, ly + Math.sin(a) * R * 0.79, R * 0.011, 0, TAU); c.fill(); }
      c.beginPath(); c.arc(lx, ly, RG, 0, TAU); c.fillStyle = '#03050b'; c.fill();
    }, { fx: 'ring' });
    add('elem1', 14, [lx - RG, ly - RG, lx + RG, ly + RG], { via: 'belt', t0: 44.0, ts: 48.8, rise: 1.0 }, function (c) {
      c.beginPath(); c.arc(lx, ly, RG * 0.97, 0, TAU);
      var g = c.createRadialGradient(lx - RG * 0.2, ly - RG * 0.2, 0, lx, ly, RG);
      g.addColorStop(0, '#1b3a78'); g.addColorStop(0.6, '#0b1a40'); g.addColorStop(1, '#03060f');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(242,181,68,.7)'; c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = RG * 0.05; c.lineCap = 'round';
      c.beginPath(); c.arc(lx, ly, RG * 0.7, Math.PI * 1.1, Math.PI * 1.4); c.stroke();
    }, { fx: 'ring' });
    add('blades', 15, [lx - RG, ly - RG, lx + RG, ly + RG], { via: 'hover', side: -1, t0: 48.0, ts: 49.6 }, function (c) {
      self.iris(c, lx, ly, RG * 0.96, 0.45);
    }, { dyn: true, fx: 'ring' });
    add('elem2', 16, [lx - RG, ly - RG, lx + RG, ly + RG], { via: 'carry', side: 1, n: 2, t0: 47.4, ts: 50.4, rise: 1.0 }, function (c) {
      c.beginPath(); c.arc(lx, ly, RG * 0.93, 0, TAU);
      c.fillStyle = 'rgba(60,110,200,.16)'; c.fill();
      c.strokeStyle = 'rgba(210,225,255,.45)'; c.lineWidth = 1.2; c.stroke();
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(150,100,255,.35)'; c.lineWidth = RG * 0.04;
      c.beginPath(); c.arc(lx, ly, RG * 0.6, 0.3, 1.1); c.stroke();
      c.strokeStyle = 'rgba(80,220,160,.25)';
      c.beginPath(); c.arc(lx, ly, RG * 0.75, 3.6, 4.2); c.stroke();
    }, { dyn: true, fx: 'ring' });
    add('elem3', 17, [lx - RG - 2, ly - RG - 2, lx + RG + 2, ly + RG + 2], { via: 'crane', t0: 50.0, ts: 52.6 }, function (c) {
      self.glassFn(c, lx, ly, RG);
      c.strokeStyle = GOLD; c.lineWidth = 1.4; c.beginPath(); c.arc(lx, ly, RG + 0.6, 0, TAU); c.stroke();
    }, { dyn: true, fx: 'big' });
    add('focus', 18, [lx - R, ly - R, lx + R, ly + R], { via: 'hover', side: -1, t0: 51.8, ts: 53.4 }, function (c) {
      c.beginPath(); c.arc(lx, ly, R, 0, TAU); c.arc(lx, ly, R * 0.865, 0, TAU, true);
      var g = c.createLinearGradient(lx - R, ly - R, lx + R, ly + R);
      g.addColorStop(0, '#30364a'); g.addColorStop(1, '#0c0e14');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1.1; c.beginPath();
      var n = Math.round(R * 1.4);
      for (var i = 0; i < n; i++) {
        var a = i / n * TAU;
        c.moveTo(lx + Math.cos(a) * R * 0.88, ly + Math.sin(a) * R * 0.88);
        c.lineTo(lx + Math.cos(a) * R * 0.98, ly + Math.sin(a) * R * 0.98);
      }
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1;
      c.beginPath(); c.arc(lx, ly, R * 0.995, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
      c.strokeStyle = GOLD; c.lineWidth = R * 0.02; c.beginPath(); c.arc(lx, ly, R * 0.855, 0, TAU); c.stroke();
    }, { fx: 'ring' });
    var hoodPath = function (c) {
      for (var i = 0; i <= 96; i++) {
        var a = i / 96 * TAU, r1 = R * (1.13 + 0.09 * Math.pow(Math.abs(Math.sin(a)), 4));
        c[i ? 'lineTo' : 'moveTo'](lx + Math.cos(a) * r1, ly + Math.sin(a) * r1);
      }
      c.closePath();
    };
    add('hood', 19, [lx - R * 1.24, ly - R * 1.24, lx + R * 1.24, ly + R * 1.24], { via: 'hover', side: 1, t0: 52.8, ts: 54.6 }, function (c) {
      c.beginPath(); hoodPath(c); c.arc(lx, ly, R * 1.0, 0, TAU, true);
      var g = c.createLinearGradient(lx - R, ly - R, lx + R, ly + R);
      g.addColorStop(0, '#2a2f3d'); g.addColorStop(0.5, '#151821'); g.addColorStop(1, '#07080c');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(242,181,68,.75)'; c.lineWidth = 1; c.beginPath(); hoodPath(c); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(lx, ly, R * 1.01, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
    }, { fx: 'ring' });

    /* Sprites rendern */
    var k = this.k, i;
    for (i = 0; i < parts.length; i++) {
      var p = parts[i], m = 4;
      p.spr = sprite(p.bb[0] - m, p.bb[1] - m, p.bb[2] - p.bb[0] + m * 2, p.bb[3] - p.bb[1] + m * 2, k, p.draw);
      if (p.alt) p.sprAlt = sprite(p.bb[0] - m, p.bb[1] - L.hump - m, p.bb[2] - p.bb[0] + m * 2, p.bb[3] - p.bb[1] + L.hump + m * 2, k, p.alt);
    }
    this.parts = parts; this.P = byId;
    var bz = parts.slice(0); bz.sort(function (a, b) { return a.z - b.z; });
    this.bakeOrder = bz;
    this.craneJobs = [];
    for (i = 0; i < parts.length; i++) if (parts[i].inn.via === 'crane') this.craneJobs.push(parts[i]);
    this.craneJobs.sort(function (a, b) { return a.inn.t0 - b.inn.t0; });
  };

  /* Glas-Overlay der Frontlinse */
  KursAnim.prototype.glassFn = function (c, X, Y, RG) {
    c.save();
    c.beginPath(); c.arc(X, Y, RG, 0, TAU); c.clip();
    var g = c.createRadialGradient(X, Y, RG * 0.4, X, Y, RG);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(60,40,140,.12)');
    g.addColorStop(0.92, 'rgba(40,120,110,.18)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = g; c.fillRect(X - RG, Y - RG, RG * 2, RG * 2);
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = RG * 0.07;
    c.beginPath(); c.arc(X, Y, RG * 0.84, Math.PI * 1.04, Math.PI * 1.46); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = RG * 0.035;
    c.beginPath(); c.arc(X, Y, RG * 0.66, Math.PI * 1.1, Math.PI * 1.34); c.stroke();
    c.strokeStyle = 'rgba(242,181,68,.5)'; c.lineWidth = RG * 0.03;
    c.beginPath(); c.arc(X, Y, RG * 0.86, 0.15, 0.7); c.stroke();
    c.strokeStyle = 'rgba(180,120,255,.25)'; c.lineWidth = RG * 0.05;
    c.beginPath(); c.arc(X, Y, RG * 0.5, 0.35, 1.05); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.08)';
    c.save(); c.translate(X, Y); c.rotate(-0.6); rr(c, -RG * 0.55, -RG * 0.78, RG * 0.5, RG * 0.26, RG * 0.08); c.fill(); c.restore();
    var r = makeRnd(77);
    for (var i = 0; i < 18; i++) {
      var a = r() * TAU, d = Math.sqrt(r()) * RG * 0.9;
      c.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.5).toFixed(2) + ')';
      c.beginPath(); c.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d, 0.4 + r() * 0.8, 0, TAU); c.fill();
    }
    c.restore();
  };

  /* Blende (Lamellen) */
  KursAnim.prototype.iris = function (c, X, Y, Rr, open) {
    var n = 7, rot = 0.3 + open * 1.1, a = Rr * (0.12 + 0.74 * open), i;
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
      c.fillStyle = i % 2 ? '#141a2a' : '#0d121f'; c.fill();
      c.strokeStyle = 'rgba(150,170,220,.25)'; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(v[i][0], v[i][1]); c.lineTo(v[i][0] - d[i][0] * E, v[i][1] - d[i][1] * E); c.stroke();
    }
    c.beginPath();
    for (i = 0; i < n; i++) c[i ? 'lineTo' : 'moveTo'](v[i][0], v[i][1]);
    c.closePath();
    var og = c.createRadialGradient(X - a * 0.2, Y - a * 0.2, 0, X, Y, a * 1.1);
    og.addColorStop(0, '#2f56a8'); og.addColorStop(0.6, '#13285e'); og.addColorStop(1, '#081333');
    c.fillStyle = og; c.fill();
    c.strokeStyle = 'rgba(242,181,68,.4)'; c.lineWidth = 0.8; c.stroke();
    c.restore();
    return a;
  };

  /* Röntgen-Ebene: Innenleben in Cyan (einmal vorgerendert) */
  KursAnim.prototype.buildXray = function () {
    var L = this.L, X = L.camL, Y = L.camT, W = L.cw, H = L.ch, R = L.R, lx = L.lx, ly = L.ly;
    this.xray = sprite(X - 6, Y - L.hump - 6, W + 12, H + L.hump + 12, this.k, function (c) {
      var i;
      rr(c, X, Y, W, H, W * 0.05);
      c.fillStyle = 'rgba(6,28,60,.93)'; c.fill();
      c.save(); rr(c, X, Y, W, H, W * 0.05); c.clip();
      c.strokeStyle = 'rgba(120,200,255,.08)'; c.lineWidth = 0.6; c.beginPath();
      for (i = X; i < X + W; i += 8) { c.moveTo(i, Y); c.lineTo(i, Y + H); }
      for (i = Y; i < Y + H; i += 8) { c.moveTo(X, i); c.lineTo(X + W, i); }
      c.stroke();
      var both = function (fn) {
        c.lineWidth = 3.2; c.strokeStyle = 'rgba(140,230,255,.18)'; c.beginPath(); fn(); c.stroke();
        c.lineWidth = 1; c.strokeStyle = 'rgba(160,235,255,.95)'; c.beginPath(); fn(); c.stroke();
      };
      both(function () { rr(c, X + 6, Y + 6, W - 12, H - 12, W * 0.04); });
      both(function () { c.moveTo(X + W * 0.18, Y + 8); c.lineTo(X + W * 0.18, Y + H - 8); c.moveTo(X + W * 0.86, Y + 8); c.lineTo(X + W * 0.86, Y + H - 8); });
      var pw = W * 0.5, ph = H * 0.66;
      both(function () { c.rect(lx - pw / 2, ly - ph / 2, pw, ph); });
      c.strokeStyle = 'rgba(140,230,255,.45)'; c.lineWidth = 0.6;
      var r3 = makeRnd(41);
      for (i = 0; i < 30; i++) {
        var x = lx - pw / 2 + r3() * pw, y = ly - ph / 2 + r3() * ph;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r3() - 0.5) * 40, y); c.lineTo(x + (r3() - 0.5) * 40, y + (r3() - 0.5) * 30); c.stroke();
      }
      both(function () { c.rect(lx - R * 0.53, ly - R * 0.39, R * 1.06, R * 0.78); });
      both(function () { c.rect(lx - R * 0.42, ly - R * 0.29, R * 0.84, R * 0.58); });
      c.strokeStyle = 'rgba(140,230,255,.35)'; c.lineWidth = 0.5; c.beginPath();
      for (i = 0; i < 6; i++) { var yy = ly - R * 0.29 + i * R * 0.58 / 6; c.moveTo(lx - R * 0.42, yy); c.lineTo(lx + R * 0.42, yy); }
      c.stroke();
      both(function () { c.rect(X + W * 0.035, Y + H * 0.24, W * 0.11, H * 0.56); });
      c.strokeStyle = 'rgba(140,230,255,.5)'; c.lineWidth = 0.6; c.beginPath();
      for (i = 1; i < 4; i++) { c.moveTo(X + W * 0.035, Y + H * (0.24 + i * 0.14)); c.lineTo(X + W * 0.145, Y + H * (0.24 + i * 0.14)); }
      c.stroke();
      both(function () { c.rect(X + W * 0.185, Y + H * 0.58, W * 0.055, W * 0.07); });
      both(function () { c.arc(lx, ly, R * 1.08, 0, TAU); c.moveTo(lx + R * 0.9, ly); c.arc(lx, ly, R * 0.9, 0, TAU); });
      /* versteckter Arbeiter, der winkt */
      var bx = X + W * 0.72, by = Y + H * 0.86, sc = 1.3;
      both(function () {
        c.moveTo(bx + 6.9 * sc, by - 25 * sc); c.arc(bx, by - 25 * sc, 6.9 * sc, 0, TAU);
        c.moveTo(bx + 6.5 * sc, by - 12.4 * sc); ellPath(c, bx, by - 12.4 * sc, 6.5 * sc, 7 * sc);
        c.moveTo(bx - 3 * sc, by - 6 * sc); c.lineTo(bx - 3 * sc, by); c.moveTo(bx + 3 * sc, by - 6 * sc); c.lineTo(bx + 3 * sc, by);
        c.moveTo(bx + 5 * sc, by - 15 * sc); c.lineTo(bx + 11 * sc, by - 23 * sc);
        c.moveTo(bx, by - 32 * sc); c.lineTo(bx + 1.5, by - 37 * sc);
      });
      c.fillStyle = 'rgba(255,230,160,1)'; c.beginPath(); c.arc(bx + 1.5, by - 25 * sc, 2, 0, TAU); c.fill();
      c.restore();
    });
  };

  /* ---------- Cache: Hintergrund + alle fertig montierten Teile ---------- */
  KursAnim.prototype.installed = function (p, s) {
    return s >= p.ts && !(p.out && s >= p.out.t0);
  };
  KursAnim.prototype.bake = function (s) {
    var sig = '', i, p, bo = this.bakeOrder;
    for (i = 0; i < bo.length; i++) { p = bo[i]; if (!p.dyn && this.installed(p, s)) sig += i + ','; }
    if (sig === this.bakedSig) return;
    this.bakedSig = sig;
    this.bakes = (this.bakes || 0) + 1;
    var c = this.cache.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.bg, 0, 0);
    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    for (i = 0; i < bo.length; i++) {
      p = bo[i];
      if (!p.dyn && this.installed(p, s)) c.drawImage(p.spr.cv, p.spr.x, p.spr.y, p.spr.w, p.spr.h);
    }
  };

  /* ================================================================
     Roboter
     o: f (Blickrichtung -1/0/1), wp (Laufphase), la/ra (Armwinkel),
        tilt, bob, back (Rückansicht), smile, hat, sit, hover, ant, eye
     ================================================================ */
  KursAnim.prototype.bot = function (c, x, y, s, o) {
    var S = this.SP, i;
    if (this.cheer > 0 && !o.noCheer) {
      var ph = x * 0.21 + this.t * 8;
      o.la = Math.PI - 0.35 + Math.sin(ph) * 0.35; o.ra = -(Math.PI - 0.35) + Math.sin(ph) * 0.35;
      o.smile = true; o.wp = null; o.legs = null; o.tilt = 0; o.back = false; o.f = 0; o.ht = Math.sin(ph * 0.5) * 0.1;
      o.fall = false; o.blink = false;
      if (!o.hover && !o.sit) y -= Math.abs(Math.sin(ph * 0.5)) * 7 * this.cheer * s;
      o.tool = null; o.item = null;
    }
    var f = o.f || 0, bob = o.bob || 0;
    s *= this.bs;
    c.save(); c.translate(x, y); c.scale(s, s);
    if (!o.noShadow && !o.hover) { c.fillStyle = 'rgba(0,0,0,.38)'; oval(c, 0, 0.6, 8.5, 2.2); c.fill(); }
    if (o.fall) c.translate(0, -Math.max(0, Math.sin(o.tilt || 0)) * 5.5);
    if (o.tilt) c.rotate(o.tilt);
    c.lineCap = 'round';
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
    if (side) hands[0] = arm(f * 0.6, la, o.armLen, true);
    c.drawImage(S.body.cv, S.body.x, S.body.y, S.body.w, S.body.h);
    if (o.item) o.item(c);
    if (side) hands[1] = arm(-f * 0.6, ra, o.armLen, false, true);
    else { hands[0] = arm(-5.2, la, o.armLen); hands[1] = arm(5.2, ra, o.armLen); }
    c.save();
    if (o.ht) { c.translate(0, -20); c.rotate(o.ht); c.translate(0, 20); }
    var ant = o.ant || 0;
    c.strokeStyle = '#c3cddd'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, -31.4); c.quadraticCurveTo(ant * 0.3, -34, ant, -36.4); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(ant, -36.6, 1.15, 0, TAU); c.fill();
    c.drawImage(S.head.cv, S.head.x, S.head.y, S.head.w, S.head.h);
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
    if (o.hat) c.drawImage(S.hat.cv, S.hat.x, S.hat.y, S.hat.w, S.hat.h);
    c.restore();
    if (o.tool) o.tool(c, hands);
    c.restore();
    var out = [];
    for (i = 0; i < 2; i++) if (hands[i]) out[i] = [x + hands[i][0] * s, y + (hands[i][1] + bob) * s];
    return out;
  };

  KursAnim.prototype.platform = function (c, x, y, wdt, t) {
    var S = this.SP;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 31) * Math.sin(t * 17);
    c.drawImage(S.glow, x - wdt * 0.5, y - 2, wdt, wdt * 0.6);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#26314f'; rr(c, x - wdt / 2, y - 1, wdt, 5, 2.5); c.fill();
    c.fillStyle = '#d9dfea'; rr(c, x - wdt / 2, y - 1.5, wdt, 2, 1); c.fill();
    c.fillStyle = GOLD; c.fillRect(x - wdt / 2 + 3, y + 2.4, 2, 1); c.fillRect(x + wdt / 2 - 5, y + 2.4, 2, 1);
    c.fillStyle = '#ffe3a3'; oval(c, x, y + 4.5, wdt * 0.18, 1); c.fill();
  };

  KursAnim.prototype.star4 = function (c, x, y, r, a) {
    if (a <= 0) return;
    c.globalAlpha = Math.min(1, a);
    c.fillStyle = '#ffe3a3';
    c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
    c.globalAlpha = 1;
  };

  /* Hebestrahl */
  KursAnim.prototype.beam = function (c, x, yb, yt, wd, a, t) {
    if (a <= 0 || yb <= yt) return;
    c.globalCompositeOperation = 'lighter';
    var g = c.createLinearGradient(x - wd, 0, x + wd, 0);
    g.addColorStop(0, 'rgba(242,181,68,0)'); g.addColorStop(0.5, 'rgba(242,181,68,' + (0.28 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(242,181,68,0)');
    c.fillStyle = g; c.fillRect(x - wd, yt, wd * 2, yb - yt);
    c.strokeStyle = 'rgba(255,227,163,' + (0.5 * a).toFixed(3) + ')'; c.lineWidth = 0.8;
    for (var i = 0; i < 4; i++) {
      var q = ((t * 0.9 + i / 4) % 1), yy = lerp(yb, yt, q);
      oval(c, x, yy, wd * 0.55 * (1 - q * 0.3), 2); c.stroke();
    }
    c.globalAlpha = Math.min(1, a); c.drawImage(this.SP.glow, x - wd, yb - 8, wd * 2, 16); c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  };

  /* ================================================================
     Lieferwege
     ================================================================ */
  KursAnim.prototype.carryY = function (p, rot) {
    var half = Math.abs(Math.sin(rot)) > 0.5 ? p.hw : p.hh;
    return this.L.lane - 33 * 0.9 * this.bs - half;
  };
  KursAnim.prototype.startX = function (side, p) {
    var half = Math.max(p.hw, p.hh);
    return side < 0 ? -half - 50 : this.L.w + half + 50;
  };

  KursAnim.prototype.poseIn = function (p, s) {
    var n = p.inn, L = this.L, q, x, y, rot = 0, fl = 1;
    if (n.via === 'carry') {
      var tw = n.ts - n.rise, sx = this.startX(n.side, p), r0 = n.rot0 || 0;
      if (s < tw) {
        q = seg(s, n.t0, tw); x = lerp(sx, p.cx, q);
        return { x: x, y: this.carryY(p, r0) + Math.abs(Math.sin(x * 0.12)) * 0.8, rot: r0, fl: 1, beam: 0, stage: 0, q: q };
      }
      q = seg(s, tw, n.ts);
      var qa = n.flip ? seg(q, 0.35, 1) : q;
      y = lerp(this.carryY(p, r0), p.cy, easeIO(qa)); rot = lerp(r0, 0, easeIO(q));
      if (n.flip) fl = Math.cos(seg(q, 0, 0.35) * Math.PI);
      return { x: p.cx, y: y, rot: rot, fl: fl, beam: n.drop ? 0 : Math.sin(q * Math.PI) * 0.9 + 0.1, stage: 1, q: q };
    }
    if (n.via === 'hover') {
      var hx0 = this.startX(n.side, p), hy0 = Math.min(p.cy - 70, 300);
      q = easeIO(seg(s, n.t0, n.ts));
      var cxp = (hx0 + p.cx) / 2, cyp = Math.min(hy0, p.cy) - 70;
      x = (1 - q) * (1 - q) * hx0 + 2 * (1 - q) * q * cxp + q * q * p.cx;
      y = (1 - q) * (1 - q) * hy0 + 2 * (1 - q) * q * cyp + q * q * p.cy;
      return { x: x, y: y, rot: Math.sin(q * Math.PI) * 0.08 * -n.side, fl: 1, q: q };
    }
    if (n.via === 'belt') {
      var tb = n.ts - n.rise, by = L.CY - p.hh;
      if (s < tb) return { x: p.cx - (tb - s) * BELT, y: by, rot: 0, fl: 1, beam: 0, stage: 0 };
      q = seg(s, tb, n.ts);
      return { x: p.cx, y: lerp(by, p.cy, easeIO(q)), rot: 0, fl: 1, beam: Math.sin(q * Math.PI) * 0.9 + 0.1, stage: 1, q: q };
    }
    return null;
  };

  /* Kran: welcher Auftrag läuft gerade? */
  KursAnim.prototype.craneState = function (s) {
    var L = this.L, jobs = this.craneJobs, i, p, n, st = { tx: L.w + 80, hy: L.yTop, part: null, pose: null };
    for (i = 0; i < jobs.length; i++) {
      p = jobs[i]; n = p.inn;
      if (s < n.t0 || s > n.ts + 2.3) continue;
      var hang = p.hh + 8, travelEnd = n.t0 + 1.9, sx = L.w + p.hw + 40;
      if (s < travelEnd) {
        var q = easeIO(seg(s, n.t0, travelEnd));
        st.tx = lerp(sx, p.cx, q); st.hy = L.yTop;
        st.part = p; st.pose = { x: st.tx, y: L.yTop + hang, rot: Math.sin((s - n.t0) * 3.2) * 0.05 * (1 - q), fl: 1 };
      } else if (s < n.ts) {
        var q2 = easeIO(seg(s, travelEnd, n.ts));
        st.tx = p.cx; st.hy = lerp(L.yTop, p.cy - hang, q2);
        st.part = p; st.pose = { x: p.cx, y: st.hy + hang, rot: Math.sin((s - n.t0) * 3.2) * 0.02 * (1 - q2), fl: 1 };
      } else {
        var q3 = easeIO(seg(s, n.ts, n.ts + 0.7)), q4 = easeIO(seg(s, n.ts + 0.7, n.ts + 2.3));
        st.hy = lerp(p.cy - hang, L.yTop, q3); st.tx = lerp(p.cx, L.w + 80, q4);
      }
      return st;
    }
    return st;
  };

  KursAnim.prototype.drawPart = function (c, p, pose, alpha) {
    var spr = (pose.showAlt && p.sprAlt) ? p.sprAlt : p.spr;
    var sx = Math.abs(pose.fl == null ? 1 : pose.fl);
    c.save();
    c.translate(pose.x, pose.y);
    if (pose.rot) c.rotate(pose.rot);
    c.scale(Math.max(0.04, sx), 1);
    if (alpha != null) c.globalAlpha = alpha;
    c.drawImage(spr.cv, spr.x - p.cx, spr.y - p.cy, spr.w, spr.h);
    c.restore();
  };

  /* ================================================================
     Schritt: Funken, Konfetti, Einrast-Effekte
     ================================================================ */
  KursAnim.prototype.emit = function (x, y, n, dir, floorY, spread, speed) {
    if (this.sparks.length > 300) return;
    for (var i = 0; i < n; i++) {
      var a = (dir == null ? -Math.PI / 2 : dir) + (Math.random() - 0.5) * (spread || 2.6);
      var v = (40 + Math.random() * 110) * (speed || 1);
      this.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: 0.35 + Math.random() * 0.6, fy: floorY || 600 });
    }
  };
  KursAnim.prototype.snapFx = function (p) {
    var L = this.L, kind = p.fx, i;
    this.rings.push({ x: p.cx, y: p.cy, r: Math.min(Math.max(p.hw, p.hh), 60), l: 0, m: 0.5 });
    if (kind === 'big') {
      this.rings.push({ x: p.cx, y: p.cy, r: 30, l: 0, m: 1.1, big: true });
      this.emit(p.cx, p.cy, 40, null, L.CGY + 8, TAU, 1.4);
    } else if (kind === 'edge') {
      for (i = 0; i < 10; i++) {
        var u = i / 10, ex = lerp(p.bb[0], p.bb[2], u);
        this.emit(ex, i % 2 ? p.bb[1] + 4 : p.bb[3] - 4, 3, null, L.CGY + 8, 2.4);
      }
    } else if (kind === 'ring') {
      for (i = 0; i < 12; i++) {
        var a = i / 12 * TAU, rr2 = Math.min(p.hw, p.hh) * 0.92;
        this.emit(p.cx + Math.cos(a) * rr2, p.cy + Math.sin(a) * rr2, 1, a, L.CGY + 8, 0.6);
      }
    } else {
      this.emit(p.cx, p.bb[3] - 2, 10, null, L.CGY + 8, 2.2);
    }
  };

  KursAnim.prototype.step = function (dt) {
    var sp = this.sparks, i, p, L = this.L;
    for (i = sp.length - 1; i >= 0; i--) {
      p = sp[i]; p.l += dt;
      if (p.l > p.m) { sp[i] = sp[sp.length - 1]; sp.pop(); continue; }
      p.px = p.x; p.py = p.y;
      p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > p.fy) { p.y = p.fy; p.vy *= -0.35; p.vx *= 0.6; }
    }
    for (i = this.puffs.length - 1; i >= 0; i--) { this.puffs[i].l += dt; if (this.puffs[i].l > 0.7) this.puffs.splice(i, 1); }
    for (i = this.rings.length - 1; i >= 0; i--) { this.rings[i].l += dt; if (this.rings[i].l > this.rings[i].m) this.rings.splice(i, 1); }
    var cf = this.confetti;
    for (i = cf.length - 1; i >= 0; i--) {
      p = cf[i]; p.l += dt;
      p.vy += 90 * dt; p.vx *= (1 - 1.2 * dt); p.vy *= (1 - 1.1 * dt);
      p.x += (p.vx + Math.sin(p.l * 4 + p.ph) * 14) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.y > 610 || p.l > 6) { cf[i] = cf[cf.length - 1]; cf.pop(); }
    }
    var s = this.S(), ps = this.prevS;
    if (ps < 0 || s < ps) { ps = s - dt * RATE; if (s < 1) { this.sparks.length = 0; this.confetti.length = 0; } }
    for (i = 0; i < this.parts.length; i++) {
      p = this.parts[i];
      if (ps < p.ts && s >= p.ts) this.snapFx(p);
      if (p.out && ps < p.out.t0 && s >= p.out.t0) this.emit(p.cx, p.cy, 6, null, L.CGY + 8, TAU);
    }
    /* Schweißen der Streben */
    var br = this.P.braces, ln = br.inn.line;
    if (s >= br.inn.t0 && s < br.ts) {
      var q = seg(s, br.inn.t0, br.ts);
      this.weldPt = [lerp(ln[0][0], ln[1][0], (q * 3) % 1), lerp(ln[0][1], ln[1][1], (q * 3) % 1)];
    } else if (s >= br.out.t0 && s < br.out.t1) {
      var q5 = seg(s, br.out.t0, br.out.t1);
      this.weldPt = [lerp(ln[0][0], ln[1][0], (q5 * 2) % 1), lerp(ln[0][1], ln[1][1], (q5 * 2) % 1)];
    } else this.weldPt = null;
    if (this.weldPt && Math.random() < 0.8) this.emit(this.weldPt[0], this.weldPt[1], 2, -Math.PI / 2, L.sbot, 2.8);
    if (this.weld1) this.emit(this.weld1[0], this.weld1[1], Math.random() < 0.7 ? 2 : 1, -Math.PI * 0.75, L.d1, 2.4);
    if (ps < 58.3 && s >= 58.3) this.confettiBurst();
    if (s > 58.3 && s < 60.6 && Math.random() < 0.7) this.confettiRain(2);
    this.prevS = s;
  };

  KursAnim.prototype.confettiBurst = function () {
    var L = this.L, cols = [GOLD, '#ffe3a3', '#ffffff', '#9ec2ff', '#c98a1c'];
    for (var side = -1; side <= 1; side += 2) {
      var ox = side < 0 ? L.camL - 20 : L.camR + 20, oy = L.CGY;
      for (var i = 0; i < 60; i++) {
        var a = -Math.PI / 2 - side * (0.25 + Math.random() * 0.75), v = 200 + Math.random() * 240;
        this.confetti.push({ x: ox, y: oy, vx: Math.cos(a) * v * 1.1, vy: Math.sin(a) * v, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, l: 0, ph: Math.random() * TAU, c: cols[i % cols.length], s: 2 + Math.random() * 2.5 });
      }
    }
  };
  KursAnim.prototype.confettiRain = function (n) {
    var cols = [GOLD, '#ffe3a3', '#ffffff', '#9ec2ff'];
    for (var i = 0; i < n; i++) this.confetti.push({ x: Math.random() * this.L.w, y: -10, vx: 0, vy: 30 + Math.random() * 40, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10, l: 0, ph: Math.random() * TAU, c: cols[i % cols.length], s: 2 + Math.random() * 2 });
  };

  /* ================================================================
     Zeichnen
     ================================================================ */
  KursAnim.prototype.draw = function () {
    var c = this.ctx, k = this.k, s = this.S();
    if (!this.bg) return;
    this.bake(s);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.cache, 0, 0);
    c.setTransform(k, 0, 0, k, 0, 0);
    this.cheer = s > 58.2 && s < 61.4 ? clamp(Math.min((s - 58.2) / 0.3, (61.4 - s) / 0.4), 0, 1) : 0;
    this.drawSky(c, s);
    this.drawLensLive(c, s);
    this.drawXray(c, s);
    this.drawScaffoldCrew(c, s);
    this.drawBackCrew(c, s);
    this.drawHoverAndWeld(c, s);
    this.drawCrane(c, s);
    this.drawCarries(c, s);
    this.drawPopOut(c, s);
    this.drawStumbler(c);
    this.drawConveyor(c, s);
    this.drawSparks(c);
    this.drawCrowd(c, s);
    this.drawFront(c, s);
    put(c, this.fgL, 0, 0); put(c, this.fgR, this.L.w - this.fgR.w, 0);
    this.drawConfetti(c);
    this.drawFinale(c, s);
    this.drawWipe(c, s);
  };

  KursAnim.prototype.drawSky = function (c, s) {
    var L = this.L, S = this.SP, t = this.t, i;
    for (i = 0; i < this.tw.length; i++) {
      var st = this.tw[i], a = 0.5 + 0.5 * Math.sin(t * st[3] + st[2]);
      if (a < 0.25) continue;
      var r = st[4] * (0.8 + a * 1.4);
      c.globalAlpha = a * 0.8;
      c.strokeStyle = '#dfe8ff'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(st[0] - r * 2.2, st[1]); c.lineTo(st[0] + r * 2.2, st[1]);
      c.moveTo(st[0], st[1] - r * 2.2); c.lineTo(st[0], st[1] + r * 2.2); c.stroke();
      c.drawImage(S.wglow, st[0] - r * 1.5, st[1] - r * 1.5, r * 3, r * 3);
    }
    c.globalAlpha = 1;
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
    /* Schwebe-Schlitten im Hintergrund */
    var SL = 30, sq = (t % SL) / SL, slx = lerp(L.w + 90, -90, sq);
    var sly = (L.narrow ? 150 : 124) + Math.sin(t * 1.1) * 3, slw = 56;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 23);
    c.drawImage(S.glow, slx - slw * 0.45 - 8, sly + 2, 16, 16); c.drawImage(S.glow, slx + slw * 0.45 - 8, sly + 2, 16, 16);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    put(c, S.crateS, slx - 2, sly - 1, 1.1);
    this.bot(c, slx - slw * 0.34, sly, 0.55, { f: -1, la: -0.4, ra: Math.sin(t * 1.7) > 0.6 ? -2.6 + Math.sin(t * 14) * 0.3 : 0.3, ant: Math.sin(t * 3), noShadow: true, hat: true });
    this.bot(c, slx + slw * 0.34, sly, 0.5, { f: -1, la: 0.3, ra: -0.3, noShadow: true, ant: Math.sin(t * 2.5), blink: (t % 4.3) < 0.15 });
    c.fillStyle = '#26314f'; rr(c, slx - slw / 2, sly - 1, slw, 5, 2.5); c.fill();
    c.fillStyle = '#d9dfea'; rr(c, slx - slw / 2, sly - 1.6, slw, 2, 1); c.fill();
    c.fillStyle = GOLD; c.fillRect(slx - slw / 2 + 6, sly + 2.4, slw - 12, 0.9);
    /* Foto-Drohne */
    var dx = (L.narrow ? L.w * 0.26 : L.camL - 90) + Math.sin(t * 0.45) * 22;
    var dy = (L.narrow ? L.camT - 120 : L.camT - 50) + Math.sin(t * 0.9) * 8;
    var face = L.lx > dx ? 1 : -1, fl2 = t % 6.5;
    var dh = this.bot(c, dx, dy, 0.72, {
      f: face, hover: true, la: 1.5 * face, ra: 1.2 * face, ant: Math.sin(t * 3),
      smile: fl2 > 0.2 && fl2 < 1, blink: fl2 < 0.2,
      tool: function (c2, h) {
        var hp = h[0] || h[1]; if (!hp) return;
        c2.fillStyle = '#1b1f2a'; rr(c2, hp[0] - 1, hp[1] - 4, 7, 5, 1); c2.fill();
        c2.fillStyle = '#5b6274'; c2.fillRect(hp[0] + 1, hp[1] - 5.2, 2.2, 1.2);
        c2.fillStyle = '#0b1430'; c2.beginPath(); c2.arc(hp[0] + 2.6, hp[1] - 1.5, 1.6, 0, TAU); c2.fill();
        c2.strokeStyle = GOLD; c2.lineWidth = 0.5; c2.stroke();
      }
    });
    if (fl2 < 0.35 && !this.cheer) {
      var hp = dh[0] || dh[1] || [dx, dy - 15], fq = fl2 / 0.35, fxx = hp[0] + face * 3, fyy = hp[1] - 2;
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 1 - fq;
      c.drawImage(S.wglow, fxx - 36, fyy - 36, 72, 72);
      c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.beginPath();
      for (var i2 = 0; i2 < 8; i2++) { var a2 = i2 / 8 * TAU; c.moveTo(fxx + Math.cos(a2) * 5, fyy + Math.sin(a2) * 5); c.lineTo(fxx + Math.cos(a2) * (10 + fq * 12), fyy + Math.sin(a2) * (10 + fq * 12)); }
      c.stroke();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  };

  /* Objektiv-Innenleben (Blende, Linsen), Sensor-Glanz, Verschluss-Test, Boot */
  KursAnim.prototype.drawLensLive = function (c, s) {
    var L = this.L, P = this.P, S = this.SP, t = this.t, X = L.lx, Y = L.ly, RG = L.RG;
    if (this.installed(P.sensor, s) && s < P.elem1.ts) {
      var A = L.sensorA, q = ((t * 0.35) % 1);
      c.save(); c.beginPath(); c.rect(A[0], A[1], A[2], A[3]); c.clip();
      c.globalCompositeOperation = 'lighter';
      var gx = A[0] - A[2] * 0.4 + q * A[2] * 1.8;
      var g = c.createLinearGradient(gx - 20, A[1], gx + 20, A[1] + A[3]);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(200,255,240,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(A[0], A[1], A[2], A[3]);
      c.globalCompositeOperation = 'source-over';
      c.restore();
    }
    if (s > 29.8 && s < 30.8 && this.installed(P.shutter, s)) {
      var B = L.shutterA, u = seg(s, 29.8, 30.8);
      var cover = u < 0.3 ? easeIO(u / 0.3) : (u < 0.55 ? 1 : 1 - easeIO((u - 0.55) / 0.45));
      c.save(); c.beginPath(); c.rect(B[0], B[1], B[2], B[3]); c.clip();
      var n = 5, bh = B[3] / n;
      for (var i = 0; i < n; i++) {
        var yy = B[1] + B[3] - (n - i) * bh * cover;
        c.fillStyle = i % 2 ? '#262b38' : '#1d212c'; c.fillRect(B[0], yy, B[2], bh + 0.5);
        c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(B[0], yy, B[2], 0.6);
      }
      c.restore();
    }
    var boot = s > 56.8 && s < 61.6;
    if (this.installed(P.blades, s)) {
      var open = 0.42 + 0.08 * Math.sin(t * 0.6);
      if (s < P.blades.ts + 1.2) open = 0.12 + 0.36 * easeOutBack(seg(s, P.blades.ts, P.blades.ts + 1.2));
      if (boot) open = (s < 58 ? 0.35 + 0.22 * Math.sin((s - 56.8) * 6) : 0.5) - (s > 58 && s < 58.3 ? 0.35 : 0);
      var a = this.iris(c, X, Y, RG * 0.96, clamp(open, 0.05, 0.95));
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.35 * (0.6 + 0.4 * Math.sin(t * 2.1));
      c.drawImage(S.glow, X - a * 0.7, Y - a * 0.7, a * 1.4, a * 1.4);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    if (this.installed(P.elem2, s)) c.drawImage(P.elem2.spr.cv, P.elem2.spr.x, P.elem2.spr.y, P.elem2.spr.w, P.elem2.spr.h);
    if (this.installed(P.elem3, s)) {
      c.drawImage(P.elem3.spr.cv, P.elem3.spr.x, P.elem3.spr.y, P.elem3.spr.w, P.elem3.spr.h);
      c.save(); c.beginPath(); c.arc(X, Y, RG, 0, TAU); c.clip();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16;
      var gx2 = X + Math.cos(t * 0.35) * RG * 0.5, gy2 = Y - RG * 0.45 + Math.sin(t * 0.35) * RG * 0.15;
      c.drawImage(S.wglow, gx2 - RG * 0.5, gy2 - RG * 0.5, RG, RG);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.restore();
    }
    if (this.installed(P.front, s)) {
      var on = boot ? ((t % 0.5) < 0.25 || s > 57.6) : ((t % 2.4) < 0.18);
      if (on) {
        c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(L.ledX, L.ledY, L.cw * 0.012, 0, TAU); c.fill();
        c.globalCompositeOperation = 'lighter'; c.drawImage(S.glow, L.ledX - 9, L.ledY - 9, 18, 18); c.globalCompositeOperation = 'source-over';
      }
    }
    if (boot && this.installed(P.top, s)) {
      var lq = seg(s, 57.0, 57.5), lc = L.lcd;
      c.fillStyle = 'rgba(242,181,68,' + (0.85 * lq).toFixed(2) + ')'; c.fillRect(lc[0], lc[1], lc[2], lc[3]);
      c.fillStyle = 'rgba(10,13,20,.85)';
      for (var j = 0; j < 4; j++) if (lq > j * 0.25) c.fillRect(lc[0] + 2 + j * lc[2] * 0.22, lc[1] + 1.5, lc[2] * 0.14, lc[3] - 3);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = lq * 0.4;
      c.drawImage(S.glow, lc[0] - 10, lc[1] - 14, lc[2] + 20, lc[3] + 28);
      c.globalAlpha = 1;
      var rq = seg(s, 56.9, 57.9);
      if (rq > 0 && rq < 1) {
        c.strokeStyle = 'rgba(255,227,163,' + Math.sin(rq * Math.PI).toFixed(2) + ')'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(X, Y, L.R * 0.855, -Math.PI / 2, -Math.PI / 2 + rq * TAU); c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
    }
  };

  KursAnim.prototype.drawXray = function (c, s) {
    var L = this.L, S = this.SP, t = this.t;
    if (s < 37.6 || s > 40.6) return;
    var q = seg(s, 37.8, 40.2), xs = lerp(L.camL - 20, L.camR + 20, easeIO(q));
    var fade = Math.min(seg(s, 37.6, 37.9), 1 - seg(s, 40.3, 40.6));
    var bw = L.cw * 0.22;
    c.save();
    c.beginPath(); c.rect(xs - bw, L.camT - L.hump - 6, bw * 2, L.ch + L.hump + 12); c.clip();
    c.globalAlpha = fade;
    put(c, this.xray, 0, 0);
    c.restore();
    c.globalAlpha = fade;
    c.globalCompositeOperation = 'lighter';
    var g = c.createLinearGradient(xs - bw, 0, xs + 2, 0);
    g.addColorStop(0, 'rgba(90,200,255,0)'); g.addColorStop(1, 'rgba(90,200,255,.22)');
    c.fillStyle = g; c.fillRect(xs - bw, L.camT - 6, bw + 2, L.ch + 12);
    c.fillStyle = 'rgba(200,250,255,.9)'; c.fillRect(xs - 1, L.camT - 14, 2, L.ch + 28);
    c.drawImage(S.cglow, xs - 12, L.camT - 26, 24, 24); c.drawImage(S.cglow, xs - 12, L.camB - 10, 24, 24);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillStyle = '#26314f'; rr(c, xs - 7, L.camT - 18, 14, 5, 2); c.fill();
    this.bot(c, xs, L.camT - 20 + Math.sin(t * 3) * 1.5, 0.66, { f: 0, hover: true, la: 0.25, ra: -0.25, ant: Math.sin(t * 4), eye: 1.6, noCheer: true });
  };

  /* der vergessene Arbeiter klettert aus dem Gehäuse */
  KursAnim.prototype.drawPopOut = function (c, s) {
    var L = this.L;
    if (s < 40.3 || s > 42.4) return;
    var x0 = L.camL + L.cw * 0.72, y0 = L.camT;
    var q1 = seg(s, 40.3, 40.9), q2 = seg(s, 41.5, 42.4), x, y, o = { ant: Math.sin(this.t * 8) * 2, f: 0, noCheer: true };
    if (s < 41.5) {
      x = x0; y = y0 + (1 - easeOutBack(q1)) * 44;
      o.f = s > 41.1 ? 1 : 0; o.ra = s > 40.9 ? Math.PI - 0.7 + Math.sin(this.t * 14) * 0.35 : -0.2; o.smile = s > 40.9; o.ht = 0.15; o.noShadow = true;
      c.save(); c.beginPath(); c.rect(0, 0, L.w, y0 + 0.5); c.clip();
      this.bot(c, x, y, 0.8, o); c.restore();
    } else {
      x = lerp(x0, L.camR + 40, q2); y = lerp(y0, L.lane, q2) - Math.sin(q2 * Math.PI) * 60;
      o.f = 1; o.la = 2.6; o.ra = 2.8; o.tilt = q2 * TAU * 0.9; o.noShadow = true;
      this.bot(c, x, y, 0.8, o);
    }
  };

  KursAnim.prototype.drawScaffoldCrew = function (c, s) {
    var L = this.L, P = this.P, S = this.SP, t = this.t;
    this.weld1 = null;
    var leave = seg(s, 54.6, 55.6);
    var deckOn = function (p) { return s >= p.ts + 0.4 && !(p.out && s >= p.out.t0); };
    if (deckOn(P.deck1) && s < 55.6) {
      var wx = L.sx1 - 10 * this.bs, wy = L.d1;
      if (leave > 0) { wx = lerp(wx, L.sx0 - 30, leave); wy = lerp(L.d1, L.lane, leave) - Math.sin(leave * Math.PI) * 30; }
      var hasBody = s >= P.chassis.ts;
      this.bot(c, wx, wy, 0.9, {
        f: leave > 0 ? -1 : 1, la: leave > 0 ? 2.6 : (hasBody ? 1.45 + Math.sin(t * 1.3) * 0.08 : 0.9 + Math.sin(t * 4) * 0.3), ra: leave > 0 ? 2.8 : -0.1,
        ant: Math.sin(t * 2) * 0.6, noShadow: leave > 0, smile: leave > 0,
        tool: leave > 0 ? null : function (c2, hh) { if (hh[0]) { c2.fillStyle = '#5b6274'; c2.fillRect(hh[0][0], hh[0][1] - 1, 4.6, 2); c2.fillStyle = '#9aa1b0'; c2.fillRect(hh[0][0] + 4, hh[0][1] - 0.6, 1.6, 1.2); } }
      });
      if (hasBody && leave === 0 && !this.cheer && ((t * 0.42) % 1) < 0.62) {
        this.weld1 = [L.camL + 1, L.d1 - 14.6 * 0.9 * this.bs];
        c.globalCompositeOperation = 'lighter';
        var fl = 0.6 + Math.random() * 0.6;
        c.globalAlpha = fl; c.drawImage(S.glow, this.weld1[0] - 14, this.weld1[1] - 14, 28, 28);
        c.globalAlpha = fl * 0.22; c.drawImage(S.glow, this.weld1[0] - 55, this.weld1[1] - 55, 110, 110);
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
    }
    if (deckOn(P.deck2) && s < 55.6) {
      var hm = (t * 1.1) % 1, ang;
      if (hm < 0.45) ang = lerp(1.4, 3.0, ease(hm / 0.45));
      else if (hm < 0.5) ang = lerp(3.0, 1.35, (hm - 0.45) / 0.05);
      else ang = 1.35;
      var hx = L.sx1 - 10 * this.bs, hy = L.d2;
      if (leave > 0) { hx = lerp(hx, L.sx0 - 50, leave); hy = lerp(L.d2, L.lane, leave) - Math.sin(leave * Math.PI) * 30; ang = 2.7; }
      this.bot(c, hx, hy, 0.85, {
        f: leave > 0 ? -1 : 1, la: ang, ra: -0.25, hat: true, noShadow: leave > 0, smile: leave > 0,
        tool: leave > 0 ? null : function (c2, hh) {
          var hp = hh[0]; if (!hp) return;
          c2.save(); c2.translate(hp[0], hp[1]); c2.rotate(-ang + Math.PI / 2 + Math.PI);
          c2.fillStyle = '#c3cddd'; c2.fillRect(-0.6, -6, 1.2, 6);
          c2.fillStyle = GOLD; rr(c2, -2.6, -8, 5.2, 2.6, 0.6); c2.fill();
          c2.restore();
        }
      });
      if (leave === 0 && !this.cheer && hm > 0.48 && hm < 0.55) {
        var hitX = s >= P.chassis.ts ? L.camL + 1 : L.sx1 - 2, hitY = L.d2 - 13 * 0.85 * this.bs;
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 1 - (hm - 0.48) / 0.07;
        c.drawImage(S.glow, hitX - 12, hitY - 12, 24, 24);
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
        if (!this._hitDone) { this.emit(hitX, hitY, 7, -Math.PI * 0.62, L.d2, 1.6); this._hitDone = true; }
      } else this._hitDone = false;
    }
    if (s >= P.ladder.ts + 0.6 && s < 54.6 && L.sw >= 56) {
      var cy = (t % 10), y, f = 0, la, ra;
      var yb = L.CGY + 2, yt = L.d1;
      if (cy < 4) y = lerp(yb, yt + 2, ease(cy / 4));
      else if (cy < 5.4) { y = yt; f = cy < 4.7 ? -1 : 1; }
      else if (cy < 8.4) y = lerp(yt + 2, yb, ease((cy - 5.4) / 3));
      else y = yb;
      var climbing = (cy < 4 || (cy > 5.4 && cy < 8.4)), ph = y * 0.5;
      if (climbing) { la = Math.PI - 0.5 + Math.sin(ph) * 0.35; ra = -Math.PI + 0.5 + Math.sin(ph) * 0.35; } else { la = 0.2; ra = -0.2; }
      this.bot(c, L.ladderX, y, 0.8, {
        f: f, back: climbing, la: la, ra: ra, legs: climbing ? [Math.sin(ph) * 1.4, -Math.sin(ph) * 1.4] : null,
        noShadow: climbing, ant: Math.sin(t * 3) * 0.8, smile: !climbing && cy > 8.4
      });
    }
    if (this.weldPt) {
      var wp = this.weldPt;
      this.bot(c, wp[0] + 12, wp[1] + 16, 0.6, { f: -1, hover: true, la: -1.3, ra: -0.6, ant: Math.sin(t * 5), noCheer: true });
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.6 + Math.random() * 0.5; c.drawImage(S.glow, wp[0] - 12, wp[1] - 12, 24, 24);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  };

  KursAnim.prototype.drawBackCrew = function (c, s) {
    var L = this.L, t = this.t, w = L.w;
    var nBack = Math.max(1, Math.floor(w / 380));
    for (var b = 0; b < nBack; b++) {
      var dir = b % 2 ? -1 : 1, spd = 11 + b * 3, span = w + 60;
      var xx = ((t * spd + b * 237) % span) - 30; if (dir < 0) xx = w - xx;
      this.bot(c, xx, L.FY + 10, 0.52, { f: dir, wp: t * 7 + b, bob: -Math.abs(Math.sin(t * 7 + b)) * 0.6, la: 0.3 * dir + Math.sin(t * 7) * 0.3, ra: 0.2 * dir - Math.sin(t * 7) * 0.3 });
    }
    var st = this.craneState(s), ang = (st.hy - L.yTop) * 0.09;
    var px = L.wx + Math.cos(ang) * 6, py = L.wy + Math.sin(ang) * 6;
    c.strokeStyle = '#9aa1b0'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(L.wx, L.wy); c.lineTo(px, py); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(px, py, 1.6, 0, TAU); c.fill();
    var Sb = 0.92 * this.bs, bx = L.wx - 10.5 * Sb, by = L.CGY + 4;
    var dx = px - (bx - 0.6 * Sb), dy = py - (by - 15 * Sb);
    var a = Math.atan2(dx, dy), reach = Math.min(10, Math.sqrt(dx * dx + dy * dy) / Sb);
    this.bot(c, bx, by, 0.92, { f: 1, ra: a, la: a - 0.15, armLen: reach, hat: true, ant: Math.sin(t * 2.4) * 0.8, ht: st.part ? 0 : -0.25 });
  };

  KursAnim.prototype.drawCrane = function (c, s) {
    var L = this.L, S = this.SP, t = this.t, st = this.craneState(s), tx = st.tx, ty = L.GY + 12;
    c.strokeStyle = 'rgba(200,210,230,.5)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(L.wx, L.wy - 7); c.lineTo(L.gcx - 6, L.GY + 11); c.lineTo(Math.min(tx, L.gcx - 6) + 6, L.GY + 11); c.stroke();
    if (tx > L.w + 40) return;
    c.fillStyle = '#26314f'; rr(c, tx - 16, L.GY + 9, 32, 12, 2.5); c.fill();
    c.fillStyle = GOLD; c.fillRect(tx - 16, L.GY + 18.5, 32, 1.2);
    c.fillStyle = '#0d1326'; c.beginPath(); c.arc(tx - 9, L.GY + 10, 2.6, 0, TAU); c.arc(tx + 9, L.GY + 10, 2.6, 0, TAU); c.fill();
    var lamp = (t % 1.2) < 0.6;
    c.fillStyle = lamp ? '#ffb347' : '#5a3a10'; c.beginPath(); c.arc(tx, L.GY + 14, 1.6, 0, TAU); c.fill();
    if (lamp) { c.globalCompositeOperation = 'lighter'; c.drawImage(S.glow, tx - 8, L.GY + 6, 16, 16); c.globalCompositeOperation = 'source-over'; }
    var hx = st.pose ? st.pose.x : tx, hy = st.hy;
    c.strokeStyle = 'rgba(220,228,240,.75)'; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(tx, ty + 8); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = '#2b3962'; rr(c, hx - 4, hy - 2, 8, 7, 1.5); c.fill();
    c.fillStyle = GOLD; c.fillRect(hx - 4, hy + 2.2, 8, 1);
    if (st.part) {
      var p = st.part, pose = st.pose, w2 = Math.min(p.hw * 0.8, 60);
      c.strokeStyle = 'rgba(220,228,240,.7)'; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(hx, hy + 5); c.lineTo(pose.x - w2, pose.y - p.hh + 2); c.moveTo(hx, hy + 5); c.lineTo(pose.x + w2, pose.y - p.hh + 2); c.stroke();
      this.drawPart(c, p, pose);
    } else {
      c.strokeStyle = GOLD; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(hx, hy + 5); c.lineTo(hx, hy + 7); c.arc(hx - 1.6, hy + 7.5, 1.6, 0, Math.PI * 0.9); c.stroke();
    }
  };

  /* Schwebeplattformen und Schweißteile */
  KursAnim.prototype.drawHoverAndWeld = function (c, s) {
    var parts = this.parts, t = this.t, i, p, n, pose;
    for (i = 0; i < parts.length; i++) {
      p = parts[i]; n = p.inn;
      if (n.via === 'weld') {
        if (s >= n.t0 && s < p.ts) this.drawPart(c, p, { x: p.cx, y: p.cy, rot: 0, fl: 1 }, seg(s, n.t0, p.ts));
        if (p.out && s >= p.out.t0 && s < p.out.t1) this.drawPart(c, p, { x: p.cx, y: p.cy, rot: 0, fl: 1 }, 1 - seg(s, p.out.t0, p.out.t1));
        continue;
      }
      var hoverIn = n.via === 'hover' && s >= n.t0 && s < p.ts + 1.6;
      var hoverOut = p.out && p.out.via === 'hover' && s >= p.out.t0 && s < p.out.t1;
      if (!hoverIn && !hoverOut) continue;
      var side = hoverOut ? p.out.side : n.side, carrying = true;
      if (hoverIn) {
        if (s < p.ts) pose = this.poseIn(p, s);
        else {
          carrying = false;
          var q = easeIO(seg(s, p.ts, p.ts + 1.6));
          pose = { x: lerp(p.cx, this.startX(side, p), q), y: lerp(p.cy, p.cy - 120, q), rot: 0, fl: 1 };
        }
      } else {
        var o = p.out, qa = seg(s, o.t0, o.t0 + 1.0), qb = easeIO(seg(s, o.t0 + 1.0, o.t1));
        if (qa < 1) { carrying = false; pose = { x: lerp(this.startX(side, p), p.cx, easeIO(qa)), y: lerp(p.cy - 120, p.cy, easeIO(qa)), rot: 0, fl: 1 }; }
        else pose = { x: lerp(p.cx, this.startX(side, p), qb), y: lerp(p.cy, p.cy - 140, qb), rot: Math.sin(qb * Math.PI) * 0.1, fl: 1 };
      }
      var pw = Math.max(30, Math.min(p.hw * 2 * 0.9, 150)), platY = pose.y + p.hh + 3;
      if (carrying) this.drawPart(c, p, pose);
      var pilotX = pose.x + side * (pw / 2 - 7);
      this.bot(c, pilotX, platY, 0.72, {
        f: -side, la: carrying ? -side * 1.3 : 0.2, ra: carrying ? -side * 1.0 : side * (Math.PI - 0.7),
        noShadow: true, ant: Math.sin(t * 3 + i), smile: !carrying, hat: (i % 3) === 0
      });
      this.platform(c, pose.x, platY + 0.5, pw, t + i);
    }
  };

  /* Getragene Teile: Träger laufen, Hebestrahl hebt hoch */
  KursAnim.prototype.drawCarries = function (c, s) {
    var parts = this.parts, L = this.L, t = this.t, i, j, p, n, list = [];
    for (i = 0; i < parts.length; i++) {
      p = parts[i]; n = p.inn;
      if (n.via === 'carry' && s >= n.t0 && s < p.ts + 2.6) list.push([p, 'in']);
      if (p.out && p.out.via === 'carry' && s >= p.out.t0 && s < p.out.t1) list.push([p, 'out']);
    }
    for (j = 0; j < list.length; j++) {
      p = list[j][0]; n = p.inn;
      var dir = list[j][1], N = n.n || 1, side = n.side, pose = null, walkX, walking, armsUp = true, f, carrying = true, lifting = false;
      var sx = this.startX(side, p);
      if (dir === 'in') {
        if (s < p.ts) {
          pose = this.poseIn(p, s);
          walkX = pose.stage === 0 ? pose.x : p.cx; walking = pose.stage === 0; f = -side; lifting = pose.stage === 1;
          if (lifting && !n.drop) this.beam(c, p.cx, L.lane, pose.y - (Math.abs(Math.sin(pose.rot)) > 0.5 ? p.hw : p.hh), Math.max(14, Math.min(p.hw, 50)), pose.beam, t);
          if (n.flip && (pose.stage === 0 || pose.fl > 0)) pose.showAlt = true;
        } else {
          carrying = false; var q = seg(s, p.ts + 0.3, p.ts + 2.6);
          walkX = lerp(p.cx, sx, q); walking = q > 0; f = side; armsUp = false;
        }
      } else {
        var o = p.out, d = o.t1 - o.t0, q1 = seg(s, o.t0, o.t0 + d * 0.35), q2 = seg(s, o.t0 + d * 0.35, o.t0 + d * 0.55), q3 = seg(s, o.t0 + d * 0.55, o.t1);
        var r0 = n.rot0 || 0, cy = this.carryY(p, r0);
        if (q1 < 1) { carrying = false; walkX = lerp(sx, p.cx, q1); walking = true; f = -side; armsUp = false; }
        else if (q2 < 1) {
          walkX = p.cx; walking = false; f = -side; lifting = true;
          pose = { x: p.cx, y: lerp(p.cy, cy, easeIO(q2)), rot: lerp(0, r0, easeIO(q2)), fl: 1 };
          this.beam(c, p.cx, L.lane, pose.y - p.hh, Math.max(14, Math.min(p.hw, 50)), Math.sin(q2 * Math.PI) + 0.1, t);
        } else { walkX = lerp(p.cx, sx, q3); walking = true; f = side; pose = { x: walkX, y: cy, rot: r0, fl: 1 }; }
      }
      var span = (Math.abs(Math.sin(pose ? pose.rot : (n.rot0 || 0))) > 0.5 ? p.hh : p.hw) * 2;
      var spacing = N > 1 ? Math.min(span * 0.8 / (N - 1), 26 * this.bs) : 0;
      for (var b = 0; b < N; b++) {
        var off = (b - (N - 1) / 2) * spacing, bx = walkX + off, ph = bx * 0.32 + b;
        this.bot(c, bx, L.lane, 0.9, {
          f: lifting ? 0 : f, wp: walking ? ph : null, bob: walking ? -Math.abs(Math.sin(ph)) * 0.8 : 0,
          la: armsUp ? (lifting ? Math.PI - 0.5 + Math.sin(t * 9 + b) * 0.3 : Math.PI - 0.2) : Math.sin(ph) * 0.6,
          ra: armsUp ? (lifting ? -(Math.PI - 0.5) + Math.sin(t * 9 + b) * 0.3 : Math.PI - 0.2) : -Math.sin(ph) * 0.6,
          ant: armsUp && carrying && !lifting ? -f * 2 : Math.sin(ph) * 1.2, hat: n.hats, smile: lifting || n.hats
        });
      }
      if (pose && carrying) {
        if (n.tray && !lifting) {
          c.fillStyle = '#26314f'; rr(c, pose.x - p.hw - 8, pose.y + p.hh, p.hw * 2 + 16, 4, 2); c.fill();
          c.fillStyle = GOLD; c.fillRect(pose.x - p.hw - 8, pose.y + p.hh, p.hw * 2 + 16, 1);
        }
        if (p.fx === 'big' && dir === 'in') this.ceremony(c, pose, p);
        this.drawPart(c, p, pose);
      }
    }
  };

  /* Sensor-Zeremonie: Spotlight + Funkeln */
  KursAnim.prototype.ceremony = function (c, pose, p) {
    var L = this.L, t = this.t;
    c.globalCompositeOperation = 'lighter';
    var g = c.createLinearGradient(0, L.GY + 10, 0, L.lane);
    g.addColorStop(0, 'rgba(242,181,68,.22)'); g.addColorStop(1, 'rgba(242,181,68,.04)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(pose.x - 8, L.GY + 14); c.lineTo(pose.x + 8, L.GY + 14); c.lineTo(pose.x + 70, L.lane + 6); c.lineTo(pose.x - 70, L.lane + 6); c.closePath(); c.fill();
    c.globalAlpha = 0.5; c.drawImage(this.SP.glow, pose.x - p.hw * 2, pose.y - p.hh * 2.4, p.hw * 4, p.hh * 4.8); c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    for (var i = 0; i < 6; i++) {
      var a = t * 1.3 + i * TAU / 6, r = p.hw * 1.3 + Math.sin(t * 3 + i) * 6;
      var tw = 0.5 + 0.5 * Math.sin(t * 6 + i * 1.7);
      this.star4(c, pose.x + Math.cos(a) * r, pose.y + Math.sin(a) * r * 0.6, 2 + tw * 2.5, 0.4 + tw * 0.6);
    }
    c.fillStyle = 'rgba(242,181,68,.12)'; oval(c, pose.x, L.lane + 2, 70, 7); c.fill();
  };

  var LAP = 17;
  KursAnim.prototype.drawStumbler = function (c) {
    var L = this.L, S = this.SP, t = this.t, w = L.w, self = this;
    var y = L.slane, lt = t % LAP, sp = (w + 80) / (LAP - 4.2);
    var xT = w * 0.36, tT = (xT + 40) / sp;
    var x, o = { f: 1, ant: 0 }, discX = null, discRot = 0, discY = y - 11;
    var dr = 0.75, rad = S.discR * dr, rollD = 80;
    var held = function (yy) { return function (c2) { put(c2, S.disc, 8, yy, dr / self.bs); }; };
    if (lt < tT) {
      x = -40 + lt * sp; o.wp = lt * 9; o.bob = -Math.abs(Math.sin(o.wp)) * 0.8;
      o.la = 1.15; o.ra = 1.15; o.item = held(-12.5); o.ant = Math.sin(lt * 9) * 1.2;
    } else {
      var k = lt - tT; x = xT;
      if (k < 0.35) {
        var q = ease(k / 0.35);
        o.tilt = q * 1.25; o.fall = true; o.la = 1.15 + q * 1.7; o.ra = 1.15 + q * 2.1; o.legs = [-q * 3, q * 2]; o.ant = -q * 3;
        discX = x + (8 + q * 16) * this.bs; discY = y - 12.5 * this.bs + q * 10; discRot = q * 2;
      } else if (k < 1.25) {
        o.tilt = 1.42; o.fall = true; o.la = 2.75; o.ra = 2.95 + Math.sin(k * 14) * 0.2; o.legs = [-3, 2 + Math.sin(k * 10) * 1.5]; o.ant = -2.5 + Math.sin(k * 9) * 0.5;
        o.blink = true;
        if (!this._puffed) { this._puffed = true; this.puffs.push({ x: x + 16, y: y, l: 0 }); this.puffs.push({ x: x + 6, y: y, l: 0.08 }); }
      } else if (k < 1.75) {
        var q3 = ease((k - 1.25) / 0.5);
        o.tilt = 1.42 * (1 - q3); o.fall = true; o.la = lerp(2.75, 0.3, q3); o.ra = lerp(2.95, -0.3, q3); o.blink = true;
      } else if (k < 2.35) {
        o.ht = Math.sin((k - 1.75) * 30) * 0.22; o.la = 0.2; o.ra = -0.2; o.f = 0; o.stars = true;
      } else if (k < 3.6) {
        var q4 = (k - 2.35) / 1.25;
        x = xT + q4 * rollD; o.wp = k * 15; o.bob = -Math.abs(Math.sin(o.wp)) * 1.2; o.tilt = 0.18;
        o.la = 0.6 + Math.sin(k * 15) * 0.8; o.ra = 0.6 - Math.sin(k * 15) * 0.8;
      } else if (k < 4.2) {
        x = xT + rollD; var q5 = seg(k, 3.6, 3.9);
        o.la = lerp(0.5, 1.15, q5); o.ra = o.la; o.smile = k > 3.85; o.tilt = (1 - q5) * 0.35;
        o.item = held(lerp(-4, -12.5, q5));
      } else {
        x = xT + rollD + (k - 4.2) * sp; o.wp = k * 9; o.bob = -Math.abs(Math.sin(o.wp)) * 0.8;
        o.la = 1.15; o.ra = 1.15; o.item = held(-12.5); o.smile = true;
      }
      if (k >= 0.35 && k < 3.6) {
        var rk = k - 0.35;
        var dist = rollD * (1 - Math.exp(-rk * 1.8)) / (1 - Math.exp(-3.25 * 1.8));
        discX = xT + 24 * this.bs + Math.min(dist, rollD - 6);
        discRot = 2 + dist / rad + Math.exp(-rk * 2) * Math.sin(rk * 12) * 0.15;
        discY = y - rad;
      }
    }
    if (x > w + 40) return;
    this.bot(c, x, y, 1, o);
    if (o.stars && !this.cheer) for (var i = 0; i < 3; i++) {
      var a = t * 5 + i * TAU / 3;
      this.star4(c, x + Math.cos(a) * 8, y - 38 * this.bs + Math.sin(a) * 2.5, 2.4, 1);
    }
    if (discX != null && !this.cheer) {
      c.save(); c.translate(discX, discY); c.rotate(discRot);
      put(c, S.disc, 0, 0, dr); c.restore();
    }
    for (var pi = 0; pi < this.puffs.length; pi++) {
      var pf = this.puffs[pi], ql = pf.l / 0.7;
      c.fillStyle = 'rgba(170,185,215,' + (0.45 * (1 - ql)).toFixed(3) + ')';
      for (var j = -1; j <= 1; j++) { c.beginPath(); c.arc(pf.x + j * (4 + ql * 8), pf.y - 2 - ql * 4, 2 + ql * 3, 0, TAU); c.fill(); }
    }
    if (lt < 0.2) this._puffed = false;
  };

  KursAnim.prototype.drawConveyor = function (c, s) {
    var L = this.L, S = this.SP, t = this.t, w = L.w, y = L.CY, i, x;
    var off = (t * BELT) % 12, chkX = L.narrow ? w * 0.72 : w * 0.66, scanning = false;
    var spacing = 82, n = Math.ceil((w + 80) / spacing) + 1, items = [];
    for (i = 0; i < n; i++) {
      var ix = ((i * spacing + t * BELT) % (n * spacing)) - 40;
      items.push([ix, i % 4]);
      if (Math.abs(ix - chkX) < 7) scanning = true;
    }
    var belts = [];
    for (i = 0; i < this.parts.length; i++) {
      var p = this.parts[i];
      if (p.inn.via === 'belt' && s >= p.inn.t0 && s < p.ts) {
        var pose = this.poseIn(p, s);
        if (pose.x > -p.hw - 20) belts.push([p, pose]);
        if (pose.stage === 0 && Math.abs(pose.x - chkX) < 14) scanning = true;
      }
    }
    this.bot(c, chkX, y + 4, 0.9, {
      f: 0, la: 0.25, ra: scanning ? -1.9 : -0.3, eye: scanning ? 1.6 : 1,
      ht: Math.sin(t * 1.4) * 0.06, ant: Math.sin(t * 2) * 0.7, smile: scanning,
      tool: function (c2, h) {
        var hp = h[1]; if (!hp) return;
        c2.fillStyle = '#2b3962'; rr(c2, hp[0] - 1, hp[1] - 3, 4, 5, 1); c2.fill();
        c2.fillStyle = scanning ? GOLD : '#6b5420'; c2.fillRect(hp[0] - 0.5, hp[1] + 1.4, 3, 0.8);
      }
    });
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(-10, y + 26, w + 20, 6);
    c.fillStyle = '#18213c';
    for (x = 20; x < w; x += 90) { c.fillRect(x, y + 12, 4, 20); c.fillRect(x - 3, y + 30, 10, 2); }
    c.fillStyle = '#1a2444'; c.fillRect(-10, y + 5, w + 20, 11);
    c.fillStyle = '#2b3962'; c.fillRect(-10, y + 5, w + 20, 1.2);
    c.fillStyle = 'rgba(242,181,68,.6)'; c.fillRect(-10, y + 15, w + 20, 0.9);
    c.fillStyle = '#0b1020'; c.fillRect(-10, y, w + 20, 5.5);
    c.strokeStyle = 'rgba(130,150,200,.28)'; c.lineWidth = 0.8; c.beginPath();
    for (x = -12 + off; x < w + 10; x += 12) { c.moveTo(x, y + 0.6); c.lineTo(x + 3, y + 5); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-10, y, w + 20, 0.7);
    for (x = 10; x < w; x += 30) {
      c.fillStyle = '#0d1326'; c.beginPath(); c.arc(x, y + 10.5, 3.6, 0, TAU); c.fill();
      var ra = t * BELT / 3.6;
      c.strokeStyle = '#6f84b8'; c.lineWidth = 0.8; c.beginPath();
      c.moveTo(x - Math.cos(ra) * 3, y + 10.5 - Math.sin(ra) * 3); c.lineTo(x + Math.cos(ra) * 3, y + 10.5 + Math.sin(ra) * 3); c.stroke();
    }
    for (i = 0; i < items.length; i++) {
      var ix2 = items[i][0], kind = items[i][1], hide = false;
      for (var b2 = 0; b2 < belts.length; b2++) if (belts[b2][1].stage === 0 && Math.abs(belts[b2][1].x - ix2) < belts[b2][0].hw + 14) hide = true;
      if (hide) continue;
      if (kind === 0 || kind === 2) put(c, S.crateS, ix2, y);
      else if (kind === 1) put(c, S.disc, ix2, y - S.discR * 0.6 - 0.5, 0.6);
      else {
        c.fillStyle = '#20283f'; rr(c, ix2 - 4.5, y - 12, 9, 12, 1.5); c.fill();
        c.fillStyle = GOLD; c.fillRect(ix2 - 4.5, y - 9, 9, 5);
        c.fillStyle = '#9aa1b0'; c.fillRect(ix2 - 2, y - 14, 4, 2);
        c.fillStyle = '#20283f'; c.fillRect(ix2 + 4.5, y - 7, 3, 4);
      }
    }
    for (i = 0; i < belts.length; i++) {
      var bp = belts[i][0], bpose = belts[i][1];
      if (bpose.stage === 1) this.beam(c, bp.cx, y, bpose.y - bp.hh, Math.max(14, Math.min(bp.hw, 46)), bpose.beam, t);
      this.drawPart(c, bp, bpose);
    }
    if (scanning) {
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = 'rgba(242,181,68,.25)';
      c.beginPath(); c.moveTo(chkX + 5, y - 17); c.lineTo(chkX - 6, y); c.lineTo(chkX + 10, y); c.closePath(); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
  };

  KursAnim.prototype.drawSparks = function (c) {
    var sp = this.sparks, i;
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    for (i = 0; i < sp.length; i++) {
      var p = sp[i], q = p.l / p.m;
      var px = p.px == null ? p.x : p.px, py = p.py == null ? p.y : p.py;
      c.strokeStyle = q < 0.3 ? 'rgba(255,245,215,' + (1 - q).toFixed(2) + ')' : 'rgba(242,181,68,' + (1 - q).toFixed(2) + ')';
      c.lineWidth = 1.1 - q * 0.6;
      c.beginPath(); c.moveTo(px - (p.x - px) * 0.8, py - (p.y - py) * 0.8); c.lineTo(p.x, p.y); c.stroke();
    }
    for (i = 0; i < this.rings.length; i++) {
      var r = this.rings[i], rq = r.l / r.m;
      c.strokeStyle = r.big ? 'rgba(255,227,163,' + (1 - rq).toFixed(3) + ')' : 'rgba(255,255,255,' + (0.8 * (1 - rq)).toFixed(3) + ')';
      c.lineWidth = r.big ? 3 * (1 - rq) + 0.5 : 1.4 * (1 - rq) + 0.3;
      c.beginPath(); c.arc(r.x, r.y, r.r * (0.6 + rq * (r.big ? 3 : 0.7)), 0, TAU); c.stroke();
      if (r.big) {
        c.globalAlpha = (1 - rq) * 0.8;
        c.drawImage(this.SP.glow, r.x - 90, r.y - 90, 180, 180);
        c.globalAlpha = 1;
      } else if (rq < 0.4) {
        this.star4(c, r.x, r.y, 6 * (1 - rq), 1 - rq * 2.5);
      }
    }
    c.globalCompositeOperation = 'source-over';
  };

  /* Vordergrund: Polierer, Vorarbeiter */
  KursAnim.prototype.drawFront = function (c, s) {
    var L = this.L, S = this.SP, t = this.t, w = L.w, P = this.P;
    if (s > P.elem3.ts + 0.6 && s < 56.6) {
      var plx = L.lx - L.R * 0.66, ply = L.ly + L.R * 0.86 + Math.sin(t * 1.6) * 2, ph = t * 4.2;
      this.bot(c, plx, ply, 0.76, {
        back: true, noShadow: true, ra: Math.PI - 0.55 + Math.cos(ph) * 0.35, la: 0.3, armLen: 8 + Math.sin(ph) * 1.2, ant: Math.sin(t * 2) * 0.6,
        tool: function (c2, h) {
          var hp = h[1]; if (!hp) return;
          c2.fillStyle = '#f4f6fb'; c2.save(); c2.translate(hp[0], hp[1] - 1); c2.rotate(Math.sin(ph) * 0.4);
          rr(c2, -2.6, -2.2, 5.2, 4.4, 1.2); c2.fill(); c2.restore();
        }
      });
      this.platform(c, plx, ply + 0.5, 22 * this.bs * 0.8, t);
      if (Math.sin(ph * 0.5) > 0.96) this.star4(c, plx + 6 + Math.cos(ph) * 3, ply - 26, 3.2, 0.9);
    }
    /* Vorarbeiter auf der Kiste: zeigt aufs aktive Teil, winkt alle 9 s ins Publikum */
    var wx = L.narrow ? 44 : Math.max(70, w * 0.09), wy = 594;
    put(c, S.crateW, wx, wy + 1, 1.15);
    var wt = t % 9, wf = 1, wra = -0.15, wla = 0.9, sm = false, jump = 0, ht = Math.sin(t * 1.6) * 0.06;
    var target = this.activeTarget(s), pointing = false;
    if (wt > 4.6 && wt < 7.6) {
      wf = 0; sm = wt > 4.9;
      wra = Math.PI - 0.7 + Math.sin((wt - 4.6) * 13) * 0.38; wla = 0.25;
      jump = wt < 5.1 ? Math.sin((wt - 4.6) / 0.5 * Math.PI) * 4 : 0;
      ht = Math.sin((wt - 4.6) * 6.5) * 0.1;
    } else if (target) {
      var sy = wy - 23 - 15 * 1.2 * this.bs, dx = target[0] - wx, dy = target[1] - sy;
      wf = dx >= 0 ? 1 : -1; wla = Math.atan2(dx, dy); ht = -0.12; pointing = true;
    }
    this.bot(c, wx, wy - 23 - jump, 1.2, {
      f: wf, la: wla, ra: wra, armLen: wf === 0 ? 8.4 : (pointing ? 9 : 7), smile: sm, ht: ht, hat: true, ant: Math.sin(t * 2.2) * 1.2, noShadow: jump > 0.5,
      blink: !sm && (t % 3.7) < 0.12,
      tool: wf === 0 ? null : function (c2, h) {
        var hp = h[1]; if (!hp) return;
        c2.fillStyle = '#d9dfea'; c2.fillRect(hp[0] - 2, hp[1] - 4, 5, 6.5);
        c2.fillStyle = GOLD; c2.fillRect(hp[0] - 0.8, hp[1] - 4.6, 2.6, 1.2);
        c2.fillStyle = '#7d8aa8'; c2.fillRect(hp[0] - 1, hp[1] - 2, 3, 0.5); c2.fillRect(hp[0] - 1, hp[1] - 0.6, 3, 0.5);
      }
    });
  };

  /* Finale: alle laufen zusammen und jubeln */
  KursAnim.prototype.drawCrowd = function (c, s) {
    if (s < 57.2 || s > 61.6) return;
    var L = this.L, t = this.t, N = L.narrow ? 6 : 10, i;
    for (i = 0; i < N; i++) {
      var left = i < N / 2, tx = L.camL + (i + 0.5) / N * L.cw, sx = left ? -30 - i * 18 : L.w + 30 + (N - i) * 18;
      var q = seg(s, 57.2 + (i % 3) * 0.12, 58.2), x = lerp(sx, tx, easeIO(q)), y = L.lane + 4 + (i % 2) * 9;
      var walking = q < 1;
      this.bot(c, x, y, 0.82 + (i % 3) * 0.05, {
        f: walking ? (left ? 1 : -1) : 0, wp: walking ? x * 0.33 : null, bob: walking ? -Math.abs(Math.sin(x * 0.33)) : 0,
        la: walking ? Math.sin(x * 0.33) * 0.6 : 0.3, ra: walking ? -Math.sin(x * 0.33) * 0.6 : -0.3,
        hat: i % 3 === 1, ant: Math.sin(t * 4 + i) * 1.5, smile: !walking
      });
    }
  };

  KursAnim.prototype.activeTarget = function (s) {
    var best = null, parts = this.parts;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (s >= p.inn.t0 + 0.5 && s < p.ts) best = [p.cx, p.cy];
    }
    if (s >= 37.8 && s < 40.2) best = [this.L.cx, this.L.ly];
    return best;
  };

  KursAnim.prototype.drawConfetti = function (c) {
    var cf = this.confetti;
    for (var i = 0; i < cf.length; i++) {
      var p = cf[i], sc = Math.abs(Math.cos(p.rot));
      c.fillStyle = p.c;
      c.fillRect(p.x - p.s / 2, p.y - p.s * 0.35 * sc, p.s, Math.max(0.4, p.s * 0.7 * sc));
    }
  };

  /* Foto mit Blitz */
  KursAnim.prototype.drawFinale = function (c, s) {
    var L = this.L, S = this.SP;
    if (s >= 58.0 && s < 58.9) {
      var q = seg(s, 58.0, 58.9), a = q < 0.08 ? q / 0.08 : 1 - (q - 0.08) / 0.92;
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = a;
      c.drawImage(S.wglow, L.flashX - 160, L.flashY - 160, 320, 320);
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath();
      for (var i = 0; i < 12; i++) { var an = i / 12 * TAU; c.moveTo(L.flashX + Math.cos(an) * 14, L.flashY + Math.sin(an) * 14); c.lineTo(L.flashX + Math.cos(an) * (40 + q * 60), L.flashY + Math.sin(an) * (40 + q * 60)); }
      c.stroke();
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = a * 0.42; c.fillStyle = '#fff'; c.fillRect(0, 0, L.w, WORLD_H);
      c.globalAlpha = 1;
    }
  };

  /* Blenden-Übergang (Reset) */
  KursAnim.prototype.drawWipe = function (c, s) {
    var q;
    if (s > 61.4) q = easeIO(seg(s, 61.4, 62.3));
    else if (s < 0.9) q = 1 - easeIO(seg(s, 0.05, 0.9));
    else return;
    if (q <= 0) return;
    var L = this.L, w = L.w, cx = w / 2, cy = WORLD_H / 2, Rm = Math.sqrt(cx * cx + cy * cy) * 1.15;
    var n = 8, a = Rm * (1 - q), rot = q * 1.4, i, v = [], d = [];
    for (i = 0; i < n; i++) { var an = rot + i * TAU / n; v.push([cx + Math.cos(an) * a, cy + Math.sin(an) * a]); }
    for (i = 0; i < n; i++) {
      var nx = v[(i + 1) % n][0] - v[i][0], ny = v[(i + 1) % n][1] - v[i][1], ln = Math.sqrt(nx * nx + ny * ny) || 1;
      d.push([nx / ln, ny / ln]);
    }
    var E = Rm * 3;
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n;
      c.beginPath();
      c.moveTo(v[i][0], v[i][1]);
      c.lineTo(v[i][0] - d[i][0] * E, v[i][1] - d[i][1] * E);
      c.lineTo(v[j][0] - d[j][0] * E, v[j][1] - d[j][1] * E);
      c.lineTo(v[j][0], v[j][1]); c.closePath();
      c.fillStyle = i % 2 ? '#0b0f1c' : '#070a14'; c.fill();
      c.strokeStyle = 'rgba(242,181,68,.55)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(v[i][0], v[i][1]); c.lineTo(v[i][0] - d[i][0] * E, v[i][1] - d[i][1] * E); c.stroke();
    }
    if (q > 0.97) { c.fillStyle = '#070a14'; c.fillRect(0, 0, w, WORLD_H); }
  };

  /* Standbild (reduced motion): fertige Kamera beim Jubeln */
  KursAnim.prototype.drawStill = function () {
    if (!this.bg) return;
    if (this.reduced) {
      this.sparks = []; this.confetti = []; this.rings = [];
      var tEnd = STILL_S / RATE, t0 = tEnd - 2.2;
      this.prevS = -1;
      for (var tt = t0; tt < tEnd; tt += 1 / 30) { this.t = tt; this.step(1 / 30); }
      this.t = tEnd;
    }
    this.draw();
  };

  /* ---------- Start ---------- */
  function mount(el) {
    if (!el || el.__kuAnim) return el && el.__kuAnim;
    if (!document.createElement('canvas').getContext) return null;
    el.__kuAnim = new KursAnim(el);
    return el.__kuAnim;
  }
  window.KursAnim = { mount: mount };
  function auto() { var el = document.getElementById('kuAnim'); if (el) mount(el); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto);
  else auto();
})();
