import {choices,colorPicker} from './controls.js';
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
const setType=choices($('types'),Object.entries(types),next=>{
  const values=collect();delete values.password;
  drafts.set(type,values);
  type=next;showForm(drafts.get(type));
},key=>icon(icons[key]));
const change=(key,value)=>{
  if(value!==null)style[key]=value;
  showStyle();refresh();
};
const setShape=choices($('shapes'),[['square','Square'],['rounded','Soft'],['circle','Round']],v=>change('shape',v),()=>{
  const marks=document.createElement('b');marks.className='marks';return marks;
});
const setFormat=choices($('format'),[['PNG','PNG'],['SVG','SVG']],()=>refresh());
const setLogoSize=choices($('logoSize'),[[10,'10%'],[14,'14%'],[18,'18%']],v=>change('logoSize',Number(v)));
const setSize=choices($('size'),[256,512,1024,2048,4096].map(n=>[n,n+' × '+n+' px']),v=>{
  $('sizeMenu').hidePopover();change('size',Number(v));$('sizeBtn').focus();
});
$('size').addEventListener('click',()=>$('sizeMenu').hidePopover());
const setInk=colorPicker($('ink'),[['#193f36','Pine'],['#161818','Black'],['#204578','Blue'],['#633b65','Plum'],['#93432b','Copper'],['#385a51','Spruce']],v=>change('ink',v));
const setPaper=colorPicker($('paper'),[['#ffffff','White'],['#fff6de','Ivory'],['#e1f2df','Mist'],['#e2edff','Ice'],['#f4e6fa','Lilac'],['#ffded1','Blush']],v=>change('paper',v));
for(const key of ['ink','paper','size']){
  const menu=$(key+'Menu'),button=$(key+'Btn');
  function place(){
    const r=button.getBoundingClientRect();
    const top=r.bottom+9+menu.offsetHeight<innerHeight?r.bottom+9:r.top-9-menu.offsetHeight;
    menu.style.top=Math.max(8,top)+'px';
    menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,key==='ink'?r.left:r.right-menu.offsetWidth))+'px';
  }
  menu.addEventListener('toggle',()=>{
    if(menu.matches(':popover-open')){
      place();button.setAttribute('aria-expanded','true');
      menu.querySelector('[aria-checked="true"],[aria-pressed="true"],input')?.focus({preventScroll:true});
    }else button.setAttribute('aria-expanded','false');
  });
  for(const e of ['scroll','resize'])window.addEventListener(e,()=>{if(menu.matches(':popover-open'))place()},{passive:true});
}
$('more').onclick=()=>change('margin',Math.min(12,style.margin+1));
$('less').onclick=()=>change('margin',Math.max(4,style.margin-1));
function showStyle(){
  setInk(style.ink);setPaper(style.paper);setShape(style.shape);setLogoSize(style.logoSize);setSize(style.size);
  $('margin').textContent=style.margin;
  $('less').disabled=style.margin===4;$('more').disabled=style.margin===12;
  $('inkChip').style.background=style.ink;
  $('paperChip').style.background=style.paper;
  $('logoOptions').hidden=!style.logo;
  $('uploadText').textContent=style.logo?'Change logo':'Add logo';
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
  setType(type);
  $('copy').hidden=type==='wifi';
  $('emptyText').textContent={url:'Enter a website address',phone:'Enter a phone number',contact:'Add a name or company',wifi:'Enter the network details',text:'Write a message',geo:'Add coordinates',email:'Enter an email address'}[type];
  $('editing').hidden=!editing;
  $('editing').textContent=editing?'Editing · '+editing.name:'';
  const form=$('fields');form.replaceChildren();
  for(const [id,title,example,kind] of fields[type]){
    const label=document.createElement(kind==='select'?'div':'label');
    const input=document.createElement(kind==='textarea'?'textarea':kind==='select'?'div':'input');
    input.id='f-'+id;
    input.setAttribute('aria-label',title);
    if(kind==='select'){
      input.className='segment';
      const setSecurity=choices(input,[['WPA','WPA / WPA2'],['WEP','WEP'],['nopass','Open']],()=>{secureNetwork();refresh()});
      setSecurity(values.security||'WPA');
      label.className='security';label.append(title,input);form.append(label);continue;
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
        label.append(title,input);
      }else{
        if(type==='contact'||type==='geo')label.className='half';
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

}
function svgBlob(source){return new Blob([source],{type:'image/svg+xml;charset=utf-8'})}
function refresh(touched=true){
  clearTimeout(timer);
  const values=collect();
  const format=$('format').value;
  $('spec').textContent=style.size+' px';
  $('downloadLabel').textContent='Download '+format;
  try{
    const data=payload(type,values);
    const {svg,warnings}=generate(data,style);
    current={type,values,style:{...style},svg,format};
    if(previewURL)URL.revokeObjectURL(previewURL);
    previewURL=URL.createObjectURL(svgBlob(svg));
    $('preview').src=previewURL;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('preview').animate([{opacity:.8,transform:'scale(.986)'},{opacity:1,transform:'scale(1)'}],{duration:235,easing:'ease-out'});
    $('preview').hidden=false;$('empty').hidden=true;
    $('copy').disabled=$('download').disabled=$('save').disabled=false;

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
  setFormat(record?.format||'PNG');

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
  try{await download(record);toast('Your '+record.format+' is ready');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('download').animate([{transform:'scale(.97)'},{transform:'scale(1.015)'},{transform:'scale(1)'}],{duration:340,easing:'ease-out'})}
  catch{feedback('Export failed. Try a smaller size or SVG.',true)}
  finally{$('download').disabled=!current;$('downloadLabel').textContent='Download '+$('format').value}
};
load({type:'url',values:{url:'https://example.com'}});
$('f-url').addEventListener('focus',e=>e.target.select(),{once:true});
setupAccount({
  snapshot:()=>current&&{...current,editing},
  load,download,toast,
  clear:()=>load(),
  unbind:id=>{if(editing?.id===id){editing=null;$('editing').hidden=true}}
});
$('designToggle').onclick=()=>{
  const toggle=$('designToggle');
  toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
};
