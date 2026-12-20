/* ---------- Prüfungssimulation: the examination interface ----------
   Original DEUTSCH KOMPASS practice items (not telc material). Sections and times follow the official telc A1 format
   (Hören 20 min, Lesen und Schreiben 45 min, Sprechen 15 min). Objective items are scored here; writing and speaking
   are sent to the AI for practice feedback, which is an estimate and not a telc result.
   Answers are saved to the signed-in user's exam_answers rows (RLS); results to exam_results. */
const EXAM_BANK={
  A1:{sections:[
    {id:'hoeren',name:'Hören',minutes:20,items:[
      {id:'h1',type:'audio',task:'Hören Sie den Text und wählen Sie die richtige Antwort.',audio:'Hallo, ich heiße Anna. Ich komme aus Taschkent.',q:'Woher kommt Anna?',options:['Berlin','Taschkent','Wien'],answer:1},
      {id:'h2',type:'audio',task:'Hören Sie den Text und wählen Sie die richtige Antwort.',audio:'Der Bus fährt um acht Uhr. Er kommt um halb neun an.',q:'Wann fährt der Bus?',options:['um sieben Uhr','um acht Uhr','um halb neun'],answer:1},
      {id:'h3',type:'audio',task:'Hören Sie den Text und wählen Sie die richtige Antwort.',audio:'Ich habe einen Bruder und zwei Schwestern.',q:'Wie viele Geschwister hat die Person?',options:['Eine Schwester','Drei Geschwister','Zwei Brüder'],answer:1},
      {id:'h4',type:'audio',task:'Hören Sie den Text und wählen Sie die richtige Antwort.',audio:'Am Samstag gehe ich ins Kino. Kommst du mit?',q:'Wohin geht die Person am Samstag?',options:['in die Schule','ins Kino','in den Park'],answer:1},
      {id:'h5',type:'audio',task:'Hören Sie den Text und wählen Sie die richtige Antwort.',audio:'Die Apotheke ist neben dem Supermarkt, links.',q:'Wo ist die Apotheke?',options:['rechts vom Supermarkt','links vom Supermarkt','am Bahnhof'],answer:1},
      {id:'h6',type:'audio',task:'Hören Sie den Text und wählen Sie die richtige Antwort.',audio:'Mein Handy ist kaputt. Ich brauche ein neues.',q:'Was braucht die Person?',options:['ein Buch','ein Handy','ein Auto'],answer:1}
    ]},
    {id:'lesen',name:'Lesen und Schreiben',minutes:45,items:[
      {id:'l1',type:'single',task:'Lesen Sie die Nachricht und antworten Sie.',text:'Liebe Lena, ich bin am Montag nicht im Büro. Ich bin beim Arzt. Bitte rufe Herrn Schmidt an. Danke, Tom.',q:'Wo ist Tom am Montag?',options:['im Büro','beim Arzt','zu Hause'],answer:1},
      {id:'l2',type:'single',task:'Lesen Sie die Nachricht und antworten Sie.',text:'Liebe Lena, ich bin am Montag nicht im Büro. Ich bin beim Arzt. Bitte rufe Herrn Schmidt an. Danke, Tom.',q:'Was soll Lena tun?',options:['Herrn Schmidt anrufen','Tom anrufen','zum Arzt gehen'],answer:0},
      {id:'l3',type:'multi',task:'Lesen Sie die Information. Kreuzen Sie alle richtigen Aussagen an.',text:'Café Sonne: Frühstück 8–11 Uhr, Mittagessen 12–15 Uhr. Kaffee und Kuchen den ganzen Tag. WLAN kostenlos. Hunde sind nicht erlaubt.',options:['Frühstück gibt es bis 11 Uhr.','Man kann um 20 Uhr frühstücken.','Das WLAN kostet nichts.','Hunde sind willkommen.'],answer:[0,2]},
      {id:'l4',type:'match',task:'Ordnen Sie jede Frage der richtigen Antwort zu.',text:'Markt: samstags 8–13 Uhr. Bahnhof: am Ende der Straße. Brot kaufen Sie in der Bäckerei.',rows:['Wo kaufe ich Brot?','Wann ist der Markt offen?','Wo ist der Bahnhof?'],options:['Bei der Bäckerei','Samstags von 8 bis 13 Uhr','Am Ende der Straße','Im Park'],answer:[0,1,2]},
      {id:'l5',type:'text',task:'Ergänzen Sie das Verb in der richtigen Form.',q:'Ich ___ aus Usbekistan. (kommen)',answers:['komme']},
      {id:'l6',type:'text',task:'Ergänzen Sie das Verb in der richtigen Form.',q:'Er ___ gern Tee. (trinken)',answers:['trinkt']},
      {id:'s1',type:'write',task:'Schreiben Sie eine kurze Nachricht an Ihren Freund: Sie können am Samstag nicht ins Kino kommen. Nennen Sie den Grund und machen Sie einen Vorschlag.',min:20},
      {id:'s2',type:'write',task:'Schreiben Sie drei Sätze über Ihre Familie: Wer gehört dazu, wo wohnen sie und was machen Sie zusammen?',min:20}
    ]},
    {id:'sprechen',name:'Sprechen',minutes:15,items:[
      {id:'p1',type:'speak',task:'Stellen Sie sich vor: Ihr Name, Ihre Herkunft und Ihr Wohnort.',prompt:'Sprechen Sie 3–4 Sätze.'},
      {id:'p2',type:'speak',task:'Beschreiben Sie Ihren Tag: Was machen Sie morgens und abends?',prompt:'Sprechen Sie 3–4 Sätze.'},
      {id:'p3',type:'speak',task:'Ihr Partner fragt: „Was machst du am Wochenende?“ Antworten Sie.',prompt:'Antworten Sie mit ganzen Sätzen.'}
    ]}
  ]}
};

const examBankFor=code=>EXAM_BANK[code]||null;
/* Four skill sections for the Mock Test. Lesen and Schreiben come from the same bank section and are split here.
   Times are DEUTSCH KOMPASS practice timings (A1 total 45 min for Lesen and Schreiben, as in the official format). */
const EXAM_ORDER=['lesen','hoeren','schreiben','sprechen'];
const EXAM_SKILLS=[
  {id:'lesen',name:'Lesen',desc:'Texte lesen und Fragen beantworten.'},
  {id:'hoeren',name:'Hören',desc:'Audio hören und Fragen beantworten.'},
  {id:'schreiben',name:'Schreiben',desc:'Kurze Texte schreiben, mit KI-Feedback.'},
  {id:'sprechen',name:'Sprechen',desc:'Sprechen mit dem Mikrofon, mit KI-Feedback.'}
];
function examSkillBank(code,skill){
  const base=EXAM_BANK[code];if(!base)return null;
  const find=id=>base.sections.find(s=>s.id===id);
  const lesen=find('lesen').items;
  const secs={
    lesen:{id:'lesen',name:'Lesen',minutes:25,items:lesen.filter(it=>it.type!=='write')},
    hoeren:{id:'hoeren',name:'Hören',minutes:20,items:find('hoeren').items},
    schreiben:{id:'schreiben',name:'Schreiben',minutes:20,items:lesen.filter(it=>it.type==='write')},
    sprechen:{id:'sprechen',name:'Sprechen',minutes:15,items:find('sprechen').items}
  };
  return {sections:(skill?[skill]:EXAM_ORDER).map(id=>secs[id])};
}
const examNorm=s=>String(s||'').toLowerCase().replace(/[.,!?;:„“"‘’']/g,'').replace(/\s+/g,' ').trim();
const examWords=s=>String(s||'').trim().split(/\s+/).filter(Boolean).length;
const examFmt=sec=>{const m=Math.floor(sec/60),s=Math.max(0,sec%60);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')};
function examUid(token){try{const p=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p)).sub}catch(e){return null}}
async function sbRest(method,path,body,extra){
  const tk=await cloud.token();if(!tk)throw new Error('signin');
  const headers=Object.assign({'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk,Prefer:'return=representation'},extra||{});
  const r=await fetch(SB_URL+'/rest/v1/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  if(r.status===401){cloud.set(null);throw new Error('signin')}
  const txt=await r.text();
  if(!r.ok)throw new Error('db '+r.status);
  return txt?JSON.parse(txt):null;
}
let EXAM_TIMER=null;
const examStopTimer=()=>{if(EXAM_TIMER){clearInterval(EXAM_TIMER);EXAM_TIMER=null}};

/* ---- scoring of objective items (practice scoring; writing and speaking are not scored here) ---- */
function examScore(item,v){
  const val=v?v.v:undefined;
  if(item.type==='single'||item.type==='audio'){const ok=val===item.answer;return{ok,pts:ok?1:0,max:1}}
  if(item.type==='multi'){const a=Array.isArray(val)?val.slice().sort():[];const b=item.answer.slice().sort();const ok=a.length===b.length&&a.every((x,i)=>x===b[i]);return{ok,pts:ok?1:0,max:1}}
  if(item.type==='match'){const m=val||{};let p=0;item.rows.forEach((_,k)=>{if(m[k]===item.answer[k])p++});return{ok:p===item.rows.length,pts:p,max:item.rows.length}}
  if(item.type==='text'){const ok=item.answers.map(examNorm).includes(examNorm(val));return{ok,pts:ok?1:0,max:1}}
  return{ok:null,pts:0,max:0};
}
const examShow=(item,v)=>{
  if(v===undefined||v===null)return '—';
  if(item.type==='single'||item.type==='audio')return item.options[v]??'—';
  if(item.type==='multi')return (Array.isArray(v)&&v.length)?v.map(i=>item.options[i]).join(' · '):'—';
  if(item.type==='match')return item.rows.map((r,k)=>r+' → '+(item.options[(v||{})[k]]??'—')).join(' · ');
  if(item.type==='text')return String(v||'—');
  return String(v||'—');
};
const examCorrect=item=>{
  if(item.type==='single'||item.type==='audio')return item.options[item.answer];
  if(item.type==='multi')return item.answer.map(i=>item.options[i]).join(' · ');
  if(item.type==='match')return item.rows.map((r,k)=>r+' → '+item.options[item.answer[k]]).join(' · ');
  if(item.type==='text')return item.answers[0];
  return '';
};

/* ---- entry: from the level picker (after the rules and both confirmations) ---- */
async function examStart(L,opts){
  opts=opts||{};
  const root=$('exam');if(!root)return;
  const bank=examSkillBank(L.code,opts.skill||null);
  if(!bank){
    root.innerHTML='';
    root.append(h('div',{class:'card'},h('div',{class:'k',text:'Noch nicht verfügbar'}),
      h('p',{text:'Die Aufgaben für '+L.name+' sind noch in Vorbereitung.'}),
      h('div',{class:'row'},h('button',{class:'b alt',text:'← Zurück',onclick:()=>vExam(L.code,opts.skill||null)}))));
    return;
  }
  if(!cloud.get()){
    root.innerHTML='';
    root.append(h('div',{class:'ptitle',style:'margin-top:0'},h('h1',{text:'Prüfungssimulation'}),h('p',{text:'Melden Sie sich an. Ihre Antworten und Ergebnisse werden in Ihrem Konto gespeichert.'})),cloudCard(()=>examStart(L,opts)));
    return;
  }
  const mode=opts.skill?'skill':'full';
  const lvl=L.code.replace('·','');
  root.innerHTML='';
  root.append(h('div',{class:'card'},h('div',{class:'k',text:'Wird vorbereitet…'}),h('p',{text:'Der Versuch wird geladen. Der Timer startet erst mit dem jeweiligen Abschnitt.'})));
  try{
    const uid=examUid((await cloud.token())||'');
    // Resume an unfinished attempt of the same level, mode and skill (after a reload or on another visit).
    const open=(await sbRest('GET','exam_attempts?select=*&user_id=eq.'+uid+'&level=eq.'+lvl+'&mode=eq.'+mode+'&status=eq.in_progress&order=started_at.desc&limit=5'))||[];
    const row=open.find(r=>(r.skill||null)===(opts.skill||null));
    if(row){
      const saved=(await sbRest('GET','exam_answers?select=item_id,answer&attempt_id=eq.'+row.id))||[];
      const answers={};saved.forEach(r=>{answers[r.item_id]=r.answer});
      const dl=row.deadlines||{},ends=dl.ends||{},done=dl.done||{};
      const now=Date.now();
      const S={L,level:L,bank,uid,mode,skill:opts.skill||null,attemptId:row.id,cur:0,idx:0,answers,dirty:{},locked:{},expired:{},secEnd:{},started:new Date(row.started_at).getTime()||Date.now(),saveState:'saved'};
      bank.sections.forEach((_,i)=>{
        if(ends[i]!==undefined)S.secEnd[i]=Number(ends[i]);
        const over=S.secEnd[i]!==undefined&&S.secEnd[i]<=now;
        if(done[i]||over){S.locked[i]=true;if(over&&!done[i])S.expired[i]=true}
      });
      const first=bank.sections.findIndex((_,i)=>!S.locked[i]);
      if(first<0){examSubmit(S);return}
      S.cur=first;
      examRender(S);
      return;
    }
    const total=bank.sections.reduce((a,s)=>a+s.minutes*60,0);
    const created=(await sbRest('POST','exam_attempts',{user_id:uid,level:lvl,status:'in_progress',time_limit_s:total,mode,skill:opts.skill||null,deadlines:{}}))[0];
    const S={L,level:L,bank,uid,mode,skill:opts.skill||null,attemptId:created.id,cur:0,idx:0,answers:{},dirty:{},locked:{},expired:{},secEnd:{},started:Date.now(),saveState:'saved'};
    examRender(S);
  }catch(e){
    root.innerHTML='';
    root.append(h('div',{class:'card'},h('div',{class:'k',text:'Fehler'}),h('p',{text:e.message==='signin'?'Bitte melden Sie sich erneut an.':'Der Versuch konnte nicht geladen werden. Prüfen Sie Ihre Verbindung.'}),h('button',{class:'b alt',text:'← Zurück',onclick:()=>vExam(L.code,opts.skill||null)})));
  }
}

/* ---- autosave: changed answers are written to exam_answers (debounced) ---- */
let EXAM_SAVE_T=null;
function examMarkDirty(S,id){S.dirty[id]=true;S.saveState='pending';examUi(S);clearTimeout(EXAM_SAVE_T);EXAM_SAVE_T=setTimeout(()=>examSave(S),700)}
async function examSave(S){
  const ids=Object.keys(S.dirty);if(!ids.length)return;
  const rows=ids.map(id=>({attempt_id:S.attemptId,user_id:S.uid,item_id:id,answer:S.answers[id]===undefined?{v:null}:S.answers[id],updated_at:new Date().toISOString()}));
  S.dirty={};
  try{await sbRest('POST','exam_answers?on_conflict=attempt_id,item_id',rows,{Prefer:'resolution=merge-duplicates,return=minimal'});S.saveState='saved'}
  catch(e){ids.forEach(id=>S.dirty[id]=true);S.saveState='error'}
  examUi(S);
}

/* ---- the screen ---- */
function examUi(S){const el=document.getElementById('ex-save');if(!el)return;el.textContent=S.saveState==='saved'?'Gespeichert':S.saveState==='pending'?'Speichern…':'Speichern fehlgeschlagen — erneut versucht';
  const bar=document.getElementById('ex-prog');if(bar){const all=S.bank.sections.flatMap(s=>s.items);const done=all.filter(it=>examAnswered(S,it)).length;bar.style.width=Math.round(done/all.length*100)+'%'}}
/* Saves section deadlines and finished sections so a reload resumes with the correct remaining time. */
function examPersist(S){
  if(!S.attemptId)return;
  const done={};Object.keys(S.locked).forEach(k=>{if(S.locked[k])done[k]=true});
  sbRest('PATCH','exam_attempts?id=eq.'+S.attemptId,{deadlines:{ends:S.secEnd,done}},{Prefer:'return=minimal'}).catch(()=>{});
}
/* Sections are taken in order: the next one opens only after the current one is finished or its time is up. */
function examGoSection(S,i){S.cur=i;S.idx=0;examRender(S)}
function examFinishSection(S){
  S.locked[S.cur]=true;examStopTimer();examPersist(S);
  examGoSection(S,S.cur+1);
}
function examRender(S){
  const root=$('exam');if(!root)return;
  examStopTimer();
  const sec=S.bank.sections[S.cur];
  if(!S.secEnd[S.cur]&&!S.locked[S.cur]){S.secEnd[S.cur]=Date.now()+sec.minutes*60000;examPersist(S)}
  const locked=!!S.locked[S.cur];
  const expired=!!S.expired[S.cur];
  const last=S.cur===S.bank.sections.length-1;
  const item=sec.items[S.idx];
  const tabOk=i=>i===S.cur||(i===S.cur+1&&S.locked[S.cur]);
  root.innerHTML='';
  const timer=h('div',{class:'ex-timer',id:'ex-timer',text:''});
  root.append(
    h('div',{class:'ex-sim-head'},
      h('div',{},h('small',{class:'muted',text:(S.mode==='full'?'Full Mock':'Einzeltraining')+' · telc Deutsch '+S.level.code+' · Simulation'}),h('div',{class:'ex-sec',text:sec.name})),
      timer,
      h('small',{id:'ex-save',class:'muted'})),
    h('div',{class:'ex-bar'},h('i',{id:'ex-prog',style:'width:0%'})),
    h('div',{class:'segc',role:'tablist'},...S.bank.sections.map((s,i)=>h('button',{class:(i===S.cur?'on':''),text:s.name,...(tabOk(i)?{}:{disabled:''}),onclick:()=>{if(tabOk(i)&&i!==S.cur)examGoSection(S,i)}}))),
    h('div',{class:'ex-sim'},
      h('nav',{class:'ex-nav',"aria-label":'Aufgaben'},...sec.items.map((it,k)=>h('button',{class:(k===S.idx?'cur ':'')+(examAnswered(S,it)?'done':''),text:String(k+1),onclick:()=>{S.idx=k;examRender(S)}}))),
      h('div',{class:'ex-main card'},
        locked?h('div',{class:'ex-lock',text:expired?'Die Zeit für diesen Abschnitt ist abgelaufen. Die Antworten sind gesperrt.':'Dieser Abschnitt ist abgeschlossen. Die Antworten sind gesperrt.'}):null,
        item?examItem(S,item,locked):h('p',{text:'Keine Aufgaben.'}),
        h('div',{class:'row ex-foot'},
          h('button',{class:'b alt',text:'← Zurück',...(S.idx===0?{disabled:''}:{}),onclick:()=>{S.idx=Math.max(0,S.idx-1);examRender(S)}}),
          h('button',{class:'b alt',text:'Weiter →',...(S.idx>=sec.items.length-1?{disabled:''}:{}),onclick:()=>{S.idx=Math.min(sec.items.length-1,S.idx+1);examRender(S)}}),
          (!locked&&!last)?h('button',{class:'b alt',text:'Abschnitt abschließen',onclick:()=>examFinishSection(S)}):null,
          h('button',{class:'b',text:'Prüfung abgeben',onclick:()=>examConfirmSubmit(S)})))));
  examUi(S);
  const tick=()=>{
    const left=Math.max(0,Math.round((S.secEnd[S.cur]-Date.now())/1000));
    const t=document.getElementById('ex-timer');if(t)t.textContent=examFmt(left);
    if(left<=0&&!S.locked[S.cur]){
      S.locked[S.cur]=true;S.expired[S.cur]=true;examStopTimer();examPersist(S);
      if(!last)examGoSection(S,S.cur+1);else examSubmit(S);
    }
  };
  tick();EXAM_TIMER=setInterval(tick,1000);
}
const examAnswered=(S,it)=>{const w=S.answers[it.id];const v=w&&w.v;return v!==undefined&&v!==null&&v!==''&&!(Array.isArray(v)&&!v.length)&&!(typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===0)};

function examItem(S,item,locked){
  const set=(v)=>{S.answers[item.id]=v;examMarkDirty(S,item.id)};
  const cur=S.answers[item.id];
  const dis=locked?{disabled:''}:{};
  const card=[];
  card.push(h('div',{class:'ex-task',text:item.task}));
  if(item.text)card.push(h('p',{class:'ex-text',text:item.text}));
  if(item.type==='audio'){
    const plays=S.plays=S.plays||{};const n=plays[item.id]||0;const max=2;
    const wave=h('div',{class:'wave',id:'ex-wave'},...[1,2,3,4,5,6,7].map(()=>h('i')));
    const bar=h('i',{class:'ex-aprog',id:'ex-aprog'});
    const btn=h('button',{class:'b',text:'Abspielen ('+(max-n)+' von '+max+' übrig)',...((n>=max||locked)?{disabled:''}:{}),onclick:()=>{
      plays[item.id]=(plays[item.id]||0)+1;btn.setAttribute('disabled','');btn.textContent='Wird abgespielt…';wave.classList.add('on');
      const est=Math.max(2500,item.audio.length*75);bar.style.transition='width '+est+'ms linear';bar.style.width='100%';
      speak(item.audio,.9,'de',()=>{wave.classList.remove('on');examRender(S)});
    }});
    card.push(h('div',{class:'ex-audio'},btn,wave,h('div',{class:'ex-abar'},bar)));
    card.push(h('small',{class:'muted',text:'Der Text wird nur '+max+' Mal abgespielt. Die Wiedergabe nutzt die Stimme Ihres Geräts.'}));
  }
  if(item.q)card.push(h('p',{class:'ex-q',text:item.q}));
  if(item.type==='single'||item.type==='audio'){
    card.push(h('div',{class:'ex-opts'},...item.options.map((o,i)=>{
      const inp=h('input',{type:'radio',name:'q-'+item.id,value:String(i),...dis});inp.checked=cur&&cur.v===i;
      inp.onchange=()=>set({v:i});
      return h('label',{class:'ex-opt'},inp,h('span',{text:o}))})));
  }
  if(item.type==='multi'){
    const sel=new Set(Array.isArray(cur&&cur.v)?cur.v:[]);
    card.push(h('div',{class:'ex-opts'},...item.options.map((o,i)=>{
      const inp=h('input',{type:'checkbox',...dis});inp.checked=sel.has(i);
      inp.onchange=()=>{if(inp.checked)sel.add(i);else sel.delete(i);set({v:[...sel].sort()})};
      return h('label',{class:'ex-opt'},inp,h('span',{text:o}))})));
  }
  if(item.type==='match'){
    const m=(cur&&cur.v)||{};
    card.push(h('div',{class:'ex-match'},...item.rows.map((r,k)=>{
      const sel=h('select',{'aria-label':r,...dis},h('option',{value:''},tn('— wählen —')),...item.options.map((o,i)=>h('option',{value:String(i)},tn(o))));
      if(m[k]!==undefined)sel.value=String(m[k]);
      sel.onchange=()=>{const nm=Object.assign({},(S.answers[item.id]||{}).v||{});if(sel.value==='')delete nm[k];else nm[k]=Number(sel.value);set({v:nm})};
      return h('div',{class:'ex-mrow'},h('span',{text:r}),sel)})));
  }
  if(item.type==='text'){
    const inp=h('input',{type:'text',class:'ex-input','aria-label':item.q,autocomplete:'off',...dis});inp.value=cur&&cur.v?cur.v:'';
    inp.oninput=()=>set({v:inp.value.trim()});
    card.push(inp);
  }
  if(item.type==='write'){
    const ta=h('textarea',{class:'ex-write',rows:'8','aria-label':'Ihre Antwort',placeholder:'Schreiben Sie hier auf Deutsch…',...dis});ta.value=cur&&cur.v?cur.v:'';
    const cnt=h('small',{class:'muted'});const upd=()=>{const w=examWords(ta.value);cnt.textContent=w+' Wörter · mindestens '+item.min};upd();
    ta.oninput=()=>{set({v:ta.value});upd()};
    card.push(ta,cnt);
  }
  if(item.type==='speak'){
    const ta=h('textarea',{class:'ex-write',rows:'4','aria-label':'Ihre Antwort (Text)',placeholder:'Sie können auch tippen…',...dis});ta.value=cur&&cur.v?cur.v:'';
    ta.oninput=()=>set({v:ta.value});
    const st=h('small',{class:'muted',text:'Sprechen Sie, dann prüft die KI Ihren Text. Die Aussprache wird nicht bewertet.'});
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const mic=h('button',{class:'b alt',text:SR?'Mikrofon starten':'Mikrofon nicht verfügbar',...((!SR||locked)?{disabled:''}:{}),onclick:()=>{
      const rec=new SR();rec.lang='de-DE';rec.interimResults=false;
      rec.onresult=e=>{const t=Array.from(e.results).map(r=>r[0].transcript).join(' ');ta.value=((ta.value?ta.value+' ':'')+t).trim();set({v:ta.value})};
      rec.onend=()=>{mic.textContent='Mikrofon starten'};
      mic.textContent='Ich höre zu…';try{rec.start()}catch(e){mic.textContent='Mikrofon starten'}
    }});
    card.push(h('div',{class:'row'},mic),ta,st);
  }
  card.push(h('small',{class:'muted',text:item.prompt||''}));
  return h('div',{class:'ex-item'},...card);
}

/* ---- submit: confirmation, objective scoring, AI practice feedback, saving ---- */
function examConfirmSubmit(S){
  const root=$('exam');if(!root)return;
  const box=h('div',{class:'card'},h('div',{class:'k',text:'Prüfung abgeben'}),
    h('p',{text:'Nach der Abgabe können Sie keine Antworten mehr ändern. Die Ergebnisse werden in Ihrem Verlauf gespeichert.'}),
    h('div',{class:'row'},h('button',{class:'b',text:'Jetzt abgeben',onclick:()=>examSubmit(S)}),h('button',{class:'b alt',text:'Zurück zur Prüfung',onclick:()=>examRender(S)})));
  root.innerHTML='';root.append(box);
}
async function examSubmit(S){
  const root=$('exam');if(!root)return;
  examStopTimer();
  root.innerHTML='';
  const wait=h('div',{class:'card'},h('div',{class:'k',text:'Auswertung läuft'}),h('p',{id:'ex-wait',text:'Die Antworten werden gespeichert und ausgewertet…'}));
  root.append(wait);
  try{
    await examSave(S);
    const all=S.bank.sections.flatMap(s=>s.items);
    const items={};const sections={};
    let pts=0,max=0;
    S.bank.sections.forEach(s=>{sections[s.id]={pts:0,max:0,name:s.name}});
    const secOf={};S.bank.sections.forEach(s=>s.items.forEach(it=>secOf[it.id]=s.id));
    for(const it of all){
      const v=S.answers[it.id]!==undefined?S.answers[it.id]:undefined;
      if(it.type==='write'||it.type==='speak'){
        const text=(v&&v.v)||'';
        items[it.id]={type:it.type,your:text,ai:null};
        if(text.trim()){
          const el=document.getElementById('ex-wait');if(el)el.textContent='KI gibt Praxisfeedback zu '+it.id+'…';
          try{items[it.id].ai=await examFeedback(it,text,S.level.code)}catch(e){items[it.id].aiError=true}
        }
        continue;
      }
      const sc=examScore(it,v);
      pts+=sc.pts;max+=sc.max;
      sections[secOf[it.id]].pts+=sc.pts;sections[secOf[it.id]].max+=sc.max;
      items[it.id]={type:it.type,ok:sc.ok,pts:sc.pts,max:sc.max,your:examShow(it,v&&v.v),correct:examCorrect(it)};
    }
    const percent=max?Math.round(pts/max*10000)/100:0;
    const spent=Math.round((Date.now()-S.started)/1000);
    const feedback={items,task:{}};
    await sbRest('POST','exam_results',{attempt_id:S.attemptId,user_id:S.uid,objective_points:pts,objective_max:max,percent,section_scores:sections,time_spent_s:spent,feedback},{Prefer:'return=minimal'});
    await sbRest('PATCH','exam_attempts?id=eq.'+S.attemptId,{status:'submitted',finished_at:new Date().toISOString()},{Prefer:'return=minimal'});
    examShowResult(S.attemptId,S.level,true);
  }catch(e){
    root.innerHTML='';
    root.append(h('div',{class:'card'},h('div',{class:'k',text:'Fehler'}),h('p',{text:'Die Abgabe konnte nicht gespeichert werden. Ihre Antworten bleiben erhalten. Versuchen Sie es erneut.'}),h('button',{class:'b',text:'Erneut versuchen',onclick:()=>examSubmit(S)})));
  }
}
async function examFeedback(item,text,level){
  const tk=await cloud.token();if(!tk)throw new Error('signin');
  const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},
    body:JSON.stringify({mode:item.type==='speak'?'exam_speak':'exam_write',level,task:item.task+' '+(item.prompt||''),messages:[{role:'user',content:text}]})});
  const d=await r.json().catch(()=>({}));
  if(r.status===401){cloud.set(null);throw new Error('signin')}
  if(!r.ok||!d.feedback)throw new Error(d.error||'api');
  return d.feedback;
}

/* ---- results (after submit, and from history) ---- */
async function examShowResult(attemptId,level,justSubmitted){
  const root=$('exam');if(!root)return;
  root.innerHTML='';
  try{
    const rows=await sbRest('GET','exam_results?attempt_id=eq.'+attemptId+'&select=*');
    const r=rows&&rows[0];
    if(!r){root.append(h('div',{class:'card',text:'Kein Ergebnis gefunden.'}));return}
    const fb=r.feedback||{};const items=fb.items||{};
    const secs=r.section_scores||{};
    const weak=Object.values(secs).filter(s=>s.max&&s.pts/s.max<0.6).map(s=>s.name);
    root.append(
      h('button',{class:'b alt',text:'← Prüfungsvorbereitung',onclick:()=>nav('mock')}),
      h('div',{class:'ptitle',style:'margin-top:14px'},h('h1',{text:'Ergebnis'}),h('p',{text:justSubmitted?'Ihre Prüfung ist abgegeben.':'Frühere Prüfung'})),
      h('div',{class:'tiles ex-res-tiles'},
        h('div',{class:'tile'},h('small',{text:'Punkte (objektiv)'}),h('b',{text:r.objective_points+' / '+r.objective_max})),
        h('div',{class:'tile'},h('small',{text:'Prozent'}),h('b',{text:r.percent+' %'})),
        h('div',{class:'tile'},h('small',{text:'Zeit'}),h('b',{text:examFmt(r.time_spent_s)}))),
      h('div',{class:'card'},h('div',{class:'k',text:'Abschnitte'}),
        examTab(['Abschnitt','Punkte'],Object.values(secs).map(s=>[s.name,s.max?s.pts+' / '+s.max:'nur KI-Feedback']))),
      h('div',{class:'card'},h('div',{class:'k',text:'Verbesserung nötig'}),
        h('p',{text:weak.length?('Üben Sie besonders: '+weak.join(', ')+'.'):'Alle Abschnitte liegen bei 60 % oder mehr.'}),
        h('div',{class:'row'},h('button',{class:'b alt',text:'Lesen und Hören üben',onclick:()=>nav('learn')}),h('button',{class:'b alt',text:'Aqlli mashq',onclick:()=>nav('practice')}))),
      h('div',{class:'card'},h('div',{class:'k',text:'Aufgaben'}),
        ...Object.entries(items).filter(([id,x])=>x.type!=='write'&&x.type!=='speak').map(([id,x])=>h('div',{class:'ex-res-row '+(x.ok?'ok':'no')},
          h('b',{text:(x.ok?'✓ ':'✗ ')+id.toUpperCase()}),h('small',{text:'Ihre Antwort: '+(x.your||'—')}),x.ok?null:h('small',{text:'Richtig: '+(x.correct||'—')})))),
      h('div',{class:'card'},h('div',{class:'k',text:'Schreiben und Sprechen · KI-Praxisfeedback'}),
        h('p',{class:'muted',text:'Das ist eine Schätzung zur Übung, kein offizielles telc-Ergebnis.'}),
        ...Object.entries(items).filter(([id,x])=>x.type==='write'||x.type==='speak').map(([id,x])=>examAiBlock(id,x))),
      h('div',{class:'row'},h('button',{class:'b',text:'Neue Prüfung',onclick:()=>nav('mock')}),h('button',{class:'b alt',text:'Verlauf',onclick:()=>examHistory()})));
  }catch(e){
    root.append(h('div',{class:'card'},h('p',{text:e.message==='signin'?'Bitte melden Sie sich erneut an.':'Das Ergebnis konnte nicht geladen werden.'})));
  }
}
const S_LEVEL_CODE=lv=>(lv&&lv.code)||(typeof lv==='string'?lv:'A1');
function examAiBlock(id,x){
  if(!x.your||!x.your.trim())return h('div',{class:'ex-res-row'},h('b',{text:id.toUpperCase()}),h('small',{text:'Keine Antwort abgegeben.'}));
  if(!x.ai)return h('div',{class:'ex-res-row'},h('b',{text:id.toUpperCase()}),h('small',{text:'Feedback ist gerade nicht verfügbar.'}));
  const f=x.ai;
  return h('div',{class:'ex-res-row ai'},
    h('b',{text:id.toUpperCase()+' · '+(x.type==='speak'?'Sprechen':'Schreiben')}),
    h('small',{text:'Aufgabe '+f.scores.task+'/5 · Grammatik '+f.scores.grammar+'/5 · Wortschatz '+f.scores.vocabulary+'/5 · Satzbau '+f.scores.structure+'/5 · Zusammenhang '+f.scores.coherence+'/5'}),
    h('small',{text:f.comments.task}),h('small',{text:f.comments.grammar}),h('small',{text:f.comments.vocabulary}),h('small',{text:f.comments.structure}),h('small',{text:f.comments.coherence}),
    ...(f.corrections||[]).map(c=>h('small',{text:'„'+c.wrong+'“ → „'+c.right+'“ · '+c.why_uz})),
    h('small',{text:f.tip_uz}),
    h('small',{class:'muted',text:f.disclaimer}));
}

/* ---- history: previous attempts from the signed-in account ---- */
async function examHistory(){
  const root=$('exam');if(!root)return;
  if(!cloud.get()){root.innerHTML='';root.append(cloudCard(()=>examHistory()));return}
  root.innerHTML='';
  root.append(h('button',{class:'b alt',text:'← Prüfungsvorbereitung',onclick:()=>nav('mock')}),h('div',{class:'ptitle',style:'margin-top:14px'},h('h1',{text:'Prüfungsverlauf'})),h('div',{id:'ex-hist',text:'Lädt…'}));
  try{
    const rows=await sbRest('GET','exam_attempts?select=id,level,status,started_at,finished_at,exam_results(objective_points,objective_max,percent)&order=created_at.desc&limit=30');
    const box=document.getElementById('ex-hist');if(!box)return;box.innerHTML='';
    if(!rows||!rows.length){box.append(h('div',{class:'card',text:'Sie haben noch keine Prüfung abgelegt.'}));return}
    box.append(examTab(['Datum','Niveau','Status','Ergebnis',''],rows.map(a=>{
      const res=Array.isArray(a.exam_results)?a.exam_results[0]:a.exam_results;
      const st=a.status==='submitted'?'abgegeben':a.status==='abandoned'?'abgebrochen':'nicht abgegeben';
      return [fmt(a.started_at),a.level,st,res?res.objective_points+' / '+res.objective_max+' ('+res.percent+' %)':'—',''];
    })));
    // open buttons, one per row (the table above is a summary)
    rows.forEach(a=>{box.append(h('div',{class:'row'},h('button',{class:'b alt',text:'Ergebnis öffnen · '+fmt(a.started_at)+' · '+a.level,onclick:()=>{ if(a.status!=='submitted')return toast('Diese Prüfung wurde nicht abgegeben.');examShowResult(a.id,{code:a.level},false)}})))});
  }catch(e){const box=document.getElementById('ex-hist');if(box)box.textContent='Der Verlauf konnte nicht geladen werden.'}
}
