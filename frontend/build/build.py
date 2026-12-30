import sys,io
import os
B=os.path.dirname(os.path.abspath(__file__))+'/'
src=open(B+'../t/index.html',encoding='utf8').read().split('\n')
logo=open(B+'logo.css',encoding='utf8').read()
main='\n'.join(src[298:2080])
rd=lambda n:open(B+n,encoding='utf8').read()
def rep(a,b,n=1):
    global main
    c=main.count(a)
    assert c==n,(c,a[:70])
    main=main.replace(a,b)
def region(start,end,new,incl_end):
    global main
    i=main.index(start); j=main.index(end,i)
    assert main.count(start)==1,start
    main=main[:i]+new+main[j+(len(end) if incl_end else 0):]
rep("""const tabs=document.querySelectorAll('#tabs button');
tabs.forEach(b=>b.onclick=()=>{
  tabs.forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('#home section').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));
});
""","")
rep("document.getElementById('novoice').textContent='Brauzeringiz ovozni qo‘llamaydi.'","document.getElementById('novoice').textContent=T('Your browser does not support speech output.')")
rep("""<h3 style="margin-top:0">${t.title}</h3>""","<h3>${t.title}</h3>")
rep("""<button class="b alt" data-a="spk">🔊 Tinglash</button><button class="b alt" data-a="tr">Tarjimasi</button>""","""<button class="b alt" data-a="spk">Listen</button><button class="b alt" data-a="tr">Translation</button>""")
rep("`Gap ${si+1} / ${sents.length}`","T(`Sentence ${si+1} of ${sents.length}`)")
rep("'🇺🇿 '+sents[si][1]","sents[si][1]")
rep("""'<span class="good">✔ To‘g‘ri!</span>':`<span class="bad">✘ Noto‘g‘ri.</span> To‘g‘risi: <b>${sents[si][0]}</b>`""","""'<span class="good">'+T('Correct.')+'</span>':`<span class="bad">${T('Not quite.')}</span> ${T('Correct answer:')} <b>${sents[si][0]}</b>`""")
rep("$('out').textContent='Tarjima qilinmoqda...';","""$('out').style.color='';$('out').innerHTML='<span class="skel"></span><span class="skel" style="width:82%"></span><span class="skel" style="width:55%"></span>';""")
rep("'Tarjima topilmadi.'","T('No translation found.')")
rep("'Xatolik: internetni tekshiring va qayta urining.'","T('Could not translate. Check your connection and try again.')")
rep("$('cp').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText($('out').textContent);","$('cp').onclick=()=>{if(navigator.clipboard)navigator.clipboard.writeText($('out').textContent).then(()=>toast('Copied'),()=>toast('Could not copy'))};")
rep("""const bar=document.querySelectorAll('#bar button');
bar.forEach(b=>b.onclick=()=>{
  bar.forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('on',p.id===b.dataset.p||(b.dataset.p==='home'&&p.id==='home')));
  if(b.dataset.p==='p-profil')renderProfile();
  scrollTo(0,0);
});
""","")
region("$('go').onclick=async()=>{","$('spk').onclick=()=>{",rd('word.js'),False)
rep("const text=lang==='de'?$('out').textContent:$('src').value;","const text=lang==='de'?($('out').dataset.say||$('out').textContent):$('src').value;")
region("function speak(text,rate=1){","\n/* ---------- LESEN ---------- */",rd('speak.js'),False)
region("/* ---------- AI Lehrer(in) ---------- */","/* ---------- Mock test ---------- */",rd('exam.js')+'\n'+rd('exam_sim.js')+'\n'+rd('landing.js')+'\n'+rd('whiteboard.js')+'\n'+rd('ai.js')+'\n'+rd('talk.js')+'\n'+rd('live.js')+'\n'+rd('assess.js')+'\n'+rd('wheel.js')+'\n',False)
# Grammar quick test moved from the old Mock page to the Lesen practice page (renders into the box it is given).
rep("function mockShow(){\n  const box=$('mbox');box.innerHTML='';","function mockShow(box){\n  box=box||$('mbox');if(!box)return;box.innerHTML='';")
rep("b.onclick=()=>{mi=0;ms=0;mockShow()};","b.onclick=()=>{mi=0;ms=0;mockShow(box)};")
rep("setTimeout(()=>{mi++;mockShow()},900);","setTimeout(()=>{mi++;mockShow(box)},900);")
rep("const ls=LEVELS[code].lessons[i],lv=$('lv');lv.innerHTML='';","const ls=LEVELS[code].lessons[i],lv=$('lv');lv.innerHTML='';store.set('last',{code,i});")
rep("'Natija: '+ms+' / '+mq.length","T('Result: '+ms+' / '+mq.length)")
rep("b.className='b';b.textContent='Qayta boshlash'","b.className='b';b.textContent=T('Start again')")
rep("function openPage(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('on',p.id===id));scrollTo(0,0)}",
    "function openPage(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('on',p.id===id));scrollTo(0,0);if(typeof shellSync==='function')shellSync(id)}")
rep("const back=el('button','b alt','← Orqaga');back.onclick=()=>openPage('home');","const back=el('button','b alt','← Orqaga');back.onclick=()=>nav('lessons');")
rep("$('fcgo').onclick=()=>{vList();openPage('p-cards')};\n","")
rep("const r=$('fc');r.innerHTML='';return r};","const r=$('fc');r.innerHTML='';r.classList.remove('vin');void r.offsetWidth;r.classList.add('vin');return r};")
rep("back('Orqaga',()=>openPage('home'))","back('Orqaga',()=>nav('learn'))")
rep("else if(x==='text')e.textContent=a[x];else e.setAttribute(x,a[x])}k.flat().forEach(c=>c!=null&&e.append(c.nodeType?c:document.createTextNode(c)));return e}","else if(x==='text')e.textContent=T(a[x]);else e.setAttribute(x,x==='aria-label'||x==='placeholder'||x==='title'?T(a[x]):a[x])}k.flat().forEach(c=>c!=null&&e.append(c.nodeType?c:document.createTextNode(T(c))));return e}")
rep("const note=(box,t,bad)=>{box.textContent=t;","const note=(box,t,bad)=>{box.textContent=T(t);")
region("const getUsers=()=>store.get('users',[]);","function renderAuth(){",rd('accounts.js')+'\n',False)
region("function renderLevels(){","function showLesson(code,i){",rd('courses.js')+'\n'+rd('course_a1.js')+'\n'+rd('course_ui.js')+'\n'+rd('admin_db.js')+'\n'+rd('lm.js')+'\n'+rd('stu.js')+'\n'+rd('placement.js')+'\n'+rd('pladmin.js')+'\n'+rd('lms.js')+'\n'+rd('studash.js')+'\n'+rd('notif.js')+'\n'+rd('admlive.js')+'\n'+rd('lvlcert_logic.js')+'\n'+rd('cert_pdf.js')+'\n'+rd('certs.js')+'\n'+rd('mvp.js')+'\n'+rd('syncmerge.js')+'\n'+rd('sync.js')+'\n'+rd('wb_l1.js')+'\n'+rd('wb_chapters.js')+'\n'+rd('wb_audio_manifest.js')+'\n'+rd('wb_player.js')+'\n'+rd('workbook.js')+'\n'+rd('mockadmin.js')+'\n'+rd('premium.js')+'\n'+rd('payadmin.js')+'\n',False)
region("function renderAuth(){","function aGate(){",rd('auth.js'),False)
region("const DT=[","\napplyPrefs(true);",rd("dash.js").rstrip("\n"),True)
for a,b in [("'Ismni kiriting (2–60 belgi).'","'Please enter your name (2 to 60 characters).'"),("'Email noto‘g‘ri.'","'That email address is not valid.'"),
  ("'Parol kamida 6 belgi bo‘lsin.'","'The password needs at least 6 characters.'"),("'Parollar mos kelmadi.'","'The passwords do not match.'"),
  ("'Bu email bilan akkaunt allaqachon bor.'","'An account with this email already exists.'"),
  ("'Ism 1–40 belgi bo‘lsin.'","'First name is required (up to 40 characters).'"),("'Familiya 40 belgidan oshmasin.'","'Last name can be up to 40 characters.'"),
  ("'Username: 3–20 ta kichik lotin harf, raqam, _ yoki nuqta.'","'Username: 3 to 20 lowercase letters, digits, underscores or dots.'"),("'Bu username band.'","'That username is already taken.'"),
  ("'Darajani tanlang.'","'Please choose a level.'"),("'Maqsad 120 belgidan oshmasin.'","'The learning goal can be up to 120 characters.'")]:
    rep(a,b)
rep("const r=adm(),box=h('div',{class:'res'});if(msg)note(box,msg,bad);","const r=adm(),box=h('div',{class:'res'});if(msg)note(box,msg,bad);aDbMount(r);")
rep("h('h3',{text:'Akkauntlar ('+us.length+')',style:'margin-top:0'})","h('h3',{text:'Shu qurilmadagi akkauntlar ('+us.length+')',style:'margin-top:0'})")
rep("u.email+' · '+u.created.slice(0,10)","u.email+' · '+String(u.created||'').slice(0,10)")
def landing_body(b):
    i = b.index('<div id="home"')
    j = b.index('<!-- ===================== AI LEHRER')
    return b[:i] + rd('landing.html') + '\n' + b[j:]
head='''<!DOCTYPE html>
<html lang="uz">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>DEUTSCH KOMPASS – Nemis tilini o‘rganish endi osonroq</title>
<meta name="description" content="DEUTSCH KOMPASS is a personal German learning space built around your own vocabulary: flashcards, spaced repetition, tests and honest statistics.">
<meta name="theme-color" content="#0E1630">
<meta property="og:title" content="DEUTSCH KOMPASS – Learn German. Your Way.">
<meta property="og:description" content="An intelligent learning experience designed around your goals, your vocabulary, and your progress.">
<meta property="og:image" content="https://deutschkompass.uz/assets/brand/dk-og-image.png">
<link rel="icon" type="image/svg+xml" href="assets/brand/dk-favicon.svg">
<link rel="apple-touch-icon" href="assets/brand/dk-favicon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
'''
out=head+rd('a.css')+rd('talk.css')+rd('wb.css')+rd('home.css')+rd('motion.css')+rd('exam.css')+rd('course.css')+rd('adb.css')+rd('live.css')+rd('assess.css')+rd('wheel.css')+rd('lessons.css')+rd('placement.css')+rd('payments.css')+rd('kit.css')+rd('winter.css')+rd('kompass.css')+rd('desktop.css')+rd('lms.css')+rd('sd.css')+rd('workbook.css')+rd('v2.css')+'\n/* Brand mark (embedded so it never causes a layout shift) */\n'+logo+'\n</style>\n</head>\n'+landing_body(rd('b.html')).replace('</main>',rd('privacy.html')+'\n</main>',1)+'<script>\n'+rd('i18n.js')+main+'\n</script>\n<script id="shell">\n'+rd('shell.js')+'</script>\n</body>\n</html>\n'
out=out.replace('<body class="app">','<body class="app">\n<div id="wx" aria-hidden="true"><div class="wx-light"></div><canvas></canvas></div>',1)
out=out.replace('</body>','<script>\n'+rd('kompass.js')+'</script>\n<script>\n'+rd('winter.js')+'</script>\n</body>',1)
open(sys.argv[1],'w',encoding='utf8').write(out)
import shutil, os
_vsrc = os.path.join(B, 'vendor'); _vdst = os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), 'vendor')
if os.path.isdir(_vsrc):
    os.makedirs(_vdst, exist_ok=True)
    for _f in os.listdir(_vsrc):
        if _f.endswith(('.js','.ttf','.md')): shutil.copy(os.path.join(_vsrc,_f), os.path.join(_vdst,_f))
print('ok',len(out))
