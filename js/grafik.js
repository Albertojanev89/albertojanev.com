function _t(s){try{return (typeof L==='function')?L(s):s}catch(e){return s}}
/*!
 * Grafik-Module „Smartphone vs. echte Kamera"
 * Fünf interaktive Module für albertojanev.com – ES5, ohne Bibliotheken, ohne externe Ressourcen.
 * Mount-Punkte: #vg3dSensor #vgPixel #vgBokeh #vgLowlight #vgCamera3d  (class="vg-mount")
 */
(function () {
  'use strict';
  var W = window, D = document;
  if (!D.querySelector || !D.createElement('canvas').getContext) return;

  /* ------------------------------------------------------------------ *
   *  Grundlagen
   * ------------------------------------------------------------------ */
  var RM = false;
  try { RM = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  var FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
  var GOLD = '#f2b544';
  var raf = W.requestAnimationFrame ? function (f) { return W.requestAnimationFrame(f); } : function (f) { return setTimeout(function () { f(now()); }, 16); };
  var caf = W.cancelAnimationFrame ? function (i) { W.cancelAnimationFrame(i); } : function (i) { clearTimeout(i); };

  function now() { return (W.performance && W.performance.now) ? W.performance.now() : new Date().getTime(); }
  function dpr(max) { var r = W.devicePixelRatio || 1; return Math.min(max || 2, r, 2); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function fmt(n, d) { return n.toFixed(d == null ? 1 : d).replace('.', ','); }
  function fmtInt(n) { var s = String(Math.round(n)), o = ''; while (s.length > 3) { o = '.' + s.slice(-3) + o; s = s.slice(0, -3); } return s + o; }
  function round2(n) { var p = Math.pow(10, Math.floor(Math.log(n) / Math.LN10) - 1); return Math.round(n / p) * p; }
  function h(tag, cls, parent, html) {
    var e = D.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt || false); }
  var PASSIVE = false;
  try { var po = Object.defineProperty({}, 'passive', { get: function () { PASSIVE = { passive: true }; return true; } }); W.addEventListener('vgxtest', null, po); W.removeEventListener('vgxtest', null, po); } catch (e) {}
  var gaussSpare = null;
  function gauss() {
    if (gaussSpare !== null) { var g = gaussSpare; gaussSpare = null; return g; }
    var u = 0, v = 0, s = 0;
    do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
    var m = Math.sqrt(-2 * Math.log(s) / s);
    gaussSpare = v * m; return u * m;
  }
  function poisson(l) {
    if (l <= 0) return 0;
    if (l < 30) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
    var x = Math.round(l + Math.sqrt(l) * gauss()); return x < 0 ? 0 : x;
  }

  /* Fakten (alle Zahlen werden daraus berechnet) */
  var SENS = {
    phone: { name: 'Smartphone', sub: '1/1,3"-Sensor', w: 9.8, h: 7.4 },
    apsc: { name: 'APS-C', sub: 'Sony α6000', w: 23.5, h: 15.6 },
    ff: { name: 'Vollformat', sub: 'Sony α7R II', w: 35.9, h: 24 }
  };
  (function () {
    var k; for (k in SENS) if (SENS.hasOwnProperty(k)) { var s = SENS[k]; s.area = s.w * s.h; s.diag = Math.sqrt(s.w * s.w + s.h * s.h); }
    for (k in SENS) if (SENS.hasOwnProperty(k)) { SENS[k].rel = SENS[k].area / SENS.phone.area; SENS[k].ffRel = SENS[k].area / SENS.ff.area; }
  })();
  var CROP_PHONE = 43.27 / SENS.phone.diag;            /* Crop-Faktor ggü. 36×24-mm-Diagonale */
  var EQUIV_F = 1.8 * CROP_PHONE;                       /* Schärfentiefe-Äquivalent */

  /* Bilder (relativ zur Seite) */
  var IMG = {
    bokeh: '/galerie/paris-SFT9498.jpg',
    lowA: '/bilder/astro/p2-final.jpg',
    lowB: '/galerie/paris-SFT9677.jpg',
    lowAt: '/galerie/t/paris-SFT9498.jpg'
  };
  var imgCache = {};
  function loadImg(src, cb) {
    var c = imgCache[src];
    if (c) { if (c.done) cb(c.ok ? c.img : null); else c.q.push(cb); return; }
    c = imgCache[src] = { img: new Image(), q: [cb], done: false, ok: false };
    c.img.decoding = 'async';
    c.img.onload = function () { c.done = true; c.ok = true; flush(); };
    c.img.onerror = function () { c.done = true; flush(); };
    function flush() { var q = c.q; c.q = []; for (var i = 0; i < q.length; i++) { try { q[i](c.ok ? c.img : null); } catch (e) { warn(e); } } }
    c.img.src = src;
  }
  function warn(e) { if (W.console && console.warn) console.warn('[vgx]', e && e.message ? e.message : e); }

  /* ------------------------------------------------------------------ *
   *  Sichtbarkeit: Render-Schleifen nur, wenn Modul im Bild + #vergleich sichtbar
   * ------------------------------------------------------------------ */
  var MODS = [];
  function sectionVisible() {
    var s = D.getElementById('vergleich');
    if (!s) return true;
    for (var p = s; p && p.nodeType === 1; p = p.parentNode) { if (p.hidden) return false; }
    return !!(s.offsetWidth || s.offsetHeight || (s.getClientRects && s.getClientRects().length));
  }
  function evalMods() {
    var sv = !D.hidden && sectionVisible();
    for (var i = 0; i < MODS.length; i++) {
      var m = MODS[i];
      var want = sv && m.inView && m.root.offsetWidth > 0;
      if (want && !m.booted) {
        m.booted = true;
        try { m.boot(); } catch (e) { fail(m, e); continue; }
      }
      if (want !== m.active && !m.failed) {
        m.active = want;
        try { if (want) m.resume(); else m.pause(); } catch (e) { warn(e); }
      }
    }
  }
  function fail(m, e) {
    m.failed = true; warn(e);
    try { m.root.innerHTML = '<div class="vgx-mod"><div class="vgx-fail">Grafik konnte nicht geladen werden.</div></div>'; } catch (_) {}
  }
  var io = null;
  if ('IntersectionObserver' in W) {
    io = new W.IntersectionObserver(function (ents) {
      for (var i = 0; i < ents.length; i++) {
        for (var j = 0; j < MODS.length; j++) if (MODS[j].root === ents[i].target) MODS[j].inView = ents[i].isIntersecting;
      }
      evalMods();
    }, { rootMargin: '120px 0px' });
  }
  function register(m) {
    m.inView = !io; m.active = false; m.booted = false;
    MODS.push(m);
    if (io) io.observe(m.root);
  }
  var evT = 0;
  function evalSoon() { clearTimeout(evT); evT = setTimeout(evalMods, 60); }
  on(D, 'visibilitychange', evalMods);
  on(W, 'ajroute', evalSoon);
  on(W, 'popstate', evalSoon);
  on(W, 'resize', evalSoon);
  if (W.MutationObserver) {
    setTimeout(function () {
      var s = D.getElementById('vergleich');
      if (s) new W.MutationObserver(evalSoon).observe(s, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    }, 0);
  }

  /* Render-Schleife, die nur bei Bedarf läuft */
  function Loop(draw) {
    var id = 0, last = 0, self = { active: false };
    function tick(t) {
      id = 0;
      if (!self.active) return;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      var more = false;
      try { more = draw(t / 1000, dt); } catch (e) { warn(e); more = false; }
      if (more && self.active) id = raf(tick); else last = 0;
    }
    self.kick = function () { if (self.active && !id) id = raf(tick); };
    self.start = function () { self.active = true; self.kick(); };
    self.stop = function () { self.active = false; if (id) caf(id); id = 0; last = 0; };
    return self;
  }
  function watchSize(el, fn) {
    var lw = -1, lh = -1;
    function chk() { var w = el.clientWidth, hh = el.clientHeight; if (w && (w !== lw || hh !== lh)) { lw = w; lh = hh; fn(); } }
    if (W.ResizeObserver) { new W.ResizeObserver(chk).observe(el); } else { on(W, 'resize', chk); }
    return chk;
  }
  function fitCanvas(cv, stage, max) {
    var r = dpr(max), w = stage.clientWidth || 300, hh = stage.clientHeight || 300;
    var a = Math.max(1, Math.round(w * r)), b = Math.max(1, Math.round(hh * r));
    if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; }
    return r;
  }

  /* ------------------------------------------------------------------ *
   *  UI-Bausteine
   * ------------------------------------------------------------------ */
  function frame(root, o) {
    root.innerHTML = '';
    var m = h('div', 'vgx-mod vgx-' + o.key, root);
    if (!root.hasAttribute('data-vgx-nohead')) {
      var hd = h('div', 'vgx-head', m);
      h('span', 'vgx-kick', hd, o.kick);
      h('h3', 'vgx-title', hd, o.title);
      if (o.sub) h('p', 'vgx-sub', hd, o.sub);
      h('span', 'vgx-badge' + (o.sim ? '' : ' vgx-real'), hd, '<i></i>' + (o.sim ? 'Simulation' : 'Maßstabsgetreu'));
    }
    var stage = h('div', 'vgx-stage', m);
    var cv = h('canvas', 'vgx-cv', stage);
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', o.aria);
    var load = h('div', 'vgx-load', stage, 'Lädt');
    var ctrl = h('div', 'vgx-ctrl', m);
    var stats = h('div', o.statsCls || 'vgx-stats', m);
    return { m: m, stage: stage, cv: cv, ctrl: ctrl, stats: stats, ready: function () { load.className = 'vgx-load vgx-off'; setTimeout(function () { if (load.parentNode) load.parentNode.removeChild(load); }, 500); } };
  }
  function seg(parent, label, items, active, pick) {
    var w = h('div', 'vgx-seg', parent), bs = [];
    w.setAttribute('role', 'group'); w.setAttribute('aria-label', label);
    function set(i) { for (var k = 0; k < bs.length; k++) bs[k].setAttribute('aria-pressed', k === i ? 'true' : 'false'); }
    for (var i = 0; i < items.length; i++) {
      (function (i) {
        var b = h('button', '', w, items[i]); b.type = 'button';
        on(b, 'click', function () { set(i); pick(i); });
        bs.push(b);
      })(i);
    }
    set(active);
    return { el: w, set: set };
  }
  function range(parent, label, min, max, step, val, fmtFn, input, ends) {
    var l = h('label', 'vgx-range', parent);
    var top = h('span', 'vgx-rl', l, '<span>' + label + '</span>');
    var out = h('b', '', top);
    var inp = h('input', '', l);
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    if (ends) h('span', 'vgx-ends', l, '<span>' + ends[0] + '</span><span>' + ends[1] + '</span>');
    function upd() {
      var v = parseFloat(inp.value);
      out.innerHTML = fmtFn(v);
      inp.style.setProperty('--p', ((v - min) / (max - min) * 100) + '%');
      inp.setAttribute('aria-valuetext', out.textContent);
    }
    on(inp, 'input', function () { upd(); input(parseFloat(inp.value)); });
    on(inp, 'change', function () { upd(); input(parseFloat(inp.value)); });
    upd();
    return { el: l, input: inp, get: function () { return parseFloat(inp.value); }, upd: upd };
  }
  function stat(parent, big, small) {
    var d = h('div', 'vgx-st', parent);
    var b = h('b', '', d, big), s = h('span', '', d, small);
    return { set: function (bb, ss) { if (bb != null) b.innerHTML = bb; if (ss != null) s.innerHTML = ss; } };
  }
  var ROT_ICON = '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg>';
  function hint(stage, txt) {
    var e = h('div', 'vgx-hint', stage, ROT_ICON + '<span>' + txt + '</span>');
    return { hide: function () { e.className = 'vgx-hint vgx-off'; } };
  }

  /* Orbit-Steuerung (Maus: drehen + kippen; Touch: horizontal drehen, vertikal scrollt die Seite) */
  function orbit(el, st, kick, onStart) {
    var id = null, lx = 0, ly = 0, lt = 0, touch = false;
    st.drag = false; st.vy = st.vy || 0; st.vp = st.vp || 0; st.idle = 0;
    function down(e) {
      if (e.button) return;
      id = e.pointerId; touch = e.pointerType !== 'mouse';
      lx = e.clientX; ly = e.clientY; lt = now();
      st.drag = true; st.vy = 0; st.vp = 0; st.idle = 0;
      if (!touch) { try { el.setPointerCapture(id); } catch (_) {} }
      if (onStart) onStart();
      kick();
    }
    function move(e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - lx, dy = e.clientY - ly, t = now(), dt = Math.max(8, t - lt);
      lx = e.clientX; ly = e.clientY; lt = t;
      st.yaw += dx * 0.0085;
      st.vy = dx * 0.0085 / dt * 16;
      if (!touch) { st.pitch = clamp(st.pitch + dy * 0.006, st.minP, st.maxP); st.vp = dy * 0.006 / dt * 16; }
      st.idle = 0;
      kick();
    }
    function up(e) { if (e.pointerId !== id) return; id = null; st.drag = false; kick(); }
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    el.setAttribute('aria-label', 'Modell drehen: Pfeiltasten');
    on(el, 'keydown', function (e) {
      var k = e.keyCode;
      if (k === 37 || k === 39) { st.yaw += k === 39 ? 0.15 : -0.15; }
      else if (k === 38 || k === 40) { st.pitch = clamp(st.pitch + (k === 40 ? 0.08 : -0.08), st.minP, st.maxP); }
      else return;
      st.idle = 0; e.preventDefault(); if (onStart) onStart(); kick();
    });
    if (W.PointerEvent) {
      on(el, 'pointerdown', down); on(el, 'pointermove', move);
      on(el, 'pointerup', up); on(el, 'pointercancel', up); on(el, 'lostpointercapture', up);
    } else {
      on(el, 'mousedown', function (e) { e.pointerId = 1; e.pointerType = 'mouse'; down(e); });
      on(W, 'mousemove', function (e) { e.pointerId = 1; move(e); });
      on(W, 'mouseup', function (e) { e.pointerId = 1; up(e); });
    }
  }
  /* Trägheit + Leerlauf-Rotation */
  function orbitStep(st, dt, autoSpeed) {
    if (st.drag) return true;
    var moving = false;
    if (Math.abs(st.vy) > 0.0002 || Math.abs(st.vp) > 0.0002) {
      st.yaw += st.vy; st.pitch = clamp(st.pitch + st.vp, st.minP, st.maxP);
      var f = Math.pow(0.9, dt * 60); st.vy *= f; st.vp *= f; moving = true;
    }
    st.idle += dt;
    if (!RM && autoSpeed && st.idle > 2.5) { st.yaw += autoSpeed * dt * smooth(2.5, 4.5, st.idle); moving = true; }
    return moving;
  }

  /* ------------------------------------------------------------------ *
   *  Kleine 3D-Engine (Canvas 2D, Painter-Algorithmus, Blinn-Phong)
   * ------------------------------------------------------------------ */
  function n3(a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  var LK = n3([-0.5, 0.78, -0.6]);   /* Hauptlicht oben links vorn (Blickraum) */
  var LF = n3([0.8, 0.05, -0.45]);   /* kühles Fülllicht rechts */
  var LR = n3([0.3, 0.55, 0.9]);     /* goldenes Gegenlicht */
  function mkView(cam, Wd, Hd) {
    return { c: Math.cos(cam.yaw), s: Math.sin(cam.yaw), cp: Math.cos(cam.pitch), sp: Math.sin(cam.pitch), f: cam.f, d: cam.dist, ox: Wd / 2 + (cam.sx || 0), oy: Hd / 2 + (cam.sy || 0), t: cam.t };
  }
  function vx(V, x, y, z, o) {
    x -= V.t[0]; y -= V.t[1]; z -= V.t[2];
    var x1 = x * V.c + z * V.s, z1 = -x * V.s + z * V.c;
    o[0] = x1; o[1] = y * V.cp + z1 * V.sp; o[2] = -y * V.sp + z1 * V.cp + V.d;
  }
  function vr(V, n, o) {
    var x1 = n[0] * V.c + n[2] * V.s, z1 = -n[0] * V.s + n[2] * V.c;
    o[0] = x1; o[1] = n[1] * V.cp + z1 * V.sp; o[2] = -n[1] * V.sp + z1 * V.cp;
  }
  function pj(V, v, o) { var z = v[2] < 1 ? 1 : v[2]; o[0] = V.ox + v[0] * V.f / z; o[1] = V.oy - v[1] * V.f / z; }
  var _t3 = [0, 0, 0], _t2 = [0, 0];
  function project(V, x, y, z) { vx(V, x, y, z, _t3); pj(V, _t3, _t2); return [_t2[0], _t2[1], _t3[2]]; }

  function mat(o) {
    return { c: o.c, kd: o.kd == null ? 0.85 : o.kd, ks: o.ks == null ? 0.3 : o.ks, sh: o.sh || 24, amb: o.amb == null ? 0.16 : o.amb, rim: o.rim == null ? 0.25 : o.rim, gloss: !!o.gloss, kind: o.kind || '', a: o.a == null ? 1 : o.a, rib: o.rib || 0, two: !!o.two };
  }
  var _sc = [0, 0, 0];
  function shade(m, n, v, o, rib) {
    var il = 1 / (Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1);
    var ex = -v[0] * il, ey = -v[1] * il, ez = -v[2] * il;
    var d1 = n[0] * LK[0] + n[1] * LK[1] + n[2] * LK[2]; if (d1 < 0) d1 = 0;
    var d2 = n[0] * LF[0] + n[1] * LF[1] + n[2] * LF[2]; if (d2 < 0) d2 = 0;
    var d3 = n[0] * LR[0] + n[1] * LR[1] + n[2] * LR[2]; if (d3 < 0) d3 = 0;
    var hx = LK[0] + ex, hy = LK[1] + ey, hz = LK[2] + ez, hl = 1 / (Math.sqrt(hx * hx + hy * hy + hz * hz) || 1);
    var sp = (n[0] * hx + n[1] * hy + n[2] * hz) * hl; sp = sp > 0 ? Math.pow(sp, m.sh) * m.ks : 0;
    var nv = n[0] * ex + n[1] * ey + n[2] * ez; if (nv < 0) nv = -nv;
    var rim = Math.pow(1 - nv, 3) * m.rim * (0.4 + d3);
    var k = (m.amb + m.kd * d1 * 0.95) * (rib || 1);
    o[0] = m.c[0] * k + d2 * 0.16 * 120 * m.kd + sp * 255 + rim * 242;
    o[1] = m.c[1] * k + d2 * 0.16 * 140 * m.kd + sp * 238 + rim * 181;
    o[2] = m.c[2] * k + d2 * 0.16 * 175 * m.kd + sp * 214 + rim * 68;
    return o;
  }
  function rgb(c, a) {
    var r = c[0] > 255 ? 255 : c[0] < 0 ? 0 : c[0] | 0, g = c[1] > 255 ? 255 : c[1] < 0 ? 0 : c[1] | 0, b = c[2] > 255 ? 255 : c[2] < 0 ? 0 : c[2] | 0;
    return a == null ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function face(pts, m, n, extra) {
    var f = { p: pts, n: n || n3(cross(pts)), m: m, v: [], s: [], nv: [0, 0, 0], z: 0 };
    for (var i = 0; i < pts.length; i++) { f.v.push([0, 0, 0]); f.s.push([0, 0]); }
    if (extra) for (var k in extra) if (extra.hasOwnProperty(k)) f[k] = extra[k];
    return f;
  }
  function cross(p) {
    var a = p[0], b = p[1], c = p[2];
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    return [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
  }
  /* Quader: Mittelpunkt + Maße; mats {top,side,bottom} */
  function box(F, cx, cy, cz, w, hh, d, mt) {
    var x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - hh / 2, y1 = cy + hh / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    var side = mt.side || mt.top, top = mt.top || side, bot = mt.bottom || side;
    F.push(face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], bot, [0, -1, 0]));
    F.push(face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], mt.front || side, [0, 0, -1]));
    F.push(face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], mt.back || side, [0, 0, 1]));
    F.push(face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], side, [-1, 0, 0]));
    F.push(face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], side, [1, 0, 0]));
    F.push(face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], top, [0, 1, 0]));
  }
  /* Rohr/Zylinder entlang z (Mitte cx,cy; von z0 bis z1). rI=0 → Vollzylinder */
  function tubeZ(F, cx, cy, z0, z1, rO, rI, seg, mO, mI, mF, opts) {
    opts = opts || {};
    var i, a0, a1, c0, s0, c1, s1, front = [], back = [];
    for (i = 0; i < seg; i++) {
      a0 = i / seg * Math.PI * 2; a1 = (i + 1) / seg * Math.PI * 2;
      c0 = Math.cos(a0); s0 = Math.sin(a0); c1 = Math.cos(a1); s1 = Math.sin(a1);
      var am = (a0 + a1) / 2, nm = [Math.cos(am), Math.sin(am), 0];
      var ribK = mO.rib ? (i % 2 ? 1 - mO.rib : 1) : 1;
      F.push(face([[cx + c0 * rO, cy + s0 * rO, z0], [cx + c1 * rO, cy + s1 * rO, z0], [cx + c1 * rO, cy + s1 * rO, z1], [cx + c0 * rO, cy + s0 * rO, z1]], mO, nm, { rib: ribK }));
      if (rI > 0) {
        if (mI) F.push(face([[cx + c0 * rI, cy + s0 * rI, z0], [cx + c1 * rI, cy + s1 * rI, z0], [cx + c1 * rI, cy + s1 * rI, z1], [cx + c0 * rI, cy + s0 * rI, z1]], mI, [-nm[0], -nm[1], 0]));
        if (mF && !opts.noFront) F.push(face([[cx + c0 * rO, cy + s0 * rO, z0], [cx + c1 * rO, cy + s1 * rO, z0], [cx + c1 * rI, cy + s1 * rI, z0], [cx + c0 * rI, cy + s0 * rI, z0]], mF, [0, 0, -1]));
        if (mF && !opts.noBack) F.push(face([[cx + c0 * rO, cy + s0 * rO, z1], [cx + c1 * rO, cy + s1 * rO, z1], [cx + c1 * rI, cy + s1 * rI, z1], [cx + c0 * rI, cy + s0 * rI, z1]], mF, [0, 0, 1]));
      } else {
        front.push([cx + c0 * rO, cy + s0 * rO, z0]); back.push([cx + c0 * rO, cy + s0 * rO, z1]);
      }
    }
    if (rI <= 0 && mF) {
      F.push(face(front, mF, [0, 0, -1], { cc: [cx, cy, z0], cr: rO }));
      F.push(face(back.reverse(), opts.backMat || mF, [0, 0, 1], { cc: [cx, cy, z1], cr: rO }));
    }
  }
  /* Zylinder entlang y */
  function cylY(F, cx, cz, y0, y1, r, seg, mS, mT) {
    var top = [];
    for (var i = 0; i < seg; i++) {
      var a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
      var ribK = mS.rib ? (i % 2 ? 1 - mS.rib : 1) : 1;
      F.push(face([[cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r], [cx + Math.cos(a1) * r, y1, cz + Math.sin(a1) * r], [cx + Math.cos(a0) * r, y1, cz + Math.sin(a0) * r]], mS, [Math.cos(am), 0, Math.sin(am)], { rib: ribK }));
      top.push([cx + Math.cos(a0) * r, y1, cz + Math.sin(a0) * r]);
    }
    F.push(face(top, mT, [0, 1, 0]));
  }
  /* Extrusion eines 2D-Umrisses (x,y) zwischen z0 (vorn) und z1 */
  function extrude(F, ol, z0, z1, mS, mFront, mBack) {
    var A = 0, i, n = ol.length;
    for (i = 0; i < n; i++) { var p = ol[i], q = ol[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
    var sg = A > 0 ? 1 : -1, fr = [], bk = [];
    for (i = 0; i < n; i++) {
      var a = ol[i], b = ol[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
      F.push(face([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], mS, [sg * dy / l, -sg * dx / l, 0]));
      fr.push([a[0], a[1], z0]); bk.push([a[0], a[1], z1]);
    }
    if (mFront) F.push(face(fr, mFront, [0, 0, -1]));
    if (mBack) F.push(face(bk, mBack, [0, 0, 1]));
  }
  function rrect(x0, y0, x1, y1, r, s) {
    var o = [], cs = [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]];
    for (var c = 0; c < 4; c++) for (var i = 0; i <= s; i++) {
      var a = (cs[c][2] + i / s) * Math.PI / 2;
      o.push([cs[c][0] + Math.cos(a) * r, cs[c][1] + Math.sin(a) * r]);
    }
    return o;
  }
  function part(faces, o) {
    o = o || {};
    var cx = 0, cy = 0, cz = 0, n = 0;
    for (var i = 0; i < faces.length; i++) for (var j = 0; j < faces[i].p.length; j++) { cx += faces[i].p[j][0]; cy += faces[i].p[j][1]; cz += faces[i].p[j][2]; n++; }
    return { faces: faces, off: [0, 0, 0], c: [cx / n, cy / n, cz / n], alpha: 1, edge: 0, fixed: !!o.fixed, post: o.post || null, name: o.name || '', vz: 0, key: 0 };
  }

  /* Zeichnet Flächen; mode 'parts' (Teile sortiert, Flächen in Bauordnung) oder 'global' */
  var _c0 = [0, 0, 0], _c1 = [0, 0, 0];
  function render3(ctx, V, parts, mode, extra) {
    var i, j, k, p, f, list = [], tmp = [0, 0, 0];
    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      vx(V, p.c[0] + p.off[0], p.c[1] + p.off[1], p.c[2] + p.off[2], tmp); p.vz = tmp[2];
    }
    var order = parts.slice();
    if (extra && extra.partKey) order.sort(extra.partKey); else order.sort(function (a, b) { return b.vz - a.vz; });
    for (i = 0; i < order.length; i++) {
      p = order[i];
      if (p.alpha <= 0.002) continue;
      var plist = mode === 'global' ? list : [];
      var ox = p.off[0], oy = p.off[1], oz = p.off[2];
      for (j = 0; j < p.faces.length; j++) {
        f = p.faces[j];
        var pts = f.p, n = pts.length, zs = 0;
        vr(V, f.n, f.nv);
        vx(V, pts[0][0] + ox, pts[0][1] + oy, pts[0][2] + oz, f.v[0]);
        if (!f.m.two && f.nv[0] * f.v[0][0] + f.nv[1] * f.v[0][1] + f.nv[2] * f.v[0][2] >= 0) continue;
        zs = f.v[0][2]; pj(V, f.v[0], f.s[0]);
        for (k = 1; k < n; k++) { vx(V, pts[k][0] + ox, pts[k][1] + oy, pts[k][2] + oz, f.v[k]); zs += f.v[k][2]; pj(V, f.v[k], f.s[k]); }
        f.z = zs / n; f.part = p;
        plist.push(f);
      }
      if (mode !== 'global') {
        if (!p.fixed) plist.sort(byZ);
        for (j = 0; j < plist.length; j++) drawFace(ctx, plist[j], V, extra);
        if (p.post) p.post(ctx, V, p);
      }
    }
    if (mode === 'global') {
      list.sort(byZ);
      for (j = 0; j < list.length; j++) drawFace(ctx, list[j], V, extra);
      for (i = 0; i < order.length; i++) if (order[i].post && order[i].alpha > 0.002) order[i].post(ctx, V, order[i]);
    }
  }
  function byZ(a, b) { return b.z - a.z; }
  function pathFace(ctx, s) {
    ctx.beginPath(); ctx.moveTo(s[0][0], s[0][1]);
    for (var k = 1; k < s.length; k++) ctx.lineTo(s[k][0], s[k][1]);
    ctx.closePath();
  }
  function drawFace(ctx, f, V, extra) {
    var m = f.m, s = f.s, p = f.part, a = m.a * p.alpha;
    if (m.kind === 'die') { if (extra && extra.die) extra.die(ctx, f, V, a); return; }
    pathFace(ctx, s);
    var st;
    if (m.kind === 'glass') {
      var cx = 0, cy = 0, k, r = 0;
      for (k = 0; k < s.length; k++) { cx += s[k][0]; cy += s[k][1]; }
      cx /= s.length; cy /= s.length;
      for (k = 0; k < s.length; k += 3) { var dx = s[k][0] - cx, dy = s[k][1] - cy, dd = dx * dx + dy * dy; if (dd > r) r = dd; }
      r = Math.sqrt(r) || 1;
      shade(m, f.nv, f.v[0], _c0);
      var g = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.05, cx, cy, r);
      g.addColorStop(0, 'rgba(210,235,255,' + (0.28 * a) + ')');
      g.addColorStop(0.45, 'rgba(60,95,120,' + (0.3 * a) + ')');
      g.addColorStop(0.82, 'rgba(120,90,200,' + (0.36 * a) + ')');
      g.addColorStop(0.93, 'rgba(90,200,170,' + (0.4 * a) + ')');
      g.addColorStop(1, 'rgba(235,245,255,' + (0.75 * a) + ')');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fill();
      var spk = clamp((_c0[0] + _c0[1] + _c0[2]) / 765 - 0.15, 0, 1);
      if (spk > 0.02) {
        var g2 = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.4, 0, cx - r * 0.38, cy - r * 0.4, r * 0.55);
        g2.addColorStop(0, 'rgba(255,255,255,' + (0.55 * spk * a) + ')'); g2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g2; ctx.fill();
      }
      ctx.strokeStyle = 'rgba(220,240,255,' + (0.5 * a) + ')'; ctx.lineWidth = 1; ctx.stroke();
      return;
    }
    if (m.gloss) {
      var lo = 1e9, hi = -1, kl = 0, kh = 0, cl = null, ch = null;
      for (var q = 0; q < s.length; q++) {
        shade(m, f.nv, f.v[q], _c1);
        var L = _c1[0] + _c1[1] + _c1[2];
        if (L < lo) { lo = L; kl = q; cl = [_c1[0], _c1[1], _c1[2]]; }
        if (L > hi) { hi = L; kh = q; ch = [_c1[0], _c1[1], _c1[2]]; }
      }
      if (hi - lo > 6 && kl !== kh) {
        var gr = ctx.createLinearGradient(s[kl][0], s[kl][1], s[kh][0], s[kh][1]);
        gr.addColorStop(0, rgb(cl)); gr.addColorStop(1, rgb(ch)); st = gr;
      } else st = rgb(ch);
    } else {
      shade(m, f.nv, f.v[0], _c0);
      if (f.rib && f.rib !== 1) { _c0[0] *= f.rib; _c0[1] *= f.rib; _c0[2] *= f.rib; }
      st = rgb(_c0);
    }
    ctx.globalAlpha = a; ctx.fillStyle = st; ctx.fill();
    if (a > 0.98) { ctx.strokeStyle = st; ctx.lineWidth = 0.9; ctx.stroke(); }
    if (p.edge > 0.01) { ctx.globalAlpha = p.edge; ctx.strokeStyle = GOLD; ctx.lineWidth = 0.8; ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function softShadow(ctx, pts, blur, alpha) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,' + alpha + ')'; ctx.shadowBlur = blur; ctx.shadowOffsetX = 20000; ctx.shadowOffsetY = 0;
    ctx.beginPath(); ctx.moveTo(pts[0][0] - 20000, pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] - 20000, pts[i][1]);
    ctx.closePath(); ctx.fillStyle = '#000'; ctx.fill();
    ctx.restore();
  }
  /* Weiche Schatten in 1/4-Auflösung (spart auf schwachen Geräten viel Zeit) */
  function ShadowLayer() {
    var c = D.createElement('canvas'), x = c.getContext('2d'), S = 0.25, W0 = 1, H0 = 1;
    return {
      begin: function (Wd, Hd) {
        var a = Math.max(1, Math.ceil(Wd * S)), b = Math.max(1, Math.ceil(Hd * S));
        if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } else x.clearRect(0, 0, a, b);
        W0 = Wd; H0 = Hd;
      },
      poly: function (pts, blur, alpha) {
        var q = [], i; for (i = 0; i < pts.length; i++) q.push([pts[i][0] * S, pts[i][1] * S]);
        softShadow(x, q, Math.max(1, blur * S), alpha);
      },
      end: function (ctx) { ctx.imageSmoothingEnabled = true; ctx.drawImage(c, 0, 0, W0, H0); }
    };
  }
  function cachedBg(Wd, Hd, cx, cy) {
    var c = canvasOf(Wd, Hd); bgGlow(c.getContext('2d'), Wd, Hd, cx, cy); return c;
  }
  /* Adaptive Qualität: bei langsamen Frames Auflösung senken */
  function Perf(onDrop) {
    var acc = 0, n = 0, lvl = 0;
    return {
      scale: function () { return [2, 1.5, 1.15, 1][lvl]; },
      tick: function (dt) {
        if (dt <= 0 || dt > 0.2) return;
        acc += dt; n++;
        if (n >= 40) { var avg = acc / n; acc = 0; n = 0; if (avg > 0.026 && lvl < 3) { lvl++; onDrop(); } }
      }
    };
  }
  function groundGrid(ctx, V, y, ext, step, cx, cz, Wd, Hd) {
    var c = project(V, cx, y, cz);
    var g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], Math.max(Wd, Hd) * 0.55);
    g.addColorStop(0, 'rgba(242,181,68,0.16)'); g.addColorStop(0.5, 'rgba(120,120,120,0.07)'); g.addColorStop(1, 'rgba(120,120,120,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath();
    for (var v = -ext; v <= ext + 0.01; v += step) {
      var a = project(V, cx + v, y, cz - ext), b = project(V, cx + v, y, cz + ext);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      a = project(V, cx - ext, y, cz + v); b = project(V, cx + ext, y, cz + v);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();
  }
  function bgGlow(ctx, Wd, Hd, x, y) {
    ctx.fillStyle = '#080808'; ctx.fillRect(0, 0, Wd, Hd);
    var g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(Wd, Hd) * 0.7);
    g.addColorStop(0, 'rgba(58,46,24,0.55)'); g.addColorStop(0.45, 'rgba(24,21,16,0.5)'); g.addColorStop(1, 'rgba(8,8,8,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd);
  }
  /* Sensor-Oberfläche: irisierendes Silizium mit Pixelraster + wanderndem Reflex */
  function makeDieDrawer(getYaw) {
    return function (ctx, f, V, a) {
      var s = f.s, v = f.v, nv = f.nv;
      var cz = (v[0][2] + v[2][2]) / 2, cxv = (v[0][0] + v[2][0]) / 2, cyv = (v[0][1] + v[2][1]) / 2;
      var il = 1 / Math.sqrt(cxv * cxv + cyv * cyv + cz * cz);
      var facing = -(nv[0] * cxv + nv[1] * cyv + nv[2] * cz) * il;
      var yaw = getYaw();
      var hue = 215 + 55 * Math.sin(yaw * 1.7) + 70 * (1 - facing);
      pathFace(ctx, s);
      ctx.globalAlpha = a;
      var g = ctx.createLinearGradient(s[0][0], s[0][1], s[2][0], s[2][1]);
      var band = 0.5 + 0.38 * Math.sin(yaw * 1.3 + 0.6);
      g.addColorStop(0, 'hsl(' + (hue | 0) + ',38%,13%)');
      g.addColorStop(clamp(band - 0.28, 0.01, 0.97), 'hsl(' + ((hue + 35) | 0) + ',48%,22%)');
      g.addColorStop(clamp(band, 0.02, 0.98), 'hsl(' + ((hue + 85) | 0) + ',62%,40%)');
      g.addColorStop(clamp(band + 0.12, 0.03, 0.99), 'hsl(' + ((hue + 140) | 0) + ',58%,30%)');
      g.addColorStop(1, 'hsl(' + ((hue + 170) | 0) + ',40%,12%)');
      ctx.fillStyle = g; ctx.fill();
      /* Glanz */
      var spec = 0, kk; for (kk = 0; kk < 4; kk++) { shade(GL_DIE, nv, v[kk], _c1); spec += _c1[0]; }
      spec = clamp(spec / 4 / 255 - 0.12, 0, 0.6);
      if (spec > 0.02) {
        var g2 = ctx.createLinearGradient(s[1][0], s[1][1], s[3][0], s[3][1]);
        g2.addColorStop(0, 'rgba(255,240,210,0)'); g2.addColorStop(clamp(1 - band, 0.05, 0.95), 'rgba(255,240,210,' + (spec * 0.7) + ')'); g2.addColorStop(1, 'rgba(255,240,210,0)');
        ctx.fillStyle = g2; ctx.fill();
      }
      /* Pixelraster */
      var nx = f.gx || 16, ny = f.gy || 11, i, t, A = [0, 0, 0], B = [0, 0, 0], pa = [0, 0], pb = [0, 0];
      ctx.beginPath();
      for (i = 1; i < nx; i++) {
        t = i / nx;
        A[0] = lerp(v[0][0], v[1][0], t); A[1] = lerp(v[0][1], v[1][1], t); A[2] = lerp(v[0][2], v[1][2], t);
        B[0] = lerp(v[3][0], v[2][0], t); B[1] = lerp(v[3][1], v[2][1], t); B[2] = lerp(v[3][2], v[2][2], t);
        pj(V, A, pa); pj(V, B, pb); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]);
      }
      for (i = 1; i < ny; i++) {
        t = i / ny;
        A[0] = lerp(v[0][0], v[3][0], t); A[1] = lerp(v[0][1], v[3][1], t); A[2] = lerp(v[0][2], v[3][2], t);
        B[0] = lerp(v[1][0], v[2][0], t); B[1] = lerp(v[1][1], v[2][1], t); B[2] = lerp(v[1][2], v[2][2], t);
        pj(V, A, pa); pj(V, B, pb); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1; ctx.stroke();
      pathFace(ctx, s); ctx.strokeStyle = 'rgba(242,181,68,' + (0.55 * a) + ')'; ctx.lineWidth = 1; ctx.stroke();
      ctx.globalAlpha = 1;
    };
  }
  var GL_DIE = mat({ c: [0, 0, 0], kd: 0, amb: 0, ks: 1.2, sh: 18, rim: 0 });

  var M_CERAMIC = mat({ c: [62, 54, 48], kd: 0.85, ks: 0.22, sh: 26, amb: 0.2, gloss: true });
  var M_CERAMIC_S = mat({ c: [44, 39, 35], kd: 0.85, ks: 0.15, sh: 20, amb: 0.2 });
  var M_GOLD = mat({ c: [214, 158, 58], kd: 0.75, ks: 0.95, sh: 34, amb: 0.34, rim: 0.4 });
  var M_GOLD_S = mat({ c: [190, 136, 44], kd: 0.8, ks: 0.7, sh: 30, amb: 0.3 });
  var M_SIL = mat({ c: [96, 98, 110], kd: 0.8, ks: 0.8, sh: 60, amb: 0.22, gloss: true });
  var M_SIL_S = mat({ c: [64, 66, 76], kd: 0.8, ks: 0.5, sh: 40, amb: 0.22 });
  var M_DIE = mat({ c: [0, 0, 0], kind: 'die' });

  /* Ein Sensor-Chip: Keramikträger, Gold-Kontakte, Bonddrähte, Silizium-Die */
  function buildChip(spec, pkgW, pkgD, th, dieM, padPitch) {
    var F = [], w = spec.w, d = spec.h;
    box(F, 0, th / 2, 0, pkgW, th, pkgD, { top: M_CERAMIC, side: M_CERAMIC_S, bottom: M_CERAMIC_S });
    /* Kontakte an den Kanten */
    var sides = [[pkgW, pkgD / 2, 0, -1], [pkgW, -pkgD / 2, 0, 1], [pkgD, pkgW / 2, 1, 1], [pkgD, -pkgW / 2, 1, -1]];
    var i, j, cnt, L, off, eps = 0.03;
    for (i = 0; i < 4; i++) {
      L = sides[i][0]; cnt = Math.floor((L - 2) / (padPitch * 1.3)); off = -((cnt - 1) * padPitch * 1.3) / 2;
      for (j = 0; j < cnt; j++) {
        var u = off + j * padPitch * 1.3, hw = padPitch * 0.32, y0 = th * 0.15, y1 = th * 0.92;
        if (sides[i][2] === 0) {
          var zz = sides[i][1] + (sides[i][1] > 0 ? eps : -eps);
          F.push(face([[u - hw, y0, zz], [u + hw, y0, zz], [u + hw, y1, zz], [u - hw, y1, zz]], M_GOLD_S, [0, 0, sides[i][1] > 0 ? 1 : -1]));
        } else {
          var xx = sides[i][1] + (sides[i][1] > 0 ? eps : -eps);
          F.push(face([[xx, y0, u - hw], [xx, y0, u + hw], [xx, y1, u + hw], [xx, y1, u - hw]], M_GOLD_S, [sides[i][1] > 0 ? 1 : -1, 0, 0]));
        }
      }
    }
    /* Bond-Pads oben */
    var dw = w + dieM * 2, dd = d + dieM * 2, ty = th + 0.02, wires = [];
    var gapX = (pkgW - dw) / 2, gapZ = (pkgD - dd) / 2;
    function pads(len, fixed, alongX, sign, gap) {
      var n = Math.floor(len / padPitch), o = -((n - 1) * padPitch) / 2, pw = padPitch * 0.34, pl = Math.min(gap * 0.32, 1.4);
      for (var k = 0; k < n; k++) {
        var c = o + k * padPitch, pc = fixed + sign * (gap * 0.45);
        if (alongX) {
          F.push(face([[c - pw, ty, pc - pl / 2], [c + pw, ty, pc - pl / 2], [c + pw, ty, pc + pl / 2], [c - pw, ty, pc + pl / 2]], M_GOLD, [0, 1, 0]));
          wires.push([c, ty, pc - sign * pl * 0.3, c * 0.96, th + 0.55, fixed - sign * dieM * 0.35]);
        } else {
          F.push(face([[pc - pl / 2, ty, c - pw], [pc + pl / 2, ty, c - pw], [pc + pl / 2, ty, c + pw], [pc - pl / 2, ty, c + pw]], M_GOLD, [0, 1, 0]));
          wires.push([pc - sign * pl * 0.3, ty, c, fixed - sign * dieM * 0.35, th + 0.55, c * 0.96]);
        }
      }
    }
    pads(dw * 0.9, dd / 2, true, 1, gapZ); pads(dw * 0.9, -dd / 2, true, -1, gapZ);
    pads(dd * 0.86, dw / 2, false, 1, gapX); pads(dd * 0.86, -dw / 2, false, -1, gapX);
    /* Die */
    box(F, 0, th + 0.3, 0, dw, 0.6, dd, { top: M_SIL, side: M_SIL_S });
    var yA = th + 0.61, x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
    F.push(face([[x0, yA, z0], [x1, yA, z0], [x1, yA, z1], [x0, yA, z1]], M_DIE, [0, 1, 0], { gx: Math.max(6, Math.round(w / 1.6)), gy: Math.max(4, Math.round(d / 1.6)) }));
    var P = part(F, { fixed: true });
    P.wires = wires; P.top = th + 0.6; P.spec = spec; P.pw = pkgW; P.pd = pkgD;
    P.post = function (ctx, V, p) {
      var o = p.off, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], sa = [0, 0], sb = [0, 0], sc = [0, 0];
      ctx.beginPath();
      for (var q = 0; q < p.wires.length; q++) {
        var wv = p.wires[q];
        vx(V, wv[0] + o[0], wv[1] + o[1], wv[2] + o[2], a); pj(V, a, sa);
        vx(V, wv[3] + o[0], wv[4] + o[1], wv[5] + o[2], b); pj(V, b, sb);
        vx(V, (wv[0] + wv[3]) / 2 + o[0], th + 1.25 + o[1], (wv[2] + wv[5]) / 2 + o[2], c); pj(V, c, sc);
        ctx.moveTo(sa[0], sa[1]);
        ctx.quadraticCurveTo(2 * sc[0] - (sa[0] + sb[0]) / 2, 2 * sc[1] - (sa[1] + sb[1]) / 2, sb[0], sb[1]);
      }
      ctx.globalAlpha = p.alpha; ctx.strokeStyle = 'rgba(255,214,130,0.8)'; ctx.lineWidth = Math.max(0.6, V.f / V.d * 0.12); ctx.stroke(); ctx.globalAlpha = 1;
    };
    return P;
  }

  /* ================================================================== *
   *  MODUL 1 – 3D-Sensorgrößen
   * ================================================================== */
  function modSensor(root) {
    var self = { root: root }, F, cv, ctx, loop, chips = [], cam, mt = 0, mtT = 0, H, r = 1, Wd = 1, Hd = 1, hn, view, SL = ShadowLayer(), bg = null, perf = Perf(function () { resize(); });
    self.boot = function () {
      F = frame(root, { key: 'sensor', kick: '01 · Sensorgröße', title: 'Drei Sensoren im echten Größenverhältnis', sub: 'Smartphone, APS-C und Vollformat – maßstabsgetreu zueinander. Ziehen zum Drehen.', aria: '3D-Modell: Smartphone-Sensor, APS-C-Sensor und Vollformat-Sensor im Größenvergleich', sim: false, statsCls: 'vgx-bars' });
      cv = F.cv; ctx = cv.getContext('2d');
      F.stage.className += ' vgx-grab';
      cam = { yaw: -0.42, pitch: 0.7, dist: 260, f: 800, t: [0, 2, 0], minP: 0.22, maxP: 1.35, sx: 0, sy: 0 };
      chips.push(buildChip(SENS.phone, 13.6, 11.6, 1.2, 0.5, 0.95));
      chips.push(buildChip(SENS.apsc, 32, 25, 2.2, 1.0, 1.45));
      chips.push(buildChip(SENS.ff, 46, 36, 2.6, 1.2, 1.7));
      var die = makeDieDrawer(function () { return cam.yaw; });
      view = { die: die, partKey: function (a, b) { return mt > 0.5 ? a.off[1] - b.off[1] : b.vz - a.vz; } };
      seg(F.ctrl, 'Anordnung', ['Nebeneinander', 'Übereinander'], 0, function (i) { mtT = i; if (RM) mt = i; cam.idle = 0; loop.kick(); });
      /* Balken */
      var big = h('div', 'vgx-big', F.stats, '<b>' + fmt(SENS.ff.rel, 1) + '×</b><span>so viel Fläche hat der Vollformat-Sensor wie der Smartphone-Sensor (' + fmt(SENS.ff.area, 1) + ' mm² statt ' + fmt(SENS.phone.area, 1) + ' mm²).</span>');
      big = null;
      var rows = [SENS.phone, SENS.apsc, SENS.ff], fills = [];
      for (var i = 0; i < rows.length; i++) {
        var s = rows[i], b = h('div', 'vgx-bar', F.stats);
        h('div', '', b, '<strong>' + s.name + '</strong>' + s.sub);
        var tr = h('div', 'vgx-tr', b), fl = h('div', 'vgx-fl', tr); fills.push([fl, s.area / SENS.ff.area]);
        h('div', 'vgx-nm', b, fmt(s.w, 1) + ' × ' + fmt(s.h, s.h % 1 ? 1 : 0) + ' mm · ' + fmt(s.area, 1) + ' mm²<i>' + (i === 0 ? '1×' : fmt(s.rel, 1) + '×') + '</i>');
      }
      setTimeout(function () { for (var k = 0; k < fills.length; k++) fills[k][0].style.width = (fills[k][1] * 100) + '%'; }, 80);
      hn = hint(F.stage, 'Ziehen zum Drehen');
      orbit(F.stage, cam, function () { loop.kick(); }, function () { hn.hide(); });
      loop = Loop(draw);
      watchSize(F.stage, function () { resize(); loop.kick(); });
      resize();
      layout(1);
      F.ready();
    };
    function resize() {
      r = fitCanvas(cv, F.stage, perf.scale()); Wd = cv.width; Hd = cv.height; bg = null;
    }
    var POS_SIDE = null;
    function layout(t) {
      if (!POS_SIDE) {
        var gap = 9, tot = 0, i; for (i = 0; i < chips.length; i++) tot += chips[i].pw; tot += gap * (chips.length - 1);
        var x = -tot / 2; POS_SIDE = [];
        for (i = 0; i < chips.length; i++) { POS_SIDE.push([x + chips[i].pw / 2, 0, 0]); x += chips[i].pw + gap; }
      }
      var y = 0, stackY = [0, 0, 0];
      stackY[2] = 0; stackY[1] = chips[2].top + 7.5; stackY[0] = stackY[1] + chips[1].top + 7.5;
      for (var k = 0; k < chips.length; k++) {
        var e = t;
        chips[k].off[0] = lerp(POS_SIDE[k][0], 0, e);
        chips[k].off[1] = lerp(0, stackY[k], e);
        chips[k].off[2] = lerp(POS_SIDE[k][2], 0, e);
      }
      y = y;
    }
    function draw(time, dt) {
      perf.tick(dt);
      var more = orbitStep(cam, dt, 0.12);
      var d = mtT - mt;
      if (Math.abs(d) > 0.001) { mt += d * (1 - Math.pow(0.0015, dt)); more = true; } else mt = mtT;
      var e = mt * mt * (3 - 2 * mt);
      layout(e);
      /* Kamera-Fit */
      var mob = Wd / r < 560;
      var spanW = lerp(124, 60, e), spanH = lerp(60, 50, e);
      cam.f = Math.min(Wd * (mob ? 1.0 : 0.74) / spanW, Hd * (mob ? 0.72 : 0.62) / spanH) * cam.dist;
      cam.t[1] = lerp(1.5, 9, e);
      cam.sy = lerp(-Hd * 0.04, Hd * 0.02, e); cam.sx = lerp(0, mob ? -Wd * 0.1 : -Wd * 0.08, e);
      var V = mkView(cam, Wd, Hd);
      if (!bg) bg = cachedBg(Wd, Hd, Wd / 2, Hd * 0.56);
      ctx.drawImage(bg, 0, 0);
      groundGrid(ctx, V, -0.02, 90, 10, 0, 0, Wd, Hd);
      SL.begin(Wd, Hd);
      /* Schatten */
      for (var i = 0; i < chips.length; i++) {
        var ch = chips[i], o = ch.off, hw = ch.pw / 2 + 0.6, hd = ch.pd / 2 + 0.6;
        var lift = o[1], sp = [];
        var pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
        for (var q = 0; q < 4; q++) { var pp = project(V, o[0] + pts[q][0] + lift * 0.25, 0, o[2] + pts[q][1] + lift * 0.18); sp.push(pp); }
        SL.poly(sp, (8 + lift * 1.6) * r * (V.f / V.d) / 3.2, clamp(0.75 - lift * 0.02, 0.2, 0.75));
      }
      SL.end(ctx);
      render3(ctx, V, chips, 'parts', view);
      labels(V, e);
      return more || (!RM && cam.idle < 1e9);
    }
    function labels(V, e) {
      var fs = Math.round((Wd / r < 560 ? 10.5 : 12) * r);
      ctx.textBaseline = 'top';
      for (var i = 0; i < chips.length; i++) {
        var ch = chips[i], o = ch.off, s = ch.spec;
        var a1 = project(V, o[0], o[1], o[2] - ch.pd / 2 - 2);
        a1[1] += 8 * r;
        var a2 = project(V, o[0] + ch.pw / 2, o[1] + ch.top, o[2] - ch.pd / 2);
        var colX = Wd * (Wd / r < 560 ? 0.72 : 0.74);
        var lx = lerp(a1[0], colX + 14 * r, e), ly = lerp(a1[1], a2[1] - fs * 0.9, e);
        var al = Math.abs(e - 0.5) * 2;
        ctx.globalAlpha = al;
        if (e > 0.5) {
          ctx.strokeStyle = 'rgba(242,181,68,0.55)'; ctx.lineWidth = r;
          ctx.beginPath(); ctx.moveTo(a2[0], a2[1]); ctx.lineTo(colX, a2[1]); ctx.lineTo(colX + 8 * r, ly + fs * 0.9); ctx.stroke();
          ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(a2[0], a2[1], 2.2 * r, 0, 7); ctx.fill();
        }
        ctx.textAlign = e > 0.5 ? 'left' : 'center';
        ctx.font = '600 ' + fs + 'px ' + FONT; ctx.fillStyle = '#ececec';
        ctx.fillText(_t(s.name), lx, ly);
        ctx.font = '500 ' + Math.round(fs * 0.92) + 'px ' + FONT; ctx.fillStyle = GOLD;
        ctx.fillText(fmt(s.area, 1) + ' mm²', lx, ly + fs * 1.3);
        if (Wd / r >= 560) { ctx.fillStyle = '#8a8a8a'; ctx.fillText(fmt(s.w, 1) + ' × ' + fmt(s.h, s.h % 1 ? 1 : 0) + ' mm', lx, ly + fs * 2.55); }
      }
      ctx.globalAlpha = 1;
    }
    self.resume = function () { loop.start(); };
    self.pause = function () { loop.stop(); };
    return self;
  }

  /* ================================================================== *
   *  MODUL 2 – Licht pro Pixel
   * ================================================================== */
  function modPixel(root) {
    var self = { root: root }, F, cv, ctx, loop, r = 1, Wd = 1, Hd = 1, phi = 2.5, sl, stP, stC, stR, info;
    var PAN = [
      { name: 'Smartphone', sub: '50 MP · Pixel 1,2 µm', pitch: 1.2, n: 11 },
      { name: 'Kamera · Sony α7R II', sub: '42 MP · Pixel 4,5 µm', pitch: 4.5, n: 3 }
    ];
    var T_EXP = 3.2, T_HOLD = 1.6, T_DRAIN = 0.5, cyc = 0, sparks = [];
    var VIS_RATE = 140; /* sichtbare Photonen pro Sekunde und Feld (Deko-Obergrenze) */
    var bgc = null, perf = Perf(function () { resize(); });
    self.boot = function () {
      F = frame(root, { key: 'pixel', kick: '02 · Licht pro Pixel', title: 'Photonen-Regen auf kleine und große Pixel', sub: 'Gleiche Fläche, gleiches Licht. Große Pixel fangen mehr Photonen – ihr Füllstand schwankt weniger. Diese Schwankung ist das Bildrauschen.', aria: 'Simulation: Photonen fallen auf kleine Smartphone-Pixel und große Kamera-Pixel', sim: true });
      cv = F.cv; ctx = cv.getContext('2d');
      for (var p = 0; p < PAN.length; p++) {
        var P = PAN[p]; P.cells = []; P.area = P.pitch * P.pitch;
        for (var i = 0; i < P.n * P.n; i++) P.cells.push({ c: 0, h: 0, fl: 0 });
      }
      sl = range(F.ctrl, 'Lichtmenge', 0, 100, 1, 45, function (v) { return phiFrom(v) < 1 ? 'Nacht' : phiFrom(v) < 6 ? 'Dämmerung' : 'Tag'; }, function (v) { phi = phiFrom(v); stats(); if (RM) instant(); loop.kick(); }, ['Wenig Licht', 'Viel Licht']);
      phi = phiFrom(45);
      info = h('p', 'vgx-info', F.ctrl, 'Photonen treffen zufällig ein. Bei <b>N</b> Photonen schwankt der Wert um etwa <b>√N</b> – relativ also um 1/√N. Wenige Photonen = starkes Rauschen.');
      stR = stat(F.stats, '', 'Fläche pro Pixel');
      stP = stat(F.stats, '', 'Ø Photonen pro Pixel');
      stC = stat(F.stats, '', 'Rauschen (Schrotrauschen)');
      stats();
      loop = Loop(draw);
      watchSize(F.stage, function () { resize(); loop.kick(); });
      resize();
      if (RM) instant();
      F.ready();
    };
    function phiFrom(v) { return 0.25 * Math.pow(100, v / 100); }
    function stats() {
      var a = PAN[0].area, b = PAN[1].area, na = phi * a, nb = phi * b;
      stR.set(fmt(a, 2) + ' / ' + fmt(b, 1) + ' µm²', 'Fläche pro Pixel · <em>' + fmt(b / a, 0) + '× größer</em>');
      stP.set((na < 10 ? fmt(na, 1) : fmtInt(na)) + ' / ' + (nb < 10 ? fmt(nb, 1) : fmtInt(nb)), 'Ø Photonen pro Pixel · Handy / Kamera');
      stC.set('±' + (na > 0 ? Math.min(999, Math.round(100 / Math.sqrt(na))) : 999) + ' % / ±' + Math.round(100 / Math.sqrt(nb)) + ' %', 'Rauschen (1/√N) · Handy / Kamera');
    }
    function instant() {
      for (var p = 0; p < PAN.length; p++) { var P = PAN[p], E = phi * P.area; for (var i = 0; i < P.cells.length; i++) { var c = P.cells[i]; c.c = poisson(E); c.h = c.c / E; } }
      cyc = T_EXP + 0.01; sparks.length = 0;
    }
    function resize() { r = fitCanvas(cv, F.stage, perf.scale()); Wd = cv.width; Hd = cv.height; bgc = null; }
    function draw(t, dt) {
      var exp = 0;
      perf.tick(dt);
      if (!RM) {
        cyc += dt;
        if (cyc > T_EXP + T_HOLD + T_DRAIN) { cyc = 0; for (var p = 0; p < PAN.length; p++) for (var i = 0; i < PAN[p].cells.length; i++) PAN[p].cells[i].c = 0; }
        exp = cyc < T_EXP ? cyc / T_EXP : 1;
        if (cyc < T_EXP) accumulate(dt);
      } else exp = 1;
      var stack = Wd / r < 640;
      if (!bgc) {
        bgc = canvasOf(Wd, Hd); var bx = bgc.getContext('2d'); bx.fillStyle = '#080808'; bx.fillRect(0, 0, Wd, Hd);
        var sv = ctx; ctx = bx;
        for (var kk = 0; kk < PAN.length; kk++) panelBg(kk, stack ? 0 : kk * Wd / 2, stack ? kk * Hd / 2 : 0, stack ? Wd : Wd / 2, stack ? Hd / 2 : Hd);
        ctx = sv;
      }
      ctx.drawImage(bgc, 0, 0);
      for (var k = 0; k < PAN.length; k++) {
        var x0 = stack ? 0 : k * Wd / 2, y0 = stack ? k * Hd / 2 : 0, pw = stack ? Wd : Wd / 2, ph = stack ? Hd / 2 : Hd;
        panel(PAN[k], x0, y0, pw, ph, dt, exp, k);
      }
      /* Trennlinie */
      ctx.strokeStyle = '#1f1f1f'; ctx.lineWidth = r; ctx.beginPath();
      if (stack) { ctx.moveTo(0, Hd / 2); ctx.lineTo(Wd, Hd / 2); } else { ctx.moveTo(Wd / 2, 0); ctx.lineTo(Wd / 2, Hd); }
      ctx.stroke();
      return !RM;
    }
    function accumulate(dt) {
      for (var p = 0; p < PAN.length; p++) {
        var P = PAN[p], lam = phi * P.area * dt / T_EXP;
        for (var i = 0; i < P.cells.length; i++) { var n = poisson(lam); if (n) { P.cells[i].c += n; if (Math.random() < 0.5) P.cells[i].fl = 1; } }
        /* sichtbare Photonen (Deko, Dichte ∝ Lichtmenge, gleich je Fläche) */
        var vis = Math.min(VIS_RATE, phi * 182 / T_EXP) * dt, m = Math.floor(vis) + (Math.random() < vis % 1 ? 1 : 0);
        for (var j = 0; j < m; j++) sparks.push({ p: p, x: Math.random(), z: Math.random(), y: 1.6 + Math.random() * 0.9, v: 2.6 + Math.random() * 0.8 });
      }
    }
    function panelView(x0, y0, pw, ph) {
      var size = Math.min(pw * 0.62, ph * 0.78);
      return mkView({ yaw: 0.6, pitch: 0.62, dist: 4, f: size * 2.75, t: [0, 0.18, 0], sx: x0 + pw * 0.54 - Wd / 2, sy: y0 + ph * 0.6 - Hd / 2 }, Wd, Hd);
    }
    function panelBg(k, x0, y0, pw, ph) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y0, pw, ph); ctx.clip();
      var g = ctx.createRadialGradient(x0 + pw / 2, y0 + ph * 0.62, 0, x0 + pw / 2, y0 + ph * 0.62, pw * 0.6);
      g.addColorStop(0, k ? 'rgba(60,46,20,0.5)' : 'rgba(40,40,46,0.5)'); g.addColorStop(1, 'rgba(8,8,8,0)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, pw, ph);
      var V = panelView(x0, y0, pw, ph);
      var base = [project(V, -0.53, 0, -0.53), project(V, 0.53, 0, -0.53), project(V, 0.53, 0, 0.53), project(V, -0.53, 0, 0.53)];
      softShadow(ctx, base, 26 * r, 0.8);
      pathFace(ctx, base); ctx.fillStyle = '#101010'; ctx.fill(); ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = r; ctx.stroke();
      var fr = [project(V, -0.53, 0, -0.53), project(V, 0.53, 0, -0.53), project(V, 0.53, -0.06, -0.53), project(V, -0.53, -0.06, -0.53)];
      pathFace(ctx, fr); ctx.fillStyle = '#161616'; ctx.fill();
      var lf = [project(V, -0.53, 0, -0.53), project(V, -0.53, 0, 0.53), project(V, -0.53, -0.06, 0.53), project(V, -0.53, -0.06, -0.53)];
      pathFace(ctx, lf); ctx.fillStyle = '#0d0d0d'; ctx.fill();
      ctx.restore();
    }
    function panel(P, x0, y0, pw, ph, dt, exp, k) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y0, pw, ph); ctx.clip();
      var V = panelView(x0, y0, pw, ph), cam = { yaw: 0.6 };
      var n = P.n, cw = 1 / n, Hm = 0.52, i, j;
      /* Säulen sortiert von hinten nach vorn */
      if (!P.order || P.oyaw !== cam.yaw) {
        P.order = []; for (i = 0; i < n * n; i++) P.order.push(i);
        P.order.sort(function (a, b) {
          var A = project(V, ((a % n) + 0.5) * cw - 0.5, 0, (Math.floor(a / n) + 0.5) * cw - 0.5), B = project(V, ((b % n) + 0.5) * cw - 0.5, 0, (Math.floor(b / n) + 0.5) * cw - 0.5);
          return B[2] - A[2];
        });
        P.oyaw = cam.yaw;
      }
      var E = phi * P.area, drain = cyc > T_EXP + T_HOLD, sum = 0, sum2 = 0;
      for (var q = 0; q < P.order.length; q++) {
        var idx = P.order[q], c = P.cells[idx];
        var target = drain ? 0 : (E > 0 ? c.c / E : 0);
        c.h += (target - c.h) * (RM ? 1 : 1 - Math.pow(0.0005, dt));
        sum += c.c; sum2 += c.c * c.c;
        var hgt = Math.min(c.h, 2.1) * Hm * 0.62, inset = cw * (n > 5 ? 0.1 : 0.07);
        var xa = (idx % n) * cw - 0.5 + inset, xb = xa + cw - 2 * inset, za = Math.floor(idx / n) * cw - 0.5 + inset, zb = za + cw - 2 * inset;
        /* Topf (Wand-Umriss) */
        var w0 = project(V, xa, 0, za), w1 = project(V, xb, 0, za), w2 = project(V, xb, 0, zb), w3 = project(V, xa, 0, zb);
        ctx.beginPath(); ctx.moveTo(w0[0], w0[1]); ctx.lineTo(w1[0], w1[1]); ctx.lineTo(w2[0], w2[1]); ctx.lineTo(w3[0], w3[1]); ctx.closePath();
        ctx.fillStyle = '#070707'; ctx.fill(); ctx.strokeStyle = '#242424'; ctx.lineWidth = Math.max(1, r * 0.8); ctx.stroke();
        if (hgt > 0.002) {
          var lv = clamp(c.h, 0, 1.8) / 1.8, t0 = project(V, xa, hgt, za), t1 = project(V, xb, hgt, za), t2 = project(V, xb, hgt, zb), t3 = project(V, xa, hgt, zb);
          var cr = lerp(120, 255, lv), cg = lerp(70, 226, lv), cb = lerp(10, 150, lv);
          /* Vorderseite (−z) und linke Seite (−x) */
          ctx.beginPath(); ctx.moveTo(w0[0], w0[1]); ctx.lineTo(w1[0], w1[1]); ctx.lineTo(t1[0], t1[1]); ctx.lineTo(t0[0], t0[1]); ctx.closePath();
          ctx.fillStyle = 'rgb(' + (cr * 0.55 | 0) + ',' + (cg * 0.45 | 0) + ',' + (cb * 0.35 | 0) + ')'; ctx.fill();
          ctx.beginPath(); ctx.moveTo(w0[0], w0[1]); ctx.lineTo(w3[0], w3[1]); ctx.lineTo(t3[0], t3[1]); ctx.lineTo(t0[0], t0[1]); ctx.closePath();
          ctx.fillStyle = 'rgb(' + (cr * 0.36 | 0) + ',' + (cg * 0.28 | 0) + ',' + (cb * 0.22 | 0) + ')'; ctx.fill();
          ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.lineTo(t1[0], t1[1]); ctx.lineTo(t2[0], t2[1]); ctx.lineTo(t3[0], t3[1]); ctx.closePath();
          var fl = c.fl; c.fl *= Math.pow(0.02, dt);
          ctx.fillStyle = 'rgb(' + Math.min(255, cr + fl * 60) + ',' + Math.min(255, cg + fl * 50 | 0) + ',' + Math.min(255, cb + fl * 70 | 0) + ')'; ctx.fill();
        }
      }
      /* Soll-Linie (Mittelwert) */
      var mh = (drain ? 0 : exp) * Hm * 0.62;
      if (mh > 0.01) {
        var m0 = project(V, -0.53, mh, -0.53), m1 = project(V, 0.53, mh, -0.53), m2 = project(V, 0.53, mh, 0.53), m3 = project(V, -0.53, mh, 0.53);
        ctx.setLineDash([4 * r, 4 * r]); ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = r;
        pathFace(ctx, [m0, m1, m2, m3]); ctx.stroke(); ctx.setLineDash([]);
      }
      /* Photonen */
      ctx.globalCompositeOperation = 'lighter';
      for (var s = sparks.length - 1; s >= 0; s--) {
        var sp = sparks[s];
        if (sp.p !== k) continue;
        var cxk = Math.min(n - 1, Math.floor(sp.x * n)), czk = Math.min(n - 1, Math.floor(sp.z * n)), cell = P.cells[czk * n + cxk];
        var floor = Math.min(cell.h, 2.1) * Hm * 0.62;
        sp.y -= sp.v * dt;
        var px = sp.x - 0.5, pz = sp.z - 0.5;
        if (sp.y <= floor) { sparks.splice(s, 1); cell.fl = 1; continue; }
        var a = project(V, px, sp.y, pz), b = project(V, px, sp.y + 0.1, pz), m2 = project(V, px, sp.y + 0.04, pz);
        ctx.strokeStyle = 'rgba(242,181,68,0.35)'; ctx.lineWidth = 1.4 * r; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(m2[0], m2[1]); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,232,170,0.95)'; ctx.lineWidth = 1.6 * r; ctx.beginPath(); ctx.moveTo(m2[0], m2[1]); ctx.lineTo(a[0], a[1]); ctx.stroke();
        ctx.fillStyle = 'rgba(255,220,140,0.3)'; ctx.beginPath(); ctx.arc(a[0], a[1], 2.6 * r, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      /* Texte */
      var fs = Math.round((Wd / r < 640 ? 11 : 12.5) * r), tx = x0 + 14 * r, ty = y0 + 14 * r;
      var tg = ctx.createLinearGradient(0, y0, 0, y0 + fs * 5.5);
      tg.addColorStop(0, 'rgba(8,8,8,0.85)'); tg.addColorStop(0.7, 'rgba(8,8,8,0.6)'); tg.addColorStop(1, 'rgba(8,8,8,0)');
      ctx.fillStyle = tg; ctx.fillRect(x0, y0, pw, fs * 5.5);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = '600 ' + fs + 'px ' + FONT; ctx.fillStyle = '#ececec'; ctx.fillText(_t(P.name), tx, ty);
      ctx.font = '500 ' + Math.round(fs * 0.9) + 'px ' + FONT; ctx.fillStyle = '#8f8f8f'; ctx.fillText(P.sub + ' · ' + (n * n) + ' ' + _t('Pixel'), tx, ty + fs * 1.4);
      var N = P.cells.length, mean = sum / N, sd = Math.sqrt(Math.max(0, sum2 / N - mean * mean));
      var noise = mean > 0 ? Math.round(sd / mean * 100) : 0;
      ctx.font = '600 ' + Math.round(fs * 0.95) + 'px ' + FONT; ctx.fillStyle = GOLD;
      ctx.fillText('Ø ' + (mean < 10 ? fmt(mean, 1) : Math.round(mean)) + ' ' + _t('Photonen') + (exp > 0.3 || RM ? ' · ' + _t('Schwankung') + ' ±' + noise + ' %' : ''), tx, ty + fs * 2.8);
      /* Belichtungs-Fortschritt */
      var bw = Math.min(pw * 0.36, 160 * r), bx = x0 + pw - bw - 14 * r, by = y0 + ph - 26 * r;
      ctx.fillStyle = '#1e1e1e'; ctx.fillRect(bx, by, bw, 2 * r);
      ctx.fillStyle = GOLD; ctx.fillRect(bx, by, bw * exp, 2 * r);
      ctx.font = '600 ' + Math.round(fs * 0.72) + 'px ' + FONT; ctx.fillStyle = '#777'; ctx.textAlign = 'right';
      ctx.fillText(_t(RM ? 'BELICHTUNG' : (cyc < T_EXP ? 'BELICHTUNG LÄUFT' : drain ? 'AUSLESEN' : 'FERTIG')), x0 + pw - 14 * r, by + 7 * r);
      ctx.restore();
    }
    self.resume = function () { loop.start(); };
    self.pause = function () { loop.stop(); sparks.length = 0; };
    return self;
  }

  /* ================================================================== *
   *  Bildverarbeitung (für Bokeh + Low-Light)
   * ================================================================== */
  var S2L = new Float32Array(256), L2S = new Uint8ClampedArray(4096);
  (function () {
    for (var i = 0; i < 256; i++) { var c = i / 255; S2L[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    for (var j = 0; j < 4096; j++) { var l = j / 4095; L2S[j] = Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055)); }
  })();
  function toLin(img) {
    var d = img.data, n = d.length / 4, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n);
    for (var i = 0, j = 0; i < n; i++, j += 4) { R[i] = S2L[d[j]]; G[i] = S2L[d[j + 1]]; B[i] = S2L[d[j + 2]]; }
    return { r: R, g: G, b: B, w: img.width, h: img.height };
  }
  function blur1(src, dst, w, hh, rad) {
    /* horizontaler + vertikaler Boxfilter (laufende Summe) */
    var x, y, i, acc, r2 = rad * 2 + 1, tmp = new Float32Array(w * hh);
    for (y = 0; y < hh; y++) {
      var o = y * w; acc = 0;
      for (x = -rad; x <= rad; x++) acc += src[o + clamp(x, 0, w - 1)];
      for (x = 0; x < w; x++) {
        tmp[o + x] = acc / r2;
        acc += src[o + Math.min(w - 1, x + rad + 1)] - src[o + Math.max(0, x - rad)];
      }
    }
    for (x = 0; x < w; x++) {
      acc = 0;
      for (y = -rad; y <= rad; y++) acc += tmp[clamp(y, 0, hh - 1) * w + x];
      for (y = 0; y < hh; y++) {
        dst[y * w + x] = acc / r2;
        acc += tmp[Math.min(hh - 1, y + rad + 1) * w + x] - tmp[Math.max(0, y - rad) * w + x];
      }
    }
    i = 0; return dst;
  }
  function blurLin(L, rad, passes) {
    var o = { r: new Float32Array(L.r), g: new Float32Array(L.g), b: new Float32Array(L.b), w: L.w, h: L.h };
    if (rad < 0.5) return o;
    var r0 = Math.max(1, Math.round(rad / Math.sqrt(passes)));
    for (var p = 0; p < passes; p++) { blur1(o.r, o.r, L.w, L.h, r0); blur1(o.g, o.g, L.w, L.h, r0); blur1(o.b, o.b, L.w, L.h, r0); }
    return o;
  }
  function linToCanvas(L) {
    var c = D.createElement('canvas'); c.width = L.w; c.height = L.h;
    var x = c.getContext('2d'), im = x.createImageData(L.w, L.h), d = im.data, n = L.w * L.h;
    for (var i = 0, j = 0; i < n; i++, j += 4) {
      d[j] = L2S[(L.r[i] >= 1 ? 4095 : L.r[i] * 4095) | 0]; d[j + 1] = L2S[(L.g[i] >= 1 ? 4095 : L.g[i] * 4095) | 0]; d[j + 2] = L2S[(L.b[i] >= 1 ? 4095 : L.b[i] * 4095) | 0]; d[j + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c;
  }
  function coverDraw(ctx, img, w, hh, fx, fy, zoom) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    var s = Math.max(w / iw, hh / ih) * (zoom || 1), dw = iw * s, dh = ih * s;
    ctx.drawImage(img, (w - dw) * (fx == null ? 0.5 : fx), (hh - dh) * (fy == null ? 0.5 : fy), dw, dh);
  }
  function canvasOf(w, hh) { var c = D.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, hh | 0); return c; }

  /* ================================================================== *
   *  MODUL 3 – Schärfentiefe / Bokeh
   * ================================================================== */
  function modBokeh(root) {
    var self = { root: root }, F, cv, ctx, loop, img = null, r = 1, Wd = 1, Hd = 1;
    var mode = 2, fN = 1.8, showErr = true, cache = {}, cur = null, prev = null, fadeT = 1, small = null, smallLin = null, hi = null, subj = null, mask = null, built = false;
    var imgDone = false, STOPS = [1.8, 2, 2.8, 4, 5.6, 8, 11, 16], info, slF, chk, segm;
    var TXT = [
      'Kleiner Sensor: Bei gleichem Bildausschnitt wirkt f/1.8 am Smartphone wie etwa <b>f/' + fmt(EQUIV_F, 1) + ' an Vollformat</b>. Der Hintergrund bleibt fast scharf.',
      'Porträtmodus: Die Unschärfe wird <b>berechnet</b>. Typische Fehler: scharfe Säume an Kanten, verwaschene Haare, falsch erkannte Bereiche.',
      'Kamera mit Vollformat und f/1.8: <b>echte optische Unschärfe</b>. Lichter werden zu runden Bokeh-Kreisen, am Bildrand leicht oval.'
    ];
    self.boot = function () {
      F = frame(root, { key: 'bokeh', kick: '03 · Schärfentiefe', title: 'Unscharfer Hintergrund: echt oder berechnet?', sub: 'Dasselbe Motiv vor Albertos Nachtaufnahme aus Paris – einmal mit Smartphone, einmal mit Porträtmodus, einmal mit Kamera.', aria: 'Simulation der Hintergrundunschärfe: Smartphone, Porträtmodus und Kamera mit Blende f/1.8', sim: true });
      cv = F.cv; ctx = cv.getContext('2d');
      segm = seg(F.ctrl, 'Aufnahmeart', ['Smartphone', 'Porträtmodus', 'Kamera f/1.8'], mode, function (i) { setMode(i); });
      slF = range(F.ctrl, 'Blende (Kamera)', 0, STOPS.length - 1, 1, 0, function (v) { return 'f/' + fmt(STOPS[v | 0], STOPS[v | 0] % 1 ? 1 : 0); }, function (v) { fN = STOPS[v | 0]; if (mode === 2) { segLabel(); swap(); } });
      var lab = h('label', 'vgx-chk', F.ctrl, '<input type="checkbox" checked><span></span>Fehler zeigen');
      chk = lab; var inp = lab.querySelector('input');
      on(inp, 'change', function () { showErr = inp.checked; loop.kick(); });
      info = h('p', 'vgx-info', F.ctrl, TXT[mode]);
      syncCtrl();
      loop = Loop(draw);
      watchSize(F.stage, function () { resize(); });
      loadImg(IMG.bokeh, function (im) { img = im; imgDone = true; resize(); F.ready(); });
    };
    function segLabel() {
      var b = segm.el.querySelectorAll('button')[2];
      if (b) b.innerHTML = 'Kamera f/' + fmt(fN, fN % 1 ? 1 : 0);
    }
    function syncCtrl() {
      slF.el.style.display = mode === 2 ? '' : 'none';
      chk.style.display = mode === 1 ? '' : 'none';
      info.innerHTML = mode === 2 && fN > 1.8 ? TXT[2].replace('f/1.8', 'f/' + fmt(fN, fN % 1 ? 1 : 0)).replace(' Lichter werden zu runden Bokeh-Kreisen, am Bildrand leicht oval.', fN >= 5.6 ? ' Mit kleinerer Öffnung wird der Hintergrund schärfer.' : ' Lichter werden zu runden Bokeh-Kreisen.') : TXT[mode];
    }
    function setMode(i) { mode = i; syncCtrl(); swap(); }
    function swap() {
      if (!built) return;
      prev = cur; cur = getFrame(); fadeT = RM || !prev ? 1 : 0; loop.kick();
    }
    function resize() {
      r = fitCanvas(cv, F.stage, 2); Wd = cv.width; Hd = cv.height;
      if (!F || !imgDone) return;
      cache = {}; built = false;
      build();
      cur = getFrame(); prev = null; fadeT = 1;
      if (loop) loop.kick();
    }
    /* Szene vorbereiten */
    var IW, IH, SC = 2, sharp, sub, GAIN = 1.7;
    function build() {
      var maxW = 1200; IW = Math.min(Wd, maxW); IH = Math.round(Hd * IW / Wd);
      sharp = canvasOf(IW, IH);
      var sx = sharp.getContext('2d');
      if (img) {
        coverDraw(sx, img, IW, IH, IW / IH < 1.2 ? 0.62 : 0.6, 0.45, IW / IH < 1.2 ? 1.0 : 1.08);
      } else {
        var g = sx.createLinearGradient(0, 0, 0, IH); g.addColorStop(0, '#0d1020'); g.addColorStop(1, '#1a120a'); sx.fillStyle = g; sx.fillRect(0, 0, IW, IH);
        for (var q = 0; q < 70; q++) { sx.fillStyle = 'rgba(255,' + (170 + Math.random() * 60 | 0) + ',90,1)'; sx.beginPath(); sx.arc(Math.random() * IW, IH * (0.3 + Math.random() * 0.4), 1 + Math.random() * 2.5, 0, 7); sx.fill(); }
      }
      /* leicht abdunkeln für Motivkontrast */
      sx.fillStyle = 'rgba(0,0,0,0.12)'; sx.fillRect(0, 0, IW, IH);
      var sw = Math.max(40, Math.round(IW / SC)), shh = Math.max(30, Math.round(IH / SC));
      small = canvasOf(sw, shh); small.getContext('2d').drawImage(sharp, 0, 0, sw, shh);
      smallLin = toLin(small.getContext('2d').getImageData(0, 0, sw, shh));
      var n = sw * shh, L, thr = 0.34, list = [], cnt = 0, i;
      for (i = 0; i < n; i++) { smallLin.r[i] *= GAIN; smallLin.g[i] *= GAIN; smallLin.b[i] *= GAIN; }
      /* Lichter (für Bokeh-Kreise) */
      for (i = 0; i < n; i++) { L = 0.2126 * smallLin.r[i] + 0.7152 * smallLin.g[i] + 0.0722 * smallLin.b[i]; if (L > thr) cnt++; }
      var step = Math.max(1, Math.ceil(Math.sqrt(cnt / 1400)));
      for (var y = 0; y < shh; y += step) for (var x = 0; x < sw; x += step) {
        i = y * sw + x; L = 0.2126 * smallLin.r[i] + 0.7152 * smallLin.g[i] + 0.0722 * smallLin.b[i];
        if (L > thr) { var mx = Math.max(smallLin.r[i], smallLin.g[i], smallLin.b[i]) || 1; list.push([x + 0.5, y + 0.5, smallLin.r[i] / mx, smallLin.g[i] / mx, smallLin.b[i] / mx, Math.min(3, (L - thr) / (1 - thr)), step]); }
      }
      hi = list;
      /* geklemmte Version für die Grundunschärfe */
      sub = { r: new Float32Array(smallLin.r), g: new Float32Array(smallLin.g), b: new Float32Array(smallLin.b), w: sw, h: shh };
      for (i = 0; i < n; i++) {
        L = 0.2126 * sub.r[i] + 0.7152 * sub.g[i] + 0.0722 * sub.b[i];
        if (L > thr) { var k = (thr + (L - thr) * 0.12) / L; sub.r[i] *= k; sub.g[i] *= k; sub.b[i] *= k; }
      }
      buildSubject();
      built = true;
    }
    /* Motiv: Silhouette mit Gegenlicht-Saum (gezeichnet, kein Foto) */
    var SUBJ;
    function subjGeom() {
      var mob = Wd / r < 560;
      var u = IH / 100 * (mob ? 0.8 : 0.84), cx = IW * (mob ? 0.4 : 0.33), by = IH;
      return { u: u, cx: cx, by: by };
    }
    function P(g, x, y) { return [g.cx + x * g.u, g.by - y * g.u]; }
    function silhouette(c, g) {
      var a;
      c.beginPath();
      a = P(g, -52, -2); c.moveTo(a[0], a[1]);
      bez(c, g, -50, 14, -42, 24, -22, 28.5);
      bez(c, g, -13, 30.5, -8.5, 33, -8, 40);
      bez(c, g, -13.5, 44, -15.5, 52, -15.2, 60);
      bez(c, g, -15.5, 75, -8.5, 81.5, 0, 81.5);
      bez(c, g, 8.5, 81.5, 15.5, 75, 15.2, 60);
      bez(c, g, 15.5, 52, 13.5, 44, 8, 40);
      bez(c, g, 8.5, 33, 13, 30.5, 22, 28.5);
      bez(c, g, 42, 24, 50, 14, 52, -2);
      c.closePath();
    }
    function bez(c, g, a, b, cc, d, e, f) { var p1 = P(g, a, b), p2 = P(g, cc, d), p3 = P(g, e, f); c.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]); }
    function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
    function hairCap(c, g, open) {
      /* Haarvolumen: leicht größer als der Kopf, unregelmäßige Kante */
      var rr = rng(11), i, n = 64, pts = [];
      for (i = 0; i <= n; i++) {
        var t = i / n, ang = Math.PI * (-0.04 + 1.08 * t);
        var j = 1 + (rr() - 0.5) * 0.035 + 0.05 * Math.sin(ang * 5 + 1);
        pts.push(P(g, Math.cos(ang) * 16.6 * j, 60.5 + Math.sin(ang) * 23 * j));
      }
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      if (open) return;
      var q = P(g, -15.4, 56); c.lineTo(q[0], q[1]); q = P(g, 15.4, 56); c.lineTo(q[0], q[1]);
      c.closePath();
    }
    function hairStrands(c, g) {
      /* wenige feine, dem Kopf folgende Härchen */
      var rr = rng(7), i;
      c.beginPath();
      for (i = 0; i < 70; i++) {
        var ang = Math.PI * (0.12 + 0.76 * rr()), k = 1.02 + rr() * 0.03;
        var bx = Math.cos(ang) * 16.6 * k, byy = 60.5 + Math.sin(ang) * 23 * k;
        var tdir = ang + (bx < 0 ? 1 : -1) * (Math.PI / 2 - 0.35 - rr() * 0.5), len = 1.5 + rr() * 3.2;
        var a = P(g, bx, byy), e = P(g, bx + Math.cos(tdir) * len, byy + Math.sin(tdir) * len);
        var m = P(g, bx + Math.cos(tdir) * len * 0.5 + Math.cos(ang) * 0.9, byy + Math.sin(tdir) * len * 0.5 + Math.sin(ang) * 0.9);
        c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], e[0], e[1]);
      }
    }
    function rimGrad(c, g, aL, aR) {
      var l = P(g, -50, 0), rgt = P(g, 50, 0), gr = c.createLinearGradient(l[0], 0, rgt[0], 0);
      gr.addColorStop(0, 'rgba(255,200,120,' + aL + ')'); gr.addColorStop(0.42, 'rgba(255,200,120,' + (aL * 0.25) + ')');
      gr.addColorStop(0.62, 'rgba(255,210,150,' + (aR * 0.25) + ')'); gr.addColorStop(1, 'rgba(255,210,150,' + aR + ')');
      return gr;
    }
    function buildSubject() {
      var g = subjGeom(); SUBJ = g;
      subj = canvasOf(IW, IH);
      var c = subj.getContext('2d');
      var grd = c.createLinearGradient(0, g.by - 84 * g.u, 0, g.by);
      grd.addColorStop(0, '#100d0a'); grd.addColorStop(0.5, '#0a0908'); grd.addColorStop(1, '#040404');
      c.save();
      silhouette(c, g); c.fillStyle = grd; c.fill();
      hairCap(c, g); c.fillStyle = '#0c0a08'; c.fill();
      /* Gegenlicht-Saum innen (links stärker) */
      c.save();
      silhouette(c, g); c.clip();
      c.shadowColor = 'rgba(255,190,100,0.9)'; c.shadowBlur = 2.4 * g.u;
      silhouette(c, g); c.lineWidth = 0.7 * g.u; c.strokeStyle = rimGrad(c, g, 0.95, 0.55); c.stroke();
      c.restore();
      c.save();
      hairCap(c, g); c.clip();
      c.shadowColor = 'rgba(255,190,100,0.9)'; c.shadowBlur = 2 * g.u;
      hairCap(c, g, true); c.lineWidth = 0.8 * g.u; c.strokeStyle = rimGrad(c, g, 1, 0.6); c.stroke();
      c.restore();
      /* sanfte Modellierung */
      var cp = P(g, -24, 40), rg = c.createRadialGradient(cp[0], cp[1], 0, cp[0], cp[1], 46 * g.u);
      rg.addColorStop(0, 'rgba(242,181,68,0.07)'); rg.addColorStop(1, 'rgba(242,181,68,0)');
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = rg; c.fillRect(0, 0, IW, IH); c.globalCompositeOperation = 'source-over';
      /* Härchen */
      hairStrands(c, g); c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,206,140,0.42)'; c.lineWidth = Math.max(0.6, 0.13 * g.u); c.stroke();
      c.restore();
      /* fehlerhafte Maske des Porträtmodus */
      mask = canvasOf(IW, IH);
      var mc = mask.getContext('2d');
      mc.fillStyle = '#fff'; silhouette(mc, g); mc.fill(); hairCap(mc, g); mc.fill();
      mc.lineJoin = 'round'; mc.lineWidth = 5.5 * g.u; mc.strokeStyle = '#fff'; silhouette(mc, g); mc.stroke(); /* zu große Maske → scharfer Saum */
      var a = P(g, -21, 37); mc.beginPath(); mc.ellipse(a[0], a[1], 7 * g.u, 5.5 * g.u, 0.3, 0, 7); mc.fill(); /* Lücke Hals/Schulter */
      mc.globalCompositeOperation = 'destination-out';
      a = P(g, 18, 44); mc.beginPath(); mc.ellipse(a[0], a[1], 6.5 * g.u, 9 * g.u, 0.2, 0, 7); mc.fill(); /* Kante fälschlich unscharf */
      a = P(g, 0, 88); mc.beginPath(); mc.ellipse(a[0], a[1], 22 * g.u, 8 * g.u, 0, 0, 7); mc.fill(); /* Haare abgeschnitten */
      mc.globalCompositeOperation = 'source-over';
    }
    function bokehLayer(R, discs, catEye) {
      /* R: Unschärferadius in IW-Pixeln */
      var c = canvasOf(IW, IH), x = c.getContext('2d');
      var b = blurLin(sub, R / SC * (discs ? 0.9 : 1), discs ? 2 : 3);
      x.imageSmoothingEnabled = true;
      x.drawImage(linToCanvas(b), 0, 0, IW, IH);
      if (!discs || R < 1.2) return c;
      x.globalCompositeOperation = 'lighter';
      var area = Math.PI * R * R, cxI = IW / 2, cyI = IH / 2, maxd = Math.sqrt(cxI * cxI + cyI * cyI);
      for (var i = 0; i < hi.length; i++) {
        var p = hi[i], px = p[0] * SC, py = p[1] * SC;
        var e = p[5], energy = (p[6] * SC) * (p[6] * SC) * (0.25 + e * 7);
        var al = clamp(energy / area * 1.4, 0.01, 0.85);
        var cr = L2S[Math.min(4095, p[2] * 4095 | 0)], cg = L2S[Math.min(4095, p[3] * 4095 | 0)] * 0.96, cb = L2S[Math.min(4095, p[4] * 4095 | 0)] * 0.85;
        var dx = px - cxI, dy = py - cyI, dd = Math.sqrt(dx * dx + dy * dy) / maxd;
        var squash = catEye ? 1 - 0.32 * dd * dd : 1, ang = Math.atan2(dy, dx) + Math.PI / 2;
        x.fillStyle = 'rgba(' + (cr | 0) + ',' + (cg | 0) + ',' + (cb | 0) + ',' + al.toFixed(3) + ')';
        x.beginPath();
        if (x.ellipse) x.ellipse(px, py, R, R * squash, ang, 0, Math.PI * 2); else x.arc(px, py, R, 0, Math.PI * 2);
        x.fill();
        if (R > 4) { x.strokeStyle = 'rgba(' + (cr | 0) + ',' + (cg | 0) + ',' + (cb | 0) + ',' + (al * 0.9).toFixed(3) + ')'; x.lineWidth = Math.max(1, R * 0.07); x.stroke(); }
      }
      x.globalCompositeOperation = 'source-over';
      return c;
    }
    function R18() { return IW * 0.028; }
    function getFrame() {
      var key = mode === 2 ? 'c' + fN : mode === 1 ? 'p' : 's';
      if (cache[key]) return cache[key];
      var out = canvasOf(IW, IH), o = out.getContext('2d');
      if (mode === 0) {
        o.drawImage(cache.bgPhone || (cache.bgPhone = bokehLayer(R18() * 1.8 / EQUIV_F, true, false)), 0, 0);
        o.drawImage(subj, 0, 0);
      } else if (mode === 2) {
        o.drawImage(bokehLayer(R18() * 1.8 / fN, true, true), 0, 0);
        o.drawImage(subj, 0, 0);
      } else {
        var phoneBg = cache.bgPhone || (cache.bgPhone = bokehLayer(R18() * 1.8 / EQUIV_F, true, false));
        var fake = bokehLayer(R18() * 0.8, false, false);
        o.drawImage(fake, 0, 0);
        /* scharfer Saum: Maske größer als Motiv */
        var t = canvasOf(IW, IH), tx = t.getContext('2d');
        tx.drawImage(phoneBg, 0, 0); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mask, 0, 0);
        o.drawImage(t, 0, 0);
        /* Motiv: innerhalb der Maske scharf, außerhalb mit-verwischt */
        var s1 = canvasOf(IW, IH), s1x = s1.getContext('2d');
        s1x.drawImage(subj, 0, 0); s1x.globalCompositeOperation = 'destination-in'; s1x.drawImage(mask, 0, 0);
        var s2 = canvasOf(IW / 6, IH / 6), s2x = s2.getContext('2d');
        s2x.drawImage(subj, 0, 0, s2.width, s2.height);
        var s3 = canvasOf(IW, IH), s3x = s3.getContext('2d');
        s3x.imageSmoothingEnabled = true; s3x.drawImage(s2, 0, 0, IW, IH);
        s3x.globalCompositeOperation = 'destination-out'; s3x.drawImage(mask, 0, 0);
        o.globalAlpha = 0.9; o.drawImage(s3, 0, 0); o.globalAlpha = 1;
        o.drawImage(s1, 0, 0);
      }
      /* Vignette + Korn */
      var vg = o.createRadialGradient(IW / 2, IH / 2, Math.min(IW, IH) * 0.35, IW / 2, IH / 2, Math.max(IW, IH) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
      o.fillStyle = vg; o.fillRect(0, 0, IW, IH);
      cache[key] = out;
      return out;
    }
    function draw(t, dt) {
      if (!cur) return false;
      var more = false;
      ctx.imageSmoothingEnabled = true;
      if (fadeT < 1) { fadeT = Math.min(1, fadeT + dt / 0.45); more = true; }
      if (prev && fadeT < 1) { ctx.globalAlpha = 1; ctx.drawImage(prev, 0, 0, Wd, Hd); ctx.globalAlpha = fadeT * fadeT * (3 - 2 * fadeT); }
      ctx.drawImage(cur, 0, 0, Wd, Hd); ctx.globalAlpha = 1;
      if (mode === 1 && showErr) { annot(t); more = more || !RM; }
      /* Ecke: Modus */
      var fs = Math.round((Wd / r < 560 ? 10 : 11) * r);
      ctx.font = '600 ' + fs + 'px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      var lab = [_t('SMARTPHONE · OPTISCH'), _t('PORTRÄTMODUS · BERECHNET'), _t('KAMERA · OPTISCH · F/') + fmt(fN, fN % 1 ? 1 : 0)][mode];
      var tw = ctx.measureText(lab).width;
      ctx.fillStyle = 'rgba(8,8,8,0.7)'; ctx.fillRect(Wd - tw - 26 * r, Hd - fs - 22 * r, tw + 16 * r, fs + 12 * r);
      ctx.fillStyle = mode === 1 ? '#ff8a6a' : GOLD; ctx.fillText(lab, Wd - 18 * r, Hd - 16 * r);
      return more;
    }
    function annot(t) {
      var g = SUBJ, k = Wd / IW, pts = [[-21, 37, _t('Hintergrund scharf'), -1], [4, 82, _t('Haare verwaschen'), 1], [18, 46, _t('Kante verwischt'), 1], [-19, 66, _t('Scharfer Saum'), -1]];
      var fs = Math.round((Wd / r < 560 ? 10 : 11.5) * r), pulse = RM ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3);
      ctx.font = '600 ' + fs + 'px ' + FONT; ctx.textBaseline = 'middle';
      for (var i = 0; i < pts.length; i++) {
        var p = P(g, pts[i][0], pts[i][1]), x = p[0] * k, y = p[1] * k, rr = (5.5 + pulse * 2) * g.u * k * 0.55;
        ctx.strokeStyle = 'rgba(255,120,90,' + (0.6 + pulse * 0.35) + ')'; ctx.lineWidth = 1.5 * r;
        ctx.setLineDash([4 * r, 3 * r]); ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        var dir = pts[i][3], tw0 = ctx.measureText(pts[i][2]).width + 12 * r;
        if (dir < 0 && x - rr - 18 * r - tw0 < 4 * r) dir = 1;
        if (dir > 0 && x + rr + 18 * r + tw0 > Wd - 4 * r) dir = -1;
        var lx = x + dir * (rr + 18 * r), ly = y - rr * 0.6;
        ctx.beginPath(); ctx.moveTo(x + dir * rr * 0.75, y - rr * 0.45); ctx.lineTo(lx, ly); ctx.stroke();
        ctx.textAlign = dir < 0 ? 'right' : 'left';
        var tw = ctx.measureText(pts[i][2]).width;
        ctx.fillStyle = 'rgba(8,8,8,0.78)'; ctx.fillRect(dir < 0 ? lx - tw - 12 * r : lx, ly - fs * 0.8, tw + 12 * r, fs * 1.6);
        ctx.fillStyle = '#ffb59f'; ctx.fillText(pts[i][2], dir < 0 ? lx - 6 * r : lx + 6 * r, ly);
      }
    }
    self.resume = function () { loop.start(); };
    self.pause = function () { loop.stop(); };
    return self;
  }

  /* ================================================================== *
   *  MODUL 4 – Rauschen bei wenig Licht
   * ================================================================== */
  function modLowlight(root) {
    var self = { root: root }, F, cv, ctx, loop, r = 1, Wd = 1, Hd = 1, imgs = [null, null], which = 0, ready = false;
    var ISOS = [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600], iso = 1600, left = 'phone', split = 0.5;
    var src = null, NL, NC1, NC2, out = null, outData = null, octx, IW = 0, IH = 0, lastGrain = 0, tagL, tagR, stA, stB, stC, sliso, dragging = false, handle, info;
    var Q = 52000, READ = 2.6;
    self.boot = function () {
      F = frame(root, { key: 'lowlight', kick: '04 · Wenig Licht', title: 'Rauschen bei Nacht: Sensorgröße entscheidet', sub: 'Dasselbe Nachtfoto, simuliert mit dem Licht, das jeder Sensor einfängt. Gleiche Blende, gleiche Belichtungszeit. Teiler ziehen zum Vergleichen.', aria: 'Simulation: Bildrauschen bei wenig Licht, Smartphone gegen Vollformat', sim: true });
      cv = F.cv; ctx = cv.getContext('2d');
      tagL = h('div', 'vgx-tag vgx-l', F.stage, '');
      tagR = h('div', 'vgx-tag vgx-r', F.stage, '<b>Vollformat</b><small>Sony α7R II · 35,9 × 24 mm</small>');
      handle = h('div', 'vgx-split', F.stage, '<svg viewBox="0 0 24 24"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg>'); handle.setAttribute('aria-hidden', 'true');
      seg(F.ctrl, 'Linke Seite', ['Smartphone', 'APS-C'], 0, function (i) { left = i ? 'apsc' : 'phone'; upd(); });
      var th = h('div', 'vgx-thumbs', F.ctrl); th.setAttribute('role', 'group'); th.setAttribute('aria-label', 'Motiv');
      var b1 = h('button', '', th), b2 = h('button', '', th);
      b1.type = b2.type = 'button'; b1.setAttribute('aria-label', 'Motiv: Milchstraße'); b2.setAttribute('aria-label', 'Motiv: Paris bei Nacht');
      b1.style.backgroundImage = 'url("' + IMG.lowA + '")'; b2.style.backgroundImage = 'url("/galerie/t/paris-SFT9677.jpg")';
      b1.setAttribute('aria-pressed', 'true'); b2.setAttribute('aria-pressed', 'false');
      on(b1, 'click', function () { b1.setAttribute('aria-pressed', 'true'); b2.setAttribute('aria-pressed', 'false'); pick(0); });
      on(b2, 'click', function () { b2.setAttribute('aria-pressed', 'true'); b1.setAttribute('aria-pressed', 'false'); pick(1); });
      sliso = range(F.ctrl, 'ISO', 0, ISOS.length - 1, 1, 4, function (v) { return fmtInt(ISOS[v | 0]); }, function (v) { iso = ISOS[v | 0]; upd(); }, ['Viel Licht', 'Wenig Licht']);
      info = h('p', 'vgx-info', F.ctrl, '');
      stA = stat(F.stats, '', ''); stB = stat(F.stats, '', ''); stC = stat(F.stats, '', '');
      loop = Loop(draw);
      /* Teiler */
      function setFromX(cx) { var rc = F.stage.getBoundingClientRect(); split = clamp((cx - rc.left) / rc.width, 0.04, 0.96); posHandle(); loop.kick(); }
      if (W.PointerEvent) {
        on(F.stage, 'pointerdown', function (e) { dragging = true; setFromX(e.clientX); if (e.pointerType === 'mouse') { try { F.stage.setPointerCapture(e.pointerId); } catch (_) {} } });
        on(F.stage, 'pointermove', function (e) { if (dragging) setFromX(e.clientX); });
        on(F.stage, 'pointerup', function () { dragging = false; });
        on(F.stage, 'pointercancel', function () { dragging = false; });
      } else {
        on(F.stage, 'mousedown', function (e) { dragging = true; setFromX(e.clientX); });
        on(W, 'mousemove', function (e) { if (dragging) setFromX(e.clientX); });
        on(W, 'mouseup', function () { dragging = false; });
      }
      F.stage.tabIndex = 0;
      F.stage.setAttribute('aria-label', 'Vergleichsteiler – Pfeiltasten verschieben');
      on(F.stage, 'keydown', function (e) { var k = e.keyCode; if (k === 37 || k === 39) { split = clamp(split + (k === 39 ? 0.05 : -0.05), 0.04, 0.96); posHandle(); loop.kick(); e.preventDefault(); } });
      watchSize(F.stage, function () { resize(); });
      upd();
      pick(0);
    };
    function posHandle() { handle.style.left = (split * 100) + '%'; }
    function pick(i) {
      which = i;
      var srcs = [IMG.lowA, IMG.lowB];
      loadImg(srcs[i], function (im) { imgs[i] = im; if (which === i) { prepare(); F.ready(); loop.kick(); } });
    }
    function upd() {
      var s = SENS[left], ff = SENS.ff;
      tagL.innerHTML = '<b>' + s.name + '</b><small>' + (left === 'phone' ? '1/1,3" · ' : 'Sony α6000 · ') + fmt(s.w, 1) + ' × ' + fmt(s.h, 1) + ' mm</small>';
      var ratio = ff.area / s.area, stops = Math.log(ratio) / Math.LN2;
      stA.set(fmt(s.ffRel * 100, 0) + ' %', 'Licht pro Bild ggü. Vollformat');
      stB.set('≈ ' + fmt(Math.sqrt(ratio), 1) + '×', 'stärkeres Rauschen · ' + fmt(stops, 1) + ' Blendenstufen');
      stC.set('ISO ' + fmtInt(round2(iso * ratio)), 'Vollformat-ISO mit gleichem Rauschen');
      info.innerHTML = 'Höherer ISO bedeutet hier: <b>weniger Licht</b> bei gleicher Bildhelligkeit. Der ' + s.name + '-Sensor fängt nur ' + fmt(s.ffRel * 100, 0) + ' % des Lichts – sein Rauschen bei ISO ' + fmtInt(iso) + ' entspricht Vollformat bei ISO ' + fmtInt(round2(iso * ratio)) + '. <span style="color:#6f6f6f">Ohne Mehrbild-Nachtmodus, ohne Entrauschung.</span>';
      if (loop) loop.kick();
    }
    function resize() {
      r = fitCanvas(cv, F.stage, 2); Wd = cv.width; Hd = cv.height;
      posHandle();
      if (imgs[which]) prepare();
      loop.kick();
    }
    function prepare() {
      var im = imgs[which]; if (!im) return;
      var css = F.stage.clientWidth, cssH = F.stage.clientHeight, sc = Math.min(1.5, dpr(2));
      IW = Math.round(css * sc); IH = Math.round(cssH * sc);
      var maxPx = 440000; if (IW * IH > maxPx) { var k = Math.sqrt(maxPx / (IW * IH)); IW = Math.round(IW * k); IH = Math.round(IH * k); }
      var c = canvasOf(IW, IH), x = c.getContext('2d');
      coverDraw(x, im, IW, IH, 0.5, which === 0 ? 0.5 : 0.62, 1);
      src = toLin(x.getImageData(0, 0, IW, IH));
      var n = IW * IH, i;
      NL = new Float32Array(n); NC1 = new Float32Array(n); NC2 = new Float32Array(n);
      for (i = 0; i < n; i++) { NL[i] = gauss(); NC1[i] = gauss(); NC2[i] = gauss(); }
      /* Farbrauschen grobkörniger (wie nach dem Demosaicing) */
      blur1(NC1, NC1, IW, IH, 1); blur1(NC2, NC2, IW, IH, 1);
      for (i = 0; i < n; i++) { NC1[i] *= 2.6; NC2[i] *= 2.6; }
      out = canvasOf(IW, IH); octx = out.getContext('2d'); outData = octx.createImageData(IW, IH);
      ready = true;
    }
    function compute() {
      var n = IW * IH, d = outData.data, R = src.r, G = src.g, B = src.b;
      var sx = Math.round(split * IW);
      var pa = params(SENS[left]), pb = params(SENS.ff);
      var o1 = (Math.random() * n) | 0, o2 = (Math.random() * n) | 0, o3 = (Math.random() * n) | 0;
      if (RM) { o1 = 0; o2 = 0; o3 = 0; }
      var x = 0, y = 0, j = 0, i, a, b, c, p, sig, l, i1, i2, i3;
      for (i = 0; i < n; i++, j += 4) {
        p = x < sx ? pa : pb;
        a = R[i]; b = G[i]; c = B[i];
        l = 0.2126 * a + 0.7152 * b + 0.0722 * c;
        sig = Math.sqrt(l * p[0] + p[1]);
        i1 = i + o1; if (i1 >= n) i1 -= n; i2 = i + o2; if (i2 >= n) i2 -= n; i3 = i + o3; if (i3 >= n) i3 -= n;
        var nl = NL[i1] * sig, c1 = NC1[i2] * sig * 0.55, c2 = NC2[i3] * sig * 0.55;
        a = a + nl + c1; b = b + nl - 0.45 * c1 + 0.3 * c2; c = c + nl + c2;
        a = a <= 0 ? 0 : a >= 1 ? 4095 : a * 4095; b = b <= 0 ? 0 : b >= 1 ? 4095 : b * 4095; c = c <= 0 ? 0 : c >= 1 ? 4095 : c * 4095;
        d[j] = L2S[a | 0]; d[j + 1] = L2S[b | 0]; d[j + 2] = L2S[c | 0]; d[j + 3] = 255;
        if (++x === IW) { x = 0; y++; }
      }
      octx.putImageData(outData, 0, 0);
    }
    function params(s) {
      var N = Q * s.ffRel * 100 / iso;      /* Photonen für Weiß pro Bildpunkt */
      return [1 / N, (READ / N) * (READ / N)];
    }
    function draw(t) {
      if (!ready) return false;
      var anim = !RM && !dragging;
      if (!anim || t - lastGrain > 1 / 14 || !lastGrain) { compute(); lastGrain = t; }
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(out, 0, 0, Wd, Hd);
      return anim;
    }
    self.resume = function () { loop.start(); };
    self.pause = function () { loop.stop(); };
    return self;
  }

  /* ================================================================== *
   *  MODUL 5 – 3D-Explosionsansicht Kamera vs. Smartphone
   * ================================================================== */
  function modCamera3d(root) {
    var self = { root: root }, F, cv, ctx, loop, r = 1, Wd = 1, Hd = 1, cam, parts = [], ex = 0, exT = 0, manual = null, hover = 0, scrollE = 0, btn, hn, labelsDef = [], view, ghost = [];
    var CX = -62, PX = 88, PY = 40, SL = ShadowLayer(), bg = null, perf = Perf(function () { resize(); });
    self.boot = function () {
      F = frame(root, { key: 'camera3d', kick: '05 · Im Inneren', title: 'Explosionsansicht: Linsen und Sensor im Vergleich', sub: 'Systemkamera mit 50-mm-Objektiv und Smartphone – maßstabsgetreu nebeneinander. Scrollen, darüberfahren oder Taste drücken.', aria: '3D-Explosionsansicht einer stilisierten Systemkamera und eines Smartphones', sim: false });
      cv = F.cv; ctx = cv.getContext('2d');
      F.stage.className += ' vgx-grab';
      cam = { yaw: -0.62, pitch: 0.2, dist: 520, f: 800, t: [0, 10, -20], minP: -0.25, maxP: 0.9, sx: 0, sy: 0 };
      build();
      view = { die: makeDieDrawer(function () { return cam.yaw; }) };
      btn = h('button', 'vgx-btn', F.ctrl, 'Zerlegen'); btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
      on(btn, 'click', function () { var cur = exT > 0.5; manual = cur ? 0 : 1; target(); loop.kick(); });
      h('p', 'vgx-info', F.ctrl, 'Eigene, stilisierte Modelle – keine echten Produkte. Linsen und Sensor sind im richtigen Größenverhältnis.');
      stat(F.stats, fmt(SENS.ff.area, 1) + ' / ' + fmt(SENS.phone.area, 1) + ' mm²', 'Sensorfläche · <em>' + fmt(SENS.ff.rel, 1) + '×</em>');
      stat(F.stats, '⌀ ' + fmt(50 / 1.8, 1) + ' / ≈ ' + fmt(6.8 / 1.8, 1) + ' mm', 'Öffnung bei f/1.8 · 50 mm / ≈ 6,8 mm');
      stat(F.stats, '18 mm', 'Auflagemaß E-Mount (Bajonett → Sensor)');
      hn = hint(F.stage, 'Ziehen zum Drehen');
      orbit(F.stage, cam, function () { loop.kick(); }, function () { hn.hide(); });
      if (W.PointerEvent) {
        on(F.stage, 'pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = 1; target(); loop.kick(); } });
        on(F.stage, 'pointerleave', function (e) { if (e.pointerType === 'mouse') { hover = 0; target(); loop.kick(); } });
      }
      on(W, 'scroll', onScroll, PASSIVE);
      loop = Loop(draw);
      watchSize(F.stage, function () { resize(); loop.kick(); });
      resize(); onScroll();
      if (RM) { manual = 1; target(); ex = exT; }
      F.ready();
    };
    function onScroll() {
      if (!self.active || RM) return;
      var rc = F.stage.getBoundingClientRect(), vh = W.innerHeight || 800;
      scrollE = smooth(0.3, 0.72, (vh - rc.top) / vh);
      target(); loop.kick();
    }
    function target() {
      exT = manual != null ? manual : Math.max(scrollE, hover);
      btn.innerHTML = exT > 0.5 ? 'Zusammensetzen' : 'Zerlegen';
      btn.setAttribute('aria-pressed', exT > 0.5 ? 'true' : 'false');
    }
    function resize() { r = fitCanvas(cv, F.stage, perf.scale()); Wd = cv.width; Hd = cv.height; bg = null; }
    function P(faces, ex, name, extra) { var p = part(faces, { name: name }); p.ex = ex; p.base = [0, 0, 0]; if (extra) for (var k in extra) if (extra.hasOwnProperty(k)) p[k] = extra[k]; parts.push(p); return p; }
    function build() {
      var mBody = mat({ c: [40, 40, 43], kd: 0.85, ks: 0.28, sh: 22, rim: 0.35 });
      var mBodyF = mat({ c: [30, 30, 32], kd: 0.85, ks: 0.18, sh: 16, rim: 0.3, gloss: true });
      var mTop = mat({ c: [52, 52, 56], kd: 0.85, ks: 0.4, sh: 30, rim: 0.35, gloss: true });
      var mGrip = mat({ c: [24, 24, 25], kd: 0.85, ks: 0.08, sh: 10, rim: 0.3 });
      var mMetal = mat({ c: [150, 150, 158], kd: 0.8, ks: 0.9, sh: 50, amb: 0.25, rim: 0.3 });
      var mMetalD = mat({ c: [70, 70, 76], kd: 0.85, ks: 0.6, sh: 40, rim: 0.3 });
      var mBar = mat({ c: [30, 30, 33], kd: 0.85, ks: 0.35, sh: 26, rim: 0.4 });
      var mRib = mat({ c: [26, 26, 28], kd: 0.85, ks: 0.2, sh: 16, rim: 0.35, rib: 0.35 });
      var mIn = mat({ c: [10, 10, 11], kd: 0.6, ks: 0.05, sh: 8, rim: 0 });
      var mGlass = mat({ c: [100, 140, 170], kind: 'glass', ks: 0.9, sh: 40 });
      var mGEdge = mat({ c: [26, 40, 46], kd: 0.8, ks: 0.6, sh: 40, rim: 0.5, a: 0.85 });
      var mPhone = mat({ c: [52, 55, 62], kd: 0.85, ks: 0.6, sh: 22, rim: 0.5, gloss: true });
      var mPhoneS = mat({ c: [70, 72, 78], kd: 0.85, ks: 0.7, sh: 40, rim: 0.4 });
      var mScreen = mat({ c: [8, 8, 10], kd: 0.4, ks: 0.6, sh: 60, rim: 0.2 });
      var f, i;
      /* --- Kamera --- */
      var mx = CX - 8;
      f = []; extrude(f, rrect(CX - 60, -35, CX + 60, 35, 7, 4), -20, 20, mBody, mBodyF, mBody); var body = P(f, [0, 0, 0], 'body', { ghost: true });
      f = []; extrude(f, [[CX - 36, 34], [CX + 20, 34], [CX + 12, 53], [CX - 28, 53]], -15, 24, mTop, mTop, mTop); P(f, [0, 0, 0], 'hump', { ghost: true });
      f = []; extrude(f, rrect(CX + 30, -35, CX + 60, 30, 9, 4), -37, -19.5, mGrip, mGrip, mGrip); P(f, [0, 0, 0], 'grip', { ghost: true });
      f = []; cylY(f, CX + 42, 4, 35, 41, 8.5, 22, mat({ c: [60, 60, 64], kd: 0.85, ks: 0.7, sh: 40, rib: 0.3 }), mMetal); P(f, [0, 0, 0], 'dial', { ghost: true });
      f = []; cylY(f, CX + 47, -26, 30, 33.5, 4.6, 18, mat({ c: [200, 146, 52], kd: 0.85, ks: 0.9, sh: 40 }), mat({ c: [214, 160, 60], kd: 0.85, ks: 0.9, sh: 40, gloss: true })); P(f, [0, 0, 0], 'btn', { ghost: true });
      f = []; tubeZ(f, mx, 0, -23.5, -20, 30, 23, 30, mMetal, mMetalD, mMetal); P(f, [0, 0, 0], 'mount', { ghost: true });
      /* Sensor */
      f = []; box(f, mx, 0, -2.5, 46, 36, 3, { side: M_CERAMIC_S, front: M_CERAMIC, back: M_CERAMIC_S, top: M_CERAMIC_S });
      box(f, mx, 0, -4.3, 38.3, 26.4, 0.6, { side: M_SIL_S, front: M_SIL });
      f.push(face([[mx - 17.95, -12, -4.65], [mx + 17.95, -12, -4.65], [mx + 17.95, 12, -4.65], [mx - 17.95, 12, -4.65]], M_DIE, [0, 0, -1], { gx: 22, gy: 15 }));
      var sens = P(f, [0, 0, 58], 'sensor');
      /* Objektiv */
      f = []; tubeZ(f, mx, 0, -37, -23.5, 30, 26.5, 30, mBar, mIn, mBar); P(f, [0, 0, -7], 'rear');
      f = []; tubeZ(f, mx, 0, -57, -37, 32.5, 27, 36, mRib, mIn, mBar); P(f, [0, 0, -26], 'focus');
      f = []; tubeZ(f, mx, 0, -70, -57, 31.5, 25, 30, mBar, mIn, mBar);
      tubeZ(f, mx, 0, -64.8, -63.6, 31.9, 0, 30, mat({ c: [214, 160, 60], kd: 0.85, ks: 0.9, sh: 40 }), null, null);
      var fr = P(f, [0, 0, -50], 'front');
      var EL = [[-66, 15, 4, -78], [-60, 13.5, 3, -68], [-51, 12, 5, -50], [-45.5, 11.5, 2.5, -42], [-38, 12.5, 4, -24], [-30, 13.5, 3.5, -18]];
      var lens0 = null;
      for (i = 0; i < EL.length; i++) {
        f = []; tubeZ(f, mx, 0, EL[i][0] - EL[i][2] / 2, EL[i][0] + EL[i][2] / 2, EL[i][1], 0, 28, mGEdge, null, mGlass);
        var pe = P(f, [0, 0, EL[i][3]], 'el' + i); if (i === 1) lens0 = pe;
      }
      /* --- Smartphone (Rückseite zum Betrachter) --- */
      var px = PX, py = PY;
      f = []; extrude(f, rrect(px - 36, py - 75, px + 36, py + 75, 10, 4), -4, 4, mPhoneS, mPhone, mScreen); P(f, [0, 0, 0], 'phone', { ghost: true });
      f = []; extrude(f, rrect(px - 33, py + 38, px - 4, py + 71, 8, 3), -5.6, -3.9, mPhoneS, mPhone, null); P(f, [0, 0, 0], 'bump', { ghost: true });
      var lx = px - 18.5, ly = py + 54.5;
      f = []; tubeZ(f, lx, ly, -7.4, -5.5, 10, 6.6, 28, mMetal, mIn, mMetal); P(f, [0, 0, 0], 'pring', { ghost: true });
      f = []; tubeZ(f, px - 8.5, py + 43.5, -6, -5.5, 2.4, 0, 14, mPhoneS, null, mat({ c: [230, 220, 190], kd: 0.6, ks: 0.6, sh: 30, amb: 0.5 })); P(f, [0, 0, 0], 'flash', { ghost: true });
      var PEL = [[-6.6, 3.0, 0.8, -46], [-5.4, 2.6, 0.6, -38], [-4.2, 2.4, 0.6, -30], [-3.0, 2.7, 0.6, -22], [-1.8, 3.2, 0.7, -14]];
      var plens = null;
      for (i = 0; i < PEL.length; i++) {
        f = []; tubeZ(f, lx, ly, PEL[i][0] - PEL[i][2] / 2, PEL[i][0] + PEL[i][2] / 2, PEL[i][1], 0, 20, mGEdge, null, mGlass);
        var pp = P(f, [0, 0, PEL[i][3]], 'pel' + i); if (i === 0) plens = pp;
      }
      f = []; box(f, lx, ly, 1.6, 13.6, 11.4, 1.2, { side: M_CERAMIC_S, front: M_CERAMIC, back: M_CERAMIC_S, top: M_CERAMIC_S });
      f.push(face([[lx - 4.9, ly - 3.7, 0.95], [lx + 4.9, ly - 3.7, 0.95], [lx + 4.9, ly + 3.7, 0.95], [lx - 4.9, ly + 3.7, 0.95]], M_DIE, [0, 0, -1], { gx: 8, gy: 6 }));
      var psens = P(f, [0, 0, 30], 'psensor');
      for (i = 0; i < parts.length; i++) if (parts[i].ghost) ghost.push(parts[i]);
      labelsDef = [
        { p: lens0, at: [mx, 18, -60], t: 'Objektivlinsen', s: '⌀ bis 30 mm', side: -1 },
        { p: sens, at: [mx - 18, 12, -4.6], t: 'Vollformat-Sensor', s: '35,9 × 24 mm', side: -1 },
        { p: fr, at: [mx, -31, -64], t: '50 mm f/1.8', s: 'Öffnung ⌀ 27,8 mm', side: -1, low: true },
        { p: plens, at: [lx, ly + 3, -6.6], t: 'Smartphone-Linsen', s: '⌀ ca. 5–6 mm', side: 1 },
        { p: psens, at: [lx - 4.9, ly - 3.7, 0.95], t: 'Smartphone-Sensor', s: '9,8 × 7,4 mm', side: -1, low: true }
      ];
    }
    function draw(t, dt) {
      perf.tick(dt);
      var more = orbitStep(cam, dt, 0);
      var d = exT - ex;
      if (Math.abs(d) > 0.0008) { ex += d * (RM ? 1 : 1 - Math.pow(0.04, dt)); more = true; } else ex = exT;
      var e = ex * ex * (3 - 2 * ex), i;
      for (i = 0; i < parts.length; i++) { var p = parts[i]; p.off[0] = p.ex[0] * e; p.off[1] = p.ex[1] * e; p.off[2] = p.ex[2] * e; }
      for (i = 0; i < ghost.length; i++) { ghost[i].alpha = 1 - 0.72 * e; ghost[i].edge = 0.07 + 0.27 * e; }
      var mob = Wd / r < 560;
      cam.f = Math.min(Wd / (mob ? 330 : 290), Hd / (mob ? 250 : 215)) * cam.dist;
      cam.t[0] = mob ? -4 : 4; cam.t[1] = lerp(18, 22, e); cam.t[2] = lerp(-10, -40, e);
      cam.sy = Hd * (mob ? 0.1 : 0.02);
      var V = mkView(cam, Wd, Hd);
      if (!bg) bg = cachedBg(Wd, Hd, Wd * 0.5, Hd * 0.62);
      ctx.drawImage(bg, 0, 0);
      groundGrid(ctx, V, -35.2, 170, 20, 10, -30, Wd, Hd);
      /* Bodenschatten */
      SL.begin(Wd, Hd);
      shadowEll(V, CX, -35, -10 - 30 * e, 80, 52 + 40 * e, 0.6);
      shadowEll(V, PX, -35, 0, 46, 14, 0.75);
      SL.end(ctx);
      render3(ctx, V, parts, 'global', view);
      labels(V, e);
      return more;
    }
    function shadowEll(V, x, y, z, rx, rz, a) {
      var pts = [];
      for (var i = 0; i < 20; i++) { var an = i / 20 * Math.PI * 2; pts.push(project(V, x + Math.cos(an) * rx, y, z + Math.sin(an) * rz)); }
      SL.poly(pts, 30 * r, a);
    }
    function labels(V, e) {
      var al = smooth(0.45, 0.9, e); if (al <= 0) return;
      var mob = Wd / r < 560, fs = Math.round((mob ? 10 : 11.5) * r), boxes = [], i, k;
      ctx.textBaseline = 'middle';
      for (i = 0; i < labelsDef.length; i++) {
        var L = labelsDef[i], o = L.p.off, a = project(V, L.at[0] + o[0], L.at[1] + o[1], L.at[2] + o[2]);
        var dy = L.low ? 34 * r : -30 * r - (i % 2) * 10 * r, dx = L.side * (mob ? 22 : 40) * r;
        ctx.font = '600 ' + fs + 'px ' + FONT; var w1 = ctx.measureText(L.t).width;
        ctx.font = '500 ' + Math.round(fs * 0.92) + 'px ' + FONT; var w2 = ctx.measureText(L.s).width;
        var tw = Math.max(w1, w2) + 14 * r, th = fs * 2.55, bx = a[0] + dx, by = a[1] + dy;
        var tx = L.side < 0 ? bx - 10 * r - tw : bx + 10 * r;
        tx = clamp(tx, 4 * r, Wd - tw - 4 * r);
        var ty = clamp(by - fs * 1.25, 4 * r, Hd - th - 4 * r);
        boxes.push({ L: L, a: a, x: tx, y: ty, w: tw, h: th });
      }
      /* Überlappungen vertikal auflösen */
      for (var it = 0; it < 6; it++) for (i = 0; i < boxes.length; i++) for (k = 0; k < i; k++) {
        var A = boxes[i], B = boxes[k];
        if (A.x < B.x + B.w + 4 * r && B.x < A.x + A.w + 4 * r && A.y < B.y + B.h + 4 * r && B.y < A.y + A.h + 4 * r) {
          var push = (A.y >= B.y ? 1 : -1) * ((A.y >= B.y ? B.y + B.h - A.y : A.y + A.h - B.y) + 5 * r);
          A.y = clamp(A.y + push, 4 * r, Hd - A.h - 4 * r);
        }
      }
      ctx.globalAlpha = al;
      for (i = 0; i < boxes.length; i++) {
        var q = boxes[i], ax = q.a[0], ay = q.a[1], ex2 = q.x + (q.x + q.w / 2 < ax ? q.w : 0), ey2 = q.y + q.h / 2;
        ctx.strokeStyle = 'rgba(242,181,68,0.75)'; ctx.lineWidth = r;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex2 + (ex2 > ax ? -8 * r : 8 * r), ey2); ctx.lineTo(ex2, ey2); ctx.stroke();
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(ax, ay, 2.4 * r, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(8,8,8,0.84)'; ctx.fillRect(q.x, q.y, q.w, q.h);
        ctx.strokeStyle = 'rgba(242,181,68,0.35)'; ctx.strokeRect(q.x + 0.5, q.y + 0.5, q.w - 1, q.h - 1);
        ctx.textAlign = 'left';
        ctx.font = '600 ' + fs + 'px ' + FONT; ctx.fillStyle = '#ececec'; ctx.fillText(_t(q.L.t), q.x + 7 * r, q.y + fs * 0.75);
        ctx.font = '500 ' + Math.round(fs * 0.92) + 'px ' + FONT; ctx.fillStyle = GOLD; ctx.fillText(q.L.s, q.x + 7 * r, q.y + fs * 1.85);
      }
      ctx.globalAlpha = 1;
    }
    self.resume = function () { onScroll(); loop.start(); };
    self.pause = function () { loop.stop(); };
    return self;
  }

  /* ------------------------------------------------------------------ *
   *  Start
   * ------------------------------------------------------------------ */
  var DEF = [['vg3dSensor', modSensor], ['vgPixel', modPixel], ['vgBokeh', modBokeh], ['vgLowlight', modLowlight], ['vgCamera3d', modCamera3d]];
  function init() {
    for (var i = 0; i < DEF.length; i++) {
      var el = D.getElementById(DEF[i][0]);
      if (!el || el.getAttribute('data-vgx-init')) continue;
      el.setAttribute('data-vgx-init', '1');
      try {
        var m = DEF[i][1](el);
        var boot = m.boot;
        m.boot = (function (m, boot) { return function () { try { boot(); } catch (e) { fail(m, e); throw e; } }; })(m, boot);
        register(m);
      } catch (e) { warn(e); }
    }
    evalMods();
  }
  if (D.readyState === 'loading') on(D, 'DOMContentLoaded', init); else init();
})();
