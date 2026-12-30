/* ---------- App shell: navigation, layout state and motion ----------
   One menu for every page and every visitor: a sidebar on desktop, a drawer plus bottom bar on phones.
   All learning logic lives in the main script above; this file only decides where the user is. */
(()=>{
const MAIN=[['home','Home'],['teacher','AI Lehrer'],['speak','AI Sprecher'],['lessons','Lessons'],['vocab','My Vocabulary'],['learn','Exercises'],['stats','My results'],['profile','Profile']];
const MORE=[['assess','Shaxsiy xarita'],['flash','Flashcards'],['translate','Translator'],['settings','Settings']];
const BAR=[['home','Home'],['teacher','Lehrer'],['speak','Sprecher'],['mock','Mock Test'],['profile','Profile']];
/* MVP 1.0: only three modules plus home and profile are shown in navigation. Other code is kept, just not listed. */
const MVP_ONLY=true;
window.MVP_ONLY=MVP_ONLY; // shared flag for other modules (e.g. exam.js hides Speaking in MVP)
const MVP_NAV=[['home','Bosh sahifa','home'],['lessons','Deutsch lernen','learn'],['vocab','Wortschatz','vocab'],['stats','Mening progressim','stats'],['profile','Profil','profile']];
const MVP_BAR=[['home','Bosh sahifa'],['lessons','Lernen'],['vocab','So‘zlar'],['stats','Progress'],['profile','Profil']];
const TITLE={vocab:'Wortschatz',lvl:'Einstufung',certs:'Meine Zertifikate',verify:'Zertifikat prüfen',certadm:'Zertifikate verwalten',workbook:'Arbeitsbuch',mvp:'Bosh sahifa',admlive:'Live-Planung',mitteilungen:'Mitteilungen',home:'Übersicht',dash:'Übersicht',groups:'Guruhlar',teach:'Dars paneli',mygroup:'Mening guruhim',live:'Jonli dars',mock:'Mock Test',exam:'Prüfung',privacy:'Privacy policy',home:'Home',teacher:'AI Lehrer',speak:'AI Sprecher',vocab:'My Vocabulary',lessons:'Lessons',learn:'Exercises',stats:'My results',profile:'Profile',flash:'Flashcards',translate:'Translator',settings:'Settings',admin:'Admin',ladmin:'Lesson management',pladmin:'Placement exams',mockadm:'Mock Test (telc)',placement:'Einstufung',roadmap:'My roadmap',myresults:'My placement results',auth:'Account'};
const GROUP={exam:'learn',read:'learn',listen:'learn',mock:'mock',practice:'learn',smart:'learn',import:'learn',collections:'vocab'};
const PAGE={privacy:'p-privacy',read:'p-read',listen:'p-listen',mock:'p-mock',translate:'p-translate',learn:'p-learn',lessons:'p-lessons'};
const PK={'p-mvp':'home','p-admlive':'admlive','p-notif':'mitteilungen','p-dash':'home','p-groups':'groups','p-teach':'teach','p-mygroup':'mygroup','p-live':'mygroup','p-exam':'learn',home:'home','p-privacy':'home','p-translate':'translate','p-learn':'learn','p-read':'learn','p-listen':'learn','p-mock':'mock','p-teacher':'teacher','p-sprechen':'speak','p-lessons':'lessons','p-level':'lessons','p-auth':'auth','p-admin':'admin','p-ladmin':'ladmin','p-mockadm':'admin'};
const TAB={overview:'home',tests:'stats',goals:'stats',ach:'stats'};
const KEEP=new Set(['vocab','learn','stats','flash','home','profile','lessons']);
const body=document.body,q=(s,r)=>(r||document).querySelector(s),qa=(s,r)=>[...(r||document).querySelectorAll(s)];
let K='home',cur='home';

window.nav=function(key,arg){
  const u=curUser();
  if(key==='start')key=u?'home':'register';
  if(key==='overview')key='home';
  K=GROUP[key]||key;
  if(key==='home'){if(u&&MVP_ONLY){openPage('p-mvp');mvpMain()}else if(u){openPage('p-dash');dashMain()}else openPage('home')}
  else if(key==='dash'){openPage('p-dash');dashMain()}
  else if(key==='mock'){openPage('p-mock');vMockHub()}
  else if(plNav(key,arg)){}
  else if(pmNav(key)){}
  else if(key==='payadmin'){openPage('p-payadmin');payMain()}
  else if(key==='pladmin'){openPage('p-pladmin');plaMain()}
  else if(key==='mockadm'){openPage('p-mockadm');maMain()}
  else if(key==='lessons'){stuLevels();wbRenderLessonsBlock()}
  else if(key==='stulesson'){stuLesson(arg)}
  else if(key==='ladmin'){openPage('p-ladmin');lmMain()}
  else if(key==='groups'){openPage('p-groups');lgMain(arg)}
  else if(key==='teach'){openPage('p-teach');ltMain()}
  else if(key==='mygroup'){openPage('p-mygroup');lsMain()}
  else if(key==='live'){openPage('p-live');llMain(arg)}
  else if(key==='mitteilungen'){openPage('p-notif');notifMain()}
  else if(key==='admlive'){openPage('p-admlive');alMain()}
  else if(key==='workbook'){openPage('p-workbook');wbMain()}
  else if(key==='lvl'){openPage('p-lvl');lvlIntro($('lvl-root'))}
  else if(key==='verify'){openPage('p-cert');certVerifyMain(arg)}
  else if(key==='certs'){openPage('p-cert');certMyMain()}
  else if(key==='certadm'){openPage('p-cert');certAdminMain()}
  else if(PAGE[key])openPage(PAGE[key]);
  else if(key==='teacher'){openPage('p-teacher');vLehrer(arg)}
  else if(key==='speak'){openPage('p-sprechen');vSpeak()}
  else if(key==='collections')vList();
  else if(key==='practice')vLearn(null);
  else if(key==='smart')vSmart();
  else if(key==='import')vImport();
  else if(key==='mock'){openPage('p-mock');vMockHub()}
  else if(key==='exam'){openPage('p-exam');vExam(arg)}
  else if(key==='assess')assessOpen();
  else if(key==='login'||key==='register')vAuth(key,arg);
  else if(key==='admin'){location.hash='#admin';chkAdmin()}
  else if(key==='logout'){store.set('session',null);cloud.signOut();if(location.hash==='#admin')location.hash='';renderAuth();openPage('home');toast('Signed out')}
  else{openPage('p-profil');renderProfile(key)}
  shellSync();
};

/* Mobile bottom bar: follow the visible bottom edge while Safari's toolbar animates.
   visualViewport shrinks/shifts when the toolbar shows or hides; we lift the bar by the gap. */
(function(){
  var bar=document.getElementById('bar');
  if(!bar)return;
  var vv=window.visualViewport,raf=0;
  function sync(){
    raf=0;
    var off=vv?Math.max(0,window.innerHeight-(vv.height+vv.offsetTop)):0;
    bar.style.setProperty('--bar-lift',Math.round(off)+'px');
  }
  function req(){if(!raf)raf=requestAnimationFrame(sync)}
  if(vv){vv.addEventListener('resize',req);vv.addEventListener('scroll',req)}
  window.addEventListener('resize',req,{passive:true});
  window.addEventListener('orientationchange',req,{passive:true});
  sync();
})();

function moveInd(){
  const sn=$('sb-nav'),si=q('.sb-ind',sn),so=q('.sb-i.on',sn);
  if(si){si.style.opacity=so?1:0;if(so)si.style.transform='translateY('+so.offsetTop+'px)'}
}
window.shellSync=function(id){
  if(id)cur=id;
  body.classList.toggle('landing',cur==='home'&&!curUser());
  if(cur==='p-profil')K=TAB[dtab]||dtab;else if(PK[cur])K=PK[cur];else if(cur==='p-cards'&&!KEEP.has(K))K='vocab';
  body.classList.remove('sb-open');body.dataset.page=cur;
  qa('[data-k]').forEach(b=>{const on=b.dataset.k===K;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  $('ab-title').textContent=T(TITLE[K]||'DEUTSCH KOMPASS');
  document.title=(K==='home'?'':T(TITLE[K]||'')+' · ')+'DEUTSCH KOMPASS'+(K==='home'?' – '+T('Learning German is now easier.'):'');
  if(cur==='home')live();
  if(cur==='p-lessons')cont($('lessons-continue'));
  moveInd();
};

const isDark=()=>prefs().theme!=='light';
const themeBtn=()=>{const b=h('button',{class:'iconb','aria-label':isDark()?'Switch to light theme':'Switch to dark theme',onclick:()=>{store.set('prefs',{...prefs(),theme:isDark()?'light':'dark'});applyPrefs();shellRender()}});b.innerHTML=ico(isDark()?'sun':'moon');return b};
const langBtn=()=>h('button',{class:'iconb lng','aria-label':'Switch language',onclick:()=>setLang(lang()==='uz'?'en':'uz')},lang()==='uz'?'EN':'UZ');
const item=(key,label,icon)=>h('button',{class:'sb-i','data-go':key,'data-k':key},ic(icon||key),h('span',{text:label}));

window.shellRender=function(){
  const u=curUser(),p=u?prof(u):null;
  const sn=$('sb-nav');sn.innerHTML='';
  if(MVP_ONLY){
    sn.append(h('span',{class:'sb-ind'}),...MVP_NAV.map(([k,l,ic])=>item(k,l,ic)));
  } else if(u){
    const NAV=[['home','Übersicht','home'],['lessons','Mein Kurs','lessons'],['mygroup','Meine Gruppe','teacher'],['mygroup','Live-Unterricht','mic'],['mygroup','Hausaufgaben','tests'],['lessons','Kursbuch','lessons'],['vocab','Wortschatz','vocab'],['learn','Grammatik','learn'],['stats','Ergebnisse','stats'],['mitteilungen','Mitteilungen','ach'],['profile','Profil','profile']];
    const seenK=new Set();
    sn.append(h('span',{class:'sb-ind'}),...NAV.map(([k,l,ic],i)=>{const el=item(k,l,ic);if(seenK.has(k))el.dataset.k=k+'-'+i;seenK.add(k);return el}));
  } else {
    sn.append(h('span',{class:'sb-ind'}),...MAIN.map(([k,l])=>item(k,l)),h('div',{class:'sb-label',text:'More'}),...MORE.map(([k,l])=>item(k,l,k==='assess'?'goals':null)));
  }
  if(u&&(u.role==='teacher'||u.role==='admin'||u.role==='super_admin')){sn.append(item('teach','Dars paneli','teacher'))}
  if(u&&(u.role==='admin'||u.role==='super_admin')){sn.append(h('div',{class:'sb-label',text:'Verwaltung'}),item('admin','Dashboard','home'),item('groups','Gruppen','teacher'),item('admin','Benutzer','profile'),item('admlive','Live-Planung','mic'),item('certadm','Zertifikate','admin'),h('div',{class:'sb-label',text:'Weitere'}),item('ladmin','Lesson management','admin'),item('pladmin','Placement exams','admin'),item('mockadm','Mock Test (telc)','admin'),item('payadmin','Payments & subscriptions','admin'))}
  // Premium promo card (reference). Visual only: the action is disabled until Premium opens.
  sn.append(h('div',{class:'sb-prem','aria-hidden':'false'},h('span',{class:'sb-prem-ic','aria-hidden':'true'},ic('crown')),h('b',{text:'Premium'}),h('p',{text:'Barcha kurslar va qo‘shimcha imkoniyatlar'}),(function(){const b=h('button',{class:'b sb-prem-b',text:'Tez orada'});b.disabled=true;return b})()));
  const sf=$('sb-foot');sf.innerHTML='';
  if(u)sf.append(h('button',{class:'sb-user','data-go':'profile','aria-label':'Profile'},avatarEl(p,38),h('div',{},h('b',{text:(p.first+' '+p.last).trim()||u.name}),h('small',{text:u.email}))),h('button',{class:'sb-i','data-go':'logout'},ic('logout'),h('span',{text:'Sign out'})));
  else sf.append(h('div',{class:'sb-auth'},h('button',{class:'b','data-go':'register',text:'Register'}),h('button',{class:'b alt','data-go':'login',text:'Login'})));
  const ar=$('ab-right');ar.innerHTML='';
  if(u)ar.append(h('div',{class:'ab-vsearch','aria-hidden':'true'},ic('search'),h('span',{class:'ab-vs-t',text:'Dars, mavzu yoki lug‘at qidirish…'})),h('span',{class:'ab-vbell','aria-hidden':'true'},ic('bell')));
  ar.append(langBtn(),themeBtn());
  if(u)ar.append(h('button',{class:'iconb','data-go':'profile','aria-label':'Profile',style:'border-radius:50%'},avatarEl(p,34)));
  else ar.append(h('button',{class:'b ab-login','data-go':'login',text:'Login'}));
  const bar=$('bar');bar.innerHTML='';bar.append(...(MVP_ONLY?MVP_BAR:BAR).map(([k,l])=>h('button',{'data-go':k,'data-k':k},ic(k),l)));
  qa('[data-ai-chip]').forEach(e=>{e.hidden=lehrerOn()});
  shellSync();
};

/* "Continue learning": the last lesson the visitor opened, remembered on this device */
function cont(box){
  if(!box)return;const l=store.get('last',null);box.innerHTML='';box.hidden=!(l&&LEVELS[l.code]&&LEVELS[l.code].lessons[l.i]);
  if(box.hidden)return;
  box.append(h('button',{class:'pc wide gold',onclick:()=>showLesson(l.code,l.i)},h('div',{},h('b',{text:'Continue learning'}),h('span',{text:l.code+' · '+LEVELS[l.code].lessons[l.i].t})),h('span',{class:'b'},'Continue',ic('arrow','go'))));
}
/* Device numbers on the guest home page: read from this browser, never invented */
let liveSeen=false;
function live(){
  const box=$('lp-live');if(!box)return;
  const D0=dstr(),cs=allCards(null).map(x=>x.k),log=getLog(),S=computeStats(cs,log,D0);
  const v={words:cs.length,tests:getTests().length,streak:streakInfo(log.map(e=>e.d),D0).cur};
  qa('[data-live]',box).forEach(e=>{const k=e.dataset.live;if(k==='acc'){e.textContent=S.accuracy===null?'—':S.accuracy+'%';return}e.dataset.n=v[k];e.textContent=v[k]});
  $('lp-live-note').textContent=T(cs.length||log.length?'Live from this device, counted from your own activity.':'These are your numbers on this device. They start at zero and grow from your first word.');
  cont($('home-continue'));
}

/* Interface language: remember the English source of every static text node, then swap on demand */
const I18=[];
(function walk(n){for(const c of [...n.childNodes]){
  if(c.nodeType===3){if(c.nodeValue.trim())I18.push([c,c.nodeValue])}
  else if(c.nodeType===1&&!/^(SCRIPT|STYLE)$/.test(c.tagName)){
    ['placeholder','aria-label'].forEach(a=>{if(c.hasAttribute(a))I18.push([c,c.getAttribute(a),a])});walk(c)}
}})(body);
function applyLang(){
  document.documentElement.lang=lang()==='uz'?'uz':'en';
  I18.forEach(([n,en,k])=>{if(k)n.setAttribute(k,T(en));else n.nodeValue=T(en)});
}
window.setLang=function(l){
  LANG=l==='uz'?'uz':'en';store.set('prefs',{...prefs(),ui:LANG});applyLang();shellRender();document.dispatchEvent(new Event('langchange'));
  if(cur==='p-profil')renderProfile();else if(cur==='p-auth'&&vAuth.last)vAuth(vAuth.last[0],vAuth.last[1]);
  else if(cur==='p-teacher')vLehrer();else if(cur==='p-sprechen')vSpeak();
};
applyLang();

/* Static icon slots, menu buttons */
qa('[data-ic]').forEach(e=>{e.innerHTML=ico(e.dataset.ic)});
[['ab-menu','menu'],['sb-close','x'],['sb-min','collapse']].forEach(([id,n])=>{$(id).innerHTML=ico(n)});
const openSide=()=>body.classList.add('sb-open'),closeSide=()=>body.classList.remove('sb-open');
$('ab-menu').onclick=openSide;$('sb-close').onclick=closeSide;$('scrim').onclick=closeSide;
if(store.get('sbmin',false))body.classList.add('sb-min');
$('sb-min').onclick=()=>{const m=body.classList.toggle('sb-min');store.set('sbmin',m);setTimeout(moveInd,340)};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSide()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){e.preventDefault();nav(b.dataset.go)}});
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg'))closeModal()});
addEventListener('resize',moveInd);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(moveInd);

/* Scroll-triggered reveals and count-up */
const rv=qa('.rv');
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;e.target.classList.add('in');io.unobserve(e.target);
    if(e.target.id==='lp-live'&&!liveSeen){liveSeen=true;fx(e.target)}}),{threshold:.1,rootMargin:'0px 0px -4% 0px'});
  rv.forEach(e=>io.observe(e));
}else rv.forEach(e=>e.classList.add('in'));

shellRender();
if(location.hash==='#admin')chkAdmin();
else if(curUser()&&!/^#verify\//.test(location.hash))nav('home'); // a verification link must open the verification page, also when signed in
})();
;(()=>{const openVerify=()=>{const m=/^#verify\/([A-Za-z0-9]+)$/.exec(location.hash);if(m)nav('verify',m[1])};
  openVerify();
  // an open app receives a verification link as a hash change, not as a new page load
  window.addEventListener('hashchange',openVerify);
})();
