/* ---------- A1 course: home, lesson view, exercises, test, progress ----------
   Needs a signed-in account: progress is stored per user in public.course_lesson_progress (RLS, owner only).
   A lesson is complete when its test is passed AND all its exercises are answered correctly.
   The next lesson opens when the previous one is complete. Only lessons 1–4 have content yet. */
let CR_PROG={};
const crEl=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;kids.flat().forEach(c=>{if(c==null||c===false)return;e.append(c.nodeType?c:document.createTextNode(String(c)))});return e};
const crBtn=(txt,fn,cls)=>{const b=crEl('button',cls||'b alt',txt);b.type='button';b.onclick=fn;return b};
const crSec=(title,...kids)=>crEl('section','card course-sec',crEl('h4',null,title),...kids);
const crShuffle=a=>{const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r};
const crNorm=s=>String(s).replace(/[.!?]+$/,'').replace(/\s+/g,' ').trim().toLowerCase();
const crSignedIn=()=>!!(cloud.get()&&curUser());
const crPass=()=>LEVEL_PASS.A1||70;
const crExDone=n=>!!(CR_PROG[n]&&CR_PROG[n].exercises_done);
const crDone=n=>!!(CR_PROG[n]&&CR_PROG[n].passed&&CR_PROG[n].exercises_done);
const crOpen=n=>n===1||crDone(n-1);
const crSpeak=t=>speak(t,0.9,'de');

async function crLoadProg(){
  const rows=await sbRest('GET','course_lesson_progress?select=*&course_code=eq.A1');
  const m={};(rows||[]).forEach(r=>{m[r.lesson_no]=r});return m;
}
async function crSave(no,patch){
  const cur=CR_PROG[no]||{};
  const passed=!!(cur.passed||patch.passed);
  const exDone=!!(cur.exercises_done||patch.exercises_done);
  const done=passed&&exDone;
  const row={user_id:curUser().id,course_code:'A1',lesson_no:no,
    best_score:Math.max(cur.best_score||0,patch.score||0),
    attempts:(cur.attempts||0)+(patch.attempt?1:0),
    passed:passed,exercises_done:exDone,
    completed_at:done?(cur.completed_at||new Date().toISOString()):null,
    updated_at:new Date().toISOString()};
  await sbRest('POST','course_lesson_progress?on_conflict=user_id,course_code,lesson_no',row,{Prefer:'resolution=merge-duplicates,return=minimal'});
  CR_PROG[no]=Object.assign({},cur,row);
}

/* Answer checking. q.type: mc (st.v = option index), fill (st.v = text), order (st.seq = word indexes), match (st.v = array of chosen right-hand texts). */
function crRight(q,st){
  if(q.type==='mc')return st.v===q.a;
  if(q.type==='fill')return q.a.some(x=>crNorm(x)===crNorm(st.v||''));
  if(q.type==='order')return crNorm((st.seq||[]).map(i=>q.words[i]).join(' '))===crNorm(q.a);
  if(q.type==='match')return q.pairs.every((p,i)=>(st.v||[])[i]===p[1]);
  return false;
}
const crAnswer=q=>q.type==='mc'?q.o[q.a]:q.type==='fill'?q.a[0]:q.type==='order'?q.a:q.pairs.map(p=>p[0]+' — '+p[1]).join(', ');

/* One question. o.live = immediate feedback (exercises). o.locked = answers shown after the test. o.onChange runs after each answer. */
function crWidget(q,st,o){
  const box=crEl('div','course-q');
  const draw=()=>{
    box.textContent='';
    const fb=(o.live&&st.checked)||!!o.locked;
    const change=()=>{if(o.onChange)o.onChange();draw()};
    const prompt=q.q||(q.type==='order'?'Gapni to‘g‘ri tartibda tuzing:':q.type==='match'?'Juftlang:':'');
    box.append(crEl('div','course-qt',(o.num?o.num+'. ':'')+prompt));
    if(q.type==='mc'){
      box.append(crEl('div','ex-opts',...q.o.map((opt,i)=>{
        const b=crBtn(opt,()=>{if(o.locked)return;st.v=i;st.checked=!!o.live;change()},'ex-opt'+(st.v===i?' sel':''));
        b.disabled=!!o.locked;
        if(fb&&i===q.a)b.classList.add('right');
        else if(fb&&st.v===i)b.classList.add('wrong');
        return b;
      })));
    }else if(q.type==='fill'){
      const inp=document.createElement('input');
      inp.type='text';inp.className='ex-input';inp.value=st.v||'';inp.placeholder='Javobni yozing';inp.autocomplete='off';inp.disabled=!!o.locked;
      inp.oninput=()=>{st.v=inp.value;st.checked=false};
      const row=crEl('div','course-row',inp);
      if(o.live&&!o.locked)row.append(crBtn('Tekshirish',()=>{st.v=inp.value;st.checked=true;change()},'b'));
      box.append(row);
    }else if(q.type==='order'){
      st.seq=st.seq||[];
      box.append(crEl('div','course-built',st.seq.length?st.seq.map(i=>q.words[i]).join(' '):'…'));
      box.append(crEl('div','course-chips',...q.words.map((w,i)=>{
        const b=crBtn(w,()=>{st.seq.push(i);st.checked=false;change()},'course-chip');
        b.disabled=!!o.locked||st.seq.includes(i);
        return b;
      })));
      if(!o.locked){
        const row=crEl('div','course-row',crBtn('Tozalash',()=>{st.seq=[];st.checked=false;change()},'b alt'));
        if(o.live)row.append(crBtn('Tekshirish',()=>{st.checked=true;change()},'b'));
        box.append(row);
      }
    }else if(q.type==='match'){
      st.v=st.v||[];st.opts=st.opts||crShuffle(q.pairs.map(p=>p[1]));
      q.pairs.forEach((p,i)=>{
        const sel=document.createElement('select');sel.className='ex-input';sel.disabled=!!o.locked;
        sel.append(new Option('— tanlang —',''));
        st.opts.forEach(x=>sel.append(new Option(x,x)));
        sel.value=st.v[i]||'';
        sel.onchange=()=>{st.v[i]=sel.value;st.checked=false;change()};
        box.append(crEl('div','ex-mrow',crEl('span',null,p[0]),sel));
      });
      if(o.live&&!o.locked)box.append(crEl('div','course-row',crBtn('Tekshirish',()=>{st.checked=true;change()},'b')));
    }
    if(fb){
      const ok=crRight(q,st);
      box.append(crEl('div',ok?'course-fb ok':'course-fb no',
        ok?'✓ To‘g‘ri!':'✘ Noto‘g‘ri. To‘g‘risi: '+crAnswer(q),
        q.why?crEl('span','muted',q.why):''));
    }
  };
  draw();
  return box;
}

/* Course home: the 10 lessons. Lessons 5–10 are announced only. */
function crHome(){
  const lv=$('lv');lv.textContent='';
  openPage('p-level');
  const card=crEl('div','card course-card');
  lv.append(crBtn('← Orqaga',()=>nav('lessons')),card);
  if(!crSignedIn()){
    card.append(crEl('h3',null,'A1 – Anfänger'),
      crEl('p','course-uz','Darslar va test natijalari hisobingizga saqlanadi. Avval hisobga kiring yoki ro‘yxatdan o‘ting.'),
      crBtn('Kirish',()=>nav('login'),'b'));
    return;
  }
  const draw=()=>{
    card.textContent='';
    const n=[1,2,3,4,5,6,7,8,9,10].filter(crDone).length;
    card.append(crEl('h3',null,'A1 – Anfänger'),
      crEl('p','course-uz','Yakunlandi: '+n+' / 10 · O‘tish balli: '+crPass()+'%'));
    for(let k=1;k<=10;k++){
      const L=A1_LESSONS.find(x=>x.no===k);
      const b=crEl('button','lrow');b.type='button';
      if(!L){
        b.disabled=true;
        b.append(crEl('span',null,k+'. Lektion '+k),crEl('small',null,'Tez orada'));
      }else{
        const open=crOpen(k),p=CR_PROG[k]||{};
        const status=crDone(k)?'✓ Yakunlangan · '+(p.best_score||0)+'%':!open?'🔒 Oldingi darsni yakunlang':p.attempts?'Davom eting':'Boshlash';
        b.append(crEl('span',null,k+'. '+L.title),crEl('small',null,status));
        b.disabled=!open;
        b.onclick=()=>crLesson(k);
      }
      card.append(b);
    }
  };
  draw();
  crLoadProg().then(m=>{CR_PROG=m;draw()}).catch(()=>card.append(crEl('p','course-warn','Natijalarni yuklab bo‘lmadi. Internetni tekshirib, sahifani yangilang.')));
}

/* One lesson: video placeholder, vocabulary, grammar, examples, dialogue, exercises and the test. */
function crLesson(no){
  const L=A1_LESSONS.find(x=>x.no===no);
  if(!L||!crSignedIn()||!crOpen(no))return crHome();
  const lv=$('lv');lv.textContent='';
  openPage('p-level');
  const pass=crPass();
  lv.append(crBtn('← Darslar ro‘yxati',()=>crHome()),
    crEl('div','card course-card',crEl('small','muted','A1 · Lektion '+no),crEl('h3',null,L.title)));

  const vslot=crEl('div','course-video',crEl('b',null,'Video hali tayyor emas'),
    crEl('span','muted','Video yuklanganda shu yerda chiqadi; hozircha quyidagi matn va mashqlar ishlaydi.'));
  const video=crSec('1. Video',vslot,
    crEl('details','course-det',crEl('summary',null,'Video skripti'),crEl('p','course-pre',L.video.script)));
  crLoadVideo(no,vslot);

  const vocab=crSec('2. Wortschatz',
    crEl('div','ex-tw',crEl('table','ex-table course-table',
      crEl('thead',null,crEl('tr',null,crEl('th',null,'Deutsch'),crEl('th',null,'Tarjima'),crEl('th',null,'Misol'),crEl('th',null,''))),
      crEl('tbody',null,...L.vocab.map(v=>crEl('tr',null,
        crEl('td',null,crEl('b',null,v[0]),v[3]?crEl('small','muted','Ko‘plik: '+v[3]):''),
        crEl('td',null,v[1]),
        crEl('td',null,crEl('span',null,v[4]),crEl('small','muted',v[5])),
        crEl('td',null,crBtn(ic('speaker'),()=>crSpeak(v[0]),'b alt course-say'))))))));

  const gram=crSec('3. Grammatik',...L.grammar.map(g=>crEl('div','course-gram',
    crEl('h5',null,g.t),
    crEl('p','course-uz',g.uz),
    crEl('div','ex-tw',crEl('table','ex-table',crEl('tbody',null,...g.table.map(r=>crEl('tr',null,
      crEl('td',null,crEl('b',null,r[0])),crEl('td',null,r[1])))))),
    crEl('ul','course-list',...g.pos.map(x=>crEl('li',null,x)),...g.neg.map(x=>crEl('li',null,'Inkor: '+x))),
    ...g.mistakes.map(m=>crEl('p','course-warn','⚠ '+m)))));

  const exs=crSec('4. Beispiele',crEl('ul','course-list',...L.examples.map(e=>crEl('li',null,crEl('b',null,e[0]),' — '+e[1]))));

  const dlg=crSec('5. Dialog: '+L.dialog.title,...L.dialog.lines.map(l=>crEl('div','course-line',
    crEl('div',null,crEl('b',null,l[0]),crEl('div',null,l[1]),crEl('small','muted',l[2])),
    crBtn(ic('speaker'),()=>crSpeak(l[1]),'b alt course-say'))));

  /* Exercises: immediate feedback, the lesson records them as done when all are right. */
  const exSt=L.exercises.map(()=>({}));
  const exMsg=crEl('p','course-ok',crExDone(no)?'✓ Bu mashqlar oldin bajarilgan.':'');
  const checkEx=()=>{
    const all=L.exercises.every((q,i)=>crRight(q,exSt[i]));
    if(all&&!crExDone(no)){
      exMsg.textContent='Saqlanmoqda…';
      crSave(no,{exercises_done:true})
        .then(()=>{exMsg.textContent='✓ Mashqlar bajarildi!'})
        .catch(()=>{exMsg.textContent='Natija saqlanmadi. Qayta urinib ko‘ring.'});
    }
  };
  const exSec=crSec('6. Übungen',
    crEl('p','muted','Har bir javobdan keyin natija darhol ko‘rinadi. Hamma mashqni to‘g‘ri bajarsangiz, mashqlar yakunlanadi.'),
    ...L.exercises.map((q,i)=>crWidget(q,exSt[i],{live:true,num:i+1,onChange:checkEx})),
    exMsg);

  /* Test: questions shuffled, answers graded after submit, result saved. */
  let tq=[];
  const tBox=crEl('div','course-test');
  const rBox=crEl('div','course-result');
  const sBtn=crBtn('Testni yuborish',()=>submit(),'b');
  const rsBtn=crBtn('Testni qayta boshlash',()=>start(),'b alt');
  function start(){
    tq=crShuffle(L.test).map(q=>({q,st:{}}));
    tBox.textContent='';rBox.textContent='';
    tq.forEach((t,i)=>tBox.append(crWidget(t.q,t.st,{live:false,num:i+1})));
    sBtn.disabled=false;
  }
  async function submit(){
    sBtn.disabled=true;
    const ok=tq.filter(t=>crRight(t.q,t.st)).length;
    const score=Math.round(ok/tq.length*100);
    const passed=score>=pass;
    tBox.textContent='';
    tq.forEach((t,i)=>tBox.append(crWidget(t.q,t.st,{live:false,locked:true,num:i+1})));
    rBox.textContent='';
    rBox.append(crEl('h4',null,'Natija: '+ok+' / '+tq.length+' · '+score+'%'),
      crEl('p',passed?'course-ok':'course-warn',passed?'✓ Test o‘tildi!':'✘ Hali o‘tilmadi. O‘tish uchun '+pass+'% kerak.'));
    try{
      await crSave(no,{score,attempt:true,passed});
      if(crDone(no)){
        rBox.append(crEl('p','course-ok','✓ Dars yakunlandi!'));
        if(A1_LESSONS.find(x=>x.no===no+1))rBox.append(crBtn('Keyingi dars →',()=>crLesson(no+1),'b'));
        else rBox.append(crBtn('Darslar ro‘yxati',()=>crHome(),'b'));
      }else if(passed&&!crExDone(no)){
        rBox.append(crEl('p','muted','Testdan o‘tdingiz. Keyingi darsga o‘tish uchun mashqlarni ham to‘g‘ri bajaring.'));
      }
    }catch(e){
      rBox.append(crEl('p','course-warn','Natija saqlanmadi. Internet yoki kirish bilan muammo bo‘lishi mumkin.'));
    }
    rBox.append(rsBtn);
  }
  start();
  const tSec=crSec('7. Test · '+L.test.length+' Fragen',
    crEl('p','muted','O‘tish balli: '+pass+'%. Javoblar yuborilgandan keyin ko‘rinadi.'),
    tBox,sBtn,rBox);

  lv.append(video,vocab,gram,exs,dlg,exSec,tSec);
}

/* Shows the published video of a lesson (YouTube or uploaded file). Keeps the placeholder when there is none. */
async function crLoadVideo(no,slot){
  try{
    const tk=cloud.get()?await cloud.token():null;
    const r=await fetch(SB_URL+'/rest/v1/lesson_videos?select=title,youtube_id,storage_path&course_code=eq.A1&lesson_no=eq.'+no+'&published=eq.true',
      {headers:{apikey:SB_KEY,Authorization:'Bearer '+(tk||SB_KEY)}});
    const rows=await r.json();
    const v=Array.isArray(rows)&&rows[0];
    if(!v||(!v.youtube_id&&!v.storage_path))return;
    slot.textContent='';
    if(v.title)slot.append(crEl('b',null,v.title));
    if(v.youtube_id){
      const f=document.createElement('iframe');f.className='course-frame';f.src='https://www.youtube-nocookie.com/embed/'+v.youtube_id;
      f.allowFullscreen=true;f.loading='lazy';f.title=v.title||'Video';slot.append(f);
    }else{
      const vid=document.createElement('video');vid.className='course-frame';vid.controls=true;vid.preload='metadata';
      vid.src=SB_URL+'/storage/v1/object/public/lesson-videos/'+v.storage_path;slot.append(vid);
    }
  }catch(e){}
}
