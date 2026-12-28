/* 404: bekannte Seiten mit abweichender Schreibweise (z. B. /Astro, /dreieck/, /vergleich) auf die richtige Adresse weiterleiten. */
(function(){
  'use strict';
  var seg=location.pathname.replace(/^\/+/,'').split('/')[0].replace(/\.html?$/i,'');
  try{seg=decodeURIComponent(seg)}catch(e){}
  seg=seg.toLowerCase();
  sprache();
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
  /* Sprache aus der Adresse (?lang=… oder /en/…): Texte und Links anpassen */
  function sprache(){
    var m=/[?&]lang=(en|sk|it|es|hr|ru)\b/.exec(location.search)||/^\/(en|sk|it|es|hr|ru)\//.exec(location.pathname);if(!m)return;
    var T={
      en:['Page not found','This address does not exist (any more). Continue here:','Home','Photos','Products','Courses','Luminar','For brands','Privacy','Legal notice'],
      sk:['Stránka sa nenašla','Táto adresa (už) neexistuje. Pokračuj tu:','Domov','Fotky','Produkty','Kurzy','Luminar','Pre značky','Ochrana súkromia','Tiráž'],
      it:['Pagina non trovata','Questo indirizzo non esiste (più). Continua qui:','Home','Foto','Prodotti','Corsi','Luminar','Per i marchi','Privacy','Note legali'],
      es:['Página no encontrada','Esta dirección (ya) no existe. Sigue por aquí:','Inicio','Fotos','Productos','Cursos','Luminar','Para marcas','Privacidad','Aviso legal'],
      hr:['Stranica nije pronađena','Ova adresa (više) ne postoji. Nastavi ovdje:','Početna','Fotografije','Proizvodi','Tečajevi','Luminar','Za brendove','Zaštita podataka','Impresum'],
      ru:['Страница не найдена','Такого адреса (больше) нет. Продолжить можно здесь:','Главная','Фото','Продукты','Курсы','Luminar','Для брендов','Конфиденциальность','Выходные данные']
    }[m[1]],K=['','bilder','produkte','kurse','luminar','marken','datenschutz','impressum'];
    document.documentElement.lang=m[1];document.title=T[0]+' · Alberto Janev';document.querySelector('h1').textContent=T[0];document.getElementById('nf').textContent=T[1];
    [].forEach.call(document.querySelectorAll('#nfl a[data-slug]'),function(a){var i=K.indexOf(a.getAttribute('data-slug')),h=a.getAttribute('href');if(i>=0)a.textContent=T[i+2];if(h.indexOf('#')<0)a.setAttribute('href',h+'?lang='+m[1])});
    var l=document.querySelector('main>a');if(l)l.setAttribute('href','/?lang='+m[1]);
  }
})();
