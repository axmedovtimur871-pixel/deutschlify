/* ---------- Personal Learning Assessment (entry funnel + AI Learning Map) ----------
   A full-screen, one-question-at-a-time onboarding for every first visit. Answers are saved through the
   assessment_* database functions: a guest gets a random token in this browser, and after sign-up or log-in
   the guest assessment is attached to the account (assessment_claim). The learning map is built from the answers
   with fixed rules here, so it costs no AI tokens. Its numbers are estimates, and the screen says so. */
const AS_LV=['A0','A1','A2','B1','B2','C1','C2'];
const AS_LV_NAME={A0:'Boshlang‘ich',A1:'Foundation',A2:'Progress',B1:'Development',B2:'Mastery',C1:'Advanced',C2:'Excellence'};
/* Approximate study hours per CEFR level, used only for planning. Shown to the user as an estimate. */
const AS_HOURS={A1:100,A2:150,B1:250,B2:250,C1:250,C2:300};
const AS_SKILL={sprechen:'Sprechen',horen:'Hören',lesen:'Lesen',schreiben:'Schreiben',grammatik:'Grammatik',wortschatz:'Wortschatz'};
const AS_FEATURE={
  sprechen:{nav:'speak',title:'AI Sprecher',why:'real suhbatda gapirish mashqi, xatolar darhol tuzatiladi.'},
  grammatik:{nav:'teacher',title:'AI Lehrer',why:'grammatika savollarini nemischa va o‘zbekcha tushuntiradi.'},
  schreiben:{nav:'mock',title:'Prüfung (imtihon mashqlari)',why:'yozma topshiriqlar telc uslubida.'},
  horen:{nav:'listen',title:'Hören (tinglash)',why:'eshitib yozish mashqlari.'},
  lesen:{nav:'read',title:'Lesen (o‘qish)',why:'matn o‘qish va tarjimasini ko‘rish.'},
  wortschatz:{nav:'practice',title:'Wortschatz (lug‘at)',why:'takroriy eslab qolish tizimi bilan so‘zlar.'}
};
const AS_STAGE={
  A1:{goal:'Tanishish, oila, kundalik ehtiyoj',gram:['Präsens (fe’l)','Artikel der / die / das','W-Fragen','Possessivartikel'],vocab:500},
  A2:{goal:'Kundalik muloqot va oddiy yozish',gram:['Perfekt','Akkusativ va Dativ','Modalverben','Wechselpräpositionen'],vocab:1000},
  B1:{goal:'Fikr bildirish, sayohat va ish mavzulari',gram:['Konjunktiv II (würde)','Nebensätze','Passiv (Präsens)','Relativsätze'],vocab:2000},
  B2:{goal:'Murakkab mavzular, bahs va batafsil matn',gram:['Passiv (Perfekt, Präteritum)','Konjunktiv I (indirekte Rede)','Partizipialkonstruktionen'],vocab:4000},
  C1:{goal:'Professional va akademik nutq',gram:['Murakkab gap tuzilishi','Nominalisierung','Uslub va nuans'],vocab:6000},
  C2:{goal:'Ona tiliga yaqin nutq',gram:['Uslub va nozik ma’no farqlari'],vocab:8000}
};
const AS_Q=[
  {id:'goal',q:'Nemis tilini nima maqsadda o‘rganmoqchisiz?',type:'single',opts:[['study','Germaniyada o‘qish'],['work','Germaniyada ishlash'],['ausbildung','Ausbildung'],['goethe','Goethe imtihoni'],['telc','TELC imtihoni'],['travel','Sayohat'],['personal','Shaxsiy rivojlanish'],['other','Boshqa']]},
  {id:'level',q:'Hozirgi nemis tili darajangiz qanday?',type:'single',opts:[['A0','A0'],['A1','A1'],['A2','A2'],['B1','B1'],['B2','B2'],['C1','C1'],['C2','C2'],['unknown','Bilmayman']]},
  {id:'target',q:'Qaysi darajaga erishmoqchisiz?',type:'single',opts:[['A1','A1'],['A2','A2'],['B1','B1'],['B2','B2'],['C1','C1'],['C2','C2']],
    when:a=>a.level!==undefined},
  {id:'deadline',q:'Qachongacha natijaga erishmoqchisiz?',type:'single',opts:[['1','1 oy ichida'],['3','3 oy'],['6','6 oy'],['12','1 yil'],['none','Muddat yo‘q']]},
  {id:'exam',q:'Qaysi imtihonga tayyorlanyapsiz?',type:'single',opts:[['goethe','Goethe-Zertifikat'],['telc','TELC'],['notsure','Hali aniq emas']],
    when:a=>a.goal==='goethe'||a.goal==='telc'},
  {id:'examdate',q:'Imtihon sanasi bormi? (ixtiyoriy)',type:'text',placeholder:'Masalan: 2027-03',
    when:a=>a.goal==='goethe'||a.goal==='telc'},
  {id:'weak',q:'Nemis tilida eng katta qiyinchiligingiz nima?',type:'multi',opts:[['sprechen','Sprechen'],['horen','Hören'],['lesen','Lesen'],['schreiben','Schreiben'],['grammatik','Grammatik'],['wortschatz','Wortschatz'],['hammasi','Hammasida']]},
  {id:'speak_problem',q:'Gapirishda asosiy muammo nima?',type:'single',opts:[['words','So‘z topa olmayman'],['grammar','Grammatika chalkash'],['pron','Talaffuz'],['fear','Xato qilishdan qo‘rqaman'],['listen','Tinglab tushunmayman']]},
  {id:'minutes',q:'Kuniga qancha vaqt ajrata olasiz?',type:'single',opts:[['5','5 daqiqa'],['15','15 daqiqa'],['30','30 daqiqa'],['60','60 daqiqa'],['90','90 daqiqa va ko‘proq']]},
  {id:'style',q:'Qanday usulda o‘rganish sizga qulay?',type:'single',opts:[['ai','AI bilan suhbat'],['video','Video darslar'],['tests','Testlar'],['write','Matn yozish'],['audio','Audio mashqlar'],['mix','Aralash']]},
  {id:'topics',q:'Qaysi mavzular sizga qiziq?',type:'multi',opts:[['reisen','Reisen'],['studium','Studium'],['karriere','Karriere'],['alltag','Alltag'],['technik','Technologie'],['kultur','Kultur'],['wissenschaft','Wissenschaft'],['wirtschaft','Wirtschaft']]},
  {id:'past',q:'Oldin nemis tilini qanday o‘rgangan edingiz?',type:'single',opts:[['never','Hech qanday'],['self','O‘zim (kitob, video)'],['course','Kurs'],['tutor','Repetitor bilan'],['school','Maktabda']]},
  {id:'stopped',q:'Nima uchun muntazam o‘qishni davom ettira olmadingiz?',type:'single',opts:[['time','Vaqt yetmadi'],['motivation','Motivatsiya pasaydi'],['hard','Material juda qiyin edi'],['noplan','Aniq reja yo‘q edi'],['noresult','Natija ko‘rinmadi']],
    when:a=>a.past&&a.past!=='never'},
  {id:'tutor',q:'AI repetitoringiz qanday xarakterda bo‘lishini xohlaysiz?',type:'single',opts:[['friendly','Mehribon va qo‘llab-quvvatlovchi'],['strict','Talabchan va intizomli'],['pro','Professional va neytral'],['detail','Xatolarni batafsil tushuntiruvchi']]},
  {id:'outcome',q:'Siz uchun eng muhim natija nima?',type:'single',opts:[['speak','Erkin gapirish'],['exam','Imtihondan o‘tish'],['job','Ish topish'],['study','O‘qishga kirish'],['travel','Sayohat qilish']]},
  {id:'habit',q:'Hozirgi o‘qish odatingiz qanday?',type:'single',opts:[['none','Hech narsa qilmayman'],['weekly','Haftada 1–2 marta'],['daily','Deyarli har kuni']]},
  {id:'time_of_day',q:'Qaysi vaqtda shug‘ullanish qulay?',type:'single',opts:[['morning','Ertalab'],['noon','Tushlik vaqtida'],['evening','Kechqurun'],['late','Kech tun']]},
  {id:'name',q:'Ismingiz nima? (reja sizga shaxsan yozilishi uchun)',type:'text',placeholder:'Ismingiz',optional:true}
];
const AS_LS='dk_assess_local',AS_SEEN='dk_assess_seen';
let AS={id:null,token:null,step:0,answers:{},status:'in_progress',result:null,view:'',list:[]};

const asEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function asToken(){
  try{let t=localStorage.getItem('dk_guest_token');if(!t){t=(crypto.randomUUID?crypto.randomUUID():'g-'+Date.now()+'-'+Math.random().toString(16).slice(2));localStorage.setItem('dk_guest_token',t)}return t}
  catch(e){return 'm-'+Date.now()}
}
function asLocalGet(){try{return JSON.parse(localStorage.getItem(AS_LS)||'null')}catch(e){return null}}
function asLocalSet(v){try{if(v)localStorage.setItem(AS_LS,JSON.stringify(v));else localStorage.removeItem(AS_LS)}catch(e){}}
/* Calls a database function. Signed-in users send their token; guests send only the publishable key. */
async function asRpc(name,body){
  let tk=null;try{tk=cloud.get()?await cloud.token():null}catch(e){}
  const r=await fetch(SB_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+(tk||SB_KEY)},body:JSON.stringify(body)});
  if(!r.ok)throw new Error('rpc '+r.status);
  const d=await r.json();
  const row=Array.isArray(d)?d[0]:d;
  return row&&row.id?row:null;
}
function asVisible(){return AS_Q.filter(q=>!q.when||q.when(AS.answers))}
function asOptLabel(q,v){const o=(q.opts||[]).find(x=>x[0]===v);return o?o[1]:v}
async function asSave(status){
  try{
    const row=await asRpc('assessment_save',{p_id:AS.id,p_token:AS.token,p_answers:AS.answers,p_step:AS.step,p_status:status||AS.status,p_result:AS.result});
    if(row){AS.id=row.id;asLocalSet({id:row.id,token:AS.token,step:AS.step,answers:AS.answers,status:AS.status})}
    return !!row;
  }catch(e){asLocalSet({id:AS.id,token:AS.token,step:AS.step,answers:AS.answers,status:AS.status});return false}
}
function asEvent(kind){try{if(AS.id)asRpc('assessment_event',{p_id:AS.id,p_token:AS.token,p_kind:kind,p_step:AS.step}).catch(()=>{})}catch(e){}}

/* ---------- Overlay shell ---------- */
function asOverlay(){
  let ov=document.getElementById('dk-assess');
  if(!ov){
    ov=document.createElement('div');ov.id='dk-assess';ov.className='as-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="as-top"><div class="as-prog"><i></i></div><button class="as-x" type="button" aria-label="Yopish">×</button></div>'+
      '<div class="as-stage" aria-live="polite"></div>'+
      '<div class="as-bar" hidden></div>';
    document.body.appendChild(ov);
    ov.querySelector('.as-x').onclick=asClose;
  }
  ov.hidden=false;document.body.classList.add('as-open');
  return ov;
}
function asClose(){
  const ov=document.getElementById('dk-assess');if(ov)ov.hidden=true;
  document.body.classList.remove('as-open');
  try{localStorage.setItem(AS_SEEN,'1')}catch(e){}
  if(AS.view==='q')asEvent('leave');
}
function asProgress(pct){const ov=asOverlay();const i=ov.querySelector('.as-prog i');if(i)i.style.width=Math.max(0,Math.min(100,pct))+'%'}
function asBar(html){
  const ov=asOverlay();const b=ov.querySelector('.as-bar');
  if(!html){b.hidden=true;b.innerHTML='';return}
  b.hidden=false;b.innerHTML=html;
}
function asStage(html){
  const ov=asOverlay();const st=ov.querySelector('.as-stage');
  st.innerHTML='<div class="as-in">'+html+'</div>';
  return st;
}
function asGuestBar(){
  if(curUser())return '';
  return '<div class="as-guest">Hisobingiz bormi? <button type="button" class="as-link" data-as="login">Kirish</button> · <button type="button" class="as-link" data-as="register">Ro‘yxatdan o‘tish</button></div>';
}
function asWireGuest(root){
  root.querySelectorAll('[data-as="login"],[data-as="register"]').forEach(b=>b.onclick=()=>{
    asEvent('login_prompt');asSaveQuiet();
    const k=b.dataset.as;asClose();nav(k)
  });
}
function asSaveQuiet(){asSave().catch(()=>{})}

/* ---------- Screens ---------- */
function asWelcome(){
  const me=curUser();
  asProgress(0);
  asBar('');
  const greet=me?'Salom, '+asEsc(me.name||'do‘st')+'!':'Xush kelibsiz!';
  const st=asStage(
    '<div class="as-hero"><span class="as-orb" aria-hidden="true"></span></div>'+
    '<p class="as-kicker">Shaxsiy o‘quv xaritangiz</p>'+
    '<h2 class="as-h">'+greet+'</h2>'+
    '<p class="as-lead">Bir necha savolga javob bering. Biz sizning maqsadingizni, darajangizni va vaqtingizni hisobga olib, <b>sizga xos</b> nemis tili yo‘l xaritasini tuzamiz.</p>'+
    '<ul class="as-points"><li>3–4 daqiqa, 17 savol gacha</li><li>Har savolni o‘tkazib yuborish mumkin</li><li>Javoblaringiz saqlanadi</li></ul>'+
    '<button type="button" class="as-cta" data-as="start">Boshlash</button>'+
    '<button type="button" class="as-alt" data-as="skip">O‘tkazib yuborish</button>'+
    asGuestBar()
  );
  st.querySelector('[data-as="start"]').onclick=()=>{AS.step=0;AS.answers=AS.answers||{};AS.view='q';asEvent('start');asQuestion()};
  st.querySelector('[data-as="skip"]').onclick=()=>{asEvent('skip');asSaveQuiet();asClose()};
  asWireGuest(st);
}
function asResume(local){
  asProgress(0);
  const st=asStage(
    '<p class="as-kicker">Davom ettirish</p>'+
    '<h2 class="as-h">Oxirgi marta to‘xtagan joydan davom etamiz</h2>'+
    '<p class="as-lead">Sizda tugallanmagan savollar bor. Javoblaringiz saqlangan.</p>'+
    '<button type="button" class="as-cta" data-as="go">Davom ettirish</button>'+
    '<button type="button" class="as-alt" data-as="fresh">Qaytadan boshlash</button>'+asGuestBar());
  st.querySelector('[data-as="go"]').onclick=()=>{AS.step=local.step||0;AS.view='q';asQuestion()};
  st.querySelector('[data-as="fresh"]').onclick=()=>{AS.answers={};AS.step=0;AS.view='q';asLocalSet(null);asQuestion()};
  asWireGuest(st);
}
function asReturning(row){
  const r=row.result||{};const me=curUser();
  const st=asStage(
    '<p class="as-kicker">Xush kelibsiz qaytdingiz</p>'+
    '<h2 class="as-h">Salom, '+asEsc((me&&me.name)||'do‘st')+'!</h2>'+
    '<div class="as-card"><div><small>Hozirgi daraja</small><b>'+asEsc(r.cur||'—')+'</b></div><span class="as-arrow">→</span><div><small>Maqsad</small><b>'+asEsc(r.tgt||'—')+'</b></div></div>'+
    '<p class="as-lead">Oldingi javoblaringiz saqlangan. Xohlasangiz xaritani ko‘rasiz yoki javoblarni yangilaysiz.</p>'+
    '<button type="button" class="as-cta" data-as="map">Xaritamni ko‘rish</button>'+
    '<button type="button" class="as-alt" data-as="redo">Javoblarni yangilash</button>');
  st.querySelector('[data-as="map"]').onclick=()=>{AS.id=row.id;AS.answers=row.answers||{};AS.result=row.result;AS.status='completed';asResult(row.result)};
  st.querySelector('[data-as="redo"]').onclick=()=>{AS.id=row.id;AS.answers=row.answers||{};AS.step=0;AS.status='in_progress';AS.view='q';asQuestion()};
}

const AS_VIS_IDS=['goal','level','target','deadline','exam','examdate','weak','speak_problem','minutes','style','topics','past','stopped','tutor','outcome','habit','time_of_day','name'];
let AS_VIS_READY=false;
function asPreloadVisuals(){if(AS_VIS_READY)return;AS_VIS_READY=true;AS_VIS_IDS.forEach(id=>{const i=new Image();i.decoding='async';i.src='assess/q-'+id+'.svg'})}
function asQuestion(){
  asPreloadVisuals();
  const list=asVisible();AS.list=list;
  if(AS.step>=list.length)return asFinish();
  const q=list[AS.step];
  const pct=(AS.step/list.length)*100;
  asProgress(pct);
  const cur=AS.answers[q.id];
  let body='';
  /* The target level only offers levels above the current one (any level when the current one is unknown). */
  const opts=q.id==='target'&&AS.answers.level&&AS.answers.level!=='unknown'
    ?q.opts.filter(o=>AS_LV.indexOf(o[0])>AS_LV.indexOf(AS.answers.level))
    :q.opts;
  if(q.type==='single'){
    body='<div class="as-opts">'+opts.map(o=>'<button type="button" class="as-opt'+(cur===o[0]?' on':'')+'" data-v="'+asEsc(o[0])+'">'+asEsc(o[1])+'</button>').join('')+'</div>';
  }else if(q.type==='multi'){
    const arr=Array.isArray(cur)?cur:[];
    body='<div class="as-opts multi">'+q.opts.map(o=>'<button type="button" class="as-opt'+(arr.includes(o[0])?' on':'')+'" data-v="'+asEsc(o[0])+'" aria-pressed="'+arr.includes(o[0])+'">'+asEsc(o[1])+'</button>').join('')+'</div>';
  }else{
    body='<input class="as-in-text" type="text" maxlength="60" placeholder="'+asEsc(q.placeholder||'')+'" value="'+asEsc(cur||'')+'" aria-label="'+asEsc(q.q)+'">';
  }
  const needNext=q.type!=='single';
  /* Each question has its own visual (public/assess/q-<id>.svg); it fades in and the text follows. */
  const vis='<div class="as-vis"><img src="assess/q-'+q.id+'.svg" alt="" decoding="async" fetchpriority="high"></div>';
  const st=asStage(
    vis+'<p class="as-kicker">'+(AS.step+1)+' / '+list.length+'</p>'+
    '<h2 class="as-q">'+asEsc(q.q)+'</h2>'+body+
    '<p class="as-reflect" aria-live="polite"></p>'+
    '<div class="as-row">'+
      (AS.step>0?'<button type="button" class="as-back" data-as="back">← Orqaga</button>':'<span></span>')+
      (needNext?'<button type="button" class="as-cta sm" data-as="next">'+(q.type==='text'?'Davom':'Davom etish')+'</button>':'')+
    '</div>'+
    '<button type="button" class="as-alt" data-as="skipq">Bu savolni o‘tkazib yuborish</button>'
  );
  const reflect=t=>{const el=st.querySelector('.as-reflect');if(el)el.textContent=t};
  const commit=(v)=>{
    if(v===undefined||v===null||v===''||(Array.isArray(v)&&!v.length)){delete AS.answers[q.id]}else AS.answers[q.id]=v;
  };
  const advance=()=>{AS.step+=1;asSaveQuiet();asEvent('step');asQuestion()};
  st.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{
    if(q.type==='single'){
      commit(b.dataset.v);
      st.querySelectorAll('.as-opt').forEach(x=>x.classList.toggle('on',x===b));
      reflect(asReflect(q,b.dataset.v));
      setTimeout(advance,520);
    }else{
      const arr=Array.isArray(AS.answers[q.id])?AS.answers[q.id].slice():[];
      const v=b.dataset.v;
      let next=arr.includes(v)?arr.filter(x=>x!==v):arr.concat(v);
      if(v==='hammasi')next=next.includes('hammasi')?['hammasi']:next;
      else next=next.filter(x=>x!=='hammasi');
      commit(next);
      b.classList.toggle('on',next.includes(v));b.setAttribute('aria-pressed',String(next.includes(v)));
      st.querySelectorAll('.as-opt').forEach(x=>{const on=next.includes(x.dataset.v);x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on))});
    }
  });
  const nb=st.querySelector('[data-as="next"]');
  if(nb)nb.onclick=()=>{
    if(q.type==='text'){commit((st.querySelector('.as-in-text').value||'').trim())}
    advance();
  };
  const ti=st.querySelector('.as-in-text');
  if(ti)ti.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();nb.click()}};
  const back=st.querySelector('[data-as="back"]');
  if(back)back.onclick=()=>{AS.step=Math.max(0,AS.step-1);asQuestion()};
  st.querySelector('[data-as="skipq"]').onclick=()=>{delete AS.answers[q.id];advance()};
  AS.view='q';
  if(q.type==='text'&&ti)setTimeout(()=>ti.focus({preventScroll:true}),60);
}
function asReflect(q,v){
  const L={
    goal:{study:'Germaniyada o‘qish uchun B-darajalar kerak bo‘ladi. Reja shunga qarab tuziladi.',work:'Ish uchun nemis tili amaliy nutq bilan birga keladi.',goethe:'Goethe imtihoni uchun aniq daraja va sana muhim.',telc:'TELC imtihoni uchun yozma va og‘zaki qismlar alohida tayyorlanadi.',travel:'Sayohat uchun eng muhim narsa — kundalik iboralar.'},
    level:{unknown:'Darajani aniqlash qiyin bo‘lsa, taxminiy reja tuzamiz. Keyin aniqlashtirish mumkin.',A0:'Juda yaxshi boshlanish! Hech narsadan boshlaymiz.'},
    minutes:{'5':'Kichik qadamlar ham natija beradi.','90':'Ajoyib! Bu vaqt bilan tez rivojlanish mumkin.'}
  };
  return (L[q.id]&&L[q.id][v])||'Yaxshi, javobingiz qabul qilindi.';
}

/* ---------- Loading, then result ---------- */
async function asFinish(){
  AS.view='loading';
  asProgress(100);asBar('');
  const msgs=['Javoblaringizni tahlil qilyapmiz…','Sizning nemis tili maqsadingiz aniqlanmoqda…','Shaxsiy o‘quv xaritangiz tayyorlanmoqda…'];
  const st=asStage('<div class="as-load"><span class="as-spin" aria-hidden="true"></span><h2 class="as-h" id="as-msg">'+msgs[0]+'</h2><div class="as-dots"><i></i><i></i><i></i></div></div>');
  const msgEl=st.querySelector('#as-msg');
  const t0=Date.now();
  const result=asCompute(AS.answers);
  let k=0;
  const tick=setInterval(()=>{k=Math.min(msgs.length-1,k+1);if(msgEl)msgEl.textContent=msgs[k]},900);
  AS.result=result;AS.status='completed';
  const ok=await asSave('completed');
  const wait=Math.max(0,2700-(Date.now()-t0));
  setTimeout(()=>{clearInterval(tick);asResult(result,!ok)},wait);
}

/* Rule-based learning map. Only numbers from the answers are used; nothing is invented. */
function asCompute(a){
  const LV=AS_LV;
  const unknown=!a.level||a.level==='unknown';
  const curIdx=unknown?0:Math.max(0,LV.indexOf(a.level));
  const minutes=parseInt(a.minutes||'15',10)||15;
  let tgtIdx=LV.indexOf(a.target);
  if(tgtIdx<=curIdx){tgtIdx=Math.min(6,curIdx+(minutes>=30?2:1))}
  const cur=LV[curIdx],tgt=LV[tgtIdx];
  const stages=[];let totalHours=0;
  for(let i=curIdx+1;i<=tgtIdx;i++){const lv=LV[i];const hrs=AS_HOURS[lv]||200;totalHours+=hrs;stages.push({lv,hrs})}
  const hpw=minutes*7/60;
  const weeks=hpw>0?totalHours/hpw:0;
  const months=Math.round((weeks/4.33)*10)/10;
  let deadlineWarn='';
  const dl=a.deadline&&a.deadline!=='none'?parseInt(a.deadline,10):null;
  let needMin=null;
  if(dl&&months>dl){
    needMin=Math.ceil((totalHours*60)/(7*dl*4.33)/5)*5;
    if(needMin<=120){
      deadlineWarn='Tanlagan muddat ('+dl+' oy) uchun kuniga '+minutes+' daqiqa yetmaydi. Shu muddatda erishish uchun taxminan kuniga '+needMin+' daqiqa kerak.';
    }else{
      deadlineWarn='Tanlagan muddat ('+dl+' oy) bu maqsad uchun real emas: taxminan '+totalHours+' soat kerak bo‘ladi. Realistik muddat — taxminan '+Math.ceil(months)+' oy (kuniga '+minutes+' daqiqa bilan).';
      needMin=null;
    }
  }
  const weak=Array.isArray(a.weak)?a.weak:[];
  const all=weak.includes('hammasi')||weak.length===0;
  const focus=all?['sprechen','grammatik','wortschatz']:weak.filter(x=>x!=='hammasi');
  const habitPts={daily:12,weekly:6,none:0}[a.habit]||0;
  const stylePts=(a.style==='ai'||a.style==='mix')?5:0;
  const gapPts=-Math.min(20,(tgtIdx-curIdx)*5);
  const uncertain=unknown?-3:0;
  const score=Math.max(20,Math.min(95,Math.round(50+habitPts+Math.min(18,minutes/5)+stylePts+gapPts+uncertain)));
  const stoppedMap={time:'Vaqt yetishmasligi',motivation:'Motivatsiyaning pasayishi',hard:'Material juda qiyin bo‘lgani',noplan:'Aniq reja yo‘qligi',noresult:'Natija ko‘rinmagani'};
  const speakMap={words:'So‘z zaxirasi yetarli emas',grammar:'Grammatika chalkash',pron:'Talaffuz',fear:'Xato qilishdan qo‘rqish',listen:'Tinglab tushunish qiyin'};
  const obstacle=stoppedMap[a.stopped]||speakMap[a.speak_problem]||'Aniq aniqlanmadi — birinchi haftalik natijalar buni ko‘rsatadi';
  const plan=buildPlan(minutes,focus);
  const recs=focus.slice(0,3).map(s=>({skill:s,label:AS_SKILL[s]||s,f:AS_FEATURE[s]})).filter(r=>r.f);
  if(a.goal==='goethe'||a.goal==='telc')recs.push({skill:'exam',label:'Imtihon',f:{nav:'mock',title:'Prüfung (imtihon simulyatsiyasi)',why:'telc uslubidagi testlar va vaqt bilan ishlash.'}});
  const stageOut=stages.map((s,i)=>{
    const sc=AS_STAGE[s.lv]||{goal:'',gram:[],vocab:0};
    const wk=hpw>0?Math.round(s.hrs/hpw):0;
    return {lv:s.lv,name:AS_LV_NAME[s.lv]||'',goal:sc.goal,gram:sc.gram,vocab:sc.vocab,hours:s.hrs,weeks:wk,
      skills:focus.slice(0,2).map(x=>AS_SKILL[x]||x),tests:'Mini-test: '+s.lv,last:i===stages.length-1};
  });
  return {version:1,cur,tgt,curIdx,tgtIdx,unknown,score,minutes,months,totalHours:Math.round(totalHours),
    hoursPerWeek:Math.round(hpw*10)/10,deadlineWarn,needMin,obstacle,focus,plan,recs,stages:stageOut,
    goal:a.goal||'personal',name:(a.name||'').trim().slice(0,40)};
}
function buildPlan(minutes,focus){
  const w={sprechen:30,grammatik:25,wortschatz:20,horen_lesen:15,takror:10};
  if(focus.includes('sprechen'))w.sprechen*=1.5;
  if(focus.includes('grammatik')||focus.includes('schreiben'))w.grammatik*=1.4;
  if(focus.includes('wortschatz'))w.wortschatz*=1.4;
  if(focus.includes('horen')||focus.includes('lesen'))w.horen_lesen*=1.5;
  const sum=Object.values(w).reduce((x,y)=>x+y,0);
  const items=[
    {k:'dars',title:'Bugungi dars',feat:{nav:'lessons',title:'Darslar'},key:'horen_lesen'},
    {k:'sprechen',title:'AI Sprecher bilan suhbat',feat:{nav:'speak',title:'AI Sprecher'},key:'sprechen'},
    {k:'grammatik',title:'AI Lehrer bilan grammatika',feat:{nav:'teacher',title:'AI Lehrer'},key:'grammatik'},
    {k:'wortschatz',title:'Wortschatz',feat:{nav:'practice',title:'Üben'},key:'wortschatz'},
    {k:'takror',title:'Takrorlash va mini-test',feat:{nav:'practice',title:'Üben'},key:'takror'}
  ];
  /* Time is split in 5-minute blocks (largest remainder), so the blocks always add up to the chosen minutes. */
  const units=Math.max(1,Math.round(minutes/5));
  const raw=items.map(it=>({it,x:units*(w[it.key]||w.takror)/sum}));
  const alloc=raw.map(r=>Math.floor(r.x));
  let left=units-alloc.reduce((a,b)=>a+b,0);
  raw.map((r,i)=>({i,f:r.x-Math.floor(r.x)})).sort((a,b)=>b.f-a.f).slice(0,left).forEach(o=>alloc[o.i]++);
  return raw.map((r,i)=>({title:r.it.title,minutes:alloc[i]*5,feat:r.it.feat})).filter(p=>p.minutes>0);
}

/* Premium "YOUR NEXT CHAPTER" hero. Built only from the answers stored in the result. */
const AS_GOAL_LABEL={study:'Germaniyada o‘qish',work:'Germaniyada ishlash',ausbildung:'Ausbildung',goethe:'Goethe imtihoni',telc:'TELC imtihoni',travel:'Sayohat',personal:'Shaxsiy rivojlanish',other:'Boshqa'};
const AS_HERO_HEAD={study:'Kelajagingiz uchun yangi imkoniyatlar.',work:'Germaniyada ishlash sari yangi bosqich.',ausbildung:'Kasbingiz sari yangi bosqich.',goethe:'Sertifikatingiz sari yangi bosqich.',telc:'TELC sertifikati sari yangi bosqich.',travel:'Nemis tilida erkin sayohat qilish sari yo‘l.'};
function asHeroSvg(r){
  const LV=AS_LV;
  const from=Math.max(0,r.curIdx),to=Math.max(from+1,r.tgtIdx);
  const lv=LV.slice(from,to+1);
  const n=lv.length,W=340,H=150;
  const pts=lv.map((l,i)=>{const t=n>1?i/(n-1):1;return {l,x:28+t*(W-56),y:112-t*72+8*Math.sin(t*Math.PI*2)}});
  let d='M'+pts[0].x.toFixed(1)+' '+pts[0].y.toFixed(1);
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],mx=(a.x+b.x)/2;d+=' C'+mx.toFixed(1)+' '+a.y.toFixed(1)+' '+mx.toFixed(1)+' '+b.y.toFixed(1)+' '+b.x.toFixed(1)+' '+b.y.toFixed(1)}
  const last=pts[pts.length-1];
  const nodes=pts.map((p,i)=>{
    const isLast=i===pts.length-1,isFirst=i===0;
    return '<g class="hv-node" style="animation-delay:'+(0.5+i*0.18).toFixed(2)+'s">'+
      (isLast?'<circle cx="'+p.x.toFixed(1)+'" cy="'+p.y.toFixed(1)+'" r="18" class="hv-halo"/>':'')+
      '<circle cx="'+p.x.toFixed(1)+'" cy="'+p.y.toFixed(1)+'" r="'+(isLast?8:6)+'" class="'+(isLast?'hv-goal':(isFirst?'hv-start':'hv-dot'))+'"/>'+
      '<text x="'+p.x.toFixed(1)+'" y="'+(p.y+(isLast?-18:24)).toFixed(1)+'" text-anchor="middle" class="'+(isLast?'hv-tl':'hv-t')+'">'+asEsc(p.l)+'</text></g>'}).join('');
  return '<svg viewBox="0 0 '+W+' '+H+'" class="hv-svg" aria-hidden="true" focusable="false">'+
    '<defs><linearGradient id="hvLine" x1="0" x2="1"><stop offset="0" stop-color="#8fa6ff"/><stop offset=".7" stop-color="#7c5cff"/><stop offset="1" stop-color="#e7b94a"/></linearGradient>'+
    '<filter id="hvGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'+
    '<path d="'+d+'" class="hv-path-glow"/><path d="'+d+'" class="hv-path" stroke="url(#hvLine)"/>'+nodes+
    '<circle cx="'+last.x.toFixed(1)+'" cy="'+last.y.toFixed(1)+'" r="2" class="hv-spark"/></svg>';
}
function asHero(r){
  const head=AS_HERO_HEAD[r.goal]||(r.tgt+' — BU SIZNING KEYINGI MANZILINGIZ.');
  const goalLbl=AS_GOAL_LABEL[r.goal]||'Shaxsiy rivojlanish';
  return '<section class="hv" aria-label="Your next chapter">'+
    '<div class="hv-glow" aria-hidden="true"></div>'+
    '<p class="hv-kicker">YOUR PERSONAL JOURNEY</p>'+
    '<h2 class="hv-title">'+asEsc(head)+'</h2>'+
    '<p class="hv-sub">Sizning maqsadingiz aniq. Endi unga olib boradigan shaxsiy yo‘lingiz ham tayyor.</p>'+
    '<div class="hv-art">'+asHeroSvg(r)+'</div>'+
    '<div class="hv-chips"><span><small>Daraja</small>'+asEsc(r.cur)+' → '+asEsc(r.tgt)+'</span><span><small>Yo‘nalish</small>'+asEsc(goalLbl)+'</span></div>'+
    '</section>';
}

function asResult(r,unsaved){
  AS.view='result';AS.result=r;
  asProgress(100);
  const me=curUser();
  const ring=(n)=>{const c=2*Math.PI*44;return '<svg viewBox="0 0 100 100" class="as-ring" aria-hidden="true"><circle cx="50" cy="50" r="44" class="bg"/><circle cx="50" cy="50" r="44" class="fg" style="stroke-dasharray:'+(c*n/100).toFixed(1)+' '+c.toFixed(1)+'"/></svg>'};
  const focusTxt=r.focus.map(s=>AS_SKILL[s]||s).join(', ');
  const stages=r.stages.length?r.stages.map(s=>
    '<li class="as-stage-i'+(s.last?' last':'')+'"><div class="as-stage-h"><b>'+asEsc(s.lv)+' · '+asEsc(s.name)+'</b><small>~'+s.hours+' soat · ~'+s.weeks+' hafta</small></div>'+
    '<p>'+asEsc(s.goal)+'</p>'+
    '<div class="as-chips">'+s.gram.map(g=>'<span>'+asEsc(g)+'</span>').join('')+'<span>Lug‘at: ~'+s.vocab+' so‘z</span><span>'+asEsc(s.tests)+'</span></div>'+
    '</li>').join(''):'<li class="as-stage-i"><p>Siz maqsadingiz darajasida turibsiz. Keyingi bosqich: amaliy takrorlash va imtihon mashqlari.</p></li>';
  const plan=r.plan.map(p=>'<li><span>'+asEsc(p.title)+'</span><b>'+p.minutes+' daqiqa</b><a href="#" data-nav="'+asEsc(p.feat.nav)+'">'+asEsc(p.feat.title)+' →</a></li>').join('');
  const recs=r.recs.map(x=>'<a class="as-rec" href="#" data-nav="'+asEsc(x.f.nav)+'"><b>'+asEsc(x.f.title)+'</b><span>'+asEsc(x.f.why)+'</span></a>').join('');
  const st=asStage(
    (unsaved?'<p class="as-warn">Natija ekranda ko‘rsatildi, lekin hisobga saqlanmadi. Internetni tekshirib, qayta urinib ko‘ring.</p>':'')+
    '<p class="as-kicker">Sizning shaxsiy xaritangiz'+(me&&me.name?' · '+asEsc(me.name):(r.name?' · '+asEsc(r.name):''))+'</p>'+
    '<div class="as-score">'+ring(r.score)+'<div><small>Personal Learning Score</small><b>'+r.score+'</b><span>Tayyorlik indeksi: vaqt, odat va maqsadning mosligi. Imtihon natijasini kafolatlamaydi.</span></div></div>'+
    '<div class="as-card"><div><small>Hozirgi daraja'+(r.unknown?' (taxminiy)':'')+'</small><b>'+asEsc(r.cur)+'</b></div><span class="as-arrow">→</span><div><small>Maqsad</small><b>'+asEsc(r.tgt)+'</b></div></div>'+
    '<div class="as-facts"><div><small>Asosiy to‘siq</small><b>'+asEsc(r.obstacle)+'</b></div><div><small>Ustuvor ko‘nikmalar</small><b>'+asEsc(focusTxt)+'</b></div></div>'+
    asHero(r)+
    '<h3 class="as-sec">Shaxsiy yo‘l xaritasi</h3>'+
    '<div class="as-road"><span class="as-start">START</span><ol class="as-stages">'+stages+'</ol></div>'+
    '<h3 class="as-sec">Kunlik reja · '+r.minutes+' daqiqa</h3>'+
    '<ul class="as-plan">'+plan+'</ul>'+
    '<h3 class="as-sec">Bashorat</h3>'+
    '<p class="as-lead">Taxminiy vaqt: <b>~'+r.months+' oy</b> (kuniga '+r.minutes+' daqiqa, haftasiga ~'+r.hoursPerWeek+' soat bilan). Bu ajratilgan vaqt va bajarilgan mashqlarga bog‘liq prognoz, kafolat emas. Soatlar taxminiy.</p>'+
    '<h3 class="as-sec">Haftalik natija</h3>'+
    '<p class="as-lead">Birinchi hafta tugagach, bu yerda ko‘rsatkichlar paydo bo‘ladi: nima yaxshilandi, nima ortda qoldi, keyingi hafta nima qilish kerak.</p>'+
    '<h3 class="as-sec">Deutsch Kompass sizga qanday yordam beradi</h3>'+
    '<div class="as-recs">'+recs+'</div>'+
    '<h3 class="as-sec">Bepul va Premium</h3>'+
    '<div class="as-tiers"><div><b>Bepul</b><span>Asosiy darslar va kunlik cheklangan AI mashqlar.</span></div><div class="pr"><b>Premium</b><span>Kengaytirilgan darslar va mashqlar. Narx va shartlar tariflar sahifasida.</span></div></div>'+
    '<button type="button" class="as-cta" data-as="wheel">Omad g‘ildiragini ochish</button>'+
    '<button type="button" class="as-cta" data-as="plans">Tariflarni ko‘rish</button>'+
    '<button type="button" class="as-alt" data-as="home">Bosh sahifaga o‘tish</button>'+
    (me?'':'<p class="as-lead as-sm">Natijani saqlash va profilingizda ko‘rish uchun hisobga kiring. Javoblaringiz shu qurilmada saqlangan.</p>'+asGuestBar())
  );
  st.querySelectorAll('[data-nav]').forEach(a=>a.onclick=e=>{e.preventDefault();asClose();nav(a.dataset.nav)});
  st.querySelector('[data-as="wheel"]').onclick=()=>wheelIntro();
  st.querySelector('[data-as="plans"]').onclick=()=>{asClose();nav('premium')};
  st.querySelector('[data-as="home"]').onclick=()=>{asClose();nav('home')};
  asWireGuest(st);
}

/* ---------- Entry points ---------- */
async function assessOpen(){
  AS.token=asToken();
  AS.view='';
  // A guest assessment finished before log-in is attached to the account now.
  const local=asLocalGet();
  if(curUser()&&local&&local.id&&local.token){
    try{await asRpc('assessment_claim',{p_id:local.id,p_token:local.token})}catch(e){}
  }
  let row=null;
  if(curUser()){try{row=await asRpc('assessment_latest',{})}catch(e){row=null}}
  if(row&&row.status==='completed'&&row.result&&row.result.cur){return asReturning(row)}
  if(row&&row.status==='in_progress'){AS.id=row.id;AS.token=row.guest_token||AS.token;AS.answers=row.answers||{};return asResume({step:row.step})}
  if(local&&local.id&&local.status==='completed'&&local.token){
    try{const done=await asRpc('assessment_load',{p_id:local.id,p_token:local.token});if(done&&done.result){AS.id=done.id;AS.token=local.token;return asResult(done.result)}}catch(e){}
  }
  if(local&&local.id&&local.status!=='completed'){AS.id=local.id;AS.token=local.token||AS.token;AS.answers=local.answers||{};return asResume({step:local.step})}
  AS.id=null;AS.answers={};AS.step=0;AS.result=null;AS.status='in_progress';
  asWelcome();
}
/* First visit only: a new visitor sees the funnel once, automatically. */
function assessFirstVisit(){
  try{if(localStorage.getItem(AS_SEEN))return}catch(e){return}
  setTimeout(()=>{if(!document.body.classList.contains('as-open'))assessOpen()},900);
}
window.assessOpen=assessOpen;
try{if(typeof document!=='undefined'&&document.body)assessFirstVisit()}catch(e){}
