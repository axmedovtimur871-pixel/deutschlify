/* ---------- AI Lehrer: visual whiteboard ----------
   A reusable board renderer. wbDraw(container, lesson, upto) draws steps 0..upto of a lesson: the step at
   `upto` is the current one and its items appear one after another. Items come from the server's typed
   visual actions (rule, example, table, conjugation, arrow, note). Lessons without items fall back to the
   German lines of each step, so older saved lessons still display. Nothing here fetches data. */
const WB_TAG={rule:'Regel',example:'Beispiel',table:'Tabelle',conjugation:'Konjugation',arrow:'Verbindung',note:'Hinweis'};
const wbText=(t)=>document.createTextNode(t==null?'':String(t));
function wbSpeakDe(text){speak(String(text).replace(/[→↔=+()\/]|NICHT:?/g,' '),.9,'de')}
function wbItem(it,delay){
  const st='--d:'+(delay*0.4).toFixed(2)+'s';
  if(it.type==='table'||it.type==='conjugation'){
    const head=it.header&&it.header.length?h('thead',{},h('tr',{},...it.header.map(c=>h('th',{},wbText(c))))):null;
    return h('div',{class:'wb-item wb-'+it.type,style:st},
      it.uz?h('div',{class:'wb-cap'},wbText(it.uz)):null,
      h('div',{class:'wb-tw'},h('table',{class:'wb-table'},head,
        h('tbody',{},...it.rows.map(r=>h('tr',{},...r.cells.map(c=>h('td',{},wbText(c)))))))));
  }
  if(it.type==='note')return h('div',{class:'wb-item wb-note',style:st},wbText(it.uz||it.de));
  if(it.type==='example')return h('button',{class:'wb-item wb-ex',style:st,title:T('Listen'),onclick:()=>wbSpeakDe(it.de)},
    h('div',{class:'wb-de'},wbText(it.de)),it.uz?h('div',{class:'wb-uz'},wbText(it.uz)):null);
  if(it.type==='arrow')return h('div',{class:'wb-item wb-arrow',style:st},
    h('div',{class:'wb-de'},wbText(it.de)),it.uz?h('div',{class:'wb-uz'},wbText(it.uz)):null);
  // rule (default): a highlighted grammar point
  return h('div',{class:'wb-item wb-rule',style:st},h('span',{class:'wb-tag'},wbText(T(WB_TAG.rule))),
    h('div',{class:'wb-de'},wbText(it.de)),it.uz?h('div',{class:'wb-uz'},wbText(it.uz)):null);
}
function wbDraw(box,lesson,upto){
  box.innerHTML='';
  box.append(h('h2',{},wbText(lesson.title)));
  lesson.steps.slice(0,upto+1).forEach((s,k)=>{
    const cur=k===upto,items=Array.isArray(s.items)&&s.items.length?s.items:null;
    box.append(h('section',{class:'wb-step wb-kind-'+(s.kind||'rule')+(cur?' cur':''),'data-step':String(k)},
      h('h4',{},wbText(s.heading)),
      items?items.map((it,j)=>{const e=wbItem(it,cur?j:0);e.dataset.item=String(j);return e})
        :(s.lines||[]).map(l=>h('button',{class:'ln',title:T('Listen'),onclick:()=>wbSpeakDe(l.de)},h('b',{},wbText(l.de)),l.uz?h('span',{},wbText(l.uz)):null))));
  });
}

/* Speaks text and calls done once: when speech ends or fails, or after a time limit, so playback never stalls. */
function wbSay(text,rate,lang,opts,done){
  let fin=false;const finish=ok=>{if(fin)return;fin=true;clearTimeout(wd);done(ok)};
  const wd=setTimeout(()=>finish(false),String(text).length*120+2500);
  speak(text,rate,lang,finish,opts||{});
}
function wbMark(box,k,j){
  box.querySelectorAll('.wb-item.wb-on').forEach(e=>e.classList.remove('wb-on'));
  if(j==null)return;
  const e=box.querySelector('.wb-step[data-step="'+k+'"] [data-item="'+j+'"]');
  if(e){e.classList.add('wb-on');if(e.scrollIntoView)e.scrollIntoView({block:'nearest',behavior:'smooth'})}
}
function wbClearMarks(box){box.querySelectorAll('.wb-on').forEach(e=>e.classList.remove('wb-on'))}
/* Reads one German line and highlights its words as the device voice reaches them. */
function wbSpeakItem(box,k,j,text,rate,alive,onend){
  const el=j==null?null:box.querySelector('.wb-step[data-step="'+k+'"] [data-item="'+j+'"] .wb-de');
  const words=[];
  if(el){el.innerHTML='';let pos=0;
    String(text).split(/( +)/).forEach(tok=>{
      if(!tok)return;
      if(tok[0]===' '){el.append(tok);pos+=tok.length;return}
      const sp=h('span',{class:'wb-w'},wbText(tok));sp.dataset.s=String(pos);sp.dataset.e=String(pos+tok.length);
      el.append(sp);words.push(sp);pos+=tok.length;
    })}
  let cur=null;
  wbSay(text,rate,'de',{onword:ci=>{const sp=words.find(w=>ci>=+w.dataset.s&&ci<+w.dataset.e);
      if(sp&&sp!==cur){if(cur)cur.classList.remove('on');sp.classList.add('on');cur=sp}}},ok=>{
    if(cur)cur.classList.remove('on');
    if(alive())onend(ok);
  });
}
/* Plays step k: the Uzbek summary first, then each German line on the board, one after another. */
function wbPlayStep(box,lesson,k,rate,alive,done){
  const st=lesson.steps[k];
  const parts=(st.items&&st.items.length)
    ?st.items.map((it,j)=>({j,text:it.type==='rule'||it.type==='example'?it.de:''})).filter(p=>p.text)
    :(st.lines||[]).map(l=>({j:null,text:l.de})).filter(p=>p.text);
  const readParts=q=>{
    if(!alive())return;
    if(q>=parts.length)return done();
    const p=parts[q];
    wbMark(box,k,p.j);
    wbSpeakItem(box,k,p.j,p.text,rate,alive,()=>readParts(q+1));
  };
  wbClearMarks(box);
  if(!st.say)return readParts(0);
  wbSay(st.say,rate,'uz',null,()=>{if(alive())readParts(0)});
}
