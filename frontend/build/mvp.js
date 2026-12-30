/* ---------- MVP 1.0 home: the three modules only ---------- */
const MVP_MODULES=[
  {key:'lessons',title:'Deutsch lernen',sub:'A1 darslari, grammatika va mashqlar',icon:'learn'},
  {key:'vocab',title:'Wortschatz',sub:'So‘zlar va kartochkalar',icon:'vocab'},
  {key:'stats',title:'Mening progressim',sub:'Statistika, natijalar va maqsadlar',icon:'stats'}];
function mvpMain(){
  const root=$('mvp-root');root.innerHTML='';
  const u=curUser();
  const first=u&&u.name?String(u.name).split(' ')[0]:'';
  // Real data only: local workbook progress and the published lesson list. Nothing is invented.
  const sum=wbSummary(wbLoad(),WB_LESSONS,WB_CHAPTERS);
  const pct=sum.exercisesTotal?Math.round(sum.exercisesDone/sum.exercisesTotal*100):0;
  // first lesson whose chapter is not complete yet (chapter number comes from WB_CHAPTERS)
  const doneNo=new Set(sum.perChapter.filter(c=>c.complete).map(c=>c.no));
  const nextLes=WB_LESSONS.find(l=>{const ch=WB_CHAPTERS.find(w=>w.id===l.id);return !(ch&&doneNo.has(ch.no))})||null;
  const nextChap=nextLes?WB_CHAPTERS.find(w=>w.id===nextLes.id):null;
  const tile=(ico,t,sub,tone)=>h('div',{class:'mv-tile tone-'+tone},h('span',{class:'mv-tile-ic','aria-hidden':'true'},ic(ico)),h('div',{},h('b',{text:t}),h('small',{text:sub})));

  // Hero: greeting (real name when signed in), primary action = continue learning
  root.append(h('section',{class:'mv-hero'},
    h('div',{class:'mv-hero-t'},
      h('span',{class:'mv-pill',text:first?'Xush kelibsiz, '+first:'Deutsch Kompass'}),
      h('h1',{text:'Nemis tilini tizimli va samarali o‘rganing!'}),
      h('p',{class:'mv-lead',text:'A1 darslari, so‘zlar, mashqlar va progressingiz — bitta platformada.'}),
      h('div',{class:'mv-actions'},
        h('button',{class:'b mv-cta',onclick:()=>nav('lessons')},'O‘rganishni davom ettirish →'),
        h('button',{class:'b mv-ghost',onclick:()=>nav('lessons')},'Kurslarni ko‘rish'))),
    h('div',{class:'mv-hero-art','aria-hidden':'true'},h('i',{class:'mv-flag'}),h('i',{class:'mv-flag-2'}))));

  // Four module tiles (descriptions of existing modules)
  root.append(h('div',{class:'mv-tiles'},
    tile('learn','Tizimli darslar','A1 · Hallo, ich bin …','red'),
    tile('vocab','Amaliy mashqlar','Lug‘at va grammatika','amber'),
    tile('mock','Mock testlar','Test imtihoni','pink'),
    tile('stats','Progress nazorati','O‘z natijalaringiz','green')));

  // Two-column body
  const left=h('div',{class:'mv-col'});
  const right=h('div',{class:'mv-col'});
  left.append(h('section',{class:'mv-card'},
    h('div',{class:'mv-card-h'},h('h3',{text:'Mening kursim'})),
    h('div',{class:'mv-course'},
      h('span',{class:'mv-lvl',text:'A1'}),
      h('div',{class:'mv-course-t'},h('b',{text:'A1 · Boshlang‘ich daraja'}),
        h('small',{text:sum.chaptersTotal+' ta bob · '+sum.exercisesDone+' / '+sum.exercisesTotal+' mashq bajarildi'})),
      h('button',{class:'b mv-cta sm',onclick:()=>nav('lessons')},'Davom etish')),
    h('div',{class:'mv-bar'},h('i',{style:'width:'+pct+'%'})),
    h('div',{class:'mv-foot'},h('span',{text:pct+' %'}),h('span',{text:'Lektion 1 — '+(WB_LESSONS[0]?WB_LESSONS[0].sections.reduce((a,x)=>a+x.items.length,0):0)+' mashq'}))));
  right.append(h('section',{class:'mv-card mv-mock'},
    h('div',{class:'mv-card-h'},h('h3',{text:'Mock test'})),
    h('p',{class:'tr',text:'Goethe- und TELC-formatidagi imtihon sinovi.'}),
    h('button',{class:'b mv-cta',onclick:()=>nav('mock')},'Testni boshlash →')));
  left.append(h('section',{class:'mv-card'},
    h('div',{class:'mv-card-h'},h('h3',{text:'Kurs darajalari'})),
    h('div',{class:'mv-levels'},['A1','A2','B1','B2','C1'].map(lv=>{
      const on=lv==='A1';
      return h('button',{class:'mv-level lv-'+lv.toLowerCase()+(on?' on':''),disabled:!on,onclick:()=>{if(on)nav('lessons')}},
        h('b',{text:lv}),h('small',{text:on?'Mavjud':'Tez orada'}));}))));
  right.append(h('section',{class:'mv-card mv-prem'},
    h('div',{class:'mv-card-h'},h('h3',{text:'Premium'})),
    h('p',{class:'tr',text:'Qo‘shimcha imkoniyatlar. Narxlar hali e’lon qilinmagan.'}),
    (function(){const b=h('button',{class:'b mv-ghost'},'Tez orada');b.disabled=true;return b})()));

  root.append(h('div',{class:'mv-body'},left,right));

  // Bottom row: next lesson (real), flashcards, workbook
  root.append(h('section',{class:'mv-card mv-cert'},
    h('div',{class:'mv-card-h'},h('h3',{text:'Einstufung und Zertifikate'})),
    h('p',{class:'tr',text:'Finde dein Niveau heraus und sieh deine Zertifikate.'}),
    h('div',{class:'mv-actions'},h('button',{class:'b mv-cta sm',onclick:()=>nav('lvl')},'Einstufung starten →'),h('button',{class:'b mv-ghost sm',onclick:()=>nav('certs')},'Meine Zertifikate'))));
  root.append(h('div',{class:'mv-bottom'},
    h('section',{class:'mv-card'},
      h('div',{class:'mv-card-h'},h('h3',{text:'Keyingi dars'})),
      nextLes?h('div',{class:'mv-next'},
        h('b',{text:nextLes.title||('Lektion '+nextChap.no)}),
        h('small',{text:nextLes.goal||''}),
        h('button',{class:'b mv-cta sm',onclick:()=>nav('workbook')},'Davom etish →')):h('p',{class:'tr',text:'Hozircha ochiq dars yo‘q.'})),
    h('section',{class:'mv-card'},
      h('div',{class:'mv-card-h'},h('h3',{text:'Lug‘at (Flashcards)'})),
      h('p',{class:'tr',text:'So‘zlar va kartochkalar bilan takrorlang.'}),
      h('button',{class:'b mv-ghost',onclick:()=>nav('vocab')},'Lug‘atga o‘tish →')),
    h('section',{class:'mv-card'},
      h('div',{class:'mv-card-h'},h('h3',{text:'Mening progressim'})),
      h('p',{class:'tr',text:'Statistika, natijalar va maqsadlar.'}),
      h('button',{class:'b mv-ghost',onclick:()=>nav('stats')},'Progressni ko‘rish →'))));
}
