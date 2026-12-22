import qrcode from './vendor/qrcode.mjs';
const bytes = new TextEncoder();
qrcode.stringToBytes = s => Array.from(bytes.encode(s));

export const types = {url:'Website',text:'Text',wifi:'Wi-Fi',contact:'Contact',email:'Email',phone:'Phone',geo:'Location'};
export const defaults = {ink:'#193f36',paper:'#ffffff',size:1024,margin:4,shape:'rounded',logo:'',logoSize:14};
export const fields = {
  url:[['url','Website address','https://example.com','url']],
  text:[['text','Text','Write a message…','textarea']],
  wifi:[['ssid','Network name','Network name'],['security','Security','WPA','select'],['password','Password','Network password','password'],['hidden','Hidden network','','checkbox']],
  contact:[['first','First name','Alex'],['last','Last name','Taylor'],['company','Company','Studio'],['phone','Phone','+1 202 555 0184','tel'],['email','Email','alex@example.com','email'],['url','Website','https://example.com','url']],
  email:[['email','Email address','hello@example.com','email'],['subject','Subject','Optional'],['body','Message','Optional','textarea']],
  phone:[['phone','Phone number','+1 202 555 0184','tel']],
  geo:[['lat','Latitude','43.2389','decimal'],['lng','Longitude','76.8897','decimal']]
};
const fail = message => { throw new Error(message) };
function website(input) {
  if (!input || /^(https?):(?!\/\/)/i.test(input) || /[\s\\]/.test(input) || /^(?!https?:)[a-z][a-z\d+.-]*:(?!\d+($|\/))/i.test(input)) fail('Enter a valid website address using HTTP or HTTPS.');
  let url;
  try { url = new URL(/^https?:\/\//i.test(input) ? input : 'https://'+input) } catch { fail('Enter a valid website address.') }
  if (url.username || url.password || !url.hostname.includes('.') || url.hostname.split('.').some(p=>!/^([a-z0-9]|[a-z0-9][a-z0-9-]*[a-z0-9])$/i.test(p))) fail('Use a complete domain such as example.com, without login details.');
  return url.href;
}
function telephone(input) {
  if (!/^\+?[\d\s().-]+$/.test(input)) fail('Use digits and an optional leading + for the phone number.');
  const number = input.replace(/[^\d+]/g,'');
  if (!/^\+?\d{3,15}$/.test(number)) fail('Use a phone number with 3 to 15 digits.');
  return number;
}
function email(input) {
  if(!/^[\w.!$%&'*+/=?^{}|~-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(input) || /(^\.|\.\.|\.@|@-|-\.)/.test(input)) fail('Enter a valid email address.');
  return input;
}
function coord(s, max, name) {
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s) || Math.abs(Number(s.replace(',','.'))) > max) fail('Enter '+name+' between −'+max+' and '+max+'.');
  return Number(s.replace(',','.'));
}
const wifiEscape = s => s.replace(/[\\;,":]/g,'\\$&');
const cardEscape = s => s.replace(/([\\;,])/g,'\\$1').replace(/\r\n?|\n/g,'\\n');
export function payload(type, values) {
  const v={};
  for (const [id] of fields[type]) {
    const val=values[id]??'';
    v[id]=id==='hidden' ? val===true : id==='password' ? String(val) : String(val).trim();
    if (typeof v[id]==='string' && !['text','body'].includes(id) && /[\r\n\0]/.test(v[id])) fail('Use a single line for this field.');
  }
  switch(type) {
    case 'url': return website(v.url);
    case 'text': return v.text || fail('Enter some text.');
    case 'phone': return 'tel:'+telephone(v.phone);
    case 'geo': return 'geo:'+coord(v.lat,90,'latitude')+','+coord(v.lng,180,'longitude');
    case 'email': {
      const params=['subject','body'].filter(k=>v[k]).map(k=>k+'='+encodeURIComponent(v[k]));
      const [user,domain]=email(v.email).split('@');
      return 'mailto:'+encodeURIComponent(user)+'@'+domain+(params.length?'?'+params.join('&'):'');
    }
    case 'wifi': {
      if(!v.ssid || bytes.encode(v.ssid).length>32) fail('Enter a network name up to 32 bytes.');
      if(!['WPA','WEP','nopass'].includes(v.security)) fail('Choose a security type.');
      const secure=v.security!=='nopass';
      if(secure && !v.password) fail('Enter the network password.');
      return 'WIFI:T:'+v.security+';S:'+wifiEscape(v.ssid)+';'+(secure?'P:'+wifiEscape(v.password)+';':'')+(v.hidden?'H:true;':'')+';';
    }
    case 'contact': {
      if(!v.first && !v.last && !v.company) fail('Enter a name or company.');
      const name=[v.first,v.last].filter(Boolean).join(' ')||v.company;
      return ['BEGIN:VCARD','VERSION:3.0','N:'+cardEscape(v.last)+';'+cardEscape(v.first)+';;;','FN:'+cardEscape(name),
        v.company&&'ORG:'+cardEscape(v.company),v.phone&&'TEL:'+telephone(v.phone),v.email&&'EMAIL:'+email(v.email),
        v.url&&'URL:'+website(v.url),'END:VCARD'].filter(Boolean).join('\r\n');
    }
  }
}
function luminance(hex) {
  const a=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*a[0]+.7152*a[1]+.0722*a[2];
}
export function checkStyle(s) {
  if (![s.ink,s.paper].every(x=>/^#[0-9a-f]{6}$/i.test(x)) || ![256,512,1024,2048,4096].includes(s.size) ||
      !Number.isInteger(s.margin) || s.margin<4 || s.margin>12 || !['square','rounded','circle'].includes(s.shape) ||
      ![10,14,18].includes(s.logoSize) || typeof s.logo!=='string' || (s.logo && (!/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(s.logo)||s.logo.length>160000))) fail('Invalid style. Reset the design to continue.');
  const ratio=(luminance(s.paper)+.05)/(luminance(s.ink)+.05);
  if (ratio<3) fail('Use darker dots and a lighter background. Contrast is too low.');
  return ratio;
}
let previous, matrix;
export function generate(data,s) {
  const contrast=checkStyle(s);
  if(bytes.encode(data).length>(s.logo?1200:2000)) fail('This is too long for one QR code. Shorten the content or remove the logo.');
  const level=s.logo?'H':'M';
  if(!matrix || previous!==level+data){
    const qr=qrcode(0,level);
    qr.addData(data,'Byte');
    try {qr.make()} catch {fail('This QR code is too dense. Shorten the content.')}
    matrix=qr;previous=level+data;
  }
  const n=matrix.getModuleCount(), w=n+s.margin*2;
  const warnings=[];
  if (contrast<4.5) warnings.push('Low contrast may affect scanning.');
  if(s.size<512 || s.size/w<4) warnings.push('Choose a larger export for reliable scanning.');
  if(s.logo) warnings.push(s.logoSize===18?'This large logo may cover data. Test before printing.':'Test the logo with your phone before printing.');
  if(n>85 && s.shape!=='square') warnings.push('Square dots work best for dense codes.');
  let path='';
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    if(!matrix.isDark(y,x)) continue;
    const fixed=(x<8&&y<8)||(x>=n-8&&y<8)||(x<8&&y>=n-8)||x===6||y===6;
    path+='M'+(x+s.margin)+' '+(y+s.margin);
    if(fixed || s.shape==='square') path+='h1v1h-1Z';
    else if(s.shape==='rounded') path+='m.2 0h.6q.2 0 .2 .2v.6q0 .2-.2 .2h-.6q-.2 0-.2-.2v-.6q0-.2 .2-.2Z';
    else path+='m.5 0a.5 .5 0 1 1 0 1a.5 .5 0 1 1 0-1Z';
  }
  const side=n*s.logoSize/100, start=(w-side)/2;
  const logo=s.logo?'<rect x="'+(start-.35)+'" y="'+(start-.35)+'" width="'+(side+.7)+'" height="'+(side+.7)+'" rx=".65" fill="'+s.paper+'"/><image href="'+s.logo+'" x="'+start+'" y="'+start+'" width="'+side+'" height="'+side+'"/>':'';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+s.size+'" height="'+s.size+'" viewBox="0 0 '+w+' '+w+'"><rect width="100%" height="100%" fill="'+s.paper+'"/><path fill="'+s.ink+'" d="'+path+'"/>'+logo+'</svg>';
  return {svg,warnings};
}
export function forgetMatrix(){matrix=null;previous=null}
