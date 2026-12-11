/* ---------- AI Lehrer ----------
   The teacher runs in a Supabase Edge Function (supabase/functions/ai) that holds the Claude API key.
   The browser only ever has the publishable key below, which is public by design; calls are made with the
   signed-in user's own access token, and the function enforces a daily allowance per user.
   Conversations are kept in this browser ('dl_lehrer'); the server stores no message text. */
const SB_URL='https://ajrblgdfumbjebdijrhj.supabase.co',SB_KEY='sb_publishable_qEnXQqrmRsCDU1Yv8O8hog_hTUKZSBH';
const API_URL=SB_URL+'/functions/v1/ai';
/* Supabase Auth over plain fetch: sign in, sign up, and silent token refresh. Session in 'dl_cloud'. */
const cloud={
  get(){return store.get('cloud',null)},
  set(s){store.set('cloud',s&&s.access_token?{at:s.access_token,rt:s.refresh_token,exp:Date.now()+(s.expires_in||3600)*1000,email:(s.user&&s.user.email)||''}:null)},
  async call(path,body){
    const r=await fetch(SB_URL+'/auth/v1/'+path,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify(body)}),d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error_code||d.msg||d.error_description||d.message||'auth');return d;
  },
  async signIn(email,password){this.set(await this.call('token?grant_type=password',{email,password}));if(typeof loadMe==='function')loadMe()},
  async signUp(email,password,data){const d=await this.call('signup',{email,password,data:data||{}});if(d.access_token){this.set(d);if(typeof loadMe==='function')loadMe();return true}return false},
  async token(){
    const s=this.get();if(!s)return null;if(s.exp-60000>Date.now())return s.at;
    try{const d=await this.call('token?grant_type=refresh_token',{refresh_token:s.rt});this.set(d);return d.access_token}catch(e){this.set(null);return null}
  },
  signOut(){this.set(null);store.set('me',null)}
};
const CLOUD_ERR={invalid_credentials:'The email or password is not correct.',user_already_exists:'An account with this email already exists. Log in instead.',email_exists:'An account with this email already exists. Log in instead.',
  email_not_confirmed:'Please confirm your email first: open the link we sent you.',weak_password:'Use at least 6 characters.',over_email_send_rate_limit:'Too many attempts. Please wait a few minutes.',over_request_rate_limit:'Too many attempts. Please wait a few minutes.',
  validation_failed:'That email address is not valid.',email_address_invalid:'That email address is not valid.'};
function cloudCard(onDone){
  const u=curUser(),[ei,ew]=fld('Email',u?u.email:''),[pi,pw]=fld('Password',''),msg=h('div',{class:'res','aria-live':'polite'});
  ei.type='email';ei.autocomplete='email';ei.setAttribute('autocapitalize','off');pi.type='password';pi.autocomplete='current-password';
  const run=async(up,btn)=>{
    const email=ei.value.trim().toLowerCase(),pass=pi.value;
    if(!emailOk(email))return note(msg,'That email address is not valid.',1);if(pass.length<6)return note(msg,'Use at least 6 characters.',1);
    btn.classList.add('busy');
    try{
      if(up){if(!await cloud.signUp(email,pass))return note(msg,'We sent a confirmation link to your email. Open it, then log in here.')}
      else await cloud.signIn(email,pass);
      onDone();
    }catch(e){note(msg,CLOUD_ERR[e.message]||'Could not sign in. Check your connection and try again.',1)}
    finally{btn.classList.remove('busy')}
  };
  const inB=h('button',{class:'b',text:'Log in',onclick:()=>run(false,inB)}),upB=h('button',{class:'b alt',text:'Create account',onclick:()=>run(true,upB)});
  pi.addEventListener('keydown',e=>{if(e.key==='Enter')run(false,inB)});
  return h('div',{class:'card',style:'max-width:460px'},h('h3',{text:'Sign in to use AI Lehrer'}),h('p',{class:'tr',style:'margin-top:0',text:'The AI teacher needs an online account so that your daily messages are protected. Your vocabulary and progress stay in this browser.'}),ew,pw,h('div',{class:'row'},inB,upB),msg);
}
const LV5=['A1','A2','B1','B2','C1'];
const lehrerOn=()=>!!API_URL;
/* Element.append() would print the word "null" for a missing optional block, so drop those first. */
const put=(el,...kids)=>el.append(...kids.filter(k=>k!=null));
let LH=null;
const lhAll=()=>store.get('lehrer',[]);
const lhSave=()=>{if(!LH||!LH.msgs.length)return;const a=lhAll().filter(c=>c.id!==LH.id);a.unshift(LH);store.set('lehrer',a.slice(0,30))};
async function askTeacher(msgs,level,mode){
  const last=msgs[msgs.length-1].x;
  if(API_URL){
    const tk=await cloud.token();if(!tk)throw new Error('signin');
    const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify({messages:msgs.map(m=>({role:m.r==='me'?'user':'assistant',content:m.x})),level,mode})});
    const d=await r.json().catch(()=>({}));
    if(r.status===401){cloud.set(null);throw new Error('signin')}
    if(!r.ok||typeof d.reply!=='string')throw new Error(d.error||'api');return d.reply;
  }
  const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(last)+'&langpair=uz|de'),d=await r.json(),tx=d.responseData&&d.responseData.translatedText;
  if(!tx||d.quotaFinished||/^MYMEMORY/i.test(tx))throw new Error('mt');
  return 'Auf Deutsch: '+tx;
}
function vChat(seed){
  const root=$('lehrer');if(!root)return;root.innerHTML='';clearTimeout(BTIMER);root.append(lTabs('chat'));
  const on=lehrerOn(),lvl=store.get('tlevel','A1');
  if(on&&!cloud.get()){
    put(root,h('div',{class:'ptitle',style:'margin-top:0'},h('h1',{text:'AI Lehrer'}),h('p',{text:'What shall we practise in German today?'})),cloudCard(()=>vLehrer(seed)));
    return;
  }
  if(!LH)LH={id:uid(),t:Date.now(),mode:'free',msgs:[]};
  const chat=h('div',{class:'chat lchat','aria-live':'polite'}),inp=h('textarea',{rows:'1','aria-label':'Message',placeholder:on?'Write in Uzbek or German…':'Write a sentence in Uzbek…'});
  const [ls,lw]=sel2('Level',LV5.map(x=>[x,x]),LV5.includes(lvl)?lvl:'A1');ls.onchange=()=>store.set('tlevel',ls.value);lw.className='fld lv-pick';
  const bubble=(x,r)=>{const d=h('div',{class:'msg '+(r==='me'?'me':'bot'),style:'white-space:pre-line'});d.textContent=x;chat.append(d);chat.scrollTop=1e9;return d};
  let busy=false;
  async function send(text){
    text=(text||'').trim();if(!text||busy)return;busy=true;sendB.classList.add('busy');
    start.hidden=true;LH.msgs.push({r:'me',x:text});bubble(text,'me');inp.value='';
    const w=h('div',{class:'msg bot'},h('span',{class:'skel',style:'width:140px'}),h('span',{class:'skel',style:'width:90px'}));chat.append(w);chat.scrollTop=1e9;
    try{const a=await askTeacher(LH.msgs,ls.value,LH.mode);LH.msgs.push({r:'bot',x:a});w.innerHTML='';w.style.whiteSpace='pre-line';w.textContent=a;lhSave()}
    catch(e){LH.msgs.pop();if(e.message==='signin'){busy=false;return vLehrer(text)}
      const why={daily_limit_reached:'You have used all of today’s AI messages. They renew tomorrow.',ai_not_configured:'The AI service is not set up correctly yet. Please try again later.',ai_busy:'The teacher is busy right now. Try again in a moment.'}[e.message];
      w.innerHTML='';w.classList.add('err');w.append(h('span',{text:why||(on?'The teacher did not answer. Check your connection and try again.':'Could not translate. Check your connection and try again.')}),h('div',{},h('button',{class:'b alt',style:'margin-top:8px',text:'Try again',onclick:()=>{w.remove();chat.lastChild&&chat.lastChild.remove();send(text)}})))}
    finally{busy=false;sendB.classList.remove('busy');chat.scrollTop=1e9}
  }
  const sendB=h('button',{class:'b',text:'Send',onclick:()=>send(inp.value)});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(inp.value)}});
  const modes=[['free','Free conversation','Talk in German about everyday topics.','gold','Let’s talk in German.'],['grammar','Grammar','Rules explained simply, with examples.','green','Explain a grammar topic to me: '],['check','Check my text','See the mistakes in sentences you wrote.','blue','Check this text and explain my mistakes: ']];
  const start=h('div',{class:'pcs three'},...modes.map(([id,t,d,c,p])=>h('button',{class:'pc sm '+c,...(on?{}:{disabled:''}),onclick:()=>{LH.mode=id;if(id==='free')send(T(p));else{inp.value=T(p)+' ';inp.focus()}}},h('b',{text:t}),h('span',{text:d}),on?null:h('span',{class:'chip soon',text:'Needs AI'}))));
  start.hidden=LH.msgs.length>0;
  LH.msgs.forEach(m=>bubble(m.x,m.r));
  const quick=['Explain my mistakes.','Explain it more simply.','Give me another example.','Talk with me in German.'].map(t=>h('button',{class:'chip2',text:t,...(on?{}:{disabled:''}),onclick:()=>send(T(t))}));
  const all=lhAll(),hist=h('details',{class:'lhist'},h('summary',{text:'Conversation history ('+all.length+')'}),
    ...(all.length?all.map(c=>h('div',{class:'urow'},h('button',{class:'linkb',style:'flex:1;text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap',text:(c.msgs[0]?c.msgs[0].x:'…').slice(0,60),onclick:()=>{LH=c;vLehrer()}}),h('small',{text:new Date(c.t).toLocaleDateString('de-DE')}),
      h('button',{class:'iconb','aria-label':'Delete',onclick:()=>{store.set('lehrer',lhAll().filter(x=>x.id!==c.id));if(LH&&LH.id===c.id)LH=null;vLehrer()}},ic('x')))):[h('p',{class:'tr',text:'Your conversations will be saved here, in this browser.'})]));
  put(root,
    h('div',{class:'ptitle row',style:'justify-content:space-between;align-items:flex-end;margin-top:0'},h('div',{},h('h1',{text:'AI Lehrer'}),h('p',{text:'What shall we practise in German today?'})),
      h('div',{class:'row',style:'margin:0'},lw,h('button',{class:'b alt',text:'New conversation',onclick:()=>{LH=null;vLehrer()}}))),
    on&&cloud.get()?h('p',{class:'tr',style:'margin:-6px 0 14px',text:'Signed in as '+cloud.get().email}):null,
    on?null:h('div',{class:'card remind'},h('div',{},h('b',{text:'AI Lehrer is not connected yet.'}),h('div',{class:'tr',style:'margin-top:4px',text:'Conversation, grammar help and corrections need the AI service. For now this page translates Uzbek sentences into German (machine translation).'}))),
    start,h('div',{class:'card lbox'},chat,h('div',{class:'chips'},...quick),h('div',{class:'row lin'},inp,sendB)),hist);
  if(!LH.msgs.length)bubble(T(on?'Hallo! Ask me anything about German, or choose how you want to practise.':'Hallo! Write a sentence in Uzbek and I will give you the German.'),'bot');
  if(seed){LH.mode='check';inp.value=seed;inp.focus()}
}

/* ---------- AI Lehrer: blackboard lessons ----------
   The learner names a topic; the server returns a structured lesson (steps with board blocks and an Uzbek
   explanation, then one check question) and this view reveals it step by step. Lessons already generated are
   kept in this browser ('dl_boards') so reopening one costs nothing. */
const BOARD_TOPICS=['Perfekt zamoni','Akkusativ va Dativ','Modal fe’llar','weil va dass','der, die, das','Ajratiladigan fe’llar'];
const lTabs=active=>h('div',{class:'segc'+(active==='chat'?' r':''),role:'tablist',style:'max-width:340px;margin-bottom:18px'},
  h('button',{role:'tab',class:active==='board'?'on':'',text:'Board',onclick:()=>{store.set('ltab','board');vLehrer()}}),
  h('button',{role:'tab',class:active==='chat'?'on':'',text:'Chat',onclick:()=>{store.set('ltab','chat');vLehrer()}}));
function vLehrer(seed){if(seed)store.set('ltab','chat');(store.get('ltab','board')==='chat'?vChat:vBoard)(seed)}
async function askBoard(topic,level){
  const tk=await cloud.token();if(!tk)throw new Error('signin');
  const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify({mode:'board',level,messages:[{role:'user',content:topic}]})});
  const d=await r.json().catch(()=>({}));
  if(r.status===401){cloud.set(null);throw new Error('signin')}
  if(!r.ok||!d.board||!Array.isArray(d.board.steps))throw new Error(d.error||'api');
  return d.board;
}
/* Topics by level (Phase 4). The server builds each lesson from the topic text, so these are plain German/Uzbek names. */
const BOARD_BY_LEVEL={
  A1:['Artikel: der, die, das','Präsens: sein und haben','Verbformen: ich, du, er','Possessivpronomen: mein, dein'],
  A2:['Perfekt zamoni','Akkusativ va Dativ','Trennbare Verben','Possessivpronomen: mein, dein'],
  B1:['weil va dass','Modal fe’llar','Präteritum','Konjunktiv II: würde'],
  B2:['Konjunktiv II','Passiv','Adjektivdeklination','Relativsätze'],
  C1:['Nominalisierung','Partizipialkonstruktionen','Konnektoren: trotzdem, dennoch'],
  C2:['Stilistik: Nominalstil','Feine Nuancen: Modalpartikeln']
};
const topicsFor=lvl=>BOARD_BY_LEVEL[lvl]||BOARD_TOPICS;
/* Progress: answers checked and topics answered correctly, kept in this browser ('dl_lprog'). */
const lpAll=()=>store.get('lprog',{checked:0,correct:0,topics:{}});
function lpRecord(topic,ok){const p=lpAll();p.checked++;if(ok){p.correct++;p.topics[topic]=(p.topics[topic]||0)+1}store.set('lprog',p);const el=document.querySelector('#lehrer .lp-line');if(el)el.replaceWith(lpLine())}
function lpLine(){const p=lpAll();return h('div',{class:'lp-line'},h('span',{text:'Answers checked: '+p.checked}),h('span',{text:'Correct: '+p.correct}),h('span',{text:'Topics mastered: '+Object.keys(p.topics).length}))}
/* Follow-up question inside a lesson: the lesson is sent as context, then the question; the last six turns are kept. */
async function askFollow(b,level,q,hist){
  const tk=await cloud.token();if(!tk)throw new Error('signin');
  const ctx='Lesson “'+b.title+'”. '+b.steps.map(s=>s.heading+': '+s.say).join(' ');
  let past=hist.slice(-6);while(past.length&&past[0].r!=='me')past=past.slice(1);
  const msgs=[{role:'user',content:'Lesson context, for your reference only: '+ctx.slice(0,1500)},{role:'assistant',content:'Understood. Ask your question about this lesson.'}]
    .concat(past.map(m=>({role:m.r==='me'?'user':'assistant',content:m.x})),[{role:'user',content:q}]);
  const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify({mode:'free',level,messages:msgs})});
  const d=await r.json().catch(()=>({}));
  if(r.status===401){cloud.set(null);throw new Error('signin')}
  if(!r.ok||typeof d.reply!=='string')throw new Error(d.error||'api');
  return d.reply;
}
let BTIMER=null;
function vBoard(){
  const root=$('lehrer');if(!root)return;root.innerHTML='';clearTimeout(BTIMER);
  const lvl0=store.get('tlevel','A1'),lvlOK=LV5.includes(lvl0)?lvl0:'A1';
  if(!cloud.get())return put(root,lTabs('board'),h('div',{class:'lt-head'},h('h1',{text:'AI Lehrer'}),h('p',{class:'lt-sub',text:'Sizning shaxsiy nemis tili o‘qituvchingiz'})),cloudCard(()=>vLehrer()));

  /* ----- header: title and the only two facts we really track (level and checked answers) ----- */
  const ls=h('select',{class:'lt-level','aria-label':'Level',onchange:()=>{store.set('tlevel',ls.value)}},...LV5.map(x=>h('option',{value:x,text:x,...(x===lvlOK?{selected:''}:{})})));
  const chips=h('div',{class:'lt-chips'},h('span',{class:'lt-chip'},h('small',{text:'Daraja'}),ls),h('span',{class:'lt-chip'},h('small',{text:'Tekshiruvlar'}),h('b',{text:String(lpAll().checked)})));
  const head=h('div',{class:'lt-head'},h('div',{},h('h1',{text:'AI Lehrer'}),h('p',{class:'lt-sub',text:'Sizning shaxsiy nemis tili o‘qituvchingiz'})),chips);

  /* ----- teacher column: speech bubble and the teacher figure (shown once the artwork file is in place) ----- */
  const bub=h('div',{class:'lt-bubble',role:'status'},h('small',{text:'Mavzu'}),h('b',{text:'Mavzuni yozing, men tushuntiraman.'}));
  const robot=h('img',{class:'lt-robot',alt:'',src:'assets/teacher/dk-teacher-robot.png'});robot.hidden=true;
  robot.addEventListener('load',()=>{robot.hidden=false});
  const teacher=h('div',{class:'lt-teacher'},bub,robot);

  /* ----- board column ----- */
  const area=h('div',{class:'lt-board-col'});
  const saved=store.get('boards',[]);
  const msg=h('div',{class:'res lt-msg','aria-live':'polite'});
  let lessonOn=false,ask=null;

  /* ----- bottom input bar: topic entry before a lesson, follow-up question after it ----- */
  const inp=h('input',{type:'text','aria-label':'Mavzu yoki savol',placeholder:'Mavzu yozing, masalan: Perfekt zamoni…',maxlength:'400',autocomplete:'off',class:'lt-input'});
  const micB=h('button',{class:'lt-mic',type:'button','aria-label':'Ovoz bilan yozish',title:'Ovoz bilan yozish'});micB.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const sendB=h('button',{class:'lt-send',type:'button','aria-label':'Yuborish',title:'Yuborish'});sendB.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 21 4l-6.5 17-2.6-6.9z"/></svg>';
  const prevB=h('button',{class:'lt-nav lt-prev',type:'button',text:'Oldingi qadam','aria-label':'Oldingi qadam'}),nextB=h('button',{class:'lt-nav lt-next',type:'button',text:'Keyingi qadam','aria-label':'Keyingi qadam'});
  const bar=h('div',{class:'lt-bar'},prevB,micB,h('div',{class:'lt-field'},inp),sendB,nextB);

  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)micB.hidden=true;
  else micB.onclick=()=>{
    const r=new SR();r.lang=lessonOn?'de-DE':'uz-UZ';r.interimResults=false;r.maxAlternatives=1;
    r.onresult=e=>{inp.value=(e.results[0]&&e.results[0][0].transcript)||'';inp.focus()};
    r.onend=()=>micB.classList.remove('on');
    micB.classList.add('on');
    try{r.start()}catch(e){micB.classList.remove('on')}
  };
  sendB.onclick=()=>submit();
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')submit()});
  function submit(){
    const v=inp.value.trim();if(!v)return;
    if(lessonOn)return ask&&ask(v);
    start(v);
  }

  /* ----- lesson ----- */
  const goBusy=()=>sendB.classList.contains('busy');
  async function start(topic){
    topic=(topic||'').trim();if(topic.length<2)return note(msg,'Write the topic you want explained.',1);
    if(goBusy())return;sendB.classList.add('busy');msg.className='res lt-msg';msg.textContent='';
    bub.querySelector('b').textContent='Mavzu: '+topic;
    area.innerHTML='';area.append(h('div',{class:'board loading'},h('h2',{text:topic}),h('p',{class:'tr',text:'Muallim taxtani tayyorlamoqda… bu 10–15 soniya oladi.'}),...[70,90,55,80].map(w=>h('span',{class:'skel',style:'height:54px;width:'+w+'%;margin:14px 0'}))));
    try{
      const b=await askBoard(topic,ls.value);
      if(!b.steps.length){area.innerHTML='';return note(msg,b.title||'I can only explain topics about learning German.',1)}
      b.topic=topic;store.set('boards',[{id:uid(),t:Date.now(),level:ls.value,topic,board:b}].concat(store.get('boards',[])).slice(0,12));
      inp.value='';show(b,topic);
    }catch(e){
      area.innerHTML='';if(e.message==='signin')return vLehrer();
      note(msg,{daily_limit_reached:'You have used all of today’s AI messages. They renew tomorrow.',ai_not_configured:'The AI service is not set up correctly yet. Please try again later.',ai_busy:'The teacher is busy right now. Try again in a moment.'}[e.message]||'The teacher did not answer. Check your connection and try again.',1);
    }finally{sendB.classList.remove('busy')}
  }

  function show(b,topic){
    lessonOn=true;inp.placeholder='Savolingizni yozing yoki ovoz bilan ayting…';
    bub.querySelector('b').textContent='Bugungi mavzuyiz — '+(topic||b.title||'');
    let i=0,playing=false;const N=b.steps.length;const answered={};
    const gated=()=>{const st=b.steps[i];return !!(st&&st.check&&answered[i]===undefined)};
    const canvas=h('div',{class:'board'}),prog=h('div',{class:'bprog','aria-hidden':'true'}),chkBox=h('div',{class:'bcheck'}),say=h('p',{class:'lt-say'});
    const playB=h('button',{class:'lt-play','aria-label':'Tinglash',title:'Tinglash'});
    const kick=h('span',{class:'lt-kick',text:(b.title||'').slice(0,60)});
    let seqN=0;const speedR=store.get('lspeed',1);
    const qbox=h('div');
    const stop=()=>{playing=false;seqN++;clearTimeout(BTIMER);stopSpeech();wbClearMarks(canvas);playB.innerHTML=ico('play');playB.setAttribute('aria-label',T('Play'))};
    /* Playback reads the current step: the Uzbek explanation, then each German line with its words highlighted. */
    const playStep=()=>{
      const n=++seqN,alive=()=>n===seqN&&playing;
      wbPlayStep(canvas,b,i,speedR,alive,()=>{
        if(!alive())return;
        if(i>=N-1||gated())return stop();
        i++;draw();BTIMER=setTimeout(()=>{if(alive())playStep()},500);
      });
    };
    playB.onclick=()=>{if(playing)return stop();if(gated())return;if(i>=N-1)i=0;playing=true;playB.innerHTML=ico('pause');playB.setAttribute('aria-label',T('Pause'));draw();playStep()};
    function draw(){
      canvas.innerHTML='';prog.innerHTML='';
      wbDraw(canvas,b,i);
      say.textContent=b.steps[i].say||'';
      /* Step check: the learner answers before the lesson moves on. Wrong choice is struck through, the right one is shown. */
      chkBox.innerHTML='';
      const cs=b.steps[i].check;
      if(cs){
        const ans=answered[i],done=ans!==undefined;
        chkBox.append(h('div',{class:'card bq',style:'margin-top:12px'},
          h('div',{class:'k',text:'Tekshiruv'}),
          h('p',{style:'font-weight:600',text:cs.prompt}),
          h('div',{class:'row',style:'flex-wrap:wrap;gap:8px'},...cs.options.map((o,k)=>{
            const style=done&&k!==cs.correct&&k===ans?'text-decoration:line-through;opacity:.7':'';
            return h('button',{class:done&&k===cs.correct?'b':'b alt',style,...(done?{disabled:''}:{}),text:o,onclick:()=>{if(answered[i]!==undefined)return;answered[i]=k;draw()}});
          })),
          done?h('div',{class:'res '+(ans===cs.correct?'good':'bad'),text:ans===cs.correct?'✓ To‘g‘ri!'+(cs.explain?' '+cs.explain:''):'✗ Noto‘g‘ri. To‘g‘ri javob: '+cs.options[cs.correct]+(cs.explain?'. '+cs.explain:'')})
            :h('small',{class:'tr',text:'Keyingi qadamga o‘tish uchun javob tanlang.'})));
      }
      canvas.append(chkBox);
      b.steps.forEach((s,k)=>{prog.append(h('i',{class:k<=i?'on':''}))});
      prevB.disabled=i===0;nextB.disabled=i===N-1||gated();
      kick.textContent=(b.steps[i].heading||b.title||'').slice(0,60);
      /* Final question: one short German answer that checks the whole lesson. */
      qbox.innerHTML='';
      if(i===N-1&&b.question&&b.question.prompt){
        const [ai,aw]=fld('Your answer in German',''),res=h('div',{class:'res','aria-live':'polite'}),nq=x=>norm(x).replace(/[„“"'‘’]/g,'');
        const chk=()=>{const v=ai.value.trim();if(!v)return;const ok=(b.question.answers||[]).some(a=>nq(a)===nq(v));lpRecord(b.topic||b.title,ok);
          res.className='res '+(ok?'good':'bad');res.textContent=T(ok?'Correct!':'Not quite.')+' '+(ok?'':T('Expected:')+' '+((b.question.answers||[])[0]||'')+'. ')+(b.question.explain||'')};
        ai.addEventListener('keydown',e=>{if(e.key==='Enter')chk()});
        qbox.append(h('div',{class:'card bq'},h('div',{class:'k',text:'Check yourself'}),h('p',{style:'font-weight:600',text:b.question.prompt}),aw,h('div',{class:'row'},h('button',{class:'b',text:'Check',onclick:chk})),res));
      }
    }

    /* Follow-up questions use the same bottom bar. The last exchange is shown under the board. */
    const fuLog=h('div',{class:'fulog','aria-live':'polite'}),fuHist=[];
    async function fuSend(q){
      q=(q||'').trim();if(q.length<2||goBusy())return;
      inp.value='';fuHist.push({r:'me',x:q});
      fuLog.innerHTML='';fuLog.append(h('div',{class:'msg me'},tn(q)));
      sendB.classList.add('busy');msg.className='res lt-msg';msg.textContent='';
      try{const a=await askFollow(b,ls.value,q,fuHist.slice(0,-1));fuHist.push({r:'bot',x:a});fuLog.append(h('div',{class:'msg bot'},tn(a)))}
      catch(e){fuHist.pop();fuLog.innerHTML='';inp.value=q;
        if(e.message==='signin')return note(msg,'Sign in to ask questions.',1);
        note(msg,{daily_limit_reached:'You have used all of today’s AI messages. They renew tomorrow.',ai_busy:'The teacher is busy right now. Try again in a moment.'}[e.message]||'The teacher did not answer. Check your connection and try again.',1)}
      finally{sendB.classList.remove('busy')}
    }
    ask=fuSend;

    prevB.onclick=()=>{stop();i=Math.max(0,i-1);draw()};
    nextB.onclick=()=>{if(gated())return;stop();i=Math.min(N-1,i+1);draw()};
    area.innerHTML='';
    area.append(h('div',{class:'board-frame'},
      h('div',{class:'lt-bh'},kick,prog,playB),
      h('div',{class:'lt-say-wrap'},say),
      canvas),
      qbox,fuLog);
    stop();draw();
    if(area.scrollIntoView)area.scrollIntoView({behavior:'smooth',block:'start'});
  }

  /* ----- empty board: quick topics, nothing else ----- */
  function empty(){
    area.innerHTML='';
    area.append(h('div',{class:'board-frame lt-empty'},
      h('div',{class:'lt-bh'},h('span',{class:'lt-kick',text:'Taxta'})),
      h('h2',{text:'Qaysi mavzuni o‘rganamiz?'}),
      h('p',{class:'tr',text:'Mavzuni pastdagi maydonga yozing yoki quyidagilardan birini tanlang.'}),
      h('div',{class:'chips'},...topicsFor(ls.value).map(t=>h('button',{class:'chip2',text:(lpAll().topics[t]?'✓ ':'')+t,onclick:()=>{inp.value=t;start(t)}})))));
  }
  empty();

  const last=saved.length?h('div',{class:'lt-last'},h('button',{class:'linkb',text:'Oxirgi darsni ochish: '+(saved[0].board.title||saved[0].topic||''),onclick:()=>{show(saved[0].board,saved[0].topic);scrollTo(0,0)}})):null;

  put(root,lTabs('board'),head,
    h('div',{class:'lt-stage'},teacher,area),
    bar,msg,last);
}

/* ---------- AI Sprecher ----------
   Speaking practice with the browser's own speech recognition (Chrome, Edge, Safari). What is measured is real:
   the recognised words, and for "repeat the phrase" how many of the expected words were heard. There is no
   pronunciation scoring, because no speech-analysis service is connected. Attempts are kept in 'dl_spkh'. */
const SPK={
 phr:{A1:[['Ich heiße Anna.','Mening ismim Anna.'],['Wie geht es dir?','Ahvoling qalay?'],['Ich komme aus Usbekistan.','Men O‘zbekistondanman.'],['Ich lerne Deutsch.','Men nemis tilini o‘rganaman.'],['Können Sie mir helfen?','Menga yordam bera olasizmi?']],
  A2:[['Ich habe gestern einen Film gesehen.','Men kecha film ko‘rdim.'],['Kannst du mir bitte helfen?','Menga yordam bera olasanmi?'],['Ich möchte einen Tisch reservieren.','Men stol band qilmoqchiman.'],['Wie komme ich zum Bahnhof?','Vokzalga qanday boraman?'],['Am Wochenende besuche ich meine Eltern.','Dam olish kunlari ota-onamnikiga boraman.']],
  B1:[['Ich interessiere mich für deutsche Kultur.','Men nemis madaniyatiga qiziqaman.'],['Könnten Sie das bitte wiederholen?','Buni takrorlab bera olasizmi?'],['Ich bin der Meinung, dass Sport wichtig ist.','Menimcha, sport muhim.'],['Wenn ich Zeit hätte, würde ich mehr reisen.','Vaqtim bo‘lganida, ko‘proq sayohat qilardim.'],['Ich habe mich um die Stelle beworben.','Men bu ish o‘rniga ariza topshirdim.']]},
 qa:{A1:[['Wie heißt du?','Isming nima?'],['Woher kommst du?','Qayerdansan?'],['Was machst du gern?','Nima qilishni yoqtirasan?'],['Wo wohnst du?','Qayerda yashaysan?']],
  A2:[['Was hast du am Wochenende gemacht?','Dam olish kunlari nima qilding?'],['Wie sieht dein Tag aus?','Kuning qanday o‘tadi?'],['Was isst du gern zum Frühstück?','Nonushtaga nima yeyishni yoqtirasan?'],['Wohin möchtest du reisen?','Qayerga sayohat qilmoqchisan?']],
  B1:[['Warum lernst du Deutsch?','Nega nemis tilini o‘rganyapsan?'],['Was würdest du in deiner Stadt verändern?','Shahringda nimani o‘zgartirgan bo‘larding?'],['Welche Vor- und Nachteile hat das Leben in der Stadt?','Shaharda yashashning qanday afzallik va kamchiliklari bor?'],['Wie verbringst du am liebsten deine Freizeit?','Bo‘sh vaqtingni qanday o‘tkazishni yoqtirasan?']]},
 topic:{A1:[['Meine Familie','Mening oilam'],['Mein Tag','Mening kunim'],['Mein Hobby','Mening hobbim']],
  A2:[['Mein letzter Urlaub','Oxirgi ta’tilim'],['Meine Wohnung','Mening uyim'],['Essen und Trinken','Ovqat va ichimliklar']],
  B1:[['Arbeit und Beruf','Ish va kasb'],['Soziale Medien','Ijtimoiy tarmoqlar'],['Gesund leben','Sog‘lom turmush']],
  B2:[['Homeoffice: Vor- und Nachteile','Uydan ishlash: afzallik va kamchiliklar'],['Umweltschutz im Alltag','Kundalik hayotda atrof-muhitni asrash'],['Lebenslanges Lernen','Umrbod o‘qish']],
  C1:[['Künstliche Intelligenz in der Bildung','Ta’limda sun’iy intellekt'],['Globalisierung und kulturelle Identität','Globallashuv va madaniy o‘zlik'],['Die Zukunft der Arbeit','Mehnatning kelajagi']]}
};
const SPK_MODES=[['phr','Everyday phrases','Listen, then repeat the phrase aloud.','gold','Listen to the phrase, press the microphone and repeat it. You will see which words were recognised.'],
  ['qa','Question and answer','Answer simple questions in German.','green','Listen to the question, press the microphone and answer in German with a full sentence.'],
  ['pic','Picture description','Describe what you see in German.','blue',''],
  ['topic','Topic-based speaking','Speak for a minute about one topic.','red','Read the topic, press the microphone and say three or four sentences about it.'],
  ['free','Free speaking','Say anything in German and read it back.','gold','Press the microphone and speak freely in German. The recognised text appears below.']];
function vSprecher(mode){
  const root=$('spk-drill')||$('sprecher');if(!root)return;root.innerHTML='';
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition,lvl0=store.get('tlevel','A1'),lvl=LV5.includes(lvl0)?lvl0:'A1';
  const items=m=>m==='free'?[['','']]:(SPK[m]&&SPK[m][lvl])||[];
  if(!mode){
    const [ls,lw]=sel2('Level',LV5.map(x=>[x,x]),lvl);ls.onchange=()=>{store.set('tlevel',ls.value);vSprecher()};lw.className='fld lv-pick';
    const hist=store.get('spkh',[]);
    put(root,h('div',{class:'ptitle row',style:'justify-content:space-between;align-items:flex-end;margin-top:0'},h('div',{},h('h1',{text:'AI Sprecher'}),h('p',{text:'Practise speaking German aloud.'})),lw),
      SR?null:h('div',{class:'card remind'},h('div',{},h('b',{text:'This browser cannot recognise speech.'}),h('div',{class:'tr',style:'margin-top:4px',text:'Open DEUTSCH KOMPASS in Chrome, Edge or Safari to use the microphone exercises. Listening to the phrases still works here.'}))),
      h('div',{class:'pcs'},...SPK_MODES.map(([id,t,d,c])=>{const n=items(id).length,soon=id==='pic';
        return h('button',{class:'pc '+c,...(soon||!n?{disabled:''}:{}),onclick:()=>vSprecher(id)},h('b',{text:t}),h('span',{text:d}),
          soon?h('span',{class:'chip soon',text:'Coming soon'}):!n?h('span',{class:'chip soon',text:'No exercises for this level yet'}):id==='free'?null:h('small',{text:n+' exercises · '+lvl}))})),
      h('div',{class:'card',style:'margin-top:16px'},h('div',{class:'k',text:'Recent attempts'}),
        ...(hist.length?hist.slice(0,5).map(a=>h('div',{class:'act'},h('span',{class:'dot t',text:a.l}),h('span',{text:a.h||'—'}),h('small',{text:(a.p===null||a.p===undefined?'':a.p+'% · ')+a.d.slice(5)}))):[h('p',{class:'tr',text:'Your spoken attempts will be listed here.'})])),
      h('p',{class:'tr',text:'Results show the words your browser recognised. Pronunciation is not scored.'}));
    return;
  }
  const M=SPK_MODES.find(x=>x[0]===mode),list=items(mode);let i=0,rec=null,state='ready';
  const card=h('div',{class:'card spk'}),res=h('div',{class:'res','aria-live':'polite'}),st=h('div',{class:'mic-st'}),after=h('div',{class:'row',style:'justify-content:center'});
  const mic=h('button',{class:'mic','aria-label':'Start recording'},ic('mic'));
  const setState=s=>{state=s;mic.className='mic'+(s==='listening'?' on':s==='working'?' busy':'');st.textContent=T(s==='listening'?'Listening… speak now':s==='working'?'Processing…':'Ready — press the microphone');mic.setAttribute('aria-label',T(s==='listening'?'Stop recording':'Start recording'))};
  function draw(){
    const it=list[i];card.innerHTML='';res.textContent='';res.className='res';after.innerHTML='';
    card.append(h('div',{class:'k'},M[1]+' · '+lvl,mode==='free'?null:h('span',{text:(i+1)+' / '+list.length})),h('p',{class:'tr',style:'margin-top:0',text:M[4]}));
    if(mode!=='free')card.append(h('div',{class:'fcw',style:'margin:18px 0 6px',text:it[0]}),h('div',{class:'tr',style:'text-align:center',text:it[1]}));
    if(mode==='phr'||mode==='qa')card.append(h('div',{class:'row',style:'justify-content:center'},h('button',{class:'b alt',text:'Listen',onclick:()=>speak(it[0],.9)}),h('button',{class:'b alt',text:'Slow',onclick:()=>speak(it[0],.6)})));
    card.append(h('div',{class:'mic-wrap'},mic,st),res,after);setState('ready');
  }
  function done(heard){
    const it=list[i];let pct=null;
    if(mode==='phr'){const a=norm(heard).split(' '),b=norm(it[0]).split(' ');pct=Math.round(b.filter(w=>a.includes(w)).length/b.length*100);
      const s=store.get('spk',{n:0,ok:0});s.n++;if(pct>=80)s.ok++;store.set('spk',s)}
    res.className='res '+(pct===null||pct>=80?'good':'bad');res.textContent=T('Heard: “'+heard+'”')+(pct===null?'':' · '+T(pct+'% of the words matched'));
    store.set('spkh',[{d:dstr(),l:lvl,m:mode,h:heard.slice(0,120),p:pct}].concat(store.get('spkh',[])).slice(0,30));
    after.innerHTML='';after.append(h('button',{class:'b alt',text:'Try again',onclick:()=>{res.textContent='';res.className='res';after.innerHTML=''}}),
      list.length>1?h('button',{class:'b',text:'Next',onclick:()=>{i=(i+1)%list.length;draw()}}):null,
      h('button',{class:'b alt',text:'Review with AI Lehrer',onclick:()=>nav('teacher',T('Check this text and explain my mistakes: ')+heard)}));
  }
  mic.onclick=()=>{
    if(state==='listening'){if(rec)rec.stop();return}
    if(!SR){res.className='res bad';res.textContent=T('Speech recognition is not available in this browser. Try Chrome or Edge.');return}
    rec=new SR();rec.lang='de-DE';rec.interimResults=false;let got=false;
    rec.onstart=()=>setState('listening');
    rec.onresult=e=>{got=true;setState('working');done(e.results[0][0].transcript)};
    rec.onerror=e=>{got=true;res.className='res bad';res.textContent=T(e.error==='not-allowed'||e.error==='service-not-allowed'?'Microphone access is blocked. Allow it in your browser’s site settings and try again.':e.error==='no-speech'?'Nothing was heard. Move closer to the microphone and try again.':'Recording failed. Please try again.')};
    rec.onend=()=>{setState('ready');if(!got){res.className='res bad';res.textContent=T('Nothing was heard. Move closer to the microphone and try again.')}};
    try{rec.start()}catch(e){setState('ready')}
  };
  put(root,h('div',{class:'row',style:'margin-top:0'},h('button',{class:'b alt',text:'← All exercises',onclick:()=>{if(rec)try{rec.abort()}catch(e){}vSprecher()}})),card);
  draw();
}

