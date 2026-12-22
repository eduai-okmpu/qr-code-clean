// Stationary ridgelines and forest detail are drawn once per resize.
// Only the mist, lake highlights, birds and airborne seeds need a frame loop.
export function landscape(){
  const canvas=document.getElementById('valley'), overlay=document.getElementById('life');
  const c=canvas.getContext('2d',{alpha:false}), a=overlay.getContext('2d');
  let w,h,d,sunX,sunY,water,seed,frame,redraw,clock=0,last=0;
  const pi=Math.PI,tau=pi*2,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mix=(x,y,t)=>x+(y-x)*t;
  const gradients=(g,colors)=>{colors.forEach(([p,col])=>g.addColorStop(p,col));return g};
  const linear=(from,to,cols)=>gradients(c.createLinearGradient(0,from,0,to),cols);
  const haze=(ctx,x,y,r,colors)=>{
    ctx.fillStyle=gradients(ctx.createRadialGradient(x,y,0,x,y,r),colors);
    ctx.fillRect(x-r,y-r,2*r,2*r);
  };
  function noise(n){
    const v=Math.sin(n*12.9898+78.233)*43758.5453;
    return v-Math.floor(v);
  }
  function rough(x,s){
    let sum=0;
    for(let j=0;j<8;j++){
      const u=x*2**j+s*43.37,k=Math.floor(u),f=u-k;
      sum+=(mix(noise(k),noise(k+1),f*f*(3-2*f))-.5)*.55**j;
    }
    return sum;
  }
  const horizon=[
    [.40,.39,.435,.38,.405,.36,.41,.47,.43,.39,.42,.40,.34,.305,.35,.36,.31],
    [.50,.45,.485,.47,.51,.47,.46,.51,.48,.50,.50,.44,.435,.43,.39,.425,.38],
    [.49,.545,.555,.60,.56,.565,.575,.535,.59,.54,.56,.54,.52,.485,.51,.47,.45],
    [.61,.585,.635,.655,.645,.63,.65,.62,.66,.64,.62,.63,.58,.6,.57,.56,.515],
    [.68,.695,.68,.72,.74,.71,.69,.72,.73,.71,.685,.677,.655,.64,.635,.6,.585]
  ];
  function height(points,x,i){
    const u=Math.max(0,Math.min(.999999,x/w))*(points.length-1),k=Math.floor(u);
    return h*(mix(points[k],points[k+1],u-k)+rough(x/w*19,i+4)*(.038-i*.004));
  }
  function pine(x,base,size,color,detail,ctx=c){
    ctx.save();ctx.translate(x,base);ctx.scale(size,size);ctx.rotate((random()-.5)*.084);
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-.009,.03);ctx.lineTo(0,-1);ctx.lineTo(.009,.03);
    const wide=.115+random()*.095;
    const count=detail?52:13;
    for(let j=0;j<count;j++){
      const y=j/count*.92,span=(y+.03)*wide*(.51+.52*random());
      for(let dir of [-1,1]){
        const l=span*dir*(.65+random()*.48),t=y-1+random()*.03;
        const drop=Math.abs(l)*(.39+random()*.63);
        ctx.moveTo(0,t-.035);
        ctx.lineTo(l*.32,t+drop*.25);
        ctx.lineTo(l*.58,t+drop*.48-.007);
        ctx.lineTo(l,t+drop);
        ctx.lineTo(l*.67,t+drop*.91);
        ctx.lineTo(l*.77,t+drop*1.18);
        ctx.lineTo(l*.22,t+drop*.69+.017);
        ctx.lineTo(0,t+.045);
      }
    }
    ctx.fill();ctx.restore();
  }
  function ridge(i,top,bottom){
    const y=x=>height(horizon[i],x,i);
    c.fillStyle=linear(h*(.28+.075*i),water,[[0,top],[1,bottom]]);
    c.beginPath();c.moveTo(0,water);
    for(let x=0;x<=w+1;x+=1)c.lineTo(x,y(x));
    c.lineTo(w,water);c.closePath();c.fill();
    if(i>=2){
      for(let x=-2;x<w;x+=1+random()*2.3){
        const t=y(x);pine(x,t+1,(3+random()*7)*(i-1)*.58,top,false);
      }
    }
  }
  function shore(side,near){
    const scope=w*(near?.345:.395);
    const bank=x=>{
      const t=x/scope;
      return h*((near?.915:.799)+t*.053+(near?.16:.18)*t**4+.014*rough(x/90,side+near+8));
    };
    const root=side===1?0:w;
    const point=x=>root+x*side;
    const color=near?'#102f2b':'#24534a';
    c.fillStyle=linear(h*.64,h,[[0,color],[1,near?'#092820':'#173e35']]);
    c.beginPath();c.moveTo(root,h);
    for(let j=0;j<=scope;j++)c.lineTo(point(j),bank(j));
    c.lineTo(point(scope),h);c.fill();
    for(let j=0;j<scope;j+=2+random()*5){
      const v=j/scope;
      const size=h*(.021+(.105+random()*.17)*(1-v)**2)*(side<0?1.12:.85);
      pine(point(j),bank(j)+4,size,near?'#14382f':'#245347',size>48);
    }
    if(near){
      for(let j=0;j<scope*.86;j+=10+random()*16){
        const v=j/scope;
        const size=h*(.055+(.27+random()*.195)*(1-v)**2)*(side<0?1.15:.94);
        pine(point(j),bank(j)+h*.055,size,random()<.4?'#102f2a':'#0e3029',true);
      }
    }
  }
  const lights=[],fog=[],pollen=[],branches=[];
  function foreground(){
    branches.length=0;
    // Each individual crown has a fixed root and bends slightly in the breeze.
    for(const side of [0,1])for(let i=0;i<4;i++){
      const x=(side?1:-1)*(i*.024+.007)*w;
      const base=h*(.965+random()*.05),height=h*(.325+random()*.15-i*.043);
      const sprite=document.createElement('canvas');
      sprite.width=Math.ceil(height*.54*d);sprite.height=Math.ceil(height*1.08*d);
      const ctx=sprite.getContext('2d');ctx.scale(d,d);
      pine(height*.27,height*1.02,height,i%2?'#0c2b26':'#0d3029',true,ctx);
      branches.push({sprite,x:side?x:w+x,base,height,phase:random()*tau});
    }
  }
  function paint(){
    seed=37;w=innerWidth;h=innerHeight;
    d=Math.min(devicePixelRatio||1,2,Math.sqrt(4200000/(w*h)));
    [canvas,overlay].forEach(el=>{el.width=Math.round(w*d);el.height=Math.round(h*d);el.getContext('2d').setTransform(d,0,0,d,0,0)});
    water=h*.756;
    sunX=w*(w<760?.082:.113);sunY=w<760?115:h*.313;
    c.fillStyle=linear(0,water,[[0,'#e2eee6'],[.26,'#fff6e3'],[.56,'#f8e3bf'],[1,'#f5e7c9']]);
    c.fillRect(0,0,w,h);
    const sr=Math.min(h*.062,w*.053);
    haze(c,sunX,sunY,sr*5.7,[[0,'#ffcc87'],[.31,'#ffdc9dc0'],[1,'#ffdfaa00']]);
    c.fillStyle=linear(sunY-sr,sunY+sr,[[0,'#ffffef'],[1,'#ffe9ad']]);
    c.beginPath();c.arc(sunX,sunY,sr,0,tau);c.fill();
    for(let j=0;j<110;j++){
      c.save();c.translate(w*random(),h*(.12+random()*.34));c.scale(1,.028+random()*.025);
      haze(c,0,0,w*(.02+random()*.17),[[0,'#fffceb59'],[1,'#fffdf000']]);c.restore();
    }
    [['#c4cbb5','#ffebc9'],['#a6bcb0','#f8e1b8'],['#7fa496','#d2d8b8'],['#528577','#b6c7a6'],['#33695e','#80a28a']].forEach((cols,i)=>{
      ridge(i,...cols);
      if(i<4)haze(c,sunX,sunY,sr*(6+i),[[0,'#ffe7b000'],[.34,'#ffdb9270'],[1,'#ffcf9000']]);
    });
    c.fillStyle=linear(water,h,[[0,'#c2d3b5'],[.05,'#a2bdac'],[.38,'#719e8e'],[1,'#305f59']]);
    c.fillRect(0,water,w,h-water);
    c.save();c.beginPath();c.rect(0,water,w,h-water);c.clip();
    c.globalAlpha=.26;c.translate(0,water*2);c.scale(1,-1);
    c.drawImage(canvas,0,0,w,h);
    c.restore();
    for(let j=0;j<1900;j++){
      c.fillStyle=random()>.44?'#f2e8bb2b':'#1a564921';
      c.fillRect(random()*w,water+random()*(h-water),(.002+random()*.039)*w,.25+random()*.69);
    }
    shore(1,false);shore(-1,false);shore(1,true);shore(-1,true);
    c.fillStyle=linear(h*.83,h,[[0,'#0c2e2700'],[1,'#082c27e6']]);c.fillRect(0,h*.83,w,h*.17);
    const tile=document.createElement('canvas');tile.width=tile.height=180;
    const tx=tile.getContext('2d'),im=tx.createImageData(180,180);
    for(let j=0;j<im.data.length;j+=4){
      im.data[j]=im.data[j+1]=im.data[j+2]=random()>.5?255:0;
      im.data[j+3]=Math.floor(random()*12);
    }
    tx.putImageData(im,0,0);c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,w,h);
    lights.length=fog.length=pollen.length=0;
    for(let j=0;j<370;j++)lights.push([random()*w,water+random()*(h-water),random()*tau,random()*21+3]);
    for(let j=0;j<16;j++)fog.push([random(),.39+random()*.31,random()*tau,random()*.11+.07]);
    for(let j=0;j<36;j++)pollen.push([random(),random(),random()*tau,random()*1.6+.42]);
    foreground();animate(clock);
  }
  function animate(t){
    a.clearRect(0,0,w,h);
    const radius=Math.min(h*.064,w*.055);
    haze(a,sunX,sunY,radius*(2.2+Math.sin(t*.25)*.27),[[0,'#ffffeb50'],[.4,'#ffefa742'],[1,'#ffeca200']]);
    for(const [x,y,r,width] of fog){
      a.save();a.translate(w*((x+t*.004+1.2)%1.4-.2),h*y+Math.sin(r+t*.15)*5);
      a.scale(1,.085+.028*Math.cos(r+t*.19));
      haze(a,0,0,width*w,[[0,'#fff8df55'],[.6,'#f8f2da21'],[1,'#f6eed800']]);a.restore();
    }
    for(const [x,y,r,width] of lights){
      const g=.5+.5*Math.sin(t*1.5+r),depth=(y-water)/(h-water);
      const coast=.40*Math.min(1,Math.pow(Math.max(0,(depth-.13)/.8),.25));
      if(x<w*coast+8||x+width>w*(1-coast)-8)continue;
      a.globalAlpha=g*(.48-.35*depth);
      a.fillStyle='#fff6ce';a.fillRect(x+Math.sin(t*.72+r)*6,y,width*g,.45+depth*.63);
    }
    a.globalAlpha=1;
    for(let i=0;i<6;i++){
      const phase=i*2.13,scale=(.66+.35*Math.cos(phase))*Math.min(Math.max(.58,w/1160),1.4);
      const x=w*(1.18-((t*.016+.29+i*.043)%1.38)),y=(w<760?100:h*.188)+h*(.023*Math.cos(phase)+.021*Math.sin(t*.35+phase*.32));
      const wing=Math.sin(t*3.8+phase)*(.48+.52*Math.cos(t*.9+phase));
      const space=w<760?.35:Math.min(.29,200/w);
      const fade=Math.min(1,Math.max(0,(Math.abs(x/w-.5)-space)*12));
      if(fade<=0)continue;
      a.save();a.globalAlpha=fade;a.translate(x,y);a.scale(scale,scale);a.rotate(-.18+.26*Math.sin(t*.8+phase));
      a.fillStyle='#254b41da';a.beginPath();a.moveTo(-13,-3-wing*6);
      a.quadraticCurveTo(-6,-5-wing*4,0,0);a.quadraticCurveTo(5,-6-wing*4,13,-4-wing*6);
      a.quadraticCurveTo(5,-4-wing*3,0,2.7);a.quadraticCurveTo(-6,-3-wing*3,-13,-3-wing*6);a.fill();a.restore();
    }
    for(const {sprite,x,base,height,phase} of branches){
      a.save();a.translate(x,base);
      const gust=Math.sin(t*.91+x*.003)*.006+Math.sin(t*1.74+phase)*.0025;
      a.transform(1,0,Math.min(1,w/720)*gust,1,0,0);
      a.drawImage(sprite,-height*.27,-height*1.02,height*.54,height*1.08);a.restore();
    }
    for(const [x,y,r,size] of pollen){
      const px=w*((x+t*.008)%1)+Math.sin(t*.65+r)*11;
      const py=h*(.94-((y+t*.015)%1)*.43)+Math.cos(r+t*.7)*10;
      a.globalAlpha=(.28+.26*Math.sin(t+r))*Math.sin(((y+t*.015)%1)*pi);
      a.fillStyle='#ffecaa';a.beginPath();a.arc(px,py,size,0,tau);a.fill();
    }
    a.globalAlpha=1;
  }
  function tick(now){
    if(!last)last=now;
    if(now-last>31){clock+=Math.min(70,now-last)/1000;last=now;animate(clock)}
    frame=requestAnimationFrame(tick);
  }
  function motion(){
    cancelAnimationFrame(frame);last=0;
    if(!document.hidden&&!document.body.classList.contains('paused'))frame=requestAnimationFrame(tick);
  }
  window.addEventListener('resize',()=>{clearTimeout(redraw);redraw=setTimeout(paint,125)});
  document.addEventListener('motionchange',motion);
  document.addEventListener('visibilitychange',motion);
  paint();motion();
}
