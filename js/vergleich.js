/* Unterseite „Smartphone vs. echte Kamera“ (#vergleich) – ES5, ohne Abhängigkeiten.
   Alles ist ohne dieses Skript sichtbar; hier kommen nur Verbesserungen dazu.
   Effekte laufen nur, solange #vergleich sichtbar ist. */
(function(){
  'use strict';
  var sec=document.getElementById('vergleich');
  if(!sec||!document.querySelectorAll)return;

  var RM=false;
  try{RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  var HAS_IO='IntersectionObserver' in window;
  var raf=window.requestAnimationFrame||function(f){return setTimeout(f,16)};

  function qsa(s,root){return Array.prototype.slice.call((root||sec).querySelectorAll(s))}
  function addC(el,c){if(el.classList)el.classList.add(c);else if((' '+el.className+' ').indexOf(' '+c+' ')<0)el.className+=' '+c}
  function remC(el,c){if(el.classList)el.classList.remove(c);else el.className=(' '+el.className+' ').replace(' '+c+' ',' ').replace(/^\s+|\s+$/g,'')}
  function clamp(v,a,b){return v<a?a:(v>b?b:v)}

  addC(sec,'vg-js');

  var bar=document.getElementById('vgBar');
  var rail=document.getElementById('vgRail');
  var railBtns=rail?qsa('button',rail):[];
  var hero=document.getElementById('vgHero');
  var vfBox=sec.querySelector('.vg-vf-box');
  var legendBtns=qsa('.vg-legend button');
  var parEls=RM?[]:qsa('[data-vg-par]');
  var reel=sec.querySelector('.vg-reel');
  var track=reel?reel.querySelector('.vg-reel-track'):null;
  var endSec=sec.querySelector('.vg-end');

  var active=false,ticking=false,heroOn=false,userPicked=false,cycleT=null,drift=false;

  /* ---------- Scroll-Reveal ---------- */
  var revealIO=null;
  if(HAS_IO&&!RM){
    revealIO=new IntersectionObserver(function(entries){
      var n=0;
      entries.forEach(function(en){
        if(!en.isIntersecting)return;
        var el=en.target,d=Math.min(n,5)*90;n++;
        el.style.transitionDelay=d?d+'ms':'';
        addC(el,'vg-in');
        revealIO.unobserve(el);
        setTimeout(function(){el.style.transitionDelay=''},d+1200);
      });
    },{rootMargin:'0px 0px -6% 0px',threshold:0.08});
    qsa('[data-vg-r]').forEach(function(el){revealIO.observe(el)});
    addC(sec,'vg-anim');
  }
  function revealAll(){qsa('[data-vg-r]').forEach(function(el){addC(el,'vg-in')})}

  /* ---------- Zahlen-Zähler ---------- */
  function countUp(el){
    var to=parseFloat(el.getAttribute('data-vg-count'));
    if(isNaN(to))return;
    var t0=null,dur=1500,final=el.textContent;
    function step(t){
      if(t0===null)t0=t;
      var p=clamp((t-t0)/dur,0,1),e=p===1?1:1-Math.pow(2,-10*p);
      el.textContent=p<1?String(Math.round(to*e)):final;
      if(p<1)raf(step);
    }
    el.textContent='0';
    raf(step);
  }
  if(HAS_IO&&!RM){
    var countIO=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){countIO.unobserve(en.target);countUp(en.target)}
      });
    },{threshold:0.6});
    qsa('[data-vg-count]').forEach(function(el){countIO.observe(el)});
  }

  /* ---------- Hero: Sensorformat wählen ---------- */
  var ORDER=['13','1in','apsc','ff'];
  function setFormat(k){
    if(!vfBox)return;
    vfBox.setAttribute('data-f',k);
    legendBtns.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-vg-f')===k?'true':'false')});
  }
  legendBtns.forEach(function(b){
    b.addEventListener('click',function(){userPicked=true;stopCycle();setFormat(b.getAttribute('data-vg-f'))});
  });
  function cycle(){
    var cur=vfBox?vfBox.getAttribute('data-f'):'13',i=ORDER.indexOf(cur);
    setFormat(ORDER[(i+1)%ORDER.length]);
  }
  function startCycle(){
    if(cycleT||RM||userPicked||!active||!heroOn||document.hidden)return;
    cycleT=setInterval(cycle,2600);
  }
  function stopCycle(){if(cycleT){clearInterval(cycleT);cycleT=null}}
  if(hero){
    if(HAS_IO){
      new IntersectionObserver(function(en){
        heroOn=en[0].isIntersecting;
        if(heroOn)startCycle();else stopCycle();
      },{threshold:0.25}).observe(hero);
    }else heroOn=true;
  }
  document.addEventListener('visibilitychange',function(){if(document.hidden)stopCycle();else startCycle()});

  /* ---------- Sanftes Scrollen zu Kapiteln ---------- */
  function headH(){var h=document.querySelector('.head');return h?h.offsetHeight:0}
  function goTo(id){
    var el=document.getElementById(id);if(!el)return;
    var y=el.getBoundingClientRect().top+(window.pageYOffset||0)-headH()+1;
    try{window.scrollTo({top:y,behavior:RM?'auto':'smooth'})}catch(e){window.scrollTo(0,y)}
  }
  qsa('[data-vg-go]').forEach(function(b){
    b.addEventListener('click',function(e){e.preventDefault();goTo(b.getAttribute('data-vg-go'))});
  });

  /* ---------- Bilanz-Filter ---------- */
  var fBtns=qsa('.vg-filter button'),rows=qsa('.vg-tr[data-w]');
  fBtns.forEach(function(b){
    b.addEventListener('click',function(){
      var w=b.getAttribute('data-vg-w');
      fBtns.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
      rows.forEach(function(r){
        if(w==='all'||r.getAttribute('data-w')===w)remC(r,'vg-off');else addC(r,'vg-off');
        addC(r,'vg-in');
      });
    });
  });

  /* ---------- Scroll-Effekte: Fortschritt, Kapitel, Parallax, Fotostreifen ---------- */
  var chapters=railBtns.map(function(b){return document.getElementById(b.getAttribute('data-vg-go'))});

  function setDrift(){
    var want=!!(reel&&track&&!RM&&window.innerWidth>700);
    if(want!==drift){
      drift=want;
      if(drift)addC(reel,'vg-drift');else{remC(reel,'vg-drift');track.style.transform=''}
    }
  }

  function tick(){
    ticking=false;
    if(!active)return;
    var vh=window.innerHeight||document.documentElement.clientHeight;
    var sy=window.pageYOffset||0;
    var r=sec.getBoundingClientRect();
    var top=r.top+sy,span=sec.offsetHeight-vh;
    if(bar)bar.style.transform='scaleX('+(span>0?clamp((sy-top)/span,0,1):1).toFixed(4)+')';

    if(rail){
      var hr=hero?hero.getBoundingClientRect():null,er=endSec?endSec.getBoundingClientRect():null;
      var show=(!hr||hr.bottom<vh*0.4)&&(!er||er.top>vh*0.35);
      if(show)addC(rail,'on');else remC(rail,'on');
      var cur=-1;
      for(var i=0;i<chapters.length;i++){if(chapters[i]&&chapters[i].getBoundingClientRect().top<vh*0.45)cur=i}
      for(var j=0;j<railBtns.length;j++){
        if(j===cur){addC(railBtns[j],'on');railBtns[j].setAttribute('aria-current','true')}
        else{remC(railBtns[j],'on');railBtns[j].removeAttribute('aria-current')}
      }
    }

    for(var k=0;k<parEls.length;k++){
      var el=parEls[k],pr=el.parentNode.getBoundingClientRect();
      if(pr.bottom<-100||pr.top>vh+100)continue;
      var f=parseFloat(el.getAttribute('data-vg-par'))||0;
      var off=((pr.top+pr.height/2)-vh/2)*f;
      el.style.transform='translate3d(0,'+off.toFixed(1)+'px,0)';
    }

    if(drift){
      var rr=reel.getBoundingClientRect();
      if(rr.bottom>0&&rr.top<vh){
        var t=clamp((vh-rr.top)/(vh+rr.height),0,1);
        var max=Math.max(0,track.offsetWidth-reel.clientWidth);
        track.style.transform='translate3d('+(-t*max).toFixed(1)+'px,0,0)';
      }
    }
  }
  function onScroll(){if(!ticking){ticking=true;raf(tick)}}
  function onResize(){setDrift();onScroll()}

  /* ---------- Nur aktiv, wenn #vergleich sichtbar ist ---------- */
  function check(){
    var on=!sec.hidden;
    if(on===active)return;
    active=on;
    if(active){
      window.addEventListener('scroll',onScroll,{passive:true});
      window.addEventListener('resize',onResize);
      setDrift();
      tick();
      startCycle();
      if(!HAS_IO)revealAll();
    }else{
      window.removeEventListener('scroll',onScroll);
      window.removeEventListener('resize',onResize);
      stopCycle();
      if(rail)remC(rail,'on');
    }
  }
  window.addEventListener('hashchange',function(){setTimeout(check,0)});
  check();
  setTimeout(check,0);
})();
