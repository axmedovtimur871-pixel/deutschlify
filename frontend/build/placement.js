/* ---------- Placement exam, onboarding, results, roadmap (student) ----------
   Every write goes through a database function (start, save, submit). Correct answers are never sent to the browser.
   The CEFR result is an estimated placement level, not an official certificate. */
const PL_SKILL={reading:'Lesen',listening:'Hören',writing:'Schreiben',speaking:'Sprechen'};
const PL_TYPE={single_choice:'Bitta to‘g‘ri javob',multiple_choice:'Ko‘p to‘g‘ri javob',true_false:'To‘g‘ri / Noto‘g‘ri',fill_blank:'Bo‘sh joyni to‘ldiring',matching:'Juftlang',free_text:'Matn yozing',speaking_prompt:'Gapiring (yozib olinadi)'};
const PL_DISCLAIMER='Bu taxminiy joylashtirish darajasi. Rasmiy til sertifikati emas.';
let PL_STATUS=null, PL_REC=null, PL_STATE=null;
const plUid=()=>(curUser()||{}).id;

/* Authenticated file fetch (private buckets): returns an object URL. */
async function plFileUrl(bucket,path){
  const tk=await cloud.token();
  const r=await fetch(SB_URL+'/storage/v1/object/authenticated/'+bucket+'/'+path,{headers:{apikey:SB_KEY,Authorization:'Bearer '+tk}});
  if(!r.ok)throw new Error('file '+r.status);
  return URL.createObjectURL(await r.blob());
}
async function plUpload(bucket,path,file,type){
  const tk=await cloud.token();
  const r=await fetch(SB_URL+'/storage/v1/object/'+bucket+'/'+path,{method:'POST',
    headers:{apikey:SB_KEY,Authorization:'Bearer '+tk,'x-upsert':'true','Content-Type':type||file.type||'application/octet-stream'},body:file});
  if(!r.ok)throw new Error('upload '+r.status);
}
function plShuffle(a){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r}

/* Onboarding status (cached). Students see the welcome card once; skipping keeps a reminder. */
async function plLoadStatus(){
  if(PL_STATUS!==null)return PL_STATUS;
  const uid=plUid();if(!uid)return null;
  try{const rows=await sbRest('GET','profiles?id=eq.'+uid+'&select=placement_status,placement_retake_allowed');PL_STATUS=rows&&rows[0]||{placement_status:'none'}}
  catch(e){PL_STATUS={placement_status:'none'}}
  return PL_STATUS;
}
function plMountOnboarding(){
  const dash=document.getElementById('dash');
  if(!dash||dash.querySelector(':scope > .pl-onb')||!cloud.get()||!curUser())return;
  if(PL_STATUS===null){plLoadStatus().then(()=>{PL_STATUS&&plMountOnboarding()});return}
  if(PL_STATUS.placement_status==='taken'){
    const card=h('div',{class:'pl-onb pl-banner'},h('b',{text:'Mening o‘quv yo‘lim'}),
      h('button',{class:'b alt',type:'button',text:'Ochish',onclick:()=>nav('placement')}));
    dash.prepend(card);return;
  }
  const welcome=h('div',{class:'pl-onb card kit-welcome'},
    h('small',{class:'tr',text:'Xush kelibsiz'}),
    h('h3',{text:'Deutsch Kompass’ga xush kelibsiz!'}),
    h('p',{text:'Keling, nemis tili darajangizni aniqlaymiz va sizga individual o‘quv rejasi tuzamiz.'}),
    h('p',{class:'tr',text:'Imtihon Lesen, Hören, Schreiben va Sprechen bo‘limlaridan iborat. Natijada taxminiy daraja va shaxsiy o‘quv yo‘li olasiz.'}),
    h('div',{class:'pl-actions'},
      h('button',{class:'b',type:'button',text:'Imtihonni boshlash',onclick:()=>nav('placement')}),
      PL_STATUS.placement_status==='none'?h('button',{class:'b alt',type:'button',text:'Hozircha o‘tkazib yuborish',onclick:async()=>{
        try{await sbRest('POST','rpc/placement_skip',{});PL_STATUS={placement_status:'skipped',placement_retake_allowed:false};dash.querySelector('.pl-onb')?.remove();toast('Keyin istalgan vaqtda topshirishingiz mumkin');plMountOnboarding()}catch(e){toast('Saqlanmadi')}}}):''));
  dash.prepend(welcome);
}
if(typeof MutationObserver!=='undefined'&&typeof document!=='undefined'&&document.body){
  let plQ=false;
  new MutationObserver(()=>{if(plQ)return;plQ=true;requestAnimationFrame(()=>{plQ=false;try{plMountOnboarding()}catch(e){}})}).observe(document.body,{childList:true,subtree:true});
}

/* Hub: available exams, latest result, entry points. */
async function plHub(){
  const root=stuPage();
  root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    const exams=await sbRest('GET','placement_exams?select=id,title,description,level_min,level_max,status&order=created_at.desc');
    const mine=await sbRest('GET','placement_attempts?select=id,status,started_at,exam_id&order=started_at.desc');
    const res=await sbRest('GET','placement_results?select=attempt_id,overall_status,overall_pct,cefr&order=updated_at.desc&limit=1');
    root.textContent='';
    root.append(h('div',{class:'stu-head'},h('h3',{text:'Darajani aniqlash imtihoni'}),h('small',{class:'tr',text:PL_DISCLAIMER})));
    root.append(h('div',{class:'stu-levels'},h('button',{class:'stu-card',type:'button',onclick:()=>nav('roadmap')},h('b',{text:'Mening o‘quv yo‘lim'}),h('small',{class:'tr',text:'Tavsiyalar va haftalik reja'})),
      h('button',{class:'stu-card',type:'button',onclick:()=>nav('myresults')},h('b',{text:'Mening imtihon natijalarim'}),h('small',{class:'tr',text:'Oldingi natijalar va taqqoslash'}))));
    if(res&&res[0])root.append(h('p',{class:'tr',text:'Oxirgi natija: '+(res[0].overall_status==='final'?(res[0].overall_pct+'% · taxminiy '+res[0].cefr):'baholash kutilmoqda')}));
    const open=mine.find(a=>a.status==='in_progress');
    if(!exams.length)root.append(h('div',{class:'emp'},h('span',{class:'emp-img emp-no-lessons','aria-hidden':'true'}),h('p',{class:'tr',text:'Hozircha nashr qilingan imtihon yo‘q.'})));
    exams.filter(e=>e.status==='published').forEach(e=>{
      const btn=h('button',{class:'b',type:'button',text:open&&open.exam_id===e.id?'Davom ettirish':'Boshlash',onclick:()=>plStart(e.id)});
      root.append(h('div',{class:'card pl-exam'},h('b',{text:e.title}),h('small',{class:'tr',text:'Daraja: '+e.level_min+' – '+e.level_max}),
        h('p',{text:e.description||''}),btn));
    });
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}

/* Start or resume an attempt, then load sections and items (without answer keys). */
async function plStart(examId){
  const root=stuPage();root.append(h('p',{class:'tr',text:'Imtihon yuklanmoqda…'}));
  try{
    const att=await sbRest('POST','rpc/placement_start',{p_exam:examId});
    const attemptId=typeof att==='string'?att:(att&&att.placement_start)||att;
    const [attempt]=await sbRest('GET','placement_attempts?id=eq.'+attemptId+'&select=id,started_at,exam_id');
    const [exam]=await sbRest('GET','placement_exams?id=eq.'+examId+'&select=id,title');
    const sections=(await sbRest('GET','placement_sections?exam_id=eq.'+examId+'&enabled=eq.true&select=skill,time_limit_s,instructions&order=skill.asc'))||[];
    const items=(await sbRest('GET','placement_items?exam_id=eq.'+examId+'&select=id,skill,position,type,prompt,options,points,stimulus_text,stimulus_path,audio_path,criteria,min_words,max_words&order=position.asc'))||[];
    const saved=(await sbRest('GET','placement_answers?attempt_id=eq.'+attemptId+'&select=item_id,answer,word_count'))||[];
    const answers={};saved.forEach(a=>answers[a.item_id]={v:a.answer,w:a.word_count});
    PL_STATE={attempt,exam,sections,items,answers,current:(sections[0]||{}).skill,total:sections.reduce((s,x)=>s+x.time_limit_s,0)};
    plRender();
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:plErr(e)}))}
}
function plErr(e){
  const m=String((e&&e.message)||'');
  if(m.indexOf('retake_not_allowed')>=0)return 'Bu imtihonni qayta topshirish uchun administrator ruxsati kerak.';
  if(m.indexOf('other_exam_open')>=0)return 'Boshqa imtihon hozir ochiq. Avval uni yakunlang.';
  if(m.indexOf('time_over')>=0)return 'Vaqt tugadi. Javoblar saqlanmadi.';
  if(m.indexOf('closed')>=0)return 'Bu urinish yakunlangan.';
  return adbErr(e);
}

/* Runner: header with the total timer, section tabs, one section at a time, submit at the end. */
function plRender(){
  const root=stuPage();root.textContent='';
  const S=PL_STATE;
  const timer=h('span',{class:'pl-timer',text:''});
  root.append(h('div',{class:'stu-head'},h('div',null,h('small',{class:'tr',text:'Imtihon'}),h('h3',{text:S.exam.title})),timer));
  const tabs=h('div',{class:'pl-tabs'});
  S.sections.forEach(s=>tabs.append(h('button',{class:'pl-tab'+(s.skill===S.current?' on':''),type:'button',text:PL_SKILL[s.skill],
    onclick:()=>{S.current=s.skill;plRender()}})));
  const body=h('div',{class:'pl-body'});
  root.append(tabs,body);
  const sec=S.sections.find(s=>s.skill===S.current);
  if(sec&&sec.instructions)body.append(h('p',{class:'tr',text:sec.instructions}));
  S.items.filter(i=>i.skill===S.current).forEach((it,n)=>body.append(plItem(it,n+1)));
  body.append(h('div',{class:'pl-foot'},h('button',{class:'b',type:'button',text:'Imtihonni yakunlash',onclick:()=>plSubmit()}),
    h('small',{class:'tr',text:'Yozma va og‘zaki javoblar examinator tomonidan baholanadi.'})));
  const end=Date.parse(S.attempt.started_at)+S.total*1000;
  const tick=()=>{
    if(!document.body.contains(timer)){clearInterval(window.plTimerId);return}
    const left=Math.max(0,Math.round((end-Date.now())/1000));
    timer.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    timer.classList.toggle('low',left<300);
  };
  if(window.plTimerId)clearInterval(window.plTimerId);
  window.plTimerId=setInterval(tick,1000);tick();
}

function plItem(it,num){
  const S=PL_STATE;const a=S.answers[it.id]||{};
  const box=h('div',{class:'pl-item card'});
  box.append(h('small',{class:'tr',text:num+'. '+PL_TYPE[it.type]+' · '+it.points+' ball'}));
  if(it.stimulus_text)box.append(h('div',{class:'pl-text',text:it.stimulus_text}));
  if(it.stimulus_path){const b=h('button',{class:'b alt',type:'button',text:'Materialni ochish',onclick:async()=>{try{window.open(await plFileUrl('placement-materials',it.stimulus_path),'_blank')}catch(e){toast('Ochilmadi')}}});box.append(b)}
  if(it.audio_path){const au=document.createElement('audio');au.controls=true;au.preload='none';
    au.onplay=()=>{};plFileUrl('placement-materials',it.audio_path).then(u=>{au.src=u}).catch(()=>{});box.append(au)}
  box.append(h('div',{class:'pl-prompt',text:it.prompt}));
  const save=(answer,words)=>{S.answers[it.id]={v:answer,w:words};
    sbRest('POST','rpc/placement_save_answer',{p_attempt:S.attempt.id,p_item:it.id,p_answer:answer,p_words:words||0}).catch(e=>toast(plErr(e)))};

  if(it.type==='single_choice'){
    (it.options||[]).forEach((o,k)=>{const r=h('input',{type:'radio',name:'p'+it.id,value:String(k)});if(a.v===k)r.checked=true;
      r.onchange=()=>save(k);box.append(h('label',{class:'stu-opt'},r,h('span',{text:' '+o})))});
  }else if(it.type==='multiple_choice'){
    const cur=Array.isArray(a.v)?a.v:[];
    (it.options||[]).forEach((o,k)=>{const c=h('input',{type:'checkbox',value:String(k)});c.checked=cur.includes(k);
      c.onchange=()=>{const sel=[...box.querySelectorAll('input')].map((x,j)=>x.checked?j:-1).filter(j=>j>=0);save(sel)};
      box.append(h('label',{class:'stu-opt'},c,h('span',{text:' '+o})))});
  }else if(it.type==='true_false'){
    const row=h('div',{class:'lm-row'});
    [['To‘g‘ri',true],['Noto‘g‘ri',false]].forEach(([t,v])=>{const b=h('button',{class:'b alt'+(a.v===v?' on':''),type:'button',text:t});
      b.onclick=()=>{[...row.children].forEach(x=>x.classList.remove('on'));b.classList.add('on');save(v)};row.append(b)});
    box.append(row);
  }else if(it.type==='fill_blank'){
    const inp=h('input',{type:'text',class:'adb-in',placeholder:'Javobingiz',value:typeof a.v==='string'?a.v:''});
    let t=null;inp.oninput=()=>{clearTimeout(t);t=setTimeout(()=>save(inp.value),700)};box.append(inp);
  }else if(it.type==='matching'){
    const pairs=(it.options||[]).map(o=>String(o).split('|').map(s=>s.trim()));
    const rights=plShuffle(pairs.map(p=>p[1]||''));
    const cur=a.v&&typeof a.v==='object'?a.v:{};
    pairs.forEach((p,k)=>{
      const sel=h('select',{class:'adb-in'},h('option',{value:'',text:'— tanlang —'}),...rights.map(r=>h('option',{value:r,text:r})));
      sel.value=cur[String(k)]||'';
      sel.onchange=()=>{const obj={};pairs.forEach((_,j)=>{const v=box.querySelectorAll('select')[j].value;if(v)obj[String(j)]=v});save(obj)};
      box.append(h('div',{class:'pl-match'},h('span',{text:p[0]}),sel));
    });
  }else if(it.type==='free_text'){
    const ta=h('textarea',{class:'adb-in lm-ta',rows:'10',placeholder:'Schreiben Sie hier…'});ta.value=typeof a.v==='string'?a.v:'';
    const count=h('small',{class:'tr',text:''});
    const upd=()=>{const w=(ta.value.trim().match(/\S+/g)||[]).length;
      const warn=(it.min_words&&w<it.min_words)?' · kamida '+it.min_words+' so‘z':(it.max_words&&w>it.max_words)?' · ko‘pi bilan '+it.max_words+' so‘z':'';
      count.textContent='So‘zlar: '+w+(it.min_words||it.max_words?' ('+(it.min_words||0)+'–'+(it.max_words||'∞')+')':'')+warn;return w};
    let t=null;ta.oninput=()=>{upd();clearTimeout(t);t=setTimeout(()=>save(ta.value,upd()),800)};
    upd();box.append(ta,count);
  }else if(it.type==='speaking_prompt'){
    const status=h('small',{class:'tr',text:a.v&&a.v.audio_path?'Yozib olingan ✓':'Hali yozilmagan'});
    const rec=h('button',{class:'b',type:'button',text:'Yozishni boshlash'});
    rec.onclick=()=>plRecord(it,rec,status,save);
    box.append(h('div',{class:'lm-row'},rec,status));
  }
  return box;
}

async function plRecord(it,btn,status,save){
  if(PL_REC){PL_REC.stop();return}
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const chunks=[];const rec=new MediaRecorder(stream);PL_REC=rec;
    rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    rec.onstop=async()=>{
      stream.getTracks().forEach(t=>t.stop());PL_REC=null;btn.textContent='Yozishni boshlash';
      const blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});
      const path=plUid()+'/'+PL_STATE.attempt.id+'/'+it.id+'.webm';
      try{await plUpload('placement-recordings',path,blob,blob.type);save({audio_path:path},0);status.textContent='Yozib olingan ✓'}
      catch(e){status.textContent='Yuklanmadi: '+adbErr(e)}
    };
    rec.start();btn.textContent='To‘xtatish';status.textContent='Yozilmoqda…';
  }catch(e){status.textContent='Mikrofon ruxsati kerak'}
}

async function plSubmit(){
  const S=PL_STATE;
  if(!confirm('Imtihon yakunlanadi. Javoblarni o‘zgartirib bo‘lmaydi. Davom etasizmi?'))return;
  try{
    await sbRest('POST','rpc/placement_submit',{p_attempt:S.attempt.id});
    PL_STATUS=null;toast('Imtihon yuborildi');
    plResult(S.attempt.id);
  }catch(e){toast(plErr(e))}
}

/* Results: section bars, estimated level, strengths, weaknesses, feedback, per-question correctness. */
async function plResult(attemptId){
  const root=stuPage();root.append(h('p',{class:'tr',text:'Natija yuklanmoqda…'}));
  try{
    const [r]=await sbRest('GET','placement_results?attempt_id=eq.'+attemptId+'&select=*');
    const ans=await sbRest('GET','placement_answers?attempt_id=eq.'+attemptId+'&select=item_id,auto_correct,auto_points');
    root.textContent='';
    if(!r){root.append(h('p',{class:'tr',text:'Natija hali tayyor emas.'}));return}
    const skills=r.skills||{};
    root.append(h('div',{class:'stu-head'},h('h3',{text:'Imtihon natijasi'}),h('small',{class:'tr',text:PL_DISCLAIMER})));
    if(r.overall_status==='final')root.append(h('div',{class:'pl-overall'},
      h('div',null,h('small',{class:'tr',text:'Umumiy natija'}),h('b',{class:'pl-big',text:r.overall_pct+'%'})),
      h('div',null,h('small',{class:'tr',text:'Taxminiy daraja'}),h('b',{class:'pl-big',text:r.cefr||'—'}))));
    else root.append(h('div',{class:'card'},h('b',{text:'Umumiy natija: Kutilmoqda'}),h('p',{class:'tr',text:'Yozma va og‘zaki bo‘limlar examinator tomonidan baholanmoqda. Yakuniy natija shundan keyin ko‘rinadi.'})));
    if(r.uneven)root.append(h('p',{class:'pl-note',text:'Ko‘nikmalaringiz notekis: ba’zi bo‘limlar boshqalaridan ancha farq qiladi.'}));
    root.append(h('div',{class:'card pl-bars'},h('h4',{text:'Bo‘limlar'}),...Object.keys(PL_SKILL).filter(k=>skills[k]).map(k=>plBar(k,skills[k]))));
    const strong=(r.strengths||[]).map(k=>PL_SKILL[k]).join(', ')||'—';
    const weak=(r.weaknesses||[]).map(k=>PL_SKILL[k]).join(', ')||'—';
    root.append(h('div',{class:'card'},h('p',{text:'Kuchli tomonlar: '+strong}),h('p',{text:'Zaif tomonlar: '+weak})));
    Object.keys(r.feedback||{}).forEach(k=>{if(r.feedback[k])root.append(h('div',{class:'card'},h('b',{text:PL_SKILL[k]+' — examinator izohi'}),h('p',{class:'tr',text:r.feedback[k]})))});
    const objective=(ans||[]).filter(a=>a.auto_correct!==null);
    if(objective.length)root.append(h('div',{class:'card'},h('b',{text:'Javoblar'}),h('p',{class:'tr',text:objective.filter(a=>a.auto_correct).length+' / '+objective.length+' to‘g‘ri'})));
    root.append(h('div',{class:'pl-actions'},h('button',{class:'b',type:'button',text:'Mening o‘quv yo‘lim',onclick:()=>nav('roadmap')}),
      h('button',{class:'b alt',type:'button',text:'Natijalarim',onclick:()=>nav('myresults')})));
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}
function plBar(k,s){
  const pending=s.status!=='final';
  return h('div',{class:'pl-row'},h('div',{class:'pl-row-top'},h('b',{text:PL_SKILL[k]}),h('span',{class:'tr',text:pending?'Kutilmoqda':s.pct+'%'})),
    h('div',{class:'pl-bar'},h('i',{class:pending?'pend':'',style:'width:'+(pending?0:s.pct)+'%'})));
}

/* Personalized roadmap: levels, priorities, weekly tasks with progress. */
async function plRoadmap(){
  const root=stuPage();root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    const [road]=await sbRest('GET','learning_roadmaps?superseded=eq.false&select=id,current_level,target_level,priorities,created_at&order=created_at.desc&limit=1');
    root.textContent='';
    if(!road){root.append(h('div',{class:'card'},h('h3',{text:'O‘quv yo‘lingiz hali tayyor emas'}),h('p',{class:'tr',text:'Darajani aniqlash imtihonini topshiring, shunda shaxsiy reja tuziladi.'}),
      h('button',{class:'b',type:'button',text:'Imtihonga o‘tish',onclick:()=>nav('placement')})));return}
    const tasks=await sbRest('GET','roadmap_tasks?roadmap_id=eq.'+road.id+'&select=id,week,day,kind,title,lesson_id,est_minutes,done_at,position&order=week.asc,day.asc,position.asc');
    const lessonIds=tasks.filter(t=>t.lesson_id).map(t=>t.lesson_id);
    const prog=lessonIds.length?(await sbRest('GET','lesson_progress?select=lesson_id,status&lesson_id=in.('+lessonIds.join(',')+')'))||[]:[];
    const doneLesson={};prog.forEach(p=>{if(p.status==='completed')doneLesson[p.lesson_id]=true});
    const isDone=t=>t.kind==='lesson'?!!doneLesson[t.lesson_id]:!!t.done_at;
    const doneN=tasks.filter(isDone).length;
    const next=tasks.find(t=>t.kind==='lesson'&&!doneLesson[t.lesson_id]);
    root.append(h('div',{class:'stu-head'},h('h3',{text:'Mening o‘quv yo‘lim'}),h('small',{class:'tr',text:PL_DISCLAIMER})));
    root.append(h('div',{class:'pl-overall'},h('div',null,h('small',{class:'tr',text:'Hozirgi daraja'}),h('b',{class:'pl-big',text:road.current_level})),
      h('div',null,h('small',{class:'tr',text:'Maqsad'}),h('b',{class:'pl-big',text:road.target_level}))));
    root.append(h('div',{class:'card'},h('b',{text:'Umumiy progress: '+doneN+' / '+tasks.length}),h('div',{class:'pl-bar'},h('i',{style:'width:'+stuPct(doneN,tasks.length)+'%'})),
      next?h('p',{text:'Keyingi dars: '+next.title}):h('p',{class:'tr',text:'Tavsiya etilgan darslar tugadi yoki hozircha darslar yo‘q.'}),
      next?h('button',{class:'b',type:'button',text:'Keyingi darsni ochish',onclick:()=>{const r=STU_MAP&&STU_MAP.find(x=>x.lesson_id===next.lesson_id);if(r)stuLesson(next.lesson_id);else nav('lessons')}}):''));
    const pr=road.priorities||[];
    if(pr.length)root.append(h('div',{class:'card'},h('b',{text:'Ustuvor ko‘nikmalar'}),h('ol',null,...pr.map(p=>h('li',{text:PL_SKILL[p.skill]+' — '+p.pct+'%'})))));
    const weeks={};tasks.forEach(t=>{(weeks[t.week]=weeks[t.week]||[]).push(t)});
    Object.keys(weeks).forEach(w=>{
      root.append(h('section',{class:'card pl-week'},h('h4',{text:w+'-hafta'}),...weeks[w].map(t=>{
        const row=h('label',{class:'pl-task'+(isDone(t)?' done':'')},
          t.kind==='review'?plCheck(t,isDone(t)):h('span',{text:isDone(t)?'✓':'○'}),
          h('span',{text:'Kun '+t.day+' · '+t.title}),h('small',{class:'tr',text:t.est_minutes+' daqiqa'}));
        return row;})));
    });
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}

/* My results: history and comparison. */
async function plMyResults(){
  const root=stuPage();root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    const rows=await sbRest('GET','placement_results?select=attempt_id,overall_status,overall_pct,cefr,skills,updated_at&order=updated_at.asc');
    root.textContent='';
    root.append(h('div',{class:'stu-head'},h('h3',{text:'Mening imtihon natijalarim'})));
    if(!rows.length){root.append(h('p',{class:'tr',text:'Hozircha natija yo‘q.'}));return}
    rows.forEach(r=>{
      const chips=Object.keys(PL_SKILL).filter(k=>r.skills&&r.skills[k]).map(k=>h('span',{class:'pl-chip',text:PL_SKILL[k]+': '+(r.skills[k].status==='final'?r.skills[k].pct+'%':'…')}));
      const top=h('div',{class:'stu-card-top'},h('b',{text:new Date(r.updated_at).toLocaleDateString('uz-UZ')}),
        h('span',{class:'stu-tag',text:r.overall_status==='final'?r.overall_pct+'% · '+r.cefr:'Kutilmoqda'}));
      root.append(h('button',{class:'card pl-hist',type:'button',onclick:()=>plResult(r.attempt_id)},top,h('div',{class:'pl-chips'},...chips)));
    });
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}

/* Route hooks used by nav(): placement, roadmap, myresults, plresult, plexam. */
function plNav(key,arg){
  if(key==='placement'){plHub();return true}
  if(key==='roadmap'){plRoadmap();return true}
  if(key==='myresults'){plMyResults();return true}
  if(key==='plresult'){plResult(arg);return true}
  if(key==='plstart'){plStart(arg);return true}
  return false;
}

function plCheck(t,done){
  const cb=document.createElement('input');cb.type='checkbox';cb.checked=!!done;
  cb.onchange=async()=>{try{await sbRest('POST','rpc/roadmap_task_set_done',{p_task:t.id,p_done:cb.checked});toast('Saqlandi')}catch(err){cb.checked=!cb.checked;toast('Saqlanmadi')}};
  return cb;
}
