'use strict';
// Keep the untouched offline card for re-download, before any input or camera use.
const offlineCard=document.currentScript?.id==='offline-card'
 ? '<!doctype html>\n'+document.documentElement.outerHTML : null;
const $=s=>document.querySelector(s);
const ball=$('#ball'), holder=$('#holder'), meter=$('#meter');
const ctx=$('#snow').getContext('2d'), sky=$('#flakes'), stars=sky.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd=Math.random, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dots=[], crystals=[], fingers=new Set();
const fireCanvas=$('#fireworks'), fx=fireCanvas.getContext('2d');
const shells=[], palettes=[
 ['#ffb94e','#ffe8a0','#fff8dd'],['#ff657c','#ffb194','#fff1ad'],
 ['#66caff','#a6f8eb','#fff2d6'],['#ea91ff','#ffc1be','#ffdf8a']
];
let paletteIndex=0;
let zoom=1, targetZoom=1, tilt=0, aim=0, speed=0, drag=0, lean=0, wind=0, force=0;
let meterTimer,toastTimer;
function toast(text){
 const status=$('#status');status.hidden=false;status.textContent=text;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>status.hidden=true,4100)
}
function resize(){
 sky.width=sky.clientWidth;sky.height=sky.clientHeight;
 const scale=Math.min(2,window.devicePixelRatio||1);
 fireCanvas.width=Math.round(sky.width*scale);fireCanvas.height=Math.round(sky.height*scale);
 fx.setTransform(scale,0,0,scale,0,0);shells.length=0;
 dots.length=0;
 for(let i=0;i<Math.min(145,sky.width/8);i++){
  dots.push({x:rnd()*sky.width,y:rnd()*sky.height,r:.45+1.45*rnd(),w:rnd()*6,gold:rnd()<.12})
 }
}
// A shell is simulated in CSS pixels. Evaluate the trail and its tip on the
// same drag-and-gravity curve so they stay connected on slower phones.
function launch(side){
 const w=sky.width,h=sky.height;
 const radius=Math.min(w*.163,h*.155,184);
 const x=w*(side<0 ? .195 : .805)+radius*(rnd()-.5)*.24;
 const y=h*(w<h ? .32 : .36)+radius*(rnd()-.5)*.42;
 const colors=palettes[paletteIndex++%palettes.length], sparks=[];
 for(let ring=0;ring<3;ring++){
  const count=[44,28,16][ring],offset=rnd()*Math.PI;
  for(let k=0;k<count;k++){
   const angle=offset+(k+rnd()*.38)*Math.PI*2/count;
   const v=radius*(1.92-ring*.53)*(.76+rnd()*.31);
   sparks.push({vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,
    life:1.1+rnd()*.75,phase:rnd()*6.28,color:colors[ring],size:1+rnd()*1.15})
  }
 }
 if(shells.length>=6)shells.shift();
 shells.push({side,x,y,radius,colors,sparks,age:0,rise:reduced?0:.49+rnd()*.13})
}
function halo(x,y,r,color,opacity){
 const glow=fx.createRadialGradient(x,y,0,x,y,r);
 glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
 fx.globalAlpha=opacity;fx.fillStyle=glow;fx.fillRect(x-r,y-r,r*2,r*2)
}
function fireworks(dt){
 if(!shells.length)return;
 fx.clearRect(0,0,sky.width,sky.height);
 fx.save();fx.globalCompositeOperation='lighter';fx.lineCap='round';
 for(let i=shells.length-1;i>=0;i--){
  const s=shells[i];s.age+=dt;
  const time=s.age-s.rise;
  if(time>(reduced ? .85 : 1.9)){shells.splice(i,1);continue}
  if(time<0){
   for(let j=0;j<22;j++){
    const u=1-s.age/s.rise+j*.014;
    if(u>1)break;
    const px=s.x-s.side*s.radius*.38*u;
    const py=s.y+(sky.height*.73-s.y)*u*(.62+.38*u);
    if(j===0)halo(px,py,14,'#ffbb59',.85);
    fx.globalAlpha=(1-j/22)**2;fx.fillStyle=j<5?'#fffbe0':'#ffb85d';
    fx.beginPath();fx.arc(px,py,Math.max(.4,2.2-j*.1),0,Math.PI*2);fx.fill()
   }
   continue
  }
  const t=reduced ? .58 : time, fade=reduced?Math.sin(time*Math.PI/.85):1;
  halo(s.x,s.y,s.radius*.9,s.colors[0],.23*Math.exp(-3*t)*fade);
  if(!reduced&&t<.32)halo(s.x,s.y,23,'#fff4c3',.65*(1-t/.32));
  const reach=a=>(1-Math.exp(-1.6*a))/1.6;
  const tail=Math.max(0,t-.17),near=reach(tail),far=reach(t);
  for(const p of s.sparks){
   if(t>=p.life)continue;
   const px=s.x+far*p.vx,py=s.y+far*p.vy+s.radius*.32*t*t;
   const alpha=fade*Math.min(1,(p.life-t)*1.55)*(.84+.16*Math.sin(t*14+p.phase));
   fx.strokeStyle=p.color;fx.beginPath();
   fx.moveTo(s.x+near*p.vx,s.y+near*p.vy+s.radius*.32*tail*tail);fx.lineTo(px,py);
   fx.globalAlpha=alpha*.18;fx.lineWidth=p.size*3;fx.stroke();
   fx.globalAlpha=alpha*.84;fx.lineWidth=p.size*.81;fx.stroke();
   fx.fillStyle=s.colors[2];fx.globalAlpha=alpha;
   fx.beginPath();fx.arc(px,py,p.size*.83,0,Math.PI*2);fx.fill()
  }
 }
 fx.restore()
}
resize();window.addEventListener('resize',resize);
function drift(t,dt){
 stars.clearRect(0,0,sky.width,sky.height);
 for(const p of dots){
  if(!reduced){p.y+=dt*(5+p.r*7);p.x+=dt*(3*Math.cos(t*.55+p.w)+wind*.4)}
  if(p.y>sky.height+6)p.y=-6;
  p.x=(p.x+sky.width)%sky.width;
  stars.globalAlpha=.5+.32*Math.sin(t+p.w);
  stars.fillStyle=p.gold?'#ffdf98':'#d1edff';
  if(p.gold){
   const r=p.r*3.3;stars.beginPath();stars.moveTo(p.x,p.y-r);
   for(let k=1;k<=8;k++){const s=k%2?r*.23:r;stars.lineTo(p.x+Math.sin(k*.7854)*s,p.y-Math.cos(k*.7854)*s)}
   stars.fill()
  }else{stars.beginPath();stars.arc(p.x,p.y,p.r,0,Math.PI*2);stars.fill()}
 }
}
function flake(ambient=false){
 const a=rnd()*6.28,d=Math.sqrt(rnd())*394;
 return {x:Math.sin(a)*d,y:Math.cos(a)*d,vx:0,vy:0,r:1+rnd()*3.2,phase:rnd()*6,life:ambient?Infinity:3+rnd()*3}
}
if(!reduced)for(let i=0;i<112;i++)crystals.push(flake(true));
function burst(x=0,y=180,count=100){
 for(let i=0;i<count&&crystals.length<700;i++){
  const p=flake(),a=rnd()*Math.PI*2,v=60+rnd()*440;
  p.x=x+rnd()*34-17;p.y=y+rnd()*24-12;p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v-125;
  crystals.push(p)
 }
 force=1
}
function shake(direction=1){
 if(!fingers.size)speed=direction*clamp(Math.abs(speed)+100,125,180);
 wind=direction*46;
 for(const p of crystals){p.vx+=direction*(50+180*rnd());p.vy-=rnd()*240}
 burst(0,200,170)
}
// Heartbeat playback is local. Camera estimates and manual tempo are labelled separately.
const heart=$('#heart'),panel=$('#heartPanel'),tempo=$('#tempo');
const beatHint=$('#beatHint'),hintDefault=beatHint.textContent;
let beatOn=false,bpm=72,beatOrigin=0,taps=[],estimated=false;
function beatPhase(now){
 return ((now-beatOrigin)*bpm/60000%1+1)%1
}
function showRate(value,align=false,fromCamera=false){
 const now=performance.now(),phase=align?0:beatPhase(now);
 bpm=clamp(Math.round(value),40,160);
 beatOrigin=now-phase*60000/bpm;
 estimated=fromCamera;
 if(!estimated){
  tempo.value=String(bpm);
  $('#tempoValue').value=bpm+' BPM'
 }
 $('#heart span').textContent=beatOn?(estimated?'估算 ':'模拟 ')+bpm:'心跳联动';
 $('#endHeart').textContent=beatOn?'停止联动':'开始模拟';
 heart.setAttribute('aria-pressed',String(beatOn))
}
function clearBeat(){
 beatOn=false;taps=[];showRate(72,true);$('#heart svg').style.transform=''
}
function collapseBeat(){
 panel.hidden=true;heart.setAttribute('aria-expanded','false');
 taps=[];beatHint.textContent=hintDefault
}
heart.onclick=()=>{
 if(!panel.hidden){collapseBeat();return}
 panel.hidden=false;heart.setAttribute('aria-expanded','true')
};
$('#heartPanel .close').onclick=()=>{collapseBeat();heart.focus()};
$('#endHeart').onclick=()=>{
 if(beatOn)clearBeat();
 else{beatOn=true;showRate(Number(tempo.value),true)}
 collapseBeat();heart.focus()
};
tempo.oninput=()=>{
 taps=[];beatHint.textContent=hintDefault;beatOn=true;showRate(Number(tempo.value))
};
$('#tapBeat').onclick=()=>{
 const now=performance.now(),gap=now-taps[taps.length-1];
 if(gap<240)return;
 if(gap>2000)taps=[];
 taps.push(now);
 if(taps.length<4){
  beatHint.textContent='再点 '+(4-taps.length)+' 下，星光就会跟上你的节奏。';
  return
 }
 const rate=Math.round(180000/(now-taps[0]));
 taps=[];
 if(rate<40||rate>160){
  beatHint.textContent='节奏超出模拟范围，请在 40–160 BPM 内重新轻点四下。';return
 }
 beatOn=true;showRate(rate,true);
 beatHint.textContent='已跟上你的节奏。收起面板，看看星星和窗灯吧。'
};
document.addEventListener('pointerdown',e=>{
 if(!panel.hidden&&!panel.contains(e.target)&&!heart.contains(e.target))collapseBeat()
});
document.addEventListener('keydown',e=>{
 if(!panel.hidden&&e.key==='Escape'){collapseBeat();heart.focus()}
});
function drawBeat(now){
 const phase=beatPhase(now);
 const lift=phase<.12?Math.sin(phase/.12*Math.PI/2):Math.exp(-5*(phase-.12));
 const light=reduced ? .38+.12*Math.sin(phase*2*Math.PI) : lift;
 const icon=$('#heart svg');
 if(!reduced)icon.style.transform='scale('+(1+.17*light)+')';
 ctx.save();ctx.globalCompositeOperation='lighter';
 function lamp(x,y,r,intensity){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffe398');g.addColorStop(.3,'#ffae48a0');g.addColorStop(1,'#e6842000');
  ctx.fillStyle=g;ctx.globalAlpha=intensity;
  ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 lamp(10,-174,78+light*72,.82*light);
 lamp(-98,218,64,.63*light);
 lamp(13,203,40,.75*light);
 lamp(-18,247,51,.78*light);
 lamp(0,311,146,.17*light);
 if(!reduced){
  // A ring of small flecks drifts outward from the treetop.
  const radius=25+104*(1-(1-phase)**2);
  for(let j=0;j<18;j++){
   const a=j*Math.PI/9+.13, r=radius*(.87+.13*Math.cos(j*7));
   const x=10+r*Math.cos(a), y=-174+r*Math.sin(a);
   ctx.globalAlpha=.82*Math.sin(Math.PI*phase)**2;
   ctx.fillStyle='#ffe4a6';ctx.beginPath();
   ctx.arc(x,y,1.6+(j%3)*.72,0,Math.PI*2);ctx.fill()
  }
 }
 ctx.restore()
}
function draw(t,dt,now){
 ctx.clearRect(0,0,850,850);ctx.save();ctx.translate(425,425);
 ctx.beginPath();ctx.arc(0,0,414,0,Math.PI*2);ctx.clip();
 const spin=wind/34;
 for(let i=crystals.length-1;i>=0;i--){
  const p=crystals[i];p.life-=dt;
  if(p.life<=0){crystals.splice(i,1);continue}
  p.vx*=Math.exp(-1.12*dt);p.vy*=Math.exp(-1.28*dt);
  p.x+=(p.vx+15*Math.sin(t+p.phase)-spin*p.y)*dt;
  p.y+=(p.vy+22+p.r*11+spin*p.x)*dt;
  const dist=Math.hypot(p.x,p.y);
  if(dist>409||p.y>340){
   if(p.life===Infinity){
    p.x=rnd()*670-335;p.y=-Math.sqrt(401*401-p.x*p.x);p.vx=0;p.vy=0
   }else{
    const q=Math.min(399/dist,1);p.x*=q;p.y=Math.min(335,p.y*q);
    p.vx*=-.33;p.vy*=-.37;p.life=Math.min(p.life,.48)
   }
  }
  ctx.globalAlpha=clamp(p.life*2,0,1)*(.56+.32*Math.sin(t*2+p.phase));
  ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.29);ctx.fillStyle='#f7fbff';ctx.fill()
 }
 ctx.globalAlpha=1;
 const glow=ctx.createRadialGradient(10,-174,1,10,-174,52+force*52);
 glow.addColorStop(0,'rgba(255,215,90,'+((beatOn ? .18 : .5+.18*Math.sin(t*1.6))+force*.25)+')');
 glow.addColorStop(1,'#ffac1900');ctx.fillStyle=glow;ctx.fillRect(-100,-285,220,218);
 if(beatOn)drawBeat(now);
 ctx.rotate(-tilt*.018);ctx.strokeStyle='rgba(231,247,255,'+(.13+force*.4)+')';ctx.lineWidth=4;
 ctx.beginPath();ctx.arc(0,0,404,3.58,4.29);ctx.stroke();ctx.restore()
}
let last=performance.now();
function tick(now){
 const dt=clamp((now-last)*.001,0,.034);last=now;
 speed+=((aim-tilt)*115-speed*(fingers.size?18:6.4))*dt;
 tilt=clamp(tilt+speed*dt,-18,18);
 lean+=(drag-lean)*dt*11;wind*=Math.exp(-1.55*dt);force*=Math.exp(-1.8*dt);
 zoom+=(targetZoom-zoom)*dt*13;
 holder.style.transform='translateY('+((zoom-1)*-6)+'%) scale('+zoom+')';
 ball.style.transform='perspective(1000px) rotate('+tilt+'deg) rotateY('+lean+'deg)';
 const t=reduced?0:now*.001;
 draw(t,dt,now);drift(t,dt);fireworks(dt);requestAnimationFrame(tick)
}
requestAnimationFrame(tick);
function setZoom(z){
 targetZoom=clamp(z,.7,1.55);meter.hidden=false;
 meter.value=Math.round(targetZoom*100)+'%';
 clearTimeout(meterTimer);meterTimer=setTimeout(()=>meter.hidden=true,920)
}
function reset(){
 setZoom(1);aim=speed=tilt=force=wind=drag=lean=0;
 shells.length=0;fx.clearRect(0,0,sky.width,sky.height);
 for(let i=crystals.length-1;i>=0;i--)if(isFinite(crystals[i].life))crystals.splice(i,1)
}
let lastTap=null;
let prevX=0,prevY=0,moved=false,swipe=null;
ball.onpointerdown=e=>{
 if(e.button!==0)return;
 ball.setPointerCapture(e.pointerId);
 fingers.add(e.pointerId);
 // Ignore a multi-touch gesture until all fingers lift.
 if(fingers.size>1){swipe=lastTap=null;aim=drag=0;return}
 speed=0;aim=tilt;prevX=e.clientX;prevY=e.clientY;moved=false;
 swipe={x:prevX,y:prevY,time:performance.now()};
};
ball.onpointermove=e=>{
 if(!swipe||!fingers.has(e.pointerId))return;
 const dx=e.clientX-prevX,dy=e.clientY-prevY;
 if(Math.hypot(dx,dy)<3&&!moved)return;
 moved=true;prevX=e.clientX;prevY=e.clientY;
 aim=clamp(aim+dx*.15,-14,14);drag=clamp(drag+dy*.08,-9,9);
 wind=clamp(wind+dx*.56,-58,58);
 if(Math.hypot(dx,dy)>2)burst((rnd()-.5)*450,235,6)
};
function end(e){
 if(!fingers.delete(e.pointerId)||!swipe)return;
 if(e.type==='pointerup'&&performance.now()-swipe.time<520){
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
  if(Math.abs(dx)>Math.max(45,Math.abs(dy)*1.4))launch(Math.sign(dx))
 }
 swipe=null;
 if(!moved&&e.type==='pointerup'){
  const now=performance.now();
  if(targetZoom!==1&&lastTap&&now-lastTap.time<330&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<38){
   lastTap=null;aim=drag=0;reset();return
  }
  lastTap={time:now,x:e.clientX,y:e.clientY};
  const box=ball.getBoundingClientRect();
  burst(((e.clientX-box.x)/box.width-.5)*820,((e.clientY-box.y)/box.height-.5)*820,130);
  speed=e.clientX>box.x+box.width/2?44:-44
 }else if(Math.abs(aim)>3){speed=-aim*3.6;burst(0,220,90)}
 aim=drag=0
}
ball.onpointerup=ball.onpointercancel=ball.onlostpointercapture=end;
ball.addEventListener('wheel',e=>{
 e.preventDefault();
 // Trackpads report pinch gestures as Ctrl+wheel.
 if(!e.ctrlKey&&!fingers.size)setZoom(targetZoom*Math.exp(-e.deltaY*.0016))
},{passive:false});
ball.onkeydown=e=>{
 if(['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();shake(e.key==='ArrowLeft'?-1:1)}
 if(e.key==='+'||e.key==='=')setZoom(targetZoom+.1);
 if(e.key==='-')setZoom(targetZoom-.1);
 if(e.key==='0')reset()
};
ball.onclick=e=>{if(e.detail===0&&!e.pointerType)shake()};
for(const dialog of document.querySelectorAll('dialog')){
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
}
$('#help').onclick=()=>$('#guide').showModal();
$('.closeGuide').onclick=()=>$('#guide').close();

// Motion is measured locally in a small, mirrored luminance frame.
const video=$('#tracker video'),cam=$('#cam'),tracker=$('#tracker'),state=$('#tracker span');
let session=0,stream,interval;
function stop(){
 session++;clearInterval(interval);
 stream?.getTracks().forEach(t=>t.stop());stream=null;
 video.srcObject=null;video.classList.remove('live');
 tracker.hidden=true;cam.setAttribute('aria-pressed','false');$('#cam span').textContent='隔空手势'
}
function detect(){
 const c=document.createElement('canvas');c.width=80;c.height=54;
 const g=c.getContext('2d',{willReadFrequently:true});
 g.translate(80,0);g.scale(-1,1);
 let prev=null,oldX=null,oldTime=0,lastWave=-1000;
 interval=setInterval(()=>{
  if(video.readyState<2)return;
  g.drawImage(video,0,0,80,54);
  const next=g.getImageData(0,0,80,54).data,now=performance.now();
  let sum=0,n=0;
  if(prev)for(let j=0;j<next.length;j+=4){
   if(Math.abs(next[j+1]-prev[j+1])>26){sum+=(j/4)%80;n++}
  }
  prev=next;
  if(n>45&&n<2900){
   const x=sum/n;
   if(oldX===null||now-oldTime>420){oldX=x;oldTime=now}
   const dx=x-oldX;
   if(Math.abs(dx)>9&&now-lastWave>380&&!fingers.size&&!$('dialog[open]')){
    shake(Math.sign(dx));launch(Math.sign(dx));wind=clamp(dx*2.2,-60,60);
    state.textContent=dx>0?'右边的烟花开了！':'左边的烟花开了！';lastWave=now;oldX=x;oldTime=now
   }
  }
  if(now-lastWave>1250)state.textContent='请在镜头前左右挥手'
 },66)
}
cam.onclick=()=>{if(!tracker.hidden)stop();else $('#privacy').showModal()};
$('#start').onclick=async()=>{
 $('#privacy').close();
 if(!navigator.mediaDevices?.getUserMedia){toast('此浏览器暂时无法使用摄像头，请直接拖动水晶球。');return}
 const id=++session;cam.setAttribute('aria-pressed','true');$('#cam span').textContent='关闭手势';
 tracker.hidden=false;state.textContent='请允许使用摄像头';
 try{
  const current=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:320},height:{ideal:240}},audio:false});
  if(session!==id){current.getTracks().forEach(t=>t.stop());return}
  stream=current;stream.getVideoTracks()[0].onended=()=>{if(session===id)stop()};
  video.srcObject=stream;await video.play();
  if(session!==id)return;
  video.classList.add('live');state.textContent='请在镜头前左右挥手';detect()
 }catch(e){
  if(id!==session)return;
  stop();toast(e.name==='NotAllowedError'?'摄像头权限未开启。你仍可用手指或鼠标摇动水晶球。':'暂时无法连接摄像头，请检查设备，或直接拖动水晶球。')
 }
};
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});

// Contact camera pulse estimate for animation, not a medical measurement.
// Retain only timestamps and channel means from the central region of each frame.
const pulseDialog=$('#pulseDialog'), lens=$('#pulseVideo'), pulseInfo=$('#pulseInfo');
const progress=$('#pulseProgress'), lightButton=$('#torch'), begin=$('#pulseStart');
const cancelPulse=$('#pulseCancel'), sampleDuration=12;
let capture=null;
function frameMeans(data){
 let r=0,g=0,b=0,covered=0;
 const pixels=data.length/4;
 for(let i=0;i<data.length;i+=4){
  const red=data[i],green=data[i+1],blue=data[i+2];
  r+=red;g+=green;b+=blue;
  if(red>green*1.12&&red>blue*1.12&&red-green>10)covered++
 }
 if(r/pixels<42)return '光线偏暗。请移到明亮处，或使用补光。';
 if(covered/pixels<.84)return '请用指腹轻盖镜头，让圆窗变成均匀的红色。';
 const means=[r/pixels,g/pixels,b/pixels];
 if(!means.some(v=>v>6&&v<252))return '画面明暗差异不足。请调整光线和手指位置。';
 return means
}
// Weighted sinusoidal projection at the actual frame timestamps. Reject drift,
// ambiguous peaks and rhythms that disagree between the two half windows.
function spectralPeak(samples,channel){
 const n=samples.length,start=samples[0].time,span=samples[n-1].time-start;
 const signal=[],times=[];
 let power=0,weight=0,largest=0,clipped=0;
 for(const s of samples){
  const t=s.time-start,raw=s.rgb[channel];
  if(raw<=4||raw>=253)clipped++;
  let count=0,total=0;
  for(const neighbor of samples)if(Math.abs(neighbor.time-s.time)<.65){
   count++;total+=neighbor.rgb[channel]
  }
  const value=raw-total/count;
  const w=Math.sin(Math.PI*t/span)**2;
  times.push(t);signal.push(value*w);
  power+=value*value*w;weight+=w;largest=Math.max(largest,Math.abs(value))
 }
 const rms=Math.sqrt(power/weight);
 if(clipped>n*.14||rms<.085||rms>12||largest>rms*7)return null;
 const bins=[];
 let best=0,peak=0;
 for(let rate=32;rate<=176;rate++){
  const k=rate*Math.PI/30;
  let x=0,y=0;
  for(let i=0;i<n;i++){
   x+=signal[i]*Math.cos(times[i]*k);y+=signal[i]*Math.sin(times[i]*k)
  }
  const strength=2*(x*x+y*y)/(weight*power);
  bins[rate]=strength;
  if(strength>peak){best=rate;peak=strength}
 }
 if(best<40||best>160||peak<.43)return null;
 for(let i=32;i<bins.length;i++){
  if(Math.abs(i-best)>110/span&&bins[i]>peak*.72)return null
 }
 return {rate:best,score:peak}
}
function pulseRate(samples){
 if(samples.length<120)return null;
 const first=samples[0].time,last=samples[samples.length-1].time;
 if(last-first<sampleDuration-.05)return null;
 const half=(first+last)/2;
 const parts=[samples.filter(s=>s.time<half),samples.filter(s=>s.time>=half)];
 if(parts.some(p=>p.length<50))return null;
 const estimates=[];
 for(const channel of [1,0,2]){
  const full=spectralPeak(samples,channel);
  if(!full||full.score<.52)continue;
  const halves=parts.map(p=>spectralPeak(p,channel));
  if(halves.every(p=>p&&Math.abs(p.rate-full.rate)<=6))estimates.push(full)
 }
 estimates.sort((a,b)=>b.score-a.score);
 if(!estimates.length||estimates.some(p=>Math.abs(p.rate-estimates[0].rate)>7))return null;
 return estimates[0].rate
}
function resetWindow(job){
 job.samples.length=0;progress.value=0;job.start=null
}
function closeCapture(){
 const job=capture;capture=null;
 if(job){
  clearTimeout(job.timeout);clearInterval(job.timer);
  if(job.frame!=null)lens.cancelVideoFrameCallback?.(job.frame);
  job.stream?.getTracks().forEach(track=>{track.onended=null;track.stop()});
  job.samples.length=0;
  if(job.canvas)job.canvas.width=0
 }
 lens.srcObject=null;lens.hidden=true;progress.value=0;
 lightButton.hidden=cancelPulse.hidden=true;
 lightButton.disabled=false;lightButton.textContent='打开补光';
 begin.hidden=false
}
function failCapture(message){
 closeCapture();pulseInfo.textContent=message;begin.textContent='重新感应'
}
function completeCapture(rate){
 closeCapture();pulseDialog.close();
 beatOn=true;showRate(rate,true,true);
 heart.focus();toast('镜头已关闭，星光正按约 '+rate+' BPM 的节奏闪烁。')
}
function sampleFrame(job,time){
 if(capture!==job||job.adjusting||lens.readyState<2||!lens.videoWidth)return;
 const {samples,context}=job;
 const side=Math.min(lens.videoWidth,lens.videoHeight)*.6;
 context.drawImage(lens,(lens.videoWidth-side)/2,(lens.videoHeight-side)/2,side,side,0,0,40,40);
 const rgb=frameMeans(context.getImageData(0,0,40,40).data);
 if(typeof rgb==='string'){resetWindow(job);pulseInfo.textContent=rgb;return}
 const last=samples[samples.length-1];
 if(last&&(time-last.time>.28||rgb.some((v,i)=>Math.abs(v-last.rgb[i])>16))){
  resetWindow(job);pulseInfo.textContent='画面有变化。请放稳手机，保持手指不动。';return
 }
 if(job.start===null)job.start=time;
 if(time-job.start<.85){pulseInfo.textContent='已看到指尖，正在等待光线稳定…';return}
 if(last&&time-last.time<.025)return;
 samples.push({time,rgb});
 const elapsed=time-samples[0].time;
 progress.value=Math.min(sampleDuration,elapsed);
 pulseInfo.textContent='请保持不动，还需约 '+Math.max(1,Math.ceil(sampleDuration-elapsed))+' 秒';
 if(elapsed<sampleDuration)return;
 const rate=pulseRate(samples);
 if(rate===null)failCapture('没有找到稳定的节奏。请换个亮些的位置再试，或改用模拟。');
 else completeCapture(rate)
}
function captureFrames(job){
 const read=time=>{
  if(capture!==job)return;
  try{sampleFrame(job,time)}
  catch{failCapture('无法读取镜头画面。请使用手机浏览器重新打开网页。')}
 };
 if(typeof lens.requestVideoFrameCallback==='function'){
  const frame=(now,meta)=>{
   read(Number.isFinite(meta.mediaTime)?meta.mediaTime:now/1000);
   if(capture===job)job.frame=lens.requestVideoFrameCallback(frame)
  };
  job.frame=lens.requestVideoFrameCallback(frame)
 }else{
  job.timer=setInterval(()=>read(lens.currentTime),32)
 }
}
$('#sense').onclick=()=>{
 collapseBeat();pulseInfo.textContent='采样后将关闭镜头，按估算的平均节奏点亮水晶球。';
 begin.textContent='开启后置摄像头';pulseDialog.showModal()
};
begin.onclick=async()=>{
 if(capture)return;
 if(!navigator.mediaDevices?.getUserMedia){
  pulseInfo.textContent='无法使用摄像头。请用手机浏览器打开 HTTPS 在线版，或改用模拟。';return
 }
 stop();clearBeat();
 const job=capture={samples:[],start:null,torch:false};
 begin.hidden=true;cancelPulse.hidden=false;
 pulseInfo.textContent='请允许访问后置摄像头。';
 job.timeout=setTimeout(()=>{if(capture===job)failCapture('等待超时，已取消感应。')},30000);
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:'environment'},width:{ideal:320},height:{ideal:240},frameRate:{ideal:30}},audio:false});
  if(capture!==job){stream.getTracks().forEach(t=>t.stop());return}
  job.stream=stream;
  const track=stream.getVideoTracks()[0];
  if(!track||track.getSettings?.().facingMode==='user'){
   failCapture('没有可用的后置镜头。请用手机打开，或改用模拟。');return
  }
  job.track=track;
  track.onended=()=>{if(capture===job)failCapture('镜头已断开。可以重新感应。')};
  clearTimeout(job.timeout);
  job.timeout=setTimeout(()=>{if(capture===job)failCapture('未能连续采到稳定画面，镜头已关闭。请调整光线后重试。')},35000);
  lens.hidden=false;lens.srcObject=stream;await lens.play();
  if(capture!==job)return;
  lightButton.hidden=!track.getCapabilities?.().torch;
  pulseInfo.textContent='把指腹轻放在后置镜头上，直到圆窗变红。';
  job.canvas=document.createElement('canvas');job.canvas.width=job.canvas.height=40;
  job.context=job.canvas.getContext('2d',{willReadFrequently:true});
  captureFrames(job)
 }catch(e){
  if(capture!==job)return;
  failCapture(e.name==='NotAllowedError'?'摄像头权限未开启。请在浏览器中允许访问，或改用模拟。':
   ['NotFoundError','OverconstrainedError'].includes(e.name)?'没有可用的后置镜头。请用手机打开，或改用模拟。':'相机未能启动。请检查镜头是否被占用，或改用模拟。')
 }
};
lightButton.onclick=async()=>{
 const job=capture;
 if(!job?.track||job.adjusting)return;
 job.adjusting=true;lightButton.disabled=true;resetWindow(job);
 try{
  await job.track.applyConstraints({advanced:[{torch:!job.torch}]});
  if(capture!==job)return;
  job.torch=!job.torch;lightButton.textContent=job.torch?'关闭补光':'打开补光'
 }catch{
  if(capture===job)lightButton.hidden=true
 }finally{
  if(capture===job){job.adjusting=false;lightButton.disabled=false}
 }
};
cancelPulse.onclick=()=>{closeCapture();pulseDialog.close()};
pulseDialog.addEventListener('close',closeCapture);
pulseDialog.addEventListener('cancel',closeCapture);
$('#useManual').onclick=()=>{
 closeCapture();pulseDialog.close();beatOn=true;showRate(72,true);heart.onclick();tempo.focus()
};
function leavePulse(){
 closeCapture();
 if(pulseDialog.open)pulseDialog.close();
 if(estimated)clearBeat()
}
window.addEventListener('pagehide',leavePulse);
document.addEventListener('visibilitychange',()=>{if(document.hidden)leavePulse()});

const letter=$('#letter'),message=$('#message');
const draft=$('#draft'),preview=$('#preview'),write=$('#write');
const original=JSON.parse($('#card-message').textContent)||'给我的好朋友：\n\n小熊替你抱住了一颗星星，\n小木屋也为你留着一盏灯。\n今晚你只管许愿，\n下雪的事，就交给我吧。\n\n圣诞快乐！';
let typing,greeting=original;
function finish(){
 clearInterval(typing);message.textContent=greeting;message.classList.add('done')
}
function showLetter(animate){
 clearInterval(typing);
 $('#explain').textContent='';
 $('#editor').hidden=true;$('#reading').hidden=false;
 write.textContent=greeting===original?'自己写一封':'继续修改';
 $('#restore').hidden=greeting===original;
 letter.scrollTop=0;
 if(!animate||reduced)return finish();
 message.textContent='';message.classList.remove('done');
 const chars=Array.from(greeting),step=Math.ceil(chars.length/160);
 let i=0;
 typing=setInterval(()=>{
  message.textContent+=chars.slice(i,i+step).join('');i+=step;
  if(i>=chars.length)finish()
 },Math.min(66,5200*step/chars.length))
}
function read(){
 stop();showLetter(true);letter.showModal();letter.scrollTop=0
}
draft.oninput=()=>{preview.disabled=!draft.value.trim()};
write.onclick=()=>{
 finish();$('#explain').textContent='';
 $('#reading').hidden=true;$('#editor').hidden=false;
 draft.oninput();draft.focus()
};
$('#cancelWrite').onclick=()=>{
 draft.value=greeting===original?'':greeting;
 showLetter(false);write.focus()
};
preview.onclick=()=>{
 if(!draft.value.trim())return;
 greeting=draft.value;showLetter(false);write.focus({preventScroll:true})
};
$('#restore').onclick=()=>{
 greeting=original;draft.value='';showLetter(false);write.focus({preventScroll:true})
};
message.onclick=finish;
letter.onclose=finish;
$('#keys').onclick=read;
// Build a self-contained copy without uploading the greeting or using an external service.
async function asset(name){
 const response=await fetch(name);
 if(!response.ok)throw Error(name);
 return response.blob()
}
async function dataURL(name){
 const blob=await asset(name);
 return new Promise((resolve,reject)=>{
  const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=reject;fr.readAsDataURL(blob)
 })
}
async function buildCard(){
  const [page,script,license,night,globe,latin,chinese,paper]=await Promise.all([
   ...['index.html','main.js','OFL.txt'].map(async s=>(await asset(s)).text()),
   ...['night.png','globe.png','pacifico-card.woff','kuaile-card.woff','parchment.webp'].map(dataURL)
  ]);
  return page.replaceAll('night.png',night).replaceAll('globe.png',globe).replace('pacifico-card.woff',latin).replace('kuaile-card.woff',chinese).replaceAll('parchment.webp',paper)
   .replace('href="OFL.txt"',()=> 'href="data:text/plain;charset=utf-8,'+encodeURIComponent(license)+'"')
   .replace('<script src="main.js"></script>',()=> '<!--'+license.replaceAll('--','—')+'-->\n<scr' + 'ipt id="offline-card">'+script.replaceAll('</script>','<\\/script>')+'</script>');
}
$('#download').onclick=async function(){
 if(this.disabled)return;
 this.disabled=true;this.textContent='正在打包…';$('#explain').textContent='';
 try{
  // Replace only the data slot, even when re-editing a downloaded card.
  const data=JSON.stringify(greeting).replaceAll('<','\\u003c');
  const shell=offlineCard||await buildCard();
  const html=shell.replace(/(<script type="application\/json" id="card-message">)[^<]*(<\/script>)/,
   (_,start,end)=>start+data+end);
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='雪夜来信.html';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  $('#explain').textContent='贺卡已生成。把下载的 HTML 文件发给朋友，用浏览器打开即可。'
 }catch{ $('#explain').textContent='打包失败，请检查网络后重试。' }
 finally{this.disabled=false;this.textContent='下载互动贺卡'}
};
