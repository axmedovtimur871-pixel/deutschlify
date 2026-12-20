/* ---------- Student dashboard (Übersicht): real data only, empty states where nothing exists yet ---------- */
const DASH_LVL_NOTE={A1:'Anfänger',A2:'Grundlagen',B1:'Mittelstufe',B2:'Gute Mittelstufe',C1:'Fortgeschritten'};
const dashIni=n=>{const s=String(n||'?').trim().split(/\s+/);return ((s[0]||'?')[0]+(s[1]?s[1][0]:'')).toUpperCase()};
const dashDay=d=>d?new Date(d).toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'}):'';
const dashTime=d=>d?new Date(d).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):'';
const dashCard=(title,icon,body,extra)=>h('section',{class:'sd-card'},
  h('header',{class:'sd-ch'},h('span',{class:'sd-ci','aria-hidden':'true',text:icon||''}),h('h3',{text:title}),extra||''),body);
const dashEmpty=t=>h('p',{class:'sd-empty',text:t});

async function dashMain(){
  const root=$('sd-root');root.innerHTML='';
  const bar=document.querySelector('#appbar h2');if(bar)bar.textContent='Übersicht';
  try{
    const user=curUser();const uid=lmsUid();
    const first=(user&&user.name?String(user.name).split(' ')[0]:'');
    const rows=await sbRest('GET','group_members?select=group_id,groups(id,name,cefr_level,status,schedule)&user_id=eq.'+uid+'&status=eq.active');
    const groups=rows.map(r=>r.groups).filter(g=>g&&g.status==='active');
    const g=groups[0]||null;
    const sub=document.getElementById('ab-sub');if(sub)sub.textContent=g?g.cefr_level+' – '+g.name:'';
    let next=null,plans=[],assignments=[],mine=[],done=[],lessons=[],ov=null,nextTeacher='';
    if(g){
      [next,plans,assignments,mine,done,lessons,ov]=await Promise.all([
        sbRest('GET','live_sessions?group_id=eq.'+g.id+'&status=in.(scheduled,live)&order=scheduled_at.asc&limit=1'),
        sbRest('GET','lesson_plans?group_id=eq.'+g.id+'&order=position.asc'),
        sbRest('GET','assignments?group_id=eq.'+g.id+'&order=due_at.asc.nullslast'),
        sbRest('GET','submissions?user_id=eq.'+uid+'&select=*'),
        sbRest('GET','lesson_progress?user_id=eq.'+uid+'&status=eq.completed&select=lesson_id'),
        sbRest('GET','lessons?status=eq.published&select=id'),
        sbRest('POST','rpc/group_overview',{gid:g.id})]);
      nextTeacher=(ov&&ov.teachers&&ov.teachers[0]&&ov.teachers[0].full_name)||'';
    }
    const s=next&&next[0];
    const subBy=new Map(mine.map(x=>[x.assignment_id,x]));
    const openHw=assignments.filter(a=>!subBy.has(a.id)||subBy.get(a.id).grade==null);
    const total=lessons.length,doneN=done.length;
    const pct=total?Math.round(doneN/total*100):0;

    const bigTitle=g?'Deutsch '+g.cefr_level:'Deutsch';
    root.append(h('div',{class:'sd-hero'},
      h('div',{class:'sd-hero-t'},
        h('h1',{},'Willkommen zurück',first?', '+first+'!':'!'),
        h('p',{class:'sd-lead',text:g?'Machen Sie heute einen weiteren Schritt auf Ihrem Deutsch-Weg.':'Sie sind noch keiner Gruppe zugeordnet. Der Administrator ordnet Sie einer Gruppe zu.'})),
      g?h('button',{class:'sd-hero-g',onclick:()=>nav('mygroup')},
        h('span',{class:'sd-hero-ic','aria-hidden':'true',text:'◎'}),
        h('div',{class:'sd-hero-gt'},h('b',{text:g.cefr_level+' – '+g.name}),h('small',{text:'Lehrer: '+(nextTeacher||'noch nicht zugewiesen')})),
        h('span',{class:'sd-hero-n',text:(ov?ov.member_count:0)+' Lernende'}),
        h('span',{class:'sd-chev','aria-hidden':'true',text:'›'})):''));

    const main=h('div',{class:'sd-main'});
    const side=h('div',{class:'sd-side'});
    const bottom=h('div',{class:'sd-bottom'});
    root.append(h('div',{class:'sd-grid'},main,side));
    root.append(bottom);

    // Mein Kurs with progress and chapter strip (chapters appear once lessons are published)
    main.append(dashCard('Mein Kurs: '+bigTitle,'◧',
      h('div',{},
        h('div',{class:'sd-prog'},h('span',{text:'Fortschritt: '+doneN+' von '+total+' Lektionen'}),h('b',{text:pct+' %'})),
        h('div',{class:'sd-bar'},h('i',{style:'width:'+pct+'%'})),
        total?'':h('p',{class:'sd-empty',text:'Die Kapitel werden bald veröffentlicht.'}))));

    // Bottom row: today's plan and recordings
    const planBox=h('div',{class:'sd-list'});
    if(!g)planBox.append(dashEmpty('Keine Gruppe – kein Lernplan.'));
    else if(!plans.length)planBox.append(dashEmpty('Heute ist noch kein Lernplan eingetragen.'));
    plans.slice(0,5).forEach(p=>planBox.append(h('div',{class:'sd-li'},h('span',{class:'sd-dot'}),h('div',{},h('b',{text:p.title}),h('small',{text:(p.objectives||[]).slice(0,2).join(' · ')})))));
    bottom.append(dashCard('Heutiger Lernplan','▤',planBox));
    bottom.append(dashCard('Letzte Aufzeichnungen','▶',dashEmpty('Noch keine Aufzeichnungen verfügbar. Aufzeichnungen erscheinen hier nach dem Live-Unterricht.')));

    // Right column: next live lesson, homework, my group, coursebook
    if(g){
      const live=s&&s.status==='live';
      const joinBtn=h('button',{class:'sd-join'+(live?'':' off'),onclick:()=>{if(live)nav('live',s.id)}},live?'▶ Am Unterricht teilnehmen':'Noch nicht gestartet');
      joinBtn.disabled=!live;
      side.append(dashCard('Nächster Live-Unterricht','▣',
        s?h('div',{},
          h('p',{class:'sd-meta',text:dashDay(s.scheduled_at)+' · '+dashTime(s.scheduled_at)}),
          h('b',{class:'sd-big',text:s.title}),
          joinBtn):dashEmpty('Kein Unterricht geplant.'),
        live?h('span',{class:'sd-live',text:'● Live'}):''));
    }
    const hw=h('div',{class:'sd-list'});
    if(!g)hw.append(dashEmpty('Keine Gruppe – keine Hausaufgaben.'));
    else if(!openHw.length)hw.append(dashEmpty(assignments.length?'Alle Hausaufgaben sind erledigt.':'Keine Hausaufgaben.'));
    openHw.slice(0,4).forEach(a=>hw.append(h('div',{class:'sd-li hw'},h('span',{class:'sd-box'}),h('div',{},h('b',{text:a.title}),h('small',{text:a.due_at?'bis '+dashDay(a.due_at)+' '+dashTime(a.due_at):'ohne Frist'})))));
    side.append(dashCard('Hausaufgaben','✓',hw,openHw.length?h('span',{class:'sd-badge',text:openHw.length+' offen'}):''));
    side.append(dashCard('Meine Gruppe','◎',
      g?h('button',{class:'sd-group',onclick:()=>nav('mygroup')},
        h('div',{},h('b',{text:g.cefr_level+' – '+g.name}),h('small',{text:(ov?ov.member_count:0)+' Lernende'})),
        h('span',{class:'sd-chev','aria-hidden':'true',text:'›'})):dashEmpty('Noch keiner Gruppe zugeordnet.')));
    side.append(dashCard('Kursbuch','▯',h('div',{},
      h('p',{class:'sd-meta',text:g?g.cefr_level+' – Kursbuch':'Kursbuch'}),
      h('button',{class:'sd-link',onclick:()=>nav('lessons')},'Kursbuch öffnen →'))));
  }catch(e){root.append(h('p',{class:'lms-err',text:lmsErr(e)}))}
}
