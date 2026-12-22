import {types,payload,checkStyle} from './qr.js';
const $=id=>document.getElementById(id);
const errors={
  'auth/email-already-in-use':'This email is already registered. Sign in instead.',
  'auth/invalid-email':'Enter a valid email address.',
  'auth/weak-password':'Use a stronger password with at least 6 characters.',
  'auth/invalid-credential':'Check your email and password.',
  'auth/invalid-login-credentials':'Check your email and password.',
  'auth/too-many-requests':'Too many attempts. Try again later.',
  'auth/network-request-failed':'Check your internet connection and try again.',
  'auth/user-disabled':'This account has been disabled.',
  'permission-denied':'Access denied. Check your login and the Firestore rules.',
  'unavailable':'The cloud service is unavailable. Check your connection and try again.',
  'resource-exhausted':'The cloud storage quota has been reached. Try again later.'
};
function explain(e){
  if(e.code)return errors[e.code]||'Firebase could not finish this action ('+e.code+'). Try again.';
  if(e instanceof TypeError)return 'Could not connect to Firebase. Check your connection and try again.';
  return e.message||'Could not complete this action.';
}
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function btn(label,fn,cls='outline'){
  const node=el('button',label,cls);node.type='button';node.onclick=fn;return node;
}
function field(parent,label,type,autocomplete,required=true){
  const wrap=el('label',label),input=el('input');
  input.type=type;input.required=required;input.autocomplete=autocomplete;
  wrap.append(input);parent.append(wrap);return input;
}
export function setupAccount(app){
  const modal=$('modal'),panel=$('panel'),notice=$('notice');
  let user=null,cloud,ready,version=0;
  const close=()=>modal.close();
  function message(text,ok=false){
    notice.textContent=text;notice.hidden=!text;notice.className=ok?'ok':'error';
  }
  function open(title,wide=false){
    version++;
    modal.classList.toggle('library',wide);
    $('heading').textContent=title;panel.replaceChildren();panel.className='stack';message('');
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    return version;
  }
  $('close').onclick=close;
  modal.addEventListener('close',()=>{version++;panel.replaceChildren();message('')});
  async function run(button,task,label='Working…'){
    const view=version,old=button.textContent;
    button.disabled=true;button.textContent=label;message('');
    try{await task(()=>modal.open&&view===version)}
    catch(e){if(modal.open&&view===version)message(explain(e))}
    finally{button.disabled=false;button.textContent=old}
  }
  function connect(){
    if(!ready)ready=import('./cloud.js').then(api=>new Promise(resolve=>{
      cloud=api;
      cloud.subscribe(next=>{
        if(user&&user.uid!==next?.uid){close();app.clear()}
        user=next;
        $('accountLabel').textContent=user?'Account':'Sign in';
        resolve();
      });
    })).catch(e=>{ready=null;throw e});
    return ready;
  }
  connect().catch(()=>{});
  function authForm(mode,done,emailValue=''){
    const reg=mode==='register',reset=mode==='reset';
    open(reg?'Create account':reset?'Reset password':'Welcome back');
    const form=el('form',null,'stack');form.noValidate=true;
    panel.append(el('p',reset?'Enter your email to request a password reset link.':'Sign in to manage your codes. Downloads are always free.','hint'),form);
    const name=reg?field(form,'Name (optional)','text','name',false):null;
    if(name)name.maxLength=70;
    const email=field(form,'Email','email','email');email.value=emailValue;
    const pw=reset?null:field(form,'Password','password',reg?'new-password':'current-password');
    if(reg)pw.placeholder='At least 6 characters';
    if(!reg&&!reset)form.append(btn('Forgot password?',()=>authForm('reset',done,email.value),'link'));
    const submit=el('button',reg?'Create account':reset?'Send reset link':'Sign in','primary');
    submit.type='submit';form.append(submit);
    form.append(btn(reg||reset?'Back to sign in':'Create an account',()=>authForm(reg||reset?'login':'register',done,email.value),'link'));
    form.onsubmit=e=>{
      e.preventDefault();
      if(!email.value.trim()||!email.validity.valid||!email.value.split('@').pop().includes('.')){message('Enter a valid email address.');email.focus();return}
      if(pw&&(!pw.value||reg&&pw.value.length<6)){message(reg?'Use at least 6 characters.':'Enter your password.');pw.focus();return}
      run(submit,async live=>{
        await connect();if(!live())return;
        const address=email.value.trim();
        if(reset){
          await cloud.forgot(address);
          if(live())message('If this account exists, check your inbox for a reset link.',true);
          return;
        }
        if(reg){
          try{await cloud.signup(address,pw.value,name.value.trim())}
          catch(e){if(user&&live()){profile();message('Account created. '+explain(e));return}throw e}
          if(live()){profile();message('Account created. Check your email to verify your address.',true)}
        }else{
          await cloud.login(address,pw.value);
          if(live())done();
        }
      });
    };
  }
  function profile(){
    if(!user)return authForm('login',profile);
    const view=open('Your account');
    panel.append(el('p',user.email));
    const status=el('p',user.emailVerified?'Email verified':'Verify your email using the link in your inbox.');
    panel.append(status);
    if(!user.emailVerified){
      panel.append(btn('Resend verification email',e=>run(e.currentTarget,async live=>{
        await cloud.verify();if(live())message('Verification email sent.',true)
      })),btn('Check verification',e=>run(e.currentTarget,async live=>{
        await user.reload();if(live())profile()
      }),'link'));
    }
    user.getIdTokenResult().then(token=>{
      if(view===version&&token.claims.admin===true&&user?.emailVerified)panel.append(el('p','Administrator · verified account'));
    }).catch(()=>{});
    panel.append(btn('My codes',library,'primary'),btn('Sign out',e=>run(e.currentTarget,async()=>{
      await cloud.logout();app.toast('Signed out');
    }),'link'));
  }
  async function authorized(task){
    const view=open('Connecting…');
    try{
      await connect();if(view!==version||!modal.open)return;
      if(!user)authForm('login',task);
      else task();
    }catch(e){if(view===version){open('Connection problem');message(explain(e));panel.append(btn('Try again',()=>authorized(task)))}}
  }
  function saveForm(record,rename=false){
    if(!user)return authForm('login',()=>saveForm(record,rename));
    const old=record.editing;
    open(rename?'Rename code':old?'Update code':'Save to my codes');
    const form=el('form',null,'stack');form.noValidate=true;
    panel.append(form);
    const title=field(form,'Code name','text','off');title.maxLength=80;
    title.value=old?.name||record.name||types[record.type];
    form.append(el('p','The content and design will be stored in your Firebase account. A printed static code will not change.','hint'));
    const submit=el('button',old?'Save changes':'Save code','primary');submit.type='submit';form.append(submit);
    if(old&&!rename)form.append(btn('Save as a copy',()=>saveForm({...record,editing:null,name:title.value+' copy'}),'link'));
    form.onsubmit=e=>{
      e.preventDefault();
      const name=title.value.trim();
      if(!name){message('Enter a name for your code.');return}
      run(submit,async live=>{
        const db=await cloud.storage(user);
        if(!live())return;
        const item={...record,id:old?.id,name};
        const id=await db.put(item);
        if(!live())return;
        if(rename)return library();
        app.load({...item,id});close();app.toast('Saved to your account');
      },'Saving…');
    };
  }
  async function library(){
    if(!user)return authForm('login',library);
    const view=open('My codes',true);
    panel.append(el('p','Loading your codes…'));
    try{
      const db=await cloud.storage(user);
      if(view!==version)return;
      const list=await db.list();
      if(view!==version)return;
      panel.replaceChildren();
      const newCode=btn('Create a code',()=>{app.load();close()},'primary');
      if(!list.length){panel.append(el('p','No codes yet. Create your first QR code and select the bookmark to save it.'),newCode);return}
      const filters=el('div',null,'filters'),q=el('input'),filter=el('select'),items=el('div',null,'stack');
      q.placeholder='Search by name';q.type='search';q.setAttribute('aria-label',q.placeholder);
      filter.setAttribute('aria-label','Filter by type');filter.add(new Option('All types',''));
      for(const [key,name] of Object.entries(types))filter.add(new Option(name,key));
      filters.append(q,filter);panel.append(filters,items,newCode);
      const date=t=>t.toDate().toLocaleDateString('en-US',{dateStyle:'medium'});
      function render(){
        items.replaceChildren();
        for(const r of list){
          if(!r.name.toLowerCase().includes(q.value.trim().toLowerCase())||filter.value&&filter.value!==r.type)continue;
          const row=el('article',null,'entry'),tools=el('div',null,'tools');
          row.append(el('h3',r.name),el('p',types[r.type]+' · Created '+date(r.createdAt)+' · Updated '+date(r.updatedAt)),tools);
          try{
            checkStyle(r.style);payload(r.type,r.values);
            tools.append(btn('Edit',()=>{app.load(r);close()}),btn('Download',e=>run(e.currentTarget,()=>app.download(r))),btn('Duplicate',()=>{app.load({...r,id:null});close();app.toast('Copy opened. Save it with a new name.')}),btn('Rename',()=>saveForm({...r,editing:r},true)));
          }catch{row.append(el('p','This code has an unsupported format.'))}
          tools.append(btn('Delete',()=>{
            open('Delete this code?');
            panel.append(el('p','“'+r.name+'” will be permanently removed from your account.'),btn('Delete permanently',e=>run(e.currentTarget,async live=>{
              await db.remove(r.id);app.unbind(r.id);if(live())library()
            }),'outline danger'),btn('Cancel',library,'link'));
          },'danger'));
          items.append(row);
        }
        if(!items.childElementCount)items.append(el('p','No codes match this search.'));
      }
      q.oninput=filter.onchange=render;render();
    }catch(e){if(view===version){panel.replaceChildren(btn('Try again',library));message(explain(e))}}
  }
  $('account').onclick=()=>authorized(profile);
  $('library').onclick=()=>authorized(library);
  $('save').onclick=()=>{
    const record=app.snapshot();if(!record)return;
    if(record.type==='wifi'&&record.values.security!=='nopass'){
      open('Keep your password private');
      panel.append(el('p','Password-protected Wi-Fi codes can only be downloaded. Store the file securely. Anyone who scans it can read the password.'),btn('Back to generator',close,'primary'));
      return;
    }
    authorized(()=>saveForm(record));
  };
  $('privacy').onclick=()=>{
    open('Privacy & sharing');
    panel.append(el('p','QR codes are created in your browser. You can download them without signing in. Anyone who scans a code can read its contents.'),
      el('p','Firebase handles sign-in. Only codes you explicitly save are sent to cloud storage. Delete a saved code from My codes. Protected Wi-Fi codes are download-only.'),
      el('p','These are static QR codes. Editing a saved code creates a new image. Changing printed links and counting visits require a redirect server and are unavailable here.'),
      btn('Got it',close,'primary'));
  };
}
