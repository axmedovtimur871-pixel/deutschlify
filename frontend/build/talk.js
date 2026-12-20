/* ---------- AI Sprecher: conversation partners ----------
   Four personalities share one speaking engine. A personality is configuration only: its instructions on the
   server (PERSONA_GUIDE in supabase/functions/ai), its NeuronAI voice and its speaking speed.
   One turn: the learner speaks (or types) → the server answers in German with corrections → the answer is
   spoken (cloud voice, device voice as fallback) → with "Listen after reply" on, the microphone opens again. */
const PERSONAS=[
  {id:'strict',name:'QATTIQQO‘L',sub:'Strict',color:'red',voice:'lena',speed:1,
   tone:'Sie-form · precise',desc:'A demanding examiner. Short, exact corrections and no small talk.',
   traits:['Precise','Demanding','Sie-form'],hint:'Start with a full German sentence, for example “Ich heiße …”.'},
  {id:'romantic',name:'ROMANTIK',sub:'Romantic',color:'gold',voice:'lena',speed:0.9,
   tone:'Warm du-form · expressive',desc:'Gentle and poetic. Talks about feelings, dreams and beautiful moments.',
   traits:['Warm','Poetic','Patient'],hint:'Tell me something that moved you recently, in German.'},
  {id:'funny',name:'HAZILKASH',sub:'Funny',color:'blue',voice:'jonas',speed:1.05,
   tone:'Playful du-form · light',desc:'Witty and relaxed. Laughs with you about mistakes, never at you.',
   traits:['Playful','Witty','Relaxed'],hint:'Say “Hallo!” and tell me one thing about your day.'},
  {id:'friendly',name:'DO‘STONA',sub:'Friendly',color:'green',voice:'jonas',speed:0.95,
   tone:'Supportive du-form · everyday',desc:'A friendly partner for daily life. Asks about your day and celebrates progress.',
   traits:['Supportive','Curious','Encouraging'],hint:'Say “Hallo!” and tell me how your day is going.'}
];
const PERSONA=id=>PERSONAS.find(p=>p.id===id)||null;
const TALK_ERR={signin:'Sign in to talk with your partner.',daily_limit_reached:'Today’s message limit is used up. It resets tomorrow.',
  ai_busy:'The AI is busy right now. Try again in a moment.',ai_not_configured:'The AI teacher is not available right now.'};
const tn=s=>document.createTextNode(s==null?'':String(s));
const talkAll=()=>store.get('talks',{});
const talkSave=(id,msgs)=>{const a=talkAll();a[id]=msgs.slice(-40);store.set('talks',a)};
/* Only one conversation may speak or listen at a time. Leaving a view bumps the generation, so late replies are dropped. */
let TALK_GEN=0,TALK_REC=null;
function talkLeave(){TALK_GEN++;if(TALK_REC){try{TALK_REC.abort()}catch(e){}TALK_REC=null}stopSpeech()}
function talkSpeak(P,text,onend){speak(text,P.speed,'de',onend,{voice:P.voice})}

function talkBubble(P,m){
  if(m.r==='me')return h('div',{class:'msg me'},tn(m.x));
  const kids=[h('div',{class:'tde'},tn(m.de))];
  if(m.corr&&m.corr.length)kids.push(h('div',{class:'tcorr'},...m.corr.map(c=>h('div',{class:'tc'},
    h('s',{},tn(c.wrong)),h('span',{},tn(' → ')),h('b',{},tn(c.right)),h('small',{},tn(c.why_uz))))));
  if(m.uz)kids.push(h('div',{class:'tuz'},h('small',{},tn(T('In Uzbek'))),h('div',{},tn(m.uz))));
  if(m.tip)kids.push(h('div',{class:'ttip'},tn(m.tip)));
  kids.push(h('button',{class:'tplay',onclick:()=>talkSpeak(P,m.de)},tn('▶ '+T('Listen'))));
  return h('div',{class:'msg bot tbot'},...kids);
}

/* Entry screen: one hero panel and one clear action. Persona picker and exercises are one tap away. */
function talkHero(){
  return h('div',{class:'talk-hero'},
    h('span',{class:'talk-hero-art fart fart-sprecher','aria-hidden':'true'}),
    h('h1',{text:'AI Sprecher'}),
    h('p',{class:'tr talk-hero-lead',text:'Nemischa gapiring. AI sizning darajangizni suhbatdan o‘zi aniqlaydi, mavzuni ham siz tanlamaysiz.'}),
    h('button',{class:'b talk-hero-cta',text:'Suhbatni boshlash',onclick:()=>{store.set('persona',store.get('persona',null)||'friendly');vSpeak('talk')}}),
    h('button',{class:'talk-hero-alt',text:'Suhbatdosh tanlash',onclick:()=>vSpeak('talk',null,true)}),
    h('div',{class:'talk-hero-live'},liveCard()));
}

function vSpeak(tab,pid,pick){
  const root=$('sprecher');if(!root)return;
  talkLeave();
  if(pid)store.set('persona',pid);
  const t=tab||store.get('sptab','talk');store.set('sptab',t);
  root.innerHTML='';
  const P=PERSONA(store.get('persona',null));
  if(t==='drill'||P||pick){
    root.append(h('div',{class:'segc'+(t==='drill'?' r':''),role:'tablist',style:'max-width:340px;margin-bottom:18px'},
      h('button',{class:t==='talk'?'on':'',role:'tab',text:'Talk',onclick:()=>vSpeak('talk')}),
      h('button',{class:t==='drill'?'on':'',role:'tab',text:'Exercises',onclick:()=>vSpeak('drill')})));
  }
  if(t==='drill'){root.append(h('div',{id:'spk-drill'}));vSprecher();return}
  if(P&&!pick){root.append(talkView(P));return}
  root.append(pick?talkPicker():talkHero());
}

function talkPicker(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition,all=talkAll();
  return h('div',{class:'talk-pick'},
    h('div',{class:'ptitle',style:'margin-top:0'},h('h1',{text:'AI Sprecher'}),
      h('p',{text:'Choose a partner, then talk German out loud. Each partner speaks and corrects in a different way.'})),
    SR?null:h('div',{class:'card remind'},h('div',{},h('b',{text:'Voice needs Chrome, Edge or Safari.'}),
      h('div',{class:'tr',style:'margin-top:4px',text:'You can still type with every partner.'}))),
    h('div',{class:'pers-grid'},...PERSONAS.map(p=>{const n=(all[p.id]||[]).length;
      return h('button',{class:'pers c-'+p.color,onclick:()=>vSpeak('talk',p.id)},
        h('span',{class:'pers-orb'},h('b',{text:p.name.charAt(0)})),
        h('span',{class:'pers-name',text:p.name}),
        h('span',{class:'pers-sub',text:p.sub+' · '+p.tone}),
        h('span',{class:'pers-desc',text:p.desc}),
        h('span',{class:'pers-traits'},...p.traits.map(t=>h('i',{text:t}))),
        h('span',{class:'pers-go',text:n?'Continue · '+n+' messages':'Start conversation'}))})));
}

function talkView(P){
  const G=++TALK_GEN;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const S={msgs:(talkAll()[P.id]||[]).slice(),busy:false,listening:false,left:null,
    level:LV6.includes(store.get('slevel','A1'))?store.get('slevel','A1'):'A1',
    mode:SR&&store.get('talk_mode','voice')==='voice'?'voice':'text',
    voice:store.get('talk_voice',true),auto:store.get('talk_auto',true)};
  const chat=h('div',{class:'chat talk-chat','aria-live':'polite'});
  const status=h('div',{class:'talk-status','aria-live':'polite'});
  const live=h('div',{class:'tlive','aria-live':'off'});
  const left=h('div',{class:'talk-left'});
  const mic=h('button',{class:'mic','aria-label':T('Start talking')},ic('mic'));
  const inp=h('textarea',{rows:'1','aria-label':T('Message'),placeholder:T('Write in German…')});
  const sendB=h('button',{class:'b',text:'Send',onclick:()=>send(inp.value)});
  const explainB=h('button',{class:'b alt',text:'Explain in Uzbek',onclick:()=>send('O‘zbekchada tushuntirib bering.')});

  const say=t=>{status.textContent=T(t)};
  function fail(key){
    status.innerHTML='';status.append(tn(T(TALK_ERR[key]||'Something went wrong. Please try again.')));
    if(key==='signin')status.append(' ',h('button',{class:'b alt',text:'Log in',onclick:()=>nav('login')}));
  }
  function render(){
    chat.innerHTML='';
    if(!S.msgs.length)chat.append(h('p',{class:'tr talk-hint',text:P.hint}));
    S.msgs.forEach(m=>chat.append(talkBubble(P,m)));
    chat.scrollTop=1e9;
    left.textContent=S.left!=null?T('Messages left today: ')+S.left:'';
    sendB.disabled=S.busy;explainB.disabled=S.busy||!S.msgs.some(m=>m.r==='bot');
  }

  function listen(){
    if(G!==TALK_GEN||S.busy||S.listening)return;
    if(!SR){say('Voice needs Chrome, Edge or Safari. Type your message instead.');return}
    unlockAudio();stopSpeech();
    const rec=new SR();rec.lang='de-DE';rec.interimResults=true;rec.continuous=false;
    let fin='',err='';
    rec.onstart=()=>{if(G!==TALK_GEN)return;S.listening=true;TALK_REC=rec;mic.className='mic on';mic.setAttribute('aria-label',T('Stop'));say('Listening… speak German')};
    rec.onresult=e=>{let it='';fin='';for(const r of e.results){if(r.isFinal)fin+=r[0].transcript;else it+=r[0].transcript}live.textContent=fin||it};
    rec.onerror=e=>{err=e.error||'error'};
    rec.onend=()=>{
      if(G!==TALK_GEN)return;
      S.listening=false;TALK_REC=null;mic.className='mic';mic.setAttribute('aria-label',T('Start talking'));live.textContent='';
      if(err){say(err==='not-allowed'||err==='service-not-allowed'?'Microphone access is blocked. Allow it in your browser’s site settings.':err==='no-speech'?'Nothing was heard. Try again.':'Recording failed. Please try again.');return}
      const t=fin.trim();
      if(t)send(t);else say('Nothing was heard. Try again.');
    };
    try{rec.start()}catch(e){S.listening=false;say('Recording failed. Please try again.')}
  }
  mic.onclick=()=>{if(S.listening){if(TALK_REC)try{TALK_REC.stop()}catch(e){}return}listen()};

  async function send(text){
    text=(text||'').trim();
    if(!text||S.busy||G!==TALK_GEN)return;
    S.busy=true;unlockAudio();stopSpeech();
    S.msgs.push({r:'me',x:text});talkSave(P.id,S.msgs);inp.value='';
    mic.classList.add('busy');say('Thinking…');render();
    try{
      const tk=await cloud.token();if(!tk)throw new Error('signin');
      const hist=S.msgs.slice(-16).map(m=>({role:m.r==='me'?'user':'assistant',content:m.r==='me'?m.x:m.de}));
      const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},
        body:JSON.stringify({mode:'talk',persona:P.id,level:S.level,messages:hist})});
      const d=await r.json().catch(()=>({}));
      if(G!==TALK_GEN)return;
      if(r.status===401){cloud.set(null);throw new Error('signin')}
      if(!r.ok||!d.turn)throw new Error(d.error||'api');
      const b={r:'bot',de:String(d.turn.reply_de||''),corr:Array.isArray(d.turn.corrections)?d.turn.corrections:[],
        uz:String(d.turn.uz||''),tip:String(d.turn.tip_uz||'')};
      S.msgs.push(b);talkSave(P.id,S.msgs);S.left=d.remaining;S.busy=false;
      mic.classList.remove('busy');render();
      if(S.voice){say('Speaking…');talkSpeak(P,b.de,ok=>{if(G!==TALK_GEN)return;if(ok&&S.auto&&S.mode==='voice')listen();else say('Ready')})}
      else if(S.auto&&S.mode==='voice')listen();
      else say('Ready');
    }catch(e){
      if(G!==TALK_GEN)return;
      S.msgs.pop();talkSave(P.id,S.msgs);inp.value=text;   // keep the words so they can be sent again
      S.busy=false;mic.classList.remove('busy');render();fail(e.message);
    }
  }
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(inp.value)}});

  function setMode(m){store.set('talk_mode',m);vSpeak('talk')}
  const seg=h('div',{class:'segc'+(S.mode==='text'?' r':''),role:'tablist',style:'max-width:240px'},
    h('button',{class:S.mode==='voice'?'on':'',role:'tab',text:'Voice',onclick:()=>{if(S.mode!=='voice')setMode('voice')},...(SR?{}:{disabled:''})}),
    h('button',{class:S.mode==='text'?'on':'',role:'tab',text:'Text',onclick:()=>{if(S.mode!=='text')setMode('text')}}));
  const tgl=(label,on,fn)=>{const b=h('button',{class:'tgl','aria-pressed':String(!!on),text:label});
    b.onclick=()=>{on=!on;b.setAttribute('aria-pressed',String(on));fn(on)};return b};
  const voiceT=tgl('Speak replies',S.voice,on=>{S.voice=on;store.set('talk_voice',on);if(!on)stopSpeech()});
  const autoT=tgl('Listen after reply',S.auto,on=>{S.auto=on;store.set('talk_auto',on)});
  const clearB=h('button',{class:'tgl',text:'Clear chat',onclick:()=>{stopSpeech();S.msgs=[];talkSave(P.id,[]);render()}});
  /* No level or topic picker: the tutor works out the learner's level from the conversation itself. */

  const head=h('div',{class:'talk-head'},
    h('button',{class:'b alt',text:'← Partners',onclick:()=>{store.set('persona',null);vSpeak('talk',null,true)}}),
    h('div',{class:'talk-who c-'+P.color},h('span',{class:'pers-orb'},h('b',{text:P.name.charAt(0)})),
      h('div',{},h('b',{text:P.name}),h('small',{text:P.tone}))));
  const bar=h('div',{class:'talk-bar'},seg,h('div',{class:'talk-tools'},voiceT,autoT,clearB));
  const voiceDock=()=>h('div',{class:'talk-dock'},mic,status,live,
    h('div',{class:'row'},explainB,h('button',{class:'b alt',text:'Type instead',onclick:()=>setMode('text')})),left);
  const textDock=()=>h('div',{class:'talk-dock'},status,
    h('div',{class:'row lin',style:'width:100%'},inp,sendB),
    h('div',{class:'row'},explainB,SR?h('button',{class:'b alt',text:'Speak instead',onclick:()=>setMode('voice')}):null),left);
  render();
  return h('div',{class:'talk'},head,bar,chat,S.mode==='voice'?voiceDock():textDock());
}
