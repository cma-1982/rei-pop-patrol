import {createActorBatchPool} from './actor-batch.js';
import {createEmberFields} from './ember-fields.js';
import {traceEnemyHit} from './enemy-hit.js';
import {createBossStyle} from './boss-style.js';
import {createBossTelegraph} from './boss-telegraph.js';
import {createArmOverlay} from './arm-overlay.js';
import {createTravelScreen} from './travel-screen.js';
import {startZombiePunch,updateZombiePunch} from './zombie-punch.js';
import {createSoundLab} from './sound-lab.js';
import {applyKnockback,updateKnockback} from './knockback.js';
import {GUNS,rollGun} from './guns.js';
import {STAGES,createStageScenery} from './stages.js';
import {T,scene,camera,renderer,obstacles,worldBlockers,box,ball,cyl,mat} from './world.js';
import {createNavigator} from './navigation.js';
import {createRepairItem,REPAIR_ITEMS} from './repair-items.js';
import {createPortrait} from './portrait-simple.js';
import {createAudio} from './audio.js';
import {createFingerView} from './finger-view.js';
import {planSalvo,sampleSalvoFlight} from './salvo.js';
import {getThreatDirections} from './threats.js';
import {spreadDirection,advanceProjectile} from './ballistics.js';
import {createDestructibles} from './destructibles.js';
import {createMeleeView,chooseMelee,MELEE_DURATION} from './melee-view.js';

const $=id=>document.getElementById(id),nav=createNavigator(obstacles),portrait=createPortrait($('reiPortrait'),$('portraitState')),audio=createAudio($('sound'));
const fingerView=createFingerView(camera,{onTransform:()=>audio.play('transform_gun'),onEject:()=>audio.play('cartridge_eject'),onLand:()=>audio.play('cartridge_land')});let missileCharge=0,missileCooldown=0;
const meleeView=createMeleeView(camera,{onTransform:()=>audio.play('transform_melee')});scene.add(camera);const armOverlay=createArmOverlay(camera,fingerView,meleeView);
const actorPool=createActorBatchPool(scene);
const emberFields=createEmberFields(scene);
const scenery=createStageScenery(scene,obstacles,worldBlockers);scenery.set(0);let stageIndex=0,bossSpawned=false;
let bossCheckpoint=null;
const travel=createTravelScreen($('travelCanvas'));let travelTime=0;
let equipped=GUNS.arm,reserve=Infinity,gunDrops=[];
let meleeWeapon=null,pendingMelee=null,pendingPrimary=false,projectiles=[],bloom=0;
const player={position:new T.Vector3(0,0,17)},ray=new T.Raycaster(),clock=new T.Clock(),up=new T.Vector3(0,1,0);
const radio=new T.Vector3(0,0,12),exitPoint=new T.Vector3(0,0,21);
let state='intro',stage='search',enemies=[],survivors=[],effects=[],pickups=[],keys={},mouseDown=false,dragLook=false,pointerFallback=false;
let yaw=0,pitch=0,hp=100,ammo=18,kills=0,headshots=0,rescued=0,elapsed=0,missionTime=0,hold=0,extractHold=0;
let shotTimer=0,reloadTimer=0,meleeTimer=0,meleeAnim=0,hurtTimer=0,groundY=0,vertical=0,hitTimer=0,hitStop=0,recoil=0,shake=0;
let footstepTimer=0;
let interactionTarget=null;
let waveTimer=18,toastTimer=0,interactProgress=0,isMoving=false,isRunning=false,portraitEvent='',portraitEventTimer=0,turn=0,reducedMotion=false,hudTimer=0;
const hitFlashMaterial=new T.MeshBasicMaterial({color:'#fff0c9'});
const ENEMY_TYPES={walker:{hp:2,speed:1.2,damage:12,windup:.85,color:'#b3ce91',shirt:'#c9a1c4',label:'WALKER'},runner:{hp:1.5,speed:2.35,damage:9,windup:.65,color:'#9bd2bd',shirt:'#eca26c',label:'RUNNER'},heavy:{hp:5,speed:.9,damage:20,windup:1.1,color:'#b4a2d5',shirt:'#7893ae',label:'HEAVY'},flanker:{hp:2,speed:1.95,damage:10,windup:.7,color:'#cfb2db',shirt:'#ad739e',label:'FLANKER'},spitter:{hp:2,speed:1.35,damage:8,windup:1.05,color:'#bee098',shirt:'#83a663',label:'SPITTER'},charger:{hp:3,speed:1.35,damage:17,windup:.95,color:'#d7ae94',shirt:'#ca7968',label:'CHARGER'}};

function body(color,shirt,civilian=false){
 const g=new T.Group();box(g,.62,.7,.36,shirt,0,1.16,0);box(g,.6,.16,.4,'#495a70',0,.78,0);box(g,.56,.54,.49,color,0,1.82,0);
 for(const side of [-1,1]){ball(g,.065,'#334151',side*.15,1.84,-.253,1,1,.3);if(!civilian)box(g,.09,.06,.03,'#fff5df',side*.15,1.81,-.27)}
 box(g,.13,.025,.025,'#53645d',0,1.64,-.26);if(!civilian){box(g,.18,.045,.035,'#617c6a',-.17,1.98,-.265);box(g,.12,.08,.035,'#ddbb8b',.18,1.7,-.265);box(g,.15,.1,.03,'#647e70',-.14,1.3,-.195);box(g,.07,.05,.035,'#efd8ad',.16,1.08,-.2)}const legs=[],arms=[];
 for(const side of [-1,1]){const leg=new T.Group();leg.position.set(side*.18,.78,0);g.add(leg);box(leg,.23,.62,.25,'#536577',0,-.31,0);box(leg,.26,.14,.36,'#354b62',0,-.71,-.04);legs.push(leg);const arm=new T.Group();arm.position.set(side*.42,1.42,0);g.add(arm);box(arm,.19,.5,.23,color,0,-.3,0);const fist=box(arm,.22,.18,.24,color,0,-.61,0);arm.userData.fist=fist;arms.push(arm);arm.rotation.x=civilian?0:1.05}
 if(civilian){box(g,.62,.15,.53,'#63544c',0,2.08,0);box(g,.19,.16,.03,'#bfffe2',.15,1.31,-.2)}else box(g,.18,.12,.4,'#719b82',-.12,2.14,.01);
 g.userData={legs,arms};scene.add(g);return g;
}
function ring(pos,color,radius){const m=new T.Mesh(new T.RingGeometry(radius-.045,radius,48),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.copy(pos);m.position.y=.04;scene.add(m);return m}
const radioRing=ring(radio,'#7edbcf',3.9),exitRing=ring(exitPoint,'#ffc16d',3.4);
const antenna=new T.Group();scene.add(antenna);box(antenna,.8,.7,.6,'#608f9d',2.1,.4,12);cyl(antenna,.035,.04,2.3,'#c0d8de',2.1,1.6,12);ball(antenna,.09,'#ffe6a2',2.1,2.85,12);
const exitLight=new T.PointLight('#a4eccc',8,9,1.3);exitLight.position.set(0,3,21);scene.add(exitLight);
const scanLight=new T.PointLight('#9ddfd7',5,8,1.3);scene.add(scanLight);
const blastLight=new T.PointLight('#ffcc7f',0,8,1.2);scene.add(blastLight);let blastFlashLeft=0;

const props=createDestructibles(scene,obstacles,worldBlockers,p=>{audio.play(p.kind==='crate'?'wood_hit':'metal_hit');burst(p.g.position.clone().add(new T.Vector3(0,p.h*.65,0)),p.kind==='crate'?'c6a06e':'c8d5dc',4)},(p,point)=>{burst(point,p.kind==='crate'?'b9915d':'82abb0',20);audio.play(p.kind==='crate'?'wood_break':'metal_break');for(const actor of [...enemies,...survivors]){actor.path=[];actor.repath=0}const dropped=dropWeapon(point);if(!dropped)notify(p.kind==='crate'?'木箱を破壊。通路を確保しました。':'ゴミ箱を破壊。通路を確保しました。')});
function notify(text,duration=2.5){$('toast').textContent=text;$('toast').style.opacity=1;toastTimer=duration}
function eventPortrait(kind){portraitEvent=kind;portraitEventTimer=1.3}
function disposeObject(g){actorPool.remove(g);for(const entry of g.userData.flashMeshes||[])entry.m.material=entry.material;scene.remove(g);g.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.userData.ownMaterial)m.material.dispose()})}
function clearEffects(){for(const e of effects)disposeObject(e.m);effects=[]}
function burst(pos,color,count=10){let excess=effects.filter(e=>e.v).length+count-280;for(let i=0;excess>0&&i<effects.length;){if(effects[i].v){disposeObject(effects[i].m);effects.splice(i,1);excess--}else i++}for(let i=0;i<count;i++){const m=box(scene,.075,.075,.075,i%3?'#'+color: '#fff1ac',pos.x,pos.y,pos.z);m.castShadow=false;m.receiveShadow=false;effects.push({m,life:.4+Math.random()*.4,maxLife:.8,v:new T.Vector3((Math.random()-.5)*4,Math.random()*3+1,(Math.random()-.5)*4)})}}
function flashText(text,head=false){$('hit').textContent=head?'✦':'×';$('hit').style.color=head?'#ffe19a':'#b8ffdf';$('hit').style.display='block';$('damageNumber').textContent=text;$('damageNumber').style.opacity=1;hitTimer=.28}
function setCamera(){
 const bob=isMoving&&!reducedMotion&&groundY===0?Math.sin(elapsed*(isRunning?14:10))*.012:0;
 camera.position.copy(player.position);camera.position.y=1.68+groundY+bob;
 const jitter=!reducedMotion?shake:0;camera.rotation.set(-pitch+recoil+(Math.random()-.5)*jitter,yaw+(Math.random()-.5)*jitter*.5,0,'YXZ');
 camera.fov=T.MathUtils.lerp(camera.fov,isRunning&&!reducedMotion?77:72,.12);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function spawnEnemy(x,z,type='walker'){
 const spec=ENEMY_TYPES[type],g=body(spec.color,spec.shirt);g.position.set(x,0,z);nav.resolve(g.position,.55);
 if(type==='flanker'){g.scale.set(1,.95,1);for(const side of [-1,1])box(g,.14,.14,.05,'#edcef1',side*.25,1.93,-.27)}if(type==='spitter'){ball(g,.18,'#68864c',0,1.69,-.28,1,.75,.8);box(g,.12,.15,.04,'#dff5a4',0,1.7,-.43)}if(type==='charger'){box(g,.78,.19,.46,'#f6b072',0,1.5,0);for(const side of [-1,1])box(g,.08,.22,.1,'#ead6b3',side*.22,2.18,0)}
 if(type==='runner')box(g,.66,.13,.4,'#ffca7d',0,1.51,0);if(type==='heavy'){g.scale.set(1.15,1.12,1.15);box(g,.79,.19,.48,'#536780',0,1.38,0)}
 const e={g,type,...spec,maxHp:spec.hp,stun:0,windupLeft:0,cooldown:1,attackTarget:null,path:[],repath:0,phase:Math.random()*6,flankSign:Math.random()<.5?-1:1,chargeLeft:0,chargeDir:null,chargeHit:false};
 e.warning=ring(g.position,'#ffad6d',1.12);e.warning.visible=false;e.warning.userData.ownMaterial=true;
 e.hp*=3;e.maxHp=e.hp;if(stageIndex>0){e.hp*=1+stageIndex*.22;e.maxHp=e.hp;e.speed*=STAGES[stageIndex].speed;e.damage+=stageIndex*2}enemies.push(e);actorPool.add(g);return e;
}
function spawnGroup(count){for(let i=0;i<count&&enemies.length<12+stageIndex*3;i++){const x=(Math.random()-.5)*10,z=Math.max(-21,Math.min(17,player.position.z-9-Math.random()*8));spawnEnemy(x,z,['walker','runner','flanker','spitter','charger','heavy'][Math.floor(Math.random()*(stageIndex?6:5))])}}
function spawnSurvivors(){for(const [i,x,z] of [[0,-1,11],[1,3,1]]){const g=body('#ffe2bd',i?'#a6c9dd':'#e4c393',true);g.position.set(x,0,z);const marker=ring(g.position,'#b7f7dc',1.15);survivors.push({g,hp:100,rescued:false,arrived:false,path:[],repath:0,marker,name:'生存者'+(i+1),hurt:0,phase:i});actorPool.add(g)}}
function dropWeapon(point){const id=rollGun();if(!id)return;const spec=GUNS[id],g=new T.Group();box(g,.6,.18,.3,spec.color,0,.7,0);box(g,.18,.18,.5,'#e8ebef',0,.7,-.3);const halo=new T.Mesh(new T.RingGeometry(.5,.65,24),new T.MeshBasicMaterial({color:spec.color,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide}));halo.rotation.x=-Math.PI/2;halo.position.y=.04;halo.userData.ownMaterial=true;g.add(halo);g.position.copy(point).setY(0);scene.add(g);gunDrops.push({g,id,life:60});notify(spec.label+'が出現。近づくと装備します。');return id}
function updateGunDrops(dt){for(let i=gunDrops.length-1;i>=0;i--){const d=gunDrops[i];d.life-=dt;d.g.rotation.y+=dt;if(d.g.position.distanceTo(player.position)<1.3){equipped=GUNS[d.id];ammo=equipped.mag;reserve=equipped.reserve;reloadTimer=0;pendingPrimary=false;fingerView.reset();fingerView.setWeapon?.(equipped.id);audio.play('ready');notify(equipped.label+'を装備。残弾 '+(ammo+reserve));d.life=0}if(d.life<=0){disposeObject(d.g);gunDrops.splice(i,1)}}}
function spawnPickups(){for(const [i,[x,z]] of [[-4,7],[4,-5],[-4,-15]].entries()){const g=createRepairItem(REPAIR_ITEMS[i]);scene.add(g);g.position.set(x,0,z);pickups.push(g)}}
function startTravel(){if(state!=='won')return;state='travel';travelTime=0;mouseDown=false;keys={};$('end').hidden=true;$('travelScreen').hidden=false;$('travelTitle').textContent='MOVING TO '+STAGES[(stageIndex+1)%STAGES.length].name;travel.update(0);document.exitPointerLock?.();}
function begin(advance=false){
 emberFields.reset();blastFlashLeft=0;blastLight.intensity=0;bossCheckpoint=null;$('restartStage').hidden=true;radioRing.visible=false;exitRing.visible=false;
 if(advance===true)stageIndex=(stageIndex+1)%STAGES.length;bossSpawned=false;scenery.set(stageIndex);const cfg=STAGES[stageIndex];radio.set(cfg.radio[0],0,cfg.radio[1]);exitPoint.set(cfg.exit[0],0,cfg.exit[1]);radioRing.position.copy(radio).setY(.04);exitRing.position.copy(exitPoint).setY(.04);antenna.position.set(cfg.radio[0],0,cfg.radio[1]-12);exitLight.position.copy(exitPoint).setY(3);

 for(const e of enemies){disposeObject(e.g);disposeObject(e.warning)}for(const s of survivors){disposeObject(s.g);disposeObject(s.marker)}for(const p of pickups)disposeObject(p);clearEffects();for(const b of projectiles){disposeObject(b.mesh);if(b.marker)disposeObject(b.marker)}projectiles=[];pendingMelee=null;pendingPrimary=false;bloom=0;missileCharge=0;missileCooldown=0;fingerView.reset();props.reset();
 for(const d of gunDrops)disposeObject(d.g);gunDrops=[];equipped=GUNS.arm;reserve=Infinity;fingerView.setWeapon?.(equipped.id);enemies=[];survivors=[];pickups=[];keys={};hp=100;ammo=18;kills=0;headshots=0;rescued=0;missionTime=0;hold=0;extractHold=0;interactProgress=0;interactionTarget=null;
 footstepTimer=0;shotTimer=0;reloadTimer=0;meleeTimer=0;meleeAnim=0;hurtTimer=0;hitStop=0;groundY=0;vertical=0;recoil=0;shake=0;hitTimer=0;portraitEventTimer=0;waveTimer=18;mouseDown=false;dragLook=false;yaw=0;pitch=0;
 meleeView.reset();meleeWeapon=null;state='playing';stage='search';player.position.set(0,0,21);$('intro').hidden=true;$('pause').hidden=true;$('end').hidden=true;$('crosshair').style.display='block';$('interactPrompt').hidden=true;
 spawnSurvivors();spawnPickups();for(const [x,z,type] of [[-4,8,'walker'],[4,5,'walker'],[-3,-5,'walker'],[3,-12,'walker'],[-4,-16,'runner'],[4,-2,'flanker'],[3,-15,'spitter'],[-3,-10,'charger']])spawnEnemy(x,z,type);
 audio.unlock();setCamera();notify(STAGES[stageIndex].name+' / F長押しで生存者を救助。まずは2人の反応地点へ。',4);updateHUD();lock();
}
function lock(){if(pointerFallback)return;try{const p=renderer.domElement.requestPointerLock?.();if(!p&& !renderer.domElement.requestPointerLock){pointerFallback=true;return}p?.catch(()=>{pointerFallback=true;notify('左ドラッグで視点操作 / Eで近接 / Fで救助',4)})}catch{pointerFallback=true}}
function pause(){if(state!=='playing')return;state='paused';pendingPrimary=false;mouseDown=false;dragLook=false;keys={};$('pause').hidden=false;$('crosshair').style.display='none';document.exitPointerLock?.();updateHUD()}
function finish(win,reason=''){
 emberFields.reset();blastFlashLeft=0;blastLight.intensity=0;
 fingerView.reset();pendingMelee=null;pendingPrimary=false;for(const b of projectiles){disposeObject(b.mesh);if(b.marker)disposeObject(b.marker)}projectiles=[];meleeView.reset();state=win?'won':'lost';mouseDown=false;dragLook=false;keys={};$('end').hidden=false;$('pause').hidden=true;$('crosshair').style.display='none';$('interactPrompt').hidden=true;
 $('endtag').textContent=win?'HUMANITY RESCUE / COMPLETE':'MISSION / FAILED';$('endtitle').textContent=win?'2人の未来を、救いました。':'もう一度、救いに行きます。';
 const time=`${Math.floor(missionTime/60)}分${Math.floor(missionTime%60)}秒`;$('endtext').textContent=win?`救助 2/2 · 討伐 ${kills} · HEADSHOT ${headshots} · ${time}。人類救済作戦、完了。`:`${reason} 討伐 ${kills} · 救助 ${rescued}/2。`;
 const canRetryBoss=!win&&stage==='boss'&&!!bossCheckpoint;$('restartStage').hidden=!canRetryBoss;if(canRetryBoss)$('endtitle').textContent='機体を修復し、再出撃します。';
 if(win){$('endtag').textContent=stageIndex<STAGES.length-1?'STAGE CLEAR':'ALL STAGES CLEAR';$('endtitle').textContent=STAGES[stageIndex].name+' / CLEAR';$('endtext').textContent=`生存者2名の救助と大型ボス撃破。討伐 ${kills} · ${time}`;$('restart').textContent=stageIndex<STAGES.length-1?'次のステージへ ↗':'最初から出撃 ↻'}else $('restart').textContent=canRetryBoss?'ボス戦を再試行 ↻':'このステージを再試行 ↻';audio.play(win?'win':'lose');document.exitPointerLock?.();updateHUD();
}
function hurtPlayer(amount,source){if(hurtTimer>0||state!=='playing')return;hp=Math.max(0,hp-amount);hurtTimer=.65;shake=.035;$('damage').style.opacity=.65;audio.play('hurt');notify(source||'接触を検出。距離を取ってください。');if(hp<=0)finish(false,'機体のHPがなくなりました。');updateHUD()}
function restoreDefaultGun(){equipped=GUNS.arm;ammo=equipped.mag;reserve=Infinity;reloadTimer=0;pendingPrimary=false;fingerView.setWeapon?.('arm');notify('取得銃の残弾を使い切りました。デフォルト銃に戻ります。')}
function reload(){if(state!=='playing'||reloadTimer>0||ammo===equipped.mag||reserve<=0)return;pendingPrimary=false;reloadTimer=1.35;fingerView.reload();audio.play('reload');notify('カートリッジ交換中。近接攻撃は使用できます。');updateHUD()}
function damageEnemy(e,amount,dir,head=false,source='normal',impact=null){
 if(!enemies.includes(e))return;e.hp-=amount;e.flashTime=.1;if(!e.flashMeshes){e.flashMeshes=[];e.g.traverse(m=>{if(m.isMesh)e.flashMeshes.push({m,material:m.material})});e.g.userData.flashMeshes=e.flashMeshes}if(!e.boss){e.stun=.28;e.windupLeft=0;e.warning.visible=false;for(const arm of e.g.userData.arms)arm.position.z=0}audio.play(head?'head':'hit');hitStop=.035;shake=reducedMotion?0:.009;const displayAmount=Number(amount.toFixed(1));flashText(head?`${displayAmount} / HEADSHOT`:`${displayAmount} / HIT`,head);burst(impact||e.g.position.clone().add(new T.Vector3(0,head?1.9:1.2,0)),head?'ffda91':'9eead4',head?14:8);
 if(head){headshots++;eventPortrait('headshot')}if(source==='melee')applyKnockback(e,dir);
 if(e.boss){e.stun=0;e.g.rotation.z=0}if(e.hp<=0){for(const entry of e.flashMeshes||[])entry.m.material=entry.material;burst(e.g.position.clone().add(new T.Vector3(0,1,0)),'b5d9cc',16);if(e.impulse)effects.push({m:e.g,actor:e,life:1.3});else disposeObject(e.g);disposeObject(e.warning);enemies.splice(enemies.indexOf(e),1);kills++;const oldCharge=missileCharge;missileCharge=Math.min(100,missileCharge+(source==='missile'?5:20));if(oldCharge<100&&missileCharge===100){audio.play('ready');notify('足立ミサイル充填完了。Qキーで発射できます。',3)}audio.play('kill');$('damageNumber').textContent=(head?'HEADSHOT · ':'')+'ELIMINATED';$('hit').style.color='#ffcb83'}updateHUD();
}
function getSpread(){return .0015+(isMoving?.0055:0)+(isRunning?.008:0)+(groundY>.1?.012:0)+bloom*.012}
function makeProjectile(position,velocity,owner='player',target=null){const mesh=new T.Line(new T.BufferGeometry().setFromPoints([position,position]),new T.LineBasicMaterial({color:owner==='player'?'#fff1a6':'#bcf46c',transparent:true,opacity:.92}));mesh.userData.ownMaterial=true;scene.add(mesh);const b={position:position.clone(),velocity:velocity.clone(),gravity:owner==='player'?9:0,life:owner==='player'?2:2.4,owner,target,mesh};if(owner!=='player'){const orb=new T.Mesh(new T.SphereGeometry(.17,10,8),new T.MeshBasicMaterial({color:'#dfff96'}));orb.position.copy(position);orb.userData.ownMaterial=true;mesh.add(orb);b.orb=orb}projectiles.push(b);return b}
function traceProjectile(origin,dir,distance,b){
 const r=new T.Raycaster(origin,dir,0,distance),out=new T.Vector3();let best=null,nearest=distance+.001;const cover=r.intersectObjects(worldBlockers);if(cover.length){const hit=cover[0];nearest=hit.distance;best={point:hit.point.clone(),prop:hit.object.userData.destructible,cover:true}}
 function boxHit(box,info){if(r.ray.intersectBox(box,out)){const d=origin.distanceTo(out);if(d<=distance&&d<nearest){nearest=d;best={...info,point:out.clone()}}}}
 if(b.owner==='player'||b.owner==='missile'){const hit=traceEnemyHit(r.ray,nearest,enemies);if(hit){nearest=origin.distanceTo(hit.point);best=hit}}
 else{const pp=player.position.clone().add(new T.Vector3(0,groundY,0));boxHit(new T.Box3(pp.clone().add(new T.Vector3(-.43,.2,-.43)),pp.clone().add(new T.Vector3(.43,1.85,.43))),{player:true});for(const s of survivors)if(s.rescued&&!s.evacuated)boxHit(new T.Box3(s.g.position.clone().add(new T.Vector3(-.4,.1,-.4)),s.g.position.clone().add(new T.Vector3(.4,2.1,.4))),{survivor:s})}return best;
}
function updateProjectiles(dt){for(let i=projectiles.length-1;i>=0;i--){const b=projectiles[i];if(b.owner==='missile'){updateSalvoMissile(b,dt);continue}const hit=advanceProjectile(b,dt,traceProjectile);if(hit){if(b.owner==='missile')explodeMissile(hit.point);else if(hit.enemy)damageEnemy(hit.enemy,(b.damage||1)*(hit.head?3:1),b.velocity.clone().normalize(),hit.head,'normal',hit.point);else if(hit.prop)props.damage(hit.prop,b.owner==='player'?(b.damage||1):.5);else if(hit.player)hurtPlayer(b.damage||8,'飛び道具を受けました。横へ動くと避けられます。');else if(hit.survivor)hurtSurvivor(hit.survivor,b.damage||8);else burst(hit.point,b.owner==='player'?'bac6cf':'b8dc79',5)}
 if(!hit&&b.life<=0&&b.owner==='missile')explodeMissile(b.position);if(hit||b.life<=0){disposeObject(b.mesh);const at=projectiles.indexOf(b);if(at>=0)projectiles.splice(at,1);if(state!=='playing')break;continue}if(b.owner==='missile'){b.mesh.position.copy(b.position);b.smoke-=dt;if(b.smoke<=0){burst(b.position.clone(),'d9d7c7',2);b.smoke=.08}continue}const tail=b.position.clone().addScaledVector(b.velocity.clone().normalize(),b.owner==='player'?-.9:-.4),attr=b.mesh.geometry.attributes.position;attr.setXYZ(0,tail.x,tail.y,tail.z);attr.setXYZ(1,b.position.x,b.position.y,b.position.z);attr.needsUpdate=true;b.mesh.geometry.computeBoundingSphere();if(b.orb)b.orb.position.copy(b.position)}}
function shoot(){if(state!=='playing'||shotTimer>0||reloadTimer>0||meleeAnim>0)return;if(ammo<=0){if(reserve>0)reload();else if(equipped.id!=='arm')restoreDefaultGun();return}fingerView.prepare();if(!fingerView.ready){pendingPrimary=true;return}pendingPrimary=false;setCamera();fingerView.update(0,state,missileCharge===100);const muzzle=fingerView.getTip(),forward=camera.getWorldDirection(new T.Vector3()),aimHit=traceProjectile(camera.position,forward,65,{owner:'player'}),aimPoint=aimHit&&aimHit.point.clone().sub(muzzle).dot(forward)>.15?aimHit.point:camera.position.clone().addScaledVector(forward,40),direction=spreadDirection(aimPoint.sub(muzzle).normalize(),getSpread());fingerView.fire();ammo--;shotTimer=equipped.interval;recoil=.022;bloom=Math.min(1,bloom+.19);audio.play(({rifle:'shot_rifle',shotgun:'shot_scatter',heavy:'shot_heavy'})[equipped.id]||'shot');for(let i=0;i<equipped.pellets;i++){const dir=spreadDirection(direction,equipped.pellets>1?.09:0);const round=makeProjectile(muzzle,dir.multiplyScalar(equipped.speed).add(new T.Vector3(0,1.2,0)));round.gravity=equipped.gravity;round.damage=equipped.damage;round.mesh.material.color.set(equipped.color)}if(ammo===0&&reserve===0&&equipped.id!=='arm')restoreDefaultGun();updateHUD()}

function launchMissile(){
 if(state!=='playing'||meleeAnim>0||missileCooldown>0)return;if(missileCharge<100){notify('ミサイル充填 '+Math.round(missileCharge)+'%。敵の討伐で充填します。');return}
 missileCharge=0;missileCooldown=2.5;setCamera();fingerView.update(0,state);fingerView.launch();const direction=camera.getWorldDirection(new T.Vector3()),targets=planSalvo(player.position,direction),muzzle=fingerView.getTip();for(let index=0;index<5;index++){const position=muzzle.clone().add(new T.Vector3((index-2)*.11,0,index*.035)),g=new T.Group();
 function piece(geometry,color,x,y,z){const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);m.userData.ownMaterial=true;g.add(m);return m}
 piece(new T.CylinderGeometry(.1,.1,.42,12),'#edf3eb',0,0,0);piece(new T.ConeGeometry(.105,.25,12),'#f39a3c',0,.33,0);piece(new T.SphereGeometry(.095,12,8),'#ffe5bf',0,.16,-.035);
 for(const side of [-1,1])piece(new T.BoxGeometry(.025,.035,.02),'#354350',side*.033,.17,-.12);
 for(let i=0;i<4;i++){const a=i*Math.PI/2,m=piece(new T.BoxGeometry(.04,.19,.16),'#f5a245',Math.cos(a)*.12,-.16,Math.sin(a)*.12);m.rotation.y=-a}
 const flame=piece(new T.ConeGeometry(.075,.26,10),'#ffd46c',0,-.33,0);flame.rotation.z=Math.PI;g.position.copy(position);g.quaternion.identity();scene.add(g);g.visible=index===0;
 const marker=ring(targets[index],'#ffbf75',4.9);marker.material.opacity=.28;marker.userData.ownMaterial=true;projectiles.push({position:position.clone(),start:position.clone(),target:targets[index],index,age:0,phase:'waiting',owner:'missile',mesh:g,marker,smoke:0});}eventPortrait('missile');audio.play('missile_launch');notify('足立ミサイル5連射。上昇後、広域へ降下します。',3);updateHUD();
}

function updateSalvoMissile(b,dt){
 b.age+=dt;const previous=b.position.clone(),sample=sampleSalvoFlight(b.start,b.target,b.age,b.index),oldPhase=b.phase;b.phase=sample.phase;b.mesh.visible=sample.phase!=='waiting';
 if(sample.phase==='waiting')return;if(oldPhase==='waiting')audio.play('missile_ignite');
 let hit=null;if(sample.phase==='drop'||sample.phase==='impact'){const delta=sample.position.clone().sub(previous),distance=delta.length();if(distance>0)hit=traceProjectile(previous,delta.normalize(),distance,b)}
 b.position.copy(hit?hit.point:sample.position);b.mesh.position.copy(b.position);b.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),sample.direction);b.marker.material.opacity=.2+Math.sin(b.age*9)*.08;
 if(hit||sample.phase==='impact'){explodeMissile(b.position);disposeObject(b.mesh);disposeObject(b.marker);const at=projectiles.indexOf(b);if(at>=0)projectiles.splice(at,1);return}
 b.smoke-=dt;if(b.smoke<=0){burst(b.position.clone(),'e3d7bf',2);b.smoke=.075}
}

function explodeMissile(point){
 burst(point,'ffbf65',45);audio.play('missile_boom');shake=reducedMotion?0:.035;const fireball=new T.Mesh(new T.SphereGeometry(.8,14,10),new T.MeshBasicMaterial({color:'#ffb55f',transparent:true,opacity:.8,depthWrite:false}));fireball.position.copy(point).add(new T.Vector3(0,.8,0));fireball.userData.ownMaterial=true;scene.add(fireball);effects.push({m:fireball,life:.4,maxLife:.4,expanding:true});const shock=ring(point,'#ffe2a1',1);shock.userData.ownMaterial=true;effects.push({m:shock,life:.42,maxLife:.42,expanding:true});
 blastLight.position.copy(point);blastFlashLeft=.16;blastLight.intensity=25;
 for(const p of [...props.items]){const distance=p.g.position.distanceTo(point);if(distance<5)props.damage(p,6-distance*.5)}
 for(const e of [...enemies]){const center=e.g.position.clone().add(new T.Vector3(0,1,0)),distance=center.distanceTo(point);if(distance>5)continue;const direction=center.clone().sub(point).normalize(),cover=new T.Raycaster(point.clone().addScaledVector(direction,.08),direction,0,Math.max(0,distance-.4));if(cover.intersectObjects(worldBlockers).length)continue;damageEnemy(e,distance<1?8:4-distance*.25,direction,false,'missile')}
}

function performMelee(){const forward=new T.Vector3(0,0,-1).applyAxisAngle(up,yaw),origin=player.position.clone().add(new T.Vector3(0,1.1,0));if(meleeWeapon.id==='hammer')audio.play('hammer_impact');
 for(const e of [...enemies]){const d=e.g.position.clone().sub(player.position);d.y=0;const distance=d.length();if(distance>4.2)continue;d.normalize();if(distance>.2&&d.dot(forward)<0)continue;const sight=new T.Raycaster(origin,d,0,Math.max(0,distance-.4));if(!sight.intersectObjects(worldBlockers).length)damageEnemy(e,2,d,false,'melee')}
 for(const p of [...props.items]){const d=p.g.position.clone().sub(player.position);d.y=0;const distance=d.length();if(distance>4.2||distance>.2&&d.normalize().dot(forward)<0)continue;const center=p.g.position.clone().add(new T.Vector3(0,p.h*.6,0)),v=center.clone().sub(origin),r=new T.Raycaster(origin,v.clone().normalize(),0,v.length()+.1),hit=r.intersectObjects(worldBlockers)[0];if(hit?.object.userData.destructible===p)props.damage(p,2)}
}
function melee(){if(state!=='playing'||meleeTimer>0)return;pendingPrimary=false;meleeTimer=MELEE_DURATION+.12;meleeAnim=MELEE_DURATION;mouseDown=false;meleeWeapon=chooseMelee();meleeView.start(meleeWeapon);pendingMelee={delay:MELEE_DURATION*.52};audio.play(meleeWeapon.sound);updateHUD()}
function hurtSurvivor(s,amount){if(state!=='playing'||s.evacuated)return;s.hp=Math.max(0,s.hp-amount);s.hurt=.6;audio.play('hurt');notify(s.name+'が襲われています。');if(s.hp===0)finish(false,s.name+'を守れませんでした。')}
function playEnemySound(kind,position){const dx=position.x-player.position.x,dz=position.z-player.position.z,d=Math.hypot(dx,dz),pan=T.MathUtils.clamp((dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(.01,d),-.85,.85),gain=Math.min(1,12/(6+d));(audio.playAt||audio.play)(kind,{pan,gain})}
function spit(e,target){const origin=e.g.position.clone().add(new T.Vector3(0,1.72*(e.boss?e.g.scale.y:1),-.1)),end=target.position.clone().add(new T.Vector3(0,1.1,0));const b=makeProjectile(origin,end.sub(origin).normalize().multiplyScalar(e.boss?9:10),'enemy');b.damage=e.boss?14+stageIndex*2:8;playEnemySound('spit',e.g.position)}

function moveEntity(e,target,speed,dt,stop=1){
 const pos=e.g.position,distance=Math.hypot(target.x-pos.x,target.z-pos.z);if(distance<=stop)return false;e.repath-=dt;if(e.repath<=0||!e.path.length){e.path=nav.findPath(pos,target);e.repath=.65+e.phase*.025}
 while(e.path.length&&Math.hypot(e.path[0].x-pos.x,e.path[0].z-pos.z)<.25)e.path.shift();if(!e.path.length)return false;const next=e.path[0],dx=next.x-pos.x,dz=next.z-pos.z,len=Math.hypot(dx,dz);const step=Math.min(speed*dt,len);pos.x+=dx/len*step;pos.z+=dz/len*step;nav.resolve(pos,.46);e.g.rotation.y=Math.atan2(-dx,-dz);return true;
}
function enemyTarget(e){let target={position:player.position,kind:'player'};let best=e.g.position.distanceTo(player.position);for(const s of survivors){if(!s.rescued||s.evacuated)continue;const d=e.g.position.distanceTo(s.g.position)+1;if(d<best){best=d;target={position:s.g.position,kind:'survivor',s}}}return target}
function updateEnemies(dt){
 for(const e of enemies){if(state!=='playing')break;e.flashTime=Math.max(0,(e.flashTime||0)-dt);for(const entry of e.flashMeshes||[])entry.m.material=e.flashTime>0?hitFlashMaterial:entry.material;if(updateKnockback(e,dt,nav))continue;if(e.boss){updateBoss(e,dt);continue}e.cooldown=Math.max(0,e.cooldown-dt);e.stun=Math.max(0,e.stun-dt);e.warning.position.set(e.g.position.x,.05,e.g.position.z);if(e.stun>0){e.g.rotation.z=Math.sin(elapsed*25)*.06;continue}e.g.rotation.z=0;
 if(e.chargeLeft>0){e.chargeLeft=Math.max(0,e.chargeLeft-dt);const before=e.g.position.clone();e.g.position.addScaledVector(e.chargeDir,7.5*dt);nav.resolve(e.g.position,.5);if(e.g.position.distanceTo(before)<dt*3)e.chargeLeft=0;const target=enemyTarget(e);if(!e.chargeHit&&e.g.position.distanceTo(target.position)<1.6){e.chargeHit=true;if(target.kind==='player')hurtPlayer(e.damage,'突進を受けました。予告後は横へ回避できます。');else hurtSurvivor(target.s,e.damage)}e.g.rotation.y=Math.atan2(-e.chargeDir.x,-e.chargeDir.z);continue}
 if(e.windupLeft>0&&e.attackMode==='punch'){const t=e.attackTarget,center=t?.position.clone().add(new T.Vector3(0,1.2+(t.kind==='player'?groundY:0),0));e.warning.visible=true;if(updateZombiePunch(e,dt,center,()=>{if(!t||!nav.lineClear(e.g.position,t.position))return;if(t.kind==='player')hurtPlayer(e.damage,'ゾンビの拳が命中。振り出す前に距離を取ってください。');else hurtSurvivor(t.s,e.damage)})){e.warning.visible=false;e.cooldown=1.3}continue}
 if(e.windupLeft>0){e.windupLeft-=dt;e.warning.visible=true;const pulse=.75+Math.sin(elapsed*22)*.2;e.warning.scale.setScalar(pulse);e.g.userData.arms.forEach(a=>a.rotation.x=1.4+e.windupLeft*.3);
 if(e.windupLeft<=0){e.warning.visible=false;e.cooldown=e.type==='spitter'?3.4:e.type==='charger'?3:1.3;const t=e.attackTarget;if(e.attackMode==='spit'){if(t)spit(e,t);continue}if(e.attackMode==='charge'){e.chargeLeft=.65;e.chargeHit=false;continue}if(t&&Math.hypot(t.position.x-e.g.position.x,t.position.z-e.g.position.z)<1.8&&nav.lineClear(e.g.position,t.position)){
 if(t.kind==='player')hurtPlayer(e.damage,'攻撃を受けました。オレンジの予告中に離れてください。');else{hurtSurvivor(t.s,e.damage)}}
 }continue;}
 const t=enemyTarget(e),dist=Math.hypot(t.position.x-e.g.position.x,t.position.z-e.g.position.z),clear=nav.lineClear(e.g.position,t.position),ranged=e.type==='spitter'&&dist>4&&dist<15,charging=e.type==='charger'&&dist>3&&dist<10;
 if((ranged||charging||dist<1.65)&&e.cooldown===0&&clear){e.attackMode=ranged?'spit':charging?'charge':'punch';e.windupLeft=e.windup;e.attackTarget=t;e.g.rotation.y=Math.atan2(-(t.position.x-e.g.position.x),-(t.position.z-e.g.position.z));if(e.attackMode==='punch')startZombiePunch(e);e.warning.visible=true;e.chargeDir=t.position.clone().sub(e.g.position).setY(0).normalize();playEnemySound('warning',e.g.position);continue}
 let movementGoal=t.position,stop=1.2;const away=e.g.position.clone().sub(t.position).setY(0).normalize(),side=new T.Vector3(-away.z,0,away.x);
 if(e.type==='spitter'){movementGoal=t.position.clone().addScaledVector(away,9).addScaledVector(side,Math.sin(elapsed*.8+e.phase)*3);nav.resolve(movementGoal,.6);stop=.7}
 else if((e.type==='flanker'||e.type==='runner')&&dist>3){movementGoal=t.position.clone().addScaledVector(side,e.flankSign*(e.type==='flanker'?4:2.6));nav.resolve(movementGoal,.6);stop=1}
 else if(e.type==='walker'&&dist>3){movementGoal=t.position.clone().addScaledVector(side,Math.sin(elapsed*1.3+e.phase)*1.4);nav.resolve(movementGoal,.6)}
 for(const a of e.g.userData.arms){a.rotation.x=1.05;a.position.z=0}const moved=moveEntity(e,movementGoal,e.speed,dt,stop);for(let i=0;i<2;i++)e.g.userData.legs[i].rotation.x=moved?Math.sin(elapsed*7+i*Math.PI+e.phase)*.45:0;
 // Keep the crowd separated so a single overlapping stack cannot hit at once.
 for(const other of enemies){if(other===e)continue;const dx=e.g.position.x-other.g.position.x,dz=e.g.position.z-other.g.position.z,d=Math.hypot(dx,dz);if(d>.01&&d<.8){e.g.position.x+=dx/d*dt*.4;e.g.position.z+=dz/d*dt*.4}}nav.resolve(e.g.position,.46);
 if(state!=='playing')break;
 }
}
function rescueTarget(){return survivors.find(s=>!s.rescued&&Math.hypot(s.g.position.x-player.position.x,s.g.position.z-player.position.z)<2.5&&nav.lineClear(player.position,s.g.position))}
function updateSurvivors(dt){
 const target=rescueTarget();if(target!==interactionTarget){interactProgress=0;interactionTarget=target}$('interactPrompt').hidden=!target||state!=='playing';if(target){$('interactText').textContent=`F 長押し / ${target.name}を救助`;if(keys.KeyF){interactProgress+=dt;if(interactProgress>=1.1){target.rescued=true;rescued++;interactProgress=0;eventPortrait('rescue');audio.play('ready');notify(`${target.name}を救助。近くを歩くとついてきます。`,3);if(rescued===2){stage='escort';notify('2人を救助。通信地点「01」まで護衛してください。',4)}}}else interactProgress=0}else interactProgress=0;
 $('interactBar').style.width=(interactProgress/1.1*100)+'%';
 for(const s of survivors){if(s.evacuated)continue;s.hurt=Math.max(0,s.hurt-dt);s.marker.position.set(s.g.position.x,.05,s.g.position.z);s.marker.material.opacity=s.rescued?.35:.8;let moved=false;
 if(s.rescued){const distance=s.g.position.distanceTo(player.position);if(distance<15){let targetPos=player.position;if(stage==='defend'||stage==='extract'){const offset=new T.Vector3(s.phase?1.5:-1.5,0,0);targetPos=(stage==='extract'?exitPoint:radio).clone().add(offset);if(player.position.distanceTo(targetPos)>11)targetPos=player.position}moved=moveEntity(s,targetPos,3.25,dt,stage==='search'||stage==='escort'?2.2:.75)}}
 for(let i=0;i<2;i++)s.g.userData.legs[i].rotation.x=moved?Math.sin(elapsed*9+i*Math.PI)*.4:0;s.g.rotation.z=s.hurt>0?Math.sin(elapsed*35)*.08:0;
 }
}
function startBoss(){if(bossSpawned)return;bossCheckpoint={stageIndex,kills,headshots,missionTime,gun:equipped.id,ammo,reserve,missileCharge};bossSpawned=true;stage='boss';radioRing.visible=false;exitRing.visible=false;beacons.visible=false;exitLight.intensity=3;for(const e of [...enemies]){disposeObject(e.g);disposeObject(e.warning)}enemies=[];const e=spawnEnemy(exitPoint.x,Math.max(-22,exitPoint.z-3),'heavy');e.boss=true;actorPool.remove(e.g);e.hp=e.maxHp=STAGES[stageIndex].bossHp*3;e.g.scale.setScalar(1.85+stageIndex*.12);e.g.rotation.y=Math.atan2(-(player.position.x-e.g.position.x),-(player.position.z-e.g.position.z));e.damage=24+stageIndex*6;e.cooldown=2;e.windupLeft=0;e.speed=1.3+stageIndex*.18;e.warning.scale.setScalar(4.6/1.12);e.telegraph=createBossTelegraph(e.warning);e.visual=createBossStyle(e.g,stageIndex);for(const side of [-1,1])box(e.g,.28,.4,.5,STAGES[stageIndex].color,side*.48,1.5,0);audio.play('missile_boom');notify('大型反応。'+STAGES[stageIndex].boss+'を撃破してください。',5);}
function retryBoss(){
 if(state!=='lost'||!bossCheckpoint||bossCheckpoint.stageIndex!==stageIndex)return;
 const saved={...bossCheckpoint};begin();kills=saved.kills;headshots=saved.headshots;missionTime=saved.missionTime;equipped=GUNS[saved.gun]||GUNS.arm;ammo=saved.ammo;reserve=saved.reserve;missileCharge=saved.missileCharge;fingerView.setWeapon?.(equipped.id);rescued=2;
 for(const s of survivors){s.rescued=true;s.evacuated=true;s.g.visible=false;s.marker.visible=false;s.g.position.copy(exitPoint)}
 player.position.set(exitPoint.x,0,exitPoint.z+5);nav.resolve(player.position,.4);setCamera();startBoss();notify('ボス戦から再開。生存者2名は退避済みです。',4);updateHUD();
}
function updateBoss(e,dt){
 e.cooldown=Math.max(0,e.cooldown-dt);e.warning.position.copy(e.g.position).setY(.06);e.telegraph?.update(e,elapsed);e.visual?.update(elapsed,e.hp<e.maxHp*.5);if(stageIndex===2&&!e.phaseTwo&&e.hp<=e.maxHp*.5){e.phaseTwo=true;audio.play('warning');notify('ASH GUARDIAN：過熱。炎の予告円から離れてください。',4)}
 if(e.dashLeft>0){e.dashLeft-=dt;const before=e.g.position.clone();e.g.position.addScaledVector(e.dashDir,9*dt);nav.resolve(e.g.position,.8);if(before.distanceTo(e.g.position)<dt*3)e.dashLeft=0;if(!e.dashHit&&new T.Line3(before,e.g.position).closestPointToPoint(player.position,true,new T.Vector3()).distanceTo(player.position)<2){e.dashHit=true;hurtPlayer(e.damage,'大型ボスの突進。横へ回避してください。')}return}
 if(e.windupLeft>0){e.windupLeft-=dt;e.warning.visible=true;e.warning.scale.setScalar(e.attackKind==='slam'?4.6/1.12:1);e.g.userData.arms.forEach(a=>a.rotation.x=2);if(e.windupLeft<=0){e.warning.visible=false;if(e.attackKind==='slam'){audio.play('hammer_impact');burst(e.g.position.clone().add(new T.Vector3(0,1,0)),'ffae71',24);if(e.g.position.distanceTo(player.position)<4.6&&nav.lineClear(e.g.position,player.position))hurtPlayer(e.damage,'叩きつけ。予告円の外へ。')}else if(e.attackKind==='embers'){for(const dx of [-2.6,0,2.6])emberFields.spawn(e.locked.clone().add(new T.Vector3(dx,0,0)));audio.play('missile_boom');}else if(e.attackKind==='charge'){e.dashLeft=.85;e.dashHit=false;e.dashDir=e.locked.clone().sub(e.g.position).setY(0).normalize();audio.play('metal_break')}else{for(const dx of [-1.8,0,1.8])spit(e,{position:e.locked.clone().add(new T.Vector3(dx,0,0))});audio.play('shot')}e.cooldown=2.7-stageIndex*.3;e.recovery=e.cooldown;e.g.userData.arms.forEach(a=>a.rotation.x=.5)}return}
 const facing=player.position.clone().sub(e.g.position);e.g.rotation.y=Math.atan2(-facing.x,-facing.z);const dist=e.g.position.distanceTo(player.position);if(e.cooldown===0){e.attackCycle=(e.attackCycle||0)+1;e.recovery=0;e.attackKind=e.phaseTwo&&e.attackCycle%3===0?'embers':dist<5?'slam':stageIndex>0&&e.attackCycle%3===0?'charge':'volley';e.windupLeft=e.attackKind==='charge'||e.attackKind==='embers'?1.5:1.2;e.locked=player.position.clone();audio.play('warning');notify(e.attackKind==='slam'?'ボス：叩きつけ予告。離れて。':e.attackKind==='charge'?'ボス：突進予告。横へ回避。':e.attackKind==='embers'?'ボス：炎の予告。光る円から離れて。':'ボス：3方向の飛び道具。横へ移動。');return}
 e.g.userData.arms.forEach(a=>a.rotation.x=1.05);moveEntity(e,player.position,e.speed,dt,3.5);e.g.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(elapsed*4+i*Math.PI)*.3);
}
const beacons=new T.Group();scene.add(beacons);const beaconMeshes=[];for(let i=0;i<2;i++){const m=new T.Mesh(new T.CylinderGeometry(i?.22:.65,i?.22:.65,18,16,true),new T.MeshBasicMaterial({color:i?'#e7fff7':'#71e6cc',transparent:true,opacity:i?.35:.12,depthWrite:false,side:T.DoubleSide}));m.position.y=9;beacons.add(m);beaconMeshes.push(m)}
function updateBeacons(){beacons.visible=state==='playing'&&stage!=='boss';if(!beacons.visible)return;beacons.position.copy(getGoal().pos);for(let i=0;i<beaconMeshes.length;i++)beaconMeshes[i].material.opacity=(i?.3:.12)*(1+Math.sin(elapsed*3)*.2);}
function updateMission(dt){
 if(stage==='escort'&&player.position.distanceTo(radio)<4.5&&survivors.every(s=>s.rescued&&s.g.position.distanceTo(radio)<6)){stage='defend';hold=0;waveTimer=5;spawnGroup(3);notify('通信を開始。2人を守り、18秒間この地点を維持してください。',4)}
 if(stage==='defend'){const ready=player.position.distanceTo(radio)<4.5&&survivors.every(s=>s.g.position.distanceTo(radio)<6);if(ready)hold=Math.min(18,hold+dt);if(hold>=18){stage='extract';waveTimer=4;eventPortrait('rescue');audio.play('ready');notify('救援が到着。2人と一緒に脱出地点「02」へ。',4)}}
 if(stage==='extract'){const ready=player.position.distanceTo(exitPoint)<3.4&&survivors.every(s=>s.evacuated||s.g.position.distanceTo(exitPoint)<5);extractHold=ready?extractHold+dt:0;for(const s of survivors)if(!s.evacuated&&s.g.position.distanceTo(exitPoint)<3.2){s.evacuated=true;s.g.visible=false;s.marker.visible=false;burst(s.g.position.clone().add(new T.Vector3(0,1,0)),'9ff1d6',12);notify(s.name+'、救助完了。')}if(survivors.every(s=>s.evacuated)){startBoss();return}}
 if(stage==='boss'){if(bossSpawned&&!enemies.some(e=>e.boss)){finish(true);return}return}waveTimer-=dt;if(waveTimer<=0){spawnGroup(stage==='defend'?3:2);waveTimer=stage==='defend'?Math.max(4,7-stageIndex):STAGES[stageIndex].interval}
 radioRing.visible=stage==='escort'||stage==='defend';exitRing.visible=stage==='extract';exitLight.intensity=stage==='extract'?16:3;
}
function getGoal(){if(stage==='boss')return{pos:enemies.find(e=>e.boss)?.g.position||exitPoint,title:'大型ボスを撃破',tag:'BOSS',index:'!'};if(stage==='search'){const waiting=survivors.filter(s=>!s.rescued);waiting.sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position));return{pos:waiting[0]?.g.position||new T.Vector3(-11,0,-13),title:'生存者を救助',tag:'RESCUE',index:'◇'}}if(stage==='escort'||stage==='defend')return{pos:radio,title:stage==='defend'?'通信地点を防衛':'通信地点へ護衛',tag:'RADIO 01',index:'01'};return{pos:exitPoint,title:'2人と一緒に脱出',tag:'EXIT 02',index:'02'}}
function updateHUD(){
 
 $('stageName').textContent=`STAGE ${stageIndex+1} / ${STAGES.length} · ${STAGES[stageIndex].name}`;const boss=enemies.find(e=>e.boss);$('bossHUD').hidden=!boss||state!=='playing';if(boss){$('bossName').textContent=STAGES[stageIndex].boss;$('bossAction').textContent=boss.dashLeft>0?'CHARGE':boss.windupLeft>0?({slam:'SLAM / 円の外へ',volley:'VOLLEY / 横へ回避',charge:'CHARGE / 進路の外へ',embers:'EMBER FALL / 光る円の外へ'}[boss.attackKind]+' · '+boss.windupLeft.toFixed(1)+'s'):boss.recovery?'RECOVERING / 攻撃の機会':'APPROACHING';$('bossHealth').style.width=Math.max(0,boss.hp/boss.maxHp*100)+'%'}
 const directions=getThreatDirections(enemies,player.position,yaw);$('threatHUD').hidden=state!=='playing';
 for(let i=0;i<8;i++){const threat=directions[i],el=$('threat'+i);el.hidden=!threat;if(!threat)continue;const angle=i*Math.PI/4;el.style.left=(innerWidth/2+Math.sin(angle)*Math.min(innerWidth*.32,300))+'px';el.style.top=(innerHeight/2-Math.cos(angle)*Math.min(innerHeight*.29,210))+'px';el.dataset.urgent=threat.urgent?'yes':'no';$('threatArrow'+i).style.transform='rotate('+(i*45)+'deg)';$('threatText'+i).textContent=threat.label+' '+Math.ceil(threat.distance)+'m'+(threat.count>1?' ×'+threat.count:'');}

 const goal=getGoal(),distance=Math.round(player.position.distanceTo(goal.pos)),relative=T.MathUtils.euclideanModulo(Math.atan2(-(goal.pos.x-player.position.x),-(goal.pos.z-player.position.z))-yaw+Math.PI,Math.PI*2)-Math.PI;
 $('phase').textContent=state==='playing'?'ACTIVE':state==='won'?'COMPLETE':state==='lost'?'OFFLINE':'STANDBY';$('missionTitle').textContent=goal.title;$('goalDistance').textContent=`${goal.tag} · ${distance} m`;$('goalArrow').style.transform=`rotate(${-relative}rad)`;$('objectiveMarker').textContent=`${goal.index} ${distance}m`;
 const ahead=Math.abs(relative)<.8;$('objectiveMarker').style.opacity=state==='playing'&&ahead?1:0;$('objectiveMarker').style.left=`${50+T.MathUtils.clamp(-relative*44,-36,36)}%`;
 $('ammo').dataset.low=ammo<=Math.ceil(equipped.mag*.2)&&reloadTimer===0?'yes':'no';const nearbyDrop=gunDrops.filter(d=>d.g.position.distanceTo(player.position)<5).sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position))[0];$('lootHint').hidden=!nearbyDrop||state!=='playing';if(nearbyDrop)$('lootHint').textContent=GUNS[nearbyDrop.id].label+' · '+(GUNS[nearbyDrop.id].mag+GUNS[nearbyDrop.id].reserve)+'発 / 近づいて装備';
 $('reserveAmmo').textContent=Number.isFinite(reserve)?'予備弾倉 '+Math.ceil(reserve/equipped.mag)+'個 · '+reserve+'発':'予備弾倉 ∞';$('weaponName').textContent=equipped.label+' · '+equipped.speed+' m/s';$('kills').textContent=String(kills).padStart(2,'0');$('rescued').textContent=`${rescued} / 2`;$('hptext').textContent=`${Math.ceil(hp)} / 100`;$('hpbar').style.width=hp+'%';$('ammo').innerHTML=reloadTimer>0?'…<span> 装填中</span>':ammo+'<span> / '+equipped.mag+'</span>';
 let progress=rescued*23;if(stage==='escort')progress=50;if(stage==='defend')progress=55+hold/18*35;if(stage==='boss')progress=95;if(stage==='extract')progress=90+Math.min(1,extractHold/3)*10;if(state==='won')progress=100;$('progress').style.width=progress+'%';
 $('wave').textContent=stage==='boss'?'05 / BOSS':stage==='search'?'01 / 救助':stage==='escort'?'02 / 護衛':stage==='defend'?'03 / 防衛':'04 / 脱出';$('remaining').textContent=stage==='boss'?'大型反応 '+Math.ceil(boss?.hp||0)+' HP':stage==='defend'?(player.position.distanceTo(radio)<4.5&&survivors.every(s=>s.g.position.distanceTo(radio)<6)?`通信 ${Math.floor(hold)} / 18秒`:'通信待機 / 2人と光の柱へ'):stage==='extract'?`退避 ${survivors.filter(s=>s.evacuated).length} / 2名`:`敵反応 ${enemies.length}`;
 $('survivorList').textContent=survivors.map(s=>`${s.name} ${Math.ceil(s.hp)}% ${s.evacuated?'救助完了':s.rescued?(s.g.position.distanceTo(player.position)>12?'待機中':'同行中'):'未救助'}`).join(' / ');
 $('status').textContent=hp<30?'LOW POWER':hurtTimer>0?'DAMAGE DETECTED':'ALL SYSTEMS READY';$('meleeReady').textContent=meleeTimer>0?`${meleeWeapon?.label||'近接'} ${meleeTimer.toFixed(1)}s`:'近接 READY';$('avatarHealth').textContent=`HP ${Math.ceil(hp)}`;$('avatarRescue').textContent=`救助 ${rescued}/2`;
 const nearest=enemies.reduce((a,e)=>Math.min(a,e.g.position.distanceTo(player.position)),99),warning=enemies.some(e=>e.windupLeft>0&&e.g.position.distanceTo(player.position)<4);
 let speech=state==='intro'?'人類救済を、開始します。':state==='paused'?'待機します。':state==='won'?'救助完了。お疲れさまです。':state==='lost'?'修復して、もう一度。':hurtTimer>0?'損傷を確認。距離を取ります。':portraitEventTimer>0&&portraitEvent==='rescue'?'大丈夫。私についてきてください。':portraitEventTimer>0&&portraitEvent==='headshot'?'弱点命中。狙いは正確です。':portraitEventTimer>0&&portraitEvent==='heal'?'修復完了。救済作戦を続けます。':portraitEventTimer>0&&portraitEvent==='missile'?'足立ミサイル5連射、発射。':missileCharge===100?'足立ミサイル、発射できます。':meleeAnim>0?`${meleeWeapon.label}、展開。`:pendingPrimary?'左腕を銃形態へ展開。':reloadTimer>0?'カートリッジ交換中。近接は使えます。':warning?'攻撃予告。少し離れて。':hp<30?'出力低下。修復部品を探します。':nearest<5?'接近を検知。周囲を確認。':stage==='boss'?'生存者の退避を確認。大型反応を停止します。':stage==='search'?'生存者の反応を追います。':stage==='escort'?'2人を通信地点まで守ります。':stage==='defend'?'通信中。この地点を守ります。':'救援到着。出口へ向かいます。';
 $('missileGauge').style.width=missileCharge+'%';$('missileLabel').textContent=missileCharge===100?'Q / 足立ミサイル 5連射':'足立ミサイル '+Math.round(missileCharge)+'%';$('missileFire').disabled=missileCharge<100||state!=='playing';$('missileFire').dataset.ready=missileCharge===100?'yes':'no';$('reiSpeech').textContent=speech;$('accuracy').textContent=getSpread()>.012?'拡散 大':getSpread()>.005?'拡散 中':'照準 安定';$('crosshair').style.transform=`translate(-50%,-50%) scale(${1+getSpread()*42+shotTimer*2})`;
 portrait.update({t:elapsed,mode:state,moving:isMoving,running:isRunning,jump:groundY,shot:shotTimer,melee:meleeAnim,reload:reloadTimer,hurt:hurtTimer,hp,weapon:meleeWeapon?.id,interact:interactProgress,event:portraitEventTimer>0?portraitEvent:'',danger:warning,near:nearest<5,turn,rescued,stage,missileCharge,firing:mouseDown&&reloadTimer<=0&&meleeAnim<=0});
}
function step(dt){
 elapsed+=dt;if(state==='travel'){travelTime+=dt;travel.update(travelTime);$('travelProgress').style.width=Math.min(100,travelTime/4*100)+'%';if(travelTime>=4){$('travelScreen').hidden=true;begin(true)}return}toastTimer-=dt;if(toastTimer<=0)$('toast').style.opacity=0;
 if(state==='playing'){
 missionTime+=dt;updateGunDrops(dt);scenery.update(elapsed);updateBeacons();missileCooldown=Math.max(0,missileCooldown-dt);bloom=Math.max(0,bloom-dt*.65);if(pendingMelee){pendingMelee.delay-=dt;if(pendingMelee.delay<=0){pendingMelee=null;performMelee()}}shotTimer=Math.max(0,shotTimer-dt);meleeTimer=Math.max(0,meleeTimer-dt);meleeAnim=Math.max(0,meleeAnim-dt);hurtTimer=Math.max(0,hurtTimer-dt);hitTimer=Math.max(0,hitTimer-dt);portraitEventTimer=Math.max(0,portraitEventTimer-dt);recoil*=Math.exp(-18*dt);shake*=Math.exp(-12*dt);turn*=Math.exp(-8*dt);
 if(reloadTimer>0){reloadTimer=Math.max(0,reloadTimer-dt);if(!reloadTimer){const load=Math.min(equipped.mag-ammo,reserve);ammo+=load;if(Number.isFinite(reserve))reserve-=load;audio.play('ready')}}
 const moveStart=player.position.clone(),move=new T.Vector3((keys.KeyD?1:0)-(keys.KeyA?1:0),0,(keys.KeyS?1:0)-(keys.KeyW?1:0));isMoving=move.lengthSq()>0;isRunning=isMoving&&!!keys.ShiftLeft&&interactProgress===0;move.normalize().applyAxisAngle(up,yaw);player.position.addScaledVector(move,dt*(isRunning?6.7:4.5));nav.resolve(player.position,.4);
 const previousGroundY=groundY;vertical-=dt*13;groundY=Math.max(0,groundY+vertical*dt);if(!groundY)vertical=0;if(previousGroundY>.03&&groundY===0){audio.play('landing');footstepTimer=.2}if(isMoving&&groundY===0&&player.position.distanceTo(moveStart)>.001){footstepTimer-=dt;if(footstepTimer<=0){audio.play(isRunning?'footstep_run':'footstep');footstepTimer=isRunning?.3:.46}}else footstepTimer=Math.min(footstepTimer,.12);setCamera();if(mouseDown)shoot();
 const worldDt=hitStop>0?dt*.2:dt;hitStop=Math.max(0,hitStop-dt);updateSurvivors(worldDt);updateEnemies(worldDt);if(state==='playing')emberFields.update(worldDt,player.position,groundY,point=>{if(nav.lineClear(point,player.position))hurtPlayer(6,'炎に接触。円から出るかジャンプしてください。')});if(state==='playing')updateProjectiles(dt);props.update(dt);if(state==='playing')updateMission(worldDt);
 for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.rotation.y=elapsed*.7;p.userData.model.position.y=.8+Math.sin(elapsed*2+i)*.1;if(p.position.distanceTo(player.position)<1.3&&(hp<100||survivors.some(s=>s.rescued&&s.hp<100&&s.g.position.distanceTo(player.position)<6))){hp=Math.min(100,hp+35);for(const s of survivors)if(s.rescued&&s.g.position.distanceTo(player.position)<6)s.hp=Math.min(100,s.hp+25);disposeObject(p);pickups.splice(i,1);eventPortrait('heal');audio.play('ready');notify(`${p.userData.label}を回収。HPを回復しました。`)}}
 }else{isMoving=false;isRunning=false;}
 if(state!=='paused'){blastFlashLeft=Math.max(0,blastFlashLeft-dt);blastLight.intensity=25*blastFlashLeft/.16}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];if(state==='paused')continue;e.life-=dt;if(e.actor)updateKnockback(e.actor,dt,nav);if(e.expanding){e.m.scale.setScalar(1+(1-e.life/e.maxLife)*4);e.m.material.opacity=Math.max(0,e.life/e.maxLife)*.7}if(e.v){e.v.y-=7*dt;e.m.position.addScaledVector(e.v,dt);e.m.rotation.x+=dt*4;e.m.scale.setScalar(Math.min(1,e.life*4))}if(e.life<=0){disposeObject(e.m);effects.splice(i,1)}}
 $('hit').style.display=hitTimer>0?'block':'none';$('damageNumber').style.opacity=hitTimer>0?1:0;$('damage').style.opacity=hurtTimer>0?hurtTimer*.6:0;$('slashFX').style.opacity=meleeAnim>0&&meleeWeapon?.id==='hammer'?Math.sin(meleeAnim/MELEE_DURATION*Math.PI)*.35:0;
 fingerView.update(dt,state,missileCharge===100);if(state==='playing'&&pendingPrimary&&fingerView.ready)shoot();meleeView.update(dt,state);scanLight.position.copy(camera.position).add(new T.Vector3(0,.7,-1));hudTimer-=dt;if(hudTimer<=0){updateHUD();hudTimer=.06}
}
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);step(dt);armOverlay.update(dt,state,equipped.id,isMoving);if(state!=='paused')actorPool.update();renderer.render(scene,camera)}

$('missileFire').onclick=launchMissile;$('start').onclick=()=>begin();$('restart').onclick=()=>{if(state==='won')startTravel();else if(stage==='boss'&&bossCheckpoint)retryBoss();else begin()};$('restartStage').onclick=()=>begin();$('resume').onclick=()=>{state='playing';$('pause').hidden=true;$('crosshair').style.display='block';lock()};$('sound').onclick=()=>audio.toggle();$('motion').onclick=()=>{reducedMotion=!reducedMotion;$('motion').textContent=reducedMotion?'揺れ OFF':'揺れ 小'};
addEventListener('keydown',e=>{if(!$('soundLab').hidden){if(e.code==='Escape')$('closeSoundLab').click();return;}if(['Space','KeyF','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.code==='KeyQ'&&!e.repeat)launchMissile();if(e.code==='KeyR')reload();if(e.code==='KeyE'&&!e.repeat)melee();if(e.code==='Escape')pause();if(e.code==='Space'&&state==='playing'&&!groundY)vertical=4.5});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!pointerFallback)pause()});
renderer.domElement.addEventListener('mousedown',e=>{if(state!=='playing')return;if(e.button===2){melee();return}if(e.button===0){dragLook=true;mouseDown=true;audio.unlock();if(!pointerFallback&&!document.pointerLockElement)lock();shoot()}});
addEventListener('mouseup',()=>{mouseDown=false;dragLook=false});addEventListener('mousemove',e=>{if(state==='playing'&&(document.pointerLockElement||dragLook)){yaw-=e.movementX*.0024;pitch=T.MathUtils.clamp(pitch+e.movementY*.0021,-1.3,1.3);turn=T.MathUtils.clamp(-e.movementX*.02,-1,1)}});
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
createSoundLab(audio,pause);setCamera();updateHUD();frame();
