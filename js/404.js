/* 404: bekannte Seiten mit abweichender Schreibweise (z. B. /Astro, /dreieck/, /vergleich) auf die richtige Adresse weiterleiten. */
(function(){
  'use strict';
  var seg=location.pathname.replace(/^\/+/,'').split('/')[0].replace(/\.html?$/i,'');
  try{seg=decodeURIComponent(seg)}catch(e){}
  seg=seg.toLowerCase();
  if(!seg)return;
  var as=document.querySelectorAll('#nfl a[data-slug]');
  for(var i=0;i<as.length;i++){
    var a=as[i],al=' '+(a.getAttribute('data-alias')||'')+' ';
    if(a.getAttribute('data-slug')===seg||al.indexOf(' '+seg+' ')>=0){
      var h=a.getAttribute('href'),k=h.indexOf('#'),path=k<0?h:h.slice(0,k),hash=k<0?location.hash:h.slice(k);
      if(path!==location.pathname){location.replace(path+location.search+hash)}
      return;
    }
  }
})();
