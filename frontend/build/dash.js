/* --- UI helpers: icons, toast, modal, count-up --- */
const IC={
  speaker:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  check:'<path d="M5 12.5 10 17l9-10"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  alert:'<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17.5v.5"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  crown:'<path d="M3 8l4.5 4L12 6l4.5 6L21 8l-2 11H5L3 8z"/>',
  mock:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3.5h6v2.5H9z"/><path d="M9 11.5h6M9 15.5h3"/><path d="M14.2 15.3l1.6 1.6 3-3.2"/>',
  overview:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  home:'<path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M9.5 21v-6h5v6"/>',
  vocab:'<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h12"/><path d="M9 8h6"/>',
  flash:'<rect x="3" y="8" width="14" height="11" rx="2"/><path d="M7 8V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2"/>',
  translate:'<path d="M4 6h9M8.5 4v2M11.5 6c-.7 3.4-3 6-6.5 7.5M6 9c1 1.8 2.8 3.2 5 4"/><path d="M13 20l4-9 4 9M14.5 17h5"/>',
  tests:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="M9 14l2 2 4-4"/>',
  stats:'<path d="M3 20h18M6 20v-8M11 20V5M16 20v-6M21 20"/>',
  goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  ach:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14.5L7 21l5-3 5 3-1.5-6.5"/>',
  profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  learn:'<path d="M4 6h10M4 12h16M4 18h7"/><path d="M16 16l2 2 4-4"/>',
  admin:'<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/>',
  logout:'<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 16l-4-4 4-4M5 12h10"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h10"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
  collapse:'<path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/>',
  play:'<path d="M8 5l11 7-11 7z"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  teacher:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  speak:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  lessons:'<path d="M12 4l10 5-10 5L2 9z"/><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5"/>'
};
const ico=n=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+(IC[n]||'')+'</svg>';
const ic=(n,c)=>{const s=h('span',{class:'ic'+(c?' '+c:'')});s.innerHTML=ico(n);return s};
function toast(t){
  const b=$('toasts');if(!b)return;const d=h('div',{class:'toast',text:t});b.append(d);
  setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),260)},2400);
}
function openModal(title,body){
  const d=$('dlg');d.innerHTML='';d.classList.remove('closing');
  d.append(h('div',{class:'m-head'},h('h3',{id:'dlg-t',text:title}),h('button',{class:'iconb','aria-label':'Close',onclick:closeModal},ic('x'))),h('div',{class:'m-body'},body));
  if(d.showModal){if(!d.open)d.showModal()}else d.setAttribute('open','');
}
function closeModal(){
  const d=$('dlg');if(!d.open)return;d.classList.add('closing');
  setTimeout(()=>{d.classList.remove('closing');d.close?d.close():d.removeAttribute('open')},170);
}
function fx(root){
  if(!root||!root.querySelectorAll||typeof requestAnimationFrame==='undefined')return;
  const still=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  root.querySelectorAll('[data-n]').forEach(e=>{
    const n=+e.dataset.n,suf=e.dataset.suf||'';if(still||!n){e.textContent=n+suf;return}
    const t0=performance.now();(function st(t){const p=Math.min(1,(t-t0)/850),v=Math.round(n*(1-Math.pow(1-p,3)));e.textContent=v+suf;if(p<1)requestAnimationFrame(st)})(t0);
  });
}
const num=(n,suf)=>h('b',{'data-n':String(n),'data-suf':suf||'',text:n+(suf||'')});

/* --- Dashboard --- */
const D={};let dtab='overview';
const LBL={new:'New',learning:'Learning',learned:'Learned',difficult:'Difficult'};
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MODE_EN={srs:'review',write:'writing',article:'article',listen:'listening',test:'test'};
const ACH_EN={w100:['First 100 words','Save 100 words'],w500:['500-word mark','Save 500 words'],w1000:['1,000-word mark','Save 1,000 words'],s7:['7-day streak','Practise 7 days in a row'],s30:['30-day streak','Practise 30 days in a row'],
  expert:['Vocabulary expert','Master 50 words'],tmaster:['Test master','Complete 10 tests with an average above 80%'],first:['First test','Finish one vocabulary test'],five:['Five tests','Finish 5 tests'],
  words20:['20 words practised','Practise 20 words at least once'],learn10:['10 solid words','Get 10 words to a 21-day review interval'],art:['Article accuracy','80% accuracy over at least 20 answers'],
  streak3:['3 days in a row','Practise 3 days in a row'],streak7:['A full week','Practise 7 days in a row'],master:['Collection mastered','Master every word in a collection of 10 or more'],week:['Weekly challenge','Practise on 5 of the last 7 days']};
const achT=a=>(ACH_EN[a.id]||[a.t,a.d]);
const UZ_MON=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'],UZ_DAY=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
function dateText(d,withDay){
  if(lang()==='uz')return (withDay?UZ_DAY[d.getDay()]+', '+d.getDate()+'-'+UZ_MON[d.getMonth()]:d.getDate()+'-'+UZ_MON[d.getMonth()]+' '+d.getFullYear());
  return d.toLocaleDateString('en-GB',withDay?{weekday:'long',day:'numeric',month:'long'}:{day:'numeric',month:'long',year:'numeric'});
}
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const PLAN_EN={
  srs:s=>['Review your due words',plural(s.due,'word')+' due for review today.'],
  weak:s=>['Work on difficult words',plural(s.weak,'word')+' keep slipping. A short, focused round helps.'],
  article:s=>['Practise der, die, das','Your article accuracy is '+s.artAcc+'% over '+plural(s.artN,'answer')+'.'],
  write:s=>['Practise writing','Your writing accuracy is '+s.writeAcc+'% over '+plural(s.writeN,'answer')+'.'],
  new:s=>['Learn new words',plural(s.fresh,'saved word')+' not studied yet.'],
  builder:()=>['Try the sentence builder','You have not built a sentence yet.'],
  test:()=>['Take a short test','No test in the last 7 days.']};
const prefs=()=>Object.assign({remind:false,lang:'uz',theme:'light'},store.get('prefs',{}));
function applyPrefs(force){
  const p=prefs(),r=document.documentElement;
  if(r){if(p.theme==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',p.theme)}
  const pr=$('pair');if(pr&&(force||!pr._set)){pr.value='de|'+p.lang;pr._set=1}
}
function prof(u){
  const p=u.profile||{},parts=(u.name||'').split(' ');
  return{first:p.first!==undefined?p.first:parts[0]||'',last:p.last!==undefined?p.last:parts.slice(1).join(' '),
    username:p.username||(u.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_.]/g,'').slice(0,20)||'user'),level:p.level||'A1',goal:p.goal||'',avatar:p.avatar||''};
}
function saveProfile(u,patch,email){
  const p={...prof(u),...patch};
  const me={...(store.get('me',null)||u),profile:p,name:(p.first+' '+p.last).trim()||u.name};
  if(email&&email!==u.email)me.email=email;
  store.set('me',me);renderAuth();
  accountSync(p,email&&email!==u.email?email:'').catch(()=>{});
}
async function fileToAvatar(f){
  if(!f||!/^image\//.test(f.type))throw new Error('Please choose an image file.');
  if(f.size>8*1024*1024)throw new Error('The image must be smaller than 8 MB.');
  const bm=await createImageBitmap(f),s=Math.min(bm.width,bm.height),c=document.createElement('canvas');
  c.width=c.height=256;c.getContext('2d').drawImage(bm,(bm.width-s)/2,(bm.height-s)/2,s,s,0,0,256,256);
  return c.toDataURL('image/jpeg',.85);
}
function avatarEl(p,size){
  const a=h('div',{class:'avatar',style:'width:'+size+'px;height:'+size+'px;font-size:'+Math.round(size/2.6)+'px'});
  if(p.avatar){const i=h('img',{alt:'Profile picture',src:p.avatar,width:size,height:size});a.append(i)}else a.textContent=((p.first||'?')[0]+(p.last||'')[0]).toUpperCase().slice(0,2);
  return a;
}
const goProfile=()=>nav('home');
const toCards=()=>allCards(null);
const exitTo=()=>{openPage('p-profil');renderProfile()};
function weakSession(){const p=poolFor('weak',toCards(),dstr());if(p.length)session(p,'srs',exitTo)}
function svgLine(vals,unit){
  if(vals.length<2)return '<p class="tr">'+T('Not enough data yet.')+'</p>';
  const W=560,H=150,P=16,L=34,u=unit||'',mx=Math.max(...vals),mn=Math.min(...vals),rg=(mx-mn)||1,f=x=>x.toFixed(1);
  const pts=vals.map((v,i)=>[L+i*(W-L-P)/(vals.length-1),H-P-(v-mn)/rg*(H-2*P)]),s=pts.map(p=>f(p[0])+','+f(p[1])).join(' '),e=pts[pts.length-1];
  return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="Line chart, from '+mn+u+' to '+mx+u+'">'
   +'<line x1="'+L+'" x2="'+(W-P)+'" y1="'+(H-P)+'" y2="'+(H-P)+'" style="stroke:var(--line)"/><line x1="'+L+'" x2="'+(W-P)+'" y1="'+P+'" y2="'+P+'" style="stroke:var(--line);stroke-dasharray:3 5"/>'
   +'<polygon class="ar" points="'+L+','+(H-P)+' '+s+' '+f(e[0])+','+(H-P)+'"/><polyline class="ln" pathLength="1" points="'+s+'"/>'
   +'<circle cx="'+f(e[0])+'" cy="'+f(e[1])+'" r="4"/>'
   +'<text x="0" y="'+(P+4)+'">'+mx+u+'</text><text x="0" y="'+(H-P+4)+'">'+mn+u+'</text></svg>';
}
const chart=(v,u)=>{const d=h('div',{class:'chart'});d.innerHTML=svgLine(v,u);return d};
const tl=(n,l,ex)=>h('div',{class:'tile2'},typeof n==='number'?num(n):h('b',{text:String(n)}),h('small',{text:l}),ex||null);
const empty=(title,text,label,fn,glyph)=>h('div',{class:'card empty'},h('div',{class:'glyph','aria-hidden':'true',text:glyph||'Aa'}),h('h3',{text:title}),h('p',{class:'tr',text:text}),label?h('button',{class:'b',text:label,onclick:fn,style:'margin-top:8px'}):null);
const todayWords=(log,T)=>new Set(log.filter(e=>e.d===T).map(e=>e.k)).size;
const weekBars=(days,T,mini)=>{const max=Math.max(1,...days.map(x=>x.n)),H=mini?40:112;
  return h('div',{class:'bars'+(mini?' mini':''),role:'img','aria-label':'Answers per day: '+days.map(x=>DAYS[new Date(x.d+'T12:00:00').getDay()]+' '+x.n).join(', ')},
    ...days.map(x=>h('div',{class:x.d===T?'today':'',title:x.n+' on '+x.d},mini?null:h('small',{text:String(x.n)}),h('i',{style:'height:'+Math.round(x.n/max*H)+'px'}),mini?null:h('small',{text:DAYS[new Date(x.d+'T12:00:00').getDay()]}))))};
function runPlan(a){
  const cs=toCards(),T=dstr();
  if(a==='builder')return vBuilderHub();
  if(a==='testweak'||a==='testall'){const e=startTest(a==='testweak'?'weak':'all',10,'medium',QT.filter(t=>t!=='recog'));if(e)toast('Not enough word data for a test yet.');return}
  const p=poolFor(a,cs,T);if(!p.length)return toast('No matching words for this exercise yet.');
  session(p,a==='weak'?'srs':a,exitTo);
}
function allBadges(){
  const c=achCtx(),list=badges({...c,learned:c.learnedAll}).concat(achievements(c)),got=store.get('ach',{});let ch=false;
  list.forEach(a=>{if(a.done&&!got[a.id]){got[a.id]=c.T;ch=true}});if(ch)store.set('ach',got);
  return{list:list.map(a=>({...a,dn:!!(a.done||got[a.id]),on:got[a.id]||''})),got};
}

function renderProfile(tab){
  const root=$('dash');root.innerHTML='';const s=store.get('session',null),u=curUser();
  if(tab)dtab=tab;
  if(!u&&!['vocab','flash'].includes(dtab)){
    root.append(h('div',{class:'card empty vin',style:'max-width:560px;margin:8vh auto 0'},h('div',{class:'glyph','aria-hidden':'true',text:'Willkommen'}),h('h3',{text:s?'Your session has expired':'Your dashboard is waiting'}),
      h('p',{class:'tr',text:s?'Log in again to continue where you left off.':'Log in or create an account to see your overview, statistics, goals and achievements.'}),
      h('div',{class:'row',style:'justify-content:center;margin-top:18px'},h('button',{class:'b',text:'Log in',onclick:()=>vAuth('login','profil')}),h('button',{class:'b alt',text:'Create account',onclick:()=>vAuth('register','profil')}))));
  }else{
    const body=h('div',{class:'dbody vin',id:'dbc'});root.append(body);
    (D[dtab]||D.overview)(u,body);fx(body);
  }
  if(typeof shellSync==='function')shellSync();
}

const lessonsDone=()=>{let n=0;Object.keys(LEVELS).forEach(c=>LEVELS[c].lessons.forEach((l,i)=>{if(store.get('q_'+c+'_'+i,null)!==null)n++}));return n};
function pillars(){
  const P=(cls,title,desc,cta,go,chip)=>h('article',{class:'pc big '+cls},chip?h('span',{class:'chip soon',text:chip}):null,h('h2',{text:title}),h('p',{text:desc}),h('button',{class:'b','data-go':go},cta,ic('arrow','go')));
  return h('div',{},h('div',{class:'pcs two'},P('gold','AI Lehrer','Learn German with your personal AI teacher.','Start with the teacher','teacher',lehrerOn()?null:'AI connection pending'),
      P('green','AI Sprecher','Develop your German speaking and pronunciation.','Start speaking','speak')),
    h('article',{class:'pc wide blue'},h('div',{},h('h2',{text:'Mein Wortschatz'}),h('p',{text:'Save words, learn them and remember them.'})),h('button',{class:'b alt','data-go':'vocab'},'Go to my vocabulary',ic('arrow','go'))));
}
D.overview=(u,box)=>{
  const D0=dstr(),cs=toCards().map(x=>x.k),log=getLog(),S=computeStats(cs,log,D0),p=prof(u),pin=planInput(),plan=makePlan(pin);
  const goal=store.get('goal',{n:10}).n,td=todayWords(log,D0),cur=store.get('tcur',null),last=store.get('last',null),answers=log.filter(e=>e.d===D0).length;
  box.append(h('div',{class:'greet'},h('div',{},h('span',{class:'eyebrow',text:dateText(new Date(),true)}),h('h1',{text:'Hello, '+(p.first||u.name)+'!'}),h('p',{text:'What shall we learn today?'}))));
  if(prefs().remind&&td<goal)box.append(h('div',{class:'card remind'},h('b',{text:'Daily reminder'}),h('span',{text:plural(goal-td,'word')+' left to reach today’s goal.'})));
  box.append(pillars());
  const g=h('div',{class:'ov',style:'margin-top:16px'});box.append(g);

  /* Today's goal */
  const pr=Math.min(1,td/goal);
  g.append(h('div',{class:'card c4'},h('div',{class:'k'},'Today’s learning goal',h('button',{class:'linkb',text:'Change',onclick:()=>renderProfile('goals')})),
    h('div',{class:'ringrow'},(()=>{const r=h('div',{class:'ring',role:'img','aria-label':td+' of '+goal+' words practised'});r.innerHTML='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42"/><circle class="v" cx="50" cy="50" r="42" style="--p:'+pr+'"/></svg>';r.append(h('b',{text:Math.round(pr*100)+'%'}));return r})(),
      h('div',{},h('div',{class:'big'},num(td),h('small',{text:'/ '+goal+' words'})),h('div',{class:'tr',text:td>=goal?'Goal reached. Well done!':td?'A good start. Keep going.':'A few minutes are enough to begin.'})))));

  /* Continue learning */
  const cont=[];
  if(last&&LEVELS[last.code]&&LEVELS[last.code].lessons[last.i])cont.push(rowBtn(last.code+' · '+LEVELS[last.code].lessons[last.i].t,'Continue',()=>showLesson(last.code,last.i)));
  if(cur&&cur.qs)cont.push(rowBtn('Resume test · '+cur.qs.filter(q=>q.user!==undefined).length+' of '+cur.qs.length+' answered','Continue',()=>runTest(cur)));
  if(S.due)cont.push(rowBtn('Review '+plural(S.due,'due word'),'Start',()=>runPlan('srs')));
  g.append(h('div',{class:'card c4'},h('div',{class:'k',text:'Continue learning'}),...(cont.length?cont.slice(0,3):[h('p',{class:'tr',text:'Your last lesson and unfinished exercises will appear here.'}),h('div',{class:'foot'},h('button',{class:'b alt',text:'Open lessons',onclick:()=>nav('lessons')}))])));

  /* Recommendation, built from real activity */
  const t0=plan[0],rec=t0?PLAN_EN[t0.id](pin):null;
  g.append(h('div',{class:'card c4 w next'},h('div',{class:'k',text:'Recommended next'}),
    ...(rec?[h('h3',{text:rec[0]}),h('p',{style:'margin-top:8px',text:rec[1]}),h('div',{class:'foot'},h('button',{class:'b',onclick:()=>runPlan(t0.act)},'Start',ic('arrow','go')))]
      :S.total?[h('h3',{text:'You are all caught up'}),h('p',{style:'margin-top:8px',text:'Nothing needs attention right now. Free practice keeps things fresh.'}),h('div',{class:'foot'},h('button',{class:'b',onclick:()=>nav('practice')},'Free practice',ic('arrow','go')))]
      :[h('h3',{text:'Start with a few words'}),h('p',{style:'margin-top:8px',text:'Recommendations are built from your own results, so they begin once you have words to practise.'}),h('div',{class:'foot'},h('button',{class:'b',onclick:()=>nav('collections')},'Create a collection',ic('arrow','go')))])));

  box.append(h('h3',{class:'sect sm',text:'Your progress'}),h('div',{class:'tiles'},tl(p.level,'Current level'),tl(S.total,'Saved words'),tl(lessonsDone(),'Completed lessons'),tl(answers,'Exercises today')));
};

/* Wortschatz page (reference layout) on the shared vocabulary tables.
   Shared content: vocabulary_topics / vocabulary (published rows only; RLS hides drafts from learners).
   Personal data: user_vocabulary rows of the signed-in user only (own-row RLS). Nothing is invented. */
let wzTab='topics', wzTopic='', wzLevel='', wzQ='';
let WZ={topics:null,entries:null,saved:null,error:'',loading:false};
const WZ_LEVELS=['A1','A2','B1','B2','C1','C2'];
async function wzRest(method,path,body,extra){
  // Reads work for guests (anon key, RLS returns published rows); writes and personal rows need the session token.
  const tk=await cloud.token();
  const headers=Object.assign({'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+(tk||SB_KEY),Prefer:'return=representation'},extra||{});
  const r=await fetch(SB_URL+'/rest/v1/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  if(r.status===401&&tk){cloud.set(null);throw new Error('signin')}
  const txt=await r.text();
  if(!r.ok)throw new Error('db '+r.status);
  return txt?JSON.parse(txt):null;
}
const WZ_COLS='id,source_key,topic_id,sort_order,de_word,article,plural,pos,uz_meaning,explanation_de,example_de,example_uz,synonyms_de,word_family,level,audio_text,forms';
async function wzLoad(){
  if(WZ.loading)return;WZ.loading=true;WZ.error='';
  try{
    const [topics,entries]=await Promise.all([
      wzRest('GET','vocabulary_topics?select=id,title_de,title_uz,sort_order,target_entries&order=sort_order.asc'),
      wzRest('GET','vocabulary?select='+WZ_COLS+'&source_key=not.is.null&order=topic_id.asc,sort_order.asc&limit=1000')]);
    WZ.topics=topics||[];WZ.entries=entries||[];
    const uid=lmsUid();
    WZ.saved=uid?((await wzRest('GET','user_vocabulary?select=vocabulary_id&user_id=eq.'+uid))||[]).map(r=>r.vocabulary_id):[];
  }catch(e){WZ.error=String(e.message||e);WZ.topics=WZ.topics||[];WZ.entries=WZ.entries||[];WZ.saved=WZ.saved||[]}
  finally{WZ.loading=false}
}
async function wzToggleSaved(vocabId){
  const uid=lmsUid();if(!uid){nav('login');return}
  const on=WZ.saved.includes(vocabId);
  try{
    if(on){await wzRest('DELETE','user_vocabulary?user_id=eq.'+uid+'&vocabulary_id=eq.'+vocabId,undefined,{Prefer:'return=minimal'});WZ.saved=WZ.saved.filter(x=>x!==vocabId)}
    else{await wzRest('POST','user_vocabulary?on_conflict=user_id,vocabulary_id',{user_id:uid,vocabulary_id:vocabId,interval_days:0,ease:2.5,next_review_at:new Date().toISOString()},{Prefer:'resolution=ignore-duplicates,return=minimal'});WZ.saved.push(vocabId)}
  }catch(e){WZ.error=String(e.message||e)}
  renderWz();
}
function wzStats(box){
  const pub=WZ.entries||[];
  const card=(icon,big,label,tone)=>h('div',{class:'wz-stat tone-'+tone},h('span',{class:'wz-stat-ic','aria-hidden':'true'},ic(icon)),h('div',{},h('b',{text:big}),h('small',{text:label})));
  box.append(h('div',{class:'wz-stats'},
    card('vocab',String((WZ.topics||[]).length),'Mavzu','red'),
    card('flash',String(pub.length),'Lug‘at va iboralar','violet'),
    card('stats',String((WZ.saved||[]).length),'Saqlangan so‘z','amber'),
    card('learn',String(new Set(pub.map(e=>e.level)).size)+' daraja','A1–C1 darajalari','green')));
}
function wzHero(box){
  const more=h('p',{class:'wz-hint',hidden:''},'Mavzu tanlang, so‘zni yulduzcha bilan saqlang. Saqlangan so‘zlar faqat sizning hisobingizda ko‘rinadi.');
  const how=h('button',{class:'b alt wz-ghost',type:'button',onclick:()=>{more.hidden=!more.hidden}},ic('play'),'Qanday ishlaydi?');
  box.append(h('section',{class:'wz-hero'},
    h('div',{class:'wz-hero-t'},
      h('span',{class:'wz-pill',text:'Deutsch Kompass'}),
      h('h1',{},'Mein ',h('span',{class:'wz-accent',text:'Wortschatz'})),
      h('p',{class:'wz-lead',text:'Mavzular bo‘yicha nemischa lug‘atlarni o‘rganing, ma’nosini anglang va amalda qo‘llang.'}),
      h('div',{class:'wz-actions'},
        h('button',{class:'b wz-cta',type:'button',onclick:()=>{wzTab='topics';renderWz()}},'Mavzularni ko‘rish →'),
        how),
      more),
    h('span',{class:'wz-stripes','aria-hidden':'true'})));
}
function wzTopicCard(t,count){
  return h('button',{class:'wz-topic',type:'button',onclick:()=>{wzTopic=t.id;wzTab='words';renderWz()}},
    h('span',{class:'wz-topic-ic','aria-hidden':'true'},ic('vocab')),
    h('div',{class:'wz-topic-t'},h('b',{text:t.title_de}),h('small',{text:t.title_uz+' · '+count+' ta lug‘at'})),
    h('span',{class:'wz-chev','aria-hidden':'true',text:'›'}));
}
function wzNote(box,msg){box.append(h('p',{class:'wz-note',role:'status',text:msg}))}
function wzOwnCollections(box){
  // The learner's own local collections stay reachable from this page.
  if(!fd.cols.length)return;
  box.append(h('h3',{class:'wz-sub',text:'Mening to‘plamlarim'}));
  box.append(h('div',{class:'wz-grid'},...fd.cols.map(c=>h('button',{class:'wz-topic',type:'button',onclick:()=>vCol(c.id)},
    h('span',{class:'wz-topic-ic','aria-hidden':'true'},ic('vocab')),
    h('div',{class:'wz-topic-t'},h('b',{text:c.name}),h('small',{text:c.cards.length+' ta lug‘at'})),h('span',{class:'wz-chev','aria-hidden':'true',text:'›'})))));
}
function wzTopics(box){
  const topics=WZ.topics||[],ents=WZ.entries||[];
  if(WZ.error)wzNote(box,'Lug‘atlarni yuklab bo‘lmadi. Keyinroq qayta urinib ko‘ring.');
  if(!topics.length||!ents.length){
    box.append(h('div',{class:'wz-empty card'},h('h3',{text:'Lug‘atlar tez orada'}),h('p',{class:'tr',text:'Mavzular tahrir qilinib, nashr etilgandan so‘ng shu yerda chiqadi.'})));
  }else{
    const count=id=>ents.filter(e=>e.topic_id===id).length;
    box.append(h('div',{class:'wz-grid'},...topics.map(t=>wzTopicCard(t,count(t.id)))));
  }
  wzOwnCollections(box);
}
function wzEntryRow(e){
  const saved=(WZ.saved||[]).includes(e.id);
  const art=e.article?e.article+' ':'';
  const star=h('button',{class:'star'+(saved?' on':''),type:'button','aria-pressed':String(saved),'aria-label':saved?'Saqlangandan olib tashlash':'Saqlash',text:saved?'★':'☆',onclick:()=>wzToggleSaved(e.id)});
  const det=h('details',{class:'wz-row'},
    h('summary',{},star,h('span',{class:'wz-w',text:art+e.de_word}),h('span',{class:'wz-uz',text:e.uz_meaning}),h('span',{class:'wz-lvl',text:e.level})),
    h('div',{class:'wz-row-b'},
      e.plural?h('p',{},h('b',{text:'Ko‘plik: '}),e.plural):'',
      e.pos?h('p',{},h('b',{text:'So‘z turi: '}),e.pos):'',
      h('p',{},e.explanation_de),
      h('p',{class:'wz-ex'},e.example_de,h('br'),h('small',{text:e.example_uz||''})),
      e.synonyms_de?h('p',{},h('b',{text:'Sinonim: '}),e.synonyms_de):'',
      e.word_family?h('p',{},h('b',{text:'So‘z oilasi: '}),e.word_family):'',
      e.forms?h('p',{class:'wz-forms'},h('b',{text:'Fe’l shakllari: '}),[e.forms.infinitiv,e.forms.praeteritum,e.forms.perfekt].filter(Boolean).join(' · ')):'',
      e.forms&&e.forms.rektion?h('p',{},h('b',{text:'Boshqaruv: '}),e.forms.rektion):''));
  return det;
}
function wzWords(box){
  const ents=WZ.entries||[];
  const onlySaved=wzTab==='saved';
  const q=h('input',{type:'search',class:'wz-search','aria-label':'Lug‘at qidirish',placeholder:'Nemischa so‘z, tarjima yoki sinonim…',value:wzQ,autocomplete:'off'});
  const topicSel=h('select',{class:'wz-sel','aria-label':'Mavzu'},h('option',{value:'',text:'Barcha mavzular'}),...(WZ.topics||[]).map(t=>h('option',{value:t.id,text:t.title_de})));
  topicSel.value=wzTopic;
  const chips=h('div',{class:'wz-chips',role:'group','aria-label':'Daraja'},...WZ_LEVELS.map(l=>h('button',{class:'wz-chip'+(wzLevel===l?' on':''),type:'button','aria-pressed':String(wzLevel===l),onclick:()=>{wzLevel=wzLevel===l?'':l;renderWz()}},l)));
  const list=h('div',{class:'wz-list'});
  box.append(h('div',{class:'wz-filters card'},q,topicSel,chips));
  function fill(){
    list.innerHTML='';
    let rows=ents.filter(e=>(!wzTopic||e.topic_id===wzTopic)&&(!wzLevel||e.level===wzLevel));
    if(onlySaved)rows=rows.filter(e=>(WZ.saved||[]).includes(e.id));
    const ql=wzQ.trim().toLowerCase();
    if(ql)rows=rows.filter(e=>[e.de_word,e.uz_meaning,e.synonyms_de].some(v=>(v||'').toLowerCase().includes(ql)));
    if(!ents.length)list.append(h('p',{class:'wz-note',text:'Lug‘atlar tez orada chiqadi.'}));
    else if(!rows.length)list.append(h('p',{class:'wz-note',text:onlySaved?'Hali saqlangan so‘z yo‘q. Yulduzchani bosib so‘zlarni saqlang.':'Filtrlar bo‘yicha so‘z topilmadi.'}));
    else{list.append(h('p',{class:'tr',style:'margin:0',text:rows.length+' ta so‘z'}));rows.slice(0,200).forEach(e=>list.append(wzEntryRow(e)))}
  }
  q.oninput=()=>{wzQ=q.value;fill()};
  topicSel.onchange=()=>{wzTopic=topicSel.value;renderWz()};
  box.append(list);fill();
  if(!lmsUid())wzNote(box,'Saqlash uchun hisobingizga kiring.');
}
function wzTabs(box){
  const tabs=[['topics','Mavzular','vocab'],['words','Lug‘atlar','flash'],['saved','Meine Wörter','stats'],['flash','Lernmodus','learn'],['progress','Fortschritt','stats']];
  box.append(h('div',{class:'wz-tabs',role:'tablist'},...tabs.map(([k,t,i])=>h('button',{class:'wz-tab'+(wzTab===k?' on':''),role:'tab','aria-selected':String(wzTab===k),type:'button',onclick:()=>{wzTab=k;renderWz()}},ic(i),t))));
}
function renderWz(){
  const box=$('dbc');if(!box)return;
  const bar=document.querySelector('#appbar h2');if(bar)bar.textContent='Wortschatz';
  box.innerHTML='';box.classList.add('wz-page');
  wzHero(box);wzStats(box);wzTabs(box);
  const body=h('div',{class:'wz-body'});box.append(body);
  if(!WZ.entries&&!WZ.loading){body.append(h('p',{class:'tr',text:'Yuklanmoqda…'}));wzLoad().then(()=>renderWz());return}
  if(wzTab==='topics')wzTopics(body);
  else if(wzTab==='words')wzWords(body);
  else if(wzTab==='saved'){wzTab='saved';wzWords(body)}
  else if(wzTab==='flash')D.flash(curUser(),body);
  else D.stats(curUser(),body);
}
D.vocab=(u,box)=>{renderWz()};

D.flash=(u,box)=>{
  const src=h('select',{'aria-label':'Source',id:'flsrc'},...[['all','All words'],['fav','Favourites'],['hard','Difficult words'],...fd.cols.map(c=>['c'+c.id,c.name])].map(([v,t])=>h('option',{value:v,text:t})));
  const area=h('div');let pool=[],i=0,kn=0,np=0;
  function build(){
    let cs=toCards();const v=src.value;
    if(v==='fav')cs=cs.filter(x=>x.k.fav);else if(v==='hard')cs=cs.filter(x=>isWeak(x.k));else if(v.startsWith('c'))cs=cs.filter(x=>x.c.id===v.slice(1));
    pool=cs;i=0;kn=0;np=0;draw();
  }
  function draw(){
    area.innerHTML='';const any=toCards().length;
    if(!pool.length)return area.append(empty(any?'No words in this source':'No flashcards yet',any?'Choose a different source above.':'Flashcards are made from the words you save. Add a few and they appear here.',any?null:'Add your first word',()=>nav('collections'),'die Karte'));
    const it=pool[i],k=it.k;
    const front=h('div',{class:'fl-f'},h('div',{class:'fcw',text:dk(k)}),spkBtn(k.de,'align-self:center'),h('small',{class:'tr',style:'text-align:center',text:'Tap the card to see the answer'}));
    const back2=h('div',{class:'fl-b'},h('div',{class:'fcw',text:k.uz||'No translation yet'}),
      ...[['Synonyms',k.syn],['Antonyms',k.ant],['Example',k.ex],['Translation',k.exUz]].filter(x=>x[1]).map(([a,b])=>h('div',{class:'fcr'},h('small',{text:a}),h('div',{text:b}))));
    const card=h('div',{class:'flip',role:'button',tabindex:'0','aria-label':'Flashcard, press to flip',onclick:()=>card.classList.toggle('on'),onkeydown:e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();card.classList.toggle('on')}}},h('div',{class:'fl-in'},front,back2));
    const go=d=>{i=Math.max(0,Math.min(pool.length-1,i+d));draw()},mark=ok=>{record(it,'srs',ok,ok?'good':'again');ok?kn++:np++;go(1)};
    area.append(h('div',{class:'row'},h('b',{class:'prog',style:'margin-left:0',text:(i+1)+' / '+pool.length}),h('span',{class:'tr',style:'margin:0',text:'Known: '+kn+' · Needs practice: '+np})),
      h('div',{class:'pbar gold'},h('i',{style:'width:'+pctOf(i+1,pool.length)+'%;animation:none'})),card,
      h('div',{class:'row'},h('button',{class:'b',text:'I know this',onclick:()=>mark(true)}),h('button',{class:'b alt',text:'Needs practice',onclick:()=>mark(false)})),
      h('div',{class:'row'},h('button',{class:'b alt',text:'← Previous',onclick:()=>go(-1),...(i?{}:{disabled:''})}),h('button',{class:'b alt',text:'Next →',onclick:()=>go(1),...(i<pool.length-1?{}:{disabled:''})}),
        h('button',{class:'b alt',text:'Shuffle',onclick:()=>{pool=shuf(pool);i=0;draw()}})));
  }
  src.onchange=build;box.append(h('h3',{text:'Flashcards'}),h('div',{class:'card'},h('div',{class:'fld',style:'margin:0'},h('label',{for:'flsrc',text:'Source'}),src)),area);build();
};

D.tests=(u,box)=>{
  const tests=getTests().slice().reverse(),weakN=toCards().filter(x=>isWeak(x.k)).length;
  box.append(h('div',{class:'row',style:'margin:0 0 16px;justify-content:space-between'},h('h3',{class:'sect',style:'margin:0',text:'My Tests'}),h('button',{class:'b',text:'New test',onclick:()=>vTestSetup(null)})));
  if(!tests.length)return box.append(empty('No tests yet','Build a test from your own vocabulary. Every result is saved here with the questions you missed.','Create a test',()=>vTestSetup(null),'die Prüfung'));
  if(weakN)box.append(h('button',{class:'b alt',style:'margin-bottom:12px',text:'Practise difficult words ('+weakN+')',onclick:weakSession}));
  tests.slice(0,50).forEach(t=>{
    const pct=t.n?Math.round(t.score/t.n*100):0,wr=t.n-t.score,res=pct>=80?'Excellent':pct>=60?'Good':'Needs review';
    box.append(h('div',{class:'card'},h('div',{class:'row',style:'margin:0;justify-content:space-between'},h('b',{text:t.kind==='builder'?'Sentence builder':t.src}),h('span',{class:'vs '+(pct>=80?'s-learned':pct>=60?'s-learning':'s-difficult'),text:res})),
      h('div',{class:'tr',text:t.d+' · '+plural(t.n,'question')+' · '+t.score+' correct · '+wr+' wrong'}),
      h('div',{class:'row',style:'flex-wrap:nowrap'},h('div',{class:'pbar',style:'flex:1;margin:0'},h('i',{style:'width:'+pct+'%'})),h('b',{class:'num',text:pct+'%'})),
      wr?h('button',{class:'b alt',style:'margin-top:12px',text:'Review mistakes',onclick:()=>{box.innerHTML='';box.append(h('button',{class:'b alt',text:'← My Tests',onclick:()=>D.tests(u,(box.innerHTML='',box))}),h('h3',{text:'Mistakes',style:'margin:16px 0 10px'}),...reviewList(t,true))}}):null));
  });
};

D.stats=(u,box)=>{
  const T=dstr(),cs=toCards().map(x=>x.k),log=getLog(),S=computeStats(cs,log,T),A=analytics(getTests(),log,cs,T),goal=store.get('goal',{n:10}).n,td=todayWords(log,T);
  box.append(h('div',{class:'row',style:'margin:0 0 16px;justify-content:space-between'},h('h3',{class:'sect',style:'margin:0',text:'My results'}),h('div',{class:'row',style:'margin:0'},h('button',{class:'b alt',text:'My Tests',onclick:()=>renderProfile('tests')}),h('button',{class:'b alt',text:'Learning Goals',onclick:()=>renderProfile('goals')}),h('button',{class:'b alt',text:'Achievements',onclick:()=>renderProfile('ach')}))));
  if(!cs.length&&!log.length)return box.append(empty('No data yet','Add words and practise. Every chart on this page is drawn from your own activity.','Add your first word',()=>nav('collections'),'0'));
  const sp=store.get('spk',{n:0,ok:0}),P=v=>v===null?'—':v+'%';
  box.append(h('div',{class:'tiles',style:'margin-bottom:16px'},tl(S.total,'Words saved'),tl(S.learned,'Mastered'),tl(S.due,'Due for review'),tl(P(S.accuracy),'Answer accuracy'),tl(P(A.artAcc),'Article accuracy'),tl(P(A.writeAcc),'Writing accuracy')),
    h('div',{class:'card'},h('h3',{text:'Weekly activity'}),weekBars(S.days,T),h('div',{class:'tr',text:plural(S.week,'answer')+' this week · '+S.prev+' the week before'})),
    h('div',{class:'card'},h('h3',{text:'Vocabulary growth, last 30 days'}),chart(growthSeries(cs,T,30).map(x=>x.n))),
    h('div',{class:'card'},h('h3',{text:'Test results'}),A.trend.length?chart(A.trend,'%'):h('p',{class:'tr',text:'No tests yet.'}),A.trend.length?h('div',{class:'tr',text:'Score of your last '+plural(A.trend.length,'test')}):null),
    h('div',{class:'card'},h('h3',{text:'Today'}),h('div',{},num(td),' of '+goal+' words'),h('div',{class:'pbar gold'},h('i',{style:'width:'+pctOf(td,goal)+'%'}))),
    h('div',{class:'card'},h('h3',{text:'Other'}),h('div',{class:'tr',text:'Mock test: best score '+store.get('best',0)+' / '+mq.length}),h('div',{class:'tr',text:'Speaking: '+sp.ok+' / '+sp.n+' understood'}),
      h('div',{class:'tr',text:'Time spent practising is not measured yet.'})));
};

D.goals=(u,box)=>{
  const T=dstr(),log=getLog(),p=prof(u),td=todayWords(log,T),tw=getTests().filter(t=>dd(T,t.d)<7).length;
  const dg=store.get('goal',{n:10}).n,wg=store.get('wgoal',{n:5}).n,msg=h('div',{class:'res'});
  const again=()=>{D.goals(u,(box.innerHTML='',box));fx(box)};
  function fixed(title,cur,tg,key,unit){
    const i=h('input',{type:'number',min:'1',max:'500','aria-label':title});i.value=tg;
    return h('div',{class:'card'},h('div',{class:'row',style:'margin:0;justify-content:space-between'},h('b',{text:title}),h('b',{class:'num',text:pctOf(cur,tg)+'%'})),h('div',{class:'tr',text:cur+' of '+tg+' '+unit}),h('div',{class:'pbar gold'},h('i',{style:'width:'+pctOf(cur,tg)+'%'})),
      h('div',{class:'row'},i,h('button',{class:'b alt',text:'Save',onclick:()=>{const n=parseInt(i.value,10);if(!(n>=1&&n<=500))return note(msg,'Choose a goal between 1 and 500.',1);store.set(key,{n});toast('Goal saved');again()}})));
  }
  const goals=store.get('goals',[]);
  function form(g){
    const [tsel,tw2]=sel2('Goal type',[['level','Reach a level'],['custom','My own goal']],g?g.type:'level');
    const [li,lw]=fld('Name (for example: read 15 minutes a day)',g&&g.type==='custom'?g.label:''),[lv,lvw]=sel2('Target level',LV6.map(x=>[x,x]),g&&g.target?g.target:'B2');
    const sync=()=>{lw.hidden=tsel.value!=='custom';lvw.hidden=tsel.value!=='level'};tsel.onchange=sync;sync();
    return h('div',{class:'card'},h('h3',{text:g?'Edit goal':'New goal'}),tw2,lw,lvw,
      h('div',{class:'row'},h('button',{class:'b',text:'Save',onclick:()=>{
        const type=tsel.value;let o;
        if(type==='custom'){const l=li.value.trim();if(!l||l.length>80)return note(msg,'A name is required (up to 80 characters).',1);o={type,label:l}}
        else o={type,label:'Reach level '+lv.value,target:lv.value};
        const all=store.get('goals',[]);
        if(g){const x=all.find(z=>z.id===g.id);if(x)Object.assign(x,o)}else all.push({id:uid(),created:now(),doneOn:'',...o});
        store.set('goals',all);again();
      }}),h('button',{class:'b alt',text:'Cancel',onclick:again})));
  }
  box.append(h('div',{class:'row',style:'margin:0 0 16px;justify-content:space-between'},h('h3',{class:'sect',style:'margin:0',text:'Learning Goals'}),h('button',{class:'b',text:'New goal',onclick:()=>{box.innerHTML='';box.append(form(null),msg)}})),
    fixed('Daily word goal',td,dg,'goal','words today'),fixed('Weekly test goal',tw,wg,'wgoal','tests this week'),msg);
  goals.forEach(g=>{
    const pc=goalPct(g,{level:p.level,today:T}),label=g.type==='level'&&g.target?'Reach level '+g.target:g.label;
    box.append(h('div',{class:'card'},h('div',{class:'row',style:'margin:0;justify-content:space-between'},h('b',{text:label}),h('b',{class:'num',text:pc+'%'})),
      h('div',{class:'tr',text:g.type==='level'?'Current level: '+p.level:(pc===100?'Done today':'Not done today')}),h('div',{class:'pbar gold'},h('i',{style:'width:'+pc+'%'})),
      h('div',{class:'row'},
        g.type==='custom'?(()=>{const cb=h('input',{type:'checkbox',id:'g_'+g.id});cb.checked=g.doneOn===T;cb.onchange=()=>{const all=store.get('goals',[]),x=all.find(z=>z.id===g.id);if(x){x.doneOn=cb.checked?T:'';store.set('goals',all)}again()};return h('label',{class:'chk',for:'g_'+g.id,style:'margin:0'},cb,' Done today')})():null,
        h('button',{class:'b alt',text:'Edit',onclick:()=>{box.innerHTML='';box.append(form(g),msg)}}),
        h('button',{class:'b alt',text:'Delete',onclick:()=>{if(confirm(tr1('Delete the goal “'+label+'”?'))){store.set('goals',store.get('goals',[]).filter(z=>z.id!==g.id));again()}}}))));
  });
};

function achCtx(){
  const T=dstr(),cs=toCards().map(x=>x.k),log=getLog(),S=computeStats(cs,log,T),A=analytics(getTests(),log,cs,T),days=log.map(e=>e.d);
  const master=fd.cols.filter(c=>c.cards.length>=10&&c.cards.every(k=>k.srs&&k.srs.interval>=21)).length;
  return{total:cs.length,tests:A.tests,avg:A.avg||0,best:streakInfo(days,T).best,learnedAll:cs.filter(k=>wordStatus(k)==='learned').length,learned:S.learned,reviewed:cs.filter(k=>k.srs&&k.srs.tries>0).length,
    artN:A.artN,artAcc:A.artAcc,masterCols:master,active7:new Set(days.filter(d=>dd(T,d)>=0&&dd(T,d)<7)).size,T};
}
D.ach=(u,box)=>{
  const B=allBadges().list,n=B.filter(a=>a.dn).length;
  box.append(h('h3',{text:'Achievements'}),h('div',{class:'card'},h('div',{class:'row',style:'margin:0;justify-content:space-between'},h('b',{},num(n),' of '+B.length+' unlocked'),h('span',{class:'tr',style:'margin:0',text:'Earned only from real activity'})),h('div',{class:'pbar gold'},h('i',{style:'width:'+pctOf(n,B.length)+'%'}))));
  const g=h('div',{class:'achs',style:'grid-template-columns:repeat(auto-fill,minmax(230px,1fr))'});box.append(g);
  B.forEach(a=>g.append(h('div',{class:'ach'+(a.dn?' done':'')},h('b',{text:achT(a)[0]}),h('small',{text:achT(a)[1]}),
    a.dn?h('small',{style:'margin-top:10px;font-weight:700',text:'Unlocked'+(a.on?' · '+a.on:'')}):h('div',{},h('div',{class:'pbar gold'},h('i',{style:'width:'+pctOf(a.p,a.g)+'%'})),h('small',{text:a.p+' / '+a.g})))));
};

function editProfile(u){
  const p=prof(u),msg=h('div',{class:'res','aria-live':'polite'});let av=p.avatar;
  const prev=h('div'),draw=()=>{prev.innerHTML='';prev.append(avatarEl({...p,avatar:av},84))};draw();
  const file=h('input',{type:'file',accept:'image/*',hidden:''});
  file.onchange=async()=>{try{av=await fileToAvatar(file.files[0]);draw();note(msg,'Photo selected. Save to keep it.')}catch(e){note(msg,e.message||'The image could not be read.',1)}};
  const [fi,fw]=fld('First name',p.first),[la,lw]=fld('Last name',p.last),[us,uw]=fld('Username',p.username),[em,ew]=fld('Email',u.email),[lv,lvw]=sel2('German level',LV6.map(x=>[x,x]),p.level),[go,gw]=fld('Learning goal',p.goal);
  em.type='email';em.setAttribute('autocapitalize','off');go.placeholder='For example: pass the B1 exam by June';us.setAttribute('autocapitalize','off');
  const save=h('button',{class:'b',text:'Save changes',onclick:()=>{
    const patch={first:fi.value.trim(),last:la.value.trim(),username:us.value.trim().toLowerCase(),level:lv.value,goal:go.value.trim(),avatar:av},mail=em.value.trim().toLowerCase(),users=getUsers();
    let e=validProfile(patch,users,u.id);
    if(!e&&(!emailOk(mail)||mail.length>120))e='Enter a valid email address.';
    if(!e&&users.some(x=>x.id!==u.id&&x.email===mail))e='Another account already uses this email.';
    if(e)return note(msg,e,1);
    saveProfile(u,patch,mail);closeModal();renderProfile('profile');toast('Profile saved');
  }});
  openModal('Edit profile',h('div',{},h('div',{class:'av-edit'},prev,h('div',{},h('div',{class:'row',style:'margin:0'},h('button',{class:'b alt',text:'Choose photo',onclick:()=>file.click()}),av?h('button',{class:'b alt',text:'Remove',onclick:()=>{av='';draw()}}):null),h('small',{style:'display:block;margin-top:8px',text:'Square images work best. Stored on this device.'}))),file,
    h('div',{class:'two'},fw,lw),h('div',{class:'two'},uw,lvw),ew,gw,msg,h('div',{class:'m-foot'},h('button',{class:'b alt',text:'Cancel',onclick:closeModal}),save)));
}
D.profile=(u,box)=>{
  const T=dstr(),p=prof(u),cs=toCards().map(x=>x.k),log=getLog(),S=computeStats(cs,log,T),sk=streakInfo(log.map(e=>e.d),T),tests=getTests().length,goals=store.get('goals',[]);
  const cover=h('div',{class:'cover','aria-hidden':'true'});
  cover.innerHTML='<svg viewBox="0 0 900 220" preserveAspectRatio="xMidYMid slice"><path d="M-40 150C180 40 380 250 620 120S900 60 960 110" stroke="#f3efe6" opacity=".09"/><path d="M-40 192C180 82 380 292 620 162S900 102 960 152" stroke="#c8372d"/><path d="M-40 234C180 124 380 334 620 204S900 144 960 194" stroke="#f2b705"/></svg><span class="lv">'+p.level+'</span>';
  const since=dateText(new Date(u.created),false);
  const fact=(l,v)=>h('div',{},h('small',{text:l}),h('span',{text:v||'Not set'}));
  box.append(cover,h('div',{class:'phead'},avatarEl(p,116),h('div',{class:'pinfo'},h('h2',{text:(p.first+' '+p.last).trim()||u.name}),h('div',{class:'tr'},'@'+p.username+'  ',h('span',{class:'lvl2',text:'Level '+p.level})),p.goal?h('div',{class:'tr',text:p.goal}):null),
      h('button',{class:'b',text:'Edit Profile',onclick:()=>editProfile(u)})),
    h('div',{class:'facts'},fact('First name',p.first),fact('Last name',p.last),fact('Username','@'+p.username),fact('Email',u.email),fact('German level',p.level),fact('Learning goal',p.goal),fact('Member since',since)),
    h('div',{class:'tiles'},tl(S.total,'Total vocabulary'),tl(tests,'Completed tests'),tl(sk.cur,'Learning streak, days',h('small',{style:'display:block',text:'Best: '+plural(sk.best,'day')})),
      tl(S.week,'Answers this week',weekBars(S.days,T,true)),tl(p.level,'Current level',h('small',{style:'display:block',text:'Change it in Edit Profile'}))),
    h('div',{class:'card',style:'margin-top:16px'},h('div',{class:'k'},'Learning goals',h('button',{class:'linkb',text:'Manage',onclick:()=>renderProfile('goals')})),
      h('div',{class:'act'},h('span',{class:'dot t',text:'1'}),h('span',{text:'Daily: '+store.get('goal',{n:10}).n+' words'})),h('div',{class:'act'},h('span',{class:'dot t',text:'2'}),h('span',{text:'Weekly: '+plural(store.get('wgoal',{n:5}).n,'test')})),
      ...goals.map((g,i)=>h('div',{class:'act'},h('span',{class:'dot t',text:String(i+3)}),h('span',{text:g.type==='level'&&g.target?'Reach level '+g.target:g.label})))));
};

/* Account deletion (Google Play requirement). Calls public.delete_my_account(), which removes only the signed-in user. */
function dangerCard(){
  const pmsg=h('div',{class:'res','aria-live':'polite'});
  const inp=h('input',{type:'text',autocomplete:'off',autocapitalize:'characters',placeholder:'DELETE',style:'max-width:220px'});
  const btn=h('button',{class:'b alt',type:'button',text:'Delete my account',style:'color:var(--red)'});
  btn.disabled=true;
  inp.addEventListener('input',()=>{btn.disabled=inp.value.trim()!=='DELETE'});
  btn.onclick=async()=>{
    btn.classList.add('busy');
    try{
      const tk=await cloud.token();if(!tk)throw new Error('signin');
      const r=await fetch(SB_URL+'/rest/v1/rpc/delete_my_account',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:'{}'});
      const d=await r.json().catch(()=>({}));
      if(!r.ok){
        const staff=String(d.message||'').indexOf('staff_account')>=0;
        note(pmsg,staff?'Admin or reviewer accounts cannot be deleted here. Contact the administrator.':'Could not delete the account. Check your connection and try again.',1);
        return;
      }
      cloud.signOut();store.set('session',null);
      toast('Your account has been deleted.');
      location.hash='';renderAuth();openPage('home');
    }catch(e){note(pmsg,'Could not delete the account. Check your connection and try again.',1)}
    finally{btn.classList.remove('busy')}
  };
  return h('div',{class:'card'},h('h3',{text:'Delete account'}),
    h('p',{class:'tr',style:'margin-top:0',text:'This permanently deletes your account, learning progress, vocabulary, test results, writing, payment history and subscription. It cannot be undone. Type DELETE to confirm.'}),
    h('div',{class:'row'},inp,btn),pmsg);
}
D.settings=(u,box)=>{
  const P=prefs(),msg=h('div',{class:'res'}),pmsg=h('div',{class:'res','aria-live':'polite'});
  const [th,thw]=sel2('Theme',[['dark','Dark'],['light','Light']],P.theme==='light'?'light':'dark'),[lg,lgw]=sel2('Default translation language',[['uz','Uzbek'],['en','English'],['ru','Russian']],P.lang),[ul,ulw]=sel2('Interface language',[['en','English'],['uz','O‘zbekcha']],lang());
  ul.onchange=()=>setLang(ul.value);
  th.onchange=()=>{store.set('prefs',{...prefs(),theme:th.value});applyPrefs();renderAuth()};
  lg.onchange=()=>{store.set('prefs',{...prefs(),lang:lg.value});applyPrefs(true);toast('Saved')};
  const rm=h('input',{type:'checkbox',id:'rm'});rm.checked=P.remind;rm.onchange=()=>{store.set('prefs',{...prefs(),remind:rm.checked});toast('Saved')};
  const [c0,c0w]=fld('Current password',''),[c1,c1w]=fld('New password',''),[c2,c2w]=fld('Repeat new password','');[c0,c1,c2].forEach(i=>i.type='password');c0.autocomplete='current-password';c1.autocomplete=c2.autocomplete='new-password';
  const pb=h('button',{class:'b',text:'Update password',onclick:async()=>{
      const np=c1.value;if(typeof crypto==='undefined'||!crypto.subtle)return note(pmsg,'Your browser does not support secure sign-in here (HTTPS is required).',1);
      if(np.length<6||np.length>100)return note(pmsg,'The new password needs at least 6 characters.',1);if(np!==c2.value)return note(pmsg,'The new passwords do not match.',1);
      pb.classList.add('busy');
      try{try{await cloud.signIn(u.email,c0.value)}catch(e){return note(pmsg,'The current password is not correct.',1)}
        await changePassword(np);
        c0.value=c1.value=c2.value='';note(pmsg,'Password updated.')}catch(e){note(pmsg,'Something went wrong. Please try again.',1)}finally{pb.classList.remove('busy')}
    }});
  box.append(h('h3',{text:'Settings'}),
    h('div',{class:'card'},h('h3',{text:'Appearance and language'}),h('div',{class:'two'},ulw,thw),lgw,msg),
    h('div',{class:'card'},h('h3',{text:'Reminders'}),h('label',{class:'chk',for:'rm'},rm,' Show a daily reminder on my overview'),h('p',{class:'tr',text:'The reminder appears inside DEUTSCH KOMPASS. No push notifications are sent.'})),
    h('div',{class:'card'},h('h3',{text:'Profile'}),h('div',{class:'row'},h('button',{class:'b alt',text:'Edit profile',onclick:()=>editProfile(u)}),h('button',{class:'b alt',text:'Learning goals',onclick:()=>renderProfile('goals')}))),
    h('div',{class:'card'},h('h3',{text:'Password'}),c0w,h('div',{class:'two'},c1w,c2w),pb,pmsg),
    dangerCard(),
    h('div',{class:'card'},h('h3',{text:'Account'}),h('p',{class:'tr',style:'margin-top:0',text:'Your account is stored on the server and works on every device. Vocabulary and test results are still saved in this browser.'}),
      h('div',{class:'row'},isAdmin()?h('button',{class:'b alt',text:'Admin panel',onclick:()=>nav('admin')}):null,h('button',{class:'b alt',text:'Sign out',onclick:()=>nav('logout')}))));
};
applyPrefs(true);
