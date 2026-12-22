/* ---------- MVP 1.0 home: the three modules only ---------- */
const MVP_MODULES=[
  {key:'lessons',title:'Deutsch lernen',sub:'A1 darslari, grammatika va mashqlar',icon:'learn'},
  {key:'vocab',title:'Wortschatz',sub:'So‘zlar va kartochkalar',icon:'vocab'},
  {key:'stats',title:'Mening progressim',sub:'Statistika, natijalar va maqsadlar',icon:'stats'}];
function mvpMain(){
  const root=$('mvp-root');root.innerHTML='';
  const u=curUser();
  root.append(h('div',{class:'lms-head'},h('div',{},h('h2',{text:'Salom'+(u&&u.name?', '+String(u.name).split(' ')[0]:'')+'!'}),h('p',{class:'lms-sub',text:'Bugun qaysi bo‘limdan boshlaysiz?'}))));
  const grid=h('div',{class:'mvp-grid'});
  MVP_MODULES.forEach(m=>grid.append(h('button',{class:'mvp-card',onclick:()=>nav(m.key)},
    h('span',{class:'mvp-ico',text:'›'}),h('b',{text:m.title}),h('small',{text:m.sub}))));
  root.append(grid);
}
