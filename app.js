import {icon} from './art.js';
import {types,fields,defaults,generate,payload,forgetMatrix} from './qr.js';
import {setupAccount} from './account.js';
const $=id=>document.getElementById(id);
const icons={url:'link',text:'text',wifi:'wifi',contact:'contact',email:'mail',phone:'phone',geo:'pin'};
const drafts=new Map();
let type='url',style={...defaults},editing=null,current=null,previewURL='',timer,logoJob=0,toastTimer;
function toast(message) {
  $('toast').textContent=message;
  $('toast').hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').hidden=true,3500);
}
for(const [k,name] of Object.entries(types)) $('type').add(new Option(name,k));
for(const id of ['size','exportSize']) for(const n of [256,512,1024,2048,4096]) $(id).add(new Option(n+' px',n));
for(let n=4;n<=12;n++)$('margin').add(new Option(n+' modules',n));
const styleFields=['ink','paper','size','margin','logoSize'];
function showStyle(){
  for(const key of styleFields) $(key).value=style[key];
  $('exportSize').value=style.size;
  $('inkChip').style.background=style.ink;
  $('paperChip').style.background=style.paper;
  $('logoOptions').hidden=!style.logo;
  $('uploadText').textContent=style.logo?'Replace logo':'Add a logo';
  document.querySelectorAll('[data-form]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.form===style.shape)));
}
function collect(){
  const result={};
  for(const [id] of fields[type]){
    const el=$('f-'+id);
    if(el.disabled)continue;
    if(el.type==='checkbox') result[id]=el.checked;
    else if(id==='password'?el.value:el.value.trim())result[id]=id==='password'?el.value:el.value.trim();
  }
  return result;
}
function secureNetwork(){
  if(type!=='wifi')return;
  const el=$('f-password');
  const open=$('f-security').value==='nopass';
  el.disabled=open;
  el.parentElement.hidden=open;
  if(open)el.value='';
}
function showForm(values={}){
  $('type').value=type;
  $('copy').hidden=type==='wifi';
  $('type').parentElement.dataset.name=type==='url'?'Website link':types[type];
  $('typeIcon').replaceChildren(icon(icons[type]));
  $('editing').hidden=!editing;
  $('editing').textContent=editing?'Editing · '+editing.name:'';
  const form=$('fields');form.replaceChildren();
  for(const [id,title,example,kind] of fields[type]){
    const label=document.createElement('label');
    const input=document.createElement(kind==='textarea'||kind==='select'?kind:'input');
    input.id='f-'+id;
    input.setAttribute('aria-label',title);
    if(kind==='select'){
      for(const [v,t] of [['WPA','WPA / WPA2'],['WEP','WEP'],['nopass','Open network']])input.add(new Option(t,v));
    }else if(kind==='checkbox')input.type='checkbox';
    else {
      if(kind==='password'){input.type='password';input.autocomplete='new-password'}
      if(['decimal','url','tel','email'].includes(kind))input.inputMode=kind;
      input.placeholder=example;input.maxLength=({first:256,last:256,company:256,email:320,lat:32,lng:32,phone:64})[id]||(kind==='textarea'?2100:1024);
      input.spellcheck=false;
    }
    if(kind==='checkbox'){input.checked=!!values[id];label.className='check';label.append(input,title)}
    else{
      if(values[id]!=null)input.value=values[id];
      if(type==='url'||type==='phone'){
        label.className='single';
        const ok=document.createElement('i');ok.id='valid';ok.append(icon('check'));label.append(input,ok);
      }else{
        if(type==='contact'&&['first','last'].includes(id)||type==='geo')label.className='half';
        label.append(title,input);
      }
    }
    form.append(label);
  }
  if(type==='wifi'){
    const hint=document.createElement('p');hint.className='hint';
    hint.textContent='Anyone with the QR code can read the Wi-Fi details. Passwords stay in this tab and are never saved to your account.';
    form.append(hint);
  }
  secureNetwork();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) form.animate([{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:200});
  refresh(false);
}
function feedback(message,error=false){
  $('feedback').hidden=!message;
  $('feedback').textContent=message;
  $('feedback').classList.toggle('error',error);
}
function invalidate(){
  current=null;
  $('copy').disabled=$('download').disabled=$('save').disabled=true;
  $('preview').hidden=true;$('empty').hidden=false;
  if($('valid'))$('valid').hidden=true;
}
function svgBlob(source){return new Blob([source],{type:'image/svg+xml;charset=utf-8'})}
function refresh(touched=true){
  clearTimeout(timer);
  const values=collect();
  const format=$('format').value;
  $('spec').textContent=format+' · '+style.size+' × '+style.size+' px';
  $('downloadLabel').textContent='Download '+format;
  try{
    const data=payload(type,values);
    const {svg,warnings}=generate(data,style);
    current={type,values,style:{...style},svg,format};
    if(previewURL)URL.revokeObjectURL(previewURL);
    previewURL=URL.createObjectURL(svgBlob(svg));
    $('preview').src=previewURL;
    $('preview').hidden=false;$('empty').hidden=true;
    $('copy').disabled=$('download').disabled=$('save').disabled=false;
    if($('valid'))$('valid').hidden=false;
    feedback(warnings.join(' '));
  }catch(e){
    invalidate();forgetMatrix();
    if(previewURL)URL.revokeObjectURL(previewURL);
    previewURL='';$('preview').removeAttribute('src');
    feedback(touched?e.message:'',true);
  }
}
$('fields').oninput=()=>{
  secureNetwork();
  clearTimeout(timer);
  current=null;$('copy').disabled=$('download').disabled=$('save').disabled=true;
  timer=setTimeout(refresh,110);
};
$('fields').onsubmit=e=>{e.preventDefault();refresh()};
$('type').onchange=()=>{
  const values=collect();delete values.password;
  drafts.set(type,values);
  type=$('type').value;
  showForm(drafts.get(type));
};
for(const b of document.querySelectorAll('[data-form]'))b.onclick=()=>{style.shape=b.dataset.form;showStyle();refresh()};
for(const key of styleFields)$(key).oninput=()=>{
  style[key]=['ink','paper'].includes(key)?$(key).value:Number($(key).value);
  showStyle();refresh();
};
$('exportSettings').onclick=()=>{
  $('exportOptions').hidden=!$('exportOptions').hidden;
  $('exportSettings').setAttribute('aria-expanded',String(!$('exportOptions').hidden));
};
$('format').onchange=()=>refresh();
$('exportSize').onchange=()=>{style.size=Number($('exportSize').value);showStyle();refresh()};
$('reset').onclick=()=>{logoJob++;style={...defaults};showStyle();refresh()};
$('removeLogo').onclick=()=>{logoJob++;style.logo='';showStyle();refresh()};
$('logo').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const job=++logoJob;e.target.value='';
  try{
    if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>3000000)throw Error();
    const img=await createImageBitmap(file);
    if(job!==logoJob){img.close();return}
    const c=document.createElement('canvas');c.width=c.height=144;
    const scale=144/Math.max(img.width,img.height);
    c.getContext('2d').drawImage(img,(144-img.width*scale)/2,(144-img.height*scale)/2,img.width*scale,img.height*scale);
    img.close();style.logo=c.toDataURL('image/png');showStyle();refresh();
  }catch{feedback('Choose a valid PNG, JPEG or WebP image under 3 MB.',true)}
};
function load(record){
  ++logoJob;drafts.clear();forgetMatrix();
  editing=record?.id?{id:record.id,name:record.name,createdAt:record.createdAt}:null;
  type=record?.type||'url';style={...defaults,...record?.style};
  $('format').value=record?.format||'PNG';
  $('design').open=false;$('exportOptions').hidden=true;$('exportSettings').setAttribute('aria-expanded','false');
  showStyle();showForm(record?.values);
}
$('new').onclick=()=>{load();$('f-url').focus();toast('New code started')};
async function download(record){
  const {type,values,style,format}=record;
  const source=record.svg||generate(payload(type,values),style).svg;
  let blob=svgBlob(source);
  if(format==='PNG'){
    const img=new Image(),url=URL.createObjectURL(blob);
    try{
      img.src=url;await img.decode();
      const c=document.createElement('canvas');c.width=c.height=style.size;
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
      if(!blob)throw Error();
    }finally{URL.revokeObjectURL(url)}
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  const title=(record.name||types[type]).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').slice(0,48);
  a.download='qr-'+title+'-'+style.size+'.'+format.toLowerCase();
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('copy').onclick=async()=>{
  if(!current||type==='wifi')return;
  try{await navigator.clipboard.writeText(payload(type,current.values));toast('Content copied')}
  catch{feedback('Clipboard access is unavailable. Copy the text from the form instead.',true)}
};
$('download').onclick=async()=>{
  if(!current)return;
  const record=current;
  $('download').disabled=true;$('downloadLabel').textContent='Preparing…';
  try{await download(record);toast('Your '+record.format+' is ready')}
  catch{feedback('Export failed. Try a smaller size or SVG.',true)}
  finally{$('download').disabled=!current;$('downloadLabel').textContent='Download '+$('format').value}
};
load({type:'url',values:{url:'https://example.com'}});
$('f-url').addEventListener('focus',e=>e.target.select(),{once:true});
setupAccount({
  snapshot:()=>current&&{...current,editing},
  load,download,toast,
  clear:()=>{if(editing)load()},
  unbind:id=>{if(editing?.id===id){editing=null;$('editing').hidden=true}}
});
