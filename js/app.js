
/* ===== Sprache DE/EN ===== */
var LANG=(function(){try{var q=new URLSearchParams(location.search).get('lang');return /^(en|sk|it|es|ru|hr)$/.test(q)?q:'de'}catch(e){return 'de'}})();
/* Wörterbücher: js/sprachen/<sprache>.js, geladen von js/sprachen/laden.js */
var SPR=window.SPRACHE||{},D=SPR.seite||{};
function L(s){return D[s]!=null?D[s]:s}
var W=SPR.w||['Foto','Punkte','Sekunden','Sekunde','Geschafft!','Nochmal?'];
function tw(s){return s.replace(/Sekunden/g,W[2]).replace(/Sekunde/g,W[3])}
var PAT=[
 [/^Foto (\d+) \/ (\d+)$/,function(m){return W[0]+' '+m[1]+' / '+m[2]}],
 [/^(\d+) Punkte$/,function(m){return m[1]+' '+W[1]}],
 [/^(.+?) → (.+)$/,function(m){return tw(m[1])+' → '+L(m[2])}],
 [/^Geschafft! (\d+) Punkte\. Nochmal\?$/,function(m){return W[4]+' '+m[1]+' '+W[1]+'. '+W[5]}]
];
var I18N=(function(){
  var SKIP={SCRIPT:1,STYLE:1,svg:0},BLOCK=/^(P|LI|H1|H2|H3|H4|H5|H6|DIV|UL|OL|TABLE|TR|SECTION|ARTICLE|NAV|HEADER|FOOTER|BLOCKQUOTE|FIGURE|FORM|MAIN)$/;
  var UNIT=/^(P|LI|H1|H2|H3|H4|H5|H6|A|BUTTON|SPAN|B|SMALL|EM|STRONG|TH|TD|BLOCKQUOTE|LABEL|FIGCAPTION|DT|DD|DIV|I|TEXT|TSPAN|TITLE|OPTION)$/i;
  function norm(s){return s.replace(/\s+/g,' ').trim()}
  function hasBlock(el){for(var c=el.firstElementChild;c;c=c.nextElementSibling){if(BLOCK.test(c.tagName)||hasBlock(c))return true}return false}
  function attrs(el){['aria-label','alt','title','placeholder'].forEach(function(a){var v=el.getAttribute&&el.getAttribute(a);if(v&&D[norm(v)]!=null&&D[norm(v)]!==v)el.setAttribute(a,D[norm(v)])})}
  function own(el){for(var n=el.firstChild;n;n=n.nextSibling)if(n.nodeType===3&&/\S/.test(n.nodeValue))return true;return false}
  function pat(s){for(var i=0;i<PAT.length;i++){var m=s.match(PAT[i][0]);if(m)return PAT[i][1](m)}return null}
  function walk(el){
    if(!el||el.nodeType!==1||SKIP[el.tagName]||el.hasAttribute('data-noi18n'))return;
    attrs(el);
    if(own(el)&&!hasBlock(el)){var k=norm(el.innerHTML);if(D[k]!=null&&D[k]!==k){el.innerHTML=D[k];[].forEach.call(el.querySelectorAll('*'),attrs);return}
      if(!el.firstElementChild){var tx=norm(el.textContent),r=pat(tx);if(r!=null&&r!==tx)el.textContent=r;return}}
    for(var c=el.firstElementChild;c;c=c.nextElementSibling)walk(c);
  }
  return{walk:walk,norm:norm,
    start:function(){
      if(LANG==='de')return;
      document.documentElement.lang=LANG;walk(document.body);var tt=D[norm(document.title)];if(tt)document.title=tt;
      var md=document.querySelector('meta[name="description"]');if(md&&D[md.content])md.content=D[md.content];
      new MutationObserver(function(ms){ms.forEach(function(m){
        if(m.type==='childList'){[].forEach.call(m.addedNodes,function(n){if(n.nodeType===1)walk(n);else if(n.nodeType===3&&m.target.nodeType===1)walk(m.target)})}
        else if(m.type==='characterData'&&m.target.parentNode)walk(m.target.parentNode);
      })}).observe(document.body,{childList:true,subtree:true,characterData:true});
    }};
})();
I18N.start();
[].forEach.call(document.querySelectorAll('[data-lang]'),function(b){
  b.setAttribute('aria-pressed',b.dataset.lang===LANG?'true':'false');
  b.addEventListener('click',function(){if(b.dataset.lang===LANG)return;var u=new URL(location.href);if(b.dataset.lang!=='de')u.searchParams.set('lang',b.dataset.lang);else u.searchParams.delete('lang');location.replace(u.toString())});
});
/* Kooperationsanfrage per E-Mail */
[].forEach.call(document.querySelectorAll('[data-coop]'),function(a){
  var MS=SPR.mail;
  var de=LANG==='de',s=MS?MS[0]:de?'Kooperationsanfrage':'Collaboration request',
      b=MS?MS[1]:de?'Hallo Alberto,\n\nwir interessieren uns für eine Zusammenarbeit.\n\nFirma:\nProdukt:\nArt der Kooperation (Produktvideo, Software-Test, Tutorial):\nZeitraum:\n\nViele Grüße\n':'Hi Alberto,\n\nwe are interested in working with you.\n\nCompany:\nProduct:\nType of collaboration (product video, software review, tutorial):\nTimeframe:\n\nBest regards\n';
  a.href='mailto:albertojanev35@gmail.com?subject='+encodeURIComponent(s)+'&body='+encodeURIComponent(b);
});

/* =====================================================================
   EINSTELLUNGEN – Inhalte hier pflegen
   ===================================================================== */
var INSTAGRAM = "albertojanev";

/* Bilder: art = Stadt | Landschaft, ort = Ort. r = Seitenverhältnis (Breite/Höhe). */
var BILDER = [
  { bild:"/galerie/new-york-DSC0376.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0377.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0379.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0386.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0389.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0398.jpg", art:"Stadt", ort:"New York", r:0.667 },
  { bild:"/galerie/new-york-DSC0403.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0404.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0406.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0411.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0432.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0443.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0477.jpg", art:"Stadt", ort:"New York", r:0.667 },
  { bild:"/galerie/new-york-DSC0486.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0487.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0494.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0496.jpg", art:"Stadt", ort:"New York", r:1.778 },
  { bild:"/galerie/new-york-DSC0502.jpg", art:"Stadt", ort:"New York", r:0.667 },
  { bild:"/galerie/new-york-DSC0514.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0519-1.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0543.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0547.jpg", art:"Stadt", ort:"New York", r:1.778 },
  { bild:"/galerie/new-york-DSC0551.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0562.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0572.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0617.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-DSC0635.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0661.jpg", art:"Stadt", ort:"New York", r:1.778 },
  { bild:"/galerie/new-york-DSC0665.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0678.jpg", art:"Stadt", ort:"New York", r:1.778 },
  { bild:"/galerie/new-york-DSC0680.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0711.jpg", art:"Stadt", ort:"New York", r:1.778 },
  { bild:"/galerie/new-york-DSC0713.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/new-york-DSC0737.jpg", art:"Stadt", ort:"New York", r:1.778 },
  { bild:"/galerie/new-york-DSC0801.jpg", art:"Stadt", ort:"New York", r:1.500 },
  { bild:"/galerie/new-york-IMG0840.jpg", art:"Stadt", ort:"New York", r:1.778 },
  { bild:"/galerie/new-york-x.jpg", art:"Stadt", ort:"New York", r:0.800 },
  { bild:"/galerie/florida-DSC0015.jpg", art:"Stadt", ort:"Florida", r:0.800 },
  { bild:"/galerie/florida-DSC0018.jpg", art:"Stadt", ort:"Florida", r:1.500 },
  { bild:"/galerie/florida-DSC0022.jpg", art:"Stadt", ort:"Florida", r:1.778 },
  { bild:"/galerie/florida-DSC0027.jpg", art:"Stadt", ort:"Florida", r:1.500 },
  { bild:"/galerie/florida-DSC0028.jpg", art:"Stadt", ort:"Florida", r:1.500 },
  { bild:"/galerie/florida-DSC0030.jpg", art:"Stadt", ort:"Florida", r:0.667 },
  { bild:"/galerie/florida-DSC0038.jpg", art:"Stadt", ort:"Florida", r:0.800 },
  { bild:"/galerie/florida-DSC0039.jpg", art:"Stadt", ort:"Florida", r:0.800 },
  { bild:"/galerie/florida-DSC0044.jpg", art:"Stadt", ort:"Florida", r:2.336 },
  { bild:"/galerie/florida-DSC0049.jpg", art:"Stadt", ort:"Florida", r:0.800 },
  { bild:"/galerie/florida-DSC9984.jpg", art:"Stadt", ort:"Florida", r:1.778 },
  { bild:"/galerie/florida-DSC9992.jpg", art:"Stadt", ort:"Florida", r:0.800 },
  { bild:"/galerie/florida-DSC9993.jpg", art:"Stadt", ort:"Florida", r:0.800 },
  { bild:"/galerie/florida-DSC9997.jpg", art:"Stadt", ort:"Florida", r:0.800 },
  { bild:"/galerie/florida-IMG21922.jpg", art:"Stadt", ort:"Florida", r:0.750 },
  { bild:"/galerie/florida-IMG2243.jpg", art:"Stadt", ort:"Florida", r:0.750 },
  { bild:"/galerie/florida-IMG22562.jpg", art:"Stadt", ort:"Florida", r:0.750 },
  { bild:"/galerie/florida-IMG2318.jpg", art:"Stadt", ort:"Florida", r:0.750 },
  { bild:"/galerie/florida-IMG3679.jpg", art:"Stadt", ort:"Florida", r:0.750 },
  { bild:"/galerie/florida-IMG3726.jpg", art:"Stadt", ort:"Florida", r:1.778 },
  { bild:"/galerie/keywest-IMG3811.jpg", art:"Stadt", ort:"Key West", r:1.778 },
  { bild:"/galerie/keywest-IMG3814.jpg", art:"Stadt", ort:"Key West", r:0.750 },
  { bild:"/galerie/keywest-IMG3816.jpg", art:"Stadt", ort:"Key West", r:0.800 },
  { bild:"/galerie/keywest-IMG3870.jpg", art:"Stadt", ort:"Key West", r:1.778 },
  { bild:"/galerie/keywest-IMG3875.jpg", art:"Stadt", ort:"Key West", r:0.750 },
  { bild:"/galerie/bali-SFT1619.jpg", art:"Landschaft", ort:"Bali", r:0.800 },
  { bild:"/galerie/bali-SFT1771.jpg", art:"Landschaft", ort:"Bali", r:0.800 },
  { bild:"/galerie/bali-SFT1887.jpg", art:"Landschaft", ort:"Bali", r:0.800 },
  { bild:"/galerie/bali-SFT1906.jpg", art:"Landschaft", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT1907.jpg", art:"Landschaft", ort:"Bali", r:0.800 },
  { bild:"/galerie/bali-SFT2055.jpg", art:"Stadt", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT2058.jpg", art:"Stadt", ort:"Bali", r:0.800 },
  { bild:"/galerie/bali-SFT2074.jpg", art:"Stadt", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT2140.jpg", art:"Landschaft", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT2164.jpg", art:"Landschaft", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT2178.jpg", art:"Landschaft", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT2276.jpg", art:"Landschaft", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT2361.jpg", art:"Landschaft", ort:"Bali", r:1.500 },
  { bild:"/galerie/bali-SFT2362.jpg", art:"Landschaft", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT2385.jpg", art:"Landschaft", ort:"Bali", r:1.500 },
  { bild:"/galerie/bali-SFT2389.jpg", art:"Landschaft", ort:"Bali", r:1.500 },
  { bild:"/galerie/bali-SFT2424.jpg", art:"Stadt", ort:"Bali", r:1.500 },
  { bild:"/galerie/bali-SFT2428.jpg", art:"Stadt", ort:"Bali", r:1.778 },
  { bild:"/galerie/bali-SFT2459.jpg", art:"Stadt", ort:"Bali", r:1.778 },
  { bild:"/galerie/paris-SFT9425.jpg", art:"Stadt", ort:"Paris", r:1.778 },
  { bild:"/galerie/paris-SFT9428.jpg", art:"Stadt", ort:"Paris", r:1.778 },
  { bild:"/galerie/paris-SFT9457.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9489.jpg", art:"Stadt", ort:"Paris", r:1.778 },
  { bild:"/galerie/paris-SFT9498.jpg", art:"Stadt", ort:"Paris", r:1.778 },
  { bild:"/galerie/paris-SFT9512.jpg", art:"Stadt", ort:"Paris", r:1.778 },
  { bild:"/galerie/paris-SFT9525.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9569.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9573.jpg", art:"Stadt", ort:"Paris", r:1.778 },
  { bild:"/galerie/paris-SFT9576.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9580.jpg", art:"Stadt", ort:"Paris", r:2.332 },
  { bild:"/galerie/paris-SFT9584.jpg", art:"Stadt", ort:"Paris", r:1.778 },
  { bild:"/galerie/paris-SFT9592.jpg", art:"Stadt", ort:"Paris", r:0.667 },
  { bild:"/galerie/paris-SFT9595.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9606.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9608.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9661.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9669.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9677.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9697.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9728.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9750.jpg", art:"Stadt", ort:"Paris", r:0.800 },
  { bild:"/galerie/paris-SFT9759.jpg", art:"Stadt", ort:"Paris", r:1.500 },
  { bild:"/galerie/rom-DSC8292.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8294.jpg", art:"Stadt", ort:"Rom", r:1.778 },
  { bild:"/galerie/rom-DSC8306.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8340.jpg", art:"Stadt", ort:"Rom", r:1.500 },
  { bild:"/galerie/rom-DSC8351.jpg", art:"Stadt", ort:"Rom", r:1.778 },
  { bild:"/galerie/rom-DSC8368.jpg", art:"Stadt", ort:"Rom", r:2.332 },
  { bild:"/galerie/rom-DSC8379.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8452.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8621.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-IMG2638.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8629.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8634.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8689.jpg", art:"Stadt", ort:"Rom", r:1.778 },
  { bild:"/galerie/rom-DSC8696.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8726.jpg", art:"Stadt", ort:"Rom", r:0.800 },
  { bild:"/galerie/rom-DSC8761.jpg", art:"Stadt", ort:"Rom", r:1.778 },
  { bild:"/galerie/matera-ALB1469.jpg", art:"Stadt", ort:"Matera", r:0.800 },
  { bild:"/galerie/matera-ALB1483.jpg", art:"Stadt", ort:"Matera", r:0.800 },
  { bild:"/galerie/matera-ALB1517.jpg", art:"Stadt", ort:"Matera", r:0.800 },
  { bild:"/galerie/matera-ALB1536.jpg", art:"Stadt", ort:"Matera", r:0.800 },
  { bild:"/galerie/matera-ALB1544.jpg", art:"Stadt", ort:"Matera", r:0.800 },
  { bild:"/galerie/matera-ALB1638.jpg", art:"Stadt", ort:"Matera", r:2.332 },
  { bild:"/galerie/florenz-ALB1034.jpg", art:"Stadt", ort:"Florenz", r:0.800 },
  { bild:"/galerie/florenz-ALB1039.jpg", art:"Stadt", ort:"Florenz", r:0.800 },
  { bild:"/galerie/florenz-ALB1059.jpg", art:"Stadt", ort:"Florenz", r:1.500 },
  { bild:"/galerie/florenz-ALB1075.jpg", art:"Stadt", ort:"Florenz", r:0.667 },
  { bild:"/galerie/florenz-ALB1095.jpg", art:"Stadt", ort:"Florenz", r:0.800 },
  { bild:"/galerie/florenz-ALB1133.jpg", art:"Stadt", ort:"Florenz", r:0.800 },
  { bild:"/galerie/florenz-ALB1147.jpg", art:"Stadt", ort:"Florenz", r:0.800 },
  { bild:"/galerie/florenz-ALB1163.jpg", art:"Stadt", ort:"Florenz", r:1.500 },
  { bild:"/galerie/florenz-ALB1254.jpg", art:"Stadt", ort:"Florenz", r:1.778 },
  { bild:"/galerie/florenz-ALB1373.jpg", art:"Stadt", ort:"Florenz", r:1.778 },
  { bild:"/galerie/florenz-ALB1400.jpg", art:"Stadt", ort:"Florenz", r:2.332 },
  { bild:"/galerie/bari-ALB1754.jpg", art:"Stadt", ort:"Bari", r:1.778 },
  { bild:"/galerie/bari-ALB1773.jpg", art:"Stadt", ort:"Bari", r:1.778 },
  { bild:"/galerie/bari-ALB1776.jpg", art:"Stadt", ort:"Bari", r:1.778 },
  { bild:"/galerie/bari-ALB1781.jpg", art:"Stadt", ort:"Bari", r:1.500 },
  { bild:"/galerie/bari-ALB1805.jpg", art:"Stadt", ort:"Bari", r:0.800 },
  { bild:"/galerie/polignano-ALB1904.jpg", art:"Stadt", ort:"Polignano", r:0.800 },
  { bild:"/galerie/polignano-ALB1917.jpg", art:"Stadt", ort:"Polignano", r:1.778 },
  { bild:"/galerie/budapest-SFT0458.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/budapest-SFT0476.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/budapest-SFT0488.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/budapest-SFT0501.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/budapest-SFT0502.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/budapest-SFT0509.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/budapest-SFT0517.jpg", art:"Stadt", ort:"Budapest", r:1.778 },
  { bild:"/galerie/budapest-SFT0520.jpg", art:"Stadt", ort:"Budapest", r:1.500 },
  { bild:"/galerie/budapest-SFT0552.jpg", art:"Stadt", ort:"Budapest", r:1.778 },
  { bild:"/galerie/budapest-SFT0561.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/budapest-SFT0589.jpg", art:"Stadt", ort:"Budapest", r:2.332 },
  { bild:"/galerie/budapest-SFT0635.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/budapest-SFT0670.jpg", art:"Stadt", ort:"Budapest", r:0.800 },
  { bild:"/galerie/prag-DSC9019.jpg", art:"Stadt", ort:"Prag", r:0.800 },
  { bild:"/galerie/prag-DSC9020.jpg", art:"Stadt", ort:"Prag", r:1.778 },
  { bild:"/galerie/prag-DSC9090.jpg", art:"Stadt", ort:"Prag", r:1.778 },
  { bild:"/galerie/prag-DSC9092.jpg", art:"Stadt", ort:"Prag", r:1.778 },
  { bild:"/galerie/prag-DSC9114.jpg", art:"Stadt", ort:"Prag", r:0.800 },
  { bild:"/galerie/prag-DSC9136.jpg", art:"Stadt", ort:"Prag", r:1.778 },
  { bild:"/galerie/prag-DSC9248.jpg", art:"Stadt", ort:"Prag", r:1.778 },
  { bild:"/galerie/austria-DSC4665.jpg", art:"Landschaft", ort:"Österreich", r:1.778 },
  { bild:"/galerie/austria-DSC4676HDR.jpg", art:"Landschaft", ort:"Österreich", r:1.778 },
  { bild:"/galerie/austria-DSC4682.jpg", art:"Landschaft", ort:"Österreich", r:1.500 },
  { bild:"/galerie/austria-DSC46861.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/austria-DSC46971.jpg", art:"Landschaft", ort:"Österreich", r:1.778 },
  { bild:"/galerie/austria-DSC4700.jpg", art:"Landschaft", ort:"Österreich", r:2.332 },
  { bild:"/galerie/austria-DSC47051.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/austria-DSC47111.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/austria-DSC4734.jpg", art:"Landschaft", ort:"Österreich", r:1.778 },
  { bild:"/galerie/austria-DSC8134.jpg", art:"Landschaft", ort:"Österreich", r:1.778 },
  { bild:"/galerie/austria-DSC8138.jpg", art:"Landschaft", ort:"Österreich", r:2.336 },
  { bild:"/galerie/austria-DSC8177.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/austria-DSC8185.jpg", art:"Landschaft", ort:"Österreich", r:1.778 },
  { bild:"/galerie/austria-DSC8201.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/austria-DSC8209.jpg", art:"Landschaft", ort:"Österreich", r:1.778 },
  { bild:"/galerie/austria-DSC6240.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/austria-DSC6243.jpg", art:"Landschaft", ort:"Österreich", r:0.667 },
  { bild:"/galerie/austria-DSC6250.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/austria-DSC6252.jpg", art:"Landschaft", ort:"Österreich", r:1.500 },
  { bild:"/galerie/austria-DSC6256.jpg", art:"Landschaft", ort:"Österreich", r:1.778 },
  { bild:"/galerie/austria-IMG8172.jpg", art:"Landschaft", ort:"Österreich", r:0.750 },
  { bild:"/galerie/austria-SFT0163.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/austria-SFT0193.jpg", art:"Landschaft", ort:"Österreich", r:0.800 },
  { bild:"/galerie/tatra-DSC7671.jpg", art:"Landschaft", ort:"Hohe Tatra", r:2.332 },
  { bild:"/galerie/tatra-DSC7675.jpg", art:"Landschaft", ort:"Hohe Tatra", r:1.778 },
  { bild:"/galerie/tatra-DSC7685.jpg", art:"Landschaft", ort:"Hohe Tatra", r:1.500 },
  { bild:"/galerie/tatra-DSC7690.jpg", art:"Landschaft", ort:"Hohe Tatra", r:1.500 },
  { bild:"/galerie/tatra-DSC7703.jpg", art:"Landschaft", ort:"Hohe Tatra", r:1.500 },
  { bild:"/galerie/tatra-DSC7709.jpg", art:"Landschaft", ort:"Hohe Tatra", r:1.500 },
  { bild:"/galerie/tatra-DSC7710.jpg", art:"Landschaft", ort:"Hohe Tatra", r:1.778 },
  { bild:"/galerie/polignano-ALB1900.jpg", art:"Landschaft", ort:"Polignano", r:1.500 },
  { bild:"/galerie/polignano-ALB1901.jpg", art:"Landschaft", ort:"Polignano", r:1.500 },
  { bild:"/galerie/polignano-ALB1902.jpg", art:"Landschaft", ort:"Polignano", r:1.778 },
  { bild:"/galerie/polignano-ALB1916.jpg", art:"Landschaft", ort:"Polignano", r:2.332 }
];

/* Produkte im Skylum Marketplace */
var PRODUKTE = [
  { titel:"Principium Bundle", art:"Kurs-Bundle", preis:"$99", bild:"/bilder/principium.webp", freigestellt:true,
    link:"https://marketplace.skylum.com/classes/principium-bundle",
    details:["7 Video-Tutorials","eBook, 168 Seiten","13 Presets","8 RAW-Dateien"] },
  { titel:"New York: Workflow vom Smartphone bis zum Desktop", art:"Online-Kurs", preis:"$69", bild:"/bilder/newyork-bundle.webp", freigestellt:true,
    link:"https://marketplace.skylum.com/de/products/new-york-mobile-to-desktop-workflow",
    details:["13 Video-Tutorials","Über 30 Presets","6 LUTs","8 Himmel zum Austauschen","PDF-Guide zum Mitzieh-Effekt","14 RAW-Dateien"] },
  { titel:"Cinematic Smartphone Photography Bundle", art:"Bundle", preis:"$69", bild:"/galerie/florida-DSC0018.jpg",
    link:"https://marketplace.skylum.com/de/bundles/cinematic-smartphone-photography-bundle",
    details:["Kino-Look für Smartphone-Fotos","Bundle für Luminar Neo","Mit Vorher-Nachher-Beispielen"] },
  { titel:"Straßen der Welt", art:"Luminar Presets", preis:"$19", bild:"/galerie/paris-SFT9573.jpg",
    link:"https://marketplace.skylum.com/de/luminar-presets/streets-of-the-world",
    details:["10 Presets für Luminar Neo","Für Street- und Stadtfotografie","In Luminar Prime enthalten"] }
];
var PROFIL = "https://marketplace.skylum.com/de/artists/alberto-janev";

/* Ausrüstung: Einträge ohne "name" erscheinen als „Wird ergänzt“ */
var AUSRUESTUNG = [
  { kategorie:"Kamera",    teile:[ { name:"Sony α6000", bild:"a6000" }, { name:"Sony α7R II", bild:"a7r" } ] },
  { kategorie:"Objektive", teile:[ { name:"Samyang 12 mm", bild:"s12" }, { name:"Sony 20 mm G", bild:"g20" }, { name:"Sony 50 mm", bild:"f50" }, { name:"Sony 85 mm", bild:"f85" } ] },
  { kategorie:"Stativ",    teile:[ { name:"Rollei Compact Traveller Swift Carbon", bild:"tri", text:"Leichtes Reisestativ aus Carbon, in Sekunden aufgebaut. Von Rollei zur Verfügung gestellt.", link:"https://www.youtube.com/watch?v=ZoTzBCnzJjw", linktext:"Zum Video" } ] },
  { kategorie:"Software",  teile:[ { name:"Luminar", bild:"luminar", link:"/luminar/", linktext:"Luminar und Skylum" } ] }
];

/* YouTube: Kanalname und Adresse (z. B. "https://www.youtube.com/@deinname") */
var YOUTUBE_NAME = "Alberto Janev Official";
var YOUTUBE = "https://www.youtube.com/@AlbertoJanevofficial";

/* Videos (optional): { titel:"…", link:"https://www.youtube.com/watch?v=…", bild:"/bilder/…jpg" } */
var VIDEOS = [
  { titel:"In Sekunden aufgebaut: Das Rollei Reisestativ", link:"https://www.youtube.com/watch?v=ZoTzBCnzJjw", bild:"/bilder/yt/ZoTzBCnzJjw.jpg", dauer:"14:58" },
  { titel:"Luminar – Welches Kamera-Profil du wirklich brauchst", link:"https://www.youtube.com/watch?v=SwYJwmh-Rzg", bild:"/bilder/yt/SwYJwmh-Rzg.jpg", dauer:"7:55" },
  { titel:"Ist Luminar wirklich nur KI? Die ehrliche Antwort", link:"https://www.youtube.com/watch?v=o-CRx4YqcIA", bild:"/bilder/yt/o-CRx4YqcIA.jpg", dauer:"4:38" },
  { titel:"Das Ende der Astrofotografie? Das passiert im All", link:"https://www.youtube.com/watch?v=Xy2WrPd2mN8", bild:"/bilder/yt/Xy2WrPd2mN8.jpg", dauer:"5:44" },
  { titel:"Luminar Atmosphäre und was es kann", link:"https://www.youtube.com/watch?v=75eCPS4MR0s", bild:"/bilder/yt/75eCPS4MR0s.jpg", dauer:"6:41" },
  { titel:"Aufhören zu kaufen, anfangen zu fotografieren", link:"https://www.youtube.com/watch?v=zp5Xz4PrtgM", bild:"/bilder/yt/zp5Xz4PrtgM.jpg", dauer:"5:07" },
  { titel:"Luminar Workflow mit Miami Vibe", link:"https://www.youtube.com/watch?v=2-oiX65UBFo", bild:"/bilder/yt/2-oiX65UBFo.jpg", dauer:"19:47" },
  { titel:"Diese Kamera nutze ich im Jahr 2026", link:"https://www.youtube.com/watch?v=G_urD6KFv80", bild:"/bilder/yt/G_urD6KFv80.jpg", dauer:"5:13" }
];
/* ===================================================================== */
{
var RM=false;try{RM=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var IG_URL="https://www.instagram.com/"+encodeURIComponent(INSTAGRAM)+"/";
[].forEach.call(document.querySelectorAll('.ig-out'),function(a){a.href=IG_URL});
var hd=document.getElementById('ig-handle');if(hd){hd.textContent='@'+INSTAGRAM;hd.href=IG_URL}
[].forEach.call(document.querySelectorAll('.ig-at'),function(s){s.textContent='@'+INSTAGRAM});

/* Produkte */
/* ===== 3D-Produkte ===== */
function card(p,big){
  var stage=p.freigestellt
    ?'<div class="p3-obj render"><img src="'+esc(p.bild)+'" alt="" loading="lazy" decoding="async"><img class="refl" src="'+esc(p.bild)+'" alt="" loading="lazy" decoding="async" aria-hidden="true"></div>'
    :'<div class="p3-obj"><div class="bx"><i class="f"><img src="'+esc(p.bild)+'" alt="" loading="lazy" decoding="async"><em>'+esc(p.titel)+'</em><small>'+esc(p.art)+' · Alberto Janev</small></i><i class="s"><span>Alberto Janev</span></i><i class="t"></i></div></div>';
  return '<a class="card p3" href="'+esc(p.link)+'" target="_blank" rel="noopener noreferrer"><div class="p3-stage"><span class="tag">'+esc(p.art)+'</span>'+stage+'<div class="p3-floor"></div></div><div class="bd"><h3>'+esc(p.titel)+'</h3><span class="pr">'+esc(p.preis)+'</span>'+(big&&p.details?'<ul class="pdet">'+p.details.map(function(d){return '<li>'+esc(d)+'</li>'}).join('')+'</ul>':'')+'<span class="go">Im Marketplace ansehen →</span></div></a>'}
var allCard='<a class="card p3 all" href="'+esc(PROFIL)+'" target="_blank" rel="noopener noreferrer"><div class="p3-stage"><div class="p3-obj"><div class="bx dark"><i class="f"><b>Alle Produkte<br>von Alberto Janev</b></i><i class="s"><span>Skylum Marketplace</span></i><i class="t"></i></div></div><div class="p3-floor"></div></div><div class="bd"><h3>Künstlerprofil</h3><span class="pr">Skylum Marketplace</span><span class="go">Zum Profil →</span></div></a>';
var pgr=document.getElementById('prod-grid');if(pgr)pgr.innerHTML=PRODUKTE.map(function(p){return card(p,true)}).join('')+allCard;
(function(){
  if(RM)return;
  [].forEach.call(document.querySelectorAll('.p3'),function(c){
    var st=c.querySelector('.p3-stage'),raf=0,tx=0,ty=0;
    function apply(){raf=0;st.style.setProperty('--rx',ty.toFixed(2)+'deg');st.style.setProperty('--ry',tx.toFixed(2)+'deg')}
    c.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var r=st.getBoundingClientRect();tx=((e.clientX-r.left)/r.width-.5)*30;ty=-((e.clientY-r.top)/r.height-.5)*16;if(!raf)raf=requestAnimationFrame(apply)});
    c.addEventListener('pointerleave',function(){tx=0;ty=0;if(!raf)raf=requestAnimationFrame(apply)});
  });
})();
/* Vorher/Nachher-Regler mit Start-Animation */
(function(){var ba=document.getElementById('ba');if(!ba)return;var inp=ba.querySelector('.ba-in'),busy=false,done=false,raf=0;
function set(v){ba.style.setProperty('--p',v+'%');inp.value=v}
inp.addEventListener('input',function(){busy=true;cancelAnimationFrame(raf);ba.style.setProperty('--p',inp.value+'%')});
function play(){if(done||busy||RM)return;done=true;var t0=null,D=3200;function f(ts){if(busy)return;if(t0===null)t0=ts;var k=Math.min(1,(ts-t0)/D),v;
 if(k<.35)v=50+45*Math.sin(k/.35*Math.PI/2);else if(k<.75)v=95-85*((k-.35)/.4);else v=10+40*((k-.75)/.25);
 v=50+(v-50);set(Math.round(v*10)/10);if(k<1)raf=requestAnimationFrame(f);else set(50)}raf=requestAnimationFrame(f)}
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(e){if(e[0].isIntersecting&&!ba.closest('[hidden]')){play();io.disconnect()}},{threshold:.5});io.observe(ba)}
})();
function arrows(){}

/* Bilder nach Orten */
function RH(){return innerWidth<700?150:200}
var ARTEN=['Alle','Stadt','Landschaft'];
var MIX=BILDER.slice();for(var mi=MIX.length-1;mi>0;mi--){var mj=Math.floor(Math.random()*(mi+1)),mt=MIX[mi];MIX[mi]=MIX[mj];MIX[mj]=mt}
var gal=document.getElementById('gal'),ART='Alle',ORT='',CUR=BILDER;
function inArt(){return ART==='Alle'?MIX:BILDER.filter(function(b){return b.art===ART})}
function renderOrte(){
  document.getElementById('arten').innerHTML=ARTEN.map(function(a){var n=a==='Alle'?BILDER.length:BILDER.filter(function(b){return b.art===a}).length;return '<button type="button" role="tab" class="'+(n?'':'leer')+'" aria-selected="'+(a===ART)+'" data-a="'+esc(a)+'">'+esc(a)+'<small>'+(n||'bald')+'</small></button>'}).join('');
  var L=inArt(),orte=ART==='Alle'?[]:L.map(function(b){return b.ort}).filter(function(o,i,a){return a.indexOf(o)===i});
  if(orte.indexOf(ORT)<0)ORT=orte[0]||'';
  document.getElementById('orte').innerHTML=orte.length>1?orte.map(function(o){var n=L.filter(function(b){return b.ort===o}).length;return '<button type="button" role="tab" aria-selected="'+(o===ORT)+'" data-o="'+esc(o)+'">'+esc(o)+'<small>'+n+'</small></button>'}).join(''):'';
  document.getElementById('bald').hidden=L.length>0}
function renderGal(){CUR=ART==='Alle'?MIX:inArt().filter(function(b){return b.ort===ORT});
  var W=gal.clientWidth||document.documentElement.clientWidth||1000,tot=CUR.reduce(function(a,b){return a+b.r},0),k=Math.max(1,Math.round(tot*RH()/W)),rows=[],row=[],acc=0;
  CUR.forEach(function(b,i){row.push(i);acc+=b.r;if(rows.length<k-1&&acc>=tot*(rows.length+1)/k-b.r/2){rows.push(row);row=[]}});
  if(row.length)rows.push(row);
  gal.innerHTML=rows.map(function(rw){var s=rw.reduce(function(a,i){return a+CUR[i].r},0);return '<div class="grow">'+rw.map(function(i){var b=CUR[i];return '<figure class="gi" data-i="'+i+'" style="width:'+(b.r/s*100).toFixed(4)+'%"><i style="padding-bottom:'+(100/b.r).toFixed(3)+'%"></i><img src="'+esc(b.bild.replace('/galerie/','/galerie/t/'))+'" alt="Foto aus '+esc(b.ort)+'" loading="lazy" decoding="async" draggable="false"><figcaption>'+esc(b.ort)+'</figcaption></figure>'}).join('')+'</div>'}).join('')}
if(gal){
document.getElementById('orte').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;ORT=b.dataset.o;renderOrte();renderGal()});
document.getElementById('arten').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;ART=b.dataset.a;ORT='';renderOrte();renderGal()});
renderOrte();renderGal();
var gwL=gal.clientWidth,galChk=function(){if(gal.clientWidth&&gal.clientWidth!==gwL){gwL=gal.clientWidth;renderGal()}};addEventListener('resize',galChk);addEventListener('ajroute',function(){setTimeout(galChk,0)});setTimeout(galChk,0);
}

/* Eigene Illustrationen der Ausrüstung (keine Herstellerfotos) */
var ILL={
 a6000:'<rect x="34" y="38" width="132" height="74" rx="8" fill="#2f2f2f"/><rect x="34" y="38" width="34" height="74" rx="8" fill="#1d1d1d"/><rect x="126" y="30" width="30" height="10" rx="2" fill="#1d1d1d"/><rect x="44" y="31" width="18" height="7" rx="2" fill="#555"/><circle cx="110" cy="76" r="27" fill="#a3a39e"/><circle cx="110" cy="76" r="21" fill="#0e0e0e"/><circle cx="110" cy="76" r="13" fill="#1f2733"/><circle cx="104" cy="70" r="3" fill="#9fb2c8"/><circle cx="148" cy="52" r="3" fill="#c0392b"/>',
 a7r:'<path d="M28 50h52l8-18h24l8 18h52v62H28Z" fill="#2f2f2f"/><rect x="28" y="50" width="32" height="62" rx="6" fill="#1d1d1d"/><rect x="90" y="36" width="20" height="10" rx="2" fill="#0e0e0e"/><rect x="34" y="42" width="20" height="8" rx="2" fill="#555"/><circle cx="100" cy="82" r="28" fill="#a3a39e"/><circle cx="100" cy="82" r="22" fill="#0e0e0e"/><circle cx="100" cy="82" r="14" fill="#1f2733"/><circle cx="94" cy="76" r="3" fill="#9fb2c8"/><circle cx="150" cy="44" r="5" fill="#1d1d1d"/>',
 s12:'<rect x="48" y="52" width="64" height="44" rx="4" fill="#2b2b2b"/><path d="M112 44l34-10v80l-34-10Z" fill="#3a3a3a"/><rect x="60" y="52" width="22" height="44" fill="#4a4a4a"/><path d="M60 56v36M66 56v36M72 56v36M78 56v36" stroke="#666" stroke-width="1.5"/><rect x="40" y="58" width="8" height="32" rx="2" fill="#9a9a96"/>',
 g20:'<rect x="44" y="50" width="96" height="48" rx="4" fill="#2b2b2b"/><rect x="36" y="58" width="8" height="32" rx="2" fill="#9a9a96"/><rect x="74" y="50" width="30" height="48" fill="#3f3f3f"/><path d="M78 54v40M84 54v40M90 54v40M96 54v40" stroke="#5f5f5f" stroke-width="1.5"/><rect x="140" y="46" width="12" height="56" rx="3" fill="#3a3a3a"/><rect x="112" y="66" width="12" height="14" rx="2" fill="#d6d6d2"/>',
 f50:'<rect x="62" y="54" width="70" height="40" rx="4" fill="#2b2b2b"/><rect x="54" y="60" width="8" height="28" rx="2" fill="#9a9a96"/><rect x="92" y="54" width="26" height="40" fill="#3f3f3f"/><path d="M96 58v32M102 58v32M108 58v32M114 58v32" stroke="#5f5f5f" stroke-width="1.5"/><rect x="132" y="50" width="8" height="48" rx="2" fill="#3a3a3a"/>',
 f85:'<rect x="34" y="52" width="122" height="44" rx="4" fill="#2b2b2b"/><rect x="26" y="58" width="8" height="32" rx="2" fill="#9a9a96"/><rect x="96" y="52" width="40" height="44" fill="#3f3f3f"/><path d="M100 56v36M106 56v36M112 56v36M118 56v36M124 56v36M130 56v36" stroke="#5f5f5f" stroke-width="1.5"/><rect x="156" y="46" width="10" height="56" rx="3" fill="#3a3a3a"/><rect x="58" y="66" width="18" height="12" rx="2" fill="#d6d6d2"/>',
 tri:'<rect x="88" y="14" width="24" height="16" rx="4" fill="#2b2b2b"/><circle cx="100" cy="36" r="9" fill="#3d3d3d"/><rect x="96" y="44" width="8" height="40" fill="#2b2b2b"/><path d="M100 82L52 130M100 82L148 130M100 82v48" stroke="#2b2b2b" stroke-width="6" stroke-linecap="round"/><path d="M72 106l-4 4M128 106l4 4M100 106v6" stroke="#9a9a96" stroke-width="6" stroke-linecap="round"/>',
 luminar:'<rect x="30" y="26" width="140" height="86" rx="6" fill="#2b2b2b"/><rect x="38" y="34" width="86" height="70" fill="#5a5a58"/><path d="M38 92l24-24 16 14 20-22 26 32v12H38Z" fill="#8a8a86"/><circle cx="104" cy="50" r="7" fill="#d6d6d2"/><path d="M134 46h28M134 62h28M134 78h28M134 94h28" stroke="#777" stroke-width="2"/><circle cx="150" cy="46" r="3.5" fill="#fff"/><circle cx="142" cy="62" r="3.5" fill="#fff"/><circle cx="156" cy="78" r="3.5" fill="#fff"/><circle cx="146" cy="94" r="3.5" fill="#fff"/><rect x="18" y="112" width="164" height="8" rx="3" fill="#3d3d3d"/>'
};
function illSvg(k){if(k==='luminar')return '<img class="ill-logo" src="/bilder/luminar-weiss.png" alt="Luminar" loading="lazy" decoding="async">';return ILL[k]?'<svg viewBox="0 0 200 140" aria-hidden="true">'+ILL[k]+'</svg>':''}
/* Ausrüstung */
if(document.getElementById('gear'))document.getElementById('gear').innerHTML=AUSRUESTUNG.map(function(c){return '<div class="gcat"><h3>'+esc(c.kategorie)+'</h3><ul>'+c.teile.map(function(g){if(!g.name)return '<li class="tbd"><b>Wird ergänzt</b></li>';var ext=g.link&&!/^[#\/]/.test(g.link);return '<li>'+(g.bild?'<div class="gill">'+illSvg(g.bild)+'</div>':'')+'<div class="gtx"><b>'+esc(g.name)+'</b>'+(g.text?'<span>'+esc(g.text)+'</span>':'')+(g.link?'<a href="'+esc(g.link)+'"'+(ext?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(g.linktext||'Mehr')+' →</a>':'')+'</div></li>'}).join('')+'</ul></div>'}).join('');

/* YouTube */
[].forEach.call(document.querySelectorAll('.yt-out'),function(a){a.href=YOUTUBE});
var ytn=document.getElementById('yt-name'),yta=document.getElementById('yt-all');if(ytn)ytn.textContent=YOUTUBE_NAME;if(yta)yta.href=YOUTUBE+'/videos';
/* Aufrufzahlen aus js/aufrufe.js (täglich von GitHub Actions aktualisiert): unter 1000 genau, darüber auf Hunderter abgerundet; unter 100 keine Anzeige */
function views(v){var id=(String(v.link||'').match(/[?&]v=([\w-]+)/)||[])[1],n=window.AUFRUFE&&id?AUFRUFE[id]:0;if(!n||n<100)return '';
  if(n>=1000){n=Math.floor(n/100)*100;return '  ·  '+String(n).replace(/\B(?=(\d{3})+$)/g,LANG==='en'?',':/sk|ru/.test(LANG)?'\u00a0':'.')+'+ '+L('Aufrufe')}return '  ·  '+n+' '+L('Aufrufe')}
/* ===== YouTube in 3D (Coverflow) ===== */
(function(){
  var row=document.getElementById('yt-row');if(!row)return;
  row.className='cf';row.setAttribute('role','group');row.setAttribute('aria-label','Videos');
  row.innerHTML='<div class="cf-ring">'+VIDEOS.map(function(v,i){return '<a class="cf-it" href="'+esc(v.link||YOUTUBE)+'" target="_blank" rel="noopener noreferrer" data-i="'+i+'"><span class="cf-sc"><img src="'+esc(v.bild)+'" alt="'+esc(v.titel)+'" loading="lazy" decoding="async"><span class="pl" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5Z"/></svg></span><span class="no">'+esc(v.dauer||'')+'</span></span><span class="cf-rf" aria-hidden="true"><img src="'+esc(v.bild)+'" alt="" loading="lazy" decoding="async"></span></a>'}).join('')+'</div>'+
    '<button class="cf-nav prev" type="button" aria-label="Zurück">‹</button><button class="cf-nav next" type="button" aria-label="Weiter">›</button>';
  var info=document.createElement('div');info.className='cf-info';
  info.innerHTML='<span class="cf-n" id="cfN"></span><h4 class="cf-t" id="cfT"></h4><a class="cf-go" id="cfGo" href="#" target="_blank" rel="noopener noreferrer">Auf YouTube ansehen ↗</a><div class="cf-dots" id="cfDots"></div>';
  row.parentNode.insertBefore(info,row.nextSibling);
  var its=[].slice.call(row.querySelectorAll('.cf-it')),n=its.length,cur=0,timer=0,dots=document.getElementById('cfDots');
  its.forEach(function(_,i){var d=document.createElement('button');d.type='button';d.setAttribute('aria-label','Video '+(i+1));d.addEventListener('click',function(){go(i,true)});dots.appendChild(d)});
  function lay(){
    var W=its[0].offsetWidth||(innerWidth<=700?innerWidth*.74:Math.min(520,innerWidth*.62));
    its.forEach(function(it,i){var d=i-cur;if(d>n/2)d-=n;if(d<-n/2)d+=n;var a=Math.abs(d);
      var x=a===0?0:(W*.74+(a-1)*W*.22)*(d<0?-1:1);it.style.transform='translate(-50%,-50%) translateX('+x.toFixed(1)+'px) translateZ('+(a===0?0:-(240+(a-1)*90))+'px) rotateY('+(d===0?0:(d<0?50:-50))+'deg)';
      it.style.zIndex=100-a;it.style.opacity=a>3?0:1;it.style.pointerEvents=a>3?'none':'';it.classList.toggle('on',d===0);it.tabIndex=d===0?0:-1;it.setAttribute('aria-hidden',d===0?'false':'true')});
    var v=VIDEOS[cur];document.getElementById('cfN').textContent=(cur+1<10?'0':'')+(cur+1)+' / '+(n<10?'0':'')+n+(v.dauer?'  ·  '+v.dauer:'')+views(v);
    var t=document.getElementById('cfT');t.textContent=v.titel;document.getElementById('cfGo').href=v.link||YOUTUBE;
    [].forEach.call(dots.children,function(d,i){d.setAttribute('aria-current',i===cur?'true':'false')});
  }
  function go(i,user){cur=(i+n)%n;lay();if(user){stop();tick(true)}}
  function stop(){clearInterval(timer);timer=0}
  function auto(){if(RM||timer)return;timer=setInterval(function(){if(!document.hidden&&window.AJ_PAGE==='youtube')go(cur+1)},5200)}
  its.forEach(function(it,i){it.addEventListener('click',function(e){if(i!==cur){e.preventDefault();go(i,true)}})});
  row.querySelector('.prev').addEventListener('click',function(){go(cur-1,true)});
  row.querySelector('.next').addEventListener('click',function(){go(cur+1,true)});
  row.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1,true)}if(e.key==='ArrowRight'){e.preventDefault();go(cur+1,true)}});
  var sx=null,moved=false;
  row.addEventListener('pointerdown',function(e){sx=e.clientX;moved=false});
  row.addEventListener('pointermove',function(e){if(sx!==null&&Math.abs(e.clientX-sx)>40){go(cur+(e.clientX<sx?1:-1),true);sx=null;moved=true}});
  addEventListener('pointerup',function(){sx=null});
  row.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
  row.addEventListener('mouseenter',stop);row.addEventListener('mouseleave',auto);
  addEventListener('resize',lay);addEventListener('ajroute',function(){setTimeout(lay,30)});lay();auto();
})();

/* Instagram-Kacheln mit eigenen Bildern */
var igg=document.getElementById('ig-grid');if(igg)igg.innerHTML=[13,47,60,66,29,44,62,4,73,21,88,110,140].map(function(i){return BILDER[i]}).filter(Boolean).map(function(b,k){return '<a href="'+IG_URL+'" target="_blank" rel="noopener noreferrer" aria-label="Auf Instagram ansehen" style="animation-delay:'+(k*.06).toFixed(2)+'s"><img src="'+esc(b.bild)+'" alt="Foto aus '+esc(b.ort)+'" loading="lazy"></a>'}).join('');

/* Menü (Smartphone) */
var dr=document.getElementById('drawer'),bu=document.getElementById('burger');
function drawer(o){dr.classList.toggle('open',o);dr.setAttribute('aria-hidden',o?'false':'true');bu.setAttribute('aria-expanded',o?'true':'false');document.body.classList.toggle('lock',o)}
bu.addEventListener('click',function(){drawer(true)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&dr.classList.contains('open')){drawer(false);bu.focus()}});
dr.addEventListener('click',function(e){if(e.target.closest('[data-close]')||e.target.closest('a'))drawer(false)});
/* Seiten – jede Adresse (/astro/ …) ist eine eigene Datei mit nur ihrem eigenen Inhalt.
   Welche Adresse zu welcher Seite gehört, steht in <body data-seiten="dreieck:belichtungsdreieck …"> (von tools/build_pages.py).
   Alte Links mit # (z. B. /#astro) werden auf die neue Adresse umgeleitet. Anker wie #kontakt bleiben Anker. */
var PS={},SL={};(document.body.getAttribute('data-seiten')||'').split(' ').forEach(function(x){var k=x.indexOf(':');if(k>0){PS[x.slice(0,k)]=x.slice(k+1);SL[x.slice(k+1)]=x.slice(0,k)}});
var LQ=LANG==='de'?'':'?lang='+LANG,HIER=document.querySelector('[data-page]').getAttribute('data-page');
function pagePath(n){return '/'+(PS[n]?PS[n]+'/':'')}
function pageOf(path){var s=(path||'/').replace(/\/index\.html?$/i,'/').replace(/^\/+|\/+$/g,'').toLowerCase();if(SL.hasOwnProperty(s))return SL[s];if(PS.hasOwnProperty(s))return s;return null}
function ajFire(){var ev;try{ev=new Event('ajroute')}catch(e){ev=document.createEvent('Event');ev.initEvent('ajroute',false,false)}window.dispatchEvent(ev)}
window.AJ_PAGE=HIER;
function route(){
  var h=(location.hash||'').slice(1);
  if(h&&h!==HIER&&PS.hasOwnProperty(h)){location.replace(pagePath(h)+location.search);return}
  var t=h&&document.getElementById(h);
  if(t&&t.getClientRects().length)t.scrollIntoView({behavior:RM?'auto':'smooth'});
}
/* Zurück: zur vorigen Seite, wenn man von dieser Webseite kam, sonst zur Startseite */
[].forEach.call(document.querySelectorAll('[data-back]'),function(b){b.addEventListener('click',function(){
  if(history.length>1&&document.referrer.indexOf(location.origin+'/')===0)history.back();else location.href='/'+LQ})});
addEventListener('hashchange',route);
/* Principium-Seite: außer auf Deutsch die englische Fassung */
if(LQ)[].forEach.call(document.querySelectorAll('a[href="/principium/"]'),function(a){a.setAttribute('href','/en/principium/')});
/* Interne Links behalten die Sprache (?lang=en) – auch beim Öffnen in neuem Tab */
function langLink(a){var h=a.getAttribute('href');if(LQ&&h.charAt(0)==='/'&&h.charAt(1)!=='/'&&pageOf(a.pathname)!==null&&!a.search)a.setAttribute('href',a.pathname+LQ+a.hash)}
[].forEach.call(document.querySelectorAll('a[href^="/"]'),langLink);
/* Menü: aktuelle Seite markieren, ihre Gruppe aufklappen */
[].forEach.call(dr.querySelectorAll('nav a[href^="/"]'),function(a){if(pageOf(a.pathname)!==HIER)return;a.setAttribute('aria-current','page');var d=a.closest('details');if(d)d.open=true});
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented)return;
  langLink(a);
  if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  var href=a.getAttribute('href');
  if(href.length>1&&href.charAt(0)==='#'&&href===location.hash){e.preventDefault();route()}
});

/* E-Mail kopieren */
document.getElementById('copy').addEventListener('click',function(){
  var m=document.getElementById('mail'),o=document.getElementById('copied');
  function sel(){var r=document.createRange();r.selectNodeContents(m);var s=getSelection();s.removeAllRanges();s.addRange(r);o.textContent='Adresse markiert – jetzt kopieren.'}
  try{navigator.clipboard.writeText(m.textContent).then(function(){o.textContent='E-Mail-Adresse kopiert.'},sel)}catch(e){sel()}
});

route();ajFire();
}

/* ===== Drehregler (gemeinsam für Quiz und Belichtungsdreieck) ===== */
var STOPS={
  F:[1.4,1.6,1.8,2,2.2,2.5,2.8,3.2,3.5,4,4.5,5,5.6,6.3,7.1,8,9,10,11,13,14,16,18,20,22],
  T:['30"','15"','8"','4"','2"','1"','1/2','1/4','1/8','1/15','1/30','1/60','1/125','1/250','1/500','1/1000','1/2000','1/4000'],
  TS:[30,15,8,4,2,1,1/2,1/4,1/8,1/15,1/30,1/60,1/125,1/250,1/500,1/1000,1/2000,1/4000],
  ISO:[100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400],
  LAB:{f:[1.4,2.8,5.6,11,22],t:['30"','2"','1/8','1/60','1/500','1/4000'],iso:[100,200,400,800,1600,3200,6400]},
  PER:{f:3,t:1,iso:3}
};
function EV(f,t,iso){return Math.log(f*f/t)/Math.LN2-Math.log(iso/100)/Math.LN2}
var AC=null,CLK={},lastTick=0;
function mkClick(f1,f2){var sr=AC.sampleRate,n=Math.floor(sr*.045),b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);
  for(var i=0;i<n;i++){var t=i/sr;d[i]=(Math.random()*2-1)*Math.exp(-t/.0012)*.9+Math.sin(2*Math.PI*f1*t)*Math.exp(-t/.005)*.45+Math.sin(2*Math.PI*f2*t)*Math.exp(-t/.012)*.3}
  return b}
function audioInit(){
  try{
    if(AC&&(AC.state==='closed'||AC.state==='interrupted')){try{AC.close()}catch(_){}AC=null}
    if(AC){if(AC.state!=='running'){var pr=AC.resume();if(pr&&pr.then)pr.then(sndHint,sndHint);var q=AC.createBufferSource();q.buffer=AC.createBuffer(1,1,22050);q.connect(AC.destination);q.start(0)}return}
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(_){}
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C();
    CLK.hi=mkClick(3400,1150);CLK.lo=mkClick(2700,900);
    var s=AC.createBufferSource();s.buffer=AC.createBuffer(1,1,22050);s.connect(AC.destination);s.start(0);
    if(AC.state!=='running'){var p2=AC.resume();if(p2&&p2.then)p2.then(sndHint,sndHint)}else sndHint();
  }catch(e){}
}
['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','keydown','click'].forEach(function(ev){document.addEventListener(ev,function(){audioInit()},{capture:true,passive:true})});
function sndHint(){var b=document.getElementById('sndHint');if(!b)return;var need=!AC||AC.state!=='running';b.hidden=!need}
function tick(hi){
  try{
    if(!AC)audioInit();if(!AC){sndHint();return}
    var t=performance.now();if(t-lastTick<22)return;lastTick=t;
    var play=function(){try{var s=AC.createBufferSource(),g=AC.createGain();s.buffer=hi?CLK.hi:CLK.lo;g.gain.value=.85;s.connect(g);g.connect(AC.destination);s.start(AC.currentTime)}catch(_){}};
    if(AC.state!=='running'){var p=AC.resume();if(p&&p.then)p.then(function(){if(AC.state==='running'&&performance.now()-t<250)play();sndHint()},function(){sndHint()});setTimeout(sndHint,300);return}
    play();
  }catch(e){}
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#sndHint');if(b){audioInit();setTimeout(function(){tick(true);sndHint()},60)}});
document.addEventListener('visibilitychange',function(){if(!document.hidden&&AC&&AC.state!=='running'){try{AC.resume()}catch(_){}}});
function makeKnob(el,k,i0,onChange,o){
  o=o||{};var list=o.list||(k==='f'?STOPS.F:k==='t'?STOPS.T:STOPS.ISO),labs=o.lab||STOPS.LAB[k]||list,n=list.length,st={i:i0,locked:false};
  el.innerHTML='<div class="hud"></div><div class="arc"></div><div class="ring"></div><div class="halo"></div><div class="dial"><div class="cap"></div><i></i></div>';
  var ring=el.querySelector('.ring');
  for(var j=0;j<n;j++){
    var a=(-135+j/(n-1)*270)*Math.PI/180,big=labs.indexOf(list[j])>=0,m=document.createElement('b');
    m.className=big?'big':'dot';m.dataset.i=j;if(big)m.textContent=list[j];
    var r=big?40:32;m.style.left=(50+Math.sin(a)*r)+'%';m.style.top=(50-Math.cos(a)*r)+'%';ring.appendChild(m);
  }
  function draw(){
    el.querySelector('.dial').style.transform='rotate('+(-135+st.i/(n-1)*270)+'deg)';
    el.style.setProperty('--p',(st.i/(n-1)).toFixed(4));
    el.setAttribute('aria-valuenow',st.i);el.setAttribute('aria-valuemin',0);el.setAttribute('aria-valuemax',n-1);
    el.setAttribute('aria-valuetext',(k==='f'?'f/':k==='iso'?'ISO ':'')+list[st.i]);
    [].forEach.call(ring.children,function(m){m.classList.toggle('on',+m.dataset.i===st.i)});
  }
  function set(i,quiet){i=Math.max(0,Math.min(n-1,i));if(i===st.i||st.locked)return;var old=st.i;st.i=i;draw();if(!quiet){tick(i>old);if(navigator.vibrate)navigator.vibrate(3)}onChange&&onChange(i,old)}
  var drag=false,acc=0,lastA=null;
  function ang(e){var r=el.getBoundingClientRect();return Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2))*180/Math.PI}
  el.addEventListener('pointerdown',function(e){audioInit();drag=true;lastA=ang(e);acc=0;try{el.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();el.classList.add('grab')});
  el.addEventListener('pointermove',function(e){
    if(!drag)return;var a=ang(e),d=a-lastA;if(d>180)d-=360;if(d<-180)d+=360;lastA=a;acc+=d;
    var stepDeg=Math.max(9,270/(n-1));
    while(acc>=stepDeg){acc-=stepDeg;set(st.i+1)}while(acc<=-stepDeg){acc+=stepDeg;set(st.i-1)}
  });
  function up(){audioInit();drag=false;el.classList.remove('grab')}
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  var wacc=0,wt=0;el.addEventListener('wheel',function(e){e.preventDefault();var now=performance.now();if(now-wt>300)wacc=0;wt=now;var dy=e.deltaMode===1?e.deltaY*30:e.deltaY;wacc+=dy;var th=Math.abs(dy)>=60?1:40;while(wacc<=-th){wacc+=th;set(st.i+1)}while(wacc>=th){wacc-=th;set(st.i-1)}},{passive:false});
  el.addEventListener('keydown',function(e){var d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();set(st.i+d)}});
  draw();
  return{get:function(){return st.i},val:function(){return list[st.i]},set:function(i){st.i=Math.max(0,Math.min(n-1,i));draw()},lock:function(b){st.locked=b},
    glow:function(h,s){el.style.setProperty('--gh',h);el.style.setProperty('--gs',s==null?'90%':s)}};
}

var KLICKI={say:function(){},hop:function(){},wrong:function(){}};
/* ===== Quiz: Was hätte Alberto eingestellt? ===== */
(function(){
var sec=document.querySelector('[data-page="quiz"]');if(!sec)return;
var F=STOPS.F,T=STOPS.T,TS=STOPS.TS,ISO=STOPS.ISO;
var Q=[
 {bild:'/galerie/austria-DSC4676HDR.jpg',ort:'Bergsee · Österreich',cam:'Sony a6000',obj:'Sony FE 85 mm F1.8',mm:'85 mm',f:8,t:'1/250',iso:100,tipp:'Für Landschaften ist Blende 8 der Klassiker: von vorne bis hinten scharf. Bei so viel Licht reicht ISO 100 für die beste Bildqualität, und 1/250 Sekunde geht locker aus der Hand.'},
 {bild:'/galerie/austria-DSC4682.jpg',ort:'Waldsee · Österreich',cam:'Sony a6000',obj:'Sony FE 85 mm F1.8',mm:'85 mm',f:3.5,t:'1/500',iso:100,tipp:'Das Foto wirkt dunkel und ruhig, aber draußen war es hell. Mit offener Blende und 1/500 Sekunde bleibt ISO 100 möglich und die Schatten im Wald bleiben schön tief.'},
 {bild:'/galerie/florida-DSC0022.jpg',ort:'Wandbild · Florida',cam:'Sony a6000',obj:'Sony FE 50 mm F1.8',mm:'50 mm',f:2,t:'1/60',iso:3200,tipp:'Abends gibt es kaum Licht. Blende 2 holt so viel Licht wie möglich herein, ISO 3200 hilft nach, und 1/60 Sekunde ist gerade noch kurz genug, um aus der Hand nicht zu verwackeln.'},
 {bild:'/galerie/new-york-DSC0514.jpg',ort:'Manhattan von oben · New York',cam:'Sony a6000',obj:'Sony E PZ 16–50 mm F3.5–5.6 OSS',mm:'50 mm',f:11,t:'1/250',iso:125,tipp:'Von oben soll die ganze Stadt scharf sein, deshalb Blende 11. Das helle Tageslicht erlaubt trotzdem eine kurze Zeit und eine niedrige ISO.'},
 {bild:'/galerie/florida-DSC9992.jpg',ort:'Straße · Florida',cam:'Sony a6000',obj:'Sony E PZ 16–50 mm F3.5–5.6 OSS',mm:'16 mm',f:8,t:'1/125',iso:100,tipp:'Pralle Sonne in Florida: Blende 8, 1/125 Sekunde und ISO 100 sind fast schon das Lehrbuch. Die Zeit reicht, um den Skater scharf einzufangen.'}
];
var img=document.getElementById('qzImg'),cv=document.getElementById('qzNoise'),ort=document.getElementById('qzOrt'),cam=document.getElementById('qzCam'),
    nr=document.getElementById('qzNr'),ptsEl=document.getElementById('qzPts'),needle=document.getElementById('qzNeedle'),
    res=document.getElementById('qzRes'),go=document.getElementById('qzGo'),hint=document.getElementById('qzHint');
var START={f:15,t:12,iso:6},q=0,pts=0,done=false,finished=false,touched={};
function tgtIdx(k){var x=Q[q];return k==='f'?F.indexOf(x.f):k==='t'?T.indexOf(x.t):ISO.indexOf(x.iso)}
function dist(k){return Math.abs(KN[k].get()-tgtIdx(k))/STOPS.PER[k]}
var KN={};
['f','t','iso'].forEach(function(k){
  var el=sec.querySelector('.knob[data-k="'+k+'"]');
  KN[k]=makeKnob(el,k,START[k],function(i,old){
    if(done)return;touched[k]=true;
    var before=Math.abs(old-tgtIdx(k)),after=Math.abs(i-tgtIdx(k));
    if(after>before){el.classList.remove('wrong');void el.offsetWidth;el.classList.add('wrong');KLICKI.wrong()}else if(after===0){KLICKI.hop()}
    update();
  });
});
(function(){var c=cv.getContext('2d');cv.width=360;cv.height=240;var d=c.createImageData(360,240);for(var i=0;i<d.data.length;i+=4){var v=Math.random()*255|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}c.putImageData(d,0,0)})();
function update(){
  var x=Q[q],c={f:F[KN.f.get()],t:TS[KN.t.get()],iso:ISO[KN.iso.get()]};
  var diff=EV(x.f,TS[T.indexOf(x.t)],x.iso)-EV(c.f,c.t,c.iso);
  var b=Math.max(.06,Math.min(4,Math.pow(2,diff*.55)));
  img.style.filter='brightness('+b.toFixed(3)+')'+(diff>1.5?' contrast('+(1-Math.min(.35,(diff-1.5)*.12)).toFixed(2)+')':'');
  cv.style.opacity=Math.min(.55,Math.max(0,(Math.log(c.iso/100)/Math.LN2-1)*.09)).toFixed(2);
  var p=Math.max(-3,Math.min(3,diff));needle.style.left=(50+p/3*50)+'%';
  needle.style.setProperty('--nh',Math.round(Math.max(0,1-Math.abs(diff)/3)*120));
  ['f','t','iso'].forEach(function(k){
    var lab=(k==='f'?'f/':k==='iso'?'ISO ':'')+KN[k].val(),v=document.getElementById('kv-'+k);v.textContent=lab;
    if(done){KN[k].glow(120);v.style.color=''}
    else if(!touched[k]){KN[k].glow(42);v.style.color=''}
    else{var h=Math.round(Math.max(0,1-dist(k)/3)*120);KN[k].glow(h);v.style.color='hsl('+h+',85%,62%)'}
  });
}
function load(){
  var x=Q[q];done=false;finished=false;touched={};img.src=x.bild;img.alt=L('Foto von Alberto Janev: '+x.ort);ort.textContent=x.ort;
  cam.innerHTML='<span><em>Kamera</em>'+x.cam+'</span><span><em>Objektiv</em>'+x.obj+'</span><span><em>Brennweite</em>'+x.mm+'</span>';
  nr.textContent='Foto '+(q+1)+' / '+Q.length;ptsEl.textContent=pts+' Punkte';
  ['f','t','iso'].forEach(function(k){KN[k].lock(false);KN[k].set(START[k])});
  res.hidden=true;res.className='qz-res';hint.hidden=false;go.textContent='Auslösen';update();
}
function score(){
  var x=Q[q],c={f:F[KN.f.get()],t:TS[KN.t.get()],iso:ISO[KN.iso.get()]};
  var dEv=Math.abs(EV(x.f,TS[T.indexOf(x.t)],x.iso)-EV(c.f,c.t,c.iso));
  function p(d){return Math.max(0,100-d*30)}
  var s=Math.round(p(dist('f'))*.25+p(dist('t'))*.25+p(dist('iso'))*.2+Math.max(0,100-dEv*35)*.3);
  pts+=s;ptsEl.textContent=pts+' Punkte';hint.hidden=true;
  var v=s>=90?'Volltreffer!':s>=70?'Sehr nah dran!':s>=45?'Gar nicht schlecht.':'Da geht noch was.';
  res.innerHTML='<div class="big">'+s+' / 100</div><p class="v">'+v+'</p><table><tr><th></th><th>Du</th><th>Alberto</th></tr>'+
   '<tr><td>Blende</td><td>f/'+c.f+'</td><td class="a">f/'+x.f+'</td></tr><tr><td>Zeit</td><td>'+T[KN.t.get()]+'</td><td class="a">'+x.t+'</td></tr><tr><td>ISO</td><td>'+c.iso+'</td><td class="a">'+x.iso+'</td></tr></table><p>'+x.tipp+'</p>';
  res.hidden=false;done=true;KLICKI.hop();KLICKI.say(s>=90?'Volltreffer! Du denkst wie Alberto!':s>=70?'Wow, richtig nah dran!':s>=45?'Nicht schlecht! Schau dir Albertos Werte an.':'Uff! Aber keine Sorge, Übung macht den Profi.',3800);
  KN.f.set(F.indexOf(x.f));KN.t.set(T.indexOf(x.t));KN.iso.set(ISO.indexOf(x.iso));
  ['f','t','iso'].forEach(function(k){KN[k].lock(true)});update();
  go.textContent=q<Q.length-1?'Nächstes Foto':'Ergebnis';
}
function end(){
  var max=Q.length*100,v=pts>=max*.85?'Du denkst wie ein Profi.':pts>=max*.6?'Starke Leistung, du hast ein gutes Gefühl für Licht.':'Jedes Foto ist eine Entscheidung. Übung macht den Unterschied.';
  res.className='qz-res qz-end';res.innerHTML='<div class="big">'+pts+' / '+max+'</div><p class="v">'+v+'</p><p>Wie Blende, Zeit und ISO zusammenhängen, siehst du beim <a href="/belichtungsdreieck/">Belichtungsdreieck</a>. Mehr zeige ich auf meinem <a href="/youtube/">YouTube-Kanal</a>.</p>';
  res.hidden=false;go.textContent='Nochmal spielen';finished=true;KLICKI.hop();KLICKI.say('Geschafft! '+pts+' Punkte. Nochmal?',5000);
}
go.addEventListener('click',function(){
  if(finished){q=0;pts=0;load();sec.querySelector('.qz').scrollIntoView({behavior:RM?'auto':'smooth'});return}
  if(!done){score();res.scrollIntoView({behavior:RM?'auto':'smooth',block:'nearest'});return}
  if(q<Q.length-1){q++;load();KLICKI.say(['Und dieses hier? Wie würdest du es einstellen?','Neues Foto! Was hätte Alberto gewählt?','Schau aufs Licht. Hell oder dunkel?','Na, was meinst du diesmal?'][q%4],3400);sec.querySelector('.qz').scrollIntoView({behavior:RM?'auto':'smooth'})}else end();
});
load();
})();

/* ===== Belichtungsdreieck ===== */
(function(){
var sec=document.querySelector('[data-page="dreieck"]');if(!sec)return;
var F=STOPS.F,TS=STOPS.TS,T=STOPS.T,ISO=STOPS.ISO,REF=EV(8,1/250,100),NS='http://www.w3.org/2000/svg';
function $(id){return document.getElementById(id)}
var poly=$('triPoly'),glow=$('triGlow'),flow=$('triFlow'),parts=[].slice.call($('triParts').children),ring=$('triRing'),evT=$('triEv'),
    tin=$('triIn'),ghosts=[].slice.call(sec.querySelectorAll('.tp-g')),nz=$('triNoise'),nzs=$('isoNoise'),stat=$('triStat'),hud=$('triHud'),
    irisHole=$('irisHole'),irisLines=$('irisLines'),gh=$('ghosts'),cF=$('capF'),cT=$('capT'),cI=$('capI'),
    tvF=$('tvF'),tvT=$('tvT'),tvI=$('tvI'),VX=[].slice.call(sec.querySelectorAll('.tri-v')),
    bkW=$('bkWater'),bkWave=$('bkWave'),bkS=$('bkStream'),bkD=$('bkDrops'),bkG=$('bkG'),bkOut=$('bkOut'),bkClip=$('bkShape'),bkFull=$('bkFull'),bkLive=$('bkLive');
var C={x:200,y:225},DIR=[[0,-1],[-.866,.5],[.866,.5]],cur=[0,0,0],goal=[0,0,0],KN={},t0=0,running=false;
function c01(k){var i=KN[k].get();return k==='f'?1-i/(F.length-1):k==='t'?1-i/(TS.length-1):i/(ISO.length-1)}
function P(j){return[C.x+DIR[j][0]*cur[j],C.y+DIR[j][1]*cur[j]]}
function loop(ts){
  if(!running)return;
  for(var j=0;j<3;j++){var d=goal[j]-cur[j];cur[j]=Math.abs(d)>.2?cur[j]+d*.16:goal[j]}
  var p=[P(0),P(1),P(2)],s=p.map(function(a){return a[0].toFixed(1)+','+a[1].toFixed(1)}).join(' ');
  poly.setAttribute('points',s);glow.setAttribute('points',s);flow.setAttribute('points',s);
  VX.forEach(function(v,j){v.setAttribute('transform','translate('+p[j][0].toFixed(1)+','+p[j][1].toFixed(1)+')')});
  /* Lichtpunkte wandern am Rand entlang */
  var L=[0,0,0],tot=0;for(j=0;j<3;j++){var a=p[j],b=p[(j+1)%3];L[j]=Math.hypot(b[0]-a[0],b[1]-a[1]);tot+=L[j]}
  parts.forEach(function(c,k){var u=(((ts||0)/1000*.11+k/3)%1)*tot,e=0;while(u>L[e]&&e<2){u-=L[e];e++}var a=p[e],b=p[(e+1)%3],r=Math.min(1,u/L[e]);
    c.setAttribute('cx',(a[0]+(b[0]-a[0])*r).toFixed(1));c.setAttribute('cy',(a[1]+(b[1]-a[1])*r).toFixed(1))});
  if(document.hidden){running=false;return}
  requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',function(){if(!document.hidden)vis()});
function start(){if(running)return;running=true;sec.classList.remove('drawn');void sec.offsetWidth;sec.classList.add('drawn');requestAnimationFrame(loop)}
function stop(){running=false}
function vis(){if(window.AJ_PAGE==='dreieck')start();else stop()}
addEventListener('ajroute',vis);
(function(){[nz,nzs].forEach(function(cv){var c=cv.getContext('2d');cv.width=320;cv.height=180;var d=c.createImageData(320,180);for(var i=0;i<d.data.length;i+=4){var v=Math.random()*255|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}c.putImageData(d,0,0)})})();
function fmt(x){return Math.abs(x)<.05?'±0':(x>0?'+':'−')+Math.abs(x).toFixed(1).replace('.',',')}
function update(changed){
  var f=F[KN.f.get()],t=TS[KN.t.get()],iso=ISO[KN.iso.get()],ts=T[KN.t.get()],diff=REF-EV(f,t,iso),ad=Math.abs(diff);
  goal=['f','t','iso'].map(function(k){return 84+70*c01(k)});
  var h=Math.round(Math.max(0,1-ad/3)*120);sec.style.setProperty('--th',h);
  ['f','t','iso'].forEach(function(k){KN[k].glow(h)});
  evT.textContent=fmt(diff);ring.style.strokeDasharray=Math.max(4,100-ad/3*100).toFixed(1)+' 100';
  var st=ad<.4?'Perfekt belichtet':diff>0?(ad>2?'Viel zu hell':'Zu hell'):(ad>2?'Viel zu dunkel':'Zu dunkel');stat.textContent=st;
  tvF.textContent='f/'+f;tvT.textContent=ts;tvI.textContent=iso;
  hud.innerHTML='<span>f/'+f+'</span><span>'+ts+(t>=1?' s':'')+'</span><span>ISO '+iso+'</span>';
  if(changed!=null){var v=VX[changed];v.classList.remove('pop');void v.offsetWidth;v.classList.add('pop')}
  /* Foto */
  tin.style.filter='brightness('+Math.max(.05,Math.min(4.5,Math.pow(2,diff*.6))).toFixed(3)+')'+(diff>1.5?' contrast('+(1-Math.min(.35,(diff-1.5)*.12)).toFixed(2)+')':'');
  var blur=t>1/250?Math.min(26,(Math.log(t*250)/Math.LN2)*3.4):0;
  ghosts.forEach(function(g,j){g.style.opacity=blur>0?(.32-j*.05).toFixed(2):'0';g.style.transform='translateX('+((j+1)*blur/4).toFixed(1)+'px)'});
  var no=Math.min(.6,Math.max(0,(Math.log(iso/100)/Math.LN2-.5)*.1));nz.style.opacity=no.toFixed(2);nzs.style.opacity=(no*1.4+.03).toFixed(2);
  /* Blende */
  var open=1-KN.f.get()/(F.length-1),r=6+40*open,rot=open*40,hp=[],ln='';
  for(var j=0;j<6;j++){var a=(rot+j*60)*Math.PI/180,x=60+Math.cos(a)*r,y=60+Math.sin(a)*r;hp.push(x.toFixed(1)+','+y.toFixed(1));var a2=a+Math.PI/2;ln+='M'+x.toFixed(1)+' '+y.toFixed(1)+'L'+(x+Math.cos(a2)*60).toFixed(1)+' '+(y+Math.sin(a2)*60).toFixed(1)}
  irisHole.setAttribute('points',hp.join(' '));irisLines.setAttribute('d',ln);
  cF.textContent='f/'+f+' → '+(f<=2.8?'großes Loch: viel Licht, Hintergrund unscharf':f<=8?'mittleres Loch: ausgewogen':'kleines Loch: wenig Licht, alles scharf');
  /* Zeit */
  var n=t>=1/15?10:t>=1/60?7:t>=1/250?4:1,sp=t>=1/15?14:t>=1/60?10:6;gh.innerHTML='';
  for(j=n-1;j>=0;j--){var c=document.createElementNS(NS,'circle');c.setAttribute('cx',160-j*sp);c.setAttribute('cy',66);c.setAttribute('r',18);c.setAttribute('opacity',(j===0?1:.45*(1-j/n)).toFixed(2));gh.appendChild(c)}
  cT.textContent=ts+(t>=1?' Sekunden':' Sekunde')+' → '+(t<=1/500?'eingefroren, gestochen scharf':t<=1/60?'aus der Hand scharf':t<1?'Bewegung verwischt':'nur mit Stativ');
  cI.textContent='ISO '+iso+' → '+(iso<=200?'sauber, kein Rauschen':iso<=1600?'ein bisschen Korn':'deutlich körnig');
  /* Eimer */
  var lvl=Math.max(.04,Math.min(1.08,.82*Math.pow(2,diff*.5))),s=1-KN.iso.get()/(ISO.length-1)*.42,
      w=100*s,x0=80-w/2,x1=80+w/2,top=160-100*s,ins=10*s,full=160-(160-top)*.82;
  var shape='M'+x0.toFixed(1)+' '+top.toFixed(1)+'H'+x1.toFixed(1)+'L'+(x1-ins).toFixed(1)+' 160H'+(x0+ins).toFixed(1)+'Z';
  bkOut.setAttribute('d',shape);bkClip.setAttribute('d',shape);
  bkFull.setAttribute('d','M'+(x0+2).toFixed(1)+' '+full.toFixed(1)+'H'+(x1-2).toFixed(1));
  var wy=160-(160-top)*Math.min(1,lvl);bkW.setAttribute('y',wy.toFixed(1));bkW.setAttribute('height',(160-wy+2).toFixed(1));
  var wv='M-40 '+(wy+1);for(var q=-40;q<200;q+=20)wv+=' q5 -4 10 0 t10 0';bkWave.setAttribute('d',wv+' V'+(wy+6)+' H-40Z');
  var sw=2+9*open;bkS.setAttribute('width',sw.toFixed(1));bkS.setAttribute('x',(80-sw/2).toFixed(1));bkS.setAttribute('height',(wy-30).toFixed(1));
  bkD.classList.toggle('on',diff>.4);
  bkLive.textContent=ad<.4?'Genau voll: perfekt belichtet.':diff>0?'Läuft über: Das Foto ist zu hell.':'Noch nicht voll: Das Foto ist zu dunkel.';
}
[].forEach.call(sec.querySelectorAll('.tri-c'),function(c){c.addEventListener('click',function(){
  var v=JSON.parse(c.dataset.v);KN.f.set(F.indexOf(v[0]));KN.t.set(T.indexOf(v[1]));KN.iso.set(ISO.indexOf(v[2]));tick(true);update();
  [].forEach.call(sec.querySelectorAll('.tri-c'),function(b){b.classList.toggle('on',b===c)});
})});
['f','t','iso'].forEach(function(k,j){
  KN[k]=makeKnob(sec.querySelector('.knob[data-k="'+k+'"]'),k,k==='f'?15:k==='t'?13:0,function(){[].forEach.call(sec.querySelectorAll('.tri-c'),function(b){b.classList.remove('on')});update(j)});
});
update();cur=goal.slice();vis();
})();

/* ===== Astro: Schwarzes Loch mit Akkretionsscheibe ===== */
(function(){
var sec=document.querySelector('[data-page="astro"]'),cv=document.getElementById('astroSky');if(!sec||!cv)return;
var RG=[],c=cv.getContext('2d'),W=0,H=0,dpr=1,on=false,t0=0,mx=0,my=0,tmx=0,tmy=0,ST=[],DK=[],neb=null,R=0;
/* Titel in Buchstaben zerlegen */
(function(){var h=document.getElementById('axTitle'),s=h.textContent,o='';for(var i=0;i<s.length;i++)o+='<span style="animation-delay:'+(.35+i*.07).toFixed(2)+'s">'+s[i]+'</span>';h.innerHTML=o;h.setAttribute('aria-label',s)})();
document.getElementById('axDown').addEventListener('click',function(e){e.preventDefault();document.getElementById('axLab').scrollIntoView({behavior:RM?'auto':'smooth'})});
function size(){
  var mob=innerWidth<700;dpr=Math.min(mob?1.5:1.75,window.devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);c.setTransform(dpr,0,0,dpr,0,0);
  R=Math.min(W,H)*(mob?.15:.105);
  ST=[];var n=Math.round(W*H/(mob?1700:1300));for(var i=0;i<n;i++)ST.push({x:(Math.random()-.5)*2,y:(Math.random()-.5)*2,z:Math.random(),s:Math.random()*.8+.2,tw:Math.random()*6.28,col:Math.random()<.12?'255,214,160':Math.random()<.2?'180,205,255':'255,255,255'});
  RG=[];var NR=mob?40:60;for(var q=0;q<NR;q++){var u=q/(NR-1);RG.push({u:u,d1:30+Math.random()*90,d2:2+Math.random()*9,sp:(.9/Math.pow(1.5+u*3.2,1.5))*(60+Math.random()*20),w:.03+Math.random()*.045})}
  DK=[];var m=mob?500:900;for(i=0;i<m;i++){var u=Math.pow(Math.random(),1.6),r=R*(1.55+u*3.3);DK.push({r:r,a:Math.random()*6.283,w:.9/Math.pow(r/R,1.5),s:Math.random()*1.3+.5,b:Math.random()})}
  /* Nebel einmal vorzeichnen */
  neb=document.createElement('canvas');neb.width=Math.round(W*dpr);neb.height=Math.round(H*dpr);var n2=neb.getContext('2d');n2.scale(dpr,dpr);
  [[.18,.25,.55,'60,90,180',.13],[.85,.7,.5,'150,70,40',.12],[.7,.15,.4,'90,60,150',.1],[.3,.85,.45,'40,80,140',.1]].forEach(function(q){var g=n2.createRadialGradient(W*q[0],H*q[1],0,W*q[0],H*q[1],Math.max(W,H)*q[2]);g.addColorStop(0,'rgba('+q[3]+','+q[4]+')');g.addColorStop(1,'rgba('+q[3]+',0)');n2.fillStyle=g;n2.fillRect(0,0,W,H)});
}
function diskCol(k,al){/* k: 0 innen heiß … 1 außen */
  var r=255,g=Math.round(235-k*150),b=Math.round(200-k*190);return 'rgba('+r+','+g+','+Math.max(0,b)+','+al.toFixed(3)+')'}
function rings(cx,cy,Rr,tilt,t,e,part){
  for(var q=0;q<RG.length;q++){var g=RG[q],u=g.u,r=Rr*(1.5+u*3.2),a=(.045+.2*Math.pow(1-u,1.6))*e;
    var gr=c.createLinearGradient(cx-r,0,cx+r,0),col='255,'+Math.round(228-u*130)+','+Math.round(190-u*170);
    gr.addColorStop(0,'rgba('+col+','+(a*.35).toFixed(3)+')');gr.addColorStop(.5,'rgba('+col+','+(a*.8).toFixed(3)+')');gr.addColorStop(1,'rgba('+col+','+a.toFixed(3)+')');
    c.strokeStyle=gr;c.lineCap='round';c.lineWidth=Rr*g.w;c.setLineDash([g.d1*Rr/40,g.d2*Rr/40]);c.lineDashOffset=-t*g.sp*Rr/40;c.beginPath();
    if(part==='back')c.ellipse(cx,cy,r,r*tilt,0,Math.PI,2*Math.PI);
    else if(part==='front')c.ellipse(cx,cy,r,r*tilt,0,0,Math.PI);
    else{var rl=Rr*1.1+(r-Rr*1.5)*.36;c.strokeStyle=gr;if(part==='top'){c.lineWidth=Rr*g.w*.8;c.ellipse(cx,cy,rl,rl*.96,0,Math.PI,2*Math.PI)}else{c.globalAlpha=.35;c.lineWidth=Rr*g.w*.6;c.ellipse(cx,cy,rl*.97,rl*.9,0,0,Math.PI)}}
    c.stroke();c.globalAlpha=1}
  c.setLineDash([]);c.lineCap='butt';
}
function frame(ts){
  if(!on)return;if(!t0)t0=ts;var t=(ts-t0)/1000,intro=Math.min(1,t/3.2),e=1-Math.pow(1-intro,3);
  mx+=(tmx-mx)*.04;my+=(tmy-my)*.04;
  var cx=W/2+mx*18,cy=H*(W<700?.36:.4)+my*12,sc=.7+.3*e,Rr=R*sc,tilt=.16+my*.03;
  c.globalCompositeOperation='source-over';c.fillStyle='#010103';c.fillRect(0,0,W,H);
  c.globalAlpha=.9*e+.1;c.drawImage(neb,0,0,W,H);c.globalAlpha=1;
  /* Sterne: langsamer Flug nach vorne */
  c.globalCompositeOperation='lighter';
  for(var i=0;i<ST.length;i++){var s=ST[i];s.z-=.0009+(1-e)*.006;if(s.z<=.02){s.z=1;s.x=(Math.random()-.5)*2;s.y=(Math.random()-.5)*2}
    var p=1/s.z,x=W/2+s.x*W*.5*p*.35-mx*8*(1-s.z),y=H/2+s.y*H*.5*p*.35-my*6*(1-s.z);if(x<-5||x>W+5||y<-5||y>H+5)continue;
    var dx=x-cx,dy=y-cy,d=Math.sqrt(dx*dx+dy*dy);if(d<Rr*1.05)continue;
    var lens=Rr*Rr*1.6/d;x+=dx/d*lens*.35;y+=dy/d*lens*.35;/* leichte Lichtkrümmung */
    var al=Math.min(1,(1-s.z)*1.4)*(.55+.45*Math.sin(t*2*s.s+s.tw)),sz=Math.max(.5,(1-s.z)*1.9*s.s);
    c.fillStyle='rgba('+s.col+','+al.toFixed(3)+')';c.fillRect(x,y,sz,sz)}
  /* Glühen hinter dem Loch */
  var g=c.createRadialGradient(cx,cy,Rr*.9,cx,cy,Rr*6);g.addColorStop(0,'rgba(255,170,80,.28)');g.addColorStop(.35,'rgba(255,120,40,.08)');g.addColorStop(1,'rgba(255,100,30,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
  /* Scheibe: hintere Hälfte und gekrümmtes Bild oben/unten */
  var rot=t*.9;rings(cx,cy,Rr,tilt,t,e,'back');rings(cx,cy,Rr,tilt,t,e,'top');rings(cx,cy,Rr,tilt,t,e,'bottom');
  for(i=0;i<DK.length;i++){var d=DK[i],a=d.a+rot*d.w*1.8,r=d.r*sc,k=(d.r/R-1.55)/3.3,ca=Math.cos(a),sa=Math.sin(a);
    var dop=.55+.45*ca;/* Doppler: eine Seite heller */
    var al=(.18+.55*(1-k))*dop*(.6+.4*d.b)*e;
    if(sa<0){c.fillStyle=diskCol(k,al);c.fillRect(cx+r*ca,cy+r*sa*tilt,d.s,d.s*.8)}
    var rl=Rr*1.08+(r-Rr*1.55)*.42;/* Lichtkrümmung: Bild der Scheibe über und unter dem Loch */
    if(sa<0){c.fillStyle=diskCol(k,al*.75);c.fillRect(cx+rl*ca*.98,cy-rl*Math.abs(sa)*.98-Rr*.02,d.s,d.s)}
    else{c.fillStyle=diskCol(k,al*.28);c.fillRect(cx+rl*ca*.98,cy+rl*sa*.9,d.s*.8,d.s*.8)}
  }
  /* Ereignishorizont */
  c.globalCompositeOperation='source-over';
  var sh=c.createRadialGradient(cx,cy,Rr*.75,cx,cy,Rr*1.12);sh.addColorStop(0,'#000');sh.addColorStop(.82,'#000');sh.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=sh;c.beginPath();c.arc(cx,cy,Rr*1.12,0,6.283);c.fill();
  c.globalCompositeOperation='lighter';
  c.lineWidth=Math.max(1,Rr*.018);c.strokeStyle='rgba(255,220,170,'+(.4*e).toFixed(3)+')';c.shadowColor='rgba(255,180,90,.9)';c.shadowBlur=Rr*.35;
  c.beginPath();c.arc(cx,cy,Rr*1.02,0,6.283);c.stroke();c.shadowBlur=0;
  /* Scheibe: vordere Hälfte vor dem Loch */
  rings(cx,cy,Rr,tilt,t,e,'front');
  for(i=0;i<DK.length;i++){var d2=DK[i],a2=d2.a+rot*d2.w*1.8,sa2=Math.sin(a2);if(sa2<0)continue;var r2=d2.r*sc,k2=(d2.r/R-1.55)/3.3,ca2=Math.cos(a2),dop2=.55+.45*ca2;
    c.fillStyle=diskCol(k2,(.22+.6*(1-k2))*dop2*(.6+.4*d2.b)*e);c.fillRect(cx+r2*ca2,cy+r2*sa2*tilt,d2.s,d2.s*.8)}
  /* heller Kern der Scheibe als Band */
  var bd=c.createLinearGradient(cx-Rr*5,cy,cx+Rr*5,cy);bd.addColorStop(0,'rgba(255,140,50,0)');bd.addColorStop(.3,'rgba(255,190,110,.10)');bd.addColorStop(.5,'rgba(255,235,200,.16)');bd.addColorStop(.7,'rgba(255,190,110,.10)');bd.addColorStop(1,'rgba(255,140,50,0)');
  c.globalCompositeOperation='source-over';
  if(!RM){if(bhVis&&!document.hidden)requestAnimationFrame(frame);else bhPaused=true}
}
var bhVis=true,bhPaused=false;function bhResume(){if(bhPaused&&on&&bhVis&&!document.hidden){bhPaused=false;requestAnimationFrame(frame)}}
if('IntersectionObserver' in window){new IntersectionObserver(function(e){bhVis=e[0].isIntersecting;bhResume()}).observe(cv)}
document.addEventListener('visibilitychange',bhResume);
addEventListener('pointermove',function(e){if(!on)return;tmx=(e.clientX/innerWidth-.5)*2;tmy=(e.clientY/innerHeight-.5)*2});
var sig=document.getElementById('axSig'),sigT=null;
function vis(){var v=window.AJ_PAGE==='astro';
  if(v&&!on){on=true;bhPaused=false;t0=0;sec.classList.remove('ax-go');void sec.offsetWidth;sec.classList.add('ax-go');requestAnimationFrame(function(){size();requestAnimationFrame(frame)});
    var w=['empfangen','4,2 Lichtjahre','Milchstraße','empfangen'],k=0;clearInterval(sigT);sigT=setInterval(function(){sig.textContent=w[k++%w.length]},2600)}
  else if(!v){on=false;clearInterval(sigT)}}
addEventListener('resize',function(){if(on)size()});addEventListener('ajroute',vis);vis();
})();

/* ===== Astro-Labor ===== */
(function(){
var sec=document.querySelector('[data-page="astro"]'),root=document.getElementById('axLab');if(!sec||!root)return;
function $(id){return document.getElementById(id)}
var IDLE=42;
/* ===== Stacking mit echten Stacks ===== */
var SETS=[
 {t:8,cam:'Sony α7R II · Sony FE 20 mm F1.8 G · f/2 · 8 s · ISO 3200',steps:[
  {img:'/bilder/astro/p2-einzel.jpg',k:'Einzelbild',n:1,p:'Kamera'},
  {img:'/bilder/astro/p2-stack.jpg',k:'Gestackt',n:15,p:'Starry Sky Stacker'},
  {img:'/bilder/astro/p2-final.jpg',k:'Bearbeitet',n:15,p:'Luminar'}]},
 {t:15,cam:'Sony α6000 · '+L('Manuelles Objektiv')+' · 15 s · ISO 2500',steps:[
  {img:'/bilder/astro/p3-einzel.jpg',k:'Einzelbild',n:1,p:'Kamera'},
  {img:'/bilder/astro/p3-stack.jpg',k:'Gestackt',n:8,p:'Starry Sky Stacker'}]}
];
var swapTok=0,SI=0,A=$('lsA'),B=$('lsB'),lsv=$('lsView'),started=false,front=A,back=B;
function fmtT(tt){return tt<60?tt+' s':Math.floor(tt/60)+' min'+(tt%60?' '+tt%60+' s':'')}
function num(x){return (Math.round(x*10)/10).toFixed(1).replace('.',LANG==='en'?'.':',')}
function pre(set){set.steps.forEach(function(st){var i=new Image();i.src=st.img})}
function show(j,first){
  var set=SETS[SI],st=set.steps[j],u=st.img;
  if(first){swapTok++;A.src=u;A.style.opacity=1;B.style.opacity=0;front=A;back=B}
  else if(front.getAttribute('src')!==u){var el=back,tok=++swapTok;el.onload=function(){if(tok!==swapTok||el!==back)return;el.onload=null;el.style.opacity=1;front.style.opacity=0;back=front;front=el};el.src=u;if(el.complete&&el.naturalWidth)el.onload()}
  A.alt=B.alt=L(st.k);
  $('lsBadge').textContent=L(st.k);
  $('lsN').textContent=st.n;$('lsT').textContent=fmtT(st.n*set.t);$('lsR').textContent=Math.round(100/Math.sqrt(st.n))+' %';$('lsQ').textContent=L(st.p);
  [].forEach.call($('lsThumbs').children,function(b,i){b.setAttribute('aria-pressed',i===j?'true':'false')});
}
function build(){
  var set=SETS[SI],th=$('lsThumbs');th.innerHTML='';
  set.steps.forEach(function(st,j){var b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed','false');
    b.innerHTML='<img src="'+st.img+'" alt="" loading="lazy" decoding="async"><b>'+L(st.k)+'</b><span>'+st.n+'×</span>';
    b.addEventListener('click',function(){show(j)});th.appendChild(b)});
  $('lsCam').textContent=set.cam;lsv.classList.toggle('port',SI===1);show(0,true);if(started)pre(set);
}
build();
[].forEach.call(root.querySelectorAll('.st-tog button'),function(b){b.addEventListener('click',function(){
  SI=+b.dataset.set;[].forEach.call(root.querySelectorAll('.st-tog button'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});build()})});
$('lsZoom').addEventListener('click',function(){var on=!lsv.classList.contains('zoom');lsv.classList.toggle('zoom',on);this.setAttribute('aria-pressed',on?'true':'false')});
var DPR=Math.min(2,window.devicePixelRatio||1);


(function(){var v=document.getElementById('lmVid'),b=document.getElementById('lmPlay');if(!v)return;var user=false;
 function upd(){b.textContent=L(v.paused?'Abspielen':'Pause')}
 b.addEventListener('click',function(){user=true;if(v.paused){v.play()}else{v.pause()}});v.addEventListener('play',upd);v.addEventListener('pause',upd);
 if('IntersectionObserver' in window&&!RM){new IntersectionObserver(function(e){if(user)return;if(e[0].isIntersecting){v.preload='auto';var p=v.play();if(p&&p.catch)p.catch(function(){upd()})}else v.pause()},{threshold:.35}).observe(v)}else upd();upd();
})();

(function(){var tl=[].slice.call(document.querySelectorAll('.ax-tile'));if(!tl.length)return;
 function open(k,scroll){tl.forEach(function(t){var on=t.dataset.p===k;t.setAttribute('aria-expanded',on?'true':'false');var p=document.getElementById('axp-'+t.dataset.p);if(p)p.hidden=!on});
   if(k){var p=document.getElementById('axp-'+k);setTimeout(function(){dispatchEvent(new Event('resize'))},40);if(scroll&&p)p.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}
   var v=document.getElementById('lmVid');if(v&&k!=='lum')try{v.pause()}catch(_){}}
 tl.forEach(function(t){t.addEventListener('click',function(){var on=t.getAttribute('aria-expanded')==='true';open(on?null:t.dataset.p,!on);if(typeof tick==='function')tick(true)})});
 [].forEach.call(document.querySelectorAll('.ax-close'),function(b){b.addEventListener('click',function(){var w=document.querySelector('.ax-tiles-w');open(null);if(w)w.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})})});
})();
/* ===== Signal addiert sich ===== */
var SIG=[].map.call(root.querySelectorAll('.sig-p canvas'),function(c){return{c:c,x:c.getContext('2d'),n:+c.dataset.n,acc:null,k:0}});
var GW=96,GH=72,SKY=null;
function mkSky(){SKY=new Float32Array(GW*GH);var rnd=function(a){return Math.random()*a};
  for(var y=0;y<GH;y++)for(var x=0;x<GW;x++){var u=x/GW-.5,v=y/GH-.5,band=Math.exp(-Math.pow((v+u*.5)*4.2,2))*.55*(0.7+0.3*Math.sin(u*14+v*9)*Math.sin(u*5-v*11));SKY[y*GW+x]=.05+band}
  for(var s=0;s<70;s++){var sx=rnd(GW)|0,sy=rnd(GH)|0,b=Math.pow(Math.random(),3)*5+.6;SKY[sy*GW+sx]+=b;if(b>2){[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(o){var i=(sy+o[1])*GW+sx+o[0];if(i>=0&&i<SKY.length)SKY[i]+=b*.22})}}
}
function pois(l){if(l>30)return Math.max(0,l+Math.sqrt(l)*(Math.random()+Math.random()+Math.random()-1.5)*2);var L2=Math.exp(-l),k=0,p=1;do{k++;p*=Math.random()}while(p>L2);return k-1}
function sigFrame(o){
  if(!o.acc)o.acc=new Float32Array(GW*GH);
  var EXP=2.2;for(var i=0;i<o.acc.length;i++){o.acc[i]+=pois(SKY[i]*EXP)+((Math.random()+Math.random()+Math.random()-1.5)*2.4)}
  o.k++;
}
function sigDraw(o){
  var c=o.c,w=GW,h=GH;if(c.width!==w){c.width=w;c.height=h}
  var d=o.x.createImageData(w,h),a=d.data,k=Math.max(1,o.k);
  for(var i=0,j=0;i<o.acc.length;i++,j+=4){var v=o.acc[i]/k/2.2;var t=Math.max(0,Math.min(1,v/2.2));t=Math.sqrt(t);a[j]=255*Math.min(1,t*1.05);a[j+1]=235*t;a[j+2]=200*t+20*t;a[j+3]=255}
  o.x.putImageData(d,0,0);
}
var sigRun=false,sigT=0;
function sigLoop(ts){
  if(!sigRun)return;
  if(ts-sigT>110){sigT=ts;SIG.forEach(function(o){if(o.k>=o.n){o.acc=null;o.k=0}
    if(o.n===1){o.acc=null;o.k=0;sigFrame(o)}else{for(var r=0;r<Math.max(1,o.n/8);r++)if(o.k<o.n)sigFrame(o)}sigDraw(o)})}
  requestAnimationFrame(sigLoop);
}
/* Diagramm */
var ch=$('sigChart'),chx=ch.getContext('2d'),chP=0;
function chart(p){
  var r=ch.getBoundingClientRect();if(!r.width)return;var W=Math.round(r.width*DPR),H=Math.round(r.height*DPR);if(ch.width!==W){ch.width=W;ch.height=H}
  chx.clearRect(0,0,W,H);var pad=30*DPR,x0=pad,y0=H-pad*.8,xw=W-pad*1.6,yh=H-pad*1.4,NX=16;
  chx.strokeStyle='rgba(242,181,68,.15)';chx.lineWidth=1;chx.font=(10*DPR)+'px ui-monospace,Menlo,monospace';chx.fillStyle='rgba(244,236,220,.5)';
  for(var n=1;n<=NX;n+=(n<4?1:4)){var X=x0+(n-1)/(NX-1)*xw;chx.beginPath();chx.moveTo(X,y0);chx.lineTo(X,y0-yh);chx.stroke();chx.fillText(n,X-3*DPR,y0+14*DPR)}
  function line(fn,col,glow){chx.beginPath();for(var i=0;i<=200*p;i++){var n=1+i/200*(NX-1),X=x0+(n-1)/(NX-1)*xw,Y=y0-fn(n)/NX*yh;i?chx.lineTo(X,Y):chx.moveTo(X,Y)}chx.strokeStyle=col;chx.lineWidth=2.5*DPR;chx.shadowColor=col;chx.shadowBlur=glow*DPR;chx.stroke();chx.shadowBlur=0}
  line(function(n){return n},'#f2b544',12);line(function(n){return Math.sqrt(n)},'#ff7b6b',10);
}
function chartIn(){if(chP>=1)return;var t0=null;function f(ts){if(t0===null)t0=ts;chP=Math.min(1,(ts-t0)/1800);chart(chP);if(chP<1)requestAnimationFrame(f)}requestAnimationFrame(f)}

/* ===== Photonen und Wellenlängen ===== */
var pc=$('phoCv'),px=pc.getContext('2d'),pin=$('phoIn'),LAM=656,phT=0,phRun=false,PH=[];
var LINES=[{l:410,n:'H-delta'},{l:486,n:'H-beta'},{l:501,n:'O III'},{l:589,n:'Natrium'},{l:656,n:'H-alpha'},{l:672,n:'S II'}];
var NAMES={410:'Wasserstoff · violett',486:'Wasserstoff-beta · blau',501:'Sauerstoff O III · türkis',589:'Natrium · Straßenlaternen',656:'Wasserstoff-alpha · rote Nebel',672:'Schwefel S II · tiefrot'};
(function(){var mk=$('phoMarks');LINES.forEach(function(o){var b=document.createElement('button');b.type='button';b.style.left=((o.l-380)/370*100)+'%';b.innerHTML=o.n+'<span>'+o.l+' nm</span>';b.addEventListener('click',function(){pin.value=o.l;setL(o.l)});mk.appendChild(b)})})();
function wl2rgb(l){var r=0,g=0,b=0;if(l<440){r=-(l-440)/60;b=1}else if(l<490){g=(l-440)/50;b=1}else if(l<510){g=1;b=-(l-510)/20}else if(l<580){r=(l-510)/70;g=1}else if(l<645){r=1;g=-(l-645)/65}else{r=1}
  var f=l<420?.3+.7*(l-380)/40:l>700?.3+.7*(750-l)/50:1;return[Math.round(255*Math.pow(r*f,.8)),Math.round(255*Math.pow(g*f,.8)),Math.round(255*Math.pow(b*f,.8))]}
function setL(l){LAM=+l;var e=1239.84/LAM;$('phoNm').textContent=LAM+' nm';$('phoEv').textContent=num2(e)+' '+L('eV pro Photon');
  var near=null;LINES.forEach(function(o){if(Math.abs(o.l-LAM)<=4)near=o});$('phoName').textContent=near?L(NAMES[near.l]):'';
  if(!phRun)phDraw(0)}
function num2(x){return x.toFixed(2).replace('.',LANG==='en'?'.':',')}
pin.addEventListener('input',function(){setL(pin.value)});
function phDraw(t){
  var r=pc.getBoundingClientRect();if(!r.width)return;var W=Math.round(r.width*DPR),H=Math.round(r.height*DPR);if(pc.width!==W){pc.width=W;pc.height=H}
  var c=wl2rgb(LAM),col='rgb('+c.join(',')+')';
  px.clearRect(0,0,W,H);
  /* Sensor rechts */
  var cell=Math.max(10,Math.round(H/16)),sx=W-cell*6-20*DPR;
  for(var ry=0;ry<8;ry++)for(var rx=0;rx<5;rx++){var yy=H*.5-cell*4+ry*cell,xx=sx+cell*.5+rx*cell;var bay=(ry%2===0)?(rx%2===0?[255,70,50]:[70,255,110]):(rx%2===0?[70,255,110]:[80,120,255]);
    px.fillStyle='rgba('+bay.join(',')+',.16)';px.fillRect(xx+1,yy+1,cell-2,cell-2)}
  px.strokeStyle='rgba(242,181,68,.5)';px.strokeRect(sx+cell*.5-3,H*.5-cell*4-3,cell*5+6,cell*8+6);
  /* Welle: Wellenlänge maßstäblich gestreckt */
  var lamPx=(LAM/700)*W*.16,amp=H*.16,cy=H*.5,k=2*Math.PI/lamPx,ph=t*.004*(700/LAM)*3;
  px.beginPath();for(var x=0;x<sx;x+=2){var y=cy+Math.sin(x*k-ph)*amp*Math.min(1,x/(W*.12));x?px.lineTo(x,y):px.moveTo(x,y)}
  px.strokeStyle=col;px.lineWidth=2.2*DPR;px.shadowColor=col;px.shadowBlur=18*DPR;px.stroke();px.shadowBlur=0;
  /* Photonen als Wellenpakete */
  if(Math.random()<.05&&PH.length<7)PH.push({x:0,y:cy+(Math.random()-.5)*cell*7});
  for(var i=PH.length-1;i>=0;i--){var p=PH[i];p.x+=W*.006;if(p.x>sx){p.hit=(p.hit||0)+1;var hy=Math.max(H*.5-cell*3.5,Math.min(H*.5+cell*3.5,p.y));px.fillStyle='rgba('+c.join(',')+','+(1-p.hit/14)+')';px.shadowColor='rgb('+c.join(',')+')';px.shadowBlur=20*DPR;px.beginPath();px.arc(sx+cell*(1+((p.y*7|0)%5)),hy,cell*.32,0,7);px.fill();px.shadowBlur=0;if(p.hit>14)PH.splice(i,1);continue}
    px.beginPath();for(var d=-lamPx;d<=lamPx;d+=2){var yv=p.y+Math.sin((p.x+d)*k-ph)*amp*.35*Math.exp(-d*d/(lamPx*lamPx*.25));d===-lamPx?px.moveTo(p.x+d,yv):px.lineTo(p.x+d,yv)}
    px.strokeStyle='rgba(255,255,255,.55)';px.lineWidth=1.2*DPR;px.stroke();px.fillStyle='#fff';px.shadowColor='#fff';px.shadowBlur=10*DPR;px.beginPath();px.arc(p.x,p.y,2.4*DPR,0,7);px.fill();px.shadowBlur=0}
  /* Maßstab */
  px.fillStyle='rgba(244,236,220,.6)';px.font=(10*DPR)+'px ui-monospace,Menlo,monospace';px.fillText('λ = '+LAM+' nm',20*DPR,H-18*DPR);
  px.strokeStyle='rgba(244,236,220,.5)';px.lineWidth=1;px.beginPath();px.moveTo(20*DPR+90*DPR,H-22*DPR);px.lineTo(20*DPR+90*DPR+lamPx,H-22*DPR);px.stroke();
}
function phLoop(ts){if(!phRun)return;phT=ts;phDraw(RM?0:ts);requestAnimationFrame(phLoop)}
setL(656);

/* Start/Stop je nach Sichtbarkeit */
function watch(el,on,off){if(!('IntersectionObserver' in window)){on();return}new IntersectionObserver(function(e){e[0].isIntersecting&&!sec.hidden?on():off&&off()},{rootMargin:'200px'}).observe(el)}
watch($('lsView'),function(){if(!started){started=true;pre(SETS[SI]);pre(SETS[1-SI])}});
watch(root.querySelector('.sgn'),function(){if(!SKY)mkSky();if(!sigRun){sigRun=true;requestAnimationFrame(sigLoop)}chartIn()},function(){sigRun=false});
watch(root.querySelector('.pho-view'),function(){if(!phRun){phRun=true;requestAnimationFrame(phLoop)}},function(){phRun=false});
function vis(){if(window.AJ_PAGE==='astro'){setTimeout(function(){chart(chP)},60)}}
addEventListener('ajroute',vis);vis();
})();

/* ===== Astro-Kino ===== */
(function(){
var box=document.getElementById('cine');if(!box)return;
function $(id){return document.getElementById(id)}
var P=[
 [{src:'/bilder/astro/p1-einzel.jpg',n:'01',t:'Eine von zehn',p:'Jede Aufnahme zeigt nur einen Ausschnitt des Himmels. Im Hochformat, Stück für Stück nebeneinander.',d:'Sony α7R II · 20 mm · f/2 · 8 s · ISO 3200'},
  {src:'/bilder/astro/pano-vorher.jpg',wide:1,n:'02',t:'Zusammengesetzt',p:'Zehn Aufnahmen werden zu einem Panorama verbunden. Der ganze Bogen der Milchstraße wird sichtbar, aber noch flach und farblos.',d:'10 Aufnahmen · Panorama'},
  {src:'/bilder/astro/pano-nachher.jpg',wide:1,n:'03',t:'Der Bogen',p:'Bearbeitet in Luminar: Kontrast, Farben und Tiefe holen den Sternenbogen über den Bäumen heraus.',d:'Bearbeitet in Luminar'}],
 [{src:'/bilder/astro/p2-einzel.jpg',n:'01',t:'Ein Einzelbild',p:'Acht Sekunden Licht. Die Milchstraße ist da, aber das Bild rauscht und wirkt flau.',d:'Sony α7R II · 20 mm · f/2 · 8 s · ISO 3200'},
  {src:'/bilder/astro/p2-stack.jpg',n:'02',t:'15 Aufnahmen gestackt',p:'Starry Sky Stacker richtet die Sterne aus und legt 15 Aufnahmen übereinander. Das Rauschen verschwindet, Details kommen zum Vorschein.',d:'15 × 8 s = 2 min Licht · Starry Sky Stacker'},
  {src:'/bilder/astro/p2-final.jpg',n:'03',t:'Das Zentrum',p:'Bearbeitet in Luminar: Staubwolken, Sternenfarben und das helle Zentrum der Milchstraße.',d:'Bearbeitet in Luminar'}],
 [{src:'/bilder/astro/p3-einzel.jpg',n:'01',t:'Ein Einzelbild',p:'Fünfzehn Sekunden über dem See. Viel Sternenlicht, aber auch viel Rauschen.',d:'Sony α6000 · 15 s · ISO 2500'},
  {src:'/bilder/astro/p3-stack.jpg',n:'02',t:'8 Aufnahmen gestackt',p:'Acht Aufnahmen übereinandergelegt: Die Milchstraße steht klar über den Bergen, das Bild ist sauber.',d:'8 × 15 s = 2 min Licht · Starry Sky Stacker'}]
];
var stage=$('cineStage'),cap=$('cineCap'),prog=$('cineProg'),hud=$('cineHud'),rec=$('cineRec'),tabs=[].slice.call(box.querySelectorAll('.cine-tabs button'));
var p=0,i=0,DUR=6500,t0=0,elapsed=0,playing=false,visible=false,hover=false,raf=null;
function build(){
  stage.innerHTML='';prog.innerHTML='';
  P[p].forEach(function(s,k){
    var d=document.createElement('div');d.className='cine-slide'+(s.wide?' wide':'');
    d.innerHTML='<img class="bg" src="'+s.src+'" alt="" aria-hidden="true" loading="lazy"><img class="fg" src="'+s.src+'" alt="'+L(s.t)+'" loading="lazy">';stage.appendChild(d);
    var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',L('Kapitel')+' '+(k+1));b.innerHTML='<i></i>';b.addEventListener('click',function(){show(k,true)});prog.appendChild(b);
  });
  hud.textContent=L('Präsentation')+' 0'+(p+1)+' / 03';
  tabs.forEach(function(b,k){b.setAttribute('aria-selected',k===p?'true':'false')});
  i=-1;show(0);
}
function show(k,user){
  var sl=stage.children,n=P[p].length;k=(k+n)%n;
  [].forEach.call(sl,function(s,j){s.classList.toggle('on',j===k)});
  var s=P[p][k];cap.classList.remove('in');
  setTimeout(function(){cap.innerHTML='<span class="n">'+s.n+' / 0'+n+'</span><h4>'+L(s.t)+'</h4><p>'+L(s.p)+'</p><span class="d">'+L(s.d)+'</span>';void cap.offsetWidth;cap.classList.add('in')},user?120:380);
  i=k;elapsed=0;t0=performance.now();paint();if(user)tick(true);
}
function paint(){[].forEach.call(prog.children,function(b,j){b.firstChild.style.setProperty('--p',j<i?1:j>i?0:Math.min(1,elapsed/DUR))})}
function loop(now){
  raf=null;if(!(visible&&!hover&&playing))return;
  elapsed+=now-t0;t0=now;paint();
  if(elapsed>=DUR){var n=P[p].length;if(i<n-1)show(i+1);else{p=(p+1)%P.length;build()}}
  raf=requestAnimationFrame(loop);
}
function run(){box.classList.toggle('paused',!(visible&&!hover&&playing));rec.textContent=L(visible&&!hover&&playing?'Wiedergabe':'Pause');if(visible&&!hover&&playing&&!raf){t0=performance.now();raf=requestAnimationFrame(loop)}}
tabs.forEach(function(b,k){b.addEventListener('click',function(){p=k;build();tick(true)})});
$('cinePrev').addEventListener('click',function(){show(i-1,true)});
$('cineNext').addEventListener('click',function(){show(i+1,true)});
var sc=$('cineScreen');sc.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){hover=true;run()}});sc.addEventListener('pointerleave',function(){hover=false;run()});
var sx=0;sc.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
sc.addEventListener('touchend',function(e){var d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>40)show(i+(d<0?1:-1),true)},{passive:true});
if('IntersectionObserver' in window)new IntersectionObserver(function(es){es.forEach(function(e){visible=e.isIntersecting&&e.intersectionRatio>.35;if(visible)box.classList.add('open');run()})},{threshold:[0,.35,.6]}).observe(sc);else visible=true;
playing=!RM;
/* Sternenstaub */
var cv=$('cineDust'),c=cv.getContext('2d'),D=[],dr=null;
function dsize(){cv.width=sc.clientWidth;cv.height=sc.clientHeight;D=[];for(var k=0;k<90;k++)D.push({x:Math.random()*cv.width,y:Math.random()*cv.height,r:Math.random()*1.4+.2,v:Math.random()*.25+.05,a:Math.random()})}
function dust(){dr=null;if(!visible||RM)return;c.clearRect(0,0,cv.width,cv.height);D.forEach(function(d){d.x+=d.v;if(d.x>cv.width)d.x=0;d.a+=.02;c.fillStyle='rgba(200,235,255,'+(.25+.25*Math.sin(d.a)).toFixed(2)+')';c.beginPath();c.arc(d.x,d.y,d.r,0,6.283);c.fill()});dr=requestAnimationFrame(dust)}
setInterval(function(){if(visible&&!dr&&window.AJ_PAGE==='astro'){if(!cv.width||cv.width!==sc.clientWidth)dsize();dr=requestAnimationFrame(dust)}},500);
build();run();
})();
document.documentElement.className+=' js';
