/* =====================================================================
   DEUTSCH KOMPASS — Winter Edition (seasonal layer)
   Self-contained, no dependencies. Works on every page because the whole
   app is one document; nothing here touches auth, data or routes.

   Controls
   - Platform default: WX.enabled below (false = winter off for everyone).
   - Per device:       localStorage 'dk_winter' = 'on' | 'off'
                       or window.DKWinter.set(true | false)
   ===================================================================== */
(function(){
  'use strict';
  var WX={enabled:true};

  var root=document.documentElement;
  var on=false; /* off by default: the approved design has no decorative effects */
  try{var saved=localStorage.getItem('dk_winter');if(saved==='on')on=true;if(saved==='off')on=false}catch(e){}

  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');
  var canvas=null,ctx=null,wrap=null,flakes=[],raf=0,last=0,t0=0,dpr=1,W=0,H=0,running=false;
  var isLight=function(){return root.getAttribute('data-theme')==='light'};
  var isSmall=function(){return window.innerWidth<700||matchMedia('(pointer:coarse)').matches};

  function rnd(a,b){return a+Math.random()*(b-a)}

  /* Three depth layers: far (small, slow, faint), mid, near (rare, larger, brighter). */
  function makeFlake(fresh){
    var r=Math.random(), layer, f={};
    if(r<0.55){layer=0}else if(r<0.88){layer=1}else{layer=2}
    f.layer=layer;
    f.r=layer===0?rnd(0.8,1.3):layer===1?rnd(1.4,2.2):(Math.random()<0.14?rnd(3.2,4.0):rnd(2.4,3.2));
    f.vy=layer===0?rnd(14,22):layer===1?rnd(26,38):rnd(44,62);       /* px/s */
    f.a=layer===0?rnd(0.38,0.55):layer===1?rnd(0.6,0.8):rnd(0.8,1);
    f.x=rnd(0,W);
    f.y=fresh?rnd(-H*0.1,H):rnd(-20,-4);
    f.amp=rnd(4,14);                                                 /* sideways sway */
    f.freq=rnd(0.35,0.9);
    f.ph=rnd(0,Math.PI*2);
    return f;
  }

  function count(){
    var area=W*H;
    if(isSmall())return Math.min(34,Math.max(20,Math.round(area/22000)));
    return Math.min(110,Math.max(60,Math.round(area/11000)));
  }

  function build(){
    if(!canvas)return;
    var cw=window.innerWidth,ch=window.innerHeight;
    dpr=Math.min(window.devicePixelRatio||1,isSmall()?1.5:2);
    W=cw;H=ch;
    canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);
    canvas.style.width=cw+'px';canvas.style.height=ch+'px';
    ctx=canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    flakes=[];
    var n=count();
    for(var i=0;i<n;i++)flakes.push(makeFlake(true));
    flakes.sort(function(a,b){return a.layer-b.layer});       /* far first, near last */
  }

  function step(now){
    if(!running)return;
    raf=requestAnimationFrame(step);
    var minDt=isSmall()?1000/30:0;                             /* 30 fps on phones */
    if(now-last<minDt)return;
    var dt=Math.min(0.05,last?(now-last)/1000:0.016);
    last=now;
    var t=(now-t0)/1000;
    var wind=14*Math.sin(t*0.09)+7*Math.sin(t*0.031+1.3)+4;   /* slow, gusting breeze */
    var light=isLight();
    ctx.clearRect(0,0,W,H);
    var lastLayer=-1;
    for(var i=0;i<flakes.length;i++){
      var f=flakes[i];
      f.y+=f.vy*dt;
      f.x+=wind*dt*(0.6+f.layer*0.25);
      var sway=Math.sin(t*f.freq+f.ph)*f.amp;
      if(f.y-f.r>H||f.x<-30||f.x>W+30){
        var nf=makeFlake(false);
        f.layer=nf.layer;f.r=nf.r;f.vy=nf.vy;f.a=nf.a;f.amp=nf.amp;f.freq=nf.freq;f.ph=nf.ph;
        f.x=rnd(0,W);f.y=-f.r*2;
      }
      if(f.layer!==lastLayer){
        lastLayer=f.layer;
        ctx.fillStyle=light?'rgba(60,95,200,'+(f.layer===2?0.7:0.55)+')':'rgba(240,248,255,1)';
      }
      ctx.globalAlpha=f.a*(light?0.8:1);
      ctx.beginPath();
      ctx.arc(f.x+sway,f.y,f.r,0,6.2832);
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  function start(){
    if(running||!canvas||!on||(reduce&&reduce.matches))return;
    running=true;last=0;t0=performance.now();
    raf=requestAnimationFrame(step);
  }
  function stop(){
    running=false;
    if(raf)cancelAnimationFrame(raf);
    raf=0;
  }

  function setOn(v){
    on=!!v;
    try{localStorage.setItem('dk_winter',on?'on':'off')}catch(e){}
    root.classList.toggle('winter',on);
    if(on){build();start()}else{stop();if(ctx)ctx.clearRect(0,0,W,H)}
  }

  function mount(){
    wrap=document.getElementById('wx');
    canvas=wrap?wrap.querySelector('canvas'):null;
    root.classList.toggle('winter',on);
    if(!on)return;

    /* Entrance veil: once per browser session, skipped for reduced motion. */
    try{
      if(!sessionStorage.getItem('dk_wx_in')&&!(reduce&&reduce.matches)){
        sessionStorage.setItem('dk_wx_in','1');
        var v=document.createElement('div');v.id='wx-veil';v.setAttribute('aria-hidden','true');
        document.body.appendChild(v);
        setTimeout(function(){if(v.parentNode)v.parentNode.removeChild(v)},2400);
      }
    }catch(e){}

    build();
    start();

    /* Resize: rebuild the field, debounced. */
    var rt=0;
    window.addEventListener('resize',function(){
      clearTimeout(rt);
      rt=setTimeout(function(){if(on){stop();build();start()}},250);
    },{passive:true});

    /* Battery: stop the loop whenever the tab is hidden. */
    document.addEventListener('visibilitychange',function(){
      if(!on)return;
      if(document.hidden)stop();else start();
    });

    /* Reduced motion changed at runtime. */
    if(reduce&&reduce.addEventListener){
      reduce.addEventListener('change',function(){if(reduce.matches)stop();else start()});
    }
  }

  window.DKWinter={
    set:setOn,
    isOn:function(){return on},
    config:WX
  };

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
  else mount();
})();
