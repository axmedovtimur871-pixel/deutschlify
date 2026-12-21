// Real app sync code (sync.js) in the browser, talking to the LOCAL PostgREST replica only.
// Every supabase.co request is intercepted: user_data goes to 127.0.0.1, everything else is aborted.
const {chromium}=require('playwright');const assert=require('assert');const crypto=require('crypto');const {execSync}=require('child_process');
const LOCAL='http://127.0.0.1:53000';const SECRET='local-test-secret-0123456789abcdef0123456789';
const A='00000000-0000-0000-0000-00000000aa01';
const b64=b=>Buffer.from(b).toString('base64url');
const jwt=sub=>{const h=b64(JSON.stringify({alg:'HS256',typ:'JWT'}));const p=b64(JSON.stringify({sub,role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600}));return h+'.'+p+'.'+crypto.createHmac('sha256',SECRET).update(h+'.'+p).digest('base64url')};
const TOKEN=jwt(A);
const sql=q=>execSync(`docker exec dk-pg psql -U postgres -d test -tAc ${JSON.stringify(q)}`).toString().trim();
const remote=async()=>{const r=await fetch(LOCAL+'/user_data?select=data,updated_at&user_id=eq.'+A,{headers:{Authorization:'Bearer '+TOKEN}});const j=await r.json();return j[0]?j[0].data:null};
const cardIds=fc=>(fc&&fc.cols?fc.cols.flatMap(c=>c.cards.map(k=>c.id+'/'+k.id)):[]).sort();
let netCount={local:0,blocked:0};
async function device(browser){
  const ctx=await browser.newContext({viewport:{width:390,height:900}});
  const dev={offline:false};
  await ctx.addInitScript(([tok])=>{localStorage.setItem('dk_assess_seen','1');sessionStorage.setItem('dk_intro','1');
    localStorage.setItem('dl_cloud',JSON.stringify({at:tok,rt:'t',exp:Date.now()+3600e3,email:'t@example.com'}));
    localStorage.setItem('dl_me',JSON.stringify({id:'00000000-0000-0000-0000-00000000aa01',name:'Test',role:'student',email:'t@example.com'}));},[TOKEN]);
  await ctx.route(/supabase\.co/,async r=>{
    const u=new URL(r.request().url());
    if(!u.pathname.startsWith('/rest/v1/user_data')){netCount.blocked++;return r.abort('blockedbyclient')}
    if(dev.offline)return r.abort('internetdisconnected');
    netCount.local++;
    const res=await fetch(LOCAL+u.pathname.replace('/rest/v1','')+u.search,{method:r.request().method(),headers:{Authorization:r.request().headers()['authorization']||'',Prefer:r.request().headers()['prefer']||'','Content-Type':'application/json'},body:r.request().postData()||undefined});
    return r.fulfill({status:res.status,contentType:'application/json',body:await res.text()});
  });
  const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
  return {ctx,page,errs,dev};
}
const open=async d=>{await d.page.goto('http://127.0.0.1:8123/index.html',{waitUntil:'networkidle'});await d.page.waitForTimeout(2600)};
const localFc=d=>d.page.evaluate(()=>JSON.parse(localStorage.getItem('dl_fc')||'null'));
const mutate=(d,fn)=>d.page.evaluate(fn);
(async()=>{
  // reset the local test row to a known state (local replica only)
  sql("delete from public.user_data where user_id='00000000-0000-0000-0000-00000000aa01'");
  sql(`insert into public.user_data(user_id,data,updated_at) values ('00000000-0000-0000-0000-00000000aa01','{"other_feature":{"keep":true},"fc":{"cols":[{"id":"c1","name":"Stadt","updated":"2026-12-01T00:00:00Z","cards":[{"id":"k1","de":"Stadt","updated":"2026-12-01T00:00:00Z"},{"id":"k2","de":"Bahnhof","updated":"2026-12-01T00:00:00Z"}]}]}}','2026-12-01 00:00:00+00')`);
  const browser=await chromium.launch();const results=[];
  const check=(n,fn)=>{try{fn();results.push(['PASS',n])}catch(e){results.push(['FAIL',n+': '+e.message])}};
  const A1=await device(browser);await open(A1);
  await mutate(A1,()=>{fd.cols[0].cards.push({id:'k3',de:'Haus',updated:'2026-12-02T00:00:00Z'});fsave();});
  await mutate(A1,()=>{fd.cols.push({id:'c9',name:'Lokal',desc:'',owner:'local',created:'2026-12-02',updated:'2026-12-02',cards:[{id:'k9',de:'Lokal',updated:'2026-12-02'}]});fsave();});
  await A1.page.waitForTimeout(4500);
  let R=await remote();
  check('1 existing remote cards k1,k2 kept',()=>assert.ok(cardIds(R.fc).includes('c1/k1')&&cardIds(R.fc).includes('c1/k2')));
  check('1 local-only card k3 pushed',()=>assert.ok(cardIds(R.fc).includes('c1/k3')));
  check('1 local-only collection c9 pushed',()=>assert.ok(R.fc.cols.some(c=>c.id==='c9')));
  check('1 unrelated field other_feature kept',()=>assert.deepEqual(R.other_feature,{keep:true}));
  await mutate(A1,()=>{fd.cols[0].cards=fd.cols[0].cards.filter(k=>k.id!=='k2');fsave();});
  await A1.page.waitForTimeout(4500);R=await remote();
  check('2 deleted card k2 gone on server',()=>assert.ok(!cardIds(R.fc).includes('c1/k2')));
  check('2 tombstone card:k2 stored',()=>assert.ok(R.sync_tomb&&R.sync_tomb['card:k2']));
  const B1=await device(browser);
  await B1.page.addInitScript(()=>{localStorage.setItem('dl_fc',JSON.stringify({cols:[{id:'c1',name:'Stadt',desc:'',owner:'local',created:'2026-12-01',updated:'2026-12-01',cards:[{id:'k1',de:'Stadt',updated:'2026-12-01'},{id:'k2',de:'Bahnhof',updated:'2026-12-01'}]}]}));});
  await open(B1);await B1.page.waitForTimeout(3000);
  const bIds=cardIds(await localFc(B1));
  check('3 stale device does not resurrect k2',()=>assert.ok(!bIds.includes('c1/k2'),JSON.stringify(bIds)));
  check('3 stale device receives k1,k3 from server',()=>assert.ok(bIds.includes('c1/k1')&&bIds.includes('c1/k3')));
  A1.dev.offline=true;
  await mutate(A1,()=>{fd.cols[0].cards.push({id:'k4',de:'Schule',updated:'2026-12-03T00:00:00Z'});fsave();});
  await A1.page.waitForTimeout(3500);R=await remote();
  const offlineLocal=cardIds(await localFc(A1));
  check('4 offline: change kept on device',()=>assert.ok(offlineLocal.includes('c1/k4')));
  check('4 offline: not on server yet',()=>assert.ok(!cardIds(R.fc).includes('c1/k4')));
  A1.dev.offline=false;await A1.page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await A1.page.waitForTimeout(4000);R=await remote();
  check('4 back online: change pushed',()=>assert.ok(cardIds(R.fc).includes('c1/k4')));
  await mutate(A1,()=>{const k=fd.cols[0].cards.find(x=>x.id==='k1');k.de='Stadt-neu';k.updated='2026-12-05T00:00:00Z';fsave();});
  await mutate(B1,()=>{fd.cols[0].cards.push({id:'k5',de:'Park',updated:'2026-12-05T00:00:00Z'});fsave();});
  await A1.page.waitForTimeout(4000);await B1.page.waitForTimeout(4000);await A1.page.waitForTimeout(2500);R=await remote();
  check('5 concurrent edit on A kept (k1 = Stadt-neu)',()=>assert.equal(R.fc.cols[0].cards.find(k=>k.id==='k1').de,'Stadt-neu'));
  check('5 concurrent new card on B kept (k5)',()=>assert.ok(cardIds(R.fc).includes('c1/k5')));
  await A1.page.reload({waitUntil:'networkidle'});await A1.page.waitForTimeout(3000);
  const aIds=cardIds(await localFc(A1));
  check('6 restart: k2 still gone',()=>assert.ok(!aIds.includes('c1/k2')));
  check('6 restart: offline k4 still present',()=>assert.ok(aIds.includes('c1/k4')));
  R=await remote();
  check('7 server: k1,k3,k4,k5 and c9 present',()=>{['c1/k1','c1/k3','c1/k4','c1/k5'].forEach(x=>assert.ok(cardIds(R.fc).includes(x),'missing '+x));assert.ok(R.fc.cols.some(c=>c.id==='c9'));});
  check('7 server: unrelated field intact',()=>assert.deepEqual(R.other_feature,{keep:true}));
  results.forEach(r=>console.log(r[0],r[1]));
  const f=results.filter(r=>r[0]==='FAIL').length;
  console.log('\nresult:',results.length-f,'passed,',f,'failed');
  console.log('requests served by local replica:',netCount.local,' blocked (non-user_data supabase calls):',netCount.blocked);
  console.log('page errors:',[...A1.errs,...B1.errs].length?[...A1.errs,...B1.errs].slice(0,3):'none');
  await browser.close();
})().catch(e=>{console.error('CRASH',e);process.exit(1)});
