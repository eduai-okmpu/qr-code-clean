import assert from 'node:assert/strict';
import {payload,generate,defaults} from '../qr.js';
const good=[
  ['url',{url:' example.com '},'https://example.com/'],
  ['text',{text:'  Café 🌱 \u0421\u04d9\u043b\u0435\u043c  '},'Café 🌱 \u0421\u04d9\u043b\u0435\u043c'],
  ['wifi',{ssid:'A;B,C:D',security:'WPA',password:'a;b,c:d"e',hidden:true},String.raw`WIFI:T:WPA;S:A\;B\,C\:D;P:a\;b\,c\:d\"e;H:true;;`],
  ['wifi',{ssid:'Open',security:'nopass',password:'ignored'},'WIFI:T:nopass;S:Open;;'],
  ['contact',{first:' Jane ',last:'Doe',company:'A,B;C',phone:'+1 (202) 555-0100'},'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Doe;Jane;;;\r\nFN:Jane Doe\r\nORG:A\\,B\\;C\r\nTEL:+12025550100\r\nEND:VCARD'],
  ['email',{email:'a@example.com',subject:'A & B',body:'1 + 2'},'mailto:a@example.com?subject=A%20%26%20B&body=1%20%2B%202'],
  ['phone',{phone:'+1 (202) 555-0100'},'tel:+12025550100'],
  ['geo',{lat:'43,2389',lng:'76.8897'},'geo:43.2389,76.8897']
];
for(const [type,v,want] of good) {
  assert.equal(payload(type,v),want);
  for(const shape of ['square','rounded','circle']){
    const {svg}=generate(want,{...defaults,shape});
    assert(svg.includes('<path'));
    if(process.env.EXPORT_QR)console.log(JSON.stringify({type,shape,want,svg}));
  }
}
for(const [type,v] of [['url',{url:'javascript:alert(1)'}],['url',{url:'bad url'}],['text',{text:'  '}],['wifi',{ssid:'A',security:'WPA'}],['contact',{}],['contact',{first:'A',email:'bad'}],['email',{email:'a@'}],['phone',{phone:'1x2'}],['geo',{lat:'91',lng:'1'}],['geo',{lat:'0',lng:''}]])assert.throws(()=>payload(type,v));
assert.throws(()=>generate('a',{...defaults,ink:'#eeeeee'}));
assert.throws(()=>generate('a'.repeat(2100),defaults));
assert.throws(()=>generate('a',{...defaults,margin:0}));
