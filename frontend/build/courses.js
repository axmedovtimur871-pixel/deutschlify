/* ---------- Darslar: level locking ----------
   Which levels are open is stored in public.course_levels (is_unlocked). Everyone can read it; only an admin can
   change it (RLS). The defaults below are used when the database cannot be reached: only A1 is open. */
const LEVEL_LOCKED_MSG={de:'Dieser Lernbereich ist noch nicht freigeschaltet.',uz:'Bu o‘quv bosqichi hozircha ochilmagan. Avval A1 darajasini yakunlang!'};
const LEVEL_DEFAULT={A1:true,A2:false,B1:false,B2:false,C1:false};
const LEVEL_PASS={A1:70,A2:70,B1:70,B2:70,C1:70};
let LEVEL_OPEN=Object.assign({},LEVEL_DEFAULT);
const LOCK_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const levelOpen=code=>!!LEVEL_OPEN[code];

async function loadLevelLocks(){
  try{
    const r=await fetch(SB_URL+'/rest/v1/course_levels?select=code,is_unlocked,pass_percent',{headers:{apikey:SB_KEY}});
    if(!r.ok)return;
    const rows=await r.json();
    if(!Array.isArray(rows)||!rows.length)return;
    const next={};rows.forEach(x=>{next[x.code]=!!x.is_unlocked;if(x.pass_percent)LEVEL_PASS[x.code]=x.pass_percent});
    LEVEL_OPEN=Object.assign({},LEVEL_DEFAULT,next);
    renderLevels();
  }catch(e){}
}
/* Admin only: the database refuses the change for everyone else. */
async function setLevelLock(code,open){
  await sbRest('PATCH','course_levels?code=eq.'+code,{is_unlocked:open,updated_at:new Date().toISOString()},{Prefer:'return=minimal'});
  await loadLevelLocks();
}
function lockNote(){
  const n=$('lvl-note');if(!n)return;
  n.innerHTML='';
  n.append(el('p',null,LEVEL_LOCKED_MSG.de),el('p','tr',LEVEL_LOCKED_MSG.uz));
}
function renderLevels(){
  const box=$('levels');if(!box)return;
  box.innerHTML='';
  Object.keys(LEVELS).forEach(code=>{
    const open=levelOpen(code);
    const b=el('button','lvl'+(open?'':' locked'));
    b.type='button';
    b.setAttribute('aria-disabled',open?'false':'true');
    b.setAttribute('aria-label',code+' '+LEVELS[code].name+(open?'':' — locked'));
    if(!open)b.innerHTML=LOCK_SVG;
    b.append(el('b',null,code),el('span',null,LEVELS[code].name));
    b.onclick=()=>{if(!open)return lockNote();showLevel(code)};
    box.appendChild(b);
  });
  let n=$('lvl-note');
  if(!n){n=el('div','lvl-note');n.id='lvl-note';box.after(n)}
  let ad=$('lvl-admin');
  if(!ad){ad=el('div','lvl-admin');ad.id='lvl-admin';n.after(ad)}
  ad.innerHTML='';
  if(isAdmin()){
    ad.append(el('small','muted','Admin: darajalarni ochish yoki yopish'));
    Object.keys(LEVELS).forEach(code=>{
      const o=levelOpen(code);
      const bt=el('button','b alt',(o?'Yopish · ':'Ochish · ')+code);
      bt.type='button';
      bt.onclick=async()=>{try{await setLevelLock(code,!o);toast(code+(o?' yopildi':' ochildi'))}catch(e){toast('Saqlanmadi. Qayta urinib ko‘ring.')}};
      ad.append(bt);
    });
  }
}
function showLevel(code){
  if(!levelOpen(code))return lockNote();
  if(code==='A1')return crHome();
  const L=LEVELS[code],lv=$('lv');lv.innerHTML='';
  const back=el('button','b alt','← Orqaga');back.onclick=()=>openPage('home');
  const c=el('div','card');c.style.marginTop='14px';
  c.append(el('h3',null,code+' – '+L.name),el('div','tr',L.desc));
  L.lessons.forEach((ls,i)=>{
    const done=store.get('q_'+code+'_'+i,null);
    const r=el('button','lrow');
    r.append(el('span',null,(i+1)+'. '+ls.t),el('small',null,done!==null?'✓ '+done+'/'+ls.q.length:(ls.v?'Video':'Tez orada')));
    r.onclick=()=>showLesson(code,i);c.appendChild(r);
  });
  lv.append(back,c);openPage('p-level');
}
setTimeout(()=>{renderLevels();loadLevelLocks()},0);
