/* ---------- Pure merge rules for synced data (no DOM, no network: testable on its own) ----------
   Deletions are recorded as tombstones: a map  "kind:id" -> time it was deleted (ISO string).
   kinds: "col" (flashcard collection), "card" (flashcard), "goal" (learning goal).
   A tombstoned id is removed on every device and never comes back, even if an older copy still exists
   somewhere. Deletion wins over a concurrent edit. Nothing is ever removed without a tombstone. */

function smAllFc(fc){
  const cols=[];const cards=[];
  ((fc&&fc.cols)||[]).forEach(c=>{if(!c||c.id==null)return;cols.push(String(c.id));(c.cards||[]).forEach(k=>{if(k&&k.id!=null)cards.push(String(k.id))})});
  return {cols,cards};
}

/* Ids removed between an old and a new value of a synced key. Moving a card keeps its id, so it is not a deletion. */
function smRemovedIds(key,oldVal,newVal){
  const out=[];
  if(key==='fc'){
    const a=smAllFc(oldVal),b=smAllFc(newVal);
    const nc=new Set(b.cols),nk=new Set(b.cards);
    a.cols.forEach(id=>{if(!nc.has(id))out.push(['col',id])});
    a.cards.forEach(id=>{if(!nk.has(id))out.push(['card',id])});
  }else if(key==='goals'){
    const ids=v=>new Set(Array.isArray(v)?v.filter(x=>x&&x.id!=null).map(x=>String(x.id)):[]);
    const nb=ids(newVal);
    ids(oldVal).forEach(id=>{if(!nb.has(id))out.push(['goal',id])});
  }
  return out;
}

function smTombMerge(a,b){
  const out=Object.assign({},a||{});
  Object.keys(b||{}).forEach(k=>{if(!out[k]||String(b[k])<String(out[k]))out[k]=b[k]});
  return out;
}

/* Merge two fc values (flashcard collections) under the tombstones. */
function smMergeFc(local,remote,tomb){
  const dead=new Set(Object.keys(tomb||{}));
  const isDeadCol=id=>dead.has('col:'+id);
  const isDeadCard=id=>dead.has('card:'+id);
  const lc=((local&&local.cols)||[]),rc=((remote&&remote.cols)||[]);
  const rmap=new Map(rc.map(c=>[String(c.id),c]));
  const seen=new Set();const out=[];
  const newer=(x,y)=>{if(!x)return y;if(!y)return x;return String(y.updated||'')>String(x.updated||'')?y:x};
  const mergeCol=(lcol,rcol)=>{
    const base=newer(lcol,rcol);
    const cards=new Map();
    [...((rcol&&rcol.cards)||[]),...((lcol&&lcol.cards)||[])].forEach(k=>{
      if(!k||k.id==null||isDeadCard(String(k.id)))return;
      const id=String(k.id),prev=cards.get(id);
      cards.set(id,newer(prev,k));
    });
    // keep the local order first, then remote-only cards
    const order=[];const added=new Set();
    [...((lcol&&lcol.cards)||[]),...((rcol&&rcol.cards)||[])].forEach(k=>{if(!k)return;const id=String(k.id);if(cards.has(id)&&!added.has(id)){added.add(id);order.push(cards.get(id))}});
    return Object.assign({},base,{cards:order});
  };
  lc.forEach(l=>{
    if(!l||l.id==null)return;const id=String(l.id);if(isDeadCol(id))return;
    seen.add(id);out.push(mergeCol(l,rmap.get(id)));
  });
  rc.forEach(r=>{
    if(!r||r.id==null)return;const id=String(r.id);if(isDeadCol(id)||seen.has(id))return;
    seen.add(id);out.push(mergeCol(null,r));
  });
  return {cols:out};
}

/* Merge arrays of objects with ids (goals): union, newer copy wins, tombstones removed. */
function smMergeById(local,remote,tomb,kind){
  const dead=new Set(Object.keys(tomb||{}).filter(k=>k.startsWith(kind+':')).map(k=>k.slice(kind.length+1)));
  const map=new Map();
  [...(remote||[]),...(local||[])].forEach(x=>{
    if(!x||x.id==null||dead.has(String(x.id)))return;
    const id=String(x.id),prev=map.get(id);
    if(!prev||String(x.updated||x.t||'')>=String(prev.updated||prev.t||''))map.set(id,x);
  });
  return [...map.values()];
}

/* Generic merge for the other synced keys (no tombstones needed: they are additive or scalar). */
function smMergeGeneric(local,remote){
  if(remote===undefined||remote===null)return local;
  if(local===undefined||local===null)return remote;
  if(Array.isArray(local)&&Array.isArray(remote)){
    const withId=local.every(x=>x&&typeof x==='object'&&'id' in x)&&remote.every(x=>x&&typeof x==='object'&&'id' in x);
    if(withId){const map=new Map();remote.forEach(x=>map.set(String(x.id),x));local.forEach(x=>map.set(String(x.id),x));return [...map.values()]}
    const seen=new Set(),out=[];
    [...local,...remote].forEach(x=>{const k=JSON.stringify(x);if(!seen.has(k)){seen.add(k);out.push(x)}});
    return out;
  }
  if(local&&remote&&typeof local==='object'&&typeof remote==='object'&&!Array.isArray(local)&&!Array.isArray(remote)){
    const out=Object.assign({},remote);
    Object.keys(local).forEach(k=>{out[k]=smMergeGeneric(local[k],remote[k])});
    return out;
  }
  return local;
}

/* Build the payload written to user_data: our keys replace only themselves; every other field stays as it was. */
function smBuildPayload(remoteData,merged){
  return Object.assign({},(remoteData&&typeof remoteData==='object')?remoteData:{},merged);
}
