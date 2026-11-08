import {T,scene,camera,renderer,obstacles,worldBlockers,box,ball,cyl,mat} from './world.js';
import {createNavigator} from './navigation.js';
import {createPortrait} from './portrait-simple.js';
import {createAudio} from './audio.js';
import {createMeleeView,chooseMelee,MELEE_DURATION} from './melee-view.js';

const $=id=>document.getElementById(id),nav=createNavigator(obstacles),portrait=createPortrait($('reiPortrait'),$('portraitState')),audio=createAudio($('sound'));
const meleeView=createMeleeView(camera);scene.add(camera);
let meleeWeapon=null;
const player={position:new T.Vector3(0,0,17)},ray=new T.Raycaster(),clock=new T.Clock(),up=new T.Vector3(0,1,0);
const radio=new T.Vector3(0,0,12),exitPoint=new T.Vector3(0,0,21);
let state='intro',stage='search',enemies=[],survivors=[],effects=[],pickups=[],keys={},mouseDown=false,dragLook=false,pointerFallback=false;
let yaw=0,pitch=0,hp=100,ammo=18,kills=0,headshots=0,rescued=0,elapsed=0,missionTime=0,hold=0,extractHold=0;
let shotTimer=0,reloadTimer=0,meleeTimer=0,meleeAnim=0,hurtTimer=0,groundY=0,vertical=0,hitTimer=0,hitStop=0,recoil=0,shake=0;
let waveTimer=18,toastTimer=0,interactProgress=0,isMoving=false,isRunning=false,portraitEvent='',portraitEventTimer=0,turn=0,reducedMotion=false,hudTimer=0;
const ENEMY_TYPES={walker:{hp:2,speed:1.2,damage:12,windup:.85,color:'#b3ce91',shirt:'#c9a1c4',label:'WALKER'},runner:{hp:1.5,speed:2.35,damage:9,windup:.65,color:'#9bd2bd',shirt:'#eca26c',label:'RUNNER'},heavy:{hp:5,speed:.9,damage:20,windup:1.1,color:'#b4a2d5',shirt:'#7893ae',label:'HEAVY'}};

function body(color,shirt,civilian=false){
 const g=new T.Group();box(g,.62,.7,.36,shirt,0,1.16,0);box(g,.6,.16,.4,'#495a70',0,.78,0);box(g,.56,.54,.49,color,0,1.82,0);
 for(const side of [-1,1]){ball(g,.065,'#334151',side*.15,1.84,-.253,1,1,.3);if(!civilian)box(g,.09,.06,.03,'#fff5df',side*.15,1.81,-.27)}
 box(g,.13,.025,.025,'#53645d',0,1.64,-.26);const legs=[],arms=[];
 for(const side of [-1,1]){const leg=new T.Group();leg.position.set(side*.18,.78,0);g.add(leg);box(leg,.23,.62,.25,'#536577',0,-.31,0);box(leg,.26,.14,.36,'#354b62',0,-.71,-.04);legs.push(leg);const arm=new T.Group();arm.position.set(side*.42,1.42,0);g.add(arm);box(arm,.19,.5,.23,color,0,-.3,0);arms.push(arm);arm.rotation.x=civilian?0:-1.15}
 if(civilian){box(g,.62,.15,.53,'#63544c',0,2.08,0);box(g,.19,.16,.03,'#bfffe2',.15,1.31,-.2)}else box(g,.18,.12,.4,'#719b82',-.12,2.14,.01);
 g.userData={legs,arms};scene.add(g);return g;
}
function ring(pos,color,radius){const m=new T.Mesh(new T.RingGeometry(radius-.045,radius,48),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.copy(pos);m.position.y=.04;scene.add(m);return m}
const radioRing=ring(radio,'#7edbcf',3.9),exitRing=ring(exitPoint,'#ffc16d',3.4);
const antenna=new T.Group();scene.add(antenna);box(antenna,.8,.7,.6,'#608f9d',2.1,.4,12);cyl(antenna,.035,.04,2.3,'#c0d8de',2.1,1.6,12);ball(antenna,.09,'#ffe6a2',2.1,2.85,12);
const exitLight=new T.PointLight('#a4eccc',8,9,1.3);exitLight.position.set(0,3,21);scene.add(exitLight);
const scanLight=new T.PointLight('#9ddfd7',5,8,1.3);scene.add(scanLight);

function notify(text,duration=2.5){$('toast').textContent=text;$('toast').style.opacity=1;toastTimer=duration}
function eventPortrait(kind){portraitEvent=kind;portraitEventTimer=1.3}
function disposeObject(g){scene.remove(g);g.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.userData.ownMaterial)m.material.dispose()})}
function clearEffects(){for(const e of effects)disposeObject(e.m);effects=[]}
function burst(pos,color,count=10){for(let i=0;i<count;i++){const m=box(scene,.075,.075,.075,i%3?'#'+color: '#fff1ac',pos.x,pos.y,pos.z);m.castShadow=false;effects.push({m,life:.4+Math.random()*.4,maxLife:.8,v:new T.Vector3((Math.random()-.5)*4,Math.random()*3+1,(Math.random()-.5)*4)})}}
function flashText(text,head=false){$('hit').textContent=head?'✦':'×';$('hit').style.color=head?'#ffe19a':'#b8ffdf';$('hit').style.display='block';$('damageNumber').textContent=text;$('damageNumber').style.opacity=1;hitTimer=.28}
function setCamera(){
 const bob=isMoving&&!reducedMotion&&groundY===0?Math.sin(elapsed*(isRunning?14:10))*.012:0;
 camera.position.copy(player.position);camera.position.y=1.68+groundY+bob;
 const jitter=!reducedMotion?shake:0;camera.rotation.set(-pitch+recoil+(Math.random()-.5)*jitter,yaw+(Math.random()-.5)*jitter*.5,0,'YXZ');
 camera.fov=T.MathUtils.lerp(camera.fov,isRunning&&!reducedMotion?77:72,.12);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function spawnEnemy(x,z,type='walker'){
 const spec=ENEMY_TYPES[type],g=body(spec.color,spec.shirt);g.position.set(x,0,z);nav.resolve(g.position,.55);
 if(type==='runner')box(g,.66,.13,.4,'#ffca7d',0,1.51,0);if(type==='heavy'){g.scale.set(1.15,1.12,1.15);box(g,.79,.19,.48,'#536780',0,1.38,0)}
 const e={g,type,...spec,maxHp:spec.hp,stun:0,windupLeft:0,cooldown:1,attackTarget:null,path:[],repath:0,phase:Math.random()*6};
 e.warning=ring(g.position,'#ffad6d',1.12);e.warning.visible=false;e.warning.userData.ownMaterial=true;
 enemies.push(e);return e;
}
function spawnGroup(count){for(let i=0;i<count&&enemies.length<12;i++){const a=Math.random()*Math.PI*2;let x=Math.cos(a)*21,z=Math.sin(a)*21;if(Math.hypot(x-player.position.x,z-player.position.z)<9){x=-x;z=-z}spawnEnemy(x,z,missionTime>45&&i%3===0?'heavy':i%2?'runner':'walker')}}
function spawnSurvivors(){for(const [i,x,z] of [[0,-11,-13],[1,11,-13]]){const g=body('#ffe2bd',i?'#a6c9dd':'#e4c393',true);g.position.set(x,0,z);const marker=ring(g.position,'#b7f7dc',1.15);survivors.push({g,hp:100,rescued:false,arrived:false,path:[],repath:0,marker,name:i?'ユイ':'ハル',hurt:0,phase:i})}}
function spawnPickups(){for(const [x,z] of [[-4,1],[15,4],[-14,-4]]){const g=new T.Group();scene.add(g);box(g,.5,.38,.32,'#e8efe8',0,.3,0);box(g,.3,.09,.035,'#79cbb4',0,.3,-.18);box(g,.09,.27,.035,'#79cbb4',0,.3,-.18);g.position.set(x,0,z);pickups.push(g)}}
function begin(){
 for(const e of enemies){disposeObject(e.g);disposeObject(e.warning)}for(const s of survivors){disposeObject(s.g);disposeObject(s.marker)}for(const p of pickups)disposeObject(p);clearEffects();
 enemies=[];survivors=[];pickups=[];keys={};hp=100;ammo=18;kills=0;headshots=0;rescued=0;missionTime=0;hold=0;extractHold=0;interactProgress=0;
 shotTimer=0;reloadTimer=0;meleeTimer=0;meleeAnim=0;hurtTimer=0;hitStop=0;groundY=0;vertical=0;recoil=0;shake=0;hitTimer=0;portraitEventTimer=0;waveTimer=18;mouseDown=false;dragLook=false;yaw=0;pitch=0;
 meleeView.reset();meleeWeapon=null;state='playing';stage='search';player.position.set(0,0,17);$('intro').hidden=true;$('pause').hidden=true;$('end').hidden=true;$('crosshair').style.display='block';$('interactPrompt').hidden=true;
 spawnSurvivors();spawnPickups();for(const [x,z,type] of [[-6,-6,'walker'],[5,-7,'walker'],[-15,-17,'walker'],[15,-17,'walker'],[-18,4,'runner'],[18,3,'walker']])spawnEnemy(x,z,type);
 audio.unlock();setCamera();notify('F長押しで生存者を救助。まずは2人の反応地点へ。',4);updateHUD();lock();
}
function lock(){if(pointerFallback)return;try{const p=renderer.domElement.requestPointerLock?.();if(!p&& !renderer.domElement.requestPointerLock){pointerFallback=true;return}p?.catch(()=>{pointerFallback=true;notify('左ドラッグで視点操作 / Eで近接 / Fで救助',4)})}catch{pointerFallback=true}}
function pause(){if(state!=='playing')return;state='paused';mouseDown=false;dragLook=false;keys={};$('pause').hidden=false;$('crosshair').style.display='none';document.exitPointerLock?.();updateHUD()}
function finish(win,reason=''){
 meleeView.reset();state=win?'won':'lost';mouseDown=false;dragLook=false;keys={};$('end').hidden=false;$('pause').hidden=true;$('crosshair').style.display='none';$('interactPrompt').hidden=true;
 $('endtag').textContent=win?'HUMANITY RESCUE / COMPLETE':'MISSION / FAILED';$('endtitle').textContent=win?'2人の未来を、救いました。':'もう一度、救いに行きます。';
 const time=`${Math.floor(missionTime/60)}分${Math.floor(missionTime%60)}秒`;$('endtext').textContent=win?`救助 2/2 · 討伐 ${kills} · HEADSHOT ${headshots} · ${time}。人類救済作戦、完了。`:`${reason} 討伐 ${kills} · 救助 ${rescued}/2。`;
 audio.play(win?'win':'lose');document.exitPointerLock?.();updateHUD();
}
function hurtPlayer(amount,source){if(hurtTimer>0||state!=='playing')return;hp=Math.max(0,hp-amount);hurtTimer=.65;shake=.035;$('damage').style.opacity=.65;audio.play('hurt');notify(source||'接触を検出。距離を取ってください。');if(hp<=0)finish(false,'機体のHPがなくなりました。');updateHUD()}
function reload(){if(state!=='playing'||reloadTimer>0||ammo===18)return;reloadTimer=1.35;audio.play('reload');notify('エネルギー充填中。近接攻撃は使用できます。');updateHUD()}
function damageEnemy(e,amount,dir,head=false){
 if(!enemies.includes(e))return;e.hp-=amount;e.stun=.28;e.windupLeft=0;e.warning.visible=false;audio.play(head?'head':'hit');hitStop=.035;shake=reducedMotion?0:.009;flashText(head?`${amount} / HEADSHOT`:`${amount} / HIT`,head);burst(e.g.position.clone().add(new T.Vector3(0,head?1.9:1.2,0)),head?'ffda91':'9eead4',head?14:8);
 if(head){headshots++;eventPortrait('headshot')}const knocked=e.g.position.clone().addScaledVector(dir,.3);nav.resolve(knocked,.48);e.g.position.copy(knocked);
 if(e.hp<=0){burst(e.g.position.clone().add(new T.Vector3(0,1,0)),'b5d9cc',16);disposeObject(e.g);disposeObject(e.warning);enemies.splice(enemies.indexOf(e),1);kills++;audio.play('kill')}updateHUD();
}
function shoot(){
 if(state!=='playing'||shotTimer>0||reloadTimer>0||meleeAnim>0)return;if(ammo<=0){reload();return}setCamera();ammo--;shotTimer=.17;recoil=.028;audio.play('shot');ray.setFromCamera(new T.Vector2(0,0),camera);
 const origin=ray.ray.origin,dir=ray.ray.direction,out=new T.Vector3();let nearest=65,victim=null,isHead=false;
 for(const e of enemies){const p=e.g.position,k=e.g.scale.y,bodyBox=new T.Box3(p.clone().add(new T.Vector3(-.43,.1,-.34)),p.clone().add(new T.Vector3(.43,1.55,.34).multiplyScalar(k)));if(ray.ray.intersectBox(bodyBox,out)){const d=origin.distanceTo(out);if(d<nearest){nearest=d;victim=e;isHead=false}}if(ray.ray.intersectSphere(new T.Sphere(p.clone().add(new T.Vector3(0,1.84*k,0)),.34*k),out)){const d=origin.distanceTo(out);if(d<nearest){nearest=d;victim=e;isHead=true}}}
 const cover=ray.intersectObjects(worldBlockers);if(cover.length&&cover[0].distance<nearest){nearest=cover[0].distance;victim=null}const end=origin.clone().addScaledVector(dir,nearest),start=origin.clone().addScaledVector(dir,.35).add(new T.Vector3(.08,-.07,0));
 const line=new T.Line(new T.BufferGeometry().setFromPoints([start,end]),new T.LineBasicMaterial({color:'#fff0a1',transparent:true,opacity:.9}));line.userData.ownMaterial=true;scene.add(line);effects.push({m:line,life:.06,maxLife:.06});if(victim)damageEnemy(victim,isHead?3:1,dir,isHead);else if(nearest<65)burst(end,'b3c8d3',4);updateHUD();
}
function melee(){
 if(state!=='playing'||meleeTimer>0)return;meleeTimer=.75;meleeAnim=MELEE_DURATION;mouseDown=false;meleeWeapon=chooseMelee();meleeView.start(meleeWeapon);audio.play(meleeWeapon.sound);const forward=new T.Vector3(0,0,-1).applyAxisAngle(up,yaw),origin=player.position.clone().add(new T.Vector3(0,1.1,0));
 for(const e of [...enemies]){const d=e.g.position.clone().sub(player.position);d.y=0;const distance=d.length();if(distance>2.6)continue;d.normalize();if(distance>.2&&d.dot(forward)<.15)continue;const sight=new T.Raycaster(origin,d,0,Math.max(0,distance-.4));if(!sight.intersectObjects(worldBlockers).length)damageEnemy(e,2,d)}updateHUD();
}
function moveEntity(e,target,speed,dt,stop=1){
 const pos=e.g.position,distance=Math.hypot(target.x-pos.x,target.z-pos.z);if(distance<=stop)return false;e.repath-=dt;if(e.repath<=0||!e.path.length){e.path=nav.findPath(pos,target);e.repath=.65+e.phase*.025}
 while(e.path.length&&Math.hypot(e.path[0].x-pos.x,e.path[0].z-pos.z)<.25)e.path.shift();if(!e.path.length)return false;const next=e.path[0],dx=next.x-pos.x,dz=next.z-pos.z,len=Math.hypot(dx,dz);const step=Math.min(speed*dt,len);pos.x+=dx/len*step;pos.z+=dz/len*step;nav.resolve(pos,.46);e.g.rotation.y=Math.atan2(-dx,-dz);return true;
}
function enemyTarget(e){let target={position:player.position,kind:'player'};let best=e.g.position.distanceTo(player.position);for(const s of survivors){if(!s.rescued)continue;const d=e.g.position.distanceTo(s.g.position)+1;if(d<best){best=d;target={position:s.g.position,kind:'survivor',s}}}return target}
function updateEnemies(dt){
 for(const e of enemies){if(state!=='playing')break;e.cooldown=Math.max(0,e.cooldown-dt);e.stun=Math.max(0,e.stun-dt);e.warning.position.set(e.g.position.x,.05,e.g.position.z);if(e.stun>0){e.g.rotation.z=Math.sin(elapsed*25)*.06;continue}e.g.rotation.z=0;
 if(e.windupLeft>0){e.windupLeft-=dt;e.warning.visible=true;const pulse=.75+Math.sin(elapsed*22)*.2;e.warning.scale.setScalar(pulse);e.g.userData.arms.forEach(a=>a.rotation.x=-1.4-e.windupLeft*.3);
 if(e.windupLeft<=0){e.warning.visible=false;e.cooldown=1.3;const t=e.attackTarget;if(t&&Math.hypot(t.position.x-e.g.position.x,t.position.z-e.g.position.z)<1.8&&nav.lineClear(e.g.position,t.position)){
 if(t.kind==='player')hurtPlayer(e.damage,'攻撃を受けました。オレンジの予告中に離れてください。');else{t.s.hp=Math.max(0,t.s.hp-e.damage);t.s.hurt=.6;audio.play('hurt');notify(`${t.s.name}さんが襲われています。`);if(t.s.hp===0)finish(false,`${t.s.name}さんを守れませんでした。`)}}
 }continue;}
 const t=enemyTarget(e),dist=Math.hypot(t.position.x-e.g.position.x,t.position.z-e.g.position.z);if(dist<1.65&&e.cooldown===0&&nav.lineClear(e.g.position,t.position)){e.windupLeft=e.windup;e.attackTarget=t;e.warning.visible=true;audio.play('warning');continue}
 const moved=moveEntity(e,t.position,e.speed,dt,1.2);for(let i=0;i<2;i++)e.g.userData.legs[i].rotation.x=moved?Math.sin(elapsed*7+i*Math.PI+e.phase)*.45:0;
 // Keep the crowd separated so a single overlapping stack cannot hit at once.
 for(const other of enemies){if(other===e)continue;const dx=e.g.position.x-other.g.position.x,dz=e.g.position.z-other.g.position.z,d=Math.hypot(dx,dz);if(d>.01&&d<.8){e.g.position.x+=dx/d*dt*.4;e.g.position.z+=dz/d*dt*.4}}nav.resolve(e.g.position,.46);
 if(state!=='playing')break;
 }
}
function rescueTarget(){return survivors.find(s=>!s.rescued&&Math.hypot(s.g.position.x-player.position.x,s.g.position.z-player.position.z)<2.5&&nav.lineClear(player.position,s.g.position))}
function updateSurvivors(dt){
 const target=rescueTarget();$('interactPrompt').hidden=!target||state!=='playing';if(target){$('interactText').textContent=`F 長押し / ${target.name}さんを救助`;if(keys.KeyF){interactProgress+=dt;if(interactProgress>=1.1){target.rescued=true;rescued++;interactProgress=0;eventPortrait('rescue');audio.play('ready');notify(`${target.name}さんを救助。近くを歩くとついてきます。`,3);if(rescued===2){stage='escort';notify('2人を救助。通信地点「01」まで護衛してください。',4)}}}else interactProgress=0}else interactProgress=0;
 $('interactBar').style.width=(interactProgress/1.1*100)+'%';
 for(const s of survivors){s.hurt=Math.max(0,s.hurt-dt);s.marker.position.set(s.g.position.x,.05,s.g.position.z);s.marker.material.opacity=s.rescued?.35:.8;let moved=false;
 if(s.rescued){const distance=s.g.position.distanceTo(player.position);if(distance<15){let targetPos=player.position;if(stage==='defend'||stage==='extract'){const offset=new T.Vector3(s.phase?1.5:-1.5,0,0);targetPos=(stage==='extract'?exitPoint:radio).clone().add(offset);if(player.position.distanceTo(targetPos)>11)targetPos=player.position}moved=moveEntity(s,targetPos,3.25,dt,stage==='search'||stage==='escort'?2.2:.75)}}
 for(let i=0;i<2;i++)s.g.userData.legs[i].rotation.x=moved?Math.sin(elapsed*9+i*Math.PI)*.4:0;s.g.rotation.z=s.hurt>0?Math.sin(elapsed*35)*.08:0;
 }
}
function updateMission(dt){
 if(stage==='escort'&&player.position.distanceTo(radio)<4.5&&survivors.every(s=>s.rescued&&s.g.position.distanceTo(radio)<6)){stage='defend';hold=0;waveTimer=5;spawnGroup(3);notify('通信を開始。2人を守り、18秒間この地点を維持してください。',4)}
 if(stage==='defend'){const ready=player.position.distanceTo(radio)<4.5&&survivors.every(s=>s.g.position.distanceTo(radio)<6);if(ready)hold=Math.min(18,hold+dt);if(hold>=18){stage='extract';waveTimer=4;eventPortrait('rescue');audio.play('ready');notify('救援が到着。2人と一緒に脱出地点「02」へ。',4)}}
 if(stage==='extract'){const ready=player.position.distanceTo(exitPoint)<3.4&&survivors.every(s=>s.g.position.distanceTo(exitPoint)<5);extractHold=ready?extractHold+dt:0;if(extractHold>=3){finish(true);return}}
 waveTimer-=dt;if(waveTimer<=0){spawnGroup(stage==='defend'?3:2);waveTimer=stage==='defend'?7:20}
 radioRing.visible=stage==='escort'||stage==='defend';exitRing.visible=stage==='extract';exitLight.intensity=stage==='extract'?16:3;
}
function getGoal(){if(stage==='search'){const waiting=survivors.filter(s=>!s.rescued);waiting.sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position));return{pos:waiting[0]?.g.position||new T.Vector3(-11,0,-13),title:'生存者を救助',tag:'RESCUE',index:'◇'}}if(stage==='escort'||stage==='defend')return{pos:radio,title:stage==='defend'?'通信地点を防衛':'通信地点へ護衛',tag:'RADIO 01',index:'01'};return{pos:exitPoint,title:'2人と一緒に脱出',tag:'EXIT 02',index:'02'}}
function updateHUD(){
 const goal=getGoal(),distance=Math.round(player.position.distanceTo(goal.pos)),relative=T.MathUtils.euclideanModulo(Math.atan2(-(goal.pos.x-player.position.x),-(goal.pos.z-player.position.z))-yaw+Math.PI,Math.PI*2)-Math.PI;
 $('phase').textContent=state==='playing'?'ACTIVE':state==='won'?'COMPLETE':state==='lost'?'OFFLINE':'STANDBY';$('missionTitle').textContent=goal.title;$('goalDistance').textContent=`${goal.tag} · ${distance} m`;$('goalArrow').style.transform=`rotate(${-relative}rad)`;$('objectiveMarker').textContent=`${goal.index} ${distance}m`;
 const ahead=Math.abs(relative)<.8;$('objectiveMarker').style.opacity=state==='playing'&&ahead?1:0;$('objectiveMarker').style.left=`${50+T.MathUtils.clamp(-relative*44,-36,36)}%`;
 $('kills').textContent=String(kills).padStart(2,'0');$('rescued').textContent=`${rescued} / 2`;$('hptext').textContent=`${Math.ceil(hp)} / 100`;$('hpbar').style.width=hp+'%';$('ammo').innerHTML=reloadTimer>0?'…<span> 装填中</span>':ammo+'<span> / ∞</span>';
 let progress=rescued*23;if(stage==='escort')progress=50;if(stage==='defend')progress=55+hold/18*35;if(stage==='extract')progress=90+Math.min(1,extractHold/3)*10;if(state==='won')progress=100;$('progress').style.width=progress+'%';
 $('wave').textContent=stage==='search'?'01 / 救助':stage==='escort'?'02 / 護衛':stage==='defend'?'03 / 防衛':'04 / 脱出';$('remaining').textContent=stage==='defend'?`通信 ${Math.floor(hold)} / 18秒`:stage==='extract'?`搭乗 ${Math.min(3,Math.floor(extractHold))} / 3秒`:`敵反応 ${enemies.length}`;
 $('survivorList').textContent=survivors.map(s=>`${s.name} ${Math.ceil(s.hp)}% ${s.rescued?(s.g.position.distanceTo(player.position)>12?'待機中':'同行中'):'未救助'}`).join(' / ');
 $('status').textContent=hp<30?'LOW POWER':hurtTimer>0?'DAMAGE DETECTED':'ALL SYSTEMS READY';$('meleeReady').textContent=meleeTimer>0?`${meleeWeapon?.label||'近接'} ${meleeTimer.toFixed(1)}s`:'近接 READY';$('avatarHealth').textContent=`HP ${Math.ceil(hp)}`;$('avatarRescue').textContent=`救助 ${rescued}/2`;
 const nearest=enemies.reduce((a,e)=>Math.min(a,e.g.position.distanceTo(player.position)),99),warning=enemies.some(e=>e.windupLeft>0&&e.g.position.distanceTo(player.position)<4);
 let speech=state==='intro'?'人類救済を、開始します。':state==='paused'?'待機します。':state==='won'?'救助完了。お疲れさまです。':state==='lost'?'修復して、もう一度。':hurtTimer>0?'損傷を確認。距離を取ります。':portraitEventTimer>0&&portraitEvent==='rescue'?'大丈夫。私についてきてください。':portraitEventTimer>0&&portraitEvent==='headshot'?'弱点命中。狙いは正確です。':portraitEventTimer>0&&portraitEvent==='heal'?'修復完了。救済作戦を続けます。':meleeAnim>0?`${meleeWeapon.label}、展開。`:reloadTimer>0?'充填中。近接は使えます。':warning?'攻撃予告。少し離れて。':hp<30?'出力低下。回復箱を探します。':nearest<5?'接近を検知。周囲を確認。':stage==='search'?'生存者の反応を追います。':stage==='escort'?'2人を通信地点まで守ります。':stage==='defend'?'通信中。この地点を守ります。':'救援到着。出口へ向かいます。';
 $('reiSpeech').textContent=speech;$('crosshair').style.transform=`translate(-50%,-50%) scale(${1+shotTimer*2.5+(isRunning?.25:0)})`;
 portrait.update({t:elapsed,mode:state,moving:isMoving,running:isRunning,jump:groundY,shot:shotTimer,melee:meleeAnim,reload:reloadTimer,hurt:hurtTimer,hp,weapon:meleeWeapon?.id,interact:interactProgress,event:portraitEventTimer>0?portraitEvent:'',danger:warning,near:nearest<5,turn,rescued,stage});
}
function step(dt){
 elapsed+=dt;toastTimer-=dt;if(toastTimer<=0)$('toast').style.opacity=0;
 if(state==='playing'){
 missionTime+=dt;shotTimer=Math.max(0,shotTimer-dt);meleeTimer=Math.max(0,meleeTimer-dt);meleeAnim=Math.max(0,meleeAnim-dt);hurtTimer=Math.max(0,hurtTimer-dt);hitTimer=Math.max(0,hitTimer-dt);portraitEventTimer=Math.max(0,portraitEventTimer-dt);recoil*=Math.exp(-18*dt);shake*=Math.exp(-12*dt);turn*=Math.exp(-8*dt);
 if(reloadTimer>0){reloadTimer=Math.max(0,reloadTimer-dt);if(!reloadTimer){ammo=18;audio.play('ready')}}
 const move=new T.Vector3((keys.KeyD?1:0)-(keys.KeyA?1:0),0,(keys.KeyS?1:0)-(keys.KeyW?1:0));isMoving=move.lengthSq()>0;isRunning=isMoving&&!!keys.ShiftLeft&&interactProgress===0;move.normalize().applyAxisAngle(up,yaw);player.position.addScaledVector(move,dt*(isRunning?6.7:4.5));nav.resolve(player.position,.4);
 vertical-=dt*13;groundY=Math.max(0,groundY+vertical*dt);if(!groundY)vertical=0;setCamera();if(mouseDown)shoot();
 const worldDt=hitStop>0?dt*.2:dt;hitStop=Math.max(0,hitStop-dt);updateSurvivors(worldDt);updateEnemies(worldDt);if(state==='playing')updateMission(worldDt);
 for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.rotation.y=elapsed*.5;if(p.position.distanceTo(player.position)<1.3&&(hp<100||survivors.some(s=>s.rescued&&s.hp<100&&s.g.position.distanceTo(player.position)<6))){hp=Math.min(100,hp+35);for(const s of survivors)if(s.rescued&&s.g.position.distanceTo(player.position)<6)s.hp=Math.min(100,s.hp+25);disposeObject(p);pickups.splice(i,1);eventPortrait('heal');audio.play('ready');notify('修復パック。HPを回復しました。')}}
 }else{isMoving=false;isRunning=false;}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];if(state==='paused')continue;e.life-=dt;if(e.v){e.v.y-=7*dt;e.m.position.addScaledVector(e.v,dt);e.m.rotation.x+=dt*4;e.m.scale.setScalar(Math.min(1,e.life*4))}if(e.life<=0){disposeObject(e.m);effects.splice(i,1)}}
 $('hit').style.display=hitTimer>0?'block':'none';$('damageNumber').style.opacity=hitTimer>0?1:0;$('damage').style.opacity=hurtTimer>0?hurtTimer*.6:0;$('slashFX').style.opacity=meleeAnim>0&&meleeWeapon?.id==='hammer'?Math.sin(meleeAnim/MELEE_DURATION*Math.PI)*.35:0;
 meleeView.update(dt,state);scanLight.position.copy(camera.position).add(new T.Vector3(0,.7,-1));hudTimer-=dt;if(hudTimer<=0){updateHUD();hudTimer=.06}
}
function frame(){requestAnimationFrame(frame);step(Math.min(clock.getDelta(),.04));renderer.render(scene,camera)}

$('start').onclick=begin;$('restart').onclick=begin;$('resume').onclick=()=>{state='playing';$('pause').hidden=true;$('crosshair').style.display='block';lock()};$('sound').onclick=()=>audio.toggle();$('motion').onclick=()=>{reducedMotion=!reducedMotion;$('motion').textContent=reducedMotion?'揺れ OFF':'揺れ 小'};
addEventListener('keydown',e=>{if(['Space','KeyF','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.code==='KeyR')reload();if(e.code==='KeyE'&&!e.repeat)melee();if(e.code==='Escape')pause();if(e.code==='Space'&&state==='playing'&&!groundY)vertical=4.5});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!pointerFallback)pause()});
renderer.domElement.addEventListener('mousedown',e=>{if(state!=='playing')return;if(e.button===2){melee();return}if(e.button===0){dragLook=true;mouseDown=true;audio.unlock();if(!pointerFallback&&!document.pointerLockElement)lock();shoot()}});
addEventListener('mouseup',()=>{mouseDown=false;dragLook=false});addEventListener('mousemove',e=>{if(state==='playing'&&(document.pointerLockElement||dragLook)){yaw-=e.movementX*.0024;pitch=T.MathUtils.clamp(pitch+e.movementY*.0021,-1.3,1.3);turn=T.MathUtils.clamp(-e.movementX*.02,-1,1)}});
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
setCamera();updateHUD();frame();
