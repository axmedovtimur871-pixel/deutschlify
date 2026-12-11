/* =====================================================================
   DEUTSCH KOMPASS — opening compass (3 s, once per session) and scroll compass.
   Self-contained, no dependencies. Off switch: KOMPASS.intro / KOMPASS.scroll below.
   Nothing here touches auth, data or routes. The intro never blocks the page after it ends.
   ===================================================================== */
(function(){
  'use strict';
  var KOMPASS={intro:true,scroll:true};
  var root=document.documentElement;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');
  var SVG_NS='http://www.w3.org/2000/svg';

  function el(tag,attrs,parent){
    var e=document.createElementNS(SVG_NS,tag);
    for(var k in attrs){
      var v=attrs[k];
      /* CSS variables do not work in SVG presentation attributes: set them as styles */
      if(typeof v==='string'&&v.indexOf('var(')===0&&(k==='fill'||k==='stroke'))e.style.setProperty(k,v);
      else e.setAttribute(k,v);
    }
    if(parent)parent.appendChild(e);
    return e;
  }

  /* ---------- 1. Opening intro ---------- */
  function playIntro(){
    var seen=false;
    try{seen=!!sessionStorage.getItem('dk_intro')}catch(e){}
    if(seen||(reduce&&reduce.matches))return;
    try{sessionStorage.setItem('dk_intro','1');sessionStorage.setItem('dk_wx_in','1')}catch(e){}

    var wrap=document.createElement('div');
    wrap.id='dk-intro';
    wrap.setAttribute('role','dialog');
    wrap.setAttribute('aria-label','DEUTSCH KOMPASS');

    var svg=el('svg',{viewBox:'0 0 200 200','aria-hidden':'true',focusable:'false'});
    el('circle',{cx:100,cy:100,r:92,class:'dk-ring',pathLength:578},svg);
    /* 12 ticks, drawn in turn */
    for(var i=0;i<12;i++){
      var a=i*30*Math.PI/180,r1=i%3===0?78:84,r2=92;
      var t=el('line',{x1:100+Math.sin(a)*r1,y1:100-Math.cos(a)*r1,x2:100+Math.sin(a)*r2,y2:100-Math.cos(a)*r2,class:'dk-tick'},svg);
      t.style.animation='dkFade .3s '+(0.3+i*0.04).toFixed(2)+'s ease forwards';
    }
    var nl=el('text',{x:100,y:44,'text-anchor':'middle',fill:'currentColor','font-family':'Fira Sans, system-ui, sans-serif','font-size':14,'font-weight':700,class:'dk-n'},svg);
    nl.textContent='N';nl.style.fill='var(--gold)';nl.style.opacity='0';nl.style.animation='dkFade .3s .9s ease forwards';
    /* needle: north half gold, south half muted */
    var needle=el('g',{class:'dk-needle'},svg);
    el('path',{d:'M100 22 L108 100 L92 100 Z',fill:'var(--gold)'},needle);
    el('path',{d:'M100 178 L108 100 L92 100 Z',fill:'var(--muted)',opacity:.55},needle);
    el('circle',{cx:100,cy:100,r:4.5,class:'dk-hub'},svg);
    wrap.appendChild(svg);

    var word=document.createElement('p');word.className='dk-word';
    word.innerHTML='DEUTSCH <i>KOMPASS</i>';
    wrap.appendChild(word);
    var line=document.createElement('span');line.className='dk-line';wrap.appendChild(line);

    var skip=document.createElement('button');
    skip.type='button';skip.className='dk-skip';skip.textContent='O‘tkazib yuborish';
    wrap.appendChild(skip);

    function finish(){
      if(!wrap.parentNode)return;
      wrap.classList.add('dk-done');
      setTimeout(function(){if(wrap.parentNode)wrap.parentNode.removeChild(wrap)},60);
      document.removeEventListener('keydown',onKey);
    }
    function onKey(e){if(e.key==='Escape')finish()}
    skip.addEventListener('click',finish);
    document.addEventListener('keydown',onKey);

    document.body.appendChild(wrap);
    /* hard stop at 3 s, whatever the animation state */
    setTimeout(finish,3000);
  }

  /* ---------- 2. Scroll compass (landing page only) ---------- */
  function buildCompass(){
    var c=document.createElement('div');c.id='dk-cmp';c.setAttribute('aria-hidden','true');
    var svg=el('svg',{viewBox:'0 0 520 520'},c);
    el('circle',{cx:260,cy:260,r:250,class:'dk-c-ring'},svg);
    el('circle',{cx:260,cy:260,r:206,class:'dk-c-ring'},svg);
    for(var i=0;i<72;i++){
      var a=i*5*Math.PI/180,long=i%6===0,r1=long?226:236,r2=250;
      el('line',{x1:260+Math.sin(a)*r1,y1:260-Math.cos(a)*r1,x2:260+Math.sin(a)*r2,y2:260-Math.cos(a)*r2,class:'dk-c-tick',opacity:long?.9:.45},svg);
    }
    var n=el('text',{x:260,y:198,'text-anchor':'middle',class:'dk-c-n'},svg);n.textContent='N';
    el('path',{d:'M260 60 L276 260 L244 260 Z',fill:'var(--gold)',opacity:.9},svg);
    el('path',{d:'M260 460 L276 260 L244 260 Z',fill:'var(--gold)',opacity:.35},svg);
    document.body.appendChild(c);
    return c;
  }
  function scrollCompass(){
    var c=buildCompass();
    var ticking=false,last=-1;
    function update(){
      ticking=false;
      var y=window.pageYOffset||document.documentElement.scrollTop||0;
      var deg=(y*0.09)%360;
      if(Math.abs(deg-last)<0.05)return;
      last=deg;
      c.style.transform='rotate('+deg.toFixed(2)+'deg)';
    }
    window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});
    update();
  }

  function mount(){
    if(KOMPASS.intro)playIntro();
    if(KOMPASS.scroll&&!(reduce&&reduce.matches))scrollCompass();
    else if(KOMPASS.scroll)buildCompass();
  }
  window.DKKompass={config:KOMPASS};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
  else mount();
})();
