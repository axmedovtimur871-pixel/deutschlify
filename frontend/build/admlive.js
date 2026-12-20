/* ---------- Admin: Live-Planung, all groups' lessons (admin sees every group through RLS) ---------- */
async function alMain(){
  const root=$('al-root');root.innerHTML='';
  try{
    const rows=await sbRest('GET','live_sessions?select=id,title,scheduled_at,status,started_at,ended_at,groups(name,cefr_level)&order=scheduled_at.desc&limit=200');
    const upcoming=rows.filter(r=>r.status==='scheduled'||r.status==='live').length;
    root.append(h('div',{class:'lms-head'},h('div',{},h('h2',{text:'Live-Planung'}),h('p',{class:'lms-sub',text:upcoming+' ta yaqin dars · jami '+rows.length+' ta'})) ));
    if(!rows.length){root.append(lmsEmpty('Hali jonli dars rejalashtirilmagan. Darslar guruh sahifasida o‘qituvchi tomonidan qo‘shiladi.'));return}
    const st={scheduled:'Rejalashtirilgan',live:'Jonli',ended:'Tugagan',cancelled:'Bekor qilingan'};
    const tbl=h('table',{class:'adm-tbl'},
      h('thead',{},h('tr',{},h('th',{text:'Vaqt'}),h('th',{text:'Guruh'}),h('th',{text:'Mavzu'}),h('th',{text:'Holat'}))),
      h('tbody',{},...rows.map(r=>h('tr',{},
        h('td',{'data-l':'Vaqt',text:lmsFmt(r.scheduled_at)}),
        h('td',{'data-l':'Guruh',text:r.groups?(r.groups.cefr_level+' – '+r.groups.name):'—'}),
        h('td',{'data-l':'Mavzu',text:r.title}),
        h('td',{'data-l':'Holat'},h('span',{class:'tag'+(r.status==='live'?' warn':''),text:st[r.status]||r.status}))))));
    root.append(h('section',{class:'card'},h('div',{class:'tbl-wrap'},tbl)));
  }catch(e){root.append(h('p',{class:'lms-err',text:lmsErr(e)}))}
}
