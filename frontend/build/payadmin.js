/* ---------- Payments & subscriptions (admin) ----------
   Approval, rejection, refund and subscription changes run as database functions that record the acting admin.
   The admin screens only collect input and show the database result. */
const PA={tab:'pay',st:'pending',plan:'',from:'',to:''};
const PA_STATUS={pending:'Kutilmoqda',approved:'Tasdiqlangan',rejected:'Rad etilgan',refunded:'Qaytarilgan'};
function paRoot(){return $('payadm')}
function paBtn(txt,fn,cls){return h('button',{class:cls||'b alt',type:'button',text:txt,onclick:fn})}

async function payMain(){
  const root=paRoot();if(!root)return;
  root.textContent='';
  root.append(h('div',{class:'lm-head'},h('h3',{text:'To‘lovlar va obunalar'})),
    h('div',{class:'pa-tabs'},...[['pay','To‘lovlar'],['subs','Obunalar'],['plans','Tariflar'],['offers','Chegirmalar'],['wheel','Omad g‘ildiragi'],['methods','To‘lov usullari']].map(([k,t])=>
      h('button',{class:'pl-tab'+(PA.tab===k?' on':''),type:'button',text:t,onclick:()=>{PA.tab=k;payMain()}}))));
  const body=h('div',{class:'pa-body'});root.append(body);
  try{
    if(PA.tab==='pay')await paPayments(body);
    else if(PA.tab==='subs')await paSubs(body);
    else if(PA.tab==='plans')await paPlans(body);
    else if(PA.tab==='offers')await paOffers(body);
    else if(PA.tab==='wheel')await paWheel(body);
    else await paMethods(body);
  }catch(e){body.textContent='';body.append(h('p',{class:'tr',text:adbErr(e)}))}
}

/* Overview cards and the payment requests table with filters */
async function paPayments(body){
  const ov=await sbRest('POST','rpc/payments_overview',{});
  const plans=await sbRest('GET','subscription_plans?select=id,name&order=sort_order.asc');
  body.append(h('div',{class:'adb-kpis'},
    adbKpi('Jami so‘rovlar',adbNum(ov.total),'blue'),adbKpi('Kutilmoqda',adbNum(ov.pending),'amber'),
    adbKpi('Tasdiqlangan',adbNum(ov.approved),'green'),adbKpi('Rad etilgan',adbNum(ov.rejected),'violet'),
    adbKpi('Faol obunalar',adbNum(ov.active_subs),'teal'),adbKpi('Muddati tugagan',adbNum(ov.expired_subs),'blue'),
    adbKpi('Tasdiqlangan daromad',pmUzs(ov.revenue),'green')));
  const mailMsg=h('small',{class:'tr',text:''});
  const sendMail=async(quiet)=>{
    try{const tk=await cloud.token();
      const r=await fetch(SB_URL+'/functions/v1/send-email',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+tk,'Content-Type':'application/json'},body:'{}'});
      const d=await r.json().catch(()=>({}));
      if(r.status===503)mailMsg.textContent='Email xizmati sozlanmagan (RESEND_API_KEY).';
      else if(!r.ok)mailMsg.textContent='Email yuborilmadi (xato '+r.status+').';
      else mailMsg.textContent='Email: yuborildi '+(d.sent||0)+', xato '+(d.failed||0)+'.';
    }catch(e){if(!quiet)mailMsg.textContent='Email yuborilmadi.'}};
  const mailBtn=paBtn('Emailni yuborish',()=>sendMail(false));
  body.append(h('div',{class:'lm-row'},mailBtn,mailMsg));
  sendMail(true);
  const st=h('select',{class:'adb-in'},...Object.keys(PA_STATUS).map(k=>h('option',{value:k,text:PA_STATUS[k]})));st.value=PA.st;
  const pl=h('select',{class:'adb-in'},h('option',{value:'',text:'Barcha tariflar'}),...plans.map(p=>h('option',{value:p.id,text:p.name})));pl.value=PA.plan;
  const from=h('input',{type:'date',class:'adb-in',value:PA.from}),to=h('input',{type:'date',class:'adb-in',value:PA.to});
  const list=h('div',{class:'lm-qlist'});
  const load=async()=>{
    PA.st=st.value;PA.plan=pl.value;PA.from=from.value;PA.to=to.value;
    list.textContent='';list.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
    let q='payment_requests?select=*,profiles(email,full_name),subscription_plans(name)&order=created_at.desc&limit=100';
    if(PA.st)q+='&status=eq.'+PA.st;
    if(PA.plan)q+='&plan_id=eq.'+PA.plan;
    if(PA.from)q+='&created_at=gte.'+new Date(PA.from+'T00:00:00').toISOString();
    if(PA.to)q+='&created_at=lt.'+new Date(new Date(PA.to+'T00:00:00').getTime()+86400000).toISOString();
    const rows=await sbRest('GET',q);
    list.textContent='';
    if(!rows.length)list.append(h('p',{class:'tr',text:'Bu filtr bo‘yicha so‘rov yo‘q.'}));
    rows.forEach(r=>list.append(h('div',{class:'pa-row'},
      h('div',null,h('b',{text:(r.profiles||{}).full_name||'(ismsiz)'}),h('div',{class:'tr',text:(r.profiles||{}).email||''}),
        h('small',{class:'tr',text:pmDate(r.created_at)+(r.transaction_id?' · TXN: '+r.transaction_id:'')})),
      h('div',null,h('div',{text:(r.subscription_plans||{}).name||r.plan_snapshot.name}),h('b',{text:pmUzs(r.amount_uzs)})),
      h('span',{class:'lm-pill s-'+r.status,text:PA_STATUS[r.status]}),
      h('div',{class:'pa-act'},paBtn('Ko‘rish',()=>paReview(r))))));
  };
  st.onchange=load;pl.onchange=load;from.onchange=load;to.onchange=load;
  body.append(h('div',{class:'adb-filters'},st,pl,from,to,paBtn('Yangilash',load)),list);
  load();
}

/* Review: large screenshot, payment data, approve or reject with reason. */
async function paReview(r){
  const ov=h('div',{class:'pa-ov'});
  const box=h('div',{class:'pa-modal card'});
  const close=()=>ov.remove();
  const shot=h('div',{class:'pa-shot',text:'Yuklanmoqda…'});
  const msg=h('p',{class:'tr adb-msg',text:''});
  const reason=h('input',{type:'text',class:'adb-in',placeholder:'Rad etish sababi (majburiy, rad etishda)'});
  const actions=h('div',{class:'lm-row'});
  const refresh=()=>{};
  const act=async(approve)=>{
    msg.textContent='';
    if(!approve&&reason.value.trim().length<3){msg.textContent='Rad etish uchun sabab yozing.';return}
    if(!confirm(approve?'To‘lovni tasdiqlaysizmi? Obuna darhol faollashadi.':'To‘lov rad etilsinmi?'))return;
    try{await sbRest('POST','rpc/admin_review_payment',{p_request:r.id,p_approve:approve,p_reason:approve?null:reason.value.trim()});
      toast(approve?'Tasdiqlandi':'Rad etildi');close();payMain()}
    catch(e){msg.textContent=paErr(e)}
  };
  if(r.status==='pending')actions.append(paBtn('Tasdiqlash',()=>act(true),'b'),paBtn('Rad etish',()=>act(false),'b alt'));
  else if(r.status==='approved')actions.append(paBtn('Qaytarish (refund)',async()=>{
      const why=prompt('Qaytarish sababi (majburiy):');if(!why||why.trim().length<3)return;
      try{await sbRest('POST','rpc/admin_refund_payment',{p_request:r.id,p_reason:why.trim()});toast('Qaytarildi');close();payMain()}catch(e){msg.textContent=paErr(e)}},'b alt'));
  box.append(h('div',{class:'lm-head'},h('h3',{text:'To‘lovni ko‘rib chiqish'}),paBtn('Yopish',close)),
    h('div',{class:'pa-split'},
      h('div',null,shot),
      h('div',{class:'pa-data'},
        h('div',null,h('small',{class:'tr',text:'Foydalanuvchi'}),h('b',{text:(r.profiles||{}).full_name||'—'}),h('div',{class:'tr',text:(r.profiles||{}).email||''})),
        h('div',null,h('small',{class:'tr',text:'Tarif'}),h('b',{text:r.plan_snapshot.name+' · '+r.plan_snapshot.duration_days+' kun'})),
        h('div',null,h('small',{class:'tr',text:'Summa'}),h('b',{class:'pm-price',text:pmUzs(r.amount_uzs)})),
        h('div',null,h('small',{class:'tr',text:'Tranzaksiya raqami'}),h('b',{text:r.transaction_id||'—'})),
        h('div',null,h('small',{class:'tr',text:'To‘lov sanasi'}),h('b',{text:pmDate(r.paid_on)})),
        h('div',null,h('small',{class:'tr',text:'Holat'}),h('span',{class:'lm-pill s-'+r.status,text:PA_STATUS[r.status]})),
        r.reject_reason?h('div',null,h('small',{class:'tr',text:'Sabab'}),h('b',{text:r.reject_reason})):'',
        r.status==='pending'?lmField('Rad etish sababi',reason):'',
        actions,msg)));
  ov.append(box);document.body.append(ov);
  try{
    const tk=await cloud.token();
    const res=await fetch(SB_URL+'/storage/v1/object/authenticated/payment-receipts/'+r.screenshot_path,{headers:{apikey:SB_KEY,Authorization:'Bearer '+tk}});
    if(!res.ok)throw new Error('shot '+res.status);
    const url=URL.createObjectURL(await res.blob());
    shot.textContent='';const img=document.createElement('img');img.src=url;img.alt='To‘lov screenshot';img.className='pa-img';shot.append(img);
  }catch(e){shot.textContent='Screenshot ochilmadi: '+adbErr(e)}
}
function paErr(e){const m=String((e&&e.message)||'');
  if(m.indexOf('reason_required')>=0)return 'Sabab majburiy.';
  if(m.indexOf('already_reviewed')>=0)return 'Bu so‘rov allaqachon ko‘rib chiqilgan.';
  if(m.indexOf('not_refundable')>=0)return 'Faqat tasdiqlangan to‘lov qaytarilishi mumkin.';
  return adbErr(e)}

/* Subscriptions: search by user, extend, suspend, reactivate, history */
async function paSubs(body){
  const q=h('input',{type:'search',class:'adb-in',placeholder:'Email yoki ism bo‘yicha qidirish'});
  const list=h('div',{class:'lm-qlist'});
  const load=async()=>{
    list.textContent='';list.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
    const rows=await sbRest('GET','user_subscriptions?select=*,profiles(email,full_name),subscription_plans(name)&order=ends_at.desc&limit=200');
    const needle=q.value.trim().toLowerCase();
    const shown=rows.filter(s=>!needle||((s.profiles||{}).email||'').toLowerCase().includes(needle)||((s.profiles||{}).full_name||'').toLowerCase().includes(needle));
    list.textContent='';
    if(!shown.length)list.append(h('p',{class:'tr',text:'Obuna topilmadi.'}));
    shown.forEach(s=>{
      const live=s.status==='active'&&Date.parse(s.starts_at)<=Date.now()&&Date.now()<Date.parse(s.ends_at);
      const badge=s.status==='cancelled'?'Bekor qilingan':s.status==='suspended'?'To‘xtatilgan':live?'Faol':Date.now()>=Date.parse(s.ends_at)?'Muddati tugagan':'Boshlanmagan';
      const days=h('input',{type:'number',min:'1',max:'3650',class:'adb-in',value:'30'});
      list.append(h('div',{class:'pa-row'},
        h('div',null,h('b',{text:(s.profiles||{}).full_name||'—'}),h('div',{class:'tr',text:(s.profiles||{}).email||''}),
          h('small',{class:'tr',text:(s.subscription_plans||{}).name+' · '+pmDate(s.starts_at)+' — '+pmDate(s.ends_at)})),
        h('span',{class:'lm-pill '+(live?'published':'draft'),text:badge}),
        h('div',{class:'pa-act'},
          h('div',{class:'lm-row'},days,paBtn('+ kun',async()=>{try{await sbRest('POST','rpc/admin_extend_subscription',{p_sub:s.id,p_days:parseInt(days.value,10)});toast('Uzaytirildi');load()}catch(e){toast(paErr(e))}})),
          s.status==='active'?paBtn('To‘xtatish',async()=>{if(!confirm('Obuna to‘xtatilsinmi?'))return;try{await sbRest('POST','rpc/admin_set_subscription_status',{p_sub:s.id,p_status:'suspended'});load()}catch(e){toast(paErr(e))}}):'',
          s.status==='suspended'?paBtn('Qayta faollashtirish',async()=>{try{await sbRest('POST','rpc/admin_set_subscription_status',{p_sub:s.id,p_status:'active'});load()}catch(e){toast(paErr(e))}},'b'):'',
          paBtn('Tarix',()=>paHistory(s.user_id)))));
    });
  };
  q.oninput=()=>load();
  body.append(h('div',{class:'adb-filters'},q),list);
  load();
}
async function paHistory(uid){
  const ov=h('div',{class:'pa-ov'});const box=h('div',{class:'pa-modal card'});
  box.append(h('div',{class:'lm-head'},h('h3',{text:'To‘lov tarixi'}),paBtn('Yopish',()=>ov.remove())));
  ov.append(box);document.body.append(ov);
  const rows=await sbRest('GET','payment_requests?user_id=eq.'+uid+'&select=*,subscription_plans(name)&order=created_at.desc');
  rows.forEach(r=>box.append(h('div',{class:'pa-row'},h('span',{text:(r.subscription_plans||{}).name||r.plan_snapshot.name}),
    h('span',{text:pmUzs(r.amount_uzs)}),h('span',{class:'lm-pill s-'+r.status,text:PA_STATUS[r.status]}),
    h('small',{class:'tr',text:pmDate(r.created_at)+(r.reject_reason?' · '+r.reject_reason:'')}))));
}

/* Plans: edit name, duration, price, original price, description, features, active, recommended, order. */
async function paPlans(body){
  const plans=await sbRest('GET','subscription_plans?select=*&order=sort_order.asc');
  plans.forEach(p=>body.append(paPlanForm(p)));
  body.append(paPlanForm(null));
}
function paPlanForm(p){
  const isNew=!p;const v=p||{name:'',duration_days:30,price_uzs:0,original_price_uzs:null,description:'',features:[],is_active:true,is_recommended:false,sort_order:99,code:''};
  const name=h('input',{type:'text',class:'adb-in',value:v.name,maxlength:'80'});
  const code=h('input',{type:'text',class:'adb-in',value:v.code,placeholder:'kod (masalan: quarter2)',disabled:isNew?null:''});
  if(!isNew)code.disabled=true;
  const dur=h('input',{type:'number',min:'1',max:'3650',class:'adb-in',value:String(v.duration_days)});
  const price=h('input',{type:'number',min:'0',class:'adb-in',value:String(v.price_uzs)});
  const orig=h('input',{type:'number',min:'0',class:'adb-in',value:v.original_price_uzs==null?'':String(v.original_price_uzs),placeholder:'Oddiy narx (ixtiyoriy)'});
  const desc=h('textarea',{class:'adb-in lm-ta',rows:'2'});desc.value=v.description||'';
  const feats=h('textarea',{class:'adb-in lm-ta',rows:'3'});feats.value=(v.features||[]).join('\n');
  const act=h('input',{type:'checkbox'});act.checked=v.is_active;
  const rec=h('input',{type:'checkbox'});rec.checked=v.is_recommended;
  const order=h('input',{type:'number',min:'0',class:'adb-in',value:String(v.sort_order)});
  const msg=h('p',{class:'tr adb-msg',text:''});
  const save=paBtn(isNew?'Tarif qo‘shish':'Saqlash',async()=>{
    msg.textContent='';
    const body={name:name.value.trim(),duration_days:parseInt(dur.value,10),price_uzs:parseInt(price.value,10),
      original_price_uzs:orig.value===''?null:parseInt(orig.value,10),description:desc.value.trim(),
      features:feats.value.split('\n').map(s=>s.trim()).filter(Boolean),is_active:act.checked,is_recommended:rec.checked,sort_order:parseInt(order.value,10)||0};
    if(body.name.length<2)return msg.textContent='Nom kiriting.';
    if(!(body.duration_days>=1))return msg.textContent='Muddat 1 kundan kam bo‘lmasin.';
    if(!(body.price_uzs>=0))return msg.textContent='Narx noto‘g‘ri.';
    if(body.original_price_uzs!==null&&body.original_price_uzs<body.price_uzs)return msg.textContent='Oddiy narx sotuv narxidan kam bo‘lmasin.';
    try{
      if(body.is_recommended)await sbRest('PATCH','subscription_plans?is_recommended=eq.true',{is_recommended:false},{Prefer:'return=minimal'});
      if(isNew){if(!/^[a-z0-9_]{2,30}$/.test(code.value))return msg.textContent='Kod: 2–30 ta kichik harf, raqam yoki _.';
        await sbRest('POST','subscription_plans',Object.assign({code:code.value},body),{Prefer:'return=minimal'})}
      else await sbRest('PATCH','subscription_plans?id=eq.'+p.id,Object.assign(body,{updated_at:new Date().toISOString()}),{Prefer:'return=minimal'});
      toast('Saqlandi');payMain();
    }catch(e){msg.textContent=adbErr(e)}
  });
  return h('section',{class:'card lm-sec'},h('h4',{text:isNew?'Yangi tarif':(v.name+' · '+v.code)}),
    h('div',{class:'lm-row'},lmField('Nom',name),lmField('Kod',code),lmField('Muddat (kun)',dur)),
    h('div',{class:'lm-row'},lmField('Narx (UZS)',price),lmField('Oddiy narx (UZS)',orig),lmField('Tartib',order)),
    lmField('Tavsif',desc),lmField('Imkoniyatlar (har qatorda bittadan)',feats),
    h('div',{class:'lm-row'},h('label',{class:'adb-chk'},act,h('span',{text:' Faol'})),h('label',{class:'adb-chk'},rec,h('span',{text:' Tavsiya etilgan'}))),
    msg,save);
}

/* Special offers: genuine dated promotions on one plan */
async function paOffers(body){
  const plans=await sbRest('GET','subscription_plans?select=id,name,price_uzs&order=sort_order.asc');
  const offers=await sbRest('GET','promotions?select=*,subscription_plans(name)&order=starts_at.desc');
  offers.forEach(o=>{
    const live=o.is_active&&Date.now()>=Date.parse(o.starts_at)&&Date.now()<Date.parse(o.ends_at);
    body.append(h('div',{class:'pa-row'},h('div',null,h('b',{text:o.title}),h('div',{class:'tr',text:(o.subscription_plans||{}).name+' · '+pmUzs(o.price_uzs)+' (oddiy: '+pmUzs(o.original_price_uzs)+')'}),
      h('small',{class:'tr',text:pmDate(o.starts_at)+' — '+pmDate(o.ends_at)})),
      h('span',{class:'lm-pill '+(live?'published':'draft'),text:live?'Faol':(Date.now()>=Date.parse(o.ends_at)?'Tugagan':'Kutilmoqda')}),
      h('div',{class:'pa-act'},paBtn(o.is_active?'Yopish':'Yoqish',async()=>{try{await sbRest('PATCH','promotions?id=eq.'+o.id,{is_active:!o.is_active},{Prefer:'return=minimal'});payMain()}catch(e){toast(adbErr(e))}}),
        paBtn('O‘chirish',async()=>{if(!confirm('Chegirma o‘chiriladi. Davom etasizmi?'))return;try{await sbRest('DELETE','promotions?id=eq.'+o.id,null,{Prefer:'return=minimal'});payMain()}catch(e){toast(adbErr(e))}}))));
  });
  const title=h('input',{type:'text',class:'adb-in',placeholder:'Sarlavha'});
  const plan=h('select',{class:'adb-in'},...plans.map(p=>h('option',{value:p.id,text:p.name+' · '+pmUzs(p.price_uzs)})));
  const price=h('input',{type:'number',min:'0',class:'adb-in',placeholder:'Chegirmali narx'});
  const orig=h('input',{type:'number',min:'0',class:'adb-in',placeholder:'Oddiy narx'});
  const banner=h('input',{type:'text',class:'adb-in',placeholder:'Banner matni'});
  const desc=h('textarea',{class:'adb-in lm-ta',rows:'2'});
  const start=h('input',{type:'datetime-local',class:'adb-in'}),end=h('input',{type:'datetime-local',class:'adb-in'});
  const img=h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',class:'adb-in'});
  const msg=h('p',{class:'tr adb-msg',text:''});
  body.append(h('section',{class:'card lm-sec'},h('h4',{text:'Yangi chegirma'}),
    lmField('Sarlavha',title),lmField('Tarif',plan),h('div',{class:'lm-row'},lmField('Chegirmali narx',price),lmField('Oddiy narx',orig)),
    lmField('Banner matni',banner),lmField('Tavsif',desc),h('div',{class:'lm-row'},lmField('Boshlanish',start),lmField('Tugash',end)),
    lmField('Rasm (ixtiyoriy)',img),msg,
    paBtn('Chegirma yaratish',async()=>{
      msg.textContent='';
      const p=parseInt(price.value,10),o=parseInt(orig.value,10);
      if(!title.value.trim())return msg.textContent='Sarlavha kiriting.';
      if(!(p>=0)||!(o>=p))return msg.textContent='Chegirmali narx oddiy narxdan oshmasin.';
      if(!start.value||!end.value||new Date(end.value)<=new Date(start.value))return msg.textContent='Tugash sanasi boshlanishdan keyin bo‘lsin.';
      try{
        const [row]=await sbRest('POST','promotions',{plan_id:plan.value,title:title.value.trim(),description:desc.value.trim(),price_uzs:p,original_price_uzs:o,
          banner_text:banner.value.trim(),starts_at:new Date(start.value).toISOString(),ends_at:new Date(end.value).toISOString(),is_active:true},{Prefer:'return=representation'});
        const f=img.files&&img.files[0];
        if(f){if(!PM_ALLOWED.includes(f.type)||f.size>PM_MAX)throw new Error('Rasm: JPG/PNG/WEBP, 5 MB gacha');
          const ext=f.type==='image/png'?'png':f.type==='image/webp'?'webp':'jpg';const path='promo/'+row.id+'.'+ext;
          await plUpload('payment-assets',path,f,f.type);await sbRest('PATCH','promotions?id=eq.'+row.id,{image_path:path},{Prefer:'return=minimal'})}
        toast('Chegirma yaratildi');payMain();
      }catch(e){msg.textContent=adbErr(e)}
    },'b')));
}

/* Payment methods: add, edit, activate, reorder, QR and logo upload */
async function paMethods(body){
  const rows=await sbRest('GET','payment_methods?select=*&order=sort_order.asc');
  rows.forEach((m,i)=>body.append(paMethodForm(m,i,rows)));
  body.append(paMethodForm(null,rows.length,rows));
}
function paMethodForm(m,idx,all){
  const isNew=!m;const v=m||{name:'',recipient_name:'',account_number:'',instructions:'',is_active:true,sort_order:idx+1};
  const name=h('input',{type:'text',class:'adb-in',value:v.name});
  const rec=h('input',{type:'text',class:'adb-in',value:v.recipient_name});
  const acc=h('input',{type:'text',class:'adb-in',value:v.account_number});
  const ins=h('textarea',{class:'adb-in lm-ta',rows:'3'});ins.value=v.instructions||'';
  const act=h('input',{type:'checkbox'});act.checked=v.is_active;
  const qr=h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',class:'adb-in'});
  const logo=h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',class:'adb-in'});
  const msg=h('p',{class:'tr adb-msg',text:''});
  const up=async(file,kind)=>{
    if(!file)return msg.textContent='Fayl tanlang.';
    if(!PM_ALLOWED.includes(file.type)||file.size>PM_MAX)return msg.textContent='Rasm: JPG/PNG/WEBP, 5 MB gacha.';
    const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
    const path='method/'+(m?m.id:'new-'+Date.now())+'-'+kind+'.'+ext;
    try{await plUpload('payment-assets',path,file,file.type);
      if(!m)return msg.textContent='Avval usulni saqlang, so‘ng rasm yuklang.';
      await sbRest('PATCH','payment_methods?id=eq.'+m.id,kind==='qr'?{qr_path:path}:{logo_path:path},{Prefer:'return=minimal'});
      toast('Yuklandi');payMain()}catch(e){msg.textContent=adbErr(e)}
  };
  const save=async()=>{
    msg.textContent='';
    const body={name:name.value.trim(),recipient_name:rec.value.trim(),account_number:acc.value.trim(),instructions:ins.value.trim(),is_active:act.checked};
    if(body.name.length<2)return msg.textContent='Usul nomini kiriting.';
    try{if(isNew)await sbRest('POST','payment_methods',Object.assign({sort_order:all.length+1},body),{Prefer:'return=minimal'});
      else await sbRest('PATCH','payment_methods?id=eq.'+m.id,Object.assign(body,{updated_at:new Date().toISOString()}),{Prefer:'return=minimal'});
      toast('Saqlandi');payMain()}catch(e){msg.textContent=adbErr(e)}
  };
  const move=async(dir)=>{const j=idx+dir;if(j<0||j>=all.length)return;const o=all[j];
    try{await sbRest('PATCH','payment_methods?id=eq.'+m.id,{sort_order:o.sort_order},{Prefer:'return=minimal'});
      await sbRest('PATCH','payment_methods?id=eq.'+o.id,{sort_order:m.sort_order},{Prefer:'return=minimal'});payMain()}catch(e){toast(adbErr(e))}};
  const actions=isNew?[paBtn('Usul qo‘shish',save,'b')]:[paBtn('Saqlash',save,'b'),paBtn('↑',()=>move(-1)),paBtn('↓',()=>move(1)),
    paBtn('O‘chirish',async()=>{if(!confirm('Usul o‘chiriladi. Davom etasizmi?'))return;try{await sbRest('DELETE','payment_methods?id=eq.'+m.id,null,{Prefer:'return=minimal'});payMain()}catch(e){toast(adbErr(e))}})];
  return h('section',{class:'card lm-sec'},h('h4',{text:isNew?'Yangi to‘lov usuli':(v.name||'Usul')+' · tartib '+v.sort_order}),
    h('div',{class:'lm-row'},lmField('Usul nomi',name),lmField('Qabul qiluvchi',rec)),
    lmField('Karta / hisob raqami',acc),lmField('Ko‘rsatma',ins),
    h('label',{class:'adb-chk'},act,h('span',{text:' Faol (talabalarga ko‘rinadi)'})),
    m?h('div',{class:'lm-row'},lmField('QR kod',qr),paBtn('QR yuklash',()=>up(qr.files[0],'qr'))):'',
    m?h('div',{class:'lm-row'},lmField('Logo',logo),paBtn('Logo yuklash',()=>up(logo.files[0],'logo'))):'',
    msg,h('div',{class:'lm-row'},...actions));
}

/* ---------- Lucky Wheel (admin): real statistics, coupons to approve, odds versions ---------- */
async function paWheel(body){
  const [st,pend]=await Promise.all([
    sbRest('POST','rpc/wheel_admin_stats',{p_days:30}),
    sbRest('GET','coupons?status=eq.pending_review&select=id,code,discount_pct,created_at&order=created_at.asc')
  ]);
  const kpi=(k,v,hint)=>h('div',{class:'pa-kpi'},h('small',{class:'tr',text:k}),h('b',{text:String(v)}),hint?h('small',{class:'tr',text:hint}):'');
  const bd=st.by_discount||{};
  const pct=n=>st.spins?Math.round(100*(bd[String(n)]||0)/st.spins*10)/10:0;
  body.append(
    h('div',{class:'pa-kpis'},
      kpi('Aylantirishlar (30 kun)',st.spins),
      kpi('50% · '+pct(50)+'%',bd['50']||0),
      kpi('60% · '+pct(60)+'%',bd['60']||0),
      kpi('100% · '+pct(100)+'%',bd['100']||0),
      kpi('Faol kuponlar',st.coupons_active),
      kpi('Band (to‘lovda)',st.coupons_reserved),
      kpi('Ishlatilgan',st.coupons_used),
      kpi('Haqiqiy chegirma summasi',Number(st.discount_value_uzs||0).toLocaleString('uz-UZ')+' UZS','tasdiqlangan to‘lovlar bo‘yicha'),
      kpi('Sotib olish konversiyasi',(st.spin_to_purchase_pct||0)+'%','aylantirgan → sotib olgan')
    ),
    h('h4',{class:'pa-h',text:'Tasdiqlashni kutayotgan 100% kuponlar'}),
    pend.length?h('div',{class:'pa-list'},...pend.map(c=>h('div',{class:'pa-row'},
      h('span',{},h('b',{text:c.code}),h('small',{class:'tr',text:' · '+c.discount_pct+'% · '+pmDate(c.created_at)})),
      h('button',{class:'b',type:'button',text:'Tasdiqlash',onclick:async()=>{
        try{await sbRest('POST','rpc/wheel_admin_approve_coupon',{p_coupon:c.id});toast('Kupon tasdiqlandi');paWheelRefresh()}
        catch(e){toast(adbErr(e))}}})))):h('p',{class:'tr',text:'Kutayotgan kupon yo‘q.'}),
    h('h4',{class:'pa-h',text:'Ehtimollar (joriy versiya)'}),
    paOddsForm(st.campaigns||[]),
    h('h4',{class:'pa-h',text:'Oxirgi kuponlar'}),
    h('div',{class:'pa-list'},...((st.recent_coupons||[]).map(c=>h('div',{class:'pa-row'},
      h('span',{},h('b',{text:c.code}),h('small',{class:'tr',text:' · '+c.discount_pct+'% · '+c.status+' · '+pmDate(c.created_at)}))))))
  );
}
function paWheelRefresh(){if(typeof payMain==='function'){PA.tab='wheel';payMain()}}
function paOddsForm(campaigns){
  const cur=campaigns.find(c=>c.active)||{outcomes:{}};
  const o=cur.outcomes||{};
  const inp=(v)=>h('input',{type:'number',min:'0',max:'100',step:'0.01',class:'adb-in',value:String((o[v]||0)/100)});
  const i50=inp('50'),i60=inp('60'),i100=inp('100'),msg=h('p',{class:'tr adb-msg',text:''});
  const save=h('button',{class:'b',type:'button',text:'Yangi versiya sifatida saqlash',onclick:async()=>{
    const w=[50,60,100].map(d=>({discount_pct:d,weight_bp:Math.round(parseFloat(({50:i50,60:i60,100:i100})[d].value||0)*100)}));
    if(w.some(x=>x.weight_bp<=0)){msg.textContent='Har bir ehtimol 0 dan katta bo‘lsin.';return}
    if(w.reduce((a,x)=>a+x.weight_bp,0)!==10000){msg.textContent='Yig‘indi aniq 100% bo‘lishi kerak.';return}
    try{const v=await sbRest('POST','rpc/wheel_admin_set_odds',{p_outcomes:w});toast('Yangi versiya: v'+v+'. Oldingi natijalar o‘zgarmaydi.');paWheelRefresh()}
    catch(e){msg.textContent=adbErr(e)}
  }});
  return h('section',{class:'card pa-odds'},
    h('p',{class:'tr',text:'Ehtimollarni o‘zgartirsangiz, yangi versiya yaratiladi. Oldingi aylantirishlar eski versiyada qoladi.'}),
    lmField('50% chegirma (%)',i50),lmField('60% chegirma (%)',i60),lmField('100% chegirma (%)',i100),msg,save,
    h('small',{class:'tr',text:'Joriy versiya: v'+(cur.version||'—')+' · '+campaigns.length+' ta versiya'}));
}
