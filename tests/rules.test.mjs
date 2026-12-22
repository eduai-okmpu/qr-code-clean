// Run only against the local Firestore emulator. No accounts or credentials are used.
import assert from 'node:assert/strict';
import {defaults} from '../qr.js';
const db='projects/demo-qr-code/databases/(default)/documents';
const base='http://127.0.0.1:8919/v1/'+db;
const now=Math.floor(Date.now()/1000);
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
function testHeaders(uid){
  const headers={'Content-Type':'application/json'};
  if(uid)headers.Authorization='Bearer '+enc({alg:'none',typ:'JWT'})+'.'+enc({aud:'demo-qr-code',sub:uid,user_id:uid,iat:now,exp:now+3600,auth_time:now,iss:'https://securetoken.google.com/demo-qr-code',firebase:{sign_in_provider:'custom'}})+'.';
  return headers;
}
const map=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,typeof v==='string'?{stringValue:v}:typeof v==='number'?{integerValue:v}:typeof v==='boolean'?{booleanValue:v}:{mapValue:{fields:map(v)}}]));
let passed=0;
async function check(uid,path,status=403,body,method=body?'POST':'GET'){
  const res=await fetch(base+path,{headers:testHeaders(uid),method,body:body&&JSON.stringify(body)});
  assert.equal(res.status,status,path+' '+(await res.text()).slice(0,250));passed++;
}
const owner='qr-creator',other='other-user';
const root='/users/'+owner;
const codes=root+'/codes';
const path=codes+'/sample-'+Date.now();
const data={uid:owner,type:'url',name:'Sample',values:{url:'https://example.com'},style:defaults,format:'PNG'};
function commit(item,update=false){
  const write={update:{name:db+path,fields:map(item)},updateTransforms:(update?['updatedAt']:['updatedAt','createdAt']).map(fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'}))};
  if(update)write.updateMask={fieldPaths:Object.keys(item)};
  return {writes:[write]};
}
await check(owner,root+'/qrSetup/dawnV1',404);
await check(owner,root+'/qrSetup/locked');
await check(other,root+'/qrSetup/dawnV1');
await check(null,':commit',403,commit(data));
await check(other,':commit',403,commit(data));
for(const patch of [{uid:other},{a:'unknown'},{name:'a'.repeat(81)},{type:'wifi',values:{ssid:'Guest',security:'WPA',hidden:false,password:''}},{style:{...defaults,margin:-1}},{type:'text',values:{text:42}}])await check(owner,':commit',403,commit({...data,...patch}));
await check(owner,':commit',200,commit(data));
await check(owner,path,200);await check(owner,codes,200);
await check(other,path);await check(null,path);await check(other,codes);await check(null,codes);
await check(owner,':commit',200,commit({name:'Updated'},true));
await check(other,':commit',403,commit({name:'Updated'},true));
await check(owner,':commit',403,commit({uid:other},true));
await check(other,path,403,null,'DELETE');
await check(owner,path,200,null,'DELETE');
await check(owner,path,404);
console.log(passed+' emulator assertions passed.');
