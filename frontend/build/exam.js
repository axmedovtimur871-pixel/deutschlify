/* ---------- Prüfungsvorbereitung: exam levels, official resource library, rules and confirmation ----------
   The formats come from the official telc pages (checked 2026-11-19); nothing here is estimated. Official sample
   tests are linked on telc.net, not copied: DEUTSCH KOMPASS is not a telc partner and does not host telc material.
   Practice tasks are DEUTSCH KOMPASS original content and are marked as such; their scoring is practice feedback. */
const EXAM_VERIFIED='2026-11-19';
const EXAM_LEVELS=[
  {code:'A1',name:'telc Deutsch A1',title:'Start Deutsch 1 / telc Deutsch A1',
   page:'https://www.telc.net/sprachpruefungen/zertifikatspruefung/deutsch/start-deutsch-1-/-telc-deutsch-a1/',
   zip:'https://www.telc.net/fileadmin/user_upload/mock_exams/Deutsch/telc_deutsch_a1.zip',
   written:[['Hören','3 Teile','ca. 20 Min.'],['Lesen und Schreiben','3 und 2 Teile','45 Min.']],
   oral:[['Sprechen','3 Teile','ca. 15 Min.','i.d.R. 4 Teilnehmende','keine Vorbereitungszeit']]},
  {code:'A2',name:'telc Deutsch A2',title:'Start Deutsch 2 / telc Deutsch A2',
   page:'https://www.telc.net/sprachpruefungen/deutsch/start-deutsch-2-telc-deutsch-a2/',
   zip:'https://www.telc.net/fileadmin/user_upload/mock_exams/Deutsch/telc_deutsch_a2_01.zip',
   written:[['Hören','3 Teile','ca. 20 Min.'],['Lesen','3 Teile','50 Min.'],['Schreiben','2 Teile','Zeit nicht angegeben']],
   oral:[['Sprechen','3 Teile','ca. 15 Min.','i.d.R. 2 Teilnehmende','keine Vorbereitungszeit']]},
  {code:'A2·B1',name:'telc Deutsch A2·B1',title:'telc Deutsch A2·B1',
   page:'https://www.telc.net/sprachpruefungen/zertifikatspruefung/deutsch/telc-deutsch-a2b1/',
   zip:'https://www.telc.net/fileadmin/user_upload/mock_exams/Deutsch/telc_Deutsch_A2_B1.zip',
   written:[['Leseverstehen','4 Teile','45 Min.'],['Sprachbausteine · Lesen und Schreiben','3 Teile','35 Min.'],['Hören und Schreiben','5 Teile','35 Min.'],['Schreiben','1 Teil','10 Min.']],
   oral:[['Sprechen','3 Teile','ca. 15 Min.','i.d.R. 2 Teilnehmende','keine Vorbereitungszeit']]},
  {code:'B1',name:'telc Deutsch B1',title:'Zertifikat Deutsch / telc Deutsch B1',
   page:'https://www.telc.net/sprachpruefungen/deutsch/zertifikat-deutsch-telc-deutsch-b1/',
   zip:'https://www.telc.net/fileadmin/user_upload/mock_exams/Deutsch/telc_deutsch_b1.zip',
   written:[['Lesen','3 Teile','90 Min.'],['Sprachbausteine','2 Teile','in „Lesen“ enthalten'],['Hören','3 Teile','ca. 30 Min.'],['Schreiben','1 Teil','30 Min.']],
   oral:[['Sprechen','3 Teile','ca. 15 Min.','i.d.R. 2 Teilnehmende','20 Min. Vorbereitungszeit']]},
  {code:'B2',name:'telc Deutsch B2',title:'telc Deutsch B2',
   page:'https://www.telc.net/sprachpruefungen/zertifikatspruefung/deutsch/telc-deutsch-b2/',
   zip:'https://www.telc.net/fileadmin/user_upload/mock_exams/Deutsch/telc_deutsch_b2.zip',
   written:[['Lesen','3 Teile','90 Min.'],['Sprachbausteine','2 Teile','in „Lesen“ enthalten'],['Hören','3 Teile','ca. 20 Min.'],['Schreiben','1 Teil','30 Min.']],
   oral:[['Sprechen','3 Teile','ca. 15 Min.','i.d.R. 2 Teilnehmende','20 Min. Vorbereitungszeit']]},
  {code:'C1',name:'telc Deutsch C1',title:'telc Deutsch C1',
   page:'https://www.telc.net/sprachpruefungen/zertifikatspruefung/deutsch/telc-deutsch-c1/',
   zip:'https://www.telc.net/fileadmin/user_upload/mock_exams/Deutsch/telc_deutsch_c1.zip',
   written:[['Lesen','3 Teile','90 Min. (20 Min. Pause)'],['Sprachbausteine','1 Teil','in „Lesen“ enthalten'],['Hören','3 Teile','ca. 40 Min.'],['Schreiben','1 Teil','70 Min.']],
   oral:[['Sprechen','2 Teile','ca. 16 Min.','i.d.R. 2 Teilnehmende','20 Min. Vorbereitungszeit']]}
];
const examLevel=code=>EXAM_LEVELS.find(l=>l.code===code)||null;
const examTab=(head,rows)=>h('div',{class:'ex-tw'},h('table',{class:'ex-table'},
  h('thead',{},h('tr',{},...head.map(x=>h('th',{},tn(x))))),
  h('tbody',{},...rows.map(r=>h('tr',{},...r.map(c=>h('td',{},tn(c))))))));

/* Mock Test: Full Mock (all four skills in order) and Einzeltraining (one skill). Practice tasks currently exist for A1;
   the other levels are shown as "in preparation" and cannot be started, so nothing fake is offered. */
const EXAM_AVAILABLE=code=>!!examBankFor(code);
const examSkill=id=>EXAM_SKILLS.find(s=>s.id===id)||null;
function examOpen(code,skill){openPage('p-exam');vExam(code,skill||null)}

/* Single shared Mock Test catalog. Users pick a test, not a level. A level code stays in the data model
   (EXAM_LEVELS / EXAM_BANK) so level-based grouping can be added later without changing the stored attempts. */
function examCatalog(){return EXAM_LEVELS.filter(l=>EXAM_AVAILABLE(l.code))}

/* Mock Test home: Full Mock first, then the four single skills, for every test in the catalog. */
/* MVP: Speaking and AI-feedback sections stay hidden in the mock hub (decision: Speaking/AI Lehrer off in MVP). */
const mockSkillHidden=id=>!!window.MVP_ONLY&&id==='sprechen';
const mockSkillDesc=s=>!!window.MVP_ONLY&&s.id==='schreiben'?'Kurze Texte schreiben.':s.desc;
function vMockHub(){
  const hub=document.getElementById('ex-hub');if(!hub)return;
  hub.innerHTML='';
  const tests=examCatalog();
  if(!tests.length){hub.append(h('div',{class:'card'},h('p',{text:'Hier erscheinen Mock Tests, sobald sie veröffentlicht sind.'})));return}
  tests.forEach(t=>hub.append(
    h('article',{class:'mk-full'},
      h('span',{class:'mk-tag',text:'Full Mock'}),
      h('h2',{text:t.title}),
      h('p',{class:'tr',text:'Alle vier Fertigkeiten in einer Simulation, in Reihenfolge.'}),
      h('button',{class:'b',text:'Full Mock starten',onclick:()=>examPick(null,t.code)})),
    h('div',{class:'mk-grid'},...EXAM_SKILLS.filter(s=>!mockSkillHidden(s.id)).map(s=>h('article',{class:'mk-card mk-'+s.id},
      h('h3',{text:s.name}),
      h('p',{text:mockSkillDesc(s)}),
      h('button',{class:'b alt',text:'Einzeltraining',onclick:()=>examPick(s.id,t.code)}))))));
}

/* Starts a test directly (no level step). Full Mock when skill is null, otherwise one skill. */
function examPick(skill,code){
  if(window.MVP_ONLY&&skill==='sprechen')return; // hidden in MVP
  openPage('p-exam');
  const t=code?examLevel(code):examCatalog()[0];
  if(!t||!EXAM_AVAILABLE(t.code)){
    const root=$('exam');if(!root)return;
    root.innerHTML='';
    root.append(h('button',{class:'b alt',text:'← Mock Test',onclick:()=>nav('mock')}),
      h('div',{class:'ptitle',style:'margin-top:14px'},h('h1',{text:'Mock Test'}),h('p',{text:'Derzeit ist kein Mock Test verfügbar.'})));
    return;
  }
  vExam(t.code,skill);
}

/* Rules and order for one level. Starting here creates or resumes the attempt. */
function vExam(code,skill){
  const root=$('exam');if(!root)return;
  const L=examLevel(code);
  if(!L)return examPick(skill||null,null);
  const sk=examSkill(skill);
  root.innerHTML='';
  const back=h('button',{class:'b alt',text:'← Mock Test',onclick:()=>nav('mock')});
  if(!EXAM_AVAILABLE(L.code)){
    root.append(back,h('div',{class:'ptitle',style:'margin-top:14px'},h('h1',{text:L.name}),h('p',{text:'Die Aufgaben für dieses Niveau sind noch in Vorbereitung.'})),
      h('div',{class:'card'},h('p',{text:'Dieses Niveau wird freigeschaltet, sobald die Übungsaufgaben fertig sind. Bis dahin können Sie A1 üben.'})));
    return;
  }
  const bank=examSkillBank(L.code,sk?sk.id:null);
  const c1=h('input',{type:'checkbox',id:'ex-c1'}),c2=h('input',{type:'checkbox',id:'ex-c2'});
  const go=h('button',{class:'b',disabled:'',text:'Simulation starten'});
  const sync=()=>{if(c1.checked&&c2.checked)go.removeAttribute('disabled');else go.setAttribute('disabled','')};
  c1.onchange=sync;c2.onchange=sync;
  go.onclick=()=>{if(c1.checked&&c2.checked)examStart(L,{skill:sk?sk.id:null})};
  const hasSpeak=bank.sections.some(s=>s.id==='sprechen');
  root.append(
    back,
    h('div',{class:'ptitle',style:'margin-top:14px'},h('h1',{text:(sk?sk.name+' · Einzeltraining':'Full Mock')+' · '+L.name}),h('p',{text:'Ablauf und Zeiten vor dem Start.'})),
    h('div',{class:'card'},h('div',{class:'k',text:'Ablauf'}),
      h('ol',{class:'mk-steps'},...bank.sections.map(s=>h('li',{},h('b',{text:s.name}),h('span',{text:' · '+s.minutes+' Min. · '+s.items.length+' Aufgaben'}))))),
    h('div',{class:'card ex-rules'},h('div',{class:'k',text:'Regeln'}),
      h('ul',{class:'ex-list'},
        h('li',{},tn('Die Zeit jedes Abschnitts läuft ab seinem Start und kann nicht angehalten werden.')),
        sk?null:h('li',{},tn('Abgeschlossene Abschnitte können nicht noch einmal geöffnet werden.')),
        h('li',{},tn('Antworten werden automatisch gespeichert. Nach dem Neuladen der Seite geht es an derselben Stelle weiter.')),
        h('li',{},tn('Läuft die Zeit ab, wird der Abschnitt gesperrt und der nächste beginnt.')),
        hasSpeak?h('li',{},tn('Für Sprechen wird das Mikrofon benötigt.')):null,
        h('li',{},tn('Diese Simulation ist ein Übungsgerät. Sie ist keine offizielle telc-Prüfung und liefert kein offizielles Ergebnis.')))),
    h('div',{class:'card'},
      h('label',{class:'chk'},c1,tn(' Ich habe die Regeln gelesen.')),
      h('label',{class:'chk'},c2,tn(' Ich verstehe, dass der Timer ab dem Start läuft.')),
      h('div',{class:'row'},go)));
  /* Lesen practice also keeps the existing grammar quick test (Sprachbausteine-style gap filling). */
  if(sk&&sk.id==='lesen'){
    const qb=h('div',{class:'mk-quick'});
    root.append(h('div',{class:'card'},h('div',{class:'k',text:'Schnelltest · Sprachbausteine'}),qb));
    mi=0;ms=0;if(typeof mockShow==='function')mockShow(qb);
  }
  root.scrollIntoView&&root.scrollIntoView({block:'start'});
}
