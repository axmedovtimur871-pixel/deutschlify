/* ---------- LMS: groups (admin), teacher workspace, student workspace, live classroom ----------
   Every read and write goes through Supabase with the signed-in user's token. Row Level Security decides
   what each role can see; this file only renders what the database returns. */
const LMS={room:null,sessionId:null,isHost:false,lkLoading:null};
const lmsUid=()=>{const u=curUser();return u?u.id:null};
const lmsLevels=['A1','A2','B1','B2','C1'];
const lmsSessTxt={scheduled:'Rejalashtirilgan',live:'Jonli',ended:'Tugagan',cancelled:'Bekor qilingan'};
const lmsFmt=s=>s?new Date(s).toLocaleString('uz-UZ',{dateStyle:'medium',timeStyle:'short'}):'—';
const lmsErr=e=>{const m=String((e&&e.message)||'');if(m==='signin')return 'Avval hisobga kiring.';if(m.indexOf('403')>=0)return 'Sizda bu amal uchun ruxsat yo‘q.';return 'Xatolik yuz berdi. Internetni tekshirib, qayta urining.'};
const lmsLines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
const lmsBtn=(txt,fn,cls)=>h('button',{class:'btn '+(cls||''),text:txt,onclick:fn});
const lmsMsg=(el,txt,bad)=>{el.innerHTML='';if(txt)el.append(h('p',{class:bad?'lms-err':'lms-ok',text:txt}))};
const lmsEmpty=t=>h('p',{class:'lms-empty',text:t});
const lmsRoleFromRow=r=>r&&r.groups?r.groups:r;

/* ---------- Admin: Groups module ---------- */
async function lgMain(sel){
  const root=$('lg-root');root.innerHTML='';
  try{
    if(sel)return lgDetail(root,sel);
    const [groups,mem,tch]=await Promise.all([
      sbRest('GET','groups?select=*&order=created_at.desc'),
      sbRest('GET','group_members?select=group_id&status=eq.active'),
      sbRest('GET','group_teachers?select=group_id')]);
    const cnt=(rows)=>rows.reduce((a,r)=>(a[r.group_id]=(a[r.group_id]||0)+1,a),{});
    const mc=cnt(mem),tc=cnt(tch);
    root.append(h('div',{class:'lms-head'},
      h('div',{},h('h2',{text:'Guruhlar'}),h('p',{class:'lms-sub',text:groups.length+' ta guruh. Guruhga o‘qituvchi va talabalar biriktiriladi.'})),
      lmsBtn('+ Yangi guruh',()=>lgEdit(root,null),'primary')));
    if(!groups.length){root.append(lmsEmpty('Hali guruh yo‘q. “Yangi guruh” tugmasi bilan birinchi guruhni yarating.'));return}
    const grid=h('div',{class:'lms-grid'});
    groups.forEach(g=>grid.append(h('button',{class:'lms-gcard'+(g.status==='archived'?' arch':''),onclick:()=>lgMain(g.id)},
      h('div',{class:'lms-row'},h('span',{class:'lms-lvl',text:g.cefr_level}),h('span',{class:'lms-st',text:g.status==='archived'?'Arxivlangan':'Faol'})),
      h('b',{class:'lms-gname',text:g.name}),
      h('p',{class:'lms-meta',text:(mc[g.id]||0)+' talaba · '+(tc[g.id]||0)+' o‘qituvchi'}),
      h('p',{class:'lms-meta',text:(g.schedule||[]).join(' · ')||'Jadval belgilanmagan'}))));
    root.append(grid);
  }catch(e){root.append(h('p',{class:'lms-err',text:lmsErr(e)}))}
}

function lgEdit(root,g){
  const isNew=!g;g=g||{name:'',description:'',cefr_level:'A1',status:'active',schedule:[]};
  const name=h('input',{class:'inp',value:g.name,maxlength:'120',placeholder:'Masalan: A1 kechki guruh'});
  const desc=h('textarea',{class:'inp',rows:'3',placeholder:'Guruh haqida qisqa izoh'});desc.value=g.description||'';
  const lvl=h('select',{class:'inp'},...lmsLevels.map(l=>h('option',{value:l,text:l})));
  lvl.value=g.cefr_level;
  const sch=h('textarea',{class:'inp',rows:'3',placeholder:'Har bir qatorga bitta dars vaqti. Masalan: Dushanba 18:00–19:30'});sch.value=(g.schedule||[]).join('\n');
  const msg=h('div',{});
  const save=async()=>{
    const row={name:name.value.trim(),description:desc.value.trim()||null,cefr_level:lvl.value,schedule:lmsLines(sch.value)};
    if(!row.name){lmsMsg(msg,'Guruh nomini kiriting.',true);return}
    try{
      if(isNew){row.created_by=lmsUid();await sbRest('POST','groups',[row]);lgMain()}
      else{await sbRest('PATCH','groups?id=eq.'+g.id,row);lgMain(g.id)}
    }catch(e){lmsMsg(msg,lmsErr(e),true)}
  };
  root.innerHTML='';
  root.append(h('div',{class:'lms-head'},h('div',{},h('h2',{text:isNew?'Yangi guruh':'Guruhni tahrirlash'})),
    lmsBtn('← Orqaga',()=>isNew?lgMain():lgMain(g.id))));
  root.append(h('div',{class:'lms-panel lms-form'},
    h('label',{},h('span',{text:'Nomi'}),name),
    h('label',{},h('span',{text:'Daraja (CEFR)'}),lvl),
    h('label',{},h('span',{text:'Izoh'}),desc),
    h('label',{},h('span',{text:'Dars jadvali'}),sch),
    msg,
    h('div',{class:'lms-actions'},lmsBtn('Saqlash',save,'primary'))));
}

async function lgDetail(root,id){
  const [gArr,teachers]=await Promise.all([
    sbRest('GET','groups?id=eq.'+id+'&select=*'),
    sbRest('GET','group_teachers?group_id=eq.'+id+'&select=user_id')]);
  const g=gArr[0];if(!g){root.append(h('p',{class:'lms-err',text:'Guruh topilmadi.'}));return}
  const rosterRows=await sbRest('POST','rpc/group_roster',{gid:id});
  const profs=new Map(rosterRows.map(r=>[r.user_id,r]));
  const roster=rosterRows.filter(r=>r.status==='active');
  const ids=roster.map(r=>r.user_id);
  const done=ids.length?await sbRest('GET','lesson_progress?select=user_id&status=eq.completed&user_id=in.('+ids.join(',')+')'):[];
  const doneBy=done.reduce((a,r)=>(a[r.user_id]=(a[r.user_id]||0)+1,a),{});
  const tIds=teachers.map(t=>t.user_id);
  const tProfs=tIds.length?await sbRest('GET','profiles?select=id,full_name,email&id=in.('+tIds.join(',')+')'):[];
  const msg=h('div',{});
  const refresh=()=>lgDetail(root,id);

  root.innerHTML='';
  root.append(h('div',{class:'lms-head'},
    h('div',{},h('h2',{text:g.name}),h('p',{class:'lms-sub',text:g.cefr_level+' · '+(g.status==='archived'?'Arxivlangan':'Faol')+' · '+((g.schedule||[]).join(' · ')||'Jadval yo‘q')})),
    h('div',{class:'lms-actions'},
      lmsBtn('← Guruhlar',()=>lgMain()),
      lmsBtn('Tahrirlash',()=>lgEdit(root,g)),
      lmsBtn(g.status==='archived'?'Qayta faollashtirish':'Arxivlash',async()=>{
        try{await sbRest('PATCH','groups?id=eq.'+id,{status:g.status==='archived'?'active':'archived'});refresh()}catch(e){lmsMsg(msg,lmsErr(e),true)}
      }))));
  root.append(msg);

  // Teachers
  const tEmail=h('input',{class:'inp',placeholder:'O‘qituvchi emaili',type:'email'});
  const tBox=h('div',{class:'lms-panel'},h('h3',{text:'O‘qituvchilar'}));
  tProfs.forEach(p=>tBox.append(h('div',{class:'lms-line'},h('span',{text:(p.full_name||p.email)+(p.full_name?' · '+p.email:'')}),
    lmsBtn('Olib tashlash',async()=>{try{await sbRest('DELETE','group_teachers?group_id=eq.'+id+'&user_id=eq.'+p.id);refresh()}catch(e){lmsMsg(msg,lmsErr(e),true)}},'ghost'))));
  if(!tProfs.length)tBox.append(lmsEmpty('O‘qituvchi biriktirilmagan.'));
  tBox.append(h('div',{class:'lms-add'},tEmail,lmsBtn('Biriktirish',async()=>{
    try{
      const p=await lmsFindUser(tEmail.value);
      await sbRest('POST','group_teachers',[{group_id:id,user_id:p.id,assigned_by:lmsUid()}]);refresh();
    }catch(e){lmsMsg(msg,e.message==='notfound'?'Bunday email topilmadi.':lmsErr(e),true)}
  },'primary')));

  // Members
  const mEmail=h('input',{class:'inp',placeholder:'Talaba emaili',type:'email'});
  const mBox=h('div',{class:'lms-panel'},h('h3',{text:'Talabalar ('+roster.length+')'}));
  roster.forEach(r=>mBox.append(h('div',{class:'lms-line'},
    h('span',{text:(r.full_name||r.email)+' · '+(doneBy[r.user_id]||0)+' ta dars tugallangan'}),
    lmsBtn('Chiqarish',async()=>{try{await sbRest('PATCH','group_members?group_id=eq.'+id+'&user_id=eq.'+r.user_id,{status:'removed'});refresh()}catch(e){lmsMsg(msg,lmsErr(e),true)}},'ghost'))));
  if(!roster.length)mBox.append(lmsEmpty('Talabalar hali qo‘shilmagan.'));
  mBox.append(h('div',{class:'lms-add'},mEmail,lmsBtn('Qo‘shish',async()=>{
    try{
      const p=await lmsFindUser(mEmail.value);
      await sbRest('POST','group_members?on_conflict=group_id,user_id',[{group_id:id,user_id:p.id,status:'active'}],{Prefer:'resolution=merge-duplicates,return=representation'});
      refresh();
    }catch(e){lmsMsg(msg,e.message==='notfound'?'Bunday email topilmadi.':lmsErr(e),true)}
  },'primary')));

  root.append(h('div',{class:'lms-two'},tBox,mBox));
}

async function lmsFindUser(email){
  const e=String(email||'').trim().toLowerCase();
  if(!e)throw new Error('notfound');
  const r=await sbRest('GET','profiles?select=id,full_name,email&email=ilike.'+encodeURIComponent(e));
  if(!r.length)throw new Error('notfound');
  return r[0];
}

/* ---------- Teacher workspace ---------- */
let LT={group:null,tab:'plans'};
async function ltMain(){
  const root=$('lt-root');root.innerHTML='';
  try{
    const rows=await sbRest('GET','group_teachers?select=group_id,groups(id,name,cefr_level,status,schedule)&user_id=eq.'+lmsUid());
    const groups=rows.map(lmsRoleFromRow).filter(Boolean);
    root.append(h('div',{class:'lms-head'},h('div',{},h('h2',{text:'Dars paneli'}),h('p',{class:'lms-sub',text:'Sizga biriktirilgan guruhlar, dars rejalari, jonli darslar va uy vazifalari.'}))));
    if(!groups.length){root.append(lmsEmpty('Sizga hali guruh biriktirilmagan. Administrator guruhga sizni biriktiradi.'));return}
    const pick=h('div',{class:'lms-tabs'},...groups.map(g=>h('button',{class:'lms-tab'+(LT.group===g.id?' on':''),text:g.name+' · '+g.cefr_level,onclick:()=>{LT.group=g.id;ltMain()}})));
    if(!LT.group||!groups.some(g=>g.id===LT.group))LT.group=groups[0].id;
    root.append(pick);
    const cur=groups.find(g=>g.id===LT.group);
    const tabs=h('div',{class:'lms-tabs sub'},...[['plans','Dars rejalari'],['live','Jonli darslar'],['hw','Uy vazifalari'],['roster','Talabalar']].map(([k,l])=>
      h('button',{class:'lms-tab'+(LT.tab===k?' on':''),text:l,onclick:()=>{LT.tab=k;ltMain()}})));
    root.append(tabs);
    const body=h('div',{});root.append(body);
    if(LT.tab==='plans')await ltPlans(body,cur.id);
    if(LT.tab==='live')await ltLive(body,cur.id);
    if(LT.tab==='hw')await ltHomework(body,cur.id);
    if(LT.tab==='roster')await ltRoster(body,cur.id);
  }catch(e){root.append(h('p',{class:'lms-err',text:lmsErr(e)}))}
}

async function ltPlans(body,gid){
  const plans=await sbRest('GET','lesson_plans?group_id=eq.'+gid+'&order=position.asc,created_at.asc');
  const msg=h('div',{});
  const title=h('input',{class:'inp',placeholder:'Dars mavzusi'});
  const obj=h('textarea',{class:'inp',rows:'3',placeholder:'Maqsadlar: har bir qatorga bitta maqsad'});
  const mat=h('textarea',{class:'inp',rows:'2',placeholder:'Materiallar: har bir qatorda “nom | havola” (havola ixtiyoriy)'});
  body.append(h('div',{class:'lms-panel lms-form'},h('h3',{text:'Yangi dars rejasi'}),
    h('label',{},h('span',{text:'Mavzu'}),title),h('label',{},h('span',{text:'Maqsadlar'}),obj),h('label',{},h('span',{text:'Materiallar'}),mat),msg,
    h('div',{class:'lms-actions'},lmsBtn('Rejani saqlash',async()=>{
      if(!title.value.trim()){lmsMsg(msg,'Mavzuni kiriting.',true);return}
      const materials=lmsLines(mat.value).map(l=>{const [t,u]=l.split('|').map(x=>x.trim());return {title:t,url:u||null}});
      try{await sbRest('POST','lesson_plans',[{group_id:gid,title:title.value.trim(),objectives:lmsLines(obj.value),materials,position:plans.length+1,created_by:lmsUid()}]);ltMain()}
      catch(e){lmsMsg(msg,lmsErr(e),true)}},'primary'))));
  if(!plans.length)body.append(lmsEmpty('Hali dars rejasi yo‘q.'));
  plans.forEach(p=>body.append(h('div',{class:'lms-panel'},h('div',{class:'lms-row'},h('b',{text:p.title}),
    lmsBtn('O‘chirish',async()=>{if(!confirm('Dars rejasini o‘chirasizmi?'))return;try{await sbRest('DELETE','lesson_plans?id=eq.'+p.id);ltMain()}catch(e){lmsMsg(msg,lmsErr(e),true)}},'ghost')),
    h('ul',{class:'lms-list'},...(p.objectives||[]).map(o=>h('li',{text:o}))),
    h('div',{class:'lms-meta',text:(p.materials||[]).map(m=>m.title).join(' · ')}))));
  body.append(msg);
}

async function ltLive(body,gid){
  const [sessions,plans]=await Promise.all([
    sbRest('GET','live_sessions?group_id=eq.'+gid+'&order=scheduled_at.desc'),
    sbRest('GET','lesson_plans?group_id=eq.'+gid+'&select=id,title&order=position.asc')]);
  const msg=h('div',{});
  const title=h('input',{class:'inp',placeholder:'Dars nomi'});
  const when=h('input',{class:'inp',type:'datetime-local'});
  const plan=h('select',{class:'inp'},h('option',{value:'',text:'Dars rejasisiz'}),...plans.map(p=>h('option',{value:p.id,text:p.title})));
  body.append(h('div',{class:'lms-panel lms-form'},h('h3',{text:'Yangi jonli dars'}),
    h('label',{},h('span',{text:'Nomi'}),title),h('label',{},h('span',{text:'Vaqti'}),when),h('label',{},h('span',{text:'Dars rejasi'}),plan),msg,
    h('div',{class:'lms-actions'},lmsBtn('Darsni rejalashtirish',async()=>{
      if(!title.value.trim()||!when.value){lmsMsg(msg,'Nomi va vaqtini kiriting.',true);return}
      try{await sbRest('POST','live_sessions',[{group_id:gid,title:title.value.trim(),scheduled_at:new Date(when.value).toISOString(),lesson_plan_id:plan.value||null,created_by:lmsUid()}]);ltMain()}
      catch(e){lmsMsg(msg,lmsErr(e),true)}},'primary'))));
  if(!sessions.length)body.append(lmsEmpty('Jonli darslar hali rejalashtirilmagan.'));
  sessions.forEach(s=>{
    const acts=h('div',{class:'lms-actions'});
    const setStatus=async(st,extra)=>{try{await sbRest('PATCH','live_sessions?id=eq.'+s.id,Object.assign({status:st},extra||{}));ltMain()}catch(e){lmsMsg(msg,lmsErr(e),true)}};
    if(s.status==='scheduled'){
      acts.append(lmsBtn('Darsni boshlash',()=>setStatus('live',{started_at:new Date().toISOString()}),'primary'));
      acts.append(lmsBtn('Bekor qilish',()=>setStatus('cancelled'),'ghost'));
    }
    if(s.status==='live'){
      acts.append(lmsBtn('Jonli xonaga kirish',()=>nav('live',s.id),'primary'));
      acts.append(lmsBtn('Darsni tugatish',()=>setStatus('ended',{ended_at:new Date().toISOString()}),'ghost'));
    }
    const att=s.status==='live'||s.status==='ended'?sessionAttendance(s.id):null;
    const box=h('div',{class:'lms-panel'},h('div',{class:'lms-row'},h('b',{text:s.title}),h('span',{class:'lms-st',text:lmsSessTxt[s.status]})),
      h('p',{class:'lms-meta',text:lmsFmt(s.scheduled_at)}),acts);
    if(att)att.then(rows=>box.append(h('p',{class:'lms-meta',text:'Davomat: '+rows.length+' ta talaba'}))).catch(()=>{});
    body.append(box);
  });
  body.append(msg);
}
async function sessionAttendance(sid){return sbRest('GET','attendance?session_id=eq.'+sid+'&select=user_id,joined_at')}

async function ltHomework(body,gid){
  const [assignments,plans]=await Promise.all([
    sbRest('GET','assignments?group_id=eq.'+gid+'&order=due_at.asc.nullslast,created_at.desc'),
    sbRest('GET','lesson_plans?group_id=eq.'+gid+'&select=id,title&order=position.asc')]);
  const msg=h('div',{});
  const title=h('input',{class:'inp',placeholder:'Vazifa nomi'});
  const ins=h('textarea',{class:'inp',rows:'3',placeholder:'Topshiriq matni'});
  const due=h('input',{class:'inp',type:'datetime-local'});
  const plan=h('select',{class:'inp'},h('option',{value:'',text:'Dars rejasisiz'}),...plans.map(p=>h('option',{value:p.id,text:p.title})));
  body.append(h('div',{class:'lms-panel lms-form'},h('h3',{text:'Yangi uy vazifasi'}),
    h('label',{},h('span',{text:'Nomi'}),title),h('label',{},h('span',{text:'Topshiriq'}),ins),
    h('label',{},h('span',{text:'Muddat'}),due),h('label',{},h('span',{text:'Dars rejasi'}),plan),msg,
    h('div',{class:'lms-actions'},lmsBtn('Vazifa yaratish',async()=>{
      if(!title.value.trim()){lmsMsg(msg,'Vazifa nomini kiriting.',true);return}
      try{await sbRest('POST','assignments',[{group_id:gid,title:title.value.trim(),instructions:ins.value.trim(),due_at:due.value?new Date(due.value).toISOString():null,lesson_plan_id:plan.value||null,created_by:lmsUid()}]);ltMain()}
      catch(e){lmsMsg(msg,lmsErr(e),true)}},'primary'))));
  if(!assignments.length)body.append(lmsEmpty('Uy vazifalari hali yo‘q.'));
  const roster=await sbRest('POST','rpc/group_roster',{gid});
  const nm=new Map(roster.map(r=>[r.user_id,r.full_name||r.email]));
  for(const a of assignments){
    const subs=await sbRest('GET','submissions?assignment_id=eq.'+a.id+'&select=*');
    const box=h('div',{class:'lms-panel'},h('b',{text:a.title}),h('p',{class:'lms-meta',text:'Muddat: '+lmsFmt(a.due_at)+' · '+subs.length+' ta topshiriq'}));
    subs.forEach(s=>{
      const g=h('input',{class:'inp sm',type:'number',min:'0',max:'100',value:s.grade==null?'':String(s.grade)});
      const fb=h('input',{class:'inp',placeholder:'Izoh',value:s.feedback||''});
      box.append(h('div',{class:'lms-sub-row'},h('div',{},h('b',{text:nm.get(s.user_id)||'Talaba'}),h('p',{class:'lms-meta',text:s.content||'(bo‘sh)'})),
        g,fb,lmsBtn('Baholash',async()=>{
          const v=g.value===''?null:Number(g.value);
          if(v!==null&&(!Number.isInteger(v)||v<0||v>100)){lmsMsg(msg,'Baho 0 dan 100 gacha butun son bo‘lishi kerak.',true);return}
          try{await sbRest('PATCH','submissions?id=eq.'+s.id,{grade:v,feedback:fb.value.trim()||null,graded_at:new Date().toISOString()});ltMain()}
          catch(e){lmsMsg(msg,lmsErr(e),true)}},'primary')));
    });
    body.append(box);
  }
  body.append(msg);
}

async function ltRoster(body,gid){
  const [roster,sessions]=await Promise.all([
    sbRest('POST','rpc/group_roster',{gid}),
    sbRest('GET','live_sessions?group_id=eq.'+gid+'&status=in.(live,ended)&select=id,title,scheduled_at&order=scheduled_at.desc&limit=5')]);
  const active=roster.filter(r=>r.status==='active');
  body.append(h('div',{class:'lms-panel'},h('h3',{text:'Talabalar ('+active.length+')'}),
    ...(active.length?active.map(r=>h('div',{class:'lms-line'},h('span',{text:r.full_name||r.email}),h('span',{class:'lms-meta',text:r.email||''}))):[lmsEmpty('Talabalar yo‘q.')])));
  for(const s of sessions){
    const att=await sessionAttendance(s.id);
    const who=new Set(att.map(a=>a.user_id));
    body.append(h('div',{class:'lms-panel'},h('b',{text:s.title+' · '+lmsFmt(s.scheduled_at)}),
      h('p',{class:'lms-meta',text:'Davomat: '+who.size+' / '+active.length+' talaba'}),
      ...active.map(r=>h('div',{class:'lms-line'},h('span',{text:r.full_name||r.email}),h('span',{class:'lms-st',text:who.has(r.user_id)?'Keldi':'Kelmadi'})))));
  }
}

/* ---------- Student workspace ---------- */
async function lsMain(){
  const root=$('ls-root');root.innerHTML='';
  try{
    const uid=lmsUid();
    const rows=await sbRest('GET','group_members?select=group_id,groups(id,name,cefr_level,status,schedule)&user_id=eq.'+uid+'&status=eq.active');
    const groups=rows.map(lmsRoleFromRow).filter(g=>g&&g.status==='active');
    root.append(h('div',{class:'lms-head'},h('div',{},h('h2',{text:'Mening guruhim'}),h('p',{class:'lms-sub',text:'Faqat sizning guruhingiz materiallari ko‘rinadi.'}))));
    if(!groups.length){root.append(lmsEmpty('Siz hali guruhga qo‘shilmagansiz. Administrator sizni guruhga biriktiradi.'));return}
    for(const g of groups)await lsGroup(root,g);
  }catch(e){root.append(h('p',{class:'lms-err',text:lmsErr(e)}))}
}

async function lsGroup(root,g){
  const uid=lmsUid();
  const [next,plans,assignments,mine,progress,lessons]=await Promise.all([
    sbRest('GET','live_sessions?group_id=eq.'+g.id+'&status=in.(scheduled,live)&order=scheduled_at.asc&limit=1'),
    sbRest('GET','lesson_plans?group_id=eq.'+g.id+'&order=position.asc'),
    sbRest('GET','assignments?group_id=eq.'+g.id+'&order=due_at.asc.nullslast'),
    sbRest('GET','submissions?user_id=eq.'+uid+'&select=*'),
    sbRest('GET','lesson_progress?user_id=eq.'+uid+'&status=eq.completed&select=lesson_id'),
    sbRest('GET','lessons?status=eq.published&select=id')]);
  const s=next[0];
  const msg=h('div',{});
  const subBy=new Map(mine.map(x=>[x.assignment_id,x]));
  const total=lessons.length,done=progress.length;

  root.append(h('div',{class:'lms-panel lms-hero'},
    h('span',{class:'lms-lvl',text:g.cefr_level}),h('h3',{text:g.name}),
    h('p',{class:'lms-meta',text:(g.schedule||[]).join(' · ')||'Jadval belgilanmagan'}),
    s?h('div',{class:'lms-next'},h('div',{},h('b',{text:s.title}),h('p',{class:'lms-meta',text:lmsFmt(s.scheduled_at)+' · '+lmsSessTxt[s.status]})),
      s.status==='live'?lmsBtn('Jonli darsga qo‘shilish',()=>nav('live',s.id),'primary'):h('span',{class:'lms-meta',text:'Dars hali boshlanmagan'}))
    :lmsEmpty('Keyingi dars rejalashtirilmagan.'),
    h('div',{class:'lms-progress'},h('span',{text:'Kurs progressi: '+(total?done+' / '+total+' dars':'hali darslar chop etilmagan')}),
      total?h('div',{class:'lms-bar'},h('i',{style:'width:'+Math.round(done/total*100)+'%'})):'')));

  const plansBox=h('div',{class:'lms-panel'},h('h3',{text:'Dars rejalari'}));
  plans.forEach(p=>plansBox.append(h('div',{class:'lms-plan'},h('b',{text:p.title}),
    h('ul',{class:'lms-list'},...(p.objectives||[]).map(o=>h('li',{text:o}))),
    h('div',{class:'lms-meta',text:(p.materials||[]).map(m=>m.title).join(' · ')}))));
  if(!plans.length)plansBox.append(lmsEmpty('Dars rejalari hali qo‘shilmagan.'));
  root.append(plansBox);

  const hw=h('div',{class:'lms-panel'},h('h3',{text:'Uy vazifalari'}));
  if(!assignments.length)hw.append(lmsEmpty('Uy vazifasi yo‘q.'));
  assignments.forEach(a=>{
    const sub=subBy.get(a.id);
    const ta=h('textarea',{class:'inp',rows:'4',placeholder:'Javobingizni yozing'});ta.value=sub?sub.content:'';
    const locked=sub&&sub.grade!=null;
    hw.append(h('div',{class:'lms-plan'},h('div',{class:'lms-row'},h('b',{text:a.title}),h('span',{class:'lms-st',text:a.due_at?'Muddat: '+lmsFmt(a.due_at):''})),
      a.instructions?h('p',{text:a.instructions}):'',
      locked?h('p',{class:'lms-ok',text:'Baho: '+sub.grade+' / 100'+(sub.feedback?' · '+sub.feedback:'')}):'',
      ta,
      locked?h('p',{class:'lms-meta',text:'Baholangan topshiriq o‘zgartirilmaydi.'}):lmsBtn(sub?'Yangilash':'Topshirish',async()=>{
        if(!ta.value.trim()){lmsMsg(msg,'Javobni yozing.',true);return}
        try{await sbRest('POST','submissions?on_conflict=assignment_id,user_id',[{assignment_id:a.id,user_id:uid,content:ta.value.trim(),submitted_at:new Date().toISOString()}],{Prefer:'resolution=merge-duplicates,return=representation'});lsMain()}
        catch(e){lmsMsg(msg,lmsErr(e),true)}},'primary')));
  });
  hw.append(msg);
  root.append(hw);
}

/* ---------- Live classroom (LiveKit) ---------- */
const LK_SRC='https://cdn.jsdelivr.net/npm/livekit-client@2.26.2/dist/livekit-client.umd.js';
function lkLoad(){
  if(window.LivekitClient)return Promise.resolve(window.LivekitClient);
  if(!LMS.lkLoading)LMS.lkLoading=new Promise((res,rej)=>{
    const s=document.createElement('script');s.src=LK_SRC;s.async=true;
    s.onload=()=>window.LivekitClient?res(window.LivekitClient):rej(new Error('lk'));
    s.onerror=()=>rej(new Error('lk'));document.head.appendChild(s);
  });
  return LMS.lkLoading;
}

async function llMain(sid){
  const root=$('ll-root');root.innerHTML='';
  if(!sid){root.append(lmsEmpty('Dars tanlanmagan.'));return}
  root.append(h('div',{class:'lms-head'},h('div',{},h('h2',{text:'Jonli dars'})),lmsBtn('← Orqaga',()=>{llLeave();nav('mygroup')})));
  const status=h('p',{class:'lms-meta',text:'Ulanmoqda…'});root.append(status);
  try{
    const tk=await cloud.token();if(!tk)throw new Error('signin');
    const r=await fetch(SB_URL+'/functions/v1/livekit-token',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify({session_id:sid})});
    const data=await r.json().catch(()=>({}));
    if(r.status===503){status.className='lms-err';status.textContent='Jonli dars hali sozlanmagan: LiveKit kalitlari o‘rnatilmagan. Administrator LIVEKIT_URL, LIVEKIT_API_KEY va LIVEKIT_API_SECRET ni funksiya sirlariga qo‘shishi kerak.';return}
    if(r.status===409){status.className='lms-err';status.textContent='Dars hozir jonli emas.';return}
    if(!r.ok){status.className='lms-err';status.textContent='Xonaga kirish rad etildi.';return}
    const LK=await lkLoad();
    await llConnect(LK,data,root,status,sid);
  }catch(e){status.className='lms-err';status.textContent='Ulanishda xatolik: '+((e&&e.message)||String(e)).slice(0,300);console.error('live join failed',e)}
}

async function llConnect(LK,data,root,status,sid){
  llLeave();
  const room=new LK.Room({adaptiveStream:true,dynacast:true});
  LMS.room=room;LMS.sessionId=sid;LMS.isHost=data.role==='teacher';
  const stage=h('div',{class:'lms-stage'});
  const side=h('div',{class:'lms-side'});
  const chatLog=h('div',{class:'lms-chat'});
  const chatIn=h('input',{class:'inp',placeholder:'Xabar yozing…'});
  const parts=h('ul',{class:'lms-list'});
  const ctrl=h('div',{class:'lms-actions'});
  const tiles=new Map();

  const addTile=(id,name,track,local)=>{
    let t=tiles.get(id);
    if(!t){t=h('div',{class:'lms-tile'},h('span',{class:'lms-tname',text:name+(local?' (siz)':'')}));tiles.set(id,t);stage.append(t)}
    if(track&&track.kind==='video'){const el=track.attach();el.className='lms-video';el.muted=!!local;t.prepend(el)}
    if(track&&track.kind==='audio'&&!local){const el=track.attach();el.hidden=true;t.append(el)}
  };
  const refreshParts=()=>{
    parts.innerHTML='';
    const all=[room.localParticipant,...room.remoteParticipants.values()];
    all.forEach(p=>parts.append(h('li',{text:(p.name||p.identity)+(p===room.localParticipant?' (siz)':'')})));
  };
  room.on(LK.RoomEvent.TrackSubscribed,(track,pub,p)=>{addTile(p.identity,p.name||p.identity,track,false);refreshParts()});
  room.on(LK.RoomEvent.TrackUnsubscribed,(track,pub,p)=>{track.detach().forEach(el=>el.remove())});
  room.on(LK.RoomEvent.ParticipantConnected,refreshParts);
  room.on(LK.RoomEvent.ParticipantDisconnected,(p)=>{const t=tiles.get(p.identity);if(t){t.remove();tiles.delete(p.identity)}refreshParts()});
  room.on(LK.RoomEvent.DataReceived,(payload,p)=>{
    try{const m=JSON.parse(new TextDecoder().decode(payload));
      chatLog.append(h('div',{class:'lms-msg'},h('b',{text:(p&&(p.name||p.identity))||'Ishtirokchi'}),h('span',{text:': '+String(m.text||'').slice(0,500)})));
      chatLog.scrollTop=chatLog.scrollHeight;}catch(e){}
  });
  room.on(LK.RoomEvent.Disconnected,()=>{status.className='lms-meta';status.textContent='Xonadan chiqdingiz.'});

  const toggle=(label,fn)=>{const b=lmsBtn(label,async()=>{try{await fn(b)}catch(e){status.className='lms-err';status.textContent='Qurilmaga kirish rad etildi yoki mavjud emas.'}},'ghost');return b};
  let micOn=true,camOn=true,scrOn=false;
  const micBtn=toggle('Mikrofon: yoqiq',async b=>{micOn=!micOn;await room.localParticipant.setMicrophoneEnabled(micOn);b.textContent='Mikrofon: '+(micOn?'yoqiq':'o‘chiq')});
  const camBtn=toggle('Kamera: yoqiq',async b=>{camOn=!camOn;await room.localParticipant.setCameraEnabled(camOn);b.textContent='Kamera: '+(camOn?'yoqiq':'o‘chiq')});
  const scrBtn=toggle('Ekranni ulashish',async b=>{scrOn=!scrOn;await room.localParticipant.setScreenShareEnabled(scrOn);b.textContent=scrOn?'Ulashishni to‘xtatish':'Ekranni ulashish'});
  ctrl.append(micBtn,camBtn,scrBtn,lmsBtn('Chiqish',()=>{llLeave();nav('mygroup')},'ghost'));
  if(LMS.isHost)ctrl.append(lmsBtn('Darsni tugatish',async()=>{
    try{await sbRest('PATCH','live_sessions?id=eq.'+sid,{status:'ended',ended_at:new Date().toISOString()})}catch(e){}
    llLeave();nav('teach');
  },'primary'));

  const send=h('button',{class:'btn primary',text:'Yuborish',onclick:async()=>{
    const t=chatIn.value.trim();if(!t)return;
    const bytes=new TextEncoder().encode(JSON.stringify({text:t}));
    await room.localParticipant.publishData(bytes,{reliable:true});
    chatLog.append(h('div',{class:'lms-msg'},h('b',{text:'Siz'}),h('span',{text:': '+t})));chatIn.value='';chatLog.scrollTop=chatLog.scrollHeight;
  }});
  side.append(h('h3',{text:'Ishtirokchilar'}),parts,h('h3',{text:'Chat'}),chatLog,h('div',{class:'lms-add'},chatIn,send));

  root.innerHTML='';
  root.append(h('div',{class:'lms-head'},h('div',{},h('h2',{text:data.role==='teacher'?'Jonli dars · O‘qituvchi':'Jonli dars'})),h('div',{},ctrl)));
  root.append(h('div',{class:'lms-live'},stage,side));
  root.append(status);

  try{await room.connect(data.url,data.token)}catch(e){throw new Error('connect: '+((e&&e.message)||String(e)))}
  status.className='lms-ok';status.textContent='Ulandi.';
  await room.localParticipant.setMicrophoneEnabled(true).catch(()=>{});
  await room.localParticipant.setCameraEnabled(true).catch(()=>{status.textContent='Ulandi. Kamera ruxsati berilmadi.'});
  const lp=room.localParticipant;
  lp.trackPublications.forEach(pub=>{if(pub.track&&pub.track.kind==='video')addTile(lp.identity,'Siz',pub.track,true)});
  refreshParts();
}

function llLeave(){
  if(LMS.room){try{LMS.room.disconnect()}catch(e){}LMS.room=null}
  LMS.sessionId=null;LMS.isHost=false;
}
