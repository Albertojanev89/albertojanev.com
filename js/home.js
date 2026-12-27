/* Startseite – neue Abschnitte (hm-). ES5, ohne Abhängigkeiten.
   Ohne JS ist alles sichtbar; hier kommen nur Verbesserungen dazu.
   Effekte laufen nur, solange #home sichtbar ist und der Abschnitt im Bild ist. */
(function(){
  'use strict';
  var home=document.getElementById('home');
  if(!home||!document.querySelectorAll)return;
  var blocks=Array.prototype.slice.call(home.querySelectorAll('.hm-block'));
  if(!blocks.length)return;

  var RM=false,FINE=false;
  try{RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  try{FINE=window.matchMedia('(hover: hover) and (pointer: fine)').matches}catch(e){}
  var HAS_IO='IntersectionObserver' in window;
  var raf=window.requestAnimationFrame||function(f){return setTimeout(f,16)};
  function qsa(s,r){return Array.prototype.slice.call((r||home).querySelectorAll(s))}
  function addC(el,c){if(el.classList)el.classList.add(c);else el.className+=' '+c}
  function clamp(v,a,b){return v<a?a:(v>b?b:v)}

  /* ---------- Scroll-Reveal ---------- */
  if(HAS_IO&&!RM){
    var io=new IntersectionObserver(function(en){
      var n=0;
      en.forEach(function(e){
        if(!e.isIntersecting)return;
        var el=e.target,d=Math.min(n,6)*80;n++;
        el.style.transitionDelay=d?d+'ms':'';
        addC(el,'hm-in');io.unobserve(el);
        setTimeout(function(){el.style.transitionDelay=''},d+1200);
      });
    },{rootMargin:'0px 0px -6% 0px',threshold:0.08});
    qsa('[data-hm-r]').forEach(function(el){io.observe(el)});
    blocks.forEach(function(b){addC(b,'hm-anim')});
  }

  /* ---------- Zähler ---------- */
  if(HAS_IO&&!RM){
    var cio=new IntersectionObserver(function(en){
      en.forEach(function(e){
        if(!e.isIntersecting)return;
        cio.unobserve(e.target);
        var el=e.target,to=parseFloat(el.getAttribute('data-hm-count')),fin=el.textContent,t0=null;
        if(isNaN(to))return;
        el.textContent='0';
        function step(t){
          if(t0===null)t0=t;
          var p=clamp((t-t0)/1300,0,1),k=p===1?1:1-Math.pow(2,-10*p);
          el.textContent=p<1?String(Math.round(to*k)):fin;
          if(p<1)raf(step);
        }
        raf(step);
      });
    },{threshold:0.6});
    qsa('[data-hm-count]').forEach(function(el){cio.observe(el)});
  }

  /* ---------- 3D-Buch: folgt Maus und Scroll ---------- */
  var sec=document.getElementById('hmBookSec'),stage=document.getElementById('hmBookStage'),book=document.getElementById('hmBook');
  var bookOn=false,pageOn=false,hover=false,loop=false;
  var cur={rx:6,ry:-30,gx:40},tgt={rx:6,ry:-30,gx:40};

  function scrollTarget(){
    var r=sec.getBoundingClientRect(),vh=window.innerHeight||1;
    var p=clamp((vh-r.top)/(vh+r.height),0,1);
    tgt.ry=-40+p*26;tgt.rx=10-p*8;tgt.gx=70-p*60;
  }
  function frame(){
    if(!bookOn||!pageOn){loop=false;return}
    if(!hover)scrollTarget();
    var d=0;
    ['rx','ry','gx'].forEach(function(k){var dv=(tgt[k]-cur[k])*0.09;cur[k]+=dv;d+=Math.abs(dv)});
    book.style.setProperty('--rx',cur.rx.toFixed(2)+'deg');
    book.style.setProperty('--ry',cur.ry.toFixed(2)+'deg');
    book.style.setProperty('--gx',cur.gx.toFixed(1)+'%');
    if(d>0.02||hover)raf(frame);else loop=false;
  }
  function kick(){if(!loop&&bookOn&&pageOn){loop=true;raf(frame)}}

  if(book&&sec&&!RM&&HAS_IO){
    book.className+=' hm-live';
    new IntersectionObserver(function(en){bookOn=en[0].isIntersecting;if(bookOn)kick()},{threshold:0}).observe(sec);
    window.addEventListener('scroll',function(){if(bookOn&&pageOn&&!hover)kick()},{passive:true});
    if(FINE&&stage){
      stage.addEventListener('mousemove',function(e){
        var r=stage.getBoundingClientRect();
        var x=clamp((e.clientX-r.left)/r.width,0,1)-.5,y=clamp((e.clientY-r.top)/r.height,0,1)-.5;
        hover=true;tgt.ry=-24+x*36;tgt.rx=6-y*16;tgt.gx=50-x*80;kick();
      });
      stage.addEventListener('mouseleave',function(){hover=false;kick()});
    }
  }

  /* ---------- JAVM: drei Haltepunkte, Kompass und Uhr ---------- */
  var jv=document.getElementById('hmJavm');
  if(jv){
    /* Richtung in Grad (N=0) und Uhrzeit in Minuten nach Mitternacht – nach Principium, Seite 95; Ende Januar für Schärding neu berechnet (Buch: 20:06) */
    var PH={jan:{n:135,t:6*60+5},jun:{n:180,t:43},nov:{n:225,t:18*60+31}};
    var ORD=['jan','jun','nov'];
    var needle=jv.querySelector('.hm-needle'),hh=jv.querySelector('.hm-hh'),mh=jv.querySelector('.hm-mh');
    var pbtn=qsa('.hm-ph-b',jv);
    var curT=43,angH=21.5,angM=258,jvOn=false,picked=false,jvT=null;
    function setPhase(k){
      if(!PH[k])return;
      jv.setAttribute('data-phase',k);
      pbtn.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-p')===k?'true':'false')});
      var dt=((PH[k].t-curT)%1440+1440)%1440; /* Uhr läuft immer vorwärts */
      curT=PH[k].t;angH+=dt*0.5;angM+=(dt*6)%360+(dt?360:0); /* Minutenzeiger: höchstens eine Extrarunde */
      if(needle)needle.style.transform='rotate('+PH[k].n+'deg)';
      if(hh)hh.style.transform='rotate('+angH+'deg)';
      if(mh)mh.style.transform='rotate('+angM+'deg)';
    }
    pbtn.forEach(function(b){b.addEventListener('click',function(){picked=true;stopJ();setPhase(b.getAttribute('data-p'))})});
    function stopJ(){if(jvT){clearInterval(jvT);jvT=null}}
    function startJ(){
      if(jvT||RM||picked||!jvOn||!pageOn||document.hidden)return;
      jvT=setInterval(function(){var i=ORD.indexOf(jv.getAttribute('data-phase'));setPhase(ORD[(i+1)%3])},3600);
    }
    if(HAS_IO){new IntersectionObserver(function(en){jvOn=en[0].isIntersecting;if(jvOn)startJ();else stopJ()},{threshold:0.35}).observe(jv)}
    document.addEventListener('visibilitychange',function(){if(document.hidden)stopJ();else startJ()});
    window.addEventListener('ajroute',function(){setTimeout(function(){if(home.hidden)stopJ();else startJ()},0)});
  }

  /* ---------- Nur aktiv, wenn #home sichtbar ist ---------- */
  function check(){pageOn=!home.hidden;if(pageOn)kick()}
  window.addEventListener('ajroute',function(){setTimeout(check,0)});
  check();
})();
;(function(){document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-hm-go]');if(!a)return;var t=document.getElementById(a.getAttribute('href').slice(1));if(!t)return;e.preventDefault();var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;t.scrollIntoView({behavior:rm?'auto':'smooth',block:'start'})})})();
;(function(){var lg=typeof LANG==='string'?LANG:'de';if(lg==='de')return;
var M={en:{N:'N',O:'E',S:'S',W:'W'},it:{N:'N',O:'E',S:'S',W:'O'},sk:{N:'S',O:'V',S:'J',W:'Z'},es:{N:'N',O:'E',S:'S',W:'O'},ru:{N:'С',O:'В',S:'Ю',W:'З'},hr:{N:'S',O:'I',S:'J',W:'Z'}}[lg];if(!M)return;
function tr(t){return t.split('-').map(function(c){return M[c]||c}).join('')}
var sv=document.querySelector('[data-hm-compass]');if(sv)[].forEach.call(sv.querySelectorAll('text'),function(t){t.textContent=M[t.textContent]||t.textContent});
[].forEach.call(document.querySelectorAll('[data-hm-dir]'),function(b){b.textContent=tr(b.textContent)})})();
