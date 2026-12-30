/* ---------- Premium: pricing page, manual payment, payment status, notifications (student) ----------
   Premium access itself is decided on the server (has_premium). The pages below only show state and collect payments.
   A payment never grants access by itself: only an administrator approval creates a subscription. */
const PM={plans:null,promos:null,pick:null,method:null};
const PM_ALLOWED=['image/jpeg','image/png','image/webp'];
const PM_MAX=5*1024*1024;
const pmUzs=n=>Number(n||0).toLocaleString('uz-UZ')+' UZS';
const pmDate=s=>s?new Date(s).toLocaleDateString('uz-UZ',{day:'2-digit',month:'2-digit',year:'numeric'}):'—';

function pmPage(){const r=$('lv');if(r)r.textContent='';openPage('p-level');return r}

/* Price helpers: a promotion (if running) replaces the plan price; savings use the real regular price only. */
function pmPriceOf(plan){
  const p=(PM.promos||[]).filter(x=>x.plan_id===plan.id).sort((a,b)=>a.price_uzs-b.price_uzs)[0];
  return p?{price:p.price_uzs,promo:p,regular:plan.price_uzs}:{price:plan.price_uzs,promo:null,regular:plan.original_price_uzs||plan.price_uzs};
}
function pmMonthlyRef(plans){const m=plans.find(p=>p.duration_days===30);return m?m.price_uzs:null}

async function pmLoadBase(){
  const [plans,promos]=await Promise.all([
    sbRest('GET','subscription_plans?is_active=eq.true&select=*&order=sort_order.asc'),
    sbRest('GET','promotions?is_active=eq.true&select=*&order=starts_at.desc')]);
  PM.plans=plans||[];
  const now=Date.now();
  PM.promos=(promos||[]).filter(p=>Date.parse(p.starts_at)<=now&&now<Date.parse(p.ends_at));
}

/* Premium sales page */
async function pmPricing(){
  const root=pmPage();root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    await pmLoadBase();
    const [pend]=await sbRest('GET','payment_requests?status=eq.pending&select=id&limit=1');
    const [sub]=await sbRest('GET','user_subscriptions?status=eq.active&select=ends_at&order=ends_at.desc&limit=1');
    root.textContent='';
    root.append(h('section',{class:'pm-hero'},
      h('h2',{text:'Nemis tilini o‘rganishda keyingi bosqichga o‘ting!'}),
      h('p',{class:'pm-sub',text:'Deutsch Kompass bilan nemis tilini tartibli o‘rganing, bilimlaringizni sinab ko‘ring va maqsadingiz sari individual reja asosida harakat qiling.'}),
      sub&&Date.parse(sub.ends_at)>Date.now()?h('p',{class:'pm-note',text:'Sizda faol obuna bor: '+pmDate(sub.ends_at)+' gacha.'}):'',
      pend?h('button',{class:'b alt',type:'button',text:'To‘lov holatini ko‘rish',onclick:()=>nav('paystatus')}):''));
    root.append(h('div',{class:'pm-feats'},...PM_FEATURES.map(f=>h('div',{class:'pm-feat'},h('span',{class:'pm-ico','aria-hidden':'true'},ic(f[0])),h('b',{text:f[1]}),h('small',{class:'tr',text:f[2]})))));
    const ref=pmMonthlyRef(PM.plans);
    root.append(h('h3',{text:'Tarif rejalari'}),h('div',{class:'pm-plans'},...PM.plans.map(p=>pmPlanCard(p,ref))));
    root.append(h('h3',{text:'Savollar'}),h('div',{class:'pm-faq'},...PM_FAQ.map(([q,a])=>h('details',{class:'card'},h('summary',{text:q}),h('p',{class:'tr',text:a})))));
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}
function pmPlanCard(p,ref){
  const {price,promo,regular}=pmPriceOf(p);
  const months=p.duration_days/30;
  const perMonth=p.duration_days>=30?Math.round(price/months):null;
  const fullMonths=ref?Math.round(ref*months):null;
  const saved=ref&&p.duration_days>30?Math.max(0,fullMonths-price):0;
  const savedPct=saved&&fullMonths?Math.round(saved/fullMonths*100):0;
  const card=h('div',{class:'pm-plan'+(p.is_recommended?' rec':'')},
    h('span',{class:'pm-hdr '+(p.is_recommended?'prem':'free'),'aria-hidden':'true'}),
    p.is_recommended?h('span',{class:'pm-badge',text:'Tavsiya etiladi'}):'',
    h('b',{class:'pm-pname',text:p.name}),
    h('small',{class:'tr',text:p.duration_days+' kun'}),
    promo?h('small',{class:'pm-was',text:'Odatdagi narx: '+pmUzs(regular)}):(regular>price?h('small',{class:'pm-was',text:pmUzs(regular)}):''),
    h('div',{class:'pm-price',text:pmUzs(price)}),
    promo?h('small',{class:'pm-promo',text:promo.banner_text||promo.title}):'',
    perMonth?h('small',{class:'tr',text:'≈ '+pmUzs(perMonth)+' / oy'}):'',
    saved>0?h('small',{class:'pm-save',text:'Tejash: '+pmUzs(saved)+' ('+savedPct+'%) — oddiy oylik narx bilan solishtirganda'}):'',
    p.description?h('p',{class:'tr',text:p.description}):'',
    h('ul',{class:'pm-list'},...(p.features||[]).map(f=>h('li',{text:f}))),
    h('button',{class:p.is_recommended?'b':'b alt',type:'button',text:'Tanlash',onclick:()=>{PM.pick={plan:p.id,price};nav('paypay')}}));
  return card;
}
const PM_FEATURES=[
  ['route','Tartibli A1–C2 tizimi','Darajalar, kichik darajalar va 144 ta dars o‘rni'],
  ['video','Video darslar','Har bir dars uchun video va skript'],
  ['file','Lug‘at PDF fayllari','Ko‘rish va (ruxsat etilsa) yuklab olish'],
  ['check','Interaktiv testlar','Darhol natija va tushuntirish'],
  ['target','Mock imtihonlar','Lesen, Hören, Schreiben, Sprechen mashqlari'],
  ['map','Shaxsiy o‘quv yo‘li','Natijalaringizga asoslangan reja va haftalik vazifalar'],
  ['trend','Progress va tarix','O‘qish tarixi va imtihon natijalari'],
  ['bell','Bildirishnomalar','To‘lov va obuna holati haqida xabar'],
];
const PM_FAQ=[
  ['Qanday to‘lov qilaman?','Tarifni tanlang, ko‘rsatilgan karta yoki hisob raqamiga aniq summani o‘tkazing, so‘ng to‘lov screenshot’ini yuklang.'],
  ['Tekshirish qancha vaqt oladi?','Administrator to‘lovni ko‘rib chiqadi. Odatda bir ish kuni ichida.'],
  ['Premium qachon faollashadi?','Faqat administrator to‘lovingizni tasdiqlagandan keyin. Yuborish yoki screenshot yuklash o‘zi Premium bermaydi.'],
  ['Screenshot rad etilsa nima bo‘ladi?','Sabab ko‘rsatiladi. Sababni tuzatib, yangi screenshot yuborishingiz mumkin. Oldingi urinishlar saqlanadi.'],
  ['Obunani uzaytirish mumkinmi?','Ha. Yangi to‘lov tasdiqlansa, obuna joriy muddat tugagach boshlanadi, qolgan vaqt yo‘qolmaydi.'],
];

/* Manual payment page: plan, exact amount, method, instructions, receipt upload, transaction id, date. */
async function pmPay(){
  const root=pmPage();root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    if(!PM.plans)await pmLoadBase();
    if(!PM.pick){root.textContent='';root.append(h('p',{text:'Avval tarif tanlang.'}),h('button',{class:'b',type:'button',text:'Tariflar',onclick:()=>nav('premium')}));return}
    const plan=PM.plans.find(p=>p.id===PM.pick.plan);
    if(!plan){nav('premium');return}
    const {price,promo}=pmPriceOf(plan);
    const methods=await sbRest('GET','payment_methods?is_active=eq.true&select=*&order=sort_order.asc');
    root.textContent='';
    root.append(h('div',{class:'stu-head'},h('button',{class:'b alt',type:'button',text:'← Tariflar',onclick:()=>nav('premium')}),h('h3',{text:'To‘lov'})));
    root.append(h('section',{class:'card pm-sum'},h('div',null,h('small',{class:'tr',text:'Tanlangan tarif'}),h('b',{text:plan.name+' · '+plan.duration_days+' kun'})),
      h('div',null,h('small',{class:'tr',text:'To‘lash kerak'}),h('b',{class:'pm-price',text:pmUzs(price)}),promo?h('small',{class:'pm-promo',text:promo.title}):'')));
    if(!methods.length){root.append(h('p',{class:'tr',text:'To‘lov usullari hozircha sozlanmagan. Administrator bilan bog‘laning.'}));return}
    PM.method=PM.method&&methods.find(m=>m.id===PM.method.id)||methods[0];
    const pick=h('div',{class:'pm-methods'},...methods.map(m=>h('button',{class:'pm-method'+(m.id===PM.method.id?' on':''),type:'button',text:m.name,
      onclick:()=>{PM.method=m;pmPay()}})));
    root.append(pick);
    const m=PM.method;
    const info=h('section',{class:'card pm-info'},
      h('b',{text:'To‘lov ma’lumotlari'}),
      h('div',null,h('small',{class:'tr',text:'Qabul qiluvchi'}),h('b',{text:m.recipient_name||'—'})),
      h('div',null,h('small',{class:'tr',text:'Karta / hisob raqami'}),h('b',{class:'pm-acc',text:m.account_number||'—'}),
        m.account_number?h('button',{class:'b alt',type:'button',text:'Nusxalash',onclick:()=>{navigator.clipboard&&navigator.clipboard.writeText(m.account_number);toast('Nusxalandi')}}):''),
      m.instructions?h('p',{class:'tr pm-instr',text:m.instructions}):'');
    root.append(info);
    if(m.qr_path){const img=document.createElement('img');img.className='pm-qr';img.alt='QR kod';
      pmAsset(m.qr_path).then(u=>{img.src=u}).catch(()=>{});info.append(img)}
    root.append(pmForm(plan,price,m));
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}
async function pmAsset(path){
  const tk=await cloud.token();
  const r=await fetch(SB_URL+'/storage/v1/object/authenticated/payment-assets/'+path,{headers:{apikey:SB_KEY,Authorization:'Bearer '+tk}});
  if(!r.ok)throw new Error('asset '+r.status);
  return URL.createObjectURL(await r.blob());
}
function pmForm(plan,price,method){
  const file=h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',class:'adb-in'});
  const txn=h('input',{type:'text',class:'adb-in',maxlength:'80',placeholder:'Tranzaksiya raqami (ixtiyoriy)'});
  const date=h('input',{type:'date',class:'adb-in',value:new Date().toISOString().slice(0,10)});
  const msg=h('p',{class:'tr adb-msg',text:''});
  /* Lucky Wheel coupon: checked on the server, the discounted price is shown, the server applies it again on submit. */
  let coupon=null,saved='';try{saved=localStorage.getItem('dk_coupon')||''}catch(e){}
  const cpIn=h('input',{type:'text',class:'adb-in',maxlength:'20',placeholder:'Chegirma kodi (ixtiyoriy)',value:saved});
  const cpMsg=h('p',{class:'tr adb-msg',text:''});
  const cpBtn=h('button',{class:'b alt',type:'button',text:'Kodni tekshirish',onclick:async()=>{
    cpMsg.textContent='';coupon=null;
    const code=cpIn.value.trim();if(!code){cpMsg.textContent='Kodni kiriting.';return}
    try{
      const d=await sbRest('POST','rpc/coupon_check',{p_code:code});
      coupon=d.code;
      const newP=Math.floor(price*(100-d.discount_pct)/100);
      cpMsg.textContent='Chegirma: '+d.discount_pct+'%. Yangi narx: '+pmUzs(newP)+' (amal qiladi: '+pmDate(d.valid_until)+' gacha)';
    }catch(e){cpMsg.textContent=pmErr(e)}
  }});
  const submit=h('button',{class:'b',type:'button',text:'To‘lovni yuborish',onclick:async()=>{
    msg.textContent='';
    const f=file.files&&file.files[0];
    if(!f){msg.textContent='Screenshot tanlang.';return}
    if(!PM_ALLOWED.includes(f.type)){msg.textContent='Faqat JPG, JPEG, PNG yoki WEBP.';return}
    if(f.size>PM_MAX){msg.textContent='Fayl 5 MB dan katta bo‘lmasin.';return}
    if(!date.value){msg.textContent='To‘lov sanasini kiriting.';return}
    submit.disabled=true;msg.textContent='Yuklanmoqda…';
    try{
      const uid=curUser().id;
      const ext=f.type==='image/png'?'png':f.type==='image/webp'?'webp':'jpg';
      const path=uid+'/'+Date.now()+'.'+ext;
      const tk=await cloud.token();
      const r=await fetch(SB_URL+'/storage/v1/object/payment-receipts/'+path,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+tk,'Content-Type':f.type},body:f});
      if(!r.ok)throw new Error('upload '+r.status);
      await sbRest('POST','rpc/submit_payment',{p_plan:plan.id,p_method:method.id,p_path:path,p_mime:f.type,p_size:f.size,p_txn:txn.value.trim()||null,p_paid:date.value,p_coupon:coupon});
      try{localStorage.removeItem('dk_coupon')}catch(e){}
      PM.pick=null;toast('To‘lov yuborildi');nav('paystatus');
    }catch(e){submit.disabled=false;msg.textContent=pmErr(e)}
  }});
  return h('section',{class:'card pm-form'},h('b',{text:'To‘lov screenshot’ini yuklang'}),
    lmField('Chegirma kodi',cpIn),cpBtn,cpMsg,lmField('Screenshot (JPG, PNG, WEBP — 5 MB gacha)',file),lmField('Tranzaksiya raqami',txn),lmField('To‘lov sanasi',date),msg,submit);
}
function pmErr(e){const m=String((e&&e.message)||'');
  if(m.indexOf('pending_exists')>=0)return 'Sizda allaqachon tekshirilayotgan to‘lov bor.';
  if(m.indexOf('duplicate_transaction')>=0)return 'Bu tranzaksiya raqami allaqachon yuborilgan.';
  if(m.indexOf('plan_not_available')>=0)return 'Bu tarif hozir mavjud emas.';
  if(m.indexOf('receipt_missing')>=0)return 'Screenshot yuklanmadi. Qayta urinib ko‘ring.';
  if(m.indexOf('coupon_invalid')>=0)return 'Kupon yaroqsiz, muddati tugagan yoki hali tasdiqlanmagan.';
  return adbErr(e)}

/* Payment status: current request, rejection reason, resubmission, subscription, history, notifications. */
async function pmStatus(){
  const root=pmPage();root.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));
  try{
    await sbRest('POST','rpc/refresh_my_notifications',{}).catch(()=>{});
    const reqs=await sbRest('GET','payment_requests?select=*,subscription_plans(name,duration_days)&order=created_at.desc');
    const subs=await sbRest('GET','user_subscriptions?select=*,subscription_plans(name)&order=ends_at.desc');
    const notes=await sbRest('GET','notifications?select=*&order=created_at.desc&limit=30');
    if(!PM.plans)await pmLoadBase();
    root.textContent='';
    const cur=reqs[0];
    const active=subs.find(s=>s.status==='active'&&Date.parse(s.ends_at)>Date.now()&&Date.parse(s.starts_at)<=Date.now());
    root.append(h('div',{class:'stu-head'},h('h3',{text:'Premium holati'})));
    root.append(h('section',{class:'card pm-state'},
      active?h('div',null,h('span',{class:'pm-badge ok',text:'Premium faol'}),h('p',{text:'Obuna '+pmDate(active.ends_at)+' gacha amal qiladi.'})):
        h('div',null,h('span',{class:'pm-badge off',text:'Premium yopiq'}),h('p',{class:'tr',text:'Premium darslar, videolar, testlar va yo‘l xaritasi yopiq.'}),
          h('button',{class:'b',type:'button',text:'Obunani yangilash',onclick:()=>nav('premium')}))));
    if(cur){
      const st=cur.status;
      const label={pending:'Kutilmoqda',approved:'Tasdiqlangan',rejected:'Rad etilgan',refunded:'Qaytarilgan'}[st];
      const text={pending:'To‘lovingiz tekshirilmoqda. Administrator tasdiqlashini kuting.',
        approved:'To‘lovingiz muvaffaqiyatli tasdiqlandi! Premium imkoniyatlar ochildi.',
        rejected:'To‘lovingiz tasdiqlanmadi. Sababini ko‘rib chiqing va yangi screenshot yuboring.',
        refunded:'To‘lov qaytarildi. Obuna bekor qilindi.'}[st];
      root.append(h('section',{class:'card pm-state'},h('span',{class:'pm-badge s-'+st,text:label}),h('p',{text:text}),
        cur.plan_snapshot?h('small',{class:'tr',text:cur.plan_snapshot.name+' · '+pmUzs(cur.amount_uzs)+' · '+pmDate(cur.created_at)}):'',
        st==='rejected'&&cur.reject_reason?h('p',{class:'pm-reason',text:'Sabab: '+cur.reject_reason}):'',
        st==='rejected'||st==='refunded'?h('button',{class:'b',type:'button',text:'Yangi screenshot yuborish',onclick:()=>nav('premium')}):''));
    }
    if(subs.length)root.append(h('section',{class:'card'},h('b',{text:'Obuna tarixi'}),...subs.map(s=>h('div',{class:'pm-row'},
      h('span',{text:(s.subscription_plans||{}).name||''}),h('small',{class:'tr',text:pmDate(s.starts_at)+' — '+pmDate(s.ends_at)+' · '+s.status})))));
    root.append(h('section',{class:'card'},h('b',{text:'To‘lovlar tarixi'}),...reqs.map(r=>h('div',{class:'pm-row'},
      h('span',{text:(r.subscription_plans||{}).name||r.plan_snapshot.name}),h('small',{class:'tr',text:pmDate(r.created_at)+' · '+pmUzs(r.amount_uzs)+' · '+r.status})))));
    root.append(h('section',{class:'card'},h('b',{text:'Bildirishnomalar'}),
      ...(notes.length?notes.map(n=>h('div',{class:'pm-note-row'+(n.read_at?'':' new'),onclick:async()=>{if(!n.read_at){await sbRest('PATCH','notifications?id=eq.'+n.id,{read_at:new Date().toISOString()},{Prefer:'return=minimal'}).catch(()=>{})}}},
        h('b',{text:n.title}),h('small',{class:'tr',text:n.body||''}),h('small',{class:'tr',text:new Date(n.created_at).toLocaleString('uz-UZ')}))):[h('p',{class:'tr',text:'Hozircha bildirishnoma yo‘q.'})])));
  }catch(e){root.textContent='';root.append(h('p',{class:'tr',text:adbErr(e)}))}
}

/* Route hooks */
function pmNav(key){
  if(key==='premium'){pmPricing();return true}
  if(key==='paypay'){pmPay();return true}
  if(key==='paystatus'){pmStatus();return true}
  return false;
}
