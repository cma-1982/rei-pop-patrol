import {createVehicleView} from './vehicle-scene.js';

// The gun points into the same 3D world in which the enemies are rendered.
export function createVehicleBattle(canvas,{onShot=()=>{},onHit=()=>{},onKill=()=>{},onDamage=()=>{},onFinish=()=>{},overlay,createActor,getStage=()=>0,viewFactory=createVehicleView}={}){
 let view=null,active=false,time=0,spawn=0,shot=0,hitFlash=0,held=false,aim={x:320,y:190},targets=[],serial=0;
 const between=(v,a,b)=>Math.max(a,Math.min(b,v));
 function start(){if(!view)view=viewFactory(canvas,{overlay,createActor});view.reset();view.setStage(getStage());active=true;time=0;spawn=0;shot=0;hitFlash=0;held=false;aim={x:320,y:190};targets=[];serial=0;view.update(0,aim,'front',time,shot,hitFlash,targets)}
 function aimAt(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;aim.x=between((e.clientX-r.left)*640/r.width,0,640);aim.y=between((e.clientY-r.top)*360/r.height,0,360)}
 function fire(){if(!active||shot>0)return false;shot=.13;onShot();const t=view.hit(aim,targets);if(t){t.hp--;t.flash=.13;hitFlash=.13;onHit(t);if(t.hp<=0){view.remove(t);targets.splice(targets.indexOf(t),1);onKill(t)}}return true}
 function addTarget(phase){const heavy=phase==='rear'&&serial%3===0,t={phase,heavy,hp:heavy?5:1,progress:0,lane:[-2.6,-1.2,1.2,2.6][serial%4],flash:0,radius:0,x:320,y:180};serial++;view.add(t);targets.push(t)}
 function update(dt){if(!active)return;time+=dt;shot=Math.max(0,shot-dt);hitFlash=Math.max(0,hitFlash-dt);if(held)fire();const phase=time<16?'front':'rear';spawn-=dt;if(time<34&&spawn<=0){addTarget(phase);spawn=phase==='front'?1.35:.95}for(const t of [...targets]){t.progress+=dt*(t.heavy?.17:.22);t.flash=Math.max(0,t.flash-dt);if(t.progress>=1){view.remove(t);targets.splice(targets.indexOf(t),1);onDamage(t.heavy?12:6,t);if(!active)return}}view.update(dt,aim,phase,time,shot,hitFlash,targets);if(time>=38&&!targets.length){active=false;held=false;onFinish()}}
 canvas.addEventListener('pointermove',aimAt);canvas.addEventListener('pointerdown',e=>{aimAt(e);held=true;fire();canvas.setPointerCapture?.(e.pointerId)});canvas.addEventListener('pointerup',()=>{held=false});canvas.addEventListener('pointercancel',()=>{held=false});
 return{start,update,fire,aimAt,release(){held=false},stop(){active=false;held=false;if(view)view.reset();targets=[]},get active(){return active},get phase(){return time<16?'front':'rear'},get targets(){return targets},get time(){return time}};
}
