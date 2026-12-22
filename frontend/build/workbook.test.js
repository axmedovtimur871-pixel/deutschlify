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
