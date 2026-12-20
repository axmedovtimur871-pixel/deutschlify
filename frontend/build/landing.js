/* ---------- Landing page: language, navigation, motion and the small interactive samples ----------
   The page is bilingual: every translated element carries data-uz and data-en, and the language follows the
   site's language switch (setLang). Motion respects prefers-reduced-motion. The samples never call the AI;
   the sample voice uses the same speech engine as AI Sprecher. */
(()=>{
  if(typeof document==='undefined'||typeof document.querySelector!=='function')return; // no page (logic tests)
  const one=(s,r)=>(r||document).querySelector(s);
  const all=(s,r)=>[...(r||document).querySelectorAll(s)];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const curLang=()=>(typeof lang==='function'?lang():'uz');
  const L=(uz,en)=>curLang()==='uz'?uz:en;
  const MSG={
    right:['To‘g‘ri! “das Buch” — Buch o‘rta jinsda.','Correct! “das Buch” — Buch is neuter.'],
    wrong:['Noto‘g‘ri. Buch o‘rta jins: das Buch.','Not quite. Buch is neuter: das Buch.'],
    playUz:'Namunani eshitish',playEn:'Play sample',stopUz:'To‘xtatish',stopEn:'Stop',
    langUz:'EN',langEn:'UZ'
  };

  // ---- language: fill every translated element for the current language ----
  const splitWords=el=>{
    const words=el.textContent.trim().split(/\s+/);
    el.textContent='';
    words.forEach((w,i)=>{const s=document.createElement('span');s.className='w';s.style.setProperty('--i',i);s.textContent=w;el.append(s,' ')});
  };
  function applyLanguage(animate){
    all('[data-uz]').forEach(el=>{
      const v=L(el.dataset.uz,el.dataset.en);
      if(el.classList.contains('split-words')){el.setAttribute('aria-label',v);el.textContent=v;if(!reduce&&animate)splitWords(el);else el.textContent=v;return}
      el.innerHTML=v;
    });
    const lt=one('[data-lang-toggle]');if(lt)lt.textContent=L(MSG.langEn,MSG.langUz);
    const pl=one('#demo-play');if(pl){const on=pl.getAttribute('aria-pressed')==='true';pl.textContent=on?L(MSG.stopUz,MSG.stopEn):L(MSG.playUz,MSG.playEn)}
    const res=one('#demo-res');if(res&&res.dataset.k){res.textContent=L(MSG[res.dataset.k][0],MSG[res.dataset.k][1])}
  }
  // the page does not show its static text before the language is known: first render runs at load
  applyLanguage(true);
  document.addEventListener('langchange',()=>applyLanguage(false));
  const lt=one('[data-lang-toggle]');
  if(lt)lt.addEventListener('click',()=>{if(typeof setLang==='function')setLang(curLang()==='uz'?'en':'uz')});

  // ---- mobile menu ----
  const menuB=one('[data-menu]'),mobile=one('#lmobile');
  const setMenu=open=>{if(!menuB||!mobile)return;mobile.hidden=!open;menuB.setAttribute('aria-expanded',String(open))};
  if(menuB)menuB.addEventListener('click',()=>setMenu(mobile.hidden));
  document.addEventListener('click',e=>{
    const s=e.target.closest('[data-scroll]');
    if(s){
      e.preventDefault();setMenu(false);
      const id=s.dataset.scroll,t=id==='top'?document.body:document.getElementById(id);
      if(t)t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
    }
    if(e.target.closest('[data-go]'))setMenu(false);
  },true);

  // ---- scroll progress along the navbar ----
  const bar=one('#lprog-bar');
  const progress=()=>{if(!bar)return;const h=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(1,scrollY/h):0).toFixed(4)+')'};
  addEventListener('scroll',progress,{passive:true});progress();

  // ---- reveal on scroll: each section, heading line and card group arrives once ----
  const revealTargets=[...all('[data-rv]'),...all('.rv-line'),...all('.rv-in')];
  if(reduce||typeof IntersectionObserver==='undefined'){revealTargets.forEach(el=>el.classList.add('in'))}
  else{
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    revealTargets.forEach(el=>io.observe(el));
  }

  // ---- magnetic buttons: they lean toward the pointer ----
  if(!reduce&&matchMedia('(hover: hover)').matches){
    all('.magnetic').forEach(b=>{
      b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();
        b.style.setProperty('--mx',((e.clientX-r.left-r.width/2)*.18).toFixed(1)+'px');
        b.style.setProperty('--my',((e.clientY-r.top-r.height/2)*.28).toFixed(1)+'px')});
      b.addEventListener('pointerleave',()=>{b.style.setProperty('--mx','0px');b.style.setProperty('--my','0px')});
    });
    // 3D tilt for the big visuals, following the pointer
    all('.tilt').forEach(t=>{
      t.addEventListener('pointermove',e=>{const r=t.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
        t.style.setProperty('--rx',(-y*7).toFixed(2)+'deg');t.style.setProperty('--ry',(x*9).toFixed(2)+'deg')});
      t.addEventListener('pointerleave',()=>{t.style.setProperty('--rx','0deg');t.style.setProperty('--ry','0deg')});
    });
    // spotlight on feature cards
    all('.spot').forEach(c=>{
      c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();
        c.style.setProperty('--sx',(e.clientX-r.left)+'px');c.style.setProperty('--sy',(e.clientY-r.top)+'px')});
    });
  }

  // ---- flashcard: flip on click ----
  const flip=one('#demo-flip');
  if(flip)flip.addEventListener('click',()=>flip.setAttribute('aria-pressed',String(flip.getAttribute('aria-pressed')!=='true')));

  // ---- quiz: one answer per question ----
  const quiz=one('#demo-quiz'),res=one('#demo-res');
  if(quiz)all('.opt',quiz).forEach(b=>b.addEventListener('click',()=>{
    const ok=b.textContent.trim()==='das';
    all('.opt',quiz).forEach(x=>{x.disabled=true;if(x.textContent.trim()==='das')x.classList.add('right')});
    if(!ok)b.classList.add('wrong');
    res.className='qres '+(ok?'good':'bad');
    res.dataset.k=ok?'right':'wrong';
    res.textContent=L(MSG[res.dataset.k][0],MSG[res.dataset.k][1]);
  }));

  // ---- sample speech: a German sentence with the existing engine; the wave moves while it plays ----
  const play=one('#demo-play'),wave=one('#demo-wave');
  if(play&&typeof speak==='function'){
    const set=on=>{play.setAttribute('aria-pressed',String(on));play.textContent=on?L(MSG.stopUz,MSG.stopEn):L(MSG.playUz,MSG.playEn);if(wave)wave.classList.toggle('on',on)};
    set(false);
    play.addEventListener('click',()=>{
      if(play.getAttribute('aria-pressed')==='true'){stopSpeech();set(false);return}
      set(true);
      speak('Guten Tag! Wie geht es dir heute?',.9,'de',()=>set(false));
    });
  }
})();
