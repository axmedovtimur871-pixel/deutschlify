/* ---------- Speech ----------
   speak(text, rate, lang, onend, opts) reads German ("de") or Uzbek ("uz") aloud.
   opts.voice picks a NeuronAI voice (the AI Sprecher partners each use one); opts.speed overrides rate.
   1. Cloud voice: the "tts" Edge Function turns the text into audio with NeuronAI and stores the file, so each
      phrase, voice and speed is generated once and afterwards served from storage. The same voice on every device.
   2. Fallback for German only: the device's own German voice, if the cloud voice is unavailable. A German text
      is never read with a non-German voice.
   Stage directions such as [laughter] are removed before anything is read aloud.
   onend(true) fires when playback finished, onend(false) when nothing could be played. */
const TTS_SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
let TTSA=null,TTS_OFF=0,TTS_N=0;
const ttsUrls=()=>{try{return JSON.parse(sessionStorage.getItem('dl_tts')||'{}')}catch(e){return {}}};
const ttsRemember=(k,u)=>{try{const m=ttsUrls(),ks=Object.keys(m);if(ks.length>300)delete m[ks[0]];m[k]=u;sessionStorage.setItem('dl_tts',JSON.stringify(m))}catch(e){}};
const DE_NAMES=/anna|katja|petra|markus|conrad|hedda|stefan|helena|viktor|yannick|martin|vicki|marlene|hans/i;
function germanVoice(){
  const vs=speechSynthesis.getVoices().filter(v=>/^de([-_]|$)/i.test(v.lang||''));
  if(!vs.length)return null;
  const score=v=>(/natural|neural|premium|enhanced|online/i.test(v.name)?8:0)+(/google/i.test(v.name)?6:0)+(/^de[-_]DE/i.test(v.lang)?3:0)+(DE_NAMES.test(v.name)?2:0)+(/compact|espeak/i.test(v.name)?-4:0);
  return vs.sort((a,b)=>score(b)-score(a))[0];
}
function deviceSpeak(text,rate,onend,onword){
  if(!('speechSynthesis' in window)){const n=document.getElementById('novoice');if(n)n.textContent=T('Your browser does not support speech output.');if(onend)onend(false);return}
  const say=()=>{
    const all=speechSynthesis.getVoices(),v=germanVoice();
    if(all.length&&!v){if(typeof toast==='function')toast('This device has no German voice. Add German in your text-to-speech settings, or open the site in Chrome.');if(onend)onend(false);return}
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);u.lang=v?v.lang.replace('_','-'):'de-DE';if(v)u.voice=v;u.rate=rate;u.pitch=1;
    if(onend){u.onend=()=>onend(true);u.onerror=()=>onend(false)}
    if(onword)u.onboundary=e=>{if(e.name==='word')onword(e.charIndex)};
    speechSynthesis.speak(u);
  };
  if(speechSynthesis.getVoices().length)return say();
  let done=false;const go=()=>{if(done)return;done=true;say()};
  speechSynthesis.addEventListener('voiceschanged',go,{once:true});setTimeout(go,1200);
}
function stopSpeech(){TTS_N++;if(TTSA)TTSA.pause();if(typeof window!=='undefined'&&'speechSynthesis' in window)speechSynthesis.cancel()}
/* Phones only let audio start inside a tap: call this from a click so the shared player is allowed to play later. */
function unlockAudio(){try{if(!TTSA&&typeof Audio!=='undefined'){TTSA=new Audio();TTSA.src=TTS_SILENT;TTSA.play().catch(()=>{})}}catch(e){}}
const clampSpeed=s=>Math.min(2,Math.max(0.5,Math.round(s*100)/100));
/* Uzbek (and any text the device cannot say): OpenAI speech through the voice edge function, played in the shared player. */
async function serverSpeak(text,speed,n,a,onend,lang='uz'){
  const tk=typeof cloud!=='undefined'?await cloud.token():null;
  if(!tk)throw new Error('signin');
  const r=await fetch(SB_URL+'/functions/v1/voice',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify({text,lang})});
  if(!r.ok)throw new Error('voice '+r.status);
  if(n!==TTS_N)return;
  const url=URL.createObjectURL(await r.blob());
  a.onended=()=>{if(n===TTS_N&&onend)onend(true)};a.onerror=()=>{if(n===TTS_N&&onend)onend(false)};
  a.playbackRate=speed;a.src=url;await a.play();
}
function speak(text,rate=1,lang='de',onend,opts){
  text=(text||'').replace(/\[[^\]]*\]/g,' ').replace(/\s+/g,' ').trim();
  if(!text){if(onend)onend(false);return}
  unlockAudio();   // must run inside the tap, before any await, or iPhone Safari blocks playback
  const o=opts||{},speed=clampSpeed(typeof o.speed==='number'?o.speed:(typeof rate==='number'?rate:1)),voice=o.voice||'';
  /* Server voice first (German and Uzbek), then the device voice for German only. */
  const local=()=>{
    const n2=TTS_N,a2=TTSA||(TTSA=new Audio());
    const fallback=()=>{if(n2!==TTS_N)return;if(lang==='de')deviceSpeak(text,speed,onend,o.onword);else if(onend)onend(false)};
    if(lang==='de'||lang==='uz')serverSpeak(text,speed,n2,a2,onend,lang).catch(fallback);else fallback();
  };
  if(typeof Audio==='undefined'||typeof fetch==='undefined'||typeof SB_URL==='undefined'||Date.now()<TTS_OFF||text.length>(lang==='uz'?500:300))return local();
  stopSpeech();const n=TTS_N;
  unlockAudio();
  const a=TTSA,key=[lang,voice,speed,text].join('|');
  (async()=>{
    try{
      let url=ttsUrls()[key];
      if(!url){
        const body={text,lang,speed};if(voice)body.voice=voice;
        const r=await fetch(SB_URL+'/functions/v1/tts',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify(body)}),d=await r.json().catch(()=>({}));
        if(!r.ok||!d.url){if(/tts_not_configured|tts_balance_empty|daily_limit_reached/.test(d.error||''))TTS_OFF=Date.now()+10*60000;throw new Error(d.error||'tts')}
        url=d.url;ttsRemember(key,url);
      }
      if(n!==TTS_N)return;
      a.onended=()=>{if(n===TTS_N&&onend)onend(true)};a.onerror=()=>{if(n===TTS_N)local()};
      a.src=url;await a.play();   // the speed is already in the audio, so the player plays it at normal rate
    }catch(e){if(n===TTS_N)local()}
  })();
}
if(typeof window!=='undefined'&&'speechSynthesis' in window)speechSynthesis.getVoices();
