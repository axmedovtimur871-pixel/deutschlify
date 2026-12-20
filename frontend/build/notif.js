/* ---------- Mitteilungen: the signed-in user's own notifications (RLS: own rows only) ---------- */
async function notifMain(){
  const root=$('nt-root');root.innerHTML='';
  try{
    const uid=lmsUid();
    const rows=await sbRest('GET','notifications?user_id=eq.'+uid+'&select=id,kind,title,body,read_at,created_at&order=created_at.desc&limit=100');
    const unread=rows.filter(r=>!r.read_at).length;
    root.append(h('div',{class:'lms-head'},h('div',{},h('h2',{text:'Mitteilungen'}),h('p',{class:'lms-sub',text:unread?unread+' ta o‘qilmagan':'Hammasi o‘qilgan'})),
      unread?lmsBtn('Hammasini o‘qildi deb belgilash',async()=>{
        try{await sbRest('PATCH','notifications?user_id=eq.'+uid+'&read_at=is.null',{read_at:new Date().toISOString()});notifMain()}catch(e){}
      },'ghost'):''));
    if(!rows.length){root.append(lmsEmpty('Hozircha xabar yo‘q.'));return}
    const box=h('div',{class:'lms-panel'});
    rows.forEach(r=>{
      const item=h('div',{class:'lms-line'},
        h('div',{class:'grow',style:'min-width:0'},h('b',{text:r.title||'Xabar'}),h('p',{class:'lms-meta',text:r.body||''}),h('small',{class:'lms-meta',text:lmsFmt(r.created_at)})),
        r.read_at?h('span',{class:'lms-st',text:'O‘qilgan'}):h('span',{class:'tag',text:'Yangi'}));
      if(!r.read_at)item.addEventListener('click',async()=>{try{await sbRest('PATCH','notifications?id=eq.'+r.id,{read_at:new Date().toISOString()});}catch(e){}});
      box.append(item);
    });
    root.append(box);
  }catch(e){root.append(h('p',{class:'lms-err',text:lmsErr(e)}))}
}
