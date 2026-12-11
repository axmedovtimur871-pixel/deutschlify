/* ---------- Live voice tutor (OpenAI Realtime over WebRTC) ----------
   The browser asks the realtime edge function for a short-lived token, then talks to OpenAI directly.
   The real API key never reaches the page. Works in Uzbek and German; the tutor explains in Uzbek and practises in German. */
const LIVE_STYLES=[['friendly','Do‘stona o‘qituvchi'],['strict','Qat’iy o‘qituvchi'],['friend','Suhbatdosh'],['examiner','Imtihon uslubi']];
let LIVE=null;

async function liveConnect(level,style,onEvent){
  const tk=await cloud.token();
  if(!tk)throw new Error('signin');
  const r=await fetch(SB_URL+'/functions/v1/realtime',{method:'POST',
    headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},
    body:JSON.stringify({level,style})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||('http '+r.status));
  if(!navigator.mediaDevices||!window.RTCPeerConnection)throw new Error('unsupported');
  const mic=await navigator.mediaDevices.getUserMedia({audio:true});
  const pc=new RTCPeerConnection();
  const audio=new Audio();audio.autoplay=true;audio.setAttribute('playsinline','');
  pc.ontrack=e=>{audio.srcObject=e.streams[0];audio.play().catch(()=>onEvent({type:'client.audio_blocked'}))};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='disconnected')onEvent({type:'client.disconnected'})};
  mic.getTracks().forEach(t=>pc.addTrack(t,mic));
  const dc=pc.createDataChannel('oai-events');
  dc.onopen=()=>{
    // Ask the tutor to start: greet in Uzbek, then ask the topic (the learner does not have to speak first).
    dc.send(JSON.stringify({type:'response.create',response:{instructions:'Salomlash: o‘zbekcha qisqa salom ber, bugun qanday o‘tganini so‘ra va qaysi mavzuda gaplashmoqchi ekanini so‘ra.'}}));
    onEvent({type:'client.ready'});
  };
  dc.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(e){return}onEvent(m)};
  await pc.setLocalDescription(await pc.createOffer());
  const sdp=await fetch('https://api.openai.com/v1/realtime/calls',{method:'POST',body:pc.localDescription.sdp,
    headers:{Authorization:'Bearer '+d.value,'Content-Type':'application/sdp'}});
  if(!sdp.ok)throw new Error('sdp '+sdp.status);
  await pc.setRemoteDescription({type:'answer',sdp:await sdp.text()});
  return {stop(){mic.getTracks().forEach(t=>t.stop());try{dc.close()}catch(e){}try{pc.close()}catch(e){}}};
}

function liveCard(){
  const card=document.createElement('div');card.className='card live-card';
  const status=document.createElement('p');status.className='live-status tr';status.textContent='Jonli suhbat hali boshlanmagan.';
  /* No level or style pickers: the level comes from the learner's profile (or the tutor finds it out in conversation). */
  const level={value:(store.get('me',null)||{}).profile?.level||'A1'};
  const style={value:'friendly'};
  const start=document.createElement('button');start.className='b';start.type='button';start.textContent='Jonli suhbatni boshlash';
  const stop=document.createElement('button');stop.className='b alt';stop.type='button';stop.textContent='To‘xtatish';stop.disabled=true;
  const log=document.createElement('div');log.className='live-log';
  const line=(who,text)=>{const p=document.createElement('p');p.className='live-'+who;const b=document.createElement('b');b.textContent=who==='you'?'Siz: ':'O‘qituvchi: ';p.append(b,document.createTextNode(text));log.append(p);log.scrollTop=log.scrollHeight};
  const logErr=(msg)=>{console.error('[live]',msg);status.textContent=msg};
  const onEvent=m=>{
    if(m.type==='client.ready')status.textContent='Ulandi. O‘qituvchi salomlashmoqda…';
    if(m.type==='client.audio_blocked')logErr('Brauzer ovozni ijro etishga ruxsat bermadi. Sahifani bosing yoki ovoz tugmasini yoqing.');
    if(m.type==='client.disconnected')logErr('Ulanish uzildi. Qayta boshlang.');
    if(m.type==='conversation.item.input_audio_transcription.completed'&&m.transcript)line('you',m.transcript);
    if(m.type==='conversation.item.input_audio_transcription.failed')logErr('Ovozingiz matnga aylanmadi. Yana gapiring, aniqroq va sekinroq.');
    if(m.type==='response.output_audio_transcript.done'&&m.transcript)line('ai',m.transcript);
    if(m.type==='response.done'&&m.response&&m.response.status==='failed')logErr('O‘qituvchi javob bera olmadi: '+((m.response.status_details&&m.response.status_details.error&&m.response.status_details.error.message)||'noma’lum xato'));
    if(m.type==='error'){console.error('[live]',m.error);status.textContent='Xatolik: '+((m.error&&m.error.message)||'noma’lum')}
  };
  start.onclick=async()=>{
    start.disabled=true;status.textContent='Ulanmoqda…';
    try{
      LIVE=await liveConnect(level.value,style.value,onEvent);
      status.textContent='Ulandi. Gapiring — o‘qituvchi javob beradi.';
      stop.disabled=false;
    }catch(e){
      const m=String(e.message||'');
      status.textContent=m==='signin'?'Avval hisobga kiring.':m==='unsupported'?'Brauzeringiz ovozli suhbatni qo‘llamaydi.':m.indexOf('not_configured')>=0||m.indexOf('503')>=0?'Ovozli xizmat hali sozlanmagan. Administrator bilan bog‘laning.':'Ulanib bo‘lmadi. Mikrofon ruxsatini va internetni tekshiring.';
      start.disabled=false;
    }
  };
  stop.onclick=()=>{if(LIVE){LIVE.stop();LIVE=null}status.textContent='Suhbat tugadi.';stop.disabled=true;start.disabled=false};
  const row=document.createElement('div');row.className='live-row';row.append(start,stop);
  card.append(document.createElement('h3'),status,row,log);
  card.querySelector('h3').textContent='Jonli ovozli suhbat';
  return card;
}

/* Puts the live card at the top of the AI Sprecher and AI Lehrer pages, again whenever those pages are redrawn. */
function liveWatch(){
  if(typeof MutationObserver==='undefined'||typeof requestAnimationFrame==='undefined'||!document.body)return;
  const attach=()=>{
    /* AI Sprecher gets its live card inside the hero panel (talkHero), so only AI Lehrer gets it on top. */
    ['lehrer'].forEach(id=>{
      const root=document.getElementById(id);
      if(root&&!root.querySelector(':scope > .live-card'))root.prepend(liveCard());
    });
  };
  let scheduled=false;
  const obs=new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;attach()})});
  obs.observe(document.body,{childList:true,subtree:true});
  attach();
}

try{liveWatch()}catch(e){}
