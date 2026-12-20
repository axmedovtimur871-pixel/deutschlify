/* ---------- Lesson management (admin): 6 CEFR levels x 2 sub-levels x 12 lesson slots ----------
   Reads and writes go straight to the tables; row-level security allows only admin and super_admin to change them.
   Progression and grading are enforced on the server (lesson_is_unlocked, submit_test, save_video_progress). */
const LM={code:'',sub:'',status:'',q:'',sort:'order',page:0,per:12,rows:[],open:null};
const LM_LEVELS=['A1','A2','B1','B2','C1','C2'];
const LM_TYPES=[
  ['single_choice','Bitta to‘g‘ri javob'],['multiple_choice','Ko‘p to‘g‘ri javob'],['true_false','To‘g‘ri / Noto‘g‘ri'],
  ['fill_blank','Bo‘sh joyni to‘ldirish'],['translation','Tarjima'],['sentence_order','Gap tartibi']];
const lmTypeName=t=>(LM_TYPES.find(x=>x[0]===t)||[])[1]||t;
const lmSlotName=r=>r.course_code+'.'+r.sub_no+' · '+String(r.lesson_no).padStart(2,'0');

/* Status labels: Empty, Draft, Published, Updated (published, then edited later). */
function lmState(r){
  const filled=(r.title||'').trim()||r.video_youtube_id||r.video_path||r.vocab_path||r.qn>0||(r.description||'').trim();
  if(!filled)return 'empty';
  if(r.status!=='published')return 'draft';
  if(r.published_at&&r.updated_at&&(new Date(r.updated_at)-new Date(r.published_at))>60000)return 'updated';
  return 'published';
}
const LM_STATE_TEXT={empty:'Bo‘sh',draft:'Qoralama',published:'Nashr qilingan',updated:'Yangilangan'};
const lmDate=s=>s?new Date(s).toLocaleString('uz-UZ',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';

async function lmLoad(){
  const lessons=await sbRest('GET','lessons?select=id,lesson_no,title,description,status,updated_at,published_at,video_youtube_id,video_path,vocab_path,module_id,modules(sub_no,course_id,courses(code,position),position)&lesson_no=not.is.null');
  const qs=await sbRest('GET','questions?select=id,lesson_id');
  const cnt={};(qs||[]).forEach(q=>{cnt[q.lesson_id]=(cnt[q.lesson_id]||0)+1});
  LM.rows=(lessons||[]).map(l=>({id:l.id,lesson_no:l.lesson_no,title:l.title||'',description:l.description||'',status:l.status,
    updated_at:l.updated_at,published_at:l.published_at,video_youtube_id:l.video_youtube_id,video_path:l.video_path,vocab_path:l.vocab_path,
    course_code:l.modules.courses.code,sub_no:l.modules.sub_no,cpos:l.modules.courses.position,mpos:l.modules.position,qn:cnt[l.id]||0}))
    .sort((a,b)=>a.cpos-b.cpos||a.mpos-b.mpos||a.lesson_no-b.lesson_no);
}

function lmRoot(){return $('lm')}

/* Overview: sub-level progress cards, filters, table with pagination and sorting. */
function lmOverview(){
  const root=lmRoot();root.textContent='';
  root.append(h('div',{class:'lm-head'},h('h3',{text:'Darslar boshqaruvi'}),
    h('small',{class:'tr',text:'Daraja → kichik daraja → dars slotini tanlang va tahrirlang.'})));
  const grid=h('div',{class:'lm-subgrid'});
  LM_LEVELS.forEach(code=>{
    [1,2].forEach(sub=>{
      const rows=LM.rows.filter(r=>r.course_code===code&&r.sub_no===sub);
      const pub=rows.filter(r=>r.status==='published').length;
      const pct=rows.length?Math.round(pub/rows.length*100):0;
      const card=h('button',{class:'lm-sub',type:'button',onclick:()=>{LM.code=code;LM.sub=String(sub);LM.page=0;lmOverview()}},
        h('div',{class:'lm-sub-top'},h('b',{text:code+'.'+sub}),h('span',{class:'lm-count',text:pub+' / 12'})),
        h('div',{class:'lm-bar'},h('i',{style:'width:'+pct+'%'})),
        h('small',{class:'tr',text:pct===100?'Hammasi nashr qilingan':'Nashr qilingan darslar'}));
      grid.append(card);
    });
  });
  root.append(grid);

  const lvl=h('select',{class:'adb-in','aria-label':'Daraja'},h('option',{value:'',text:'Barcha darajalar'}),...LM_LEVELS.map(c=>h('option',{value:c,text:c})));
  lvl.value=LM.code;
  const sub=h('select',{class:'adb-in','aria-label':'Kichik daraja'},h('option',{value:'',text:'Barcha kichik darajalar'}),h('option',{value:'1',text:'.1'}),h('option',{value:'2',text:'.2'}));
  sub.value=LM.sub;
  const st=h('select',{class:'adb-in','aria-label':'Holat'},h('option',{value:'',text:'Barcha holatlar'}),
    ...Object.keys(LM_STATE_TEXT).map(k=>h('option',{value:k,text:LM_STATE_TEXT[k]})));
  st.value=LM.status;
  const q=h('input',{type:'search',class:'adb-in',placeholder:'Sarlavha bo‘yicha qidirish',value:LM.q,'aria-label':'Qidirish'});
  const sort=h('select',{class:'adb-in','aria-label':'Saralash'},h('option',{value:'order',text:'Dars tartibi'}),h('option',{value:'updated',text:'Oxirgi yangilanish'}),h('option',{value:'title',text:'Sarlavha'}));
  sort.value=LM.sort;
  const apply=()=>{LM.code=lvl.value;LM.sub=sub.value;LM.status=st.value;LM.q=q.value.trim();LM.sort=sort.value;LM.page=0;lmOverview()};
  [lvl,sub,st,sort].forEach(x=>x.onchange=apply);
  q.onkeydown=e=>{if(e.key==='Enter')apply()};
  root.append(h('div',{class:'adb-filters'},lvl,sub,st,q,sort,h('button',{class:'b alt',type:'button',text:'Qidirish',onclick:apply})));

  let rows=LM.rows.filter(r=>(!LM.code||r.course_code===LM.code)&&(!LM.sub||String(r.sub_no)===LM.sub)&&(!LM.status||lmState(r)===LM.status)
    &&(!LM.q||(r.title||'').toLowerCase().includes(LM.q.toLowerCase())));
  if(LM.sort==='updated')rows=rows.slice().sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
  if(LM.sort==='title')rows=rows.slice().sort((a,b)=>(a.title||'').localeCompare(b.title||''));
  const pages=Math.max(1,Math.ceil(rows.length/LM.per));LM.page=Math.min(LM.page,pages-1);
  const slice=rows.slice(LM.page*LM.per,LM.page*LM.per+LM.per);

  const body=slice.map(r=>{
    const st=lmState(r);
    return h('tr',null,
      h('td',{text:lmSlotName(r)}),
      h('td',null,h('b',{text:r.title||'(nomsiz)'}),h('div',{class:'tr',text:r.description?r.description.slice(0,60):''})),
      h('td',{text:(r.video_youtube_id||r.video_path)?'Bor':'Yo‘q'}),
      h('td',{text:r.vocab_path?'Bor':'Yo‘q'}),
      h('td',{text:r.qn?r.qn+' savol':'Yo‘q'}),
      h('td',null,h('span',{class:'lm-pill '+st,text:LM_STATE_TEXT[st]})),
      h('td',{text:lmDate(r.updated_at)}),
      h('td',null,h('button',{class:'b alt',type:'button',text:'Tahrirlash',onclick:()=>lmEdit(r.id)})));
  });
  const head=h('tr',null,...['№','Dars','Video','Lug‘at PDF','Test','Holat','Yangilangan',''].map(t=>h('th',{text:t})));
  const tbl=h('div',{class:'lm-tw'},h('table',{class:'lm-table'},h('thead',null,head),h('tbody',null,...body)));
  root.append(tbl);
  if(!rows.length)root.append(h('div',{class:'emp'},h('span',{class:'emp-img emp-no-results','aria-hidden':'true'}),h('p',{class:'tr',text:'Bu filtr bo‘yicha dars slotlari topilmadi.'})));
  root.append(h('div',{class:'adb-pager'},
    h('button',{class:'b alt',type:'button',text:'← Oldingi',...(LM.page<=0?{disabled:''}:{}),onclick:()=>{LM.page--;lmOverview()}}),
    h('span',{class:'tr',text:(LM.page+1)+' / '+pages+' · jami '+rows.length}),
    h('button',{class:'b alt',type:'button',text:'Keyingi →',...(LM.page>=pages-1?{disabled:''}:{}),onclick:()=>{LM.page++;lmOverview()}})));
}

/* ---------- Editor: A basic, B video, C vocabulary, D test, E publishing ---------- */
async function lmEdit(id){
  const root=lmRoot();root.textContent='';
  const [l]=await sbRest('GET','lessons?id=eq.'+id+'&select=*,modules(sub_no,courses(code))');
  const qs=await sbRest('GET','questions?lesson_id=eq.'+id+'&select=*&order=position.asc');
  const keys=qs.length?await sbRest('GET','question_keys?select=question_id,correct&question_id=in.('+qs.map(q=>q.id).join(',')+')'):[];
  const keyOf={};keys.forEach(k=>{keyOf[k.question_id]=k.correct});
  const slot=lmSlotName({course_code:l.modules.courses.code,sub_no:l.modules.sub_no,lesson_no:l.lesson_no});
  const msg=h('p',{class:'tr adb-msg',text:''});
  const back=h('button',{class:'b alt',type:'button',text:'← Darslar ro‘yxati',onclick:()=>lmOverview()});

  /* A */
  const title=h('input',{type:'text',class:'adb-in',maxlength:'160',value:l.title||'',placeholder:'Dars sarlavhasi'});
  const desc=h('textarea',{class:'adb-in lm-ta',rows:'3',maxlength:'600',placeholder:'Qisqa tavsif'});desc.value=l.description||'';
  const lvlTxt=h('b',{text:l.modules.courses.code+' · '+l.modules.courses.code+'.'+l.modules.sub_no});
  const numTxt=h('b',{text:'Dars '+l.lesson_no+' / 12'});
  const stSel=h('select',{class:'adb-in'},h('option',{value:'draft',text:'Qoralama (yashirin)'}),h('option',{value:'published',text:'Nashr qilingan'}));
  stSel.value=l.status;
  const secA=lmSec('A. Asosiy ma’lumot',
    lmField('Dars sarlavhasi *',title),lmField('Tavsif',desc),
    h('div',{class:'lm-row'},h('div',null,h('small',{class:'tr',text:'Daraja'}),lvlTxt),h('div',null,h('small',{class:'tr',text:'Kichik daraja'}),h('b',{text:String(l.modules.sub_no)})),h('div',null,h('small',{class:'tr',text:'Dars raqami'}),numTxt)),
    lmField('Nashr holati',stSel));

  /* B */
  const yt=h('input',{type:'text',class:'adb-in',placeholder:'YouTube havolasi yoki ID',value:l.video_youtube_id?'https://youtu.be/'+l.video_youtube_id:''});
  const vfile=h('input',{type:'file',accept:'video/mp4,video/webm',class:'adb-in'});
  const thr=h('input',{type:'number',min:'1',max:'100',class:'adb-in',value:String(l.completion_threshold)});
  const vprev=h('div',{class:'lm-prev'});
  const showVideo=()=>{vprev.textContent='';
    if(l.video_youtube_id){const f=document.createElement('iframe');f.className='course-frame';f.src='https://www.youtube-nocookie.com/embed/'+l.video_youtube_id;f.allowFullscreen=true;vprev.append(f)}
    else if(l.video_path){const v=document.createElement('video');v.className='course-frame';v.controls=true;v.src=SB_URL+'/storage/v1/object/public/lesson-videos/'+l.video_path;vprev.append(v)}
    else vprev.append(h('p',{class:'tr',text:'Video yo‘q.'}))};
  showVideo();
  const secB=lmSec('B. Video',
    lmField('YouTube havolasi',yt),
    lmField('Yoki fayl yuklash (mp4/webm, 500 MB gacha)',h('div',{class:'lm-row'},vfile,h('button',{class:'b alt',type:'button',text:'Yuklash',onclick:()=>lmUploadVideo(l,vfile,msg)}))),
    lmField('Tugallash chegarasi (% ko‘rilgan vaqt)',thr),
    vprev);

  /* C */
  const pdfInfo=h('p',{class:'tr',text:l.vocab_path?'Joriy fayl: '+l.vocab_path.split('/').pop():'Lug‘at PDF yuklanmagan.'});
  const pdfFile=h('input',{type:'file',accept:'application/pdf',class:'adb-in'});
  const dl=h('input',{type:'checkbox'});dl.checked=!!l.vocab_downloadable;
  const pdfPrev=h('div',{class:'lm-prev'});
  const secC=lmSec('C. Lug‘at fayli (PDF)',
    pdfInfo,
    lmField('Yuklash yoki almashtirish',h('div',{class:'lm-row'},pdfFile,
      h('button',{class:'b alt',type:'button',text:'Yuklash / almashtirish',onclick:()=>lmUploadPdf(l,pdfFile,msg)}),
      h('button',{class:'b alt',type:'button',text:'Olib tashlash',onclick:()=>lmRemovePdf(l,msg)}))),
    h('div',{class:'lm-row'},h('button',{class:'b alt',type:'button',text:'Oldindan ko‘rish',onclick:()=>lmPreviewPdf(l,pdfPrev,msg)}),
      h('label',{class:'adb-chk'},dl,h('span',{text:' Yuklab olishga ruxsat'}))),
    pdfPrev);

  /* D */
  const passIn=h('input',{type:'number',min:'1',max:'100',class:'adb-in',value:String(l.pass_percent)});
  const attIn=h('input',{type:'number',min:'0',max:'20',class:'adb-in',value:String(l.max_attempts)});
  const qlist=h('div',{class:'lm-qlist'});
  const questions=qs.map(q=>({id:q.id,type:q.type,prompt:q.prompt,options:q.options||[],points:q.points,explanation:q.explanation_uz||'',correct:keyOf[q.id]}));
  function drawQs(){
    qlist.textContent='';
    if(!questions.length)qlist.append(h('p',{class:'tr',text:'Hozircha savol yo‘q. Quyida qo‘lda qo‘shing yoki fayl import qiling.'}));
    questions.forEach((q,i)=>qlist.append(h('div',{class:'lm-q'},
      h('div',{class:'lm-qh'},h('b',{text:(i+1)+'. '+lmTypeName(q.type)+' · '+q.points+' ball'}),
        h('button',{class:'linkb',type:'button',text:'O‘chirish',onclick:async()=>{if(!confirm('Savol o‘chiriladi. Davom etasizmi?'))return;
          try{if(q.id)await sbRest('DELETE','questions?id=eq.'+q.id,null,{Prefer:'return=minimal'});questions.splice(i,1);drawQs()}catch(e){msg.textContent=adbErr(e)}}})),
      h('div',{text:q.prompt}),
      h('small',{class:'tr',text:'Javob: '+lmAnswerText(q)}),
      q.explanation?h('small',{class:'tr',text:'Izoh: '+q.explanation}):'')));
  }
  drawQs();
  const addBox=lmQuestionForm(q=>{questions.push(q);drawQs()},msg);
  const impFile=h('input',{type:'file',accept:'.csv,.json,application/json,text/csv',class:'adb-in'});
  const impBox=h('div',{class:'lm-prev'});
  impFile.onchange=async()=>{
    impBox.textContent='';
    try{
      const items=lmParseImport(await impFile.files[0].text(),impFile.files[0].name);
      impBox.append(h('p',{class:'tr',text:items.length+' ta savol topildi. Tekshirib, qo‘shing:'}));
      items.forEach(q=>impBox.append(h('div',{class:'lm-q'},h('b',{text:lmTypeName(q.type)+' · '+q.points+' ball'}),h('div',{text:q.prompt}),h('small',{class:'tr',text:'Javob: '+lmAnswerText(q)}))));
      impBox.append(h('button',{class:'b',type:'button',text:'Hammasini qo‘shish',onclick:()=>{items.forEach(q=>questions.push(q));drawQs();impBox.textContent='';toast(items.length+' ta savol qo‘shildi (saqlash kerak)')}}));
    }catch(e){impBox.append(h('p',{class:'course-warn',text:'Fayl noto‘g‘ri: '+(e.message||'format')}))}
  };
  const secD=lmSec('D. Test',
    h('div',{class:'lm-row'},lmField('O‘tish foizi (standart 50)',passIn),lmField('Urinishlar (0 = cheksiz)',attIn)),
    qlist,addBox,
    lmField('Fayldan import (CSV yoki JSON)',h('div',{class:'lm-row'},impFile)),
    impBox);

  /* E */
  const saveBtn=h('button',{class:'b alt',type:'button',text:'Qoralama sifatida saqlash',onclick:()=>lmSave(l,{title,desc,yt,thr,passIn,attIn,stSel:null,dl,draft:true,questions},msg)});
  const pubBtn=h('button',{class:'b',type:'button',text:'Nashr qilish',onclick:()=>lmSave(l,{title,desc,yt,thr,passIn,attIn,stSel:'published',dl,draft:false,questions},msg)});
  const unpubBtn=h('button',{class:'b alt',type:'button',text:'Nashrdan olish',onclick:()=>lmSave(l,{title,desc,yt,thr,passIn,attIn,stSel:'draft',dl,draft:true,questions},msg)});
  const prevBtn=h('button',{class:'b alt',type:'button',text:'O‘quvchi ko‘rinishi',onclick:()=>{nav('stulesson',l.id)}});
  const secE=lmSec('E. Nashr',
    h('div',{class:'lm-row'},h('span',{class:'lm-pill '+lmState(l),text:LM_STATE_TEXT[lmState(l)]}),
      h('small',{class:'tr',text:'Oxirgi yangilanish: '+lmDate(l.updated_at)+(l.published_at?' · Nashr: '+lmDate(l.published_at):'')})),
    h('div',{class:'lm-row'},saveBtn,pubBtn,unpubBtn,prevBtn));

  root.append(h('div',{class:'lm-head'},back,h('h3',{text:'Dars '+slot})),msg,secA,secB,secC,secD,secE);
}

function lmSec(title,...kids){return h('section',{class:'card lm-sec'},h('h4',{text:title}),...kids)}
function lmField(label,input){return h('label',{class:'lm-field'},h('small',{class:'tr',text:label}),input)}
function lmAnswerText(q){
  const k=q.correct;
  if(k===undefined||k===null)return '—';
  if(q.type==='single_choice')return (q.options[k]??'?');
  if(q.type==='multiple_choice')return (Array.isArray(k)?k:[]).map(i=>q.options[i]).join(', ');
  if(q.type==='true_false')return k?'To‘g‘ri':'Noto‘g‘ri';
  if(q.type==='sentence_order')return (Array.isArray(k)?k:[]).map(i=>q.options[i]).join(' ');
  return Array.isArray(k)?k.join(' | '):String(k);
}

/* Question form: manual entry for every type. Answer keys are stored in question_keys (admin only). */
function lmQuestionForm(onAdd,msg){
  const type=h('select',{class:'adb-in'},...LM_TYPES.map(([v,t])=>h('option',{value:v,text:t})));
  const prompt=h('input',{type:'text',class:'adb-in',placeholder:'Savol matni'});
  const opts=h('textarea',{class:'adb-in lm-ta',rows:'4',placeholder:'Har qatorda bittadan variant (tartib muhim: sentence_order uchun so‘zlar aralash yozing)'});
  const ans=h('input',{type:'text',class:'adb-in',placeholder:'Javob'});
  const hint=h('small',{class:'tr',text:''});
  const pts=h('input',{type:'number',min:'0',max:'100',class:'adb-in',value:'1'});
  const expl=h('input',{type:'text',class:'adb-in',placeholder:'Izoh (ixtiyoriy)'});
  const hints={single_choice:'Javob: to‘g‘ri variant raqami (1, 2, 3…)',multiple_choice:'Javob: to‘g‘ri variantlar raqamlari, vergul bilan (1,3)',
    true_false:'Javob: to‘g‘ri yoki noto‘g‘ri',fill_blank:'Javob: to‘g‘ri javoblar, | bilan ajrating (bin|ist)',
    translation:'Javob: qabul qilinadigan tarjimalar, | bilan ajrating',sentence_order:'Javob: to‘g‘ri tartibdagi variant raqamlari (2,1,3)'};
  const refresh=()=>{
    const t=type.value;
    opts.style.display=(t==='true_false'||t==='fill_blank'||t==='translation')?'none':'';
    ans.style.display=t==='true_false'?'none':'';
    hint.textContent=hints[t]||'';
  };
  type.onchange=refresh;refresh();
  const trueSel=h('select',{class:'adb-in'},h('option',{value:'true',text:'To‘g‘ri'}),h('option',{value:'false',text:'Noto‘g‘ri'}));
  const add=h('button',{class:'b',type:'button',text:'Savolni qo‘shish',onclick:()=>{
    msg.textContent='';
    try{const q=lmBuildQuestion(type.value,prompt.value,opts.value,ans.value,trueSel.value,pts.value,expl.value);
      onAdd(q);prompt.value='';opts.value='';ans.value='';expl.value='';pts.value='1';
    }catch(e){msg.textContent=e.message}
  }});
  return h('div',{class:'lm-addq'},h('b',{text:'Yangi savol'}),
    lmField('Turi',type),lmField('Savol',prompt),lmField('Variantlar',opts),lmField('Javob',h('div',null,ans,trueSel)),hint,
    h('div',{class:'lm-row'},lmField('Ball',pts),lmField('Izoh',expl)),add);
}

/* Builds a question with its key from form values. Throws a readable error on bad input. */
function lmBuildQuestion(type,prompt,optsText,ansText,tf,pts,expl){
  prompt=(prompt||'').trim();if(!prompt)throw new Error('Savol matni kerak.');
  const points=parseInt(pts,10);if(!(points>=0&&points<=100))throw new Error('Ball 0 dan 100 gacha bo‘lsin.');
  const options=(optsText||'').split('\n').map(s=>s.trim()).filter(Boolean);
  let correct;
  if(type==='true_false')correct=tf==='true';
  else if(type==='fill_blank'||type==='translation'){
    correct=(ansText||'').split('|').map(s=>s.trim()).filter(Boolean);
    if(!correct.length)throw new Error('Kamida bitta to‘g‘ri javob kiriting.');
  } else {
    if(options.length<2)throw new Error('Kamida 2 ta variant kiriting.');
    const nums=(ansText||'').split(/[,\s]+/).filter(Boolean).map(n=>parseInt(n,10));
    if(!nums.length||nums.some(n=>!(n>=1&&n<=options.length)))throw new Error('Javob raqamlari 1 dan '+options.length+' gacha bo‘lsin.');
    if(type==='single_choice'){if(nums.length!==1)throw new Error('Bitta javob raqamini kiriting.');correct=nums[0]-1}
    else if(type==='multiple_choice')correct=[...new Set(nums.map(n=>n-1))].sort((a,b)=>a-b);
    else correct=nums.map(n=>n-1); /* sentence_order: the order of option indexes */
    if(type==='sentence_order'&&correct.length!==options.length)throw new Error('Tartib uchun barcha variant raqamini kiriting.');
  }
  return {id:null,type,prompt,options:(type==='true_false'||type==='fill_blank'||type==='translation')?[]:options,points,explanation:(expl||'').trim(),correct};
}

/* Import: CSV (type,prompt,options,answer,points,explanation; options separated by |) or JSON array. */
function lmParseImport(text,name){
  const isJson=/\.json$/i.test(name)||text.trim().startsWith('[');
  const rows=isJson?JSON.parse(text):lmCsv(text);
  if(!Array.isArray(rows)||!rows.length)throw new Error('Savollar topilmadi.');
  return rows.map((r,i)=>{
    const type=String(r.type||'').trim();
    if(!LM_TYPES.some(x=>x[0]===type))throw new Error((i+1)+'-qatorda noto‘g‘ri tur: '+type);
    const opts=Array.isArray(r.options)?r.options.join('\n'):String(r.options||'').split('|').join('\n');
    const ans=Array.isArray(r.answer)?r.answer.join(type==='fill_blank'||type==='translation'?'|':','):String(r.answer??'');
    try{return lmBuildQuestion(type,r.prompt,opts,ans,String(r.answer).toLowerCase()==='false'?'false':'true',r.points??1,r.explanation||'')}
    catch(e){throw new Error((i+1)+'-savol: '+e.message)}
  });
}
function lmCsv(text){
  const lines=text.replace(/\r/g,'').split('\n').filter(l=>l.trim());
  const cells=l=>{const out=[];let cur='',q=false;for(let i=0;i<l.length;i++){const c=l[i];
    if(q){if(c==='"'&&l[i+1]==='"'){cur+='"';i++}else if(c==='"')q=false;else cur+=c}
    else if(c==='"')q=true;else if(c===','){out.push(cur);cur=''}else cur+=c}out.push(cur);return out.map(s=>s.trim())};
  const head=cells(lines[0]).map(s=>s.toLowerCase());
  return lines.slice(1).map(l=>{const v=cells(l);const o={};head.forEach((k,i)=>o[k]=v[i]??'');return o});
}

async function lmUploadVideo(l,input,msg){
  const f=input.files&&input.files[0];if(!f){msg.textContent='Avval fayl tanlang.';return}
  if(f.size>500*1024*1024){msg.textContent='Fayl 500 MB dan katta.';return}
  msg.textContent='Video yuklanmoqda…';
  try{
    const tk=await cloud.token();const p='lessons/'+l.id+'.mp4';
    const r=await fetch(SB_URL+'/storage/v1/object/lesson-videos/'+p,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+tk,'x-upsert':'true','Content-Type':f.type||'video/mp4'},body:f});
    if(!r.ok)throw new Error('upload '+r.status);
    await sbRest('PATCH','lessons?id=eq.'+l.id,{video_path:p,video_youtube_id:null,updated_at:new Date().toISOString()},{Prefer:'return=minimal'});
    msg.textContent='Video saqlandi.';toast('Video yuklandi');lmEdit(l.id);
  }catch(e){msg.textContent='Video yuklanmadi: '+adbErr(e)}
}
async function lmUploadPdf(l,input,msg){
  const f=input.files&&input.files[0];if(!f){msg.textContent='Avval PDF tanlang.';return}
  if(f.type!=='application/pdf'){msg.textContent='Faqat PDF fayl.';return}
  msg.textContent='PDF yuklanmoqda…';
  try{
    const tk=await cloud.token();const p='lessons/'+l.id+'.pdf';
    const r=await fetch(SB_URL+'/storage/v1/object/lesson-materials/'+p,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+tk,'x-upsert':'true','Content-Type':'application/pdf'},body:f});
    if(!r.ok)throw new Error('upload '+r.status);
    await sbRest('PATCH','lessons?id=eq.'+l.id,{vocab_path:p,updated_at:new Date().toISOString()},{Prefer:'return=minimal'});
    toast('PDF yuklandi');lmEdit(l.id);
  }catch(e){msg.textContent='PDF yuklanmadi: '+adbErr(e)}
}
async function lmRemovePdf(l,msg){
  if(!l.vocab_path){msg.textContent='PDF yo‘q.';return}
  if(!confirm('Lug‘at PDF olib tashlanadi. Davom etasizmi?'))return;
  try{
    const tk=await cloud.token();
    await fetch(SB_URL+'/storage/v1/object/lesson-materials/'+l.vocab_path,{method:'DELETE',headers:{apikey:SB_KEY,Authorization:'Bearer '+tk}});
    await sbRest('PATCH','lessons?id=eq.'+l.id,{vocab_path:null,updated_at:new Date().toISOString()},{Prefer:'return=minimal'});
    toast('PDF olib tashlandi');lmEdit(l.id);
  }catch(e){msg.textContent='Olib tashlanmadi: '+adbErr(e)}
}
async function lmPreviewPdf(l,box,msg){
  if(!l.vocab_path){msg.textContent='PDF yo‘q.';return}
  box.textContent='Yuklanmoqda…';
  try{
    const tk=await cloud.token();
    const r=await fetch(SB_URL+'/storage/v1/object/authenticated/lesson-materials/'+l.vocab_path,{headers:{apikey:SB_KEY,Authorization:'Bearer '+tk}});
    if(!r.ok)throw new Error('pdf '+r.status);
    const url=URL.createObjectURL(await r.blob());
    box.textContent='';const fr=document.createElement('iframe');fr.className='lm-pdf';fr.src=url;box.append(fr);
  }catch(e){box.textContent='';msg.textContent='PDF ochilmadi: '+adbErr(e)}
}

/* Save: validates publish rules, writes lesson fields, and replaces the question list with the form contents. */
async function lmSave(l,f,msg){
  msg.textContent='';
  const publish=f.stSel==='published';
  const titleV=f.title.value.trim();
  if(!titleV){msg.textContent='Sarlavha kiritilishi kerak.';return}
  const raw=f.yt.value.trim();let yt=null;
  if(raw){const m=raw.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/)||raw.match(/^([A-Za-z0-9_-]{11})$/);if(!m){msg.textContent='YouTube havolasi noto‘g‘ri.';return}yt=m[1]}
  const thr=parseInt(f.thr.value,10),pass=parseInt(f.passIn.value,10),att=parseInt(f.attIn.value,10);
  if(!(thr>=1&&thr<=100)){msg.textContent='Tugallash chegarasi 1 dan 100 gacha bo‘lsin.';return}
  if(!(pass>=1&&pass<=100)){msg.textContent='O‘tish foizi 1 dan 100 gacha bo‘lsin.';return}
  if(!(att>=0&&att<=20)){msg.textContent='Urinishlar 0 dan 20 gacha bo‘lsin.';return}
  const hasVideo=!!(yt||l.video_path)&&!(raw===''&&!yt&&!l.video_path);
  const current=await sbRest('GET','lessons?id=eq.'+l.id+'&select=video_path,vocab_path');
  const cur=current&&current[0]||{};
  const videoPath=yt?null:(cur.video_path||null);
  if(publish){
    if(!f.questions.length){msg.textContent='Nashr qilish uchun kamida bitta test savoli kerak.';return}
    if(!(yt||videoPath||cur.vocab_path)){msg.textContent='Nashr qilish uchun video yoki lug‘at PDF kerak.';return}
  }
  const now=new Date().toISOString();
  try{
    const patch={title:titleV,description:f.desc.value.trim(),video_youtube_id:yt,video_path:videoPath,completion_threshold:thr,
      pass_percent:pass,max_attempts:att,vocab_downloadable:f.dl.checked,status:publish?'published':'draft',updated_at:now};
    if(publish&&!l.published_at)patch.published_at=now;
    if(!publish&&!f.draft)patch.status='draft';
    await sbRest('PATCH','lessons?id=eq.'+l.id,patch,{Prefer:'return=minimal'});
    /* questions: insert new ones, keep existing ones (their keys are upserted) */
    for(const q of f.questions){
      if(q.id){continue}
      const ins=await sbRest('POST','questions',{lesson_id:l.id,type:q.type,prompt:q.prompt,options:q.options,explanation_uz:q.explanation||null,position:f.questions.indexOf(q)+1,points:q.points},{Prefer:'return=representation'});
      q.id=ins[0].id;
      await sbRest('POST','question_keys',{question_id:q.id,correct:q.correct},{Prefer:'resolution=merge-duplicates,return=minimal'});
    }
    toast(publish?'Nashr qilindi':'Saqlandi');
    lmLoad().then(()=>lmEdit(l.id));
  }catch(e){msg.textContent='Saqlanmadi: '+adbErr(e)}
}

/* Entry point from the sidebar. */
async function lmMain(){
  const root=lmRoot();if(!root)return;
  root.textContent='';root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{await lmLoad();if(LM.open)lmEdit(LM.open);else lmOverview()}
  catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}
