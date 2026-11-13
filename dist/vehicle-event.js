import {createVehicleView} from './vehicle-scene.js';

export function createVehicleBattle(canvas,{onShot=()=>{},onHit=()=>{},onKill=()=>{},onDamage=()=>{},onBounce=()=>{},onFinish=()=>{},overlay,createActor,getStage=()=>0,viewFactory=createVehicleView}={}){
 let view=null,active=false,time=0,spawn=0,shot=0,hitFlash=0,headFlash=0,held=false,aim={x:320,y:190},targets=[],serial=0,vehicleHealth=100,lastPhase='front';
 const between=(v,a,b)=>Math.max(a,Math.min(b,v)),phaseAt=t=>t<16?'front':t<18?'turn':'rear';
 function start(){if(!view)view=viewFactory(canvas,{overlay,createActor,onBounce});view.reset();view.setStage(getStage());active=true;time=0;spawn=0;shot=0;hitFlash=0;headFlash=0;held=false;vehicleHealth=100;lastPhase='front';aim={x:320,y:190};targets=[];serial=0;view.update(0,aim,'front',time,shot,hitFlash,targets)}
 function aimAt(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;aim.x=between((e.clientX-r.left)*640/r.width,0,640);aim.y=between((e.clientY-r.top)*360/r.height,0,360)}
 function fire(){if(!active||shot>0)return false;shot=.13;onShot();const result=view.hit(aim,targets);if(result){const {target:t,head}=result;t.hp-=head?3:1;t.flash=.13;hitFlash=.13;if(head)headFlash=.55;onHit(t,head);if(t.hp<=0){view.fall(t,t.state==='attached'?'attached':t.phase==='front'?'road':'away');targets.splice(targets.indexOf(t),1);onKill(t)}}return true}
 function addTarget(phase){const heavy=phase==='rear'&&serial%3===0,t={phase,heavy,hp:heavy?10:2,progress:0,state:'approach',damageTimer:0,lane:[-2.6,-1.2,1.2,2.6][serial%4],drift:serial%2===0?(serial%4===0?1.5:-1.5):0,flash:0,radius:0,x:320,y:180};serial++;view.add(t);targets.push(t)}
 function damageVehicle(amount){vehicleHealth=Math.max(0,vehicleHealth-amount);onDamage(amount,vehicleHealth);if(vehicleHealth<=0){active=false;held=false;return false}return active}
 function update(dt){if(!active)return;time+=dt;shot=Math.max(0,shot-dt);hitFlash=Math.max(0,hitFlash-dt);headFlash=Math.max(0,headFlash-dt);if(held)fire();const phase=phaseAt(time);
  if(phase==='rear'&&lastPhase==='turn'){for(const t of [...targets])if(t.phase==='front'&&t.state==='approach'){view.remove(t);targets.splice(targets.indexOf(t),1)}}lastPhase=phase;
  if(phase!=='turn'){spawn-=dt;if(time<36&&spawn<=0){addTarget(phase);spawn=phase==='front'?1.35:.95}}
  for(const t of [...targets]){t.flash=Math.max(0,t.flash-dt);if(t.state==='attached'){t.damageTimer-=dt;if(t.damageTimer<=0){t.damageTimer=1.5;if(!damageVehicle(t.heavy?5:3))return}}else if(phase!=='turn'){t.progress+=dt*(t.heavy?.17:.22);if(t.progress>=1){t.progress=1;t.state='attached';t.damageTimer=1.5;t.clingSlot=targets.filter(o=>o!==t&&o.state==='attached'&&(o.lane<0)===(t.lane<0)).length;view.attach(t);if(!damageVehicle(t.heavy?14:8))return}}}
  view.update(dt,aim,phase,time,shot,hitFlash,targets,headFlash);if(time>=40&&!targets.length){active=false;held=false;view.reset();onFinish()}}
 canvas.addEventListener('pointermove',aimAt);canvas.addEventListener('pointerdown',e=>{aimAt(e);held=true;fire();canvas.setPointerCapture?.(e.pointerId)});canvas.addEventListener('pointerup',()=>{held=false});canvas.addEventListener('pointercancel',()=>{held=false});
 return{start,update,fire,aimAt,release(){held=false},stop(){active=false;held=false;if(view)view.reset();targets=[]},get active(){return active},get phase(){return phaseAt(time)},get targets(){return targets},get time(){return time},get health(){return vehicleHealth}};
}
