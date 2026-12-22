// Run: node --test frontend/build/workbook.test.js
// Tests the pure answer-checking rules of the Arbeitsbuch engine (no DOM, no storage).
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.join(__dirname,'workbook.js'),'utf8');
const pure=src.slice(0,src.indexOf('function wbLoad()'));
const {wbNorm,wbCorrectFill,wbCorrectOrder}=new Function(pure+';return {wbNorm,wbCorrectFill,wbCorrectOrder};')();
test('normalisation ignores case, surrounding spaces and final punctuation',()=>{
  assert.equal(wbNorm('  Heiße. '),'heisse');assert.equal(wbNorm('Kommst?'),'kommst');assert.equal(wbNorm('ALT!'),'alt');});
test('umlauts and ß can be typed as ae/oe/ue/ss (Android keyboards)',()=>{
  assert.ok(wbCorrectFill('heisse',['heiße']));assert.ok(wbCorrectFill('heiße',['heiße']));
  assert.ok(!wbCorrectFill('heiss',['heiße']));});
test('fill: wrong form is rejected',()=>{
  assert.ok(!wbCorrectFill('heißt',['heiße']));assert.ok(!wbCorrectFill('kommen',['kommst']));});
test('fill: accepted list is checked',()=>{assert.ok(wbCorrectFill('Karim',['Karim']));assert.ok(!wbCorrectFill('Karin',['Karim']));});
test('order: words must be in the right order',()=>{
  assert.ok(wbCorrectOrder(['Ich','heiße','Lena'],'Ich heiße Lena'));
  assert.ok(wbCorrectOrder(['Ich','heiße','Lena.'],'Ich heiße Lena'));
  assert.ok(!wbCorrectOrder(['heiße','Ich','Lena'],'Ich heiße Lena'));});
test('order: capitalisation of the sentence start does not matter for checking',()=>{
  assert.ok(wbCorrectOrder(['ich','heiße','lena'],'Ich heiße Lena'));});

// Overall progress summary (wbSummary is loaded because it sits above wbLoad in workbook.js)
const wbl=(()=>{const src=fs.readFileSync(path.join(__dirname,'wb_l1.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'wb_chapters.js'),'utf8');
  return new Function(src+'\n'+pure+'\n'+'return {WB_LESSONS,WB_CHAPTERS,wbSummary};')()})();
test('summary: nothing done → 0 of 12 lessons, 0 of 10 exercises',()=>{
  const s=wbl.wbSummary({},wbl.WB_LESSONS,wbl.WB_CHAPTERS);
  assert.equal(s.chaptersTotal,12);assert.equal(s.chaptersDone,0);assert.equal(s.exercisesTotal,10);assert.equal(s.exercisesDone,0);});
test('summary: partial progress counts exercises, not lessons',()=>{
  const prog={l1:{items:{'l1-match':{ok:true},'l1-mc-morgen':{ok:true},'l1-fill-alt':{ok:false}}}}; // 2 ok, 1 not ok
  const s=wbl.wbSummary(prog,wbl.WB_LESSONS,wbl.WB_CHAPTERS);
  assert.equal(s.exercisesDone,2);assert.equal(s.chaptersDone,0);
  assert.equal(s.perChapter[0].total,10);assert.equal(s.perChapter[0].done,2);});
test('summary: all 10 exercises → lesson 1 complete, 1 of 12 lessons',()=>{
  const items={};wbl.WB_LESSONS[0].sections.forEach(sec=>sec.items.forEach(i=>items[i.id]={ok:true}));
  const s=wbl.wbSummary({l1:{items}},wbl.WB_LESSONS,wbl.WB_CHAPTERS);
  assert.equal(s.chaptersDone,1);assert.equal(s.exercisesDone,10);assert.equal(s.perChapter[0].complete,true);
  assert.equal(s.perChapter[1].status,'planned');});
test('planned chapters have no exercises and do not count',()=>{
  const s=wbl.wbSummary({},wbl.WB_LESSONS,wbl.WB_CHAPTERS);
  assert.equal(s.perChapter.filter(c=>c.status==='planned').length,11);
  assert.equal(s.perChapter.slice(1).every(c=>c.total===0),true);});
