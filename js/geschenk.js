/* Weihnachtsgeschenk: zeigt den Bereich bis einschließlich 6. Jänner 2027 (Mitteleuropa), danach bleibt er verborgen. */
(function(){
  'use strict';
  var END=Date.UTC(2027,0,6,23,0,0); /* = 7.1.2027, 00:00 Uhr in Österreich */
  var sec=document.getElementById('geschenk'),hero=document.getElementById('gsHero');
  if(!sec||new Date().getTime()>=END)return;
  sec.hidden=false;if(hero)hero.hidden=false;
  var RM=false;try{RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  var cv=sec.querySelector('.gs-snow'),c=cv&&cv.getContext&&cv.getContext('2d');
  if(!c||!('IntersectionObserver' in window))return;
  var W=0,H=0,fl=[],on=false,run=false,last=0;
  function size(){
    var d=Math.min(window.devicePixelRatio||1,2);W=sec.clientWidth;H=sec.clientHeight;
    cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0);
    var n=Math.min(90,Math.round(W*H/11000));fl=[];
    for(var i=0;i<n;i++)fl.push({x:Math.random()*W,y:Math.random()*H,r:.7+Math.random()*2.1,v:12+Math.random()*26,p:Math.random()*6.3});
    draw(0);
  }
  function draw(dt){
    c.clearRect(0,0,W,H);c.fillStyle='#fff';
    for(var i=0;i<fl.length;i++){var f=fl[i];f.y+=f.v*dt;f.p+=dt*.8;f.x+=Math.sin(f.p)*8*dt;
      if(f.y>H+4){f.y=-4;f.x=Math.random()*W}
      c.globalAlpha=.16+f.r*.17;c.beginPath();c.arc(f.x,f.y,f.r,0,6.3);c.fill()}
  }
  function step(t){if(!on){run=false;return}var dt=Math.min(.05,(t-last)/1000);last=t;draw(dt);requestAnimationFrame(step)}
  new IntersectionObserver(function(e){
    on=e[0].isIntersecting&&!RM;sec.classList.toggle('gs-on',on);
    if(e[0].isIntersecting&&(W!==sec.clientWidth||H!==sec.clientHeight))size();
    if(on&&!run){run=true;last=performance.now();requestAnimationFrame(step)}
  }).observe(sec);
  window.addEventListener('resize',function(){if(sec.clientWidth&&W!==sec.clientWidth)size()});
})();
