/* ---------- Accounts: Supabase Auth, one account on every device ----------
   Sign-in, registration and the session all use Supabase Auth (the session is kept in 'cloud' and refreshed
   silently, so a signed-in user stays signed in). The profile lives in public.profiles (name, level, goal, role);
   the extra profile fields (first and last name, username, avatar) live in the auth user's metadata.
   'me' is a local cache of the signed-in user so the page can draw without waiting for the network. */
const getUsers=()=>{const m=store.get('me',null);return m&&cloud.get()?[m]:[]};
const curUser=()=>{if(!cloud.get())return null;const m=store.get('me',null);return m&&m.id?m:null};
const isAdmin=()=>{const u=curUser();return !!u&&(u.role==='admin'||u.role==='super_admin')};

async function authUserInfo(tk){
  const r=await fetch(SB_URL+'/auth/v1/user',{headers:{apikey:SB_KEY,Authorization:'Bearer '+tk}});
  if(r.status===401){cloud.set(null);throw new Error('signin')}
  if(!r.ok)throw new Error('auth');
  return r.json();
}
/* Loads the signed-in user into 'me'. Called after sign-in, sign-up, and once when the page opens. */
async function loadMe(){
  if(!cloud.get()){store.set('me',null);return null}
  try{
    const tk=await cloud.token();
    if(!tk){store.set('me',null);return null}
    const uid=examUid(tk);
    const [au,rows]=await Promise.all([authUserInfo(tk),sbRest('GET','profiles?id=eq.'+uid+'&select=*')]);
    let pr=(rows&&rows[0])||null;
    if(!pr){try{pr=(await sbRest('POST','profiles',{id:uid,email:au.email,full_name:''}))[0]}catch(e){pr={}}}
    const md=au.user_metadata||{};
    const full=(pr.full_name||'').trim().split(/\s+/);
    const first=md.first!==undefined?md.first:(full[0]||'');
    const last=md.last!==undefined?md.last:full.slice(1).join(' ');
    const me={id:uid,email:au.email,name:(first+' '+last).trim()||(au.email||'').split('@')[0],role:pr.role||'student',
      profile:{first,last,username:md.username||'',level:md.level||pr.level||'A1',goal:pr.goal||'',avatar:md.avatar||''}};
    store.set('me',me);
    return me;
  }catch(e){
    if(e.message==='signin')store.set('me',null);
    return store.get('me',null);
  }
}
/* Writes a profile change to the account (metadata for the extra fields, profiles for name, level and goal). */
async function accountSync(p,newEmail){
  const tk=await cloud.token();if(!tk)return;
  const uid=examUid(tk);
  if(newEmail)await fetch(SB_URL+'/auth/v1/user',{method:'PUT',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify({email:newEmail})});
  await fetch(SB_URL+'/auth/v1/user',{method:'PUT',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},
    body:JSON.stringify({data:{first:p.first||'',last:p.last||'',username:p.username||'',avatar:p.avatar||'',level:p.level||'A1'}})});
  const body={full_name:((p.first||'')+' '+(p.last||'')).trim(),goal:(p.goal||'').slice(0,120)};
  if(['A1','A2','B1','B2','C1'].includes(p.level))body.level=p.level;
  await sbRest('PATCH','profiles?id=eq.'+uid,body,{Prefer:'return=minimal'});
}
async function changePassword(pw){
  const tk=await cloud.token();if(!tk)throw new Error('signin');
  const r=await fetch(SB_URL+'/auth/v1/user',{method:'PUT',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tk},body:JSON.stringify({password:pw})});
  if(!r.ok)throw new Error('password');
}
/* Sends the reset link to the email address (the link opens the site with a recovery session). */
async function sendPasswordReset(email){await cloud.call('recover',{email})}

/* Restore the signed-in user when the page opens. */
setTimeout(()=>{if(cloud.get())loadMe().then(()=>{if(typeof renderAuth==='function')renderAuth();if(typeof shellRender==='function')shellRender()})},0);
