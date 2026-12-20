/* ---------- Mock Test management (admin): telc first ----------
   Admin creates tests, sets module time limits, adds items by hand or asks the AI for DRAFT items.
   Nothing generated is saved until the admin presses Save for an item. Publish makes a test visible to learners.
   Data: mock_tests, mock_test_sections, mock_test_items, mock_test_keys (all RLS-protected to staff). */
const MA={test:null};
const maModules=[['lesen','Lesen',1800],['hoeren','Hören',1200],['schreiben','Schreiben',1800],['sprechen','Sprechen',900]];
const maTypes=[['single_choice','Tanlov (variantlar)'],['short_text','Qisqa javob'],['long_text','Uzun matn (Schreiben)'],['speaking_prompt','Sprechen topshirig‘i']];
const maRoot=()=>$('mockadm');
const maSec=(title,...kids)=>h('section',{class:'card lm-sec'},h('h4',{text:title}),...kids);
const maMsg=(t,bad)=>h('p',{class:'tr adb-msg',text:t||'',style:bad?'color:#ffb4b4':''});

async function maFnPost(path,body){
  const tk=await cloud.token();if(!tk)throw new Error('signin');
  const r=await fetch(SB_URL+'/functions/v1/'+path,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify(body)});
  const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(e){}
  if(!r.ok){const code=(data&&data.error)||('http '+r.status);const err=new Error(code);err.code=code;throw err}
  return data;
}
const maErr=e=>{
  const m={daily_limit_reached:'Bugungi AI limiti tugadi. Ertaga yana urinib ko‘ring.',forbidden:'Bu amal faqat adminlar uchun.',signin:'Iltimos, qayta kiring.',not_configured:'AI sozlanmagan.',refused:'AI bu so‘rovni bajarmadi. Mavzuni o‘zgartirib ko‘ring.',ai_error:'AI javobi noto‘g‘ri chiqdi. Qayta urinib ko‘ring.',usage_unavailable:'Limitni tekshirib bo‘lmadi.'};
  return m[e.code||e.message]||('Xatolik: '+(e.message||'noma’lum'));
};

/* Entry point (called from the admin menu). */
async function maMain(){
  const root=maRoot();if(!root)return;
  root.textContent='';root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    if(MA.test){await maEdit(MA.test);return}
    const tests=await sbRest('GET','mock_tests?select=*&order=created_at.desc');
    root.textContent='';
    root.append(h('div',{class:'lm-head'},h('h3',{text:'Mock Test (telc)'}),
      h('button',{class:'b',type:'button',text:'+ Yangi test',onclick:()=>maCreate()})));
    if(!tests.length)root.append(h('p',{class:'tr',text:'Hozircha test yo‘q.'}));
    tests.forEach(t=>root.append(h('button',{class:'card pl-exam',type:'button',onclick:()=>{MA.test=t.id;maMain()}},
      h('div',{class:'stu-card-top'},h('b',{text:t.title}),h('span',{class:'lm-pill '+(t.status==='published'?'published':'draft'),text:t.status==='published'?'Nashr qilingan':'Qoralama'})),
      h('small',{class:'tr',text:'Turi: '+t.exam_type+(t.description?' · '+t.description:'')}))));
  }catch(e){root.textContent='';root.append(maMsg(maErr(e),true))}
}

function maCreate(){
  const title=h('input',{type:'text',class:'adb-in',maxlength:'160',placeholder:'Test nomi, masalan: telc Mashq testi 1'});
  const desc=h('textarea',{class:'adb-in lm-ta',rows:'2',maxlength:'400',placeholder:'Qisqa tavsif (foydalanuvchiga ko‘rinadi)'});
  const msg=maMsg('');
  const save=h('button',{class:'b',type:'button',text:'Qoralama sifatida yaratish',onclick:async()=>{
    if(title.value.trim().length<2){msg.textContent='Nom kiriting.';return}
    try{
      const slug='telc-'+Date.now().toString(36);
      const [row]=await sbRest('POST','mock_tests',{slug,title:title.value.trim(),description:desc.value.trim(),exam_type:'telc',status:'draft'},{Prefer:'return=representation'});
      for(let i=0;i<maModules.length;i++){const [m,,s]=maModules[i];
        await sbRest('POST','mock_test_sections',{test_id:row.id,module:m,position:i,time_limit_s:s,instructions:'',enabled:true},{Prefer:'resolution=merge-duplicates,return=minimal'})}
      MA.test=row.id;maMain();
    }catch(e){msg.textContent='Saqlanmadi: '+maErr(e)}}});
  const root=maRoot();root.textContent='';
  root.append(h('div',{class:'lm-head'},h('button',{class:'b alt',type:'button',text:'← Ro‘yxat',onclick:()=>{MA.test=null;maMain()}}),h('h3',{text:'Yangi test'})),
    maSec('Asosiy ma’lumot',lmField('Nom *',title),lmField('Tavsif',desc)),msg,save);
}

/* Test editor: publish, module time limits, items per module (saved, AI drafts), preview. */
async function maEdit(id){
  const root=maRoot();root.textContent='';root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  const [t]=await sbRest('GET','mock_tests?id=eq.'+id+'&select=*');
  if(!t){MA.test=null;return maMain()}
  const secs=await sbRest('GET','mock_test_sections?test_id=eq.'+id+'&select=*&order=position.asc');
  const items=await sbRest('GET','mock_test_items?test_id=eq.'+id+'&select=*,mock_test_keys(correct,points)&order=position.asc');
  root.textContent='';
  const msg=maMsg('');
  const pub=h('button',{class:'b '+(t.status==='published'?'alt':''),type:'button',text:t.status==='published'?'Qoralamaga qaytarish':'Publish qilish',onclick:async()=>{
    const next=t.status==='published'?'draft':'published';
    if(next==='published'&&!items.length){msg.textContent='Avval kamida bitta savol qo‘shing.';msg.style.color='#ffb4b4';return}
    if(next==='published'&&!confirm('Bu testni foydalanuvchilarga chiqarasizmi?'))return;
    try{await sbRest('PATCH','mock_tests?id=eq.'+id,{status:next,published_at:next==='published'?new Date().toISOString():null,updated_at:new Date().toISOString()},{Prefer:'return=minimal'});maEditRefresh()}
    catch(e){msg.textContent=maErr(e);msg.style.color='#ffb4b4'}}});
  root.append(
    h('div',{class:'lm-head'},h('button',{class:'b alt',type:'button',text:'← Ro‘yxat',onclick:()=>{MA.test=null;maMain()}}),h('h3',{text:t.title})),
    h('div',{class:'lm-row'},h('span',{class:'lm-pill '+(t.status==='published'?'published':'draft'),text:t.status==='published'?'Nashr qilingan':'Qoralama'}),pub),
    msg);
  maModules.forEach(([m,label,def])=>{
    const sec=secs.find(s=>s.module===m);
    const mine=items.filter(i=>sec&&i.section_id===sec.id);
    root.append(maSec(label+' · '+mine.length+' savol',
      sec?maTimeBox(sec):h('p',{class:'tr',text:'Bu modul uchun qism topilmadi.'}),
      h('div',{},...mine.map(i=>maItemCard(i,id,sec.id))),
      maManualBox(id,sec,mine.length),
      m==='lesen'||m==='hoeren'?maAiBox(id,sec,m,t.title,mine.length):null));
  });
  root.append(h('p',{class:'tr',text:'Preview: yuqoridagi savollar foydalanuvchi ko‘radigan tartibda. To‘g‘ri javoblar faqat admin uchun ko‘rinadi.'}));
}
async function maEditRefresh(){await maMain()}

function maTimeBox(sec){
  const inp=h('input',{type:'number',class:'adb-in',min:'1',value:String(Math.round(sec.time_limit_s/60))});
  const msg=maMsg('');
  return h('div',{class:'lm-row'},lmField('Vaqt (daqiqa)',inp),
    h('button',{class:'b alt',type:'button',text:'Vaqtni saqlash',onclick:async()=>{
      const mins=Math.round(Number(inp.value));if(!(mins>0&&mins<=600)){msg.textContent='1–600 daqiqa kiriting.';return}
      try{await sbRest('PATCH','mock_test_sections?id=eq.'+sec.id,{time_limit_s:mins*60},{Prefer:'return=minimal'});msg.textContent='Saqlandi.'}
      catch(e){msg.textContent=maErr(e)}}}),msg);
}

function maItemCard(i,testId,secId){
  const key=(i.mock_test_keys&&i.mock_test_keys[0])||null;
  const correctIdx=key&&typeof key.correct==='number'?key.correct:null;
  const opts=Array.isArray(i.options)?i.options:[];
  return h('div',{class:'card',style:'margin:8px 0'},
    h('small',{class:'tr',text:'#'+i.position+' · '+(maTypes.find(t=>t[0]===i.item_type)||[i.item_type,i.item_type])[1]}),
    h('p',{text:i.prompt}),
    i.reading_text?h('details',{},h('summary',{text:'Matn / skript'}),h('p',{class:'tr',text:i.reading_text})):null,
    opts.length?h('ol',{type:'A'},...opts.map((o,idx)=>h('li',{style:idx===correctIdx?'color:#e7b94a;font-weight:700':''},tn(o+(idx===correctIdx?'  ✓':''))))):null,
    i.review_note?h('small',{class:'tr',text:'Eslatma: '+i.review_note}):null,
    h('button',{class:'b alt',type:'button',text:'O‘chirish',onclick:async()=>{
      if(!confirm('Bu savolni o‘chiraymi?'))return;
      try{await sbRest('DELETE','mock_test_items?id=eq.'+i.id,undefined,{Prefer:'return=minimal'});maEdit(testId)}
      catch(e){alert(maErr(e))}}}));
}

async function maSaveItem(testId,secId,position,draft){
  const [row]=await sbRest('POST','mock_test_items',{
    test_id:testId,section_id:secId,position,item_type:draft.item_type,prompt:draft.prompt,
    options:draft.options||[],reading_text:draft.reading_text||null,
    needs_review:!!draft.needs_review,review_note:draft.review_note||null},{Prefer:'return=representation'});
  if(draft.correct!==null&&draft.correct!==undefined){
    await sbRest('POST','mock_test_keys',{item_id:row.id,correct:draft.correct,points:draft.points||1},{Prefer:'resolution=merge-duplicates,return=minimal'});
  }
  return row;
}

/* Manual item: one question at a time, saved when the admin presses the button. */
function maManualBox(testId,sec,count){
  if(!sec)return h('p',{class:'tr',text:''});
  const type=h('select',{class:'adb-in'},...maTypes.map(([v,l])=>h('option',{value:v,text:l})));
  const prompt=h('textarea',{class:'adb-in lm-ta',rows:'3',placeholder:'Savol yoki topshiriq matni (German)'});
  const reading=h('textarea',{class:'adb-in lm-ta',rows:'3',placeholder:'Matn yoki skript (ixtiyoriy)'});
  const opts=h('textarea',{class:'adb-in lm-ta',rows:'4',placeholder:'Har bir variant alohida qatorda'});
  const correct=h('input',{type:'number',class:'adb-in',min:'1',placeholder:'To‘g‘ri variant raqami (masalan 2)'});
  const msg=maMsg('');
  const box=h('div',{class:'card',style:'margin-top:10px'},h('div',{class:'k',text:'Qo‘lda savol qo‘shish'}),
    lmField('Turi',type),lmField('Savol',prompt),lmField('Matn / skript',reading),lmField('Variantlar',opts),lmField('To‘g‘ri javob (raqam)',correct),msg,
    h('button',{class:'b',type:'button',text:'Savolni saqlash',onclick:async()=>{
      const t=type.value;const p=prompt.value.trim();
      if(p.length<3){msg.textContent='Savol matnini kiriting.';return}
      let options=[],ci=null;
      if(t==='single_choice'){
        options=opts.value.split('\n').map(s=>s.trim()).filter(Boolean);
        if(options.length<2){msg.textContent='Kamida 2 ta variant kiriting.';return}
        const n=Math.round(Number(correct.value));
        if(!(n>=1&&n<=options.length)){msg.textContent='To‘g‘ri variant raqamini to‘g‘ri kiriting.';return}
        ci=n-1;
      }
      try{await maSaveItem(testId,sec.id,count+1,{item_type:t,prompt:p,options,reading_text:reading.value.trim(),correct:ci,needs_review:false});maEdit(testId)}
      catch(e){msg.textContent=maErr(e)}}}));
  return h('details',{style:'margin-top:8px'},h('summary',{text:'+ Qo‘lda savol qo‘shish'}),box);
}

/* AI draft generator (Lesen, Hören). Drafts are shown for review; each one is saved only when the admin presses Save. */
function maAiBox(testId,sec,module,testTitle,count){
  const n=h('select',{class:'adb-in'},...[3,4,5,6,8,10].map(v=>h('option',{value:String(v),text:v+' ta savol'})));n.value='5';
  const topic=h('input',{type:'text',class:'adb-in',maxlength:'200',placeholder:'Mavzu (ixtiyoriy), masalan: Shahar hayoti'});
  const msg=maMsg('');
  const list=h('div',{});
  const gen=h('button',{class:'b',type:'button',text:'AI bilan yaratish',onclick:async()=>{
    gen.disabled=true;msg.textContent='AI yaratmoqda… bir necha soniya kuting.';msg.style.color='';list.textContent='';
    try{
      const res=await maFnPost('mock-generate',{module,count:Number(n.value),topic:topic.value.trim(),test_title:testTitle});
      msg.textContent=(res.disclaimer||'')+' Qolgan bugungi limit: '+res.remaining;
      res.items.forEach((d,idx)=>list.append(maDraftCard(d,testId,sec,count+idx+1,module)));
      if(!res.items.length)msg.textContent='AI savol qaytarmadi. Qayta urinib ko‘ring.';
    }catch(e){msg.textContent=maErr(e);msg.style.color='#ffb4b4'}
    finally{gen.disabled=false}}});
  const hint=module==='hoeren'
    ? 'Hören: AI skript va savollarni yaratadi. Audio fayl hozircha yuklanmaydi, shuning uchun skript matn sifatida saqlanadi.'
    : 'Lesen: AI matn va savollarni yaratadi. Har bir savolni tekshirib saqlang.';
  return h('details',{style:'margin-top:8px'},h('summary',{text:'✦ AI bilan yaratish'}),
    h('div',{class:'card',style:'margin-top:10px'},h('p',{class:'tr',text:hint}),
      h('div',{class:'lm-row'},lmField('Savollar soni',n),lmField('Mavzu',topic)),gen,msg,list));
}

function maDraftCard(d,testId,sec,position,module){
  const msg=maMsg('');
  const box=h('div',{class:'card',style:'margin:8px 0;border-color:#7c5cff'},
    h('small',{class:'tr',text:'AI qoralamasi · tekshirib saqlang'}),
    h('p',{text:d.prompt}),
    d.reading_text?h('details',{open:'',},h('summary',{text:module==='hoeren'?'Skript':'Matn'}),h('p',{class:'tr',text:d.reading_text})):null,
    h('ol',{type:'A'},...d.options.map(o=>h('li',{style:o===d.correct?'color:#e7b94a;font-weight:700':''},tn(o+(o===d.correct?'  ✓':''))))),
    h('small',{class:'tr',text:d.review_note}),
    !d.valid?h('p',{style:'color:#ffb4b4',text:'Diqqat: to‘g‘ri javob variantlar bilan mos emas. Saqlashdan oldin qo‘lda tuzating yoki o‘tkazib yuboring.'}):null,
    h('div',{class:'row'},
      h('button',{class:'b',type:'button',text:'Saqlash',onclick:async function(){
        this.disabled=true;
        try{
          const ci=d.options.indexOf(d.correct);
          await maSaveItem(testId,sec.id,position,{item_type:d.item_type,prompt:d.prompt,options:d.options,reading_text:d.reading_text,correct:ci>=0?ci:null,needs_review:true,review_note:d.review_note});
          box.style.opacity='.5';msg.textContent='Saqlandi.';
        }catch(e){this.disabled=false;msg.textContent=maErr(e);msg.style.color='#ffb4b4'}}}),
      h('button',{class:'b alt',type:'button',text:'O‘tkazib yuborish',onclick:()=>box.remove()})),
    msg);
  return box;
}
