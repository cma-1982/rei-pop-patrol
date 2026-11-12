// First-person, on-rails vehicle battle. Target coordinates are shared by the
// perspective renderer and hit testing, so the visible body is the aim target.
export function createVehicleBattle(canvas,{onShot=()=>{},onHit=()=>{},onKill=()=>{},onDamage=()=>{},onFinish=()=>{}}={}){
 const ctx=canvas.getContext('2d');canvas.width=640;canvas.height=360;let active=false,time=0,spawn=0,shot=0,hitFlash=0,held=false,aim={x:320,y:190},targets=[],serial=0;
 const between=(v,a,b)=>Math.max(a,Math.min(b,v));
 const fract=v=>v-Math.floor(v);
 function start(){active=true;time=0;spawn=0;shot=0;hitFlash=0;held=false;aim={x:320,y:190};targets=[];serial=0}
 function aimAt(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;aim.x=between((e.clientX-r.left)*640/r.width,0,640);aim.y=between((e.clientY-r.top)*360/r.height,0,360)}
 function fire(){if(!active||shot>0)return false;shot=.13;onShot();const hits=targets.filter(t=>Math.abs(t.x-aim.x)<t.radius&&Math.abs(t.y-aim.y)<t.radius*1.35).sort((a,b)=>b.progress-a.progress);if(hits.length){const t=hits[0];t.hp--;t.flash=.13;hitFlash=.13;onHit(t);if(t.hp<=0){targets.splice(targets.indexOf(t),1);onKill(t)}}return true}
 function addTarget(phase){const heavy=phase==='rear'&&serial%3===0;const t={phase,heavy,hp:heavy?5:1,progress:0,lane:[-2.1,-.7,.7,2.1][serial%4],flash:0,radius:9,x:320,y:138};serial++;targets.push(t)}
 function positionTarget(t){const p=t.progress,depth=.16+p*.84;t.radius=8+30*Math.pow(p,1.2);t.x=320+t.lane*100*depth;t.y=148+135*Math.pow(p,1.45)-t.radius*1.2}
 function update(dt){if(!active)return;time+=dt;shot=Math.max(0,shot-dt);hitFlash=Math.max(0,hitFlash-dt);if(held)fire();const phase=time<16?'front':'rear';spawn-=dt;if(time<34&&spawn<=0){addTarget(phase);spawn=phase==='front'?1.35:.95}for(const t of [...targets]){t.progress+=dt*(t.heavy?.17:.22);positionTarget(t);t.flash=Math.max(0,t.flash-dt);if(t.progress>=1){targets.splice(targets.indexOf(t),1);onDamage(t.heavy?12:6,t);if(!active)return}}draw(phase);if(time>=38&&!targets.length){active=false;held=false;onFinish()}}
 function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fill()}
 function scenery(phase){
  ctx.fillStyle=phase==='front'?'#191c33':'#202039';ctx.fillRect(0,0,640,360);
  ctx.fillStyle='#d6c6aa';ctx.beginPath();ctx.arc(phase==='front'?509:130,46,12,0,Math.PI*2);ctx.fill();
  for(let i=0;i<35;i++){ctx.fillStyle=i%3?'#657083':'#a5a8a6';ctx.fillRect((i*137+51)%640,9+(i*71)%100,2,2)}
  // Parallax buildings expand from the vanishing point as the vehicle travels.
  const scroll=time*(phase==='front'?.17:-.17);
  for(let i=0;i<9;i++){const d=fract(i/9+scroll),depth=d*d,base=145+depth*190,edge=320+(35+depth*250),height=24+depth*190,width=26+depth*115;for(const side of [-1,1]){const x=side>0?edge:640-edge-width;ctx.fillStyle=(i+side)%3?'#303642':'#393d48';ctx.fillRect(x,base-height,width,height);ctx.fillStyle='#202a37';ctx.fillRect(side>0?x:x+width-5-depth*8,base-height,5+depth*8,height);if(d>.22){const ww=3+depth*9,wh=4+depth*11;for(let j=0;j<2;j++)for(let k=0;k<2;k++){ctx.fillStyle=(i+j+k)%4?'#232e38':'#9b725b';ctx.fillRect(x+width*.19+j*width*.43,base-height*.78+k*height*.29,ww,wh)}}}}
  polygon([[0,360],[0,174],[285,145],[355,145],[640,174],[640,360]],'#343c47');
  polygon([[56,360],[285,145],[355,145],[584,360]],phase==='front'?'#414b54':'#3b4650');
  polygon([[56,360],[285,145],[290,145],[79,360]],'#8a8b82');polygon([[561,360],[350,145],[355,145],[584,360]],'#8a8b82');
  // Lane markings flow towards the player in front view and recede in rear view.
  const move=time*(phase==='front'?.35:-.35);for(let i=0;i<8;i++){const a=fract(i/8+move),b=Math.min(1,a+.055),y1=145+a*a*215,y2=145+b*b*215,w1=1+a*4,w2=1+b*4;polygon([[320-w1,y1],[320+w1,y1],[320+w2,y2],[320-w2,y2]],'#b8ad95')}
  for(let side of [-1,1])for(let i=0;i<6;i++){const d=fract(i/6+scroll),q=d*d,y=145+q*200,x=320+side*(39+q*247),h=6+q*60;ctx.fillStyle='#303c47';ctx.fillRect(x,y-h,2+q*3,h);ctx.fillStyle='#e3b47a';ctx.fillRect(x-2,y-h-2,5+q*5,3+q*4)}
 }
 function zombie(t){const r=t.radius,scale=r/20;ctx.save();ctx.translate(t.x,t.y);ctx.scale(scale,scale);const skin=t.flash?'#fff1be':t.heavy?'#b59182':'#9ab98a',coat=t.heavy?'#574450':'#735b70',stride=Math.sin(time*10+t.lane*4)*3;
  ctx.fillStyle='rgba(8,15,22,.4)';ctx.fillRect(-15,25,30,4);ctx.fillStyle='#303746';ctx.fillRect(-10,15,8,13+stride);ctx.fillRect(3,15,8,13-stride);ctx.fillStyle=coat;ctx.fillRect(-14,-7,28,23);ctx.fillRect(-19,-6,6,19);ctx.fillRect(13,-6,6,19);ctx.fillStyle=skin;ctx.fillRect(-19,10,6,5);ctx.fillRect(13,10,6,5);ctx.fillRect(-10,-22,20,16);ctx.fillStyle='#263039';ctx.fillRect(-6,-16,3,3);ctx.fillRect(4,-16,3,3);ctx.fillRect(-3,-10,7,2);if(t.heavy){ctx.fillStyle='#9a6d5d';ctx.fillRect(-15,-5,30,4);ctx.fillRect(-12,-24,24,4);if(r>12){ctx.fillStyle='#ffd8a7';ctx.font='bold 8px sans-serif';ctx.fillText('HEAVY '+t.hp,-18,-30)}}ctx.restore()}
 function turret(){const bx=320+Math.sin(time*8)*2,by=365+Math.sin(time*13)*1.5,tx=320+(aim.x-320)*.17,ty=219+(aim.y-180)*.12;
  polygon([[230,360],[258,321],[382,321],[410,360]],'#1d2c39');polygon([[247,360],[271,326],[369,326],[393,360]],'#526875');
  polygon([[bx-37,by],[tx-13,ty],[tx+13,ty],[bx+37,by]],'#273743');polygon([[bx-21,by],[tx-7,ty],[tx+7,ty],[bx+21,by]],'#71838b');
  polygon([[tx-15,ty-5],[tx+15,ty-5],[tx+18,ty+8],[tx-18,ty+8]],'#c49d68');ctx.fillStyle='#1b2732';ctx.fillRect(tx-9,ty-2,18,8);
  if(shot>.08){polygon([[tx-23,ty-10],[tx-40,ty-24],[tx-19,ty-19],[tx,ty-42],[tx+16,ty-19],[tx+38,ty-24],[tx+23,ty-10]],'#ffd47e');ctx.strokeStyle='#ffe8a1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(tx,ty-8);ctx.lineTo(aim.x,aim.y);ctx.stroke()}}
 function draw(phase){if(!ctx)return;scenery(phase);for(const t of [...targets].sort((a,b)=>a.progress-b.progress))zombie(t);turret();ctx.strokeStyle=hitFlash>0?'#ffad83':shot>.08?'#fff6ae':'#b5f4dd';ctx.lineWidth=2;ctx.beginPath();ctx.arc(aim.x,aim.y,14,0,Math.PI*2);ctx.moveTo(aim.x-22,aim.y);ctx.lineTo(aim.x-8,aim.y);ctx.moveTo(aim.x+8,aim.y);ctx.lineTo(aim.x+22,aim.y);ctx.moveTo(aim.x,aim.y-22);ctx.lineTo(aim.x,aim.y-8);ctx.moveTo(aim.x,aim.y+8);ctx.lineTo(aim.x,aim.y+22);ctx.stroke();ctx.fillStyle='#fff0cc';ctx.font='bold 19px sans-serif';ctx.fillText(phase==='front'?'FRONT / 前方の敵を迎撃':'REAR / 追撃を振り切れ',18,30);ctx.font='15px sans-serif';ctx.fillText('マウスで照準・長押しで銃座を連射',18,54);if(time>=16&&time<17.4){ctx.fillStyle='rgba(25,35,49,.86)';ctx.fillRect(147,87,346,42);ctx.fillStyle='#ffdfac';ctx.font='bold 22px sans-serif';ctx.fillText('視点転換 / REAR',211,115);ctx.font='15px sans-serif'}ctx.fillText(time<38?'残り '+Math.ceil(38-time)+' 秒':'残敵を迎撃',500,30)}
 canvas.addEventListener('pointermove',aimAt);canvas.addEventListener('pointerdown',e=>{aimAt(e);held=true;fire();canvas.setPointerCapture?.(e.pointerId)});canvas.addEventListener('pointerup',()=>{held=false});canvas.addEventListener('pointercancel',()=>{held=false});
 return{start,update,fire,aimAt,release(){held=false},stop(){active=false;held=false},get active(){return active},get phase(){return time<16?'front':'rear'},get targets(){return targets},get time(){return time}};
}
