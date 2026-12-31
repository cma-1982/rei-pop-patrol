import * as T from './vendor/three.module.js';
import {buildCity,buildObstacle} from './vehicle-city.js';
import {DISTRICT_STYLE} from './district-dressing.js';
import {disposeKit} from './box-kit.js';
import {lookAt,DRIVE,OBSTACLES} from './vehicle-route.js';

const EYE=3.1;
// Separate 3D scene for the moving vehicle. Combat targets use the same
// articulated zombie factory as the main mission, not flat target sprites.
export function createVehicleView(canvas,{overlay,createActor,rendererFactory,onBounce=()=>{}}={}){
 const renderer=rendererFactory?rendererFactory(canvas):new T.WebGLRenderer({canvas,antialias:true});renderer.setSize(640,360,false);renderer.setPixelRatio?.(typeof devicePixelRatio==='number'?Math.min(devicePixelRatio,2):1);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color('#292439');scene.fog=new T.Fog('#292439',35,145);
 const camera=new T.PerspectiveCamera(72,640/360,.08,180);camera.position.set(0,EYE,0);scene.add(camera);
 const sky=new T.HemisphereLight(0xa9beff,0x31404d,1.45);scene.add(sky);const sun=new T.DirectionalLight(0xb6caff,2.1);sun.position.set(-12,25,15);scene.add(sun);
 const colors=new Map();function material(color,basic=false){const k=color+basic;if(!colors.has(k))colors.set(k,basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.88}));return colors.get(k)}
 function box(parent,w,h,d,color,x,y,z,basic=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color,basic));m.position.set(x,y,z);parent.add(m);return m}
 function cylinder(parent,r1,r2,h,color,x,y,z){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,12),material(color));m.position.set(x,y,z);parent.add(m);return m}
 // Everything on the ground hangs from `world`, which moves so that the truck stays at the origin.
 const world=new T.Group();scene.add(world);let city=null,route=null;
 const rig=new T.Group();camera.add(rig);
 // Fixed vehicle roof and guard rails, seen from the gunner position.
 box(rig,3.5,.25,2.3,'#596a72',0,-1.3,-1.25);box(rig,3.5,.1,.3,'#bd8f5b',0,-1.15,-2.28);for(const side of [-1,1]){box(rig,.22,.65,2.3,'#384b56',side*1.55,-.97,-1.25);box(rig,.28,.12,2.4,'#819092',side*1.55,-.57,-1.25);box(rig,.32,.26,.4,'#cc925d',side*1.35,-.95,-.5)}
 // Twin-barrel turret: ammunition box, belt, gun shield and vented barrels.
 const mount=new T.Group();rig.add(mount);mount.position.set(0,-.86,-1.25);cylinder(mount,.34,.46,.42,'#2f3f4a',0,-.4,-.05);cylinder(mount,.5,.5,.08,'#c69760',0,-.24,-.05);
 box(mount,.62,.36,.95,'#3d525e',0,.02,-.42);box(mount,.5,.1,.8,'#55707c',0,.24,-.42);box(mount,.44,.035,.5,'#e8a45e',0,.3,-.5);box(mount,.46,.24,.05,'#22323d',0,.03,.08);for(let j=0;j<3;j++)box(mount,.3,.022,.06,'#e8a45e',0,-.035+j*.06,.11,true);
 for(const side of [-1,1]){const shield=box(mount,.42,.5,.05,'#4b626d',side*.52,.06,-.86);shield.rotation.y=side*.35;const edge=box(mount,.44,.05,.07,'#d6aa70',side*.52,.32,-.86);edge.rotation.y=side*.35;box(mount,.12,.36,.14,'#293944',side*.27,-.02,.12);box(mount,.17,.11,.26,'#a0ada9',side*.27,-.16,.15)}
 box(mount,.34,.34,.5,'#6a5b3c',-.55,-.08,-.32);box(mount,.36,.05,.52,'#8d7a4e',-.55,.11,-.32);for(let j=0;j<5;j++){const link=box(mount,.05,.13,.055,j%2?'#e3bd6a':'#c89a45',-.42+j*.035,.14+Math.sin(j*.7)*.05,-.3-j*.03);link.rotation.z=.5}
 
 const barrels=[];for(const side of [-1,1]){const x=side*.15,tube=new T.Group();tube.position.set(x,.06,0);mount.add(tube);barrels.push(tube);const part=(r,h,c,z)=>{const m=cylinder(tube,r,r,h,c,0,0,z);m.rotation.x=Math.PI/2};part(.115,.8,'#4a5f6b',-1.25);part(.062,1.1,'#26323b',-1.95);part(.1,.2,'#d6aa70',-2.42);for(let j=0;j<4;j++)part(.125,.045,'#2b3a44',-1+-j*.17)}
 const flash=new T.PointLight('#ffd085',0,8,2);flash.position.set(0,.2,-2.4);mount.add(flash);const flashMesh=box(mount,.38,.38,.12,'#ffd994',0,.1,-2.5,true);flashMesh.visible=false;
 const arm=typeof Image==='undefined'?null:new Image();if(arm)arm.src=new URL('./rei-firstperson-arm-v1.webp',import.meta.url).href;
 const hud=overlay?.getContext('2d');if(overlay){overlay.width=640;overlay.height=360}const ray=new T.Raycaster(),pointer=new T.Vector2();let weakHit=false;const pos=new T.Vector3(),sidePoint=new T.Vector3();let activeActors=[],fallen=[],debris=[],blasts=[],bounce=0,bumpCount=0,steer=0,shake=0,recoilSide=0,lastShot=0;
 const blastShell=new T.SphereGeometry(1,14,10),blastLight=new T.PointLight('#ffae5e',0,40,1.6);scene.add(blastLight);
 const tracerCore=new T.CylinderGeometry(.03,.012,1,8,1,true);
 const tracerGlow=new T.CylinderGeometry(.07,.025,1,8,1,true);
 const coreLight=new T.MeshBasicMaterial({color:'#ff9a3c',transparent:true,opacity:.95,depthWrite:false});
 const glowLight=new T.MeshBasicMaterial({color:'#ff7a14',transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending});
 const tracerUp=new T.Vector3(0,1,0),tracers=[];
 function fireTracer(aim,impact){
  recoilSide=1-recoilSide;const start=mount.localToWorld(new T.Vector3(recoilSide?.15:-.15,.06,-2.6));
  pointer.set(aim.x/320-1,1-aim.y/180);
  ray.setFromCamera(pointer,camera);
  const end=impact?.clone()||ray.ray.at(55,new T.Vector3());
  const distance=start.distanceTo(end);
  if(distance<.08)return;
  const group=new T.Group();
  group.name='vehicle-tracer';
  const core=new T.Mesh(tracerCore,coreLight),glow=new T.Mesh(tracerGlow,glowLight); 
  group.add(core,glow);group.position.copy(start);
  group.quaternion.setFromUnitVectors(tracerUp,end.clone().sub(start).normalize());
  core.scale.y=glow.scale.y=.01;
  scene.add(group);
  tracers.push({group,core,glow,start,end,distance,age:0,duration:Math.max(.10,Math.min(.26,distance/180))});
 }
 function updateTracers(dt){
  for(let i=tracers.length-1;i>=0;i--){
   const tracer=tracers[i];
   tracer.age+=dt;
   const progress=tracer.age/tracer.duration;
   if(progress>=1){scene.remove(tracer.group);tracers.splice(i,1);continue}
   tracer.group.position.lerpVectors(tracer.start,tracer.end,progress);
   const length=Math.min(6,tracer.distance*progress);
   tracer.core.scale.y=tracer.glow.scale.y=length;
   tracer.core.position.y=tracer.glow.position.y=-length/2;
  }
 }
 function makeZombie(heavy){if(createActor)return createActor(heavy);const g=new T.Group();box(g,.62,.7,.36,heavy?'#7893ae':'#c9a1c4',0,1.16,0);const head=new T.Group();head.position.set(0,1.82,0);g.add(head);box(head,.56,.54,.49,heavy?'#b4a2d5':'#b3ce91',0,0,0);g.userData.head=head;for(const side of [-1,1]){box(head,.09,.09,.04,'#334151',side*.15,.02,-.26);box(g,.23,.62,.25,'#536577',side*.18,.47,0);box(g,.19,.5,.23,'#b3ce91',side*.42,1.25,0)}return g}
 function add(t){const g=makeZombie(t.heavy);g.scale.setScalar(t.heavy?2.1:1.65);g.rotation.y=Math.PI;g.userData.vehicleTarget=t;t.parts=[];g.traverse(m=>{if(m.isMesh)t.parts.push({mesh:m,material:m.material})});scene.add(g);t.actor=g;activeActors.push(g)}
 function remove(t){const g=t.actor;if(!g)return;g.removeFromParent();activeActors=activeActors.filter(x=>x!==g);g.traverse(m=>{if(m.geometry)m.geometry.dispose()});t.actor=null}
 function clearGround(){for(const g of [...world.children])if(g!==city){g.traverse(m=>{if(m.isMesh&&m.geometry!==blastShell)m.geometry.dispose()});world.remove(g)}}
 function reset(){for(const tracer of tracers)scene.remove(tracer.group);tracers.length=0;for(const g of [...activeActors])remove({actor:g});for(const b of blasts)b.mesh.material.dispose();activeActors=[];fallen=[];debris=[];blasts=[];clearGround();blastLight.intensity=0;bounce=0;bumpCount=0;steer=0;shake=0;lastShot=0;camera.position.set(0,EYE,0);camera.rotation.set(0,0,0)}
 function addObstacle(o){const g=buildObstacle(o.kind,material),p=route.pose(o.at);g.position.set(p.x,0,p.z);g.rotation.y=p.h;g.userData.vehicleTarget=o;o.parts=[];g.traverse(m=>{if(m.isMesh)o.parts.push({mesh:m,material:m.material})});world.add(g);o.actor=g;o.drums=g.children.filter(m=>m.userData.weak).filter((m,i)=>i%3===0);o.weakPoint=o.drums[0]}
 // Shot apart: a fireball and pieces thrown aside. Rammed: the pieces burst over the bonnet.
 function breakObstacle(o,crashed){const g=o.actor;if(!g)return;world.updateMatrixWorld(true);const holder=new T.Group();holder.position.copy(g.position);holder.rotation.copy(g.rotation);world.add(holder);
  o.parts.forEach((p,i)=>{p.mesh.material=p.material;holder.attach(p.mesh);const side=p.mesh.position.x>=0?1:-1,v=((i*37)%17)/17;debris.push({mesh:p.mesh,holder,age:0,velocity:new T.Vector3(side*(4+v*7),3+((i*53)%19)/19*(crashed?5:8),crashed?-7-v*6:(v-.5)*7),spin:new T.Vector3(v*7,3-v*6,side*4)})});g.removeFromParent();o.actor=null;
  if(crashed){shake=.7;bounce=.6}else{shake=Math.max(shake,.22);for(const [color,size,delay] of [['#fff0b8',3.2,0],['#ff9b45',5,.03],['#6b3f35',6,.1]]){const mesh=new T.Mesh(blastShell,new T.MeshBasicMaterial({color,transparent:true,opacity:.8,depthWrite:false}));mesh.position.set(0,1.4,0);mesh.scale.setScalar(.01);holder.add(mesh);blasts.push({mesh,size,age:-delay})}holder.updateMatrixWorld(true);blastLight.position.setFromMatrixPosition(holder.matrixWorld);blastLight.position.y=3;blastLight.intensity=160}}
 function updateDebris(dt){for(const d of [...debris]){d.age+=dt;d.velocity.y-=15*dt;d.mesh.position.addScaledVector(d.velocity,dt);if(d.mesh.position.y<.2){d.mesh.position.y=.2;d.velocity.multiplyScalar(.5);d.velocity.y=Math.abs(d.velocity.y);d.spin.multiplyScalar(.5)}d.mesh.rotation.x+=d.spin.x*dt;d.mesh.rotation.y+=d.spin.y*dt;d.mesh.rotation.z+=d.spin.z*dt;if(d.age>2.6){d.mesh.geometry.dispose();d.mesh.removeFromParent();debris.splice(debris.indexOf(d),1);if(!d.holder.children.length)d.holder.removeFromParent()}}
  for(const b of [...blasts]){b.age+=dt;const u=Math.max(0,b.age)/.55;b.mesh.scale.setScalar(Math.max(.01,b.size*(1-Math.pow(1-Math.min(1,u),3))));b.mesh.material.opacity=.8*(1-Math.min(1,u));if(u>=1){b.mesh.removeFromParent();b.mesh.material.dispose();blasts.splice(blasts.indexOf(b),1)}}
  blastLight.intensity*=Math.exp(-dt*7)}
 function attach(t){const g=t.actor;if(!g)return;rig.add(g);const slot=t.clingSlot||0;g.position.set((t.lane<0?-1:1)*(1.15+(slot%3)*.22),-2.15,-2.8-(slot%3)*.38);g.rotation.set(0,Math.PI,(t.lane<0?-.12:.12));const u=g.userData;if(u.arms)u.arms.forEach(a=>a.rotation.x=1.65)}
 // The body is left lying on the road, so it stays put while the truck drives on.
 function fall(t,kind){const g=t.actor;if(!g)return;for(const p of t.parts)p.mesh.material=p.material;scene.updateMatrixWorld(true);const holder=new T.Group();holder.rotation.y=-world.rotation.y;world.add(holder);holder.updateMatrixWorld(true);holder.attach(g);fallen.push({actor:g,holder,kind,age:0,startY:g.position.y,z:g.getWorldPosition(pos).z})}
 function update(dt,{aim,phase,clock,elapsed,travel,shot,hitFlash,headFlash=0,targets,obstacles=[]}){
  const from=route.pose(travel);world.rotation.y=-from.h;const c=Math.cos(from.h),n=Math.sin(from.h);world.position.set(-from.x*c+from.z*n,0,-from.x*n-from.z*c);
  const corner=route.cornering(travel),lean=corner?corner.turn*corner.amount:0,look=lookAt(clock),facing=Math.cos(look*Math.PI);
  steer=T.MathUtils.lerp(steer,Math.sin(elapsed*.45)*.5+lean*.6,1-Math.exp(-dt*2));shake=Math.max(0,shake-dt);bounce=Math.max(0,bounce-dt);
  const impact=bounce>0?Math.sin(Math.PI*(1-Math.min(1,bounce/.9))):0;camera.position.set(steer+Math.sin(elapsed*71)*shake*.22,EYE+impact*.85+Math.sin(elapsed*93)*shake*.16,0);
  camera.rotation.y=Math.PI*look-lean*.34*facing;camera.rotation.z=impact*.075+lean*.1*facing;camera.rotation.x=impact*.05;
  rig.rotation.x=impact*.06;rig.position.y=Math.sin(elapsed*12)*.025;rig.rotation.z=Math.sin(elapsed*3)*.012;mount.rotation.y=-(aim.x-320)/320*.16;mount.rotation.x=-(aim.y-180)/180*.09;
  const firing=shot>.08;mount.position.z=-1.25+(firing?.04:0);barrels.forEach((b,i)=>b.position.z=firing&&i===recoilSide?.16:0);flash.intensity=firing?12:0;flashMesh.visible=firing;flashMesh.position.x=recoilSide?.15:-.15;flashMesh.rotation.z=elapsed*40;
  world.updateMatrixWorld(true);
  for(const item of [...fallen]){item.age+=dt;const g=item.actor;g.position.y=Math.max(.12,item.startY-4.5*item.age*item.age);g.rotation.x=-Math.min(1,item.age/.45)*1.4;g.getWorldPosition(pos);if(item.kind==='road'&&!item.hit&&bounce<=0&&item.z<-.8&&pos.z>=-.8&&Math.abs(Math.abs(pos.x-steer)-1.62)<.75){item.hit=true;bounce=.9;bumpCount++;onBounce()}item.z=pos.z;if(item.age>7||pos.z>45){remove({actor:g});item.holder.removeFromParent();fallen.splice(fallen.indexOf(item),1)}}
  updateDebris(dt);city.userData.update?.(elapsed,from);
  for(const target of targets){if(target.state!=='attached'){const sign=target.phase==='rear'?-1:1,side=(target.side||0)*Math.max(0,1-target.progress*3),p=route.place(travel+sign*target.depth,(target.lane*1.35+(target.drift||0)*target.progress)*sign+side,from);target.actor.position.set(p.x,0,p.z);target.actor.rotation.y=p.h+(target.phase==='rear'?0:Math.PI)+(side?Math.sign(side)*-.9:0)}else target.actor.rotation.z=(target.lane<0?-.12:.12)+Math.sin(elapsed*11)*.06;
   const u=target.actor.userData;if(u.legs)u.legs.forEach((part,i)=>part.rotation.x=Math.sin(elapsed*8+target.lane+i*Math.PI)*(target.state==='attached'?.2:.55));if(u.arms)u.arms.forEach((part,i)=>part.rotation.x=(target.state==='attached'?1.65:1.05)+Math.sin(elapsed*8+target.lane+i*Math.PI)*.25)}
  for(const o of obstacles)for(const p of o.parts)p.mesh.material=o.flash>0&&p.mesh===o.hitPart?material('#ffcf8a',true):p.material;
  for(const target of targets){const isFlashing=target.flash>0;if(target.wasFlashing!==isFlashing){for(const p of target.parts)p.mesh.material=isFlashing?material('#fff0c9',true):p.material;target.wasFlashing=isFlashing}}
  for(const o of obstacles)for(const p of o.parts)if(p.mesh.userData.flame)p.mesh.scale.y=1+Math.sin(elapsed*13+p.mesh.position.x*3)*.25;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const cameraRight=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  for(const o of obstacles){o.actor.getWorldPosition(pos);pos.y=o.kind==='wall'?5.6:3;pos.project(camera);o.weakSpots=o.drums.map(m=>{m.getWorldPosition(pos2);sidePoint.copy(pos2);sidePoint.y+=.7;pos2.project(camera);sidePoint.project(camera);return{x:(pos2.x+1)*320,y:(1-pos2.y)*180,r:Math.max(11,Math.abs(sidePoint.y-pos2.y)*180*1.25)}});o.inView=pos.z<1&&phase==='front';o.x=(pos.x+1)*320;o.y=(1-pos.y)*180;o.weakPoint.getWorldPosition(pos).project(camera);o.weakX=(pos.x+1)*320;o.weakY=(1-pos.y)*180}
for(const target of targets){const scale=target.heavy?2.1:1.65;target.actor.getWorldPosition(pos);pos.y+=1.25*scale;sidePoint.copy(pos).addScaledVector(cameraRight,.65*scale);pos.project(camera);sidePoint.project(camera);target.x=(pos.x+1)*320;target.y=(1-pos.y)*180;target.radius=Math.abs(sidePoint.x-pos.x)*320;}
  updateTracers(dt);renderer.render(scene,camera);drawHud(aim,phase,clock,shot,hitFlash,headFlash,travel,obstacles,targets)
 }

 const pos2=new T.Vector3(),NAMES={barricade:'バリケード',wreck:'事故車',wall:'コンテナの壁'};
 // Brackets around every red drum, and one big label over the drum nearest the middle.
 function drawWeakSpots(o,clock){
  const spots=o.weakSpots.filter(s=>s.x>12&&s.x<628&&s.y>70&&s.y<350);if(!spots.length)return;const pulse=.5+.5*Math.sin(clock*7),main=spots.reduce((a,b)=>Math.abs(b.x-320)<Math.abs(a.x-320)?b:a);
  for(const s of spots){const r=s.r+3+pulse*4,c=r*.5;hud.lineWidth=s===main?3.5:2.5;hud.strokeStyle='#ffe94a';hud.beginPath();for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){hud.moveTo(s.x+a*r,s.y+b*(r-c));hud.lineTo(s.x+a*r,s.y+b*r);hud.lineTo(s.x+a*(r-c),s.y+b*r)}hud.stroke()}
  const x=T.MathUtils.clamp(main.x,82,558),tip=main.y-main.r-9-pulse*5,y=Math.max(154,tip-13);
  hud.fillStyle='#d92c1c';hud.fillRect(x-70,y-27,140,30);hud.strokeStyle='#ffe94a';hud.lineWidth=2;hud.strokeRect(x-70,y-27,140,30);hud.fillStyle='#ffe94a';hud.beginPath();hud.moveTo(main.x-11,y+4);hud.lineTo(main.x+11,y+4);hud.lineTo(main.x,y+15);hud.fill();hud.fillStyle='#fff';hud.font='bold 20px sans-serif';hud.fillText('ここを撃て！',x,y-5);
 }
 function drawRoute(phase,travel,obstacles,clock=0){
  const near=obstacles.find(o=>o.inView&&o.distance<50);hud.textAlign='center';
  if(near){const w=236,x=320,y=108;hud.fillStyle='rgba(38,18,16,.88)';hud.fillRect(x-w/2,y-38,w,46);hud.strokeStyle='#ff9f5e';hud.lineWidth=1.5;hud.strokeRect(x-w/2,y-38,w,46);hud.fillStyle='#ffd9a8';hud.font='bold 17px sans-serif';hud.fillText((NAMES[near.kind]||'障害物')+'を壊せ  '+Math.max(0,Math.ceil(near.distance))+'m',x,y-18);hud.fillStyle='#4b2c27';hud.fillRect(x-104,y-9,208,9);hud.fillStyle=near.distance<18?'#ff6a55':'#ffb454';hud.fillRect(x-104,y-9,208*Math.max(0,near.hp/near.maxHp),9);drawWeakSpots(near,clock);if(near.at===OBSTACLES[0].at){hud.fillStyle='rgba(20,31,56,.9)';hud.fillRect(178,322,284,28);hud.fillStyle='#ffd9a8';hud.font='bold 15px sans-serif';hud.fillText('足立レイ「赤いドラム缶を、撃ちます」',320,341)}}
  else if(phase==='front'){const next=route.next(travel);if(next&&next.distance<38&&next.distance>-9){const text=next.turn?(next.turn>0?'右折 ▶':'◀ 左折'):'▲ 直進';const big=!!next.turn;hud.fillStyle=big?'rgba(120,52,18,.88)':'rgba(18,30,40,.82)';hud.fillRect(320-(big?84:58),62,big?168:116,big?38:28);hud.fillStyle='#ffe6bf';hud.font=big?'bold 23px sans-serif':'bold 16px sans-serif';hud.fillText(text,320,big?89:82)}}
  hud.textAlign='start'}
 function drawHud(aim,phase,elapsed,shot,hitFlash,headFlash=0,travel=0,obstacles=[],targets=[]){if(!hud)return;hud.clearRect(0,0,640,360);hud.imageSmoothingEnabled=false;if(arm?.complete&&arm.naturalWidth){const recoil=shot>.08?8:0;hud.save();hud.translate((aim.x-320)*.035,(aim.y-180)*.025);hud.drawImage(arm,145,218+recoil,200,230);hud.save();hud.translate(640,0);hud.scale(-1,1);hud.drawImage(arm,145,218+recoil,200,230);hud.restore();hud.restore()}
  if(headFlash>0){hud.fillStyle='#ffe198';hud.font='bold 20px sans-serif';hud.textAlign='center';hud.fillText(weakHit?'WEAK POINT ×3':'HEADSHOT ×3',aim.x,aim.y+(weakHit?44:-32));hud.textAlign='start'}hud.strokeStyle=hitFlash>0?'#ffad83':'#b5f4dd';hud.lineWidth=2;hud.beginPath();hud.arc(aim.x,aim.y,14,0,Math.PI*2);hud.moveTo(aim.x-22,aim.y);hud.lineTo(aim.x-8,aim.y);hud.moveTo(aim.x+8,aim.y);hud.lineTo(aim.x+22,aim.y);hud.moveTo(aim.x,aim.y-22);hud.lineTo(aim.x,aim.y-8);hud.moveTo(aim.x,aim.y+8);hud.lineTo(aim.x,aim.y+22);hud.stroke();hud.fillStyle='#fff0cc';hud.font='bold 19px sans-serif';hud.fillText(route.cornering(travel)&&phase!=='turn'?'CORNER / 旋回中':phase==='front'?(elapsed>DRIVE.finalStart?'FINAL / 封鎖線を突破しろ':'FRONT / 前方の敵を迎撃'):phase==='turn'?elapsed<DRIVE.rearEnd?'TURNING / 後方へ旋回中':'TURNING / 前方へ旋回中':'REAR / 追撃を振り切れ',18,30);hud.font='15px sans-serif';hud.fillText('マウスで照準・長押しで銃座を連射',18,54);if(phase==='turn'){hud.fillStyle='rgba(25,35,49,.86)';hud.fillRect(147,87,346,42);hud.fillStyle='#ffdfac';hud.font='bold 22px sans-serif';hud.fillText(elapsed<DRIVE.rearEnd?'視点転換 / REAR':'視点転換 / FRONT',211,115);hud.font='15px sans-serif'}hud.fillStyle='#fff0cc';hud.fillText(elapsed<DRIVE.end?'残り '+Math.ceil((DRIVE.end-elapsed)*1.1)*10+' m':'残敵を迎撃',500,30);drawRoute(phase,travel,obstacles,elapsed)
 }
 function hit(aim,targets,obstacles=[]){pointer.set(aim.x/320-1,1-aim.y/180);ray.setFromCamera(pointer,camera);const intersections=ray.intersectObjects([...targets,...obstacles].map(t=>t.actor).filter(Boolean),true);for(const intersection of intersections){let obj=intersection.object;while(obj&&!obj.userData.vehicleTarget)obj=obj.parent;if(obj?.userData.vehicleTarget){const target=obj.userData.vehicleTarget;weakHit=!!target.obstacle;const head=target.actor?.userData.head;let part=intersection.object,isHead=false;while(part&&part!==target.actor){if(part===head||part.userData.weak){isHead=true;break}part=part.parent}return{target,head:isHead,part:intersection.object,point:intersection.point.clone()}}}return null}
 function setStage(index,plan){route=plan;const look=DISTRICT_STYLE[index]||DISTRICT_STYLE[0];scene.background.set(look.fog);scene.fog.color.set(look.fog);scene.fog.near=look.fogNear+6;scene.fog.far=look.fogFar+8;sky.color.set(look.light[0]);sky.groundColor.set(look.light[1]);sun.color.set(look.light[2]);if(city)disposeKit(city);city=buildCity(route,index);world.add(city)}
 return{add,remove,attach,fall,addObstacle,breakObstacle,reset,update,hit,fireTracer,setStage,scene,camera,renderer,get fallenCount(){return fallen.length},get bumpCount(){return bumpCount}};
}
