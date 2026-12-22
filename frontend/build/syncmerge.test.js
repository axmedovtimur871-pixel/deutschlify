// Run: node --test frontend/build/syncmerge.test.js
// Tests the pure merge rules in syncmerge.js: additions, edits, deletions, conflicts, offline, field safety.
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('fs');const path=require('path');
// Same realm as the test (a vm context would give arrays from another realm and break deepStrictEqual).
const {smMergeFc,smMergeById,smMergeGeneric,smRemovedIds,smTombMerge,smBuildPayload}=
  new Function(fs.readFileSync(path.join(__dirname,'syncmerge.js'),'utf8')+';return {smMergeFc,smMergeById,smMergeGeneric,smRemovedIds,smTombMerge,smBuildPayload};')();
const card=(id,de,updated)=>({id,de,uz:'',updated:updated||'2026-12-01T10:00:00.000Z'});
const col=(id,name,cards,updated)=>({id,name,updated:updated||'2026-12-01T10:00:00.000Z',cards});
const ids=v=>v.cols.map(c=>c.id+'['+c.cards.map(k=>k.id).join(',')+']');

test('additions on two devices are both kept (no lost cards)', ()=>{
  const A={cols:[col('c1','Stadt',[card('k1','Stadt')])]};
  const B={cols:[col('c1','Stadt',[card('k1','Stadt'),card('k2','Bahnhof')])]};
  const m=smMergeFc(A,B,{});
  assert.deepEqual(ids(m),['c1[k1,k2]']);
});

test('edits to different cards in the same collection are both kept (regression)', ()=>{
  const base=[card('k1','Stadt'),card('k2','Bahnhof')];
  const A={cols:[col('c1','Stadt',[card('k1','Stadt-neu','2026-12-02T00:00:00.000Z'),card('k2','Bahnhof')])]};
  const B={cols:[col('c1','Stadt',[card('k1','Stadt'),card('k2','Bahnhof-neu','2026-12-03T00:00:00.000Z')])]};
  const m=smMergeFc(A,B,{});
  assert.equal(m.cols[0].cards.find(k=>k.id==='k1').de,'Stadt-neu');
  assert.equal(m.cols[0].cards.find(k=>k.id==='k2').de,'Bahnhof-neu');
});

test('same card edited on two devices: newer edit wins', ()=>{
  const A={cols:[col('c1','S',[card('k1','alt','2026-12-01T00:00:00.000Z')])]};
  const B={cols:[col('c1','S',[card('k1','neu','2026-12-05T00:00:00.000Z')])]};
  assert.equal(smMergeFc(A,B,{}).cols[0].cards[0].de,'neu');
  assert.equal(smMergeFc(B,A,{}).cols[0].cards[0].de,'neu');
});

test('a card deleted on one device does not reappear from another device copy', ()=>{
  const A={cols:[col('c1','S',[card('k1','A')])]};      // device A deleted k2
  const B={cols:[col('c1','S',[card('k1','A'),card('k2','B')])]}; // device B still has k2
  const tomb={'card:k2':'2026-12-10T00:00:00.000Z'};
  const m=smMergeFc(A,B,tomb);
  assert.deepEqual(ids(m),['c1[k1]']);
  // pulling again from B (still holding k2) must not bring it back
  assert.deepEqual(ids(smMergeFc(m,B,tomb)),['c1[k1]']);
});

test('deletion wins over a concurrent edit of the same card', ()=>{
  const A={cols:[col('c1','S',[])]};
  const B={cols:[col('c1','S',[card('k2','geaendert','2026-12-11T00:00:00.000Z')])]};
  assert.deepEqual(ids(smMergeFc(A,B,{'card:k2':'2026-12-10T00:00:00.000Z'})),['c1[]']);
});

test('deleted collection removes its cards, even ones added on another device', ()=>{
  const A={cols:[]};
  const B={cols:[col('c1','S',[card('k9','offline-neu')])]};
  const m=smMergeFc(A,B,{'col:c1':'2026-12-10T00:00:00.000Z'});
  assert.deepEqual(m.cols,[]);
});

test('local-only and remote-only records are preserved', ()=>{
  const A={cols:[col('c1','Lokal',[card('k1','lokal')])]};
  const B={cols:[col('c2','Server',[card('k2','server')])]};
  const m=smMergeFc(A,B,{});
  assert.deepEqual(m.cols.map(c=>c.id).sort(),['c1','c2']);
});

test('moving a card between collections is not a deletion', ()=>{
  const oldV={cols:[col('c1','A',[card('k1','x')]),col('c2','B',[])]};
  const newV={cols:[col('c1','A',[]),col('c2','B',[card('k1','x')])]};
  assert.deepEqual(smRemovedIds('fc',oldV,newV),[]);
});

test('removing a card or collection is detected as a tombstone', ()=>{
  const oldV={cols:[col('c1','A',[card('k1','x'),card('k2','y')]),col('c2','B',[])]};
  const newV={cols:[col('c1','A',[card('k1','x')])]};
  const r=smRemovedIds('fc',oldV,newV).map(([k,i])=>k+':'+i).sort();
  assert.deepEqual(r,['card:k2','col:c2']);
});

test('goals: deletion is synced by tombstone and not resurrected', ()=>{
  const local=[{id:'g1',t:'a',updated:'2026-12-01'}];
  const remote=[{id:'g1',t:'a',updated:'2026-12-01'},{id:'g2',t:'b',updated:'2026-12-01'}];
  assert.deepEqual(smMergeById(local,remote,{'goal:g2':'2026-12-09'},'goal').map(x=>x.id),['g1']);
  assert.deepEqual(smMergeById(local,remote,{},'goal').map(x=>x.id).sort(),['g1','g2']);
});

test('tombstones merge keeping the earliest deletion time', ()=>{
  assert.deepEqual(smTombMerge({'card:k':'2026-12-10'},{'card:k':'2026-12-09'}),{'card:k':'2026-12-09'});
  assert.deepEqual(smTombMerge({'card:a':'x'},{'card:b':'y'}),{'card:a':'x','card:b':'y'});
});

test('statistics: additive merge keeps both devices results', ()=>{
  const t=(id)=>({id,score:1,qs:[{ok:true}]});
  assert.deepEqual(smMergeGeneric([t('t1')],[t('t2')]).map(x=>x.id).sort(),['t1','t2']);
});

test('writing to user_data keeps unrelated fields that already exist there', ()=>{
  const remote={other_feature:{x:1},fc:{cols:[]}};
  const merged={fc:{cols:[col('c1','S',[])]},sync_tomb:{}};
  const payload=smBuildPayload(remote,merged);
  assert.deepEqual(payload.other_feature,{x:1});
  assert.equal(payload.fc.cols[0].id,'c1');
});

test('repeated pulls and pushes are stable (no growth, no loss)', ()=>{
  const A={cols:[col('c1','S',[card('k1','a'),card('k2','b')])]};
  const once=smMergeFc(A,A,{});
  const twice=smMergeFc(once,once,{});
  assert.deepEqual(ids(twice),ids(A));
});
