/* ---------- Learning path (student): level → sub-level → lessons → lesson ----------
   The map comes from student_map(): unlock, completion and draft visibility are decided on the server.
   Video progress and tests are saved by save_video_progress() and submit_test() only. */
let STU_MAP=null;
const STU_LEVELS=['A1','A2','B1','B2','C1','C2'];
const stuPct=(a,b)=>b?Math.round(a/b*100):0;

async function stuLoadMap(){
  const rows=await sbRest('POST','rpc/student_map',{});
  STU_MAP=Array.isArray(rows)?rows:[];
  return STU_MAP;
}
function stuPage(){const r=$('lv');if(r)r.textContent='';openPage('p-level');return r}

/* Level cards with progress over all 24 slots of the level. */
async function stuLevels(){
  const root=stuPage();root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{await stuLoadMap()}catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}));return}
  root.textContent='';
  root.append(h('div',{class:'stu-head'},h('h3',{text:'O‘quv yo‘li'}),h('small',{class:'tr',text:'Daraja → kichik daraja → darslar. Keyingi dars oldingi testni o‘tgandan keyin ochiladi.'})));
  const grid=h('div',{class:'stu-levels'});
  STU_LEVELS.forEach(code=>{
    const rows=STU_MAP.filter(r=>r.course_code===code);
    const done=rows.filter(r=>r.completed).length;
    const open=rows.length?rows[0].level_open:false;
    const pub=rows.filter(r=>r.published).length;
    const card=h('button',{class:'stu-card'+(open?'':' locked'),type:'button',onclick:()=>{if(!open)return toast('Bu daraja hozircha ochilmagan');stuSub(code)}},
      code!=='C2'?h('span',{class:'stu-thumb stu-thumb-'+code,'aria-hidden':'true'}):'',
      h('div',{class:'stu-card-top'},h('b',{text:code}),h('span',{class:'stu-tag',text:open?(pub?done+' / 24':'Tez orada'):'🔒'})),
      h('div',{class:'stu-bar'},h('i',{style:'width:'+stuPct(done,24)+'%'})),
      h('small',{class:'tr',text:!open?'Daraja hozircha yopiq':pub?'Yakunlangan: '+done+' ta dars':'Darslar hali tayyorlanmoqda'}));
    grid.append(card);
  });
  root.append(grid);
}

function stuSub(code){
  const root=stuPage();
  root.append(h('div',{class:'stu-head'},h('button',{class:'b alt',type:'button',text:'← Darajalar',onclick:()=>stuLevels()}),h('h3',{text:code+' – darajasi'})));
  const grid=h('div',{class:'stu-levels'});
  [1,2].forEach(sub=>{
    const rows=STU_MAP.filter(r=>r.course_code===code&&r.sub_no===sub);
    const done=rows.filter(r=>r.completed).length;
    grid.append(h('button',{class:'stu-card',type:'button',onclick:()=>stuList(code,sub)},
      h('div',{class:'stu-card-top'},h('b',{text:code+'.'+sub}),h('span',{class:'stu-tag',text:done+' / 12'})),
      h('div',{class:'stu-bar'},h('i',{style:'width:'+stuPct(done,12)+'%'})),
      h('small',{class:'tr',text:done===12?'Kichik daraja yakunlandi':'Dars '+(done+1)+' dan davom eting'})));
  });
  root.append(grid);
}

/* Lesson list: each slot is done, open, locked, or not yet published. */
function stuList(code,sub){
  const root=stuPage();
  const rows=STU_MAP.filter(r=>r.course_code===code&&r.sub_no===sub);
  root.append(h('div',{class:'stu-head'},h('button',{class:'b alt',type:'button',text:'← '+code,onclick:()=>stuSub(code)}),h('h3',{text:code+'.'+sub+' – darslar'})));
  const list=h('div',{class:'stu-list'});
  rows.forEach(r=>{
    const state=!r.published?'soon':r.completed?'done':r.premium_locked?'premium':r.unlocked?'open':'locked';
    const label={soon:'Tez orada',done:'Yakunlangan',open:'Ochiq',locked:'Qulflangan',premium:'Premium'}[state];
    list.append(h('div',{class:'stu-row-wrap'},h('span',{class:'stu-no',text:String(r.lesson_no).padStart(2,'0')}),
      h('div',{class:'stu-row-txt'},h('b',{text:r.published?(r.title||'Dars '+r.lesson_no):'Dars '+r.lesson_no}),
        h('small',{class:'tr',text:label+(r.completed&&r.score!=null?' · '+r.score+'%':'')})),
      state==='done'||state==='open'?h('button',{class:'b alt',type:'button',text:state==='done'?'Ko‘rish':'Boshlash',onclick:()=>stuLesson(r.lesson_id)}):
        state==='premium'?h('button',{class:'b',type:'button',text:'Premium',onclick:()=>nav('premium')}):
        h('span',{class:'stu-lock',text:state==='locked'?'🔒':'…'})));
  });
  root.append(list);
}

/* Lesson page: Watch Video, Open Vocabulary PDF, Start Lesson Test. */
async function stuLesson(id){
  const root=stuPage();root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  let L,vp,tests,qs;
  try{
    if(!STU_MAP)await stuLoadMap();
    const [l]=await sbRest('GET','lessons?id=eq.'+id+'&select=id,title,description,video_youtube_id,video_path,vocab_path,vocab_downloadable,completion_threshold,pass_percent,max_attempts,modules(sub_no,courses(code))');
    if(!l)throw new Error('not_found');L=l;
    vp=(await sbRest('GET','video_progress?lesson_id=eq.'+id+'&select=position_s,watched_s,duration_s,completed'))[0]||null;
    tests=await sbRest('GET','test_attempts?lesson_id=eq.'+id+'&select=id,score_pct,passed');
    qs=await sbRest('GET','questions?lesson_id=eq.'+id+'&select=id,type,prompt,options,points,position&order=position.asc');
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}));return}
  root.textContent='';
  const row=STU_MAP.find(r=>r.lesson_id===id)||{};
  const code=L.modules.courses.code,sub=L.modules.sub_no;
  const hasVideo=!!(L.video_youtube_id||L.video_path);
  const videoDone=!hasVideo||!!(vp&&vp.completed);
  const testUnlock=row.unlocked||row.completed;
  const attemptsLeft=L.max_attempts===0?null:Math.max(0,L.max_attempts-tests.length);
  const next=STU_MAP[STU_MAP.indexOf(row)+1];

  root.append(h('div',{class:'stu-head'},h('button',{class:'b alt',type:'button',text:'← Darslar',onclick:()=>stuList(code,sub)}),
    h('div',null,h('small',{class:'tr',text:code+'.'+sub+' · Dars '+row.lesson_no}),h('h3',{text:L.title||'Dars '+row.lesson_no}))));
  if(L.description)root.append(h('p',{class:'stu-desc',text:L.description}));

  /* video */
  const vbox=h('div',{class:'stu-video'});
  const vstatus=h('div',{class:'stu-vstatus'});
  root.append(h('section',{class:'card stu-sec'},h('h4',{text:'1. Video'}),
    hasVideo?vbox:h('p',{class:'tr',text:'Bu dars uchun video hali qo‘shilmagan.'}),
    hasVideo?vstatus:''));
  if(hasVideo)stuMountVideo(L,vp,vbox,vstatus,row,()=>{stuUpdateTest(true)});

  /* vocabulary */
  const pdfBtn=h('button',{class:'b alt',type:'button',text:'Lug‘at PDF’ni ochish',onclick:()=>stuOpenPdf(L)});
  root.append(h('section',{class:'card stu-sec'},h('h4',{text:'2. Lug‘at'}),
    L.vocab_path?pdfBtn:h('p',{class:'tr',text:'Lug‘at fayli hali qo‘shilmagan.'})));

  /* test */
  const tbox=h('div',{class:'stu-test'});
  const tstatus=h('p',{class:'tr',text:''});
  const sec=h('section',{class:'card stu-sec'},h('h4',{text:'3. Test'}),tstatus,tbox);
  root.append(sec);
  function stuUpdateTest(unlockedNow){
    tbox.textContent='';
    if(!testUnlock){tstatus.textContent='Bu dars hali ochilmagan. Oldingi darsni yakunlang.';return}
    if(!videoDone){tstatus.textContent='Testni boshlash uchun videoni oxirigacha ko‘ring (kamida '+L.completion_threshold+'%).';
      tbox.append(h('button',{class:'b',type:'button',text:'Testni boshlash',disabled:'',onclick:()=>{}}));return}
    if(attemptsLeft===0){tstatus.textContent='Urinishlar tugadi.';return}
    tstatus.textContent='O‘tish: '+L.pass_percent+'%'+(attemptsLeft===null?'':' · Qolgan urinish: '+attemptsLeft)+' · Savollar: '+qs.length;
    if(!qs.length){tstatus.textContent='Bu darsda hali test savollari yo‘q.';return}
    tbox.append(h('button',{class:'b',type:'button',text:'Testni boshlash',onclick:()=>stuRunTest(L,qs,tbox,tstatus,row)}));
  }
  stuUpdateTest();
  if(row.completed){tstatus.textContent='Bu dars yakunlangan ✓ · Ball: '+(row.score??'—')+'%'}
  if(next&&next.published&&row.completed)root.append(h('button',{class:'b',type:'button',text:'Keyingi dars →',onclick:()=>stuLesson(next.lesson_id)}));
}

/* Video: YouTube (IFrame API) or mp4 (HTML5). Progress is sent every 5 s of playback and resumed on return. */
function ytApi(){return new Promise(res=>{if(window.YT&&YT.Player)return res();
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s);window.onYouTubeIframeAPIReady=()=>res()})}
function stuMountVideo(L,vp,box,status,row,onDone){
  let timer=null,last=0,finished=!!(vp&&vp.completed);
  const threshold=L.completion_threshold;
  const send=async(pos,delta,dur)=>{
    try{
      const res=await sbRest('POST','rpc/save_video_progress',{p_lesson:L.id,p_position:Math.floor(pos),p_delta:Math.round(delta),p_duration:Math.max(1,Math.round(dur))});
      const pct=res.duration?Math.round(res.watched/res.duration*100):0;
      status.textContent='Ko‘rilgan: '+pct+'% · Chegara: '+threshold+'%'+(res.completed?' · Video tugallandi ✓ (testni ochishingiz mumkin)':'');
      if(res.completed&&!finished){finished=true;toast('Video tugallandi — test ochildi');onDone&&onDone()}
    }catch(e){status.textContent='Progress saqlanmadi: '+adbErr(e)}
  };
  if(L.video_youtube_id){
    const holder=h('div',{id:'yt-'+L.id,class:'stu-ytwrap'});box.append(holder);
    ytApi().then(()=>{
      let player;
      const tick=()=>{
        if(!player||typeof player.getPlayerState!=='function')return;
        if(player.getPlayerState()!==1)return;
        const t=player.getCurrentTime(),d=player.getDuration();
        send(t,Math.max(0,t-last),d);last=t;
      };
      player=new YT.Player(holder.id,{videoId:L.video_youtube_id,playerVars:{rel:0,playsinline:1},
        events:{onReady:()=>{if(vp&&vp.position_s>0)player.seekTo(vp.position_s,true);last=vp?vp.position_s:0;status.textContent='Ko‘rilgan: '+(vp&&vp.duration_s?Math.round(vp.watched_s/vp.duration_s*100):0)+'%'},
          onStateChange:e=>{if(e.data===1){clearInterval(timer);timer=setInterval(tick,5000)}else if(e.data===0||e.data===2){clearInterval(timer);tick()}}}});
    }).catch(()=>{status.textContent='YouTube yuklanmadi. Internetni tekshiring.'});
  }else if(L.video_path){
    const v=document.createElement('video');v.className='course-frame';v.controls=true;v.preload='metadata';
    v.src=SB_URL+'/storage/v1/object/public/lesson-videos/'+L.video_path;box.append(v);
    v.onloadedmetadata=()=>{if(vp&&vp.position_s>0&&vp.position_s<v.duration)v.currentTime=vp.position_s;last=v.currentTime};
    v.onplay=()=>{clearInterval(timer);timer=setInterval(()=>{if(v.paused)return;const t=v.currentTime;send(t,Math.max(0,t-last),v.duration);last=t},5000)};
    v.onpause=()=>{clearInterval(timer);const t=v.currentTime;send(t,Math.max(0,t-last),v.duration);last=t};
    v.onended=()=>{clearInterval(timer);const t=v.currentTime;send(t,Math.max(0,t-last),v.duration);last=t};
  }
}

/* Vocabulary PDF in a viewer; download only when the admin allowed it. */
async function stuOpenPdf(L){
  const ov=h('div',{class:'stu-ov'});
  const bar=h('div',{class:'stu-ovbar'},h('b',{text:'Lug‘at'}),h('button',{class:'b alt',type:'button',text:'Yopish',onclick:()=>{ov.remove()}}));
  const body=h('div',{class:'stu-ovbody',text:'Yuklanmoqda…'});
  ov.append(bar,body);document.body.append(ov);
  try{
    const tk=await cloud.token();
    const r=await fetch(SB_URL+'/storage/v1/object/authenticated/lesson-materials/'+L.vocab_path,{headers:{apikey:SB_KEY,Authorization:'Bearer '+tk}});
    if(!r.ok)throw new Error('pdf '+r.status);
    const url=URL.createObjectURL(await r.blob());
    body.textContent='';
    const fr=document.createElement('iframe');fr.className='stu-pdf';fr.src=url;body.append(fr);
    if(L.vocab_downloadable){bar.append(h('a',{class:'b',href:url,download:(L.title||'lugat')+'.pdf',text:'Yuklab olish'}))}
    else bar.append(h('small',{class:'tr',text:'Yuklab olish o‘chirilgan'}));
  }catch(e){body.textContent='';body.append(h('p',{class:'tr',text:adbErr(e)}))}
}

/* Test form. Answers are sent as they are; the server grades them. */
function stuRunTest(L,qs,box,status,row){
  box.textContent='';
  const ans={};
  const qwrap=h('div',{class:'stu-qs'});
  qs.forEach((q,i)=>qwrap.append(stuQuestion(q,i,ans)));
  const submit=h('button',{class:'b',type:'button',text:'Testni yuborish',onclick:async()=>{
    submit.disabled=true;
    try{
      const res=await sbRest('POST','rpc/submit_test',{p_lesson:L.id,p_answers:ans});
      stuShowResult(L,qs,res,box,status);
    }catch(e){submit.disabled=false;status.textContent='Yuborilmadi: '+adbErr(e)}
  }});
  box.append(qwrap,submit);
}
function stuQuestion(q,i,ans){
  const wrap=h('div',{class:'stu-q'});
  wrap.append(h('b',{text:(i+1)+'. '+q.prompt}));
  const opts=q.options||[];
  if(q.type==='single_choice'){
    opts.forEach((o,k)=>{const r=h('input',{type:'radio',name:'q'+q.id,value:String(k)});
      r.onchange=()=>{ans[q.id]=k};wrap.append(h('label',{class:'stu-opt'},r,h('span',{text:' '+o})))});
  }else if(q.type==='multiple_choice'){
    ans[q.id]=[];
    opts.forEach((o,k)=>{const c=h('input',{type:'checkbox',value:String(k)});
      c.onchange=()=>{ans[q.id]=opts.map((_,j)=>j).filter(j=>wrap.querySelectorAll('input')[j].checked)};
      wrap.append(h('label',{class:'stu-opt'},c,h('span',{text:' '+o})))});
  }else if(q.type==='true_false'){
    const row=h('div',{class:'lm-row'});
    [['To‘g‘ri',true],['Noto‘g‘ri',false]].forEach(([t,v])=>{
      const b=h('button',{class:'b alt',type:'button',text:t});
      b.onclick=()=>{ans[q.id]=v;[...row.children].forEach(x=>x.classList.remove('on'));b.classList.add('on')};
      row.append(b)});
    wrap.append(row);
  }else if(q.type==='fill_blank'||q.type==='translation'){
    const inp=h('input',{type:'text',class:'adb-in',placeholder:'Javobingiz'});inp.oninput=()=>{ans[q.id]=inp.value};wrap.append(inp);
  }else if(q.type==='sentence_order'){
    ans[q.id]=[];
    const chosen=h('div',{class:'stu-chosen',text:'…'});
    const chips=h('div',{class:'stu-chips'});
    const redraw=()=>{chosen.textContent=ans[q.id].map(k=>opts[k]).join(' ')||'…';
      [...chips.children].forEach((c,k)=>{c.disabled=ans[q.id].includes(k)})};
    opts.forEach((o,k)=>chips.append(h('button',{class:'stu-chip',type:'button',text:o,onclick:()=>{ans[q.id].push(k);redraw()}})));
    wrap.append(chosen,chips,h('button',{class:'linkb',type:'button',text:'Tozalash',onclick:()=>{ans[q.id]=[];redraw()}}));
  }
  return wrap;
}
function stuShowResult(L,qs,res,box,status){
  box.textContent='';
  const det={};(res.details||[]).forEach(d=>det[d.question_id]=d);
  box.append(h('div',{class:'stu-result '+(res.passed?'ok':'no')},
    h('b',{text:res.score+'% — '+(res.passed?'O‘tdingiz ✓':'O‘tmadingiz')}),
    h('small',{class:'tr',text:'Ball: '+res.earned+' / '+res.total+' · O‘tish: '+res.pass_percent+'%'+(res.attempts_left===null?'':' · Qolgan urinish: '+res.attempts_left)})));
  qs.forEach((q,i)=>{const d=det[q.id]||{};
    box.append(h('div',{class:'stu-q '+(d.correct?'right':'wrong')},h('b',{text:(i+1)+'. '+q.prompt}),
      h('small',{class:'tr',text:d.correct?'To‘g‘ri':'Noto‘g‘ri'}),d.explanation?h('p',{class:'tr',text:d.explanation}):''));});
  const row=STU_MAP.find(r=>r.lesson_id===L.id);
  if(res.passed){
    status.textContent='Dars yakunlandi ✓';
    stuLoadMap().then(()=>{const next=STU_MAP[STU_MAP.indexOf(STU_MAP.find(r=>r.lesson_id===L.id))+1];
      if(next&&next.published)box.append(h('button',{class:'b',type:'button',text:'Keyingi dars →',onclick:()=>stuLesson(next.lesson_id)}))});
  }else if(res.attempts_left===0){
    status.textContent='Urinishlar tugadi.';
  }else{
    status.textContent='Qayta urinib ko‘ring.';
    box.append(h('button',{class:'b',type:'button',text:'Qayta urinish',onclick:()=>stuLesson(L.id)}));
  }
}
