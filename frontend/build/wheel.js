/* ---------- Lucky Wheel: discount wheel shown after the learning map ----------
   The server decides the discount (wheel_spin): once per assessment, once per account, and a coupon is stored.
   The browser only animates the wheel to the segment that matches the server's answer. Refreshing the page
   shows the stored coupon, it never spins again. Odds shown on screen are the real odds in the active campaign. */
const WH_SEGMENTS=[50,50,50,50,50,50,50,50,60,100];
const WH_ODDS={50:'89%',60:'10%',100:'1%'};
const WH_MSG={
  50:{title:'Tabriklaymiz! Siz uchun maxsus 50% chegirma!',tone:'gold'},
  60:{title:'Vau! Omadingiz keldi! Siz 60% chegirmani qo‘lga kiritdingiz!',tone:'violet'},
  100:{title:'AJOYIB! SIZNING CHEGIRMANGIZ 100%!',tone:'gold'}
};

async function wheelRpc(name,body){
  let tk=null;try{tk=cloud.get()?await cloud.token():null}catch(e){}
  const r=await fetch(SB_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+(tk||SB_KEY)},body:JSON.stringify(body)});
  const t=await r.text();
  let d=null;try{d=t?JSON.parse(t):null}catch(e){}
  if(!r.ok){const m=(d&&(d.message||d.hint))||('rpc '+r.status);throw new Error(m)}
  return d;
}
function whErr(e){
  const m=String((e&&e.message)||'');
  if(m.indexOf('assessment_not_completed')>=0)return 'Avval shaxsiy xaritangizni tayyorlang.';
  if(m.indexOf('wheel_not_configured')>=0)return 'G‘ildirak hozir sozlanmagan. Keyinroq urinib ko‘ring.';
  if(m.indexOf('not_found')>=0)return 'Natija topilmadi. Assessmentni qaytadan oching.';
  return 'Ulanishda xatolik. Qayta urinib ko‘ring.';
}
function whSegmentCenter(i){return i*36+18}
/* Rotation (degrees) that puts a segment with the wanted value under the pointer at the top. */
function whTargetRotation(value,turns){
  const idx=WH_SEGMENTS.map((v,i)=>v===value?i:-1).filter(i=>i>=0);
  const pick=idx[Math.floor(Math.random()*idx.length)];
  const base=(360-whSegmentCenter(pick))%360;
  return {rot:turns*360+base,seg:pick};
}
function whWheelSvg(){
  const n=WH_SEGMENTS.length,cx=200,cy=200,r=186;
  const cols=['#2E4FD1','#3B5BDB','#5B3FD0','#7C5CE0','#2E4FD1','#3B5BDB','#5B3FD0','#7C5CE0','#D4A84B','#F2D27A'];
  let s='';
  for(let i=0;i<n;i++){
    const a0=(i*360/n-90)*Math.PI/180,a1=((i+1)*360/n-90)*Math.PI/180;
    const x0=cx+r*Math.cos(a0),y0=cy+r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy+r*Math.sin(a1);
    s+='<path d="M'+cx+','+cy+' L'+x0.toFixed(2)+','+y0.toFixed(2)+' A'+r+','+r+' 0 0 1 '+x1.toFixed(2)+','+y1.toFixed(2)+' Z" fill="url(#whg'+(i%4)+')" stroke="rgba(255,255,255,.18)" stroke-width="1.5"/>';
    const am=((i+0.5)*360/n-90)*Math.PI/180,tr=r*0.68;
    const tx=cx+tr*Math.cos(am),ty=cy+tr*Math.sin(am);
    s+='<text x="'+tx.toFixed(1)+'" y="'+ty.toFixed(1)+'" transform="rotate('+((i+0.5)*360/n)+' '+tx.toFixed(1)+' '+ty.toFixed(1)+')" text-anchor="middle" dominant-baseline="middle" class="wh-seg'+(WH_SEGMENTS[i]===100?' gold':'')+'">'+WH_SEGMENTS[i]+'%</text>';
  }
  const ring='<circle cx="200" cy="200" r="194" fill="none" stroke="url(#whring)" stroke-width="10"/>'+
    '<circle cx="200" cy="200" r="30" fill="url(#whhub)" stroke="#F2D27A" stroke-width="2"/>';
  const defs='<defs>'+
    '<linearGradient id="whg0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4C6EF5"/><stop offset="1" stop-color="#1B2E7A"/></linearGradient>'+
    '<linearGradient id="whg1" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#5B3FD0"/><stop offset="1" stop-color="#22175C"/></linearGradient>'+
    '<linearGradient id="whg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B5BDB"/><stop offset="1" stop-color="#14215C"/></linearGradient>'+
    '<linearGradient id="whg3" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7C5CE0"/><stop offset="1" stop-color="#2A1B6E"/></linearGradient>'+
    '<linearGradient id="whring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2D27A"/><stop offset=".5" stop-color="#B8893A"/><stop offset="1" stop-color="#F2D27A"/></linearGradient>'+
    '<radialGradient id="whhub" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#1B2E7A"/><stop offset="1" stop-color="#0E1630"/></radialGradient>'+
    '</defs>';
  return '<svg viewBox="0 0 400 400" class="wh-svg" aria-hidden="true">'+defs+
    '<circle cx="200" cy="200" r="196" fill="rgba(124,149,255,.08)"/>'+
    '<g class="wh-rot">'+s+ring+'</g>'+
    '<text x="200" y="200" text-anchor="middle" dominant-baseline="middle" class="wh-hub-t">DK</text></svg>';
}

/* Quiet tick sound for each segment the pointer passes. Created on a tap, so browsers allow it. */
let WH_AC=null;
function whTick(){
  try{
    WH_AC=WH_AC||new (window.AudioContext||window.webkitAudioContext)();
    const o=WH_AC.createOscillator(),g=WH_AC.createGain();
    o.type='triangle';o.frequency.value=1400;
    g.gain.setValueAtTime(0.05,WH_AC.currentTime);g.gain.exponentialRampToValueAtTime(0.0001,WH_AC.currentTime+0.05);
    o.connect(g);g.connect(WH_AC.destination);o.start();o.stop(WH_AC.currentTime+0.06);
  }catch(e){}
}
function whConfetti(host){
  const cv=document.createElement('canvas');cv.className='wh-confetti';host.appendChild(cv);
  const ctx=cv.getContext('2d');
  const W=cv.width=host.clientWidth||360,H=cv.height=host.clientHeight||640;
  const cols=['#F2D27A','#7C95FF','#5B3FD0','#C5D2FF','#B8893A'];
  const P=Array.from({length:140},()=>({x:Math.random()*W,y:-20-Math.random()*H*0.4,vx:(Math.random()-0.5)*3,vy:2+Math.random()*3,s:4+Math.random()*5,r:Math.random()*6,c:cols[Math.floor(Math.random()*cols.length)]}));
  const t0=performance.now();
  (function f(t){
    ctx.clearRect(0,0,W,H);
    P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.04;p.r+=0.15;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);ctx.restore()});
    if(t-t0<3200)requestAnimationFrame(f);else cv.remove();
  })(t0);
}

/* Stage: intro → wheel → result. */
function wheelIntro(){
  AS.view='wheel';
  asProgress(100);asBar('');
  const st=asStage(
    '<p class="as-kicker">Sizning shaxsiy yo‘l xaritangiz tayyor</p>'+
    '<h2 class="as-h">Sizning nemis tili bo‘yicha shaxsiy yo‘lingiz tayyor!</h2>'+
    '<p class="as-lead">Endi esa siz uchun yana bir kichik sovg‘amiz bor.</p>'+
    '<p class="as-lead">Deutsch Kompass bilan sayohatingizni yanada qulay boshlash uchun maxsus chegirmangizni aniqlang!</p>'+
    '<button type="button" class="as-cta" data-as="spinpage">Chegirmamni aniqlash</button>'+
    '<button type="button" class="as-alt" data-as="back">Xaritaga qaytish</button>');
  st.querySelector('[data-as="spinpage"]').onclick=wheelStage;
  st.querySelector('[data-as="back"]').onclick=()=>{if(AS.result)asResult(AS.result)};
}
async function wheelStage(){
  AS.view='wheel';
  let cur=null;
  try{cur=await wheelRpc('wheel_get',{p_assessment:AS.id,p_token:AS.token})}catch(e){cur=null}
  if(cur&&cur.spin_id){return wheelShow(cur,true)}
  const st=asStage(
    '<p class="as-kicker">Omad g‘ildiragi</p>'+
    '<h2 class="as-h">Omadingizni sinab ko‘ring</h2>'+
    '<div class="wh-wrap"><div class="wh-ptr" aria-hidden="true"></div><div class="wh-wheel">'+whWheelSvg()+'</div></div>'+
    '<button type="button" class="as-cta wh-go" data-as="spin">OMADIMNI SINAB KO‘RAMAN</button>'+
    '<div class="wh-odds"><b>Ehtimollar:</b> 50% — 89% · 60% — 10% · 100% — 1%</div>'+
    '<p class="as-lead as-sm">Har bir assessment uchun bitta aylantirish. Natija serverda aniqlanadi va qayta aylantirib bo‘lmaydi.</p>');
  const btn=st.querySelector('[data-as="spin"]');
  btn.onclick=()=>wheelSpin(st,btn);
}
async function wheelSpin(st,btn){
  if(btn.disabled)return;
  btn.disabled=true;btn.textContent='Aylanmoqda…';
  whTick();
  let res=null;
  try{res=await wheelRpc('wheel_spin',{p_assessment:AS.id,p_token:AS.token})}
  catch(e){btn.disabled=false;btn.textContent='OMADIMNI SINAB KO‘RAMAN';const p=document.createElement('p');p.className='as-warn';p.textContent=whErr(e);st.querySelector('.as-in').appendChild(p);return}
  const wheel=st.querySelector('.wh-rot');
  const tgt=whTargetRotation(res.discount_pct,6);
  const ease='cubic-bezier(.08,.62,.12,1)';
  wheel.style.transition='transform 6.2s '+ease;
  wheel.style.transform='rotate('+tgt.rot+'deg)';
  // Tick per segment while the wheel turns.
  const t0=performance.now();let last=-1;
  (function tick(t){
    const elapsed=t-t0;if(elapsed>6300)return;
    const p=1-Math.pow(1-Math.min(1,elapsed/6200),3);
    const ang=tgt.rot*p;
    const seg=Math.floor(((ang%360)+360)%360/36);
    if(seg!==last){last=seg;whTick()}
    requestAnimationFrame(tick);
  })(t0);
  setTimeout(()=>wheelShow(res,false),6400);
}

/* Result: winning message, coupon, validity and conditions, real price comparison, recommended plan. */
async function wheelShow(res,fromStore){
  AS.view='wheel';
  const d=Number(res.discount_pct),c=res.coupon||{};
  const msg=WH_MSG[d]||WH_MSG[50];
  const until=c.valid_until?new Date(c.valid_until).toLocaleDateString('uz-UZ',{day:'2-digit',month:'2-digit',year:'numeric'}):'—';
  let plans=[];
  try{
    const r=await fetch(SB_URL+'/rest/v1/subscription_plans?is_active=eq.true&select=id,code,name,duration_days,price_uzs,original_price_uzs,features,is_recommended&order=sort_order.asc',{headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}});
    if(r.ok)plans=await r.json();
  }catch(e){}
  const pick=whRecommend(plans,AS.result||{});
  const priceRow=p=>{
    const newP=Math.floor(p.price_uzs*(100-d)/100);
    return '<div class="wh-plan'+(p.id===pick.id?' rec':'')+'"><div><b>'+asEsc(p.name)+'</b><small>'+p.duration_days+' kun</small></div>'+
      '<div class="wh-prices"><s>'+Number(p.price_uzs).toLocaleString('uz-UZ')+' UZS</s><b>'+Number(newP).toLocaleString('uz-UZ')+' UZS</b></div>'+
      (p.id===pick.id?'<span class="wh-rec-tag">Sizga mos</span>':'')+'</div>';
  };
  const feats=(pick.features&&Array.isArray(pick.features)?pick.features:[]).slice(0,5).map(f=>'<li>'+asEsc(typeof f==='string'?f:(f.title||f.name||''))+'</li>').join('');
  const st=asStage(
    '<div class="wh-win tone-'+msg.tone+'"><p class="as-kicker">'+(fromStore?'Sizning chegirmangiz':'Natija')+'</p>'+
    '<h2 class="as-h wh-title">'+asEsc(msg.title)+'</h2>'+
    '<div class="wh-big">'+d+'<span>%</span></div>'+
    '<div class="wh-code"><small>Kupon kodi</small><b>'+asEsc(c.code||'—')+'</b><button type="button" class="as-link" data-as="copy">Nusxalash</button></div>'+
    '<div class="as-facts"><div><small>Amal qilish muddati</small><b>'+until+' gacha (7 kun)</b></div>'+
    '<div><small>Shartlar</small><b>Bir marta, istalgan tarif uchun. Premium to‘lovda avtomatik qo‘llanadi.</b></div></div>'+
    (c.status==='pending_review'?'<p class="as-warn">100% kupon administrator tasdiqlagandan keyin faollashadi. Holatini “To‘lov holati” bo‘limida ko‘rasiz.</p>':'')+
    '<h3 class="as-sec">Siz uchun tarif</h3>'+
    '<p class="as-lead">'+asEsc(whWhy(AS.answers||{},pick))+'</p>'+
    (feats?'<ul class="wh-feats">'+feats+'</ul>':'')+
    (plans.length?'<div class="wh-plans">'+plans.map(priceRow).join('')+'</div><p class="as-lead as-sm">Eski narx chizilgan, yangi narx chegirma bilan. Narxlar tarif sahifasidagi bilan bir xil.</p>':'')+
    '<button type="button" class="as-cta" data-as="apply">Chegirmamni qo‘llash</button>'+
    '<button type="button" class="as-alt" data-as="home">Keyinroq</button></div>');
  if(d>=50)whConfetti(st.parentElement||st);
  st.querySelector('[data-as="copy"]').onclick=()=>{try{navigator.clipboard.writeText(c.code||'')}catch(e){}};
  st.querySelector('[data-as="apply"]').onclick=()=>{
    try{localStorage.setItem('dk_coupon',c.code||'')}catch(e){}
    asClose();nav('premium');
  };
  st.querySelector('[data-as="home"]').onclick=()=>{asClose();nav('home')};
}
function whRecommend(plans,r){
  if(!plans.length)return {};
  const mins=parseInt((AS.answers&&AS.answers.minutes)||'15',10);
  const tgt=(r&&r.tgt)||'A2';
  const serious=mins>=30||['B2','C1','C2'].includes(tgt);
  const rec=plans.find(p=>p.is_recommended);
  if(rec&&serious)return rec;
  const sorted=plans.slice().sort((a,b)=>a.duration_days-b.duration_days);
  return serious?sorted[sorted.length-1]:sorted[0];
}
function whWhy(a,p){
  const mins=parseInt(a.minutes||'15',10);
  const goal={study:'Germaniyada o‘qish',work:'Germaniyada ishlash',ausbildung:'Ausbildung',goethe:'Goethe imtihoni',telc:'TELC imtihoni',travel:'sayohat',personal:'shaxsiy rivojlanish',other:'maqsadingiz'}[a.goal]||'maqsadingiz';
  return 'Siz kuniga '+mins+' daqiqa ajratishingizni va '+goal+' maqsadini tanladingiz. '+(p.name?'“'+p.name+'” tarifi shu rejaga mos keladi.':'');
}
