import {createVehicleView} from './vehicle-scene.js';
import {createRoute,phaseAt,DRIVE,SPEED,BLOCK,OBSTACLES,OBSTACLE_STATS} from './vehicle-route.js';

const SIGHT=60,BLAST=8;
export function createVehicleBattle(canvas,{onShot=()=>{},onHit=()=>{},onKill=()=>{},onDamage=()=>{},onBounce=()=>{},onCorner=()=>{},onObstacle=()=>{},onBreak=()=>{},onCrash=()=>{},onFinish=()=>{},overlay,createActor,getStage=()=>0,getDamageScale=()=>1,random=Math.random,viewFactory=createVehicleView}={}){
 let view=null,active=false,time=0,real=0,spawn=0,shot=0,hitFlash=0,headFlash=0,held=false,aim={x:320,y:190},targets=[],obstacles=[],planned=[],route=null,serial=0,vehicleHealth=100,lastPhase='front',corners=0;
 const between=(v,a,b)=>Math.max(a,Math.min(b,v)),along=()=>time*SPEED;
 const frame=dt=>view.update(dt,{aim,phase:phaseAt(time),clock:time,elapsed:real,travel:along(),shot,hitFlash,headFlash,targets,obstacles});
 function start(){if(!view)view=viewFactory(canvas,{overlay,createActor,onBounce});view.reset();route=createRoute(random);view.setStage(getStage(),route);active=true;time=0;real=0;spawn=0;shot=0;hitFlash=0;headFlash=0;held=false;vehicleHealth=100;lastPhase='front';corners=0;aim={x:320,y:190};targets=[];obstacles=[];planned=OBSTACLES.map(o=>({...o}));serial=0;frame(0)}
 function aimAt(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;aim.x=between((e.clientX-r.left)*640/r.width,0,640);aim.y=between((e.clientY-r.top)*360/r.height,0,360)}
 function kill(t,head=false){if(head&&t.actor?.userData.head)t.actor.userData.head.visible=false;view.fall(t,t.state==='attached'?'attached':t.phase==='front'?'road':'away');targets.splice(targets.indexOf(t),1);onKill(t)}
 // A drum going up also clears the enemies standing around it.
 function breakObstacle(o,crashed=false){obstacles.splice(obstacles.indexOf(o),1);view.breakObstacle(o,crashed);if(crashed)return;onBreak(o);for(const t of [...targets])if(t.state==='approach'&&t.phase==='front'&&Math.abs(along()+t.depth-o.at)<BLAST){t.hp-=3;if(t.hp<=0)kill(t)}}
 function fire(){if(!active||shot>0)return false;shot=.13;onShot();const result=view.hit(aim,targets,obstacles);view.fireTracer?.(aim,result?.point);if(result){const {target:t,head}=result;t.hp-=head?3:1;t.flash=.13;hitFlash=.13;if(head)headFlash=.55;if(t.obstacle)t.hitPart=result.part;onHit(t,head);if(t.hp<=0){if(t.obstacle)breakObstacle(t);else kill(t,head)}}return true}
 function addTarget(phase){const heavy=phase==='rear'&&serial%3===0,t={phase,heavy,hp:heavy?7:1.5,progress:0,depth:48,state:'approach',damageTimer:0,lane:[-2.6,-1.2,1.2,2.6][serial%4],drift:serial%2===0?(serial%4===0?1.5:-1.5):0,side:0,flash:0,radius:0,x:320,y:180};
  // Beside a junction they come running out of the side street.
  const s=along()+48,near=Math.abs(s-Math.round(s/BLOCK)*BLOCK);if(phase==='front'&&near<7&&!route.turns[Math.round(s/BLOCK)])t.side=(serial%2?1:-1)*15;serial++;view.add(t);targets.push(t)}
 function damageVehicle(amount){amount*=getDamageScale();vehicleHealth=Math.max(0,vehicleHealth-amount);onDamage(amount,vehicleHealth);if(vehicleHealth<=0){active=false;held=false;return false}return active}
 function updateObstacles(dt){
  while(planned.length&&planned[0].at-along()<SIGHT){const plan=planned.shift(),stats=OBSTACLE_STATS[plan.kind],o={...plan,...stats,maxHp:stats.hp,obstacle:true,announced:false,flash:0,radius:0,x:320,y:180};view.addObstacle(o);obstacles.push(o)}
  for(const o of [...obstacles]){o.flash=Math.max(0,o.flash-dt);o.distance=o.at-along();if(!o.announced&&o.distance<45&&phaseAt(time)==='front'){o.announced=true;onObstacle(o)}
   if(o.distance<=3.2){breakObstacle(o,true);onCrash(o);if(!damageVehicle(o.damage))return false}}
  return true;
 }
 function update(dt){if(!active)return;real+=dt;time+=dt*route.pace(along());const corner=route.cornering(along());if(corner&&corners<Math.round(along()/BLOCK)){corners=Math.round(along()/BLOCK);onCorner(corner.turn)}shot=Math.max(0,shot-dt);hitFlash=Math.max(0,hitFlash-dt);headFlash=Math.max(0,headFlash-dt);if(held)fire();const phase=phaseAt(time);
  // Whoever is still on the wrong side when the gunner has swung round is left behind.
  if(phase!=='turn'&&lastPhase==='turn'){for(const t of [...targets])if(t.phase!==phase&&t.state==='approach'){view.remove(t);targets.splice(targets.indexOf(t),1)}}lastPhase=phase;
  if(phase!=='turn'){spawn-=dt;if(time<DRIVE.spawnEnd&&spawn<=0){addTarget(phase);spawn=phase==='rear'?.82:obstacles.some(o=>o.distance<40)?1.7:1.15}}
  if(!updateObstacles(dt))return;
  for(const t of [...targets]){t.flash=Math.max(0,t.flash-dt);if(t.state==='attached'){t.damageTimer-=dt;if(t.damageTimer<=0){t.damageTimer=1.5;if(!damageVehicle(t.heavy?5:3))return}}else if(phase!=='turn'){t.progress+=dt*(t.heavy?.17:.22);t.depth=48-t.progress*42;if(t.progress>=1){t.progress=1;t.state='attached';t.damageTimer=1.5;t.clingSlot=targets.filter(o=>o!==t&&o.state==='attached'&&(o.lane<0)===(t.lane<0)).length;view.attach(t);if(!damageVehicle(t.heavy?14:8))return}}}
  frame(dt);if(time>=DRIVE.end&&!targets.length){active=false;held=false;view.reset();onFinish()}}
 canvas.addEventListener('pointermove',aimAt);canvas.addEventListener('pointerdown',e=>{aimAt(e);held=true;fire();canvas.setPointerCapture?.(e.pointerId)});canvas.addEventListener('pointerup',()=>{held=false});canvas.addEventListener('pointercancel',()=>{held=false});
 return{start,update,fire,aimAt,release(){held=false},stop(){active=false;held=false;if(view)view.reset();targets=[];obstacles=[]},get active(){return active},get phase(){return phaseAt(time)},get targets(){return targets},get obstacles(){return obstacles},get route(){return route},get time(){return time},get health(){return vehicleHealth}};
}
