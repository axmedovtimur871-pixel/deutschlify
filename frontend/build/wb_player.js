/* Audio-Player für Originalaufnahmen. Nutzt das native <audio>-Element, keine Sprachausgabe.
   Ohne Dateiangabe (src) wird nichts geladen: nur ein Hinweis. */
function wbFmtTime(sec){
  if(!isFinite(sec)||sec<0)return '0:00';
  const m=Math.floor(sec/60),s=Math.floor(sec%60);return m+':'+(s<10?'0':'')+s;
}
function wbPlayer(opts){
  const src=opts&&opts.src?opts.src:null;
  const note=(opts&&opts.note)||'Die Aufnahme ist noch nicht verfügbar. Lesen Sie den Text unten.';
  const title=(opts&&opts.title)||'Audio';
  const wrap=h('div',{class:'wb-player'+(src?'':' is-off'),role:'group','aria-label':title});
  if(!src){
    wrap.append(h('div',{class:'wb-pl-msg',role:'status'},h('b',{text:'Keine Aufnahme'}),h('span',{text:note})));
    return wrap;
  }
  const audio=h('audio',{preload:'metadata',src:src});
  const status=h('p',{class:'wb-pl-status',role:'status','aria-live':'polite'});
  const playBtn=h('button',{class:'wb-pl-btn',type:'button','aria-label':'Abspielen'},'▶');
  const replayBtn=h('button',{class:'wb-pl-btn ghost',type:'button','aria-label':'Von vorn abspielen'},'↺');
  const range=h('input',{class:'wb-pl-range',type:'range',min:'0',max:'1000',step:'1',value:'0','aria-label':'Fortschritt','aria-valuemin':'0','aria-valuemax':'100'});
  const time=h('span',{class:'wb-pl-time'},'0:00 / 0:00');
  const setPlayLabel=()=>{const p=!audio.paused&&!audio.ended;playBtn.textContent=p?'❚❚':'▶';playBtn.setAttribute('aria-label',p?'Pause':'Abspielen')};
  const fail=(msg)=>{status.className='wb-pl-status bad';status.textContent=msg;setPlayLabel()};
  playBtn.onclick=()=>{
    if(!audio.paused&&!audio.ended){audio.pause();setPlayLabel();status.textContent='';return}
    status.className='wb-pl-status';status.textContent='Lädt…';
    const p=audio.play();
    if(p&&typeof p.then==='function')p.then(()=>{status.textContent='';setPlayLabel()},()=>fail('Die Wiedergabe ist auf diesem Gerät nicht möglich. Tippen Sie erneut auf ▶.'));
  };
  replayBtn.onclick=()=>{
    audio.currentTime=0;
    const p=audio.play();
    status.className='wb-pl-status';status.textContent='';
    if(p&&typeof p.then==='function')p.then(()=>setPlayLabel(),()=>fail('Die Wiedergabe ist auf diesem Gerät nicht möglich.'));
  };
  range.oninput=()=>{if(isFinite(audio.duration)&&audio.duration>0)audio.currentTime=(Number(range.value)/1000)*audio.duration};
  audio.addEventListener('timeupdate',()=>{
    const d=audio.duration;
    if(isFinite(d)&&d>0){range.value=String(Math.round(audio.currentTime/d*1000));range.setAttribute('aria-valuenow',String(Math.round(audio.currentTime/d*100)))}
    time.textContent=wbFmtTime(audio.currentTime)+' / '+wbFmtTime(d);
  });
  audio.addEventListener('loadedmetadata',()=>{time.textContent='0:00 / '+wbFmtTime(audio.duration);status.textContent=''});
  audio.addEventListener('play',setPlayLabel);
  audio.addEventListener('pause',setPlayLabel);
  audio.addEventListener('ended',()=>{setPlayLabel();status.className='wb-pl-status good';status.textContent='Fertig. Mit ↺ von vorn abspielen.'});
  audio.addEventListener('waiting',()=>{status.className='wb-pl-status';status.textContent='Lädt…'});
  audio.addEventListener('error',()=>fail('Die Aufnahme konnte nicht geladen werden. Lesen Sie den Text unten.'));
  wrap.append(h('div',{class:'wb-pl-row'},playBtn,replayBtn,range,time),status,audio);
  return wrap;
}
