/* ---------- Cloud sync for vocabulary and learning statistics (MVP 1.0) ----------
   One row per user in public.user_data (existing table, RLS: each user reads and writes only their own row).
   Local data is never deleted by sync. Pull merges remote and local; push writes the merged result back.
   Merge rules: arrays of objects with an id are merged by id (local wins on conflicts); other arrays are
   united; plain objects are merged key by key; scalars keep the local value. */
const SYNC={keys:['fc','lprog','tests','goals','ach','log'],timer:null,running:null};
const syncUid=()=>{const u=curUser();return u?u.id:null};

function syncMerge(local,remote){
  if(remote===undefined||remote===null)return local;
  if(local===undefined||local===null)return remote;
  if(Array.isArray(local)&&Array.isArray(remote)){
    const withId=local.every(x=>x&&typeof x==='object'&&'id' in x)&&remote.every(x=>x&&typeof x==='object'&&'id' in x);
    if(withId){
      const map=new Map();remote.forEach(x=>map.set(String(x.id),x));
      local.forEach(x=>map.set(String(x.id),x));
      return [...map.values()];
    }
    const seen=new Set(),out=[];
    [...local,...remote].forEach(x=>{const k=JSON.stringify(x);if(!seen.has(k)){seen.add(k);out.push(x)}});
    return out;
  }
  if(typeof local==='object'&&typeof remote==='object'&&!Array.isArray(local)&&!Array.isArray(remote)){
    const out={...remote};
    Object.keys(local).forEach(k=>{out[k]=syncMerge(local[k],remote[k])});
    return out;
  }
  return local;
}

function syncReadLocal(){
  const out={};
  SYNC.keys.forEach(k=>{const v=localStorage.getItem('dl_'+k);if(v!==null){try{out[k]=JSON.parse(v)}catch(e){}}});
  return out;
}

function syncWriteLocal(data){
  SYNC.keys.forEach(k=>{if(data[k]!==undefined){try{localStorage.setItem('dl_'+k,JSON.stringify(data[k]))}catch(e){}}});
}

async function syncRun(){
  const uid=syncUid();if(!uid)return;
  const rows=await sbRest('GET','user_data?select=data&user_id=eq.'+uid);
  const remote=(rows&&rows[0]&&rows[0].data)||{};
  const local=syncReadLocal();
  const merged={};
  SYNC.keys.forEach(k=>{const m=syncMerge(local[k],remote[k]);if(m!==undefined)merged[k]=m});
  syncWriteLocal(merged);
  await sbRest('POST','user_data?on_conflict=user_id',[{user_id:uid,data:merged,updated_at:new Date().toISOString()}],{Prefer:'resolution=merge-duplicates,return=minimal'});
}

function syncNow(){
  if(SYNC.running)return SYNC.running;
  SYNC.running=syncRun().catch(()=>{}).finally(()=>{SYNC.running=null});
  return SYNC.running;
}

function syncSchedule(){
  clearTimeout(SYNC.timer);
  SYNC.timer=setTimeout(()=>{syncNow()},2500);
}

/* Save hook: every write to a synced key schedules a push. */
(function(){
  const orig=store.set.bind(store);
  store.set=(k,v)=>{orig(k,v);if(SYNC.keys.includes(k))syncSchedule()};
  const origSet=cloud.set.bind(cloud);
  cloud.set=(s)=>{origSet(s);if(s&&s.access_token)setTimeout(()=>{syncNow()},800)};
  window.addEventListener('load',()=>setTimeout(()=>{if(syncUid())syncNow()},1500));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&syncUid())syncNow()});
})();
