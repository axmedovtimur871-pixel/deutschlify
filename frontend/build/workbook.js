/* ---------- Arbeitsbuch (Prototyp, Lektion 1): Übungs-Engine mit lokaler Fortschrittsspeicherung ----------
   Lokal only: fortschritt liegt in store 'wb' (localStorage). Nicht in der Synchronisierung. Keine Netzwerkaufrufe. */
function wbNorm(s){
  return String(s||'').trim().toLowerCase()
    .replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss')
    .replace(/[.!?,;:]+$/g,'').replace(/\s+/g,' ').trim();
}
function wbCorrectFill(input,accept){return accept.some(a=>wbNorm(a)===wbNorm(input))}
function wbCorrectOrder(tokens,answer){return wbNorm(tokens.join(' '))===wbNorm(answer)}
function wbShuffleDet(arr,seed){ // deterministic order so the screen does not change on every render
  const a=arr.slice();let s=seed||1;for(let i=a.length-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* Pure summary over progress, lessons and chapters (no storage access). */
function wbSummary(prog,lessons,chapters){
  const perChapter=chapters.map(c=>{
    const les=c.id?lessons.find(l=>l.id===c.id):null;
    if(!les)return {no:c.no,status:'planned',total:0,done:0,complete:false};
    const items=les.sections.flatMap(sec=>sec.items);
    const pr=(prog[les.id]||{}).items||{};
    const done=items.filter(i=>(pr[i.id]||{}).ok).length;
    return {no:c.no,status:'available',total:items.length,done,complete:items.length>0&&done===items.length};
  });
  const avail=perChapter.filter(c=>c.status==='available');
  return {
    chaptersTotal:chapters.length,
    chaptersDone:perChapter.filter(c=>c.complete).length,
    exercisesTotal:avail.reduce((a,c)=>a+c.total,0),
    exercisesDone:avail.reduce((a,c)=>a+c.done,0),
    perChapter
  };
}
function wbLoad(){return store.get('wb',{})||{}}
function wbSave(p){store.set('wb',p)}
function wbLesson(id){return WB_LESSONS.find(l=>l.id===id)}
function wbItems(lesson){return lesson.sections.flatMap(s=>s.items.map(i=>Object.assign({section:s.id},i)))}
function wbStatus(prog,lessonId,itemId){return ((prog[lessonId]||{}).items||{})[itemId]||null}
function wbMark(lessonId,itemId,ok){
  const p=wbLoad();p[lessonId]=p[lessonId]||{items:{}};
  const cur=p[lessonId].items[itemId]||{ok:false,tries:0,firstTry:false};
  cur.tries+=1;
  if(ok&&!cur.ok){cur.ok=true;cur.firstTry=cur.tries===1}
  p[lessonId].items[itemId]=cur;wbSave(p);
}
/* ---------- Sprachausgabe (Hörübungen) ----------
   Ursachen, die früher zu „kein Ton“ führten:
   - getVoices() ist beim ersten Aufruf leer (Chrome, Safari). Die Stimmen kommen später mit „voiceschanged“.
     Früher wurde sofort geprüft und fälschlich „keine deutsche Stimme“ gemeldet.
   - Ausgabe wurde nicht mit Ereignissen geprüft: kein Status „läuft“ oder „fertig“, Fehler blieben unsichtbar.
   - Safari kann im Zustand „pausiert“ stehen. Ohne resume() passiert nichts.
   Jetzt: Stimmen vorbereiten, Ausgabe direkt im Klick starten (Nutzergeste), Status nur aus den Browser-Ereignissen. */
const WB_AUDIO={prepared:false,voice:null};
function wbPickVoice(){
  if(!!!window.speechSynthesis)return null;
  let vs=[];try{vs=speechSynthesis.getVoices()||[]}catch(e){vs=[]}
  return vs.find(v=>/^de-DE$/i.test(v.lang||''))||vs.find(v=>/^de([-_]|$)/i.test(v.lang||''))||null;
}
function wbPrepareVoices(){
  if(WB_AUDIO.prepared||!!!window.speechSynthesis)return;
  WB_AUDIO.prepared=true;
  WB_AUDIO.voice=wbPickVoice();
  try{speechSynthesis.addEventListener('voiceschanged',()=>{WB_AUDIO.voice=wbPickVoice()})}catch(e){}
}
function wbVoicesLoaded(){
  // true once the browser has reported its voice list (non-empty), false while still loading
  try{return !!window.speechSynthesis&&speechSynthesis.getVoices().length>0}catch(e){return false}
}
/* Starts speech inside the user's click. cb(event, detail): 'start' | 'end' | 'error' | 'nogerman' | 'unsupported' */
function wbSpeakTo(text,cb){
  if(!!!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined'){cb('unsupported');return}
  wbPrepareVoices();
  if(wbVoicesLoaded()&&!WB_AUDIO.voice){cb('nogerman');return}   // voices known, none German: do not pretend
  try{
    try{speechSynthesis.resume()}catch(e){}
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='de-DE';u.rate=0.9;
    if(WB_AUDIO.voice)u.voice=WB_AUDIO.voice;
    u.onstart=()=>cb('start');
    u.onend=()=>cb('end');
    u.onerror=e=>cb('error',(e&&e.error)||'unbekannt');
    speechSynthesis.speak(u);
  }catch(e){console.error('wbSpeakTo',e);cb('unsupported')}
}

function wbMain(lessonId){
  const root=$('wb-root');root.innerHTML='';
  const lesson=wbLesson(lessonId||'l1');
  if(!lesson){root.append(h('p',{class:'lms-err',text:'Lektion nicht gefunden.'}));return}
  const items=wbItems(lesson);const prog=wbLoad();
  const done=items.filter(i=>(wbStatus(prog,lesson.id,i.id)||{}).ok).length;
  root.append(h('div',{class:'wb-top'},h('button',{class:'wb-link',onclick:()=>nav('lessons')},'← Deutsch lernen')));
  root.append(h('div',{class:'wb-head'},
    h('span',{class:'wb-kicker',text:'Arbeitsbuch A1 · Lektion '+lesson.no}),
    h('h2',{text:lesson.title}),
    h('p',{class:'wb-sub',text:lesson.goal}),
    h('div',{class:'wb-prog'},h('span',{text:done+' von '+items.length+' Übungen'}),h('div',{class:'wb-bar'},h('i',{style:'width:'+Math.round(done/items.length*100)+'%'})))));
  lesson.sections.forEach(sec=>{
    const box=h('section',{class:'wb-sec'},h('h3',{text:sec.title}));
    sec.items.forEach((it,idx)=>{
      const st=wbStatus(prog,lesson.id,it.id)||{};
      const row=h('button',{class:'wb-row'+(st.ok?' ok':''),onclick:()=>wbExercise(lesson.id,it.id)},
        h('span',{class:'wb-num',text:String(idx+1)}),
        h('span',{class:'wb-rt',text:wbTypeLabel(it.type)}),
        h('span',{class:'wb-state',text:st.ok?'✓':'›'}));
      box.append(row);
    });
    root.append(box);
  });
  if(done===items.length)root.append(h('div',{class:'wb-done'},h('b',{text:'Lektion abgeschlossen!'}),h('p',{text:'Sie haben alle Übungen dieser Lektion richtig gelöst.'}),
    h('button',{class:'wb-btn ghost',onclick:()=>{const p=wbLoad();delete p[lesson.id];wbSave(p);wbMain(lesson.id)}},'Lektion zurücksetzen')));
}
function wbTypeLabel(t){return {match:'Wortzuordnung',mc:'Auswahl',order:'Satzbildung',fill:'Lückentext',listen:'Hörübung'}[t]||t}

function wbExercise(lessonId,itemId){
  const root=$('wb-root');root.innerHTML='';
  const lesson=wbLesson(lessonId);const items=wbItems(lesson);
  const idx=items.findIndex(i=>i.id===itemId);const it=items[idx];
  const fb=h('div',{class:'wb-fb',role:'status','aria-live':'polite'});
  const body=h('div',{class:'wb-body'});
  root.append(h('div',{class:'wb-top'},h('button',{class:'wb-link',onclick:()=>wbMain(lessonId)},'← Lektion'),h('span',{class:'wb-kicker',text:(idx+1)+' / '+items.length+' · '+wbTypeLabel(it.type)})));
  root.append(h('div',{class:'wb-card'},h('p',{class:'wb-prompt',text:it.prompt}),body,fb));
  const next=()=>{const nx=items[idx+1];nx?wbExercise(lessonId,nx.id):wbMain(lessonId)};
  const result=(ok,msg,explain)=>{
    fb.className='wb-fb '+(ok?'good':'bad');
    fb.innerHTML='';fb.append(h('b',{text:msg}),h('p',{text:explain}));
  };
  const nextBtn=()=>h('button',{class:'wb-btn',onclick:next},idx+1<items.length?'Weiter →':'Zur Übersicht');

  if(it.type==='mc'||(it.type==='listen'&&it.kind==='mc')){
    if(it.type==='listen')wbAudioBlock(body,it,fb);
    let chosen=null;const opts=h('div',{class:'wb-opts',role:'radiogroup'});
    it.options.forEach((o,i)=>opts.append(h('button',{class:'wb-opt',role:'radio','aria-checked':'false',onclick:()=>{chosen=i;[...opts.children].forEach((b,j)=>{b.classList.toggle('sel',j===i);b.setAttribute('aria-checked',String(j===i))})}},o)));
    body.append(opts);
    const check=h('button',{class:'wb-btn',onclick:()=>{
      if(chosen===null){fb.className='wb-fb bad';fb.textContent='Bitte wählen Sie zuerst eine Antwort.';return}
      const ok=chosen===it.answer;wbMark(lessonId,itemId,ok);
      if(ok){result(true,'Richtig!',it.explain);body.append(nextBtn());check.remove()}
      else{result(false,'Noch nicht ganz.',it.explain+' Versuchen Sie es noch einmal.')}
    }},'Prüfen');
    body.append(check);
  }
  else if(it.type==='listen'&&it.kind==='fill'){
    wbAudioBlock(body,it,fb);
    const inp=h('input',{class:'wb-input',type:'text',autocomplete:'off',autocapitalize:'off',spellcheck:'false','aria-label':'Ihre Antwort'});
    body.append(inp);
    const check=()=>{const ok=wbCorrectFill(inp.value,it.accept);wbMark(lessonId,itemId,ok);
      if(ok){result(true,'Richtig!',it.explain);body.append(nextBtn());inp.disabled=true;}
      else{result(false,'Noch nicht ganz.',it.explain)}};
    body.append(h('button',{class:'wb-btn',onclick:check},'Prüfen'));
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')check()});
  }
  else if(it.type==='fill'){
    body.append(h('p',{class:'wb-hint',text:'Tipp: '+it.hint}));
    const inp=h('input',{class:'wb-input',type:'text',autocomplete:'off',autocapitalize:'off',spellcheck:'false','aria-label':'Ihre Antwort'});
    body.append(inp);
    const check=()=>{const ok=wbCorrectFill(inp.value,it.accept);wbMark(lessonId,itemId,ok);
      if(ok){result(true,'Richtig!',it.explain);body.append(nextBtn());inp.disabled=true}
      else{result(false,'Noch nicht ganz.',it.explain)}};
    body.append(h('button',{class:'wb-btn',onclick:check},'Prüfen'));
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')check()});
  }
  else if(it.type==='order'){
    const line=h('div',{class:'wb-line','aria-label':'Ihr Satz'});
    const bank=h('div',{class:'wb-bank'});
    let picked=[];
    const draw=()=>{
      line.innerHTML='';bank.innerHTML='';
      if(!picked.length)line.append(h('span',{class:'wb-muted',text:'Tippen Sie die Wörter in der richtigen Reihenfolge.'}));
      picked.forEach((w,i)=>line.append(h('button',{class:'wb-chip on',onclick:()=>{picked.splice(i,1);draw()}},w)));
      wbShuffleDet(it.words,it.words.length).forEach(w=>{
        const used=picked.indexOf(w)>=0;
        // words are used once each; a per-word count keeps duplicates simple
        if(!used)bank.append(h('button',{class:'wb-chip',onclick:()=>{picked.push(w);draw()}},w));
      });
    };
    body.append(line,bank);
    draw();
    const check=h('button',{class:'wb-btn',onclick:()=>{
      if(picked.length!==it.words.length){fb.className='wb-fb bad';fb.textContent='Bitte verwenden Sie alle Wörter.';return}
      const ok=wbCorrectOrder(picked,it.answer);wbMark(lessonId,itemId,ok);
      if(ok){result(true,'Richtig!',it.explain);body.append(nextBtn());check.remove()}
      else{result(false,'Die Reihenfolge stimmt noch nicht.',it.explain)}
    }},'Prüfen');
    const reset=h('button',{class:'wb-btn ghost',onclick:()=>{picked=[];draw()}},'Neu anordnen');
    body.append(h('div',{class:'wb-actions'},check,reset));
  }
  else if(it.type==='match'){
    const left=it.pairs.map(p=>p[0]);const right=wbShuffleDet(it.pairs.map(p=>p[1]),7);
    let selL=null,done=new Set();
    const cols=h('div',{class:'wb-match'});
    const colL=h('div',{class:'wb-col'}),colR=h('div',{class:'wb-col'});
    const bL=[],bR=[];
    left.forEach(t=>{const b=h('button',{class:'wb-pair',onclick:()=>{if(done.has(t))return;selL=t;bL.forEach(x=>x.classList.toggle('sel',x===b))}},t);bL.push(b);colL.append(b)});
    right.forEach(t=>{const b=h('button',{class:'wb-pair',onclick:()=>{
      if(!selL)return;const rightOf=it.pairs.find(p=>p[0]===selL)[1];
      if(rightOf===t){done.add(selL);b.classList.add('ok');bL[left.indexOf(selL)].classList.add('ok');bL[left.indexOf(selL)].classList.remove('sel');b.disabled=true;selL=null;
        if(done.size===it.pairs.length){result(true,'Alle Paare richtig!',it.explain);body.append(nextBtn());wbMark(lessonId,itemId,true)}
        else{result(true,'Richtig.','Suchen Sie das nächste Paar.')}
      }else{b.classList.add('bad');setTimeout(()=>b.classList.remove('bad'),600);result(false,'Das passt nicht.','Versuchen Sie es noch einmal. Wählen Sie links ein Wort und rechts die Bedeutung.')}
    }},t);bR.push(b);colR.append(b)});
    cols.append(colL,colR);body.append(cols);
  }
  else {body.append(h('p',{text:'Dieser Übungstyp ist noch nicht verfügbar.'}))}

}

function wbAudioBlock(body,it,fb){
  const box=h('div',{class:'wb-audio'});
  const txt=h('p',{class:'wb-text',hidden:''},it.audio);
  const status=h('p',{class:'wb-audio-status',role:'status','aria-live':'polite'});
  let timer=null;
  const LABEL={idle:'▶ Audio abspielen',playing:'Audio läuft…',done:'↻ Erneut abspielen',error:'▶ Erneut versuchen'};
  const play=h('button',{class:'wb-btn wb-play',type:'button'},LABEL.idle);
  const show=h('button',{class:'wb-link',type:'button'},'Text anzeigen');
  const setState=(st,msg)=>{
    play.textContent=LABEL[st];play.disabled=st==='playing';
    play.dataset.state=st;
    status.className='wb-audio-status '+({playing:'run',done:'good',error:'bad'}[st]||'');
    status.textContent=msg||'';
    if(st==='error'){txt.hidden=false;show.textContent='Text verbergen'}
  };
  play.onclick=()=>{
    clearTimeout(timer);
    let started=false;
    setState('playing','');
    wbSpeakTo(it.audio,(ev,detail)=>{
      if(ev==='start'){started=true;clearTimeout(timer);setState('playing','Audio läuft…')}
      else if(ev==='end'){clearTimeout(timer);setState('done','Fertig. Sie können den Text erneut anhören.')}
      else if(ev==='nogerman'){clearTimeout(timer);setState('error','Auf diesem Gerät ist keine deutsche Stimme installiert. Lesen Sie den Text unten.')}
      else if(ev==='unsupported'){clearTimeout(timer);setState('error','Ihr Browser unterstützt keine Sprachausgabe. Lesen Sie den Text unten.')}
      else if(ev==='error'){clearTimeout(timer);setState('error','Die Wiedergabe ist nicht möglich'+(detail?' ('+detail+')':'')+'. Lesen Sie den Text unten.')}
    });
    // The browser never reported a start: say so instead of showing a fake "läuft"
    timer=setTimeout(()=>{if(!started)setState('error','Die Wiedergabe startet nicht. Prüfen Sie die Lautstärke und den Stumm-Schalter, oder lesen Sie den Text unten.')},3000);
  };
  show.onclick=()=>{txt.hidden=!txt.hidden;show.textContent=txt.hidden?'Text anzeigen':'Text verbergen'};
  box.append(play,status,show,txt);
  body.append(box);
}

/* Direct link for testing and for Android: index.html#arbeitsbuch opens the prototype */
window.addEventListener('load',()=>{try{if(location.hash==='#arbeitsbuch')nav('workbook')}catch(e){}});

/* ---------- Arbeitsbuch-Block auf der Lernen-Seite (nur Anzeige; Fortschritt lokal unter dl_wb) ---------- */
function wbRenderLessonsBlock(){
  const box=$('wb-block');if(!box)return;
  box.innerHTML='';
  const prog=wbLoad();
  const sum=wbSummary(prog,WB_LESSONS,WB_CHAPTERS);
  const first=WB_CHAPTERS.find(c=>c.status==='available');
  const firstLesson=first?wbLesson(first.id):null;
  const firstSum=sum.perChapter.find(c=>c.no===(first&&first.no));
  const pct=sum.exercisesTotal?Math.round(sum.exercisesDone/sum.exercisesTotal*100):0;
  box.append(h('section',{class:'wb-block','aria-labelledby':'wb-block-h'},
    h('div',{class:'wb-block-head'},
      h('div',{},h('span',{class:'wb-kicker',text:'Arbeitsbuch A1'}),h('h3',{id:'wb-block-h',text:'Übungen zu jeder Lektion'})),
      h('div',{class:'wb-overall'},
        h('span',{class:'wb-overall-t',text:'A1-Gesamtfortschritt'}),
        h('b',{text:sum.chaptersDone+' von '+sum.chaptersTotal+' Lektionen'}),
        h('span',{text:sum.exercisesDone+' von '+sum.exercisesTotal+' verfügbaren Übungen'}),
        h('div',{class:'wb-bar'},h('i',{style:'width:'+pct+'%'}))))));
  if(firstLesson){
    const started=firstSum&&firstSum.done>0;
    const label=!firstSum?'Lektion starten':firstSum.complete?'Noch einmal üben':started?'Weiter üben':'Lektion starten';
    box.append(h('div',{class:'wb-hero'},
      h('div',{},h('span',{class:'wb-kicker',text:'Empfohlen für den Einstieg'}),
        h('h4',{text:'Lektion '+first.no+' · '+first.title}),
        h('p',{text:first.goal}),
        h('small',{text:firstLesson.sections.reduce((a,s)=>a+s.items.length,0)+' Übungen · '+(firstSum?firstSum.done:0)+' erledigt'})),
      h('button',{class:'wb-cta',onclick:()=>nav('workbook')},label+' →')));
  }
  box.append(h('div',{class:'wb-grid'},...WB_CHAPTERS.map(c=>{
    const cs=sum.perChapter.find(x=>x.no===c.no);
    const avail=c.status==='available';
    return h('article',{class:'wb-chap'+(avail?' is-open':' is-planned')},
      h('div',{class:'wb-chap-top'},h('span',{class:'wb-chap-no',text:'Lektion '+c.no}),
        h('span',{class:'wb-badge '+(avail?'ok':'plan'),text:avail?'Verfügbar':'Geplant'})),
      h('h5',{text:c.title}),
      h('p',{text:c.goal}),
      avail
        ? h('div',{class:'wb-chap-foot'},
            h('span',{class:'wb-count',text:cs.total+' Übungen · '+cs.done+' erledigt'}),
            h('div',{class:'wb-bar thin'},h('i',{style:'width:'+(cs.total?Math.round(cs.done/cs.total*100):0)+'%'})))
        : h('div',{class:'wb-chap-foot'},h('span',{class:'wb-count',text:'Übungen folgen'})));
  })));
}
