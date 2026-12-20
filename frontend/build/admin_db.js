/* ---------- Admin dashboard: server-backed statistics, live monitoring, charts and users ----------
   Every number comes from a security-definer RPC that checks the caller is admin or super_admin.
   The frontend only displays what the database returns. */
const ADB={q:'',from:'',to:'',active:'all',offset:0,limit:25,days:30};
const ADB_LIVE_MS=30000;
const adbRpc=(fn,body)=>sbRest('POST','rpc/'+fn,body||{});
const adbDate=s=>s?new Date(s).toLocaleDateString('uz-UZ'):'—';
const adbTime=d=>d.toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const adbNum=n=>Number(n||0).toLocaleString('uz-UZ');
const adbErr=e=>{
  const m=String((e&&e.message)||'');
  if(m==='signin')return 'Avval hisobga kiring.';
  if(m.indexOf('403')>=0)return 'Sizda admin huquqi yo‘q.';
  return 'Ma’lumot yuklanmadi. Internetni tekshirib, qayta urining.';
};
const adbInitials=u=>{const s=(u.full_name||u.email||'?').trim().split(/\s+/);return ((s[0]||'?')[0]+(s[1]?s[1][0]:'')).toUpperCase()};
const SVGNS='http://www.w3.org/2000/svg';
function adbSvg(tag,attrs,...kids){
  const e=document.createElementNS(SVGNS,tag);
  Object.keys(attrs||{}).forEach(k=>e.setAttribute(k,attrs[k]));
  kids.forEach(c=>{if(c)e.append(c)});
  return e;
}
/* Week-over-week change: last 7 days against the 7 days before them. */
function adbTrend(cur,prev){
  if(!prev&&!cur)return {txt:'0%',up:true,flat:true};
  if(!prev)return {txt:'yangi',up:true,flat:false};
  const p=Math.round((cur-prev)/prev*100);
  return {txt:(p>=0?'+':'')+p+'%',up:p>=0,flat:p===0};
}
function adbKpi(label,val,tone,hint,tr){
  const t=tr?h('span',{class:'adb-tr '+(tr.flat?'flat':tr.up?'up':'down'),text:(tr.flat?'•':tr.up?'▲':'▼')+' '+tr.txt+' (7 kun)'}):'';
  return h('div',{class:'adb-kpi '+tone},
    h('small',{class:'adb-kl',text:label}),
    h('b',{class:'adb-kv',text:val}),
    t,
    h('span',{class:'adb-kh',text:hint||''}));
}
/* Line chart of daily signups and daily active users. Pure SVG, no external library. */
function adbChart(series){
  const W=720,H=240,PL=36,PR=12,PT=16,PB=28;
  const n=series.length;
  const max=Math.max(4,...series.map(s=>Math.max(s.new_users,s.active_users)));
  const x=i=>PL+(n<=1?0:i*(W-PL-PR)/(n-1));
  const y=v=>H-PB-(v/max)*(H-PT-PB);
  const svg=adbSvg('svg',{viewBox:'0 0 '+W+' '+H,class:'adb-svg',role:'img','aria-label':'Kunlik ro‘yxatdan o‘tish va faollik'});
  svg.append(adbSvg('defs',{},adbSvg('linearGradient',{id:'adbg',x1:0,y1:0,x2:0,y2:1},
    adbSvg('stop',{offset:'0%','stop-color':'#7C95FF','stop-opacity':'.35'}),
    adbSvg('stop',{offset:'100%','stop-color':'#7C95FF','stop-opacity':'0'}))));
  for(let g=0;g<=4;g++){
    const v=Math.round(max*g/4),yy=y(v);
    svg.append(adbSvg('line',{x1:PL,x2:W-PR,y1:yy,y2:yy,class:'adb-grid'}));
    svg.append(adbSvg('text',{x:PL-6,y:yy+4,class:'adb-ax','text-anchor':'end'},document.createTextNode(String(v))));
  }
  const pts=key=>series.map((s,i)=>x(i)+','+y(s[key])).join(' ');
  const area='M'+x(0)+','+(H-PB)+' L'+series.map((s,i)=>x(i)+','+y(s.active_users)).join(' L')+' L'+x(n-1)+','+(H-PB)+' Z';
  svg.append(adbSvg('path',{d:area,fill:'url(#adbg)'}));
  svg.append(adbSvg('polyline',{points:pts('active_users'),class:'adb-line act'}));
  svg.append(adbSvg('polyline',{points:pts('new_users'),class:'adb-line new'}));
  series.forEach((s,i)=>{
    if(i%Math.ceil(n/6)===0||i===n-1){
      const d=new Date(s.day);
      svg.append(adbSvg('text',{x:x(i),y:H-8,class:'adb-ax','text-anchor':'middle'},document.createTextNode(d.getDate()+'.'+(d.getMonth()+1))));
    }
    const c=adbSvg('circle',{cx:x(i),cy:y(s.active_users),r:3.2,class:'adb-dot act'});
    c.append(adbSvg('title',{},document.createTextNode(s.day+' · faol: '+s.active_users+' · yangi: '+s.new_users)));
    svg.append(c);
  });
  return svg;
}
/* Circular gauge for a percentage (0–100). */
function adbGauge(pct){
  const R=54,C=2*Math.PI*R,p=Math.max(0,Math.min(100,pct||0));
  const svg=adbSvg('svg',{viewBox:'0 0 140 140',class:'adb-gauge','aria-label':'Faol akkauntlar '+p+'%'});
  svg.append(adbSvg('circle',{cx:70,cy:70,r:R,class:'adb-g-bg'}));
  svg.append(adbSvg('circle',{cx:70,cy:70,r:R,class:'adb-g-fg',transform:'rotate(-90 70 70)','stroke-dasharray':(C*p/100)+' '+C}));
  svg.append(adbSvg('text',{x:70,y:76,class:'adb-g-txt','text-anchor':'middle'},document.createTextNode(p+'%')));
  return svg;
}

function adbCsv(rows){
  const head=['id','email','ism','rol','daraja','faol','ro‘yxatdan_o‘tgan','darslar','imtihonlar','oxirgi_faollik'];
  const esc=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const lines=[head.map(esc).join(',')].concat(rows.map(r=>[r.id,r.email,r.full_name,r.role,r.level,r.is_active?'ha':'yo‘q',r.created_at,r.lessons_done,r.exams,r.last_active].map(esc).join(',')));
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['﻿'+lines.join('\n')],{type:'text/csv;charset=utf-8'}));
  a.download='foydalanuvchilar.csv';document.body.append(a);a.click();a.remove();
}

/* Mounts the dashboard at the top of the admin page. The card is placed synchronously; data loads after. */
function aDbMount(root){
  const wrap=h('div',{class:'adb'});
  const live=h('span',{class:'adb-live',text:'Live'});
  const stamp=h('small',{class:'tr adb-stamp',text:''});
  const refresh=h('button',{class:'b alt',type:'button',text:'Yangilash'});refresh.onclick=()=>load();
  const head=h('div',{class:'adb-head'},
    h('div',null,h('h3',{class:'adb-title',text:'Boshqaruv paneli'}),h('small',{class:'tr',text:'Ma’lumotlar serverdan, har 30 soniyada yangilanadi'})),
    h('div',{class:'adb-hr'},live,stamp,refresh));
  const kpis=h('div',{class:'adb-kpis'},h('small',{class:'tr',text:'Yuklanmoqda…'}));
  const chartCard=h('div',{class:'adb-panel adb-chart'});
  const sideCard=h('div',{class:'adb-panel adb-side'});
  const usersCard=h('div',{class:'adb-panel'});
  const msg=h('p',{class:'tr adb-msg',text:''});
  wrap.append(head,kpis,h('div',{class:'adb-grid2'},chartCard,sideCard),usersCard,msg);
  wrap.append(adbVideoCard());
  root.prepend(wrap);

  /* users table state (controls persist across refreshes) */
  const q=h('input',{type:'search',placeholder:'Ism, email yoki ID…',value:ADB.q,'aria-label':'Qidirish',class:'adb-in'});
  const act=h('select',{class:'adb-in','aria-label':'Holat'},
    h('option',{value:'all',text:'Barcha holatlar'}),h('option',{value:'active',text:'Faol'}),h('option',{value:'inactive',text:'Bloklangan'}));
  act.value=ADB.active;
  const from=h('input',{type:'date',class:'adb-in','aria-label':'Dan',value:ADB.from});
  const to=h('input',{type:'date',class:'adb-in','aria-label':'Gacha',value:ADB.to});
  const list=h('div',{class:'adb-list'});
  const pager=h('div',{class:'adb-pager'});
  const range=()=>({p_from:ADB.from?new Date(ADB.from+'T00:00:00').toISOString():null,p_to:ADB.to?new Date(ADB.to+'T23:59:59').toISOString():null});

  function drawUsers(rows){
    list.textContent='';
    if(!rows.length){list.append(h('p',{class:'tr',text:'Foydalanuvchi topilmadi.'}));return}
    rows.forEach(u=>{
      const toggle=h('button',{class:'b alt adb-act',type:'button',text:u.is_active?'Bloklash':'Faollashtirish'});
      toggle.onclick=async()=>{
        const verb=u.is_active?'bloklanadi (kira olmaydi)':'faollashtiriladi';
        if(!confirm('“'+(u.full_name||u.email)+'” akkaunti '+verb+'. Davom etasizmi?'))return;
        toggle.disabled=true;
        try{await adbRpc('admin_set_active',{p_user:u.id,p_active:!u.is_active});toast(u.is_active?'Bloklandi':'Faollashtirildi');load()}
        catch(e){msg.textContent=adbErr(e);toggle.disabled=false}
      };
      list.append(h('div',{class:'adb-row'},
        h('div',{class:'adb-av',text:adbInitials(u)}),
        h('div',{class:'adb-who'},
          h('b',{text:u.full_name||'(ismsiz)'}),
          h('div',{class:'tr adb-mail',text:u.email||''})),
        h('div',{class:'adb-meta'},
          h('span',{class:'adb-pill'+(u.is_active?'':' off'),text:u.is_active?'faol':'bloklangan'}),
          h('span',{class:'adb-pill alt',text:u.role}),
          h('span',{class:'tr',text:'Darslar: '+u.lessons_done+' · Imtihon: '+u.exams}),
          h('small',{class:'tr',text:'Oxirgi faollik: '+adbDate(u.last_active)+' · Ro‘yxatdan: '+adbDate(u.created_at)})),
        toggle));
    });
  }

  async function loadUsers(){
    const rows=await adbRpc('admin_list_users',Object.assign({p_search:ADB.q,p_active:ADB.active,p_limit:ADB.limit,p_offset:ADB.offset},range()));
    const total=rows&&rows.length?rows[0].total:0;
    drawUsers(rows||[]);
    pager.textContent='';
    const page=Math.floor(ADB.offset/ADB.limit)+1,pages=Math.max(1,Math.ceil(total/ADB.limit));
    const prev=h('button',{class:'b alt',type:'button',text:'← Oldingi'});prev.disabled=ADB.offset<=0;
    prev.onclick=()=>{ADB.offset=Math.max(0,ADB.offset-ADB.limit);load()};
    const next=h('button',{class:'b alt',type:'button',text:'Keyingi →'});next.disabled=page>=pages;
    next.onclick=()=>{ADB.offset+=ADB.limit;load()};
    const csv=h('button',{class:'b',type:'button',text:'CSV yuklash'});
    csv.onclick=async()=>{
      csv.disabled=true;
      try{const all=await adbRpc('admin_list_users',Object.assign({p_search:ADB.q,p_active:ADB.active,p_limit:200,p_offset:0},range()));adbCsv(all||[])}
      catch(e){msg.textContent=adbErr(e)}
      csv.disabled=false;
    };
    pager.append(prev,h('span',{class:'tr',text:page+' / '+pages+' · jami '+total}),next,csv);
  }

  function drawActivity(rows){
    const box=h('div',{class:'adb-feed'});
    if(!rows.length)box.append(h('p',{class:'tr',text:'Hozircha faoliyat yo‘q.'}));
    rows.forEach(r=>{
      const icon=r.kind==='signup'?'＋':r.kind==='lesson'?'✓':'✎';
      box.append(h('div',{class:'adb-fi'},
        h('span',{class:'adb-fic '+r.kind,text:icon}),
        h('div',{class:'adb-fb'},h('b',{text:r.who||''}),h('div',{class:'tr',text:r.detail||''})),
        h('small',{class:'tr adb-ft',text:new Date(r.at).toLocaleString('uz-UZ',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})})));
    });
    return box;
  }

  async function load(){
    msg.textContent='';
    try{
      const [st,series,feed]=await Promise.all([adbRpc('admin_stats'),adbRpc('admin_timeseries',{p_days:ADB.days}),adbRpc('admin_recent_activity',{p_limit:10})]);
      const sum=(a,k)=>a.reduce((s,x)=>s+(x[k]||0),0);
      const last=series.slice(-7),prev=series.slice(-14,-7);
      const trNew=adbTrend(sum(last,'new_users'),sum(prev,'new_users'));
      const trAct=adbTrend(sum(last,'active_users'),sum(prev,'active_users'));
      kpis.textContent='';
      kpis.append(
        adbKpi('Jami foydalanuvchi',adbNum(st.total_users),'blue','30 kunda: +'+adbNum(st.new_users_30d)),
        adbKpi('Faol akkauntlar',adbNum(st.active_users),'green','Bloklanmagan'),
        adbKpi('Yangi ro‘yxat (7 kun)',adbNum(st.new_users_7d),'violet','Oldingi haftaga nisbatan',trNew),
        adbKpi('Faol foydalanuvchi (7 kun)',adbNum(st.active_users_7d),'teal','Kunlik faollik jami',trAct),
        adbKpi('Yakunlangan darslar',adbNum(st.completed_lessons),'amber','Test o‘tilgan'),
        adbKpi('Imtihon urinishi',adbNum(st.exam_attempts),'blue','Yuborilgan: '+adbNum(st.exam_submitted)),
        adbKpi('O‘rtacha imtihon',st.avg_exam_percent==null?'—':st.avg_exam_percent+'%','green','Barcha natijalar'),
        adbKpi('AI so‘rovlar (7 kun)',adbNum(st.ai_calls_7d),'violet','AI Lehrer va imtihon'));

      chartCard.textContent='';
      chartCard.append(h('div',{class:'adb-ph'},h('h4',{text:'So‘nggi '+ADB.days+' kun'}),
        h('div',{class:'adb-legend'},h('span',{class:'lg new'},'Yangi ro‘yxatdan o‘tish'),h('span',{class:'lg act'},'Faol foydalanuvchilar'))));
      chartCard.append(series&&series.length?adbChart(series):h('p',{class:'tr',text:'Ma’lumot yo‘q.'}));

      const pct=st.total_users?Math.round(st.active_users/st.total_users*100):0;
      sideCard.textContent='';
      sideCard.append(h('div',{class:'adb-ph'},h('h4',{text:'Faol akkauntlar'})),
        h('div',{class:'adb-gwrap'},adbGauge(pct),
          h('div',{class:'adb-gl'},h('div',null,h('small',{class:'tr',text:'Faol'}),h('b',{text:adbNum(st.active_users)})),
            h('div',null,h('small',{class:'tr',text:'Bloklangan'}),h('b',{text:adbNum(st.total_users-st.active_users)})))),
        h('div',{class:'adb-ph'},h('h4',{text:'So‘nggi faoliyat'})),
        drawActivity(feed||[]));

      usersCard.textContent='';
      usersCard.append(h('div',{class:'adb-ph'},h('h4',{text:'Foydalanuvchilar'})),
        h('div',{class:'adb-filters'},q,act,from,to,h('button',{class:'b',type:'button',text:'Qidirish',onclick:apply})),
        list,pager);
      await loadUsers();
      live.classList.remove('off');
      stamp.textContent='Yangilandi: '+adbTime(new Date());
    }catch(e){
      live.classList.add('off');
      kpis.textContent='';kpis.append(h('small',{class:'tr',text:adbErr(e)}));
      chartCard.textContent='';sideCard.textContent='';usersCard.textContent='';
    }
  }
  function apply(){ADB.q=q.value.trim();ADB.active=act.value;ADB.from=from.value;ADB.to=to.value;ADB.offset=0;load()}
  q.onkeydown=e=>{if(e.key==='Enter')apply()};
  act.onchange=apply;from.onchange=apply;to.onchange=apply;

  /* Live monitoring: refresh every 30 s while the page is visible and the dashboard is on screen. */
  let timer=null;
  const tick=()=>{
    if(!document.body.contains(wrap)){clearInterval(timer);timer=null;return}
    if(!document.hidden)load();
  };
  if(timer)clearInterval(timer);
  timer=setInterval(tick,ADB_LIVE_MS);
  load();
}

/* ---------- Admin: lesson videos (YouTube link or uploaded mp4) ----------
   Rows live in public.lesson_videos (staff write, published rows readable by everyone); files live in the
   lesson-videos storage bucket. Unpublished videos are visible to staff only. */
const ADB_VIDEO_MAX=500*1024*1024;
function adbVideoCard(){
  const card=h('div',{class:'adb-panel'},h('div',{class:'adb-ph'},h('h4',{text:'Dars videolari (A1)'})),
    h('p',{class:'tr',text:'YouTube havolasini yozing yoki mp4 faylni yuklang. Nashr qilinmagan video o‘quvchilarga ko‘rinmaydi.'}));
  const list=h('div',{class:'adb-vlist'},h('small',{class:'tr',text:'Yuklanmoqda…'}));
  card.append(list);
  (async()=>{
    let rows=[];
    try{rows=await sbRest('GET','lesson_videos?select=*&course_code=eq.A1')||[]}catch(e){list.textContent='';list.append(h('small',{class:'tr',text:adbErr(e)}));return}
    const byNo={};rows.forEach(r=>{byNo[r.lesson_no]=r});
    list.textContent='';
    for(let n=1;n<=10;n++)list.append(adbVideoRow(n,byNo[n]||null));
  })();
  return card;
}
function adbVideoRow(n,cur){
  const L=(typeof A1_LESSONS!=='undefined'&&A1_LESSONS.find(x=>x.no===n))||null;
  const status=h('small',{class:'tr',text:cur?(cur.published?'Nashr qilingan':'Qoralama')+(cur.storage_path?' · fayl':'')+(cur.youtube_id?' · YouTube':''):'Video yo‘q'});
  const title=h('input',{type:'text',class:'adb-in',placeholder:'Video sarlavhasi',value:cur?cur.title:'','aria-label':'Sarlavha'});
  const link=h('input',{type:'text',class:'adb-in',placeholder:'YouTube havolasi yoki ID',value:cur&&cur.youtube_id?'https://youtu.be/'+cur.youtube_id:'','aria-label':'YouTube'});
  const file=h('input',{type:'file',accept:'video/mp4,video/webm',class:'adb-in','aria-label':'Video fayl'});
  const pub=h('input',{type:'checkbox'});pub.checked=!!(cur&&cur.published);
  const msg=h('p',{class:'tr adb-msg',text:''});
  const save=h('button',{class:'b',type:'button',text:'Saqlash'});
  save.onclick=async()=>{
    msg.textContent='';
    const raw=link.value.trim();
    let yt=null;
    if(raw){
      const m=raw.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/)||raw.match(/^([A-Za-z0-9_-]{11})$/);
      if(!m){msg.textContent='YouTube havolasi noto‘g‘ri.';return}
      yt=m[1];
    }
    let path=cur&&cur.storage_path||null;
    const f=file.files&&file.files[0];
    save.disabled=true;
    try{
      if(f){
        if(f.size>ADB_VIDEO_MAX){msg.textContent='Fayl 500 MB dan katta.';save.disabled=false;return}
        msg.textContent='Fayl yuklanmoqda…';
        const tk=await cloud.token();
        const p='A1/lesson-'+n+'.mp4';
        const r=await fetch(SB_URL+'/storage/v1/object/lesson-videos/'+p,{method:'POST',
          headers:{apikey:SB_KEY,Authorization:'Bearer '+tk,'x-upsert':'true','Content-Type':f.type||'video/mp4'},body:f});
        if(!r.ok){msg.textContent='Fayl yuklanmadi (xato '+r.status+'). Hajm va ruxsatni tekshiring.';save.disabled=false;return}
        path=p;
      }
      if(pub.checked&&!yt&&!path){msg.textContent='Nashr qilish uchun YouTube havolasi yoki fayl kerak.';save.disabled=false;return}
      await sbRest('POST','lesson_videos?on_conflict=course_code,lesson_no',
        {course_code:'A1',lesson_no:n,title:title.value.trim().slice(0,160),youtube_id:yt,storage_path:path,published:pub.checked,updated_at:new Date().toISOString()},
        {Prefer:'resolution=merge-duplicates,return=minimal'});
      toast('Saqlandi');
      load();
    }catch(e){msg.textContent=adbErr(e);save.disabled=false}
  };
  return h('div',{class:'adb-vrow'},
    h('div',{class:'adb-ph'},h('b',{text:n+'. '+(L?L.title:'Lektion '+n)}),status),
    title,link,file,
    h('label',{class:'adb-chk'},pub,h('span',{text:' Nashr qilish'})),
    save,msg);
}
