/* ---------- Cloud sync for vocabulary and learning statistics ----------
   One row per user in public.user_data (existing table; RLS: each user reads and writes only their own row).
   - Pull + merge + push: remote and local are merged with the rules in syncmerge.js and written back.
   - Deletions are tombstones (key "sync_tomb"), so a deleted card or collection never comes back.
   - Only our keys are written. Any other field already in user_data is kept as it is.
   - Offline: local changes are kept; the sync retries on the next change, when the device comes back online,
     and every 30 s while there is something pending. Nothing is lost while offline. */
const SYNC={keys:['fc','goals','lprog','tests','ach','log','sync_tomb'],timer:null,retry:null,running:null,dirty:false};
const syncUid=()=>{const u=curUser();return u?u.id:null};

function syncReadLocal(){
  const out={};
  SYNC.keys.forEach(k=>{const v=localStorage.getItem('dl_'+k);if(v!==null){try{out[k]=JSON.parse(v)}catch(e){}}});
  return out;
}

/* Write merged values locally. Refresh the page's in-memory flashcard data, or the next save would write stale data back. */
function syncWriteLocal(merged){
  Object.keys(merged).forEach(k=>{
    if(merged[k]===undefined)return;
    try{localStorage.setItem('dl_'+k,JSON.stringify(merged[k]))}catch(e){}
  });
  if(merged.fc!==undefined&&typeof fd!=='undefined')fd=merged.fc;
}

/* Merge the local data with a server copy and return the result, without writing anything yet. */
function syncCompute(local,remoteAll){
  const tomb=smTombMerge(local.sync_tomb,remoteAll.sync_tomb);
  const merged={};
  if(local.fc!==undefined||remoteAll.fc!==undefined)merged.fc=smMergeFc(local.fc,remoteAll.fc,tomb);
  if(local.goals!==undefined||remoteAll.goals!==undefined)merged.goals=smMergeById(local.goals,remoteAll.goals,tomb,'goal');
  ['lprog','tests','ach','log'].forEach(k=>{
    if(local[k]!==undefined||remoteAll[k]!==undefined)merged[k]=smMergeGeneric(local[k],remoteAll[k]);
  });
  merged.sync_tomb=tomb;
  return merged;
}

async function syncRun(){
  const uid=syncUid();if(!uid)return;
  // Compare-and-set: the row is replaced only if nobody else changed it since we read it.
  // Another device that wrote in between makes this write fail, and the whole merge runs again.
  for(let attempt=0;attempt<3;attempt++){
    const rows=await sbRest('GET','user_data?select=data,updated_at&user_id=eq.'+uid);
    const row=rows&&rows[0]||null;
    const remoteAll=(row&&row.data&&typeof row.data==='object')?row.data:{};
    // Read local after the server answer; compute and write in the same tick (no await in between).
    const merged=syncCompute(syncReadLocal(),remoteAll);
    syncWriteLocal(merged);
    const payload=smBuildPayload(remoteAll,merged);
    const stamp=new Date().toISOString();
    if(!row){
      try{await sbRest('POST','user_data',[{user_id:uid,data:payload,updated_at:stamp}],{Prefer:'return=minimal'});return}
      catch(e){if(e&&e.message==='db 409')continue;throw e}
    }
    const out=await sbRest('PATCH','user_data?user_id=eq.'+uid+'&updated_at=eq.'+encodeURIComponent(row.updated_at),{data:payload,updated_at:stamp},{Prefer:'return=representation'});
    if(Array.isArray(out)&&out.length)return;
    // 0 rows: the row changed while we were merging. Try again with the newer copy.
  }
  throw new Error('sync_conflict');
}

function syncNow(){
  if(SYNC.running)return SYNC.running;
  clearTimeout(SYNC.retry);
  SYNC.dirty=false;
  SYNC.running=syncRun().catch(e=>{
    // Keep the change pending and try again later. A sign-in problem is not retried in a loop.
    if(!(e&&e.message==='signin')){SYNC.dirty=true;SYNC.retry=setTimeout(()=>{syncNow()},30000)}
  }).finally(()=>{
    SYNC.running=null;
    if(SYNC.dirty)syncSchedule();
  });
  return SYNC.running;
}

function syncSchedule(){
  SYNC.dirty=true;
  clearTimeout(SYNC.timer);
  SYNC.timer=setTimeout(()=>{syncNow()},2500);
}

/* Hooks: every write to a synced key marks it pending; deletions also create tombstones. */
(function(){
  const orig=store.set.bind(store);
  const cloudSet=cloud.set.bind(cloud);
  store.set=(k,v)=>{
    let removed=[];
    if(k==='fc'||k==='goals'){removed=smRemovedIds(k,store.get(k,null),v)}
    orig(k,v);
    if(removed.length){
      const t=Object.assign({},store.get('sync_tomb',{})||{});
      const at=new Date().toISOString();
      removed.forEach(([kind,id])=>{const key=kind+':'+id;if(!t[key])t[key]=at});
      orig('sync_tomb',t);
    }
    if(SYNC.keys.includes(k))syncSchedule();
  };
  cloud.set=(s)=>{cloudSet(s);if(s&&s.access_token)setTimeout(()=>{syncNow()},800)};
  window.addEventListener('load',()=>setTimeout(()=>{if(syncUid())syncNow()},1500));
  window.addEventListener('online',()=>{if(syncUid())syncNow()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&syncUid()&&SYNC.dirty)syncNow()});
})();
