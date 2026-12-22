// PostgREST-level tests against the LOCAL replica only (127.0.0.1). Real RLS, real conditional PATCH semantics.
const crypto=require('crypto');const assert=require('assert');
const BASE='http://127.0.0.1:53000';const SECRET='local-test-secret-0123456789abcdef0123456789';
const A='00000000-0000-0000-0000-00000000aa01',B='00000000-0000-0000-0000-00000000bb02';
const b64=b=>Buffer.from(b).toString('base64url');
const jwt=(sub)=>{const h=b64(JSON.stringify({alg:'HS256',typ:'JWT'}));const p=b64(JSON.stringify({sub,role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600}));
  const s=crypto.createHmac('sha256',SECRET).update(h+'.'+p).digest('base64url');return h+'.'+p+'.'+s};
const req=async(method,path,{token,body,prefer}={})=>{
  const headers={'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;if(prefer)headers.Prefer=prefer;
  const r=await fetch(BASE+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  const t=await r.text();return {status:r.status,body:t?JSON.parse(t):null};};
const results=[];const check=async(name,fn)=>{try{await fn();results.push(['PASS',name])}catch(e){results.push(['FAIL',name+': '+e.message])}};
(async()=>{
  const ta=jwt(A),tb=jwt(B);
  let v1; // updated_at of A's row as read by device 1
  await check('GET own row returns exactly that row',async()=>{
    const r=await req('GET','/user_data?select=user_id,data,updated_at&user_id=eq.'+A,{token:ta});
    assert.equal(r.status,200);assert.equal(r.body.length,1);assert.ok(r.body[0].data.other_feature);v1=r.body[0].updated_at;});
  await check('RLS: user B cannot read user A row (empty result, no error)',async()=>{
    const r=await req('GET','/user_data?select=user_id&user_id=eq.'+A,{token:tb});assert.equal(r.status,200);assert.deepEqual(r.body,[]);});
  await check('RLS: anonymous request sees no rows',async()=>{
    const r=await req('GET','/user_data?select=user_id');assert.equal(r.status,200);assert.deepEqual(r.body,[]);});
  await check('RLS: user B cannot change user A row (PATCH affects 0 rows)',async()=>{
    const r=await req('PATCH','/user_data?user_id=eq.'+A,{token:tb,body:{data:{hacked:true}},prefer:'return=representation'});
    assert.equal(r.status,200);assert.deepEqual(r.body,[]);});
  await check('RLS: user B cannot insert a row for user A',async()=>{
    const r=await req('POST','/user_data',{token:tb,body:[{user_id:A,data:{x:1}}],prefer:'return=minimal'});assert.ok(r.status>=400,'status '+r.status);});
  await check('conditional PATCH with current updated_at succeeds',async()=>{
    const payload={other_feature:{keep:true},fc:{cols:[]},sync_tomb:{}};
    const r=await req('PATCH','/user_data?user_id=eq.'+A+'&updated_at=eq.'+encodeURIComponent(v1),{token:ta,body:{data:payload,updated_at:new Date().toISOString()},prefer:'return=representation'});
    assert.equal(r.status,200);assert.equal(r.body.length,1);});
  await check('conditional PATCH with stale updated_at matches 0 rows (conflict detected)',async()=>{
    const r=await req('PATCH','/user_data?user_id=eq.'+A+'&updated_at=eq.'+encodeURIComponent(v1),{token:ta,body:{data:{stale:true}},prefer:'return=representation'});
    assert.equal(r.status,200);assert.deepEqual(r.body,[]);});
  await check('unrelated field survives a write that only sends our keys (merge in client)',async()=>{
    const r=await req('GET','/user_data?select=data,updated_at&user_id=eq.'+A,{token:ta});
    assert.equal(r.body[0].data.other_feature.keep,true);});
  await check('two devices: stale device retries and the newer write is not lost',async()=>{
    // device 2 writes a new card; device 1 (holding an old updated_at) must not overwrite it
    const cur=await req('GET','/user_data?select=data,updated_at&user_id=eq.'+A,{token:ta});
    const d2={...cur.body[0].data,fc:{cols:[{id:'c1',cards:[{id:'k1'},{id:'k2',de:'device2'}]}]}};
    const w2=await req('PATCH','/user_data?user_id=eq.'+A+'&updated_at=eq.'+encodeURIComponent(cur.body[0].updated_at),{token:ta,body:{data:d2,updated_at:new Date().toISOString()},prefer:'return=representation'});
    assert.equal(w2.body.length,1);
    const stale=await req('PATCH','/user_data?user_id=eq.'+A+'&updated_at=eq.'+encodeURIComponent(cur.body[0].updated_at),{token:ta,body:{data:{fc:{cols:[]}}},prefer:'return=representation'});
    assert.deepEqual(stale.body,[]);
    const after=await req('GET','/user_data?select=data&user_id=eq.'+A,{token:ta});
    assert.ok(after.body[0].data.fc.cols[0].cards.some(k=>k.id==='k2'),'device 2 card lost');});
  await check('insert of a new user row (first sync) works for the owner',async()=>{
    const r=await req('POST','/user_data',{token:tb,body:[{user_id:B,data:{fc:{cols:[]}}}],prefer:'return=minimal'});assert.equal(r.status,201);});
  await check('a second insert for the same user is rejected (409), so the client falls back to PATCH',async()=>{
    const r=await req('POST','/user_data',{token:tb,body:[{user_id:B,data:{}}],prefer:'return=minimal'});assert.equal(r.status,409);});
  results.forEach(r=>console.log(r[0],r[1]));
  const f=results.filter(r=>r[0]==='FAIL').length;console.log('\nresult:',results.length-f,'passed,',f,'failed');
})().catch(e=>{console.error('CRASH',e);process.exit(1)});
