/* ---------- Translator ----------
   One German or Uzbek word gets a dictionary card: translation, definition, one example, synonyms and antonyms.
   The card is written by AI Lehrer's server for signed-in users. Longer texts, visitors who are not signed in,
   and every case where the AI is unavailable use the machine translation, as before. */
const WORD_RX=/^[\p{L}'’\-]{2,40}$/u;
async function askWord(word){
  const tk=await cloud.token();if(!tk)throw new Error('signin');
  const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify({mode:'word',level:store.get('tlevel','A1'),messages:[{role:'user',content:word}]})});
  const d=await r.json().catch(()=>({}));
  if(r.status===401){cloud.set(null);throw new Error('signin')}
  if(r.status===422)throw new Error('not_a_word');
  if(!r.ok||!d.word)throw new Error(d.error||'api');
  return d.word;
}
async function mtTranslate(q,pair){
  const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(q)+'&langpair='+pair);
  const d=await r.json();return (d.responseData&&d.responseData.translatedText)||T('No translation found.');
}
function wordCard(w,pair){
  const list=(arr,empty)=>arr&&arr.length?h('div',{class:'chips'},...arr.map(x=>h('button',{class:'chip2',text:x,title:T('Look up this word'),onclick:()=>{$('src').value=x;$('go').click()}}))):h('p',{class:'tr',style:'margin:4px 0',text:T(empty)});
  return h('div',{class:'wcard'},
    h('div',{class:'wtop'},h('span',{class:'chip',text:w.pos}),w.article?h('span',{class:'wart',text:w.article}):null),
    h('h2',{text:(w.article?w.article+' ':'')+w.word}),
    h('p',{class:'wuz',text:w.uz}),
    h('div',{class:'wsec'},h('small',{text:'Definition'}),h('p',{text:w.definition_de}),h('p',{class:'tr',style:'margin-top:4px',text:w.definition_uz})),
    h('div',{class:'wsec'},h('small',{text:'Example'}),h('p',{class:'de',style:'font-size:1.05rem',text:w.example_de}),h('p',{class:'tr',style:'margin-top:4px',text:w.example_uz})),
    h('div',{class:'wsec'},h('small',{text:'Synonyms'}),list(w.synonyms,'No synonym in this dictionary.')),
    h('div',{class:'wsec'},h('small',{text:'Antonyms'}),list(w.antonyms,'No real opposite for this word.')),
    w.note?h('p',{class:'tr',text:w.note}):null,
    h('div',{class:'row'},h('button',{class:'b alt',text:'Listen',onclick:()=>speak(w.word,.9,'de')})));
}
$('go').onclick=async()=>{
  const q=$('src').value.trim();if(!q)return;
  const out=$('out'),pair=$('pair').value,wordPair=pair==='de|uz'||pair==='uz|de';
  out.style.color='';out.className='de';out.dataset.say='';
  out.innerHTML='<span class="skel"></span><span class="skel" style="width:82%"></span><span class="skel" style="width:55%"></span>';
  let hint='';
  if(wordPair&&WORD_RX.test(q)){
    if(!cloud.get()){hint='Log in to AI Lehrer to see definitions, examples and synonyms.'}
    else{
      try{
        const w=await askWord(q);
        out.innerHTML='';out.className='';out.dataset.say=w.word;out.append(wordCard(w,pair));return;
      }catch(e){
        if(e.message==='signin')hint='Log in to AI Lehrer to see definitions, examples and synonyms.';
        else if(e.message==='not_a_word')hint='This does not look like a dictionary word, so here is the machine translation.';
        else hint='The dictionary is unavailable right now, so here is the machine translation.';
      }
    }
  }
  try{
    const tx=await mtTranslate(q,pair);
    out.innerHTML='';out.className='de';out.textContent=tx;out.dataset.say=tx;
    if(hint)out.append(h('p',{class:'tr',style:'margin-top:12px;font-size:.9rem',text:hint}));
  }catch(e){
    out.innerHTML='';out.className='de';out.textContent=T('Could not translate. Check your connection and try again.');
  }
};
