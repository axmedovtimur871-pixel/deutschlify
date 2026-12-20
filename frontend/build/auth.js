function renderAuth(){if(typeof shellRender==='function')shellRender()}
function vAuth(mode,next){
  const r=$('au');r.innerHTML='';vAuth.last=[mode,next];openPage('p-auth');
  const reg=mode==='register',msg=h('div',{class:'res','aria-live':'polite'});
  const pwBox=i=>{const b=h('button',{class:'iconb',type:'button','aria-label':'Show password',onclick:()=>{const s=i.type==='password';i.type=s?'text':'password';b.innerHTML=ico(s?'eyeoff':'eye');b.setAttribute('aria-label',s?'Hide password':'Show password')}});b.innerHTML=ico('eye');return h('div',{class:'pwrap'},i,b)};
  const F=(label,type,ac,ph)=>{const i=h('input',{type,autocomplete:ac,placeholder:ph||''});i.id='a'+uid();const hint=h('small',{class:'hint'});
    return{i,hint,w:h('div',{class:'fld'},h('label',{for:i.id,text:label}),type==='password'?pwBox(i):i,hint)}};
  const N=F('Name','text','name','Your name'),E=F('Email','email','email','you@example.com'),P=F('Password','password',reg?'new-password':'current-password',reg?'At least 6 characters':''),P2=F('Repeat password','password','new-password');
  E.i.setAttribute('autocapitalize','off');E.i.setAttribute('inputmode','email');
  const set=(f,t)=>{f.hint.textContent=t||'';f.hint.className='hint'+(t?' bad':'');f.i.classList.toggle('err',!!t);return !t};
  const vN=()=>set(N,N.i.value&&N.i.value.trim().length<2?'Please enter at least 2 characters.':'');
  const vE=()=>set(E,E.i.value&&!emailOk(E.i.value.trim())?'That does not look like an email address.':'');
  const vP=()=>set(P,reg&&P.i.value&&P.i.value.length<6?'Use at least 6 characters.':'');
  const vP2=()=>set(P2,P2.i.value&&P2.i.value!==P.i.value?'The passwords do not match.':'');
  N.i.onblur=vN;E.i.onblur=vE;P.i.onblur=vP;P2.i.onblur=vP2;
  [N,E,P,P2].forEach(f=>f.i.addEventListener('input',()=>{if(f.i.classList.contains('err'))set(f,'')}));
  const meter=h('div',{class:'meter','data-s':'0','aria-hidden':'true'},h('i'),h('i'),h('i'));
  if(reg){P.w.append(meter);P.i.addEventListener('input',()=>{const v=P.i.value;meter.dataset.s=String(v.length<6?(v?1:0):(v.length>=10&&/\d/.test(v)&&/[^\da-z]/i.test(v)||v.length>=14)?3:2)})}
  const btn=h('button',{class:'b lg',type:'submit',text:reg?'Create account':'Log in'});
  async function go(){
    if(btn.classList.contains('busy'))return;
    if(!E.i.value.trim()||!P.i.value||(reg&&!N.i.value.trim()))return note(msg,reg?'Please fill in your name, email and password.':'Please enter your email and password.',1);
    if(![vN(),vE(),vP(),reg?vP2():true].every(Boolean))return note(msg,'Please check the highlighted fields.',1);
    btn.classList.add('busy');msg.textContent='';msg.className='res';
    const email=E.i.value.trim().toLowerCase(),pass=P.i.value;
    try{
      if(reg){
        const parts=N.i.value.trim().split(/\s+/);
        const ok=await cloud.signUp(email,pass,{first:parts[0]||'',last:parts.slice(1).join(' ')});
        if(!ok)return note(msg,'We sent a confirmation link to your email. Open it, then log in here.');
      }else await cloud.signIn(email,pass);
      await loadMe();
      renderAuth();
      if(next==='admin'){location.hash='#admin';chkAdmin()}else if(next==='profil'){openPage('p-profil');renderProfile()}else nav('home');
    }catch(e){note(msg,CLOUD_ERR[e.message]||'Could not sign in. Check your connection and try again.',1)}
    finally{btn.classList.remove('busy')}
  }
  const side=h('aside',{class:'auth-side','aria-hidden':'true'});
  side.innerHTML='<svg class="rb" viewBox="0 0 900 420"><path d="M-40 250C180 120 380 380 620 230S900 150 960 210" stroke="#f3efe6" opacity=".1"/><path d="M-40 290C180 160 380 420 620 270S900 190 960 250" stroke="#c8372d"/><path d="M-40 330C180 200 380 460 620 310S900 230 960 290" stroke="#f2b705"/></svg>'
    +'<span class="eyebrow" style="color:#a5a9b3"><span class="flag"><i style="background:#f3efe6"></i><i></i><i></i></span>DEUTSCH KOMPASS</span>'
    +'<blockquote>Übung macht den Meister.<cite>'+T('Practice makes the master. A German proverb, and the whole idea behind this app.')+'</cite></blockquote><span></span>';
  const forgot=h('button',{class:'linkb',type:'button',text:'Parolni unutdingizmi?',onclick:async()=>{
    const em=E.i.value.trim().toLowerCase();
    if(!emailOk(em))return note(msg,'Enter your email first, then press this link.',1);
    try{await sendPasswordReset(em);note(msg,'If this email has an account, a reset link has been sent to it.')}catch(e){note(msg,'Something went wrong. Please try again.',1)}
  }});
  const gslot=h('div',{class:'gslot'});googleSlot(gslot);
  const form=h('form',{novalidate:'',onsubmit:e=>{e.preventDefault();go()}},reg?N.w:null,E.w,P.w,reg?P2.w:null,btn,reg?null:forgot,gslot,msg);
  r.append(h('div',{class:'auth'},side,h('div',{class:'auth-main'},h('div',{class:'auth-box vin'},
    h('h1',{},reg?'Create your ':'Welcome ',h('span',{class:'serif',text:reg?'account.':'back.'})),
    h('p',{text:reg?'Set up your personal space for learning German.':'Log in to continue with your vocabulary.'}),
    h('div',{class:'segc'+(reg?' r':''),role:'tablist'},h('button',{type:'button',role:'tab','aria-selected':String(!reg),class:reg?'':'on',text:'Log in',onclick:()=>vAuth('login',next)}),h('button',{type:'button',role:'tab','aria-selected':String(reg),class:reg?'on':'',text:'Register',onclick:()=>vAuth('register',next)})),
    form,
    h('p',{class:'fine',text:'Your account is stored on the server and works on every device.'}),
    h('button',{class:'linkb',type:'button',text:'← Back to home',onclick:()=>{if(next==='admin'){location.hash='#admin';chkAdmin()}else nav('home')}})))));
  (reg?N:E).i.focus();
}


/* Google sign-in (Supabase Auth, OAuth). The button appears only when the provider is enabled in Supabase,
   so nothing is shown that does not work. After Google returns, Supabase puts the tokens in the URL fragment. */
let GOOGLE_ON=null;
async function googleEnabled(){
  if(GOOGLE_ON!==null)return GOOGLE_ON;
  try{const r=await fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:SB_KEY}});const d=await r.json();GOOGLE_ON=!!(d.external&&d.external.google)}
  catch(e){GOOGLE_ON=false}
  return GOOGLE_ON;
}
function googleSlot(slot){
  googleEnabled().then(on=>{
    if(!on||!slot.isConnected)return;
    slot.append(
      h('div',{class:'gdiv',text:'or'}),
      h('button',{class:'b alt lg',type:'button',text:'Continue with Google',onclick:()=>{
        location.href=SB_URL+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(location.origin+location.pathname);
      }}));
  });
}
async function oauthReturn(){
  const q=new URLSearchParams(location.hash.replace(/^#/,''));
  const at=q.get('access_token');
  if(!at)return;
  history.replaceState(null,'',location.pathname+location.search);
  try{
    const r=await fetch(SB_URL+'/auth/v1/user',{headers:{apikey:SB_KEY,Authorization:'Bearer '+at}});
    const u=await r.json();
    if(!r.ok||!u.id)throw new Error('user');
    cloud.set({access_token:at,refresh_token:q.get('refresh_token'),expires_in:parseInt(q.get('expires_in')||'3600',10),user:u});
    await loadMe();
    renderAuth();
    toast('Signed in with Google.');
    nav('home');
  }catch(e){toast('Google sign-in did not complete. Please try again.')}
}
window.addEventListener('load',()=>{try{oauthReturn()}catch(e){}});
