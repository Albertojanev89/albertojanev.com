/* Mond im Messring (echte Lage und Beleuchtung) und 3D-Modell der Milchstraße. Braucht js/himmel.js.
   Mondkarte und Höhen: NASA/GSFC/Arizona State University (LRO), gemeinfrei. */
(function () {
  'use strict';
  var H = window.HIMMEL; if (!H) { return; } var R = Math.PI / 180, sin = Math.sin, cos = Math.cos, TAG = 86400000;
  var ruhig = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function kreuz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var n = Math.sqrt(dot(a, a)) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }
  function weg(a, f) { var d = dot(a, f); return norm([a[0] - d * f[0], a[1] - d * f[1], a[2] - d * f[2]]); }
  function leinwand(el, k) { var c = document.createElement('canvas'); c.className = k; el.appendChild(c); return c; }
  function schrift(gr, st) { return (st || 400) + ' ' + gr + 'px Mulish,"Avenir Next",Avenir,Arial,sans-serif'; }
  function sichtbar(el, an) { if (window.IntersectionObserver) { new IntersectionObserver(function (e) { an(e[0].isIntersecting); }, { rootMargin: '80px' }).observe(el); } else { an(true); } }
  function gross(c, w, h) { var d = Math.min(2, window.devicePixelRatio || 1), x = Math.round(w * d), y = Math.round(h * d); if (c.width !== x || c.height !== y) { c.width = x; c.height = y; } return d; }

  /* Achsen des Mondbilds, von der Kamera aus: x rechts, y oben, z zum Betrachter */
  function mondlage(ms, ort) {
    var m = H.wo('mond', ms, ort), s = H.wo('sonne', ms, ort), T = H.tt(ms), oben = H.hoehe(m) > 0 ? [0, 0, 1] : null, pol = H.vonDatum(H.ekl(0, Math.PI / 2, T), ms, ort);
    var f = m, U = weg(oben || H.vonDatum([0, 0, 1], ms, ort), f), Re = kreuz(f, U), z = [-f[0], -f[1], -f[2]];
    function k(v) { return [dot(v, Re), dot(v, U), dot(v, z)]; }
    var P = k(pol), X = weg([0, 0, 1], P), O = kreuz(P, X); return { P: P, X: X, O: O, S: k(s), k: H.phase(ms).k };
  }
  var VS = 'attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision highp float;varying vec2 q;uniform vec3 P,X,O,S;uniform float dr,px;uniform sampler2D tf,th;const float PI=3.14159265;' +
    'vec2 ll(vec3 n){return vec2(.5+atan(dot(n,O),dot(n,X))/(2.*PI),.5-asin(clamp(dot(n,P),-1.,1.))/PI);}' +
    'void main(){vec2 v=q*1.02;float r=dot(v,v);if(r>1.){gl_FragColor=vec4(0.);return;}vec3 n=vec3(v,sqrt(1.-r));float c=cos(dr),s=sin(dr);vec3 m=vec3(c*n.x+s*n.z,n.y,c*n.z-s*n.x);' +
    'vec2 t=ll(m);vec3 e=normalize(cross(P,m)),b=cross(m,e);float d=1.4/2048.,hh=texture2D(th,t).r,hx=texture2D(th,t+vec2(d,0.)).r-hh,hy=texture2D(th,t-vec2(0.,d*2.)).r-hh;' +
    'vec3 g=normalize(m-e*hx*9.-b*hy*9.);g=vec3(c*g.x-s*g.z,g.y,c*g.z+s*g.x);float l=max(dot(g,S),0.),w=smoothstep(-.04,.10,dot(n,S));l=w*pow(l,.62);' +
    'vec3 f=pow(texture2D(tf,t).rgb,vec3(1.18))*1.75;vec3 o=f*(l*vec3(1.,.975,.94)+vec3(.018,.019,.022));float a=1.-smoothstep(1.-px*2.5,1.,sqrt(r));gl_FragColor=vec4(o*a,a);}';
  H.Mond = function (el, o) {
    var gv = leinwand(el, 'in-gl'), cv = leinwand(el, 'in-2d'), cx = cv.getContext('2d'), gl = null, U = {}, da = 0, L, A = this, ein = 0, an = false, zieh = null, dreh = 0, v = 0, R0 = 0, w = 0, h = 0, d = 1, linien = {}, minute = -1, neu = true, bilder = [];
    A.ort = o.ort || H.START; A.zeit = o.zeit || function () { return Date.now(); }; gv.setAttribute('aria-hidden', 'true'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Der Mond, so beleuchtet wie in diesem Moment. Der Ring darum zeigt die 24 Stunden des Tages, Gold ist die dunkle Zeit.');
    try { gl = gv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); } catch (e) { gl = null; }
    if (gl) {
      var Pr = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && window.console) { console.warn(gl.getShaderInfoLog(s)); } gl.attachShader(Pr, s); }); gl.linkProgram(Pr);
      if (gl.getProgramParameter(Pr, gl.LINK_STATUS)) { gl.useProgram(Pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var pl = gl.getAttribLocation(Pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0); ['P', 'X', 'O', 'S', 'dr', 'px', 'tf', 'th'].forEach(function (x) { U[x] = gl.getUniformLocation(Pr, x); }); } else { gl = null; }
    }
    [o.farbe, o.hoehe].forEach(function (src, i) { var b = new Image(); b.onload = function () { bilder[i] = b; if (gl) { gl.activeTexture(i ? gl.TEXTURE1 : gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); } da++; neu = true; if (da === 2) { ein = 0; } }; b.src = src; });
    function ohneGl() {               /* Ersatz: gleiche Rechnung ohne Grafikkarte, einmal je Minute */
      var n = 300, c = document.createElement('canvas'), q, t, i, x, y, r, z, D, F, la, lo, l, k; c.width = 1024; c.height = 512; q = c.getContext('2d'); q.drawImage(bilder[0], 0, 0, 1024, 512); F = q.getImageData(0, 0, 1024, 512).data; gv.width = gv.height = n; t = gv.getContext('2d'); if (!t) { return; } D = t.createImageData(n, n);
      for (y = 0; y < n; y++) { for (x = 0; x < n; x++) { var a = (x + 0.5) / n * 2 - 1, b = 1 - (y + 0.5) / n * 2; r = a * a + b * b; if (r > 1) { continue; } z = [a, b, Math.sqrt(1 - r)]; la = Math.asin(Math.max(-1, Math.min(1, dot(z, L.P)))); lo = Math.atan2(dot(z, L.O), dot(z, L.X)); k = (Math.floor((0.5 - la / Math.PI) * 511) * 1024 + Math.floor((0.5 + lo / 2 / Math.PI) * 1023)) * 4; l = Math.pow(Math.max(0, dot(z, L.S)), 0.62) * 1.25 + 0.02; i = (y * n + x) * 4; D.data[i] = F[k] * l; D.data[i + 1] = F[k + 1] * l * 0.98; D.data[i + 2] = F[k + 2] * l * 0.95; D.data[i + 3] = 255; } } t.putImageData(D, 0, 0);
    }
    function bogen(r, a, b, f, s) { cx.beginPath(); cx.strokeStyle = f; cx.lineWidth = s; cx.arc(w / 2, h / 2, r, (a * 15 + 90) * R, (b * 15 + 90) * R); cx.stroke(); }
    function stunde(ms) { var q = H.dort(ms, A.ort.tz); return q.getUTCHours() + q.getUTCMinutes() / 60 + q.getUTCSeconds() / 3600; }
    function daten(ms) {
      L = mondlage(ms, A.ort); var q = H.dort(ms, A.ort.tz), a = ms - (q.getUTCHours() * 3600 + q.getUTCMinutes() * 60 + q.getUTCSeconds()) * 1000, b = a + TAG;
      function stuecke(was, h0, oben) { var k = H.kreuzungen(was, a, b, A.ort, h0), s = [], an = (H.hoch(was, a, A.ort) > h0) === oben, von = 0; k.forEach(function (x) { var t = (x[0] - a) / 3600000; if (an) { s.push([von, t]); } else { von = t; } an = !an; }); if (an) { s.push([von, 24]); } return s; }
      linien = { dunkel: stuecke('sonne', -18, false), mond: stuecke('mond', -0.833, true) }; R0 = H.phase(ms).d;
    }
    A.neu = function () { minute = -1; neu = true; };
    function malen(t) {
      var r = el.getBoundingClientRect(), ms = A.zeit(), m = Math.floor(ms / 60000), i, a, b, s; if (!r.width) { return; } w = r.width; h = r.height; d = gross(cv, w, h); if (m !== minute) { minute = m; daten(ms); neu = true; }
      if (ein < 1) { ein = ruhig ? 1 : Math.min(1, ein + 0.012); neu = true; } var e = 1 - Math.pow(1 - ein, 3), Q = Math.min(w, h) / 2, rm = Q * (w < 420 ? 0.57 : 0.54);
      if (!zieh && Math.abs(dreh) > 0.0005) { dreh *= 0.93; neu = true; }
      gv.style.width = gv.style.height = 2 * rm + 'px'; gv.style.left = w / 2 - rm + 'px'; gv.style.top = h / 2 - rm + 'px';
      if (da === 2 && neu) {
        if (gl) { gross(gv, 2 * rm, 2 * rm); gl.viewport(0, 0, gv.width, gv.height); ['P', 'X', 'O', 'S'].forEach(function (x) { gl.uniform3f(U[x], L[x][0], L[x][1], L[x][2]); }); gl.uniform1f(U.dr, dreh + (1 - e) * 2.4); gl.uniform1f(U.px, 1 / rm / d); gl.uniform1i(U.tf, 0); gl.uniform1i(U.th, 1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); } else { ohneGl(); }
        gv.style.opacity = e; neu = false;
      }
      cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h);
      var st = stunde(ms), se = (ms / 1000) % 60, kl = w < 420, ra = Q * (kl ? 0.83 : 0.8), ri = Q * (kl ? 0.735 : 0.705), rp = Q * (kl ? 0.65 : 0.622);
      /* Tagesring: 24 Stunden, Mitternacht unten */
      cx.lineWidth = 1; cx.strokeStyle = 'rgba(216,174,103,.35)'; cx.beginPath(); cx.arc(w / 2, h / 2, ra + 9, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * e); cx.stroke();
      for (i = 0; i < 96 * e; i++) { a = (i * 3.75 + 90) * R; s = i % 24 === 0 ? 13 : i % 4 === 0 ? 8 : 4; cx.beginPath(); cx.strokeStyle = i % 4 ? 'rgba(240,230,216,.3)' : 'rgba(240,230,216,.75)'; cx.moveTo(w / 2 + cos(a) * (ra + 4), h / 2 + sin(a) * (ra + 4)); cx.lineTo(w / 2 + cos(a) * (ra + 4 - s), h / 2 + sin(a) * (ra + 4 - s)); cx.stroke(); }
      linien.dunkel.forEach(function (x) { bogen(ra + 9, x[0] * e, x[1] * e, '#d8ae67', 5); }); linien.mond.forEach(function (x) { bogen(ra - 15, x[0] * e, x[1] * e, 'rgba(236,240,246,.8)', 3); });
      cx.fillStyle = '#e9dfd3'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = schrift(kl ? 13 : 15, 500); [0, 6, 12, 18].forEach(function (x) { a = (x * 15 + 90) * R; cx.fillText(x + (kl ? '' : ' Uhr'), w / 2 + cos(a) * (ra + (kl ? 22 : x % 12 ? 42 : 30)), h / 2 + sin(a) * (ra + (kl ? 22 : 30))); });
      a = (st * 15 + 90) * R; cx.fillStyle = '#58d68d'; cx.beginPath(); cx.arc(w / 2 + cos(a) * (ra + 9), h / 2 + sin(a) * (ra + 9), 6.5, 0, 7); cx.fill(); cx.strokeStyle = 'rgba(88,214,141,.45)'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(w / 2 + cos(a) * (ra + 9), h / 2 + sin(a) * (ra + 9), 9 + (ruhig ? 2 : 5 * ((ms / 1000) % 1)), 0, 7); cx.stroke();
      /* Sekundenring läuft mit der Uhr */
      for (i = 0; i < 120 * e; i++) { a = (i * 3 - 90) * R; b = (se * 2 - i + 120) % 120; cx.strokeStyle = 'rgba(236,201,140,' + (0.16 + 0.84 * Math.max(0, 1 - b / 34)) + ')'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(w / 2 + cos(a) * ri, h / 2 + sin(a) * ri); cx.lineTo(w / 2 + cos(a) * (ri - Q * 0.034), h / 2 + sin(a) * (ri - Q * 0.034)); cx.stroke(); }
      /* Mondphase: Neumond oben, einmal herum in 29,5 Tagen */
      cx.strokeStyle = 'rgba(240,230,216,.22)'; cx.lineWidth = 1; cx.beginPath(); cx.arc(w / 2, h / 2, rp, 0, 7); cx.stroke(); cx.strokeStyle = '#f3ede6'; cx.lineWidth = 2.4; cx.beginPath(); cx.arc(w / 2, h / 2, rp, -Math.PI / 2, (R0 * e - 90) * R); cx.stroke(); a = (R0 * e - 90) * R; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(w / 2 + cos(a) * rp, h / 2 + sin(a) * rp, 4.5, 0, 7); cx.fill();
      /* bekannte Orte auf dem Mond, nur wenn die Sonne sie beleuchtet */
      if (e === 1 && Math.abs(dreh) < 0.02 && !kl) { [['Tycho', -43.3, -11.4], ['Kopernikus', 9.6, -20.1], ['Mare Crisium', 17, 59.1], ['Mare Imbrium', 34, -16]].forEach(function (x) { var c = cos(x[1] * R), n = [0, 1, 2].map(function (j) { return L.X[j] * c * cos(x[2] * R) + L.O[j] * c * sin(x[2] * R) + L.P[j] * sin(x[1] * R); }); if (n[2] < 0.2 || dot(n, L.S) < 0.12) { return; } var X = w / 2 + n[0] * rm * 0.98, Y = h / 2 - n[1] * rm * 0.98; cx.strokeStyle = 'rgba(236,201,140,.95)'; cx.lineWidth = 1.3; cx.beginPath(); cx.arc(X, Y, 5, 0, 7); cx.stroke(); cx.font = schrift(14, 600); cx.textAlign = 'left'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(11,9,10,.75)'; cx.lineJoin = 'round'; cx.strokeText(x[0], X + 11, Y + 1); cx.fillStyle = '#fff'; cx.fillText(x[0], X + 11, Y + 1); }); }
    }
    function lauf(t) { if (!an) { return; } if (!document.hidden && (t - v > 32 || ein < 1 || zieh)) { v = t; malen(t); } if (ruhig && ein === 1 && da === 2) { setTimeout(function () { requestAnimationFrame(lauf); }, 1000); return; } requestAnimationFrame(lauf); }
    sichtbar(el, function (x) { var alt = an; an = x; if (x && !alt) { requestAnimationFrame(lauf); } });
    cv.addEventListener('pointerdown', function (e) { zieh = [e.clientX, dreh]; try { cv.setPointerCapture(e.pointerId); } catch (x) { zieh = [e.clientX, dreh]; } }); cv.addEventListener('pointermove', function (e) { if (zieh) { dreh = Math.max(-3, Math.min(3, zieh[1] - (e.clientX - zieh[0]) / 130)); neu = true; } }); ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { zieh = null; }); });
  };

  /* ---------- Modell der Milchstraße: Balken, vier Arme, Lage der Sonne ---------- */
  H.Galaxie = function (el, o) {
    var gv = leinwand(el, 'in-gl voll'), cv = leinwand(el, 'in-2d'), cx = cv.getContext('2d'), gl = null, U = {}, an = false, dreh = 0.6, kipp = 1.03, zieh = null, N, da, i, seed = 7, w = 0, h = 0, d = 1, letzt = 0, start = 0;
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Drehbares Modell der Milchstraße mit der Lage der Sonne'); try { gl = gv.getContext('webgl', { alpha: true, antialias: false }); } catch (e) { gl = null; }
    N = gl ? (window.innerWidth < 760 ? 32000 : 62000) : 7000; da = new Float32Array(N * 7);
    function z() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } function g() { return (z() + z() + z() + z() - 2) * 0.87; }
    for (i = 0; i < N; i++) {
      var q = i / N, r, a, x, y, zz, c, s = 1, j = i * 7;   /* Einheit: 1 = 50.000 Lichtjahre */
      if (q < 0.2) { x = g() * 0.2; y = g() * 0.085; zz = g() * 0.045; a = 0.47; c = x; x = c * cos(a) - y * sin(a); y = c * sin(a) + y * cos(a); c = [1, 0.80, 0.55]; s = 0.7 + z() * 0.5; if (i % 9 === 0) { s = 26; } }
      else if (q < 0.8) { var arm = i % 4; r = 0.24 + Math.pow(z(), 0.8) * 0.72; a = Math.log(r / 0.24) / Math.tan(12.5 * R) + arm * Math.PI / 2 + 0.55; c = g() * (0.06 + r * 0.06) * (arm % 2 ? 1.25 : 0.9); x = r * cos(a) + g() * 0.03 + c; y = r * sin(a) + g() * 0.03 + g() * 0.04; zz = g() * 0.012; c = z(); c = c < 0.05 ? [1, 0.38, 0.45] : c < 0.42 ? [0.62, 0.74, 1] : [1, 0.93, 0.82]; s = c[1] < 0.5 ? 1.8 : 0.72 + z() * 0.5; if (arm % 2) { s *= 0.82; } if (i % 13 < 2) { s = 20; c = c[1] < 0.5 ? [0.9, 0.55, 0.62] : c; } }
      else { r = Math.sqrt(z()) * 0.98; a = z() * 6.283; x = r * cos(a); y = r * sin(a); zz = g() * 0.025; c = [1, 0.85, 0.68]; s = i % 11 ? 0.5 : 22; }
      da[j] = x; da[j + 1] = y; da[j + 2] = zz; if (q < 0.2) { c = [c[0] * 0.36, c[1] * 0.36, c[2] * 0.36]; } da[j + 3] = c[0]; da[j + 4] = c[1]; da[j + 5] = c[2]; da[j + 6] = s;
    }
    if (gl) {
      var P = gl.createProgram(); [[gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec4 c;uniform vec4 k;uniform vec3 m;uniform float g;varying vec3 f;void main(){float x=p.x*k.x-p.y*k.y,y=p.x*k.y+p.y*k.x;vec3 v=vec3(x,y*k.z+p.z*k.w,p.z*k.z-y*k.w);float e=1./(1.-v.z*.32);gl_Position=vec4(v.x*m.x*e,v.y*m.y*e,0.,1.);gl_PointSize=max(1.,c.a*m.z*e);f=c.rgb*g*(c.a>9.?.042:min(1.,c.a*m.z*e));}'], [gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 f;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(f*max(0.,1.-r*r),0.);}']].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && window.console) { console.warn(gl.getShaderInfoLog(s)); } gl.attachShader(P, s); }); gl.linkProgram(P); gl.useProgram(P);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, da, gl.STATIC_DRAW); var a1 = gl.getAttribLocation(P, 'p'), a2 = gl.getAttribLocation(P, 'c'); gl.enableVertexAttribArray(a1); gl.enableVertexAttribArray(a2); gl.vertexAttribPointer(a1, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(a2, 4, gl.FLOAT, false, 28, 12); ['k', 'm', 'g'].forEach(function (x) { U[x] = gl.getUniformLocation(P, x); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    }
    function malen() {
      var r = el.getBoundingClientRect(); if (!r.width) { return; } w = r.width; h = r.height; d = gross(cv, w, h); var gr = Math.min(w * 0.44, h * 0.74), K = [cos(dreh), sin(dreh), cos(kipp), sin(kipp)], i, j, p, auf = ruhig ? 1 : Math.min(1, (Date.now() - start) / 2200); auf = 1 - Math.pow(1 - auf, 3); gr *= 0.7 + 0.3 * auf;
      function pr(x, y, z) { var a = x * K[0] - y * K[1], b = x * K[1] + y * K[0], c = b * K[2] + z * K[3], t = z * K[2] - b * K[3], e = 1 / (1 - t * 0.32); return [w / 2 + a * gr * e, h / 2 - c * gr * e, e]; }
      cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h);
      if (gl) { gross(gv, w, h); gl.viewport(0, 0, gv.width, gv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(U.k, K[0], K[1], K[2], K[3]); gl.uniform3f(U.m, gr / w * 2, gr / h * 2, gr / 260 * d); gl.uniform1f(U.g, (N > 40000 ? 0.5 : 0.62) * auf); gl.drawArrays(gl.POINTS, 0, N); }
      else { cx.globalCompositeOperation = 'lighter'; for (i = 0; i < N; i++) { j = i * 7; p = pr(da[j], da[j + 1], da[j + 2]); cx.fillStyle = 'rgba(' + Math.round(da[j + 3] * 255) + ',' + Math.round(da[j + 4] * 255) + ',' + Math.round(da[j + 5] * 255) + ',.6)'; cx.fillRect(p[0], p[1], 1.2, 1.2); } cx.globalCompositeOperation = 'source-over'; }
      function marke(p, t, f, seite, ab) { var x = p[0] + seite * (w < 600 ? 34 : 74), y = p[1] + (ab ? 1 : -1) * (w < 600 ? 62 : 92); [['rgba(11,9,10,.75)', 5], [f, 1.8]].forEach(function (z) { cx.strokeStyle = z[0]; cx.lineWidth = z[1]; cx.beginPath(); cx.arc(p[0], p[1], 5.5, 0, 7); cx.moveTo(p[0] + seite * 4, p[1] + (ab ? 5 : -5)); cx.lineTo(x, y); cx.lineTo(x + seite * 16, y); cx.stroke(); }); cx.fillStyle = f; cx.beginPath(); cx.arc(p[0], p[1], 2.2, 0, 7); cx.fill(); cx.font = schrift(w < 600 ? 15 : 17, 600); cx.textAlign = seite > 0 ? 'left' : 'right'; cx.textBaseline = 'middle'; cx.lineWidth = 5; cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(11,9,10,.8)'; cx.strokeText(t, x + seite * 23, y); cx.fillStyle = '#fff'; cx.fillText(t, x + seite * 23, y); }
      if (auf > 0.6) { cx.globalAlpha = (auf - 0.6) / 0.4; p = pr(0, 0, 0); var q = pr(0.03, -0.53, 0); var se = q[0] < w / 2 ? -1 : 1; if (w < 600) { se = -se; } marke(q, o.sonne || 'Hier sind wir', '#58d68d', se, 1); marke(p, o.zentrum || 'Zentrum', '#ecc98c', -se); cx.globalAlpha = 1; }
    }
    function lauf(t) { if (!an) { return; } if (!document.hidden && t - letzt > (gl ? 30 : 120)) { if (!zieh && !ruhig) { dreh -= Math.min(60, t - letzt) * 0.00006; } letzt = t; malen(); } requestAnimationFrame(lauf); }
    sichtbar(el, function (x) { var alt = an; an = x; if (x && !alt) { if (!start) { start = Date.now(); } requestAnimationFrame(lauf); } });
    cv.addEventListener('pointerdown', function (e) { zieh = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) { zieh = [e.clientX, e.clientY]; } }); cv.addEventListener('pointermove', function (e) { if (!zieh) { return; } dreh += (e.clientX - zieh[0]) * 0.006; if (e.pointerType !== 'touch') { kipp = Math.max(0.15, Math.min(1.5, kipp - (e.clientY - zieh[1]) * 0.005)); } zieh = [e.clientX, e.clientY]; }); ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { zieh = null; }); });
  };
})();
