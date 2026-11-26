import * as T from './vendor/three.module.js';

// Separate 3D scene for the moving vehicle. Combat targets use the same
// articulated zombie factory as the main mission, not flat target sprites.
export function createVehicleView(canvas,{overlay,createActor,rendererFactory,onBounce=()=>{}}={}){
 const renderer=rendererFactory?rendererFactory(canvas):new T.WebGLRenderer({canvas,antialias:true});renderer.setSize(640,360,false);renderer.setPixelRatio?.(typeof devicePixelRatio==='number'?Math.min(devicePixelRatio,2):1);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color('#292439');scene.fog=new T.Fog('#292439',35,145);
 const camera=new T.PerspectiveCamera(72,640/360,.08,180);camera.position.set(0,2.5,0);scene.add(camera);
 scene.add(new T.HemisphereLight(0xa9beff,0x31404d,1.35));const sun=new T.DirectionalLight(0xb6caff,2.1);sun.position.set(-12,25,15);scene.add(sun);
 const colors=new Map();function material(color,basic=false){const k=color+basic;if(!colors.has(k))colors.set(k,basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.88}));return colors.get(k)}
 function box(parent,w,h,d,color,x,y,z,basic=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color,basic));m.position.set(x,y,z);parent.add(m);return m}
 function cylinder(parent,r1,r2,h,color,x,y,z){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,12),material(color));m.position.set(x,y,z);parent.add(m);return m}
 box(scene,180,.2,340,'#74858c',0,-.14,0);
 const segments=[];for(let i=0;i<28;i++){const g=new T.Group();scene.add(g);segments.push(g);box(g,13,.08,10.2,'#4a6474',0,-.035,0);if(i%3===1){const lane=i%2?2:-2;box(g,1.35,1,1.25,'#66534a',lane,.5,0);box(g,1.42,.08,1.32,'#a08a6b',lane,1.02,0);g.userData.obstacleLane=lane}for(const side of [-1,1]){const height=5+(i%4)*1.4,x=side*10;box(g,7,height,8,i%3===0?'#3c3c46':'#34343e',x,height/2,0);box(g,7.2,.2,8.2,'#57545c',x,height,0);for(let n=0;n<3;n++){const z=(n-1)*2;box(g,.08,1.25,.9,(i+n)%4?'#202c35':'#a17f68',side*6.46,2,z);box(g,.1,.1,1.1,'#81918e',side*6.43,1.32,z)}if(i%3===0){box(g,.18,.32,4,'#b08b70',side*6.35,3.3,0);const crack=box(g,.05,.9,.08,'#1b2330',side*6.38,2.4,.2);crack.rotation.x=.3}const pole=cylinder(g,.07,.09,3.8,'#42596c',side*5.8,1.9,3);box(g,.45,.2,.35,'#ffe0a0',side*5.8,3.8,3,true)}box(g,.18,.03,2.4,'#c0b9a7',0,.04,0)}
 const rig=new T.Group();camera.add(rig);
 // Fixed vehicle roof and guard rails, seen from the gunner position.
 box(rig,3.5,.25,2.3,'#596a72',0,-1.3,-1.25);box(rig,3.5,.1,.3,'#bd8f5b',0,-1.15,-2.28);for(const side of [-1,1]){box(rig,.22,.65,2.3,'#384b56',side*1.55,-.97,-1.25);box(rig,.28,.12,2.4,'#819092',side*1.55,-.57,-1.25);box(rig,.32,.26,.4,'#cc925d',side*1.35,-.95,-.5)}
 const mount=new T.Group();rig.add(mount);mount.position.set(0,-.64,-1.25);cylinder(mount,.3,.42,.48,'#344753',0,-.38,-.05);box(mount,.76,.45,.85,'#334956',0,0,-.35);box(mount,.53,.27,.045,'#819199',0,.01,.095);box(mount,.43,.18,.052,'#263a48',0,.01,.12);for(let j=0;j<3;j++)box(mount,.3,.022,.06,'#e8a45e',0,-.045+j*.052,.15,true);box(mount,.65,.32,1.5,'#657b84',0,.05,-1.05);box(mount,.7,.08,.52,'#c69760',0,.24,-.55);box(mount,.34,.18,.3,'#243846',0,.34,-.52);for(const side of [-1,1]){box(mount,.13,.42,.15,'#293944',side*.3,.02,.08);box(mount,.19,.12,.28,'#a0ada9',side*.3,-.15,.13);for(let j=0;j<3;j++)box(mount,.045,.08,.16,'#253946',side*.34,.09,-.45-j*.28)}
 const barrel=cylinder(mount,.19,.21,1.5,'#384c5a',0,.1,-1.9);barrel.rotation.x=Math.PI/2;box(mount,.35,.11,.17,'#d6aa70',0,.2,-1.45);
 const flash=new T.PointLight('#ffd085',0,8,2);flash.position.set(0,.2,-2.4);mount.add(flash);const flashMesh=box(mount,.38,.38,.12,'#ffd994',0,.1,-2.5,true);flashMesh.visible=false;
 const arm=typeof Image==='undefined'?null:new Image();if(arm)arm.src=new URL('./rei-firstperson-arm-v1.webp',import.meta.url).href;
 const hud=overlay?.getContext('2d');if(overlay){overlay.width=640;overlay.height=360}const ray=new T.Raycaster(),pointer=new T.Vector2();const pos=new T.Vector3(),sidePoint=new T.Vector3();let activeActors=[],fallen=[],travel=0,bounce=0,bumpCount=0,steer=0;
 const tracerCore=new T.CylinderGeometry(.065,.018,1,8,1,true);
 const tracerGlow=new T.CylinderGeometry(.105,.035,1,8,1,true);
 const tracerTip=new T.SphereGeometry(.072,8,6);
 const coreLight=new T.MeshBasicMaterial({color:'#fff3c1',transparent:true,opacity:.82,depthWrite:false});
 const glowLight=new T.MeshBasicMaterial({color:'#ffae58',transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending});
 const tipLight=new T.MeshBasicMaterial({color:'#fff7df'});
 const tracerUp=new T.Vector3(0,1,0),tracers=[];
 function fireTracer(aim,impact){
  const start=mount.localToWorld(new T.Vector3(0,.10,-2.65));
  pointer.set(aim.x/320-1,1-aim.y/180);
  ray.setFromCamera(pointer,camera);
  const end=impact?.clone()||ray.ray.at(55,new T.Vector3());
  const distance=start.distanceTo(end);
  if(distance<.08)return;
  const group=new T.Group();
  group.name='vehicle-tracer';
  const core=new T.Mesh(tracerCore,coreLight),glow=new T.Mesh(tracerGlow,glowLight),tip=new T.Mesh(tracerTip,tipLight);
  group.add(core,glow,tip);group.position.copy(start);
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
   const length=Math.min(2.5,tracer.distance*progress);
   tracer.core.scale.y=tracer.glow.scale.y=length;
   tracer.core.position.y=tracer.glow.position.y=-length/2;
  }
 }
 function makeZombie(heavy){if(createActor)return createActor(heavy);const g=new T.Group();box(g,.62,.7,.36,heavy?'#7893ae':'#c9a1c4',0,1.16,0);const head=new T.Group();head.position.set(0,1.82,0);g.add(head);box(head,.56,.54,.49,heavy?'#b4a2d5':'#b3ce91',0,0,0);g.userData.head=head;for(const side of [-1,1]){box(g,.09,.09,.04,'#334151',side*.15,1.84,-.26);box(g,.23,.62,.25,'#536577',side*.18,.47,0);box(g,.19,.5,.23,'#b3ce91',side*.42,1.25,0)}return g}
 function add(t){const g=makeZombie(t.heavy);g.scale.setScalar(t.heavy?2.1:1.65);g.rotation.y=Math.PI;g.userData.vehicleTarget=t;t.parts=[];g.traverse(m=>{if(m.isMesh)t.parts.push({mesh:m,material:m.material})});scene.add(g);t.actor=g;activeActors.push(g)}
 function remove(t){const g=t.actor;if(!g)return;g.removeFromParent();activeActors=activeActors.filter(x=>x!==g);g.traverse(m=>{if(m.geometry)m.geometry.dispose()});t.actor=null}
 function reset(){for(const tracer of tracers)scene.remove(tracer.group);tracers.length=0;for(const g of [...activeActors])remove({actor:g});activeActors=[];fallen=[];travel=0;bounce=0;bumpCount=0;steer=0;camera.position.x=0;camera.rotation.set(0,0,0);camera.position.y=2.5}
 function attach(t){const g=t.actor;if(!g)return;rig.add(g);const slot=t.clingSlot||0;g.position.set((t.lane<0?-1:1)*(1.15+(slot%3)*.22),-2.15,-2.8-(slot%3)*.38);g.rotation.set(0,Math.PI,(t.lane<0?-.12:.12));const u=g.userData;if(u.arms)u.arms.forEach(a=>a.rotation.x=1.65)}
 function fall(t,kind){const g=t.actor;if(!g)return;for(const p of t.parts)p.mesh.material=p.material;scene.updateMatrixWorld(true);scene.attach(g);fallen.push({actor:g,kind,age:0,startY:g.position.y,hit:false})}
 function update(dt,aim,phase,elapsed,shot,hitFlash,targets,headFlash=0){
  travel+=dt*11;const bend=(z)=>{let x=0;for(const [when,dir] of [[8.5,1],[26.5,-1]]){const origin=(when-elapsed)*11;const u=T.MathUtils.clamp((-z-origin+18)/36,0,1);x+=dir*18*u*u*(3-2*u)}return x};const origin=bend(0);let nearest=null;for(let i=0;i<segments.length;i++){const g=segments[i],z=-((((i*10-travel)%280)+280)%280)+140;g.position.set(bend(z)-origin,0,z);g.rotation.y=-Math.atan2(bend(z-1)-bend(z+1),2);if(g.userData.obstacleLane&&z< -4&&z> -28&&(!nearest||z>nearest.z))nearest={z,lane:g.userData.obstacleLane}}const desired=nearest?-Math.sign(nearest.lane)*2.15:Math.sin(elapsed*.45)*1.15;steer=T.MathUtils.lerp(steer,desired,1-Math.exp(-dt*2));camera.position.x=steer;
  const turn=T.MathUtils.clamp((elapsed-16)/2,0,1),smooth=turn*turn*(3-2*turn),cornerAt=elapsed>=25&&elapsed<28?25:elapsed>=7&&elapsed<10?7:-1,corner=cornerAt<0?0:Math.sin(Math.PI*(elapsed-cornerAt)/3);camera.rotation.y=Math.PI*smooth-Math.atan2(bend(-1)-bend(1),2);
  bounce=Math.max(0,bounce-dt);camera.position.y=2.5+(bounce>0?Math.sin(Math.PI*(1-bounce/.9))*.85:0);
  const impact=bounce>0?Math.sin(Math.PI*(1-bounce/.9)):0;camera.rotation.z=impact*.075+corner*.08+(desired-steer)*.025;camera.rotation.x=impact*.12;rig.rotation.x=impact*.16;rig.position.y=Math.sin(elapsed*12)*.025;rig.rotation.z=Math.sin(elapsed*3)*.012;mount.rotation.y=-(aim.x-320)/320*.16;mount.rotation.x=-(aim.y-180)/180*.09;mount.position.z=-1.25+(shot>.08?.1:0);flash.intensity=shot>.08?12:0;flashMesh.visible=shot>.08;
  for(const item of [...fallen]){item.age+=dt;const g=item.actor;g.position.y=Math.max(.12,item.startY-4.5*item.age*item.age);g.rotation.x=-Math.min(1,item.age/.45)*1.4;if(item.kind==='road'){const previous=g.position.z;g.position.z+=dt*11;if(!item.hit&&previous<-.8&&g.position.z>=-.8&&Math.abs(Math.abs(g.position.x)-1.62)<.75){item.hit=true;bounce=.9;bumpCount++;onBounce()}}else g.position.z+=dt*7;if((item.kind==='road'&&g.position.z>4)||(item.kind!=='road'&&item.age>2)){remove({actor:g});fallen.splice(fallen.indexOf(item),1)}}
  for(const target of targets){const depth=48-target.progress*42;if(target.state!=='attached'){const sign=target.phase==='rear'?-1:1;target.actor.position.set((target.lane*1.35+(target.drift||0)*target.progress)*sign+bend(-depth*sign)-origin,0,-depth*sign);target.actor.rotation.y=target.phase==='rear'?0:Math.PI}else{target.actor.rotation.z=(target.lane<0?-.12:.12)+Math.sin(elapsed*11)*.06}
   const isFlashing=target.flash>0;if(target.wasFlashing!==isFlashing){for(const p of target.parts)p.mesh.material=isFlashing?material('#fff0c9',true):p.material;target.wasFlashing=isFlashing}const u=target.actor.userData;if(u.legs)u.legs.forEach((part,i)=>part.rotation.x=Math.sin(elapsed*8+target.lane+i*Math.PI)*(target.state==='attached'?.2:.55));if(u.arms)u.arms.forEach((part,i)=>part.rotation.x=(target.state==='attached'?1.65:1.05)+Math.sin(elapsed*8+target.lane+i*Math.PI)*.25)}
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const cameraRight=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);for(const target of targets){const scale=target.heavy?2.1:1.65;target.actor.getWorldPosition(pos);pos.y+=1.25*scale;sidePoint.copy(pos).addScaledVector(cameraRight,.65*scale);pos.project(camera);sidePoint.project(camera);target.x=(pos.x+1)*320;target.y=(1-pos.y)*180;target.radius=Math.abs(sidePoint.x-pos.x)*320;}
  updateTracers(dt);renderer.render(scene,camera);drawHud(aim,phase,elapsed,shot,hitFlash,headFlash)
 }

 function drawHud(aim,phase,elapsed,shot,hitFlash,headFlash=0){if(!hud)return;hud.clearRect(0,0,640,360);hud.imageSmoothingEnabled=false;if(arm?.complete&&arm.naturalWidth){const recoil=shot>.08?8:0;hud.save();hud.translate((aim.x-320)*.035,(aim.y-180)*.025);hud.drawImage(arm,145,218+recoil,200,230);hud.save();hud.translate(640,0);hud.scale(-1,1);hud.drawImage(arm,145,218+recoil,200,230);hud.restore();hud.restore()}
  if(headFlash>0){hud.fillStyle='#ffe198';hud.font='bold 20px sans-serif';hud.textAlign='center';hud.fillText('HEADSHOT ×3',aim.x,aim.y-32);hud.textAlign='start'}hud.strokeStyle=hitFlash>0?'#ffad83':'#b5f4dd';hud.lineWidth=2;hud.beginPath();hud.arc(aim.x,aim.y,14,0,Math.PI*2);hud.moveTo(aim.x-22,aim.y);hud.lineTo(aim.x-8,aim.y);hud.moveTo(aim.x+8,aim.y);hud.lineTo(aim.x+22,aim.y);hud.moveTo(aim.x,aim.y-22);hud.lineTo(aim.x,aim.y-8);hud.moveTo(aim.x,aim.y+8);hud.lineTo(aim.x,aim.y+22);hud.stroke();hud.fillStyle='#fff0cc';hud.font='bold 19px sans-serif';hud.fillText(((elapsed>=7&&elapsed<10)||(elapsed>=25&&elapsed<28))?'CORNER / 旋回中':phase==='front'?'FRONT / 前方の敵を迎撃':phase==='turn'?'TURNING / 後方へ旋回中':'REAR / 追撃を振り切れ',18,30);hud.font='15px sans-serif';hud.fillText('マウスで照準・長押しで銃座を連射',18,54);if(phase==='turn'){hud.fillStyle='rgba(25,35,49,.86)';hud.fillRect(147,87,346,42);hud.fillStyle='#ffdfac';hud.font='bold 22px sans-serif';hud.fillText('視点転換 / REAR',211,115);hud.font='15px sans-serif'}hud.fillStyle='#fff0cc';hud.fillText(elapsed<40?'残り '+Math.ceil(40-elapsed)+' 秒':'残敵を迎撃',500,30)
 }
 function hit(aim,targets){pointer.set(aim.x/320-1,1-aim.y/180);ray.setFromCamera(pointer,camera);const intersections=ray.intersectObjects(targets.map(t=>t.actor).filter(Boolean),true);for(const intersection of intersections){let obj=intersection.object;while(obj&&!obj.userData.vehicleTarget)obj=obj.parent;if(obj?.userData.vehicleTarget){const target=obj.userData.vehicleTarget,head=target.actor?.userData.head;let part=intersection.object,isHead=false;while(part&&part!==target.actor){if(part===head){isHead=true;break}part=part.parent}return{target,head:isHead,point:intersection.point.clone()}}}return null}
 function setStage(index){const color=['#292439','#192b38','#32232a'][index]||'#292439';scene.background.set(color);scene.fog.color.set(color)}
 return{add,remove,attach,fall,reset,update,hit,fireTracer,setStage,scene,camera,renderer,get fallenCount(){return fallen.length},get bumpCount(){return bumpCount}};
}
