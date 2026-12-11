/* ---------- Placement exam management (admin) ----------
   Admin uploads all materials. Objective answers are graded by the database; writing and speaking are graded by the examiner.
   Keys are written to placement_keys (admin only). Nothing here generates exam content. */
const PLA={exam:null,q:''};
const plaSkills=['reading','listening','writing','speaking'];
const plaLevels=['A1','A2','B1','B2','C1','C2'];

function plaRoot(){return $('pladm')}
function plaSec(title,...kids){return h('section',{class:'card lm-sec'},h('h4',{text:title}),...kids)}

/* Entry point: exam list, examiner queue, retake control, analytics. */
async function plaMain(){
  const root=plaRoot();if(!root)return;
  root.textContent='';root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    if(PLA.exam){await plaEditExam(PLA.exam);return}
    const exams=await sbRest('GET','placement_exams?select=*&order=created_at.desc');
    const queue=await sbRest('GET','placement_attempts?status=eq.submitted&select=id,user_id,exam_id,submitted_at&order=submitted_at.asc');
    root.textContent='';
    root.append(h('div',{class:'lm-head'},h('h3',{text:'Placement imtihonlari'}),
      h('button',{class:'b',type:'button',text:'+ Yangi imtihon',onclick:()=>plaCreate()})));
    if(!exams.length)root.append(h('p',{class:'tr',text:'Hozircha imtihon yo‘q.'}));
    exams.forEach(e=>root.append(h('button',{class:'card pl-exam',type:'button',onclick:()=>{PLA.exam=e.id;plaMain()}},
      h('div',{class:'stu-card-top'},h('b',{text:e.title}),h('span',{class:'lm-pill '+(e.status==='published'?'published':'draft'),text:e.status==='published'?'Nashr qilingan':'Qoralama'})),
      h('small',{class:'tr',text:'Daraja: '+e.level_min+' – '+e.level_max+' · '+(e.description||'')}))));
    root.append(plaSec('Examinator baholash navbati ('+queue.length+')',
      queue.length?h('div',null,...queue.map(q=>h('button',{class:'b alt',type:'button',text:'Baholash · '+new Date(q.submitted_at).toLocaleDateString('uz-UZ'),onclick:()=>plaGrade(q.id)}))):
        h('p',{class:'tr',text:'Baholanishi kerak bo‘lgan urinish yo‘q.'})));
    root.append(plaSec('Qayta urinish ruxsati',
      h('p',{class:'tr',text:'Talaba emailini kiriting, so‘ng qayta topshirishga ruxsat bering.'}),plaRetakeBox()));
    root.append(plaSec('Analitika',plaAnalyticsBox(exams)));
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}

function plaCreate(){
  const title=h('input',{type:'text',class:'adb-in',placeholder:'Imtihon nomi'});
  const desc=h('textarea',{class:'adb-in lm-ta',rows:'3',placeholder:'Tavsif (talabaga ko‘rinadi)'});
  const lmin=h('select',{class:'adb-in'},...plaLevels.slice(0,6).map(l=>h('option',{value:l,text:l})));lmin.value='A1';
  const lmax=h('select',{class:'adb-in'},...plaLevels.map(l=>h('option',{value:l,text:l})));lmax.value='C2';
  const msg=h('p',{class:'tr adb-msg',text:''});
  const save=h('button',{class:'b',type:'button',text:'Qoralama sifatida yaratish',onclick:async()=>{
    if(title.value.trim().length<2){msg.textContent='Nom kiriting.';return}
    try{const [row]=await sbRest('POST','placement_exams',{title:title.value.trim(),description:desc.value.trim(),level_min:lmin.value,level_max:lmax.value,status:'draft'},{Prefer:'return=representation'});
      for(const sk of plaSkills)await sbRest('POST','placement_sections',{exam_id:row.id,skill:sk,enabled:true,weight:25,time_limit_s:1200,instructions:''},{Prefer:'resolution=merge-duplicates,return=minimal'});
      PLA.exam=row.id;plaMain();
    }catch(e){msg.textContent='Saqlanmadi: '+adbErr(e)}}});
  const root=plaRoot();root.textContent='';
  root.append(h('div',{class:'lm-head'},h('button',{class:'b alt',type:'button',text:'← Ro‘yxat',onclick:()=>{PLA.exam=null;plaMain()}}),h('h3',{text:'Yangi imtihon'})),
    plaSec('Asosiy ma’lumot',lmField('Nom *',title),lmField('Tavsif',desc),h('div',{class:'lm-row'},lmField('Daraja (dan)',lmin),lmField('Daraja (gacha)',lmax))),msg,save);
}

/* Exam editor: publish toggle, sections, items, uploads, preview. */
async function plaEditExam(id){
  const root=plaRoot();root.textContent='';root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  const [ex]=await sbRest('GET','placement_exams?id=eq.'+id+'&select=*');
  const secs=await sbRest('GET','placement_sections?exam_id=eq.'+id+'&select=*&order=skill.asc');
  const items=await sbRest('GET','placement_items?exam_id=eq.'+id+'&select=*&order=skill.asc,position.asc');
  const keys=items.length?await sbRest('GET','placement_keys?select=item_id,correct&item_id=in.('+items.map(i=>i.id).join(',')+')'):[];
  const keyOf={};keys.forEach(k=>keyOf[k.item_id]=k.correct);
  root.textContent='';
  const msg=h('p',{class:'tr adb-msg',text:''});
  root.append(h('div',{class:'lm-head'},h('button',{class:'b alt',type:'button',text:'← Ro‘yxat',onclick:()=>{PLA.exam=null;plaMain()}}),h('h3',{text:ex.title})),msg);

  /* publish */
  const pubBtn=h('button',{class:'b',type:'button',text:ex.status==='published'?'Nashrdan olish':'Nashr qilish',onclick:async()=>{
    msg.textContent='';
    try{
      if(ex.status!=='published'){
        const enabled=secs.filter(s=>s.enabled);
        if(!enabled.length){msg.textContent='Kamida bitta bo‘lim yoqilgan bo‘lishi kerak.';return}
        for(const s of enabled)if(!items.some(i=>i.skill===s.skill)){msg.textContent=PL_SKILL[s.skill]+' bo‘limida savol yo‘q.';return}
        if(!confirm('Imtihon talabalarga ko‘rinadi. Davom etasizmi?'))return;
      }
      await sbRest('PATCH','placement_exams?id=eq.'+id,{status:ex.status==='published'?'draft':'published',published_at:ex.status==='published'?null:new Date().toISOString(),updated_at:new Date().toISOString()},{Prefer:'return=minimal'});
      toast('Saqlandi');plaEditExam(id);
    }catch(e){msg.textContent=adbErr(e)}}});
  root.append(plaSec('Holat',h('div',{class:'lm-row'},h('span',{class:'lm-pill '+(ex.status==='published'?'published':'draft'),text:ex.status==='published'?'Nashr qilingan':'Qoralama'}),pubBtn)));

  /* sections */
  const secBox=h('div',{class:'lm-qlist'});
  secs.forEach(s=>{
    const en=h('input',{type:'checkbox'});en.checked=s.enabled;
    const wt=h('input',{type:'number',min:'0',max:'100',class:'adb-in',value:String(s.weight)});
    const tl=h('input',{type:'number',min:'1',max:'240',class:'adb-in',value:String(Math.round(s.time_limit_s/60))});
    const ins=h('textarea',{class:'adb-in lm-ta',rows:'2'});ins.value=s.instructions||'';
    secBox.append(h('div',{class:'lm-q'},h('b',{text:PL_SKILL[s.skill]}),
      h('label',{class:'adb-chk'},en,h('span',{text:' Yoqilgan'})),
      h('div',{class:'lm-row'},lmField('Og‘irlik (%)',wt),lmField('Vaqt (daqiqa)',tl)),
      lmField('Ko‘rsatma',ins),
      h('button',{class:'b alt',type:'button',text:'Bo‘limni saqlash',onclick:async()=>{
        try{await sbRest('PATCH','placement_sections?exam_id=eq.'+id+'&skill=eq.'+s.skill,{enabled:en.checked,weight:parseInt(wt.value,10)||0,time_limit_s:(parseInt(tl.value,10)||20)*60,instructions:ins.value.trim()},{Prefer:'return=minimal'});
          toast(PL_SKILL[s.skill]+' saqlandi')}catch(e){msg.textContent=adbErr(e)}}})));
  });
  root.append(plaSec('Bo‘limlar va vaqt',secBox));

  /* items */
  const itemBox=h('div',{class:'lm-qlist'});
  if(!items.length)itemBox.append(h('p',{class:'tr',text:'Hozircha savol yo‘q.'}));
  items.forEach(it=>itemBox.append(h('div',{class:'lm-q'},
    h('div',{class:'lm-qh'},h('b',{text:PL_SKILL[it.skill]+' · '+PL_TYPE[it.type]+' · '+it.points+' ball'}),
      h('button',{class:'linkb',type:'button',text:'O‘chirish',onclick:async()=>{if(!confirm('Savol o‘chiriladi. Davom etasizmi?'))return;
        try{await sbRest('DELETE','placement_items?id=eq.'+it.id,null,{Prefer:'return=minimal'});plaEditExam(id)}catch(e){msg.textContent=adbErr(e)}}})),
    h('div',{text:it.prompt}),
    it.stimulus_text?h('small',{class:'tr',text:'Matn: '+it.stimulus_text.slice(0,120)}):'',
    h('small',{class:'tr',text:'Javob: '+plaAnswerText(it,keyOf[it.id])}),
    plaFileRow(it,id,msg))));
  root.append(plaSec('Savollar',itemBox,plaAddItem(id,items.length,msg)));
  if(items.length)root.append(plaSec('Ko‘rinish (talaba uchun)',h('p',{class:'tr',text:'Talaba imtihonni “Darajani aniqlash imtihoni” bo‘limidan boshlaydi.'})));
}

function plaAnswerText(it,k){
  if(it.type==='free_text'||it.type==='speaking_prompt')return 'baholash examinator tomonidan';
  if(k===undefined)return '—';
  if(it.type==='single_choice')return it.options[k]??'?';
  if(it.type==='multiple_choice')return (k||[]).map(i=>it.options[i]).join(', ');
  if(it.type==='true_false')return k?'To‘g‘ri':'Noto‘g‘ri';
  if(it.type==='matching')return Object.values(k||{}).join(' · ');
  return Array.isArray(k)?k.join(' | '):String(k);
}

/* File upload / replace / remove for an item's stimulus (PDF, image) and audio. */
function plaFileRow(it,examId,msg){
  const f=h('input',{type:'file',accept:'application/pdf,audio/*,image/*',class:'adb-in'});
  const kindSel=h('select',{class:'adb-in'},h('option',{value:'stimulus',text:'Material (PDF, rasm)'}),h('option',{value:'audio',text:'Audio (Hören)'}));
  const cur=[it.stimulus_path&&('Material: '+it.stimulus_path.split('/').pop()),it.audio_path&&('Audio: '+it.audio_path.split('/').pop())].filter(Boolean).join(' · ')||'Fayl yo‘q';
  return h('div',{class:'lm-row'},h('small',{class:'tr',text:cur}),kindSel,f,
    h('button',{class:'b alt',type:'button',text:'Yuklash / almashtirish',onclick:async()=>{
      const file=f.files&&f.files[0];if(!file){msg.textContent='Fayl tanlang.';return}
      const kind=kindSel.value;const ext=(file.name.split('.').pop()||'bin').toLowerCase();
      const path=examId+'/'+it.id+'-'+kind+'.'+ext;
      try{await plUpload('placement-materials',path,file);
        const patch=kind==='audio'?{audio_path:path}:{stimulus_path:path};
        await sbRest('PATCH','placement_items?id=eq.'+it.id,patch,{Prefer:'return=minimal'});toast('Yuklandi');plaEditExam(examId)}
      catch(e){msg.textContent='Yuklanmadi: '+adbErr(e)}}}),
    h('button',{class:'b alt',type:'button',text:'Olib tashlash',onclick:async()=>{
      const kind=kindSel.value;const p=kind==='audio'?it.audio_path:it.stimulus_path;if(!p){msg.textContent='Bu turdagi fayl yo‘q.';return}
      if(!confirm('Fayl olib tashlanadi. Davom etasizmi?'))return;
      try{const tk=await cloud.token();await fetch(SB_URL+'/storage/v1/object/placement-materials/'+p,{method:'DELETE',headers:{apikey:SB_KEY,Authorization:'Bearer '+tk}});
        await sbRest('PATCH','placement_items?id=eq.'+it.id,kind==='audio'?{audio_path:null}:{stimulus_path:null},{Prefer:'return=minimal'});plaEditExam(examId)}
      catch(e){msg.textContent=adbErr(e)}}}));
}

/* New item: all types. Keys are validated before anything is saved. */
function plaAddItem(examId,count,msg){
  const skill=h('select',{class:'adb-in'},...plaSkills.map(s=>h('option',{value:s,text:PL_SKILL[s]})));
  const type=h('select',{class:'adb-in'},...Object.keys(PL_TYPE).map(t=>h('option',{value:t,text:PL_TYPE[t]})));
  const prompt=h('textarea',{class:'adb-in lm-ta',rows:'2',placeholder:'Savol / yozma topshiriq / og‘zaki topshiriq'});
  const stim=h('textarea',{class:'adb-in lm-ta',rows:'3',placeholder:'Matn (Lesen uchun, ixtiyoriy)'});
  const opts=h('textarea',{class:'adb-in lm-ta',rows:'4',placeholder:'Variantlar: har qatorda bittadan. Juftlash uchun: chap | o‘ng'});
  const ans=h('input',{type:'text',class:'adb-in',placeholder:'Javob (qo‘llanma pastda)'});
  const tf=h('select',{class:'adb-in'},h('option',{value:'true',text:'To‘g‘ri'}),h('option',{value:'false',text:'Noto‘g‘ri'}));
  const pts=h('input',{type:'number',min:'0',max:'100',class:'adb-in',value:'1'});
  const crit=h('textarea',{class:'adb-in lm-ta',rows:'3',placeholder:'Mezonlar: kalit|nomi|maksimal ball (har qatorda). Masalan: task|Aufgabe|5'});
  const minw=h('input',{type:'number',min:'0',class:'adb-in',placeholder:'Min so‘z'});
  const maxw=h('input',{type:'number',min:'0',class:'adb-in',placeholder:'Max so‘z'});
  const expl=h('input',{type:'text',class:'adb-in',placeholder:'Izoh (ixtiyoriy)'});
  const hint=h('small',{class:'tr',text:''});
  const wMin=h('div',null,lmField('Min so‘z',minw)),wMax=h('div',null,lmField('Max so‘z',maxw)),wPts=h('div',null,lmField('Ball',pts));
  const refresh=()=>{const t=type.value;
    opts.style.display=(t==='single_choice'||t==='multiple_choice'||t==='matching')?'':'none';
    ans.style.display=(t==='single_choice'||t==='multiple_choice'||t==='fill_blank')?'':'none';
    tf.style.display=t==='true_false'?'':'none';
    crit.style.display=(t==='free_text'||t==='speaking_prompt')?'':'none';
    wMin.style.display=t==='free_text'?'':'none';wMax.style.display=t==='free_text'?'':'none';
    wPts.style.display=(t==='free_text'||t==='speaking_prompt')?'none':'';
    hint.textContent={single_choice:'Javob: to‘g‘ri variant raqami (1, 2, 3…)',multiple_choice:'Javob: to‘g‘ri raqamlar, vergul bilan (1,3)',true_false:'Javob: to‘g‘ri yoki noto‘g‘ri',
      fill_blank:'Javob: qabul qilinadigan javoblar, | bilan (bin|ist)',matching:'Juftlash: har qatorda “chap | o‘ng”. Javob avtomatik olinadi.',
      free_text:'Yozma topshiriq: mezonlarni kiriting, ball mezonlar yig‘indisi bo‘ladi.',speaking_prompt:'Og‘zaki topshiriq: talaba yozib oladi, examinator baholaydi.'}[t]||'';};
  type.onchange=refresh;refresh();
  const add=h('button',{class:'b',type:'button',text:'Savolni saqlash',onclick:async()=>{
    msg.textContent='';
    try{
      const built=plaBuild({type:type.value,prompt:prompt.value,opts:opts.value,ans:ans.value,tf:tf.value,pts:pts.value,crit:crit.value,minw:minw.value,maxw:maxw.value});
      const [it]=await sbRest('POST','placement_items',{exam_id:examId,skill:skill.value,position:count+1,type:type.value,prompt:prompt.value.trim(),
        options:built.options,points:built.points,stimulus_text:stim.value.trim(),criteria:built.criteria,min_words:built.minw,max_words:built.maxw,explanation:expl.value.trim()},{Prefer:'return=representation'});
      if(built.key!==undefined)await sbRest('POST','placement_keys',{item_id:it.id,correct:built.key},{Prefer:'resolution=merge-duplicates,return=minimal'});
      toast('Savol qo‘shildi');plaEditExam(examId);
    }catch(e){msg.textContent=e.message||adbErr(e)}}});
  return plaSec('Yangi savol',lmField('Bo‘lim',skill),lmField('Turi',type),lmField('Savol matni',prompt),lmField('Matn (Lesen)',stim),
    lmField('Variantlar',opts),h('div',null,lmField('Javob',ans),tf),hint,
    h('div',{class:'lm-row'},wPts,wMin,wMax),
    lmField('Baholash mezonlari',crit),lmField('Izoh',expl),add);
}

/* Builds the stored item and its key from the form. Throws a readable error for bad input. */
function plaBuild(f){
  const t=f.type;
  if(!(f.prompt||'').trim())throw new Error('Savol matni kerak.');
  const points=parseInt(f.pts,10);
  if(t==='free_text'||t==='speaking_prompt'){
    const criteria=(f.crit||'').split('\n').map(s=>s.trim()).filter(Boolean).map(l=>{const [key,label,max]=l.split('|').map(x=>x.trim());
      if(!key||!label||!(parseInt(max,10)>=1))throw new Error('Mezon noto‘g‘ri: '+l);return {key,label,max:parseInt(max,10)}});
    if(!criteria.length)throw new Error('Kamida bitta baholash mezoni kiriting.');
    if(new Set(criteria.map(c=>c.key)).size!==criteria.length)throw new Error('Mezon kalitlari takrorlanmasin.');
    const minw=f.minw?parseInt(f.minw,10):null,maxw=f.maxw?parseInt(f.maxw,10):null;
    if(minw!==null&&maxw!==null&&minw>maxw)throw new Error('Min so‘z max dan katta bo‘lmasin.');
    return {options:[],points:criteria.reduce((s,c)=>s+c.max,0),criteria,minw,maxw};
  }
  if(!(points>=0&&points<=100))throw new Error('Ball 0 dan 100 gacha bo‘lsin.');
  const lines=(f.opts||'').split('\n').map(s=>s.trim()).filter(Boolean);
  if(t==='true_false')return {options:[],points,criteria:[],key:f.tf==='true'};
  if(t==='fill_blank'){const acc=(f.ans||'').split('|').map(s=>s.trim()).filter(Boolean);if(!acc.length)throw new Error('Javob kiriting.');return {options:[],points,criteria:[],key:acc}}
  if(t==='matching'){
    const pairs=lines.map(l=>l.split('|').map(x=>x.trim()));
    if(pairs.length<2||pairs.some(p=>p.length<2||!p[0]||!p[1]))throw new Error('Juftlash: har qatorda “chap | o‘ng” kiriting (kamida 2 ta).');
    const key={};pairs.forEach((p,i)=>key[String(i)]=p[1]);
    return {options:lines,points,criteria:[],key};
  }
  if(lines.length<2)throw new Error('Kamida 2 ta variant kiriting.');
  const nums=(f.ans||'').split(/[,\s]+/).filter(Boolean).map(n=>parseInt(n,10));
  if(!nums.length||nums.some(n=>!(n>=1&&n<=lines.length)))throw new Error('Javob raqamlari 1 dan '+lines.length+' gacha bo‘lsin.');
  if(t==='single_choice'){if(nums.length!==1)throw new Error('Bitta javob raqami kiriting.');return {options:lines,points,criteria:[],key:nums[0]-1}}
  return {options:lines,points,criteria:[],key:[...new Set(nums.map(n=>n-1))].sort((a,b)=>a-b)};
}

/* Examiner grading: text answer or recording, criteria scores within maximums. */
async function plaGrade(attemptId){
  const root=plaRoot();root.textContent='';root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    const [att]=await sbRest('GET','placement_attempts?id=eq.'+attemptId+'&select=id,user_id,exam_id,submitted_at');
    const [prof]=await sbRest('GET','profiles?id=eq.'+att.user_id+'&select=email,full_name');
    const items=await sbRest('GET','placement_items?exam_id=eq.'+att.exam_id+'&skill=in.(writing,speaking)&select=id,skill,prompt,criteria,points&order=skill.asc,position.asc');
    const ans=(await sbRest('GET','placement_answers?attempt_id=eq.'+attemptId+'&select=item_id,answer,word_count'))||[];
    const ev=(await sbRest('GET','placement_evaluations?attempt_id=eq.'+attemptId+'&select=item_id,scores,total,comment'))||[];
    const evOf={};ev.forEach(e=>evOf[e.item_id]=e);
    root.textContent='';
    const msg=h('p',{class:'tr adb-msg',text:''});
    root.append(h('div',{class:'lm-head'},h('button',{class:'b alt',type:'button',text:'← Ro‘yxat',onclick:()=>{PLA.exam=null;plaMain()}}),
      h('h3',{text:'Baholash · '+(prof?prof.email:'')})),msg);
    items.forEach(it=>{
      const a=ans.find(x=>x.item_id===it.id)||{};
      const ex=evOf[it.id]||{scores:{},comment:''};
      const body=h('div',{class:'lm-q'});
      body.append(h('b',{text:PL_SKILL[it.skill]+' · '+it.prompt}));
      if(it.skill==='writing'){body.append(h('div',{class:'pl-text',text:typeof a.answer==='string'?a.answer:'(javob yo‘q)'}),h('small',{class:'tr',text:'So‘zlar: '+(a.word_count||0)}));}
      else{
        const path=a.answer&&a.answer.audio_path;
        if(path){const au=document.createElement('audio');au.controls=true;plFileUrl('placement-recordings',path).then(u=>{au.src=u}).catch(()=>{});body.append(au)}
        else body.append(h('small',{class:'tr',text:'Yozuv yo‘q'}));
      }
      const inputs={};
      (it.criteria||[]).forEach(c=>{
        const inp=h('input',{type:'number',min:'0',max:String(c.max),class:'adb-in',value:ex.scores&&ex.scores[c.key]!=null?String(ex.scores[c.key]):''});
        inputs[c.key]=inp;body.append(lmField(c.label+' (0–'+c.max+')',inp));
      });
      const com=h('textarea',{class:'adb-in lm-ta',rows:'3',placeholder:'Izoh (talabaga ko‘rinadi)'});com.value=ex.comment||'';body.append(lmField('Izoh',com));
      body.append(h('button',{class:'b',type:'button',text:ex.total!==undefined&&evOf[it.id]?'Bahoni yangilash':'Bahoni saqlash',onclick:async()=>{
        msg.textContent='';const scores={};
        for(const k of Object.keys(inputs)){if(inputs[k].value==='')return msg.textContent='Barcha mezonlarga baho qo‘ying.';scores[k]=parseInt(inputs[k].value,10)}
        try{await sbRest('POST','rpc/placement_evaluate',{p_attempt:attemptId,p_item:it.id,p_scores:scores,p_comment:com.value.trim()});toast('Baho saqlandi');plaGrade(attemptId)}
        catch(e){msg.textContent=plaErrText(e)}}}));
      root.append(body);
    });
    root.append(h('p',{class:'tr',text:'Barcha bo‘limlar baholangach, natija avtomatik hisoblanadi va talabaga ko‘rinadi.'}));
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}
function plaErrText(e){const m=String((e&&e.message)||'');
  if(m.indexOf('score_out_of_range')>=0)return 'Ball mezon maksimalidan oshmasin.';
  if(m.indexOf('missing_criterion')>=0)return 'Barcha mezonlarga baho qo‘ying.';
  return adbErr(e)}

/* Retake permission: find a student by email and toggle. */
function plaRetakeBox(){
  const q=h('input',{type:'search',class:'adb-in',placeholder:'Email'});
  const out=h('div',{class:'lm-qlist'});
  const find=h('button',{class:'b alt',type:'button',text:'Qidirish',onclick:async()=>{
    out.textContent='';
    try{const rows=await sbRest('GET','profiles?select=id,email,full_name,placement_status,placement_retake_allowed&email=ilike.*'+encodeURIComponent(q.value.trim())+'*&limit=10');
      if(!rows.length)out.append(h('p',{class:'tr',text:'Topilmadi.'}));
      rows.forEach(r=>{const on=!!r.placement_retake_allowed;
        out.append(h('div',{class:'lm-row'},h('span',{text:(r.full_name||'')+' · '+r.email}),h('small',{class:'tr',text:r.placement_status}),
          h('button',{class:'b alt',type:'button',text:on?'Ruxsatni bekor qilish':'Qayta topshirishga ruxsat',onclick:async()=>{
            try{await sbRest('POST','rpc/placement_set_retake',{p_user:r.id,p_allowed:!on});toast('Saqlandi');plaMain()}catch(e){toast(adbErr(e))}}})))})
    }catch(e){out.append(h('p',{class:'tr',text:adbErr(e)}))}}});
  return h('div',null,h('div',{class:'lm-row'},q,find),out);
}

/* Analytics with filters (date, level, exam). */
function plaAnalyticsBox(exams){
  const from=h('input',{type:'date',class:'adb-in'}),to=h('input',{type:'date',class:'adb-in'});
  const lvl=h('select',{class:'adb-in'},h('option',{value:'',text:'Barcha darajalar'}),...plaLevels.map(l=>h('option',{value:l,text:l})));
  const ex=h('select',{class:'adb-in'},h('option',{value:'',text:'Barcha imtihonlar'}),...exams.map(e=>h('option',{value:e.id,text:e.title})));
  const out=h('div',{class:'pl-bars'});
  const run=async()=>{out.textContent='Hisoblanmoqda…';
    try{const r=await sbRest('POST','rpc/placement_analytics',{p_from:from.value?new Date(from.value+'T00:00:00').toISOString():null,p_to:to.value?new Date(to.value+'T23:59:59').toISOString():null,p_level:lvl.value||null,p_exam:ex.value||null});
      out.textContent='';
      out.append(h('div',{class:'pl-overall'},h('div',null,h('small',{class:'tr',text:'Yakunlangan imtihonlar'}),h('b',{class:'pl-big',text:String(r.completed||0)})),
        h('div',null,h('small',{class:'tr',text:'O‘rtacha umumiy natija'}),h('b',{class:'pl-big',text:r.avg_overall==null?'—':r.avg_overall+'%'}))));
      const lv=r.levels||{};out.append(h('h4',{text:'Daraja taqsimoti'}),...plaLevels.filter(l=>lv[l]).map(l=>h('div',{class:'pl-row'},h('b',{text:l+' · '+lv[l]}))));
      const sk=r.avg_skills||{};out.append(h('h4',{text:'Ko‘nikmalar o‘rtachasi'}),...Object.keys(PL_SKILL).filter(k=>sk[k]!=null).map(k=>plBar(k,{status:'final',pct:sk[k]})));
      const wk=r.weak_skills||{};out.append(h('h4',{text:'Ko‘p uchraydigan zaif tomonlar'}),...Object.keys(wk).map(k=>h('div',{class:'tr',text:PL_SKILL[k]+': '+wk[k]})));
      out.append(h('h4',{text:'Oylar bo‘yicha'}),...(r.by_month||[]).map(m=>h('div',{class:'tr',text:m.month+' · o‘rtacha '+m.avg+'% · '+m.n+' ta'})));
    }catch(e){out.textContent='';out.append(h('p',{class:'tr',text:adbErr(e)}))}};
  return h('div',null,h('div',{class:'adb-filters'},from,to,lvl,ex,h('button',{class:'b',type:'button',text:'Hisoblash',onclick:run})),out);
}
