const paths={
play:'M6 4L19 12L6 20Z',pause:'M8 4V20M16 4V20',arrow:'M6 18L18 6M6 6H18V18',close:'M5 5L19 19M5 19L19 5',folder:'M2 5H9L12 8H22V20H2Z',qr:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H17V17H14ZM19 19H21V21H19Z',
user:'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
text:'M4 5H20M4 10H16M4 15H20M4 20H13',
wifi:'M2 8Q12 0 22 8M5.5 12Q12 6.7 18.5 12M9 16Q12 13.5 15 16M12 20h.1',
contact:'M2 4H22V20H2ZM11 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M5 17q3.5-6 7 0M15 10h4M15 14h3',
mail:'M2 5H22V19H2ZM2 6L12 13L22 6',
phone:'M6 3H3C2 13 11 22 21 21V16L16 14L13 16Q9 14 8 11L10 8L8 3Z',
pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 0 1 20 10ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
globe:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q4 12 12 22Q20 12 12 2',
check:'M4 12L9 17L20 6','chevron-down':'M6 9L12 15L18 9',plus:'M4 12H20M12 4V20',
'sliders-horizontal':'M3 6H7M11 6H21M3 17H14M18 17H21M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
download:'M12 2V16M6 10L12 16L18 10M3 16V21H21V16',
bookmark:'M5 3H19V21L12 16L5 21Z'};
const ns='http://www.w3.org/2000/svg';
function svg(d,box,cls){
const s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
s.setAttribute('viewBox','0 0 '+box+' '+box);s.setAttribute('class',cls);s.setAttribute('aria-hidden','true');
p.setAttribute('d',d);s.append(p);return s
}
let seed=14;
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
const wood=document.querySelector('.pines');
for(let n=0;n<80;n++){
const x=n<40?random()*222:1000-random()*222;
const edge=Math.min(x,1000-x);
const y=534+edge*.17;
const h=(24+random()*115)*(1-edge/260);
const tree=document.createElementNS(ns,'path');
let a='M0 0L-1 100H1L0 0';
for(let j=1;j<=11;j++){let w=2+j*1.05;let t=j*7.6;a+='M0 '+(t-8)+'L-'+w+' '+(t+8)+'L0 '+(t+4)+'L'+w+' '+(t+8)+'Z'}
tree.setAttribute('d',a);tree.setAttribute('fill',n%3?'#193f36':'#244c42');tree.setAttribute('transform','translate('+x+' '+(y-h)+') scale('+h/100+')');wood.append(tree)
}

export function icon(name){
  const node=svg(paths[name],24,'ico');
  for(const [key,value] of Object.entries({stroke:'currentColor','stroke-width':1.75,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'}))node.setAttribute(key,value);
  return node
}
document.querySelectorAll('[data-i]').forEach(el=>el.append(icon(el.dataset.i)));
const motion=document.getElementById('motion');
function toggle(paused){
  document.body.classList.toggle('paused',paused);
  motion.setAttribute('aria-label',paused?'Play animation':'Pause animation');
  motion.title=motion.getAttribute('aria-label');
  motion.replaceChildren(icon(paused?'play':'pause'));
}
toggle(false);
motion.onclick=()=>toggle(!document.body.classList.contains('paused'));
