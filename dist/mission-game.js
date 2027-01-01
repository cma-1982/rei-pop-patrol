import {createMusic,DISTRICT_TRACKS} from './music.js';
import {initLimbs,usableArms,legSpeed,damageLimb,cloneFragment,resolveEnemyContact,PART_LABELS} from './limbs.js';
import {createActorBatchPool} from './actor-batch.js';
import {createEmberFields} from './ember-fields.js';
import {createImpactFx} from './impact-fx.js';
import {createContactShadows} from './contact-shadows.js';
import {traceEnemyHit} from './enemy-hit.js';
import {createBossSupply} from './boss-supply.js';
import {createBossStyle} from './boss-style.js';
import {createBossHazards} from './boss-hazards.js';
import {MID_BOSSES,bicycle,gateShield,bulldozer} from './enemy-gear.js';
import {createCreature,poseCreature,enemyHeadCenter} from './creatures.js';
import {createBossTelegraph,BOSS_PROJECTILE_SPEED,ENEMY_PROJECTILE_LIFE} from './boss-telegraph.js';
import {createExploration} from './exploration.js';
import {createChargeTelegraph} from './charge-telegraph.js';
import {chargeContact} from './charge-contact.js';
import {createArmView} from './arm-view.js';
import {createTravelScreen} from './travel-screen.js';
import {createVehicleBattle} from './vehicle-event.js';
import {createWeaponModel} from './weapon-models.js';
import {createSurvivor,animateSurvivor} from './survivors.js';
import {createVehicleCinematic,VEHICLE_INTRO_DURATION,VEHICLE_OUTRO_DURATION} from './vehicle-cinematic.js';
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
import {createCampaign,shareText,formatTime,RANKS,SURVIVORS_PER_STAGE} from './campaign.js';
import {createControls,bindControls} from './controls.js';
import {endingFor,createEndingScene} from './ending.js';
import {createDifficulty,bindDifficulty} from './difficulty.js';
import {createProgress,nextStage,renderStageSelect} from './stage-select.js';
import {createGuide,needsKeyboardNote} from './guide.js';
import {createHitDirection} from './hit-direction.js';
import {createDisplay} from './display.js';
import {createUpgrades,renderUpgradeScreen} from './upgrades.js';
import {createStory,TRAVEL_DURATION,PROLOGUE_DURATION} from './story.js';
import {createPreferences,bindPreferences,showsSoundLab} from './preferences.js';
const campaign=createCampaign(),progress=createProgress(undefined,{finishedBefore:campaign.finishedBefore()}),controls=createControls(),difficulty=createDifficulty();

const $=id=>document.getElementById(id),nav=createNavigator(obstacles,300,1,.58,{minX:-35,maxX:35,minZ:-203,maxZ:23}),portrait=createPortrait($('reiPortrait'),$('portraitState')),audio=createAudio($('sound')),music=createMusic($('music'));
const fingerView=createFingerView(camera,{onTransform:()=>audio.play('transform_gun'),onEject:()=>audio.play('cartridge_eject'),onPump:()=>audio.play('shotgun_pump')});let missileCharge=0,missileCooldown=0;const MISSILE_DAMAGE_MULTIPLIER=2.4;
const meleeView=createMeleeView(camera,{onTransform:()=>audio.play('transform_melee')});scene.add(camera);const viewRig=new T.Group();camera.add(viewRig);viewRig.add(fingerView.root);const armView=createArmView(fingerView,meleeView,scene);
const actorPool=createActorBatchPool(scene);
const emberFields=createEmberFields(scene),contactShadows=createContactShadows(scene);
// Spider silk: for a while every step is heavy.
let webLeft=0;function webPlayer(time,notice=true){if(notice&&webLeft<=.4){notify('クモの糸。しばらく、動きが遅くなります。',2.5);audio.play('melee_kick')}webLeft=Math.max(webLeft,time)}
const hazards=createBossHazards(scene,nav,{hit:(amount,text,origin)=>hurtPlayer(amount,text,origin),stick:time=>webPlayer(time,false),sound:(kind,at)=>playEnemySound(kind,at),burst:(at,color,count)=>burst(at,color,count)});
const scenery=createStageScenery(scene,obstacles,worldBlockers);scenery.set(0);const exploration=createExploration(scene,obstacles,worldBlockers);exploration.reset(0,scenery.layout);let stageIndex=0,bossSpawned=false,testMode=false,warpResume=false;
let activeSurvivor=null,encounterState='waiting',encounterTime=0,routeTimer=0,routeStage='',routeWaypoint=null,entrySerial=0,vehicleDone=false,missileReadyLeft=0;
let crateHintShown=false;
let bossCinematic=null,rewardNoticeLeft=0,bossIntroLeft=0,bossCheckpoint=null,gateCheckpoint=null,bossApproach=null,grabbedBy=null,grabTick=0,grabImmunity=0,bossDefeat=null,pausedFrom='playing';
const display=createDisplay(renderer,$,{onSlow:()=>notify('動作が重いようです。PAUSEの「描画解像度」を下げると軽くなります。',6)});
const story=createStory($);let prologueTime=0,guideKey='',guideLeft=0;
// Someone still waiting on this side of the next closed gate. Each section holds one; the truck leaves the first behind.
function waitingSurvivor(){
 if(!exploration.enabled)return null;const open=exploration.checkpoints.filter(c=>c.open).length;
 return survivors.filter((s,i)=>!s.evacuated&&i<=open&&(i>0||!vehicleDone)).sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position))[0]||null;
}
let exitHintLeft=0;
// What Rei says about the next step, from the state of the mission.
function nextStep(){
 if(stage==='advance')return'生存者の反応があります。矢印の方へ、向かいます。';
 if(stage!=='extract')return'';
 if(waitingSurvivor())return'まだ、生存者がいます。先に、助けに行きます。';
 const c=exploration.enabled&&exploration.checkpoints.find(c=>!c.open);if(!c)return'道が開きました。この先へ、進みます。';
 const vehicle=c===exploration.checkpoints[0],place=vehicle?'救助車両':'ゲート';
 return c.collected?`${c.item.name}を確保。${place}へ、戻ります。`:c.seen?`${place}を動かすには、${c.item.name}が必要です。街の中を、探します。`:vehicle?'救助車両へ、向かいます。':'次のゲートへ、向かいます。';
}
function sayNext(){const text=nextStep();if(text)story.guide(text)}
const upgrades=createUpgrades();let upgradeDelay=0,upgradeReady=0,upgradeReason='';const magSize=()=>upgrades.mag(equipped.mag);
const guide=createGuide($),hitDirection=createHitDirection($);$('keyboardNote').hidden=!needsKeyboardNote();
const travel=createTravelScreen($('travelCanvas')),vehicleCinematic=createVehicleCinematic($('vehicleCinematicCanvas'));let travelTime=0,vehicleCinematicTime=0,vehicleImpact=false;
const vehicle=createVehicleBattle($('vehicleCanvas'),{overlay:$('vehicleOverlay'),getStage:()=>stageIndex,getDamageScale:()=>difficulty.damage,createActor:heavy=>body(heavy?'#b4a2d5':'#b3ce91',heavy?'#7893ae':'#c9a1c4'),onShot:()=>audio.play('shot_rifle'),onHit:(t,head)=>{playVehicleHit(t.obstacle?'metal_hit':head?'head':'hit',t);if(head&&!t.obstacle){headshots++;eventPortrait('headshot')}},onKill:t=>{kills++;chargeMissile('normal');playVehicleHit('kill',t)},onBounce:()=>audio.play('metal_hit'),onCorner:()=>audio.play('vehicle_skid'),onObstacle:()=>audio.play('enemy_windup'),onBreak:o=>{playVehicleHit('missile_boom',o);chargeMissile('normal')},onCrash:()=>audio.play('metal_break'),onDamage:(n,health)=>{audio.play('hurt');$('vehicleHP').textContent=Math.ceil(health)+' / 100';$('vehicleHPBar').style.width=health+'%';$('vehicleHPBar').parentElement.dataset.critical=health<=30?'yes':'no';if(health<=0){vehicle.stop();$('vehicleScreen').hidden=true;finish(false,'車両のHPがなくなりました。')}},onFinish:()=>{vehicleDone=true;$('vehicleScreen').hidden=true;state='vehicle_outro';vehicleCinematicTime=0;$('vehicleCinematicTitle').textContent='ARRIVAL / 車両停止';$('vehicleCinematic').hidden=false;vehicleCinematic.draw('stop',0)}});
function startVehicleEvent(){if(vehicleDone||state!=='playing')return;story.drop();vehicleDone=true;releaseGrab(false);mouseDown=false;keys={};state='vehicle_intro';vehicleCinematicTime=0;vehicleImpact=false;$('vehicleCinematicTitle').textContent='バリケードを突破';$('vehicleCinematic').hidden=false;vehicleCinematic.draw('break',0);$('mapPanel').hidden=true;$('crosshair').style.display='none';$('vehicleHP').textContent='100 / 100';$('vehicleHPBar').style.width='100%';$('vehicleHPBar').parentElement.dataset.critical='no';$('vehicleScreen').hidden=true;audio.play('warning');if(!document.pointerLockElement)lock()}
function addMissileCharge(amount){
 if(missileCharge===100||amount<=0)return;
 missileCharge=Math.min(100,missileCharge+amount*upgrades.charge);
 if(missileCharge>=100-1e-9){
  missileCharge=100;
  missileReadyLeft=3;$('missileReadyFX').hidden=false;
  audio.play('ready');audio.play('missile_ready');
  notify('足立ミサイル充填完了。Qキーで発射できます。',4);
 }
}
function chargeMissile(source='normal'){addMissileCharge(source==='missile'?5:20)}
let equipped=GUNS.arm,reserve=Infinity,gunDrops=[];
let meleeWeapon=null,pendingMelee=null,pendingPrimary=false,projectiles=[],bloom=0;
const player={position:new T.Vector3(0,0,17)},ray=new T.Raycaster(),clock=new T.Clock(),up=new T.Vector3(0,1,0);
const radio=new T.Vector3(0,0,12),exitPoint=new T.Vector3(0,0,21);
let state='intro',stage='advance',enemies=[],survivors=[],effects=[],pickups=[],keys={},mouseDown=false,dragLook=false,pointerFallback=false;
let yaw=0,pitch=0,hp=100,ammo=18,kills=0,headshots=0,rescued=0,elapsed=0,missionTime=0;
let shotTimer=0,reloadTimer=0,meleeTimer=0,meleeAnim=0,hurtTimer=0,groundY=0,vertical=0,hitTimer=0,hitStop=0,recoil=0,shake=0;
let jumpAirborne=false,thrusterTimer=0,footstepTimer=0,staggerTime=0,rotarySpeed=0;const staggerVelocity=new T.Vector3();
const damagePopups=Array.from({length:16},(_,i)=>({el:$('damagePopup'+i),life:0,point:null,drift:0}));let nextDamagePopup=0;
function clearDamagePopups(){for(const popup of damagePopups){popup.life=0;popup.el.hidden=true}nextDamagePopup=0}
function showDamagePopup(amount,point,head,follow=null){const popup=damagePopups[nextDamagePopup++%damagePopups.length];popup.life=.9;popup.point=point.clone();popup.follow=follow;popup.offset=follow?point.clone().sub(follow.position):null;popup.drift=((nextDamagePopup-1)%5-2)*23;popup.row=Math.floor((nextDamagePopup-1)/5)%3;popup.el.dataset.head=head?'yes':'no';popup.el.textContent=String(Number(amount.toFixed(2)));if(head)popup.el.innerHTML=String(Number(amount.toFixed(2)))+'<small>HEADSHOT</small>';popup.el.hidden=false}
function updateDamagePopups(dt){for(const popup of damagePopups){if(popup.life<=0)continue;popup.life=Math.max(0,popup.life-dt);if(!popup.life){popup.el.hidden=true;continue}const point=(popup.follow?popup.follow.position.clone().add(popup.offset):popup.point.clone()).project(camera);if(point.z< -1||point.z>1||(!popup.follow&&(Math.abs(point.x)>1.15||Math.abs(point.y)>1.15))){popup.el.hidden=true;continue}popup.el.hidden=false;const age=1-popup.life/.9,scale=age<.12?.65+age*4.2:1;popup.el.style.left=(popup.follow?T.MathUtils.clamp((point.x+1)*50,10,90):(point.x+1)*50)+'%';popup.el.style.top=(popup.follow?T.MathUtils.clamp((1-point.y)*50,12,75):(1-point.y)*50)+'%';popup.el.style.transform=`translate(calc(-50% + ${popup.drift*(.7+age*.3)}px),calc(-50% - ${age*55+popup.row*14}px)) scale(${scale}) rotate(${popup.drift*.22}deg)`;popup.el.style.opacity=String(Math.min(1,popup.life/.2))}}

let waveTimer=12,toastTimer=0,isMoving=false,isRunning=false,portraitEvent='',portraitEventTimer=0,turn=0,reducedMotion=false,hudTimer=0;
const hitFlashMaterial=new T.MeshBasicMaterial({color:'#fff0c9'});
const STREET_WAVES = [
 ['walker','heavy','spitter','district-creature','cyclist','flanker','walker','runner','walker'],
 ['charger','district-creature','spitter','cyclist','flanker','walker','runner','walker'],
 ['heavy','district-creature','spitter','cyclist','runner','charger','walker','runner']
];
const KEY_COUNTERATTACK = ['heavy','spitter','flanker','walker'];
const ENEMY_TYPES={spider:{hp:1.35,speed:2.7,damage:8,windup:.62,label:'SPIDER'},bird:{hp:1.25,speed:2.8,damage:8,windup:.73,label:'RAPTOR'},walker:{hp:2,speed:1.2,damage:12,windup:.85,color:'#8c9a7a',shirt:'#56606f',label:'WALKER'},runner:{hp:1.5,speed:2.35,damage:9,windup:.65,color:'#a3a58a',shirt:'#7e4636',label:'RUNNER'},heavy:{hp:5,speed:.9,damage:20,windup:1.1,color:'#7d8873',shirt:'#353e4a',label:'HEAVY'},flanker:{hp:2,speed:1.95,damage:10,windup:.7,color:'#9c9488',shirt:'#4a3f55',label:'FLANKER'},spitter:{hp:2,speed:1.35,damage:8,windup:1.05,color:'#8fa06a',shirt:'#535c40',label:'SPITTER'},charger:{hp:3,speed:1.35,damage:17,windup:.95,color:'#a08a78',shirt:'#5e3430',label:'CHARGER'},cyclist:{hp:1.7,speed:3.3,damage:11,windup:.75,color:'#98a07c',shirt:'#3f6f8c',label:'CYCLIST'},warden:{hp:32,speed:1.5,damage:14,windup:.95,color:'#7f8a76',shirt:'#3c4650',label:'GATE WARDEN'},ringleader:{hp:27,speed:4.1,damage:13,windup:.85,color:'#a09a78',shirt:'#7d2a20',label:'DEADLINE RIDER'}};

const glowMats={};function glowBall(parent,r,color,x,y,z,sx=1,sy=1,sz=1){const m=ball(parent,r,color,x,y,z,sx,sy,sz);m.material=glowMats[color]??=new T.MeshBasicMaterial({color});return m}
function glowBox(parent,w,h,d,color,x,y,z){const m=box(parent,w,h,d,color,x,y,z);m.material=glowMats[color]??=new T.MeshBasicMaterial({color});return m}
// Zombies: sick skin, glowing sunken eyes, slack jaw, blood and torn clothes.
// The survivors are built in survivors.js, with soft shapes and clean colours.
function body(color,shirt){
 const g=new T.Group();g.rotation.order='YXZ';box(g,.62,.7,.36,shirt,0,1.16,0);box(g,.6,.16,.4,'#2b2f36',0,.78,0);box(g,.56,.54,.49,color,0,1.82,0);
 {
  for(const side of [-1,1]){box(g,.18,.12,.03,'#1b181e',side*.14,1.86,-.252);glowBox(g,.075,.055,.03,'#ffd27a',side*.135,1.858,-.266)}
  box(g,.27,.13,.03,'#2a1416',0,1.67,-.255);box(g,.2,.03,.03,'#cfc7ad',0,1.715,-.268);box(g,.05,.1,.03,'#5b1d1f',.09,1.62,-.258);
  box(g,.12,.08,.03,'#5b1d1f',-.17,1.97,-.256);box(g,.34,.1,.34,'#2f2a28',-.07,2.12,.04);
  box(g,.24,.18,.03,'#5b1d1f',-.12,1.3,-.19);box(g,.17,.21,.03,color,.15,1.04,-.19);box(g,.1,.06,.03,'#5b1d1f',.17,.95,-.192);
 }
 const legs=[],arms=[];
 for(const side of [-1,1]){const leg=new T.Group();leg.position.set(side*.18,.78,0);g.add(leg);box(leg,.23,.62,.25,'#2c3340',0,-.31,0);box(leg,.26,.14,.36,'#1e232b',0,-.71,-.04);if(side>0)box(leg,.235,.16,.04,'#5b1d1f',0,-.42,-.12);legs.push(leg);
  const arm=new T.Group();arm.position.set(side*.42,1.42,0);g.add(arm);box(arm,.19,.5,.23,shirt,0,-.3,0);box(arm,.17,.22,.21,color,0,-.44,0);const fist=box(arm,.22,.18,.24,color,0,-.61,0);arm.userData.fist=fist;arms.push(arm);arm.rotation.x=1.05;arm.rotation.z=side*(.04+Math.random()*.1)}
 const head=new T.Group();head.position.set(0,1.82,0);g.add(head);for(const part of [...g.children])if(part.isMesh&&part.position.y>=1.6)head.attach(part);head.rotation.z=(Math.random()-.5)*.44;g.userData={legs,arms,head};scene.add(g);return g;
}
function ring(pos,color,radius){const m=new T.Mesh(new T.RingGeometry(radius-.045,radius,48),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.copy(pos);m.position.y=.04;scene.add(m);return m}
const radioRing=ring(radio,'#7edbcf',3.9),exitRing=ring(exitPoint,'#ffc16d',3.4);
const antenna=new T.Group();scene.add(antenna);box(antenna,.8,.7,.6,'#608f9d',2.1,.4,12);cyl(antenna,.035,.04,2.3,'#c0d8de',2.1,1.6,12);ball(antenna,.09,'#ffe6a2',2.1,2.85,12);
const exitLight=new T.PointLight('#a4eccc',8,9,1.3);exitLight.position.set(0,3,21);scene.add(exitLight);
const scanLight=new T.PointLight('#9ddfd7',5,8,1.3);scene.add(scanLight);
const blastLight=new T.PointLight('#ffcc7f',0,8,1.2);scene.add(blastLight);let blastFlashLeft=0,landDip=0,lean=0;const impactFx=createImpactFx(scene);

const bossSupply=createBossSupply(scene,nav,p=>dropWeapon(p,true,2.8),()=>{audio.play('ready');notify((rescued?`救助した${rescued}人の手配で、`:'救助車両から')+'補給ドローン接近。近くに武器を投下します。',4)},()=>rescued);const endingScene=createEndingScene($('endingScene'));
const props=createDestructibles(scene,obstacles,worldBlockers,p=>{if(p.hp>0)playEnemySound(p.kind==='crate'?'wood_hit':'bin_hit',p.g.position);burst(p.g.position.clone().add(new T.Vector3(0,p.h*.65,0)),p.kind==='crate'?'c6a06e':'c8d5dc',4)},(p,point)=>{burst(point,p.kind==='crate'?'b9915d':'82abb0',20);playEnemySound(p.kind==='crate'?'crate_break':'bin_break',point);for(const actor of [...enemies,...survivors]){actor.path=[];actor.repath=0}const dropped=dropWeapon(point);if(!dropped)notify(p.kind==='crate'?'木箱を破壊。通路を確保しました。':'ゴミ箱を破壊。通路を確保しました。')});
function notify(text,duration=2.5){$('toast').textContent=text;$('toast').style.opacity=1;toastTimer=duration}
function eventPortrait(kind){portraitEvent=kind;portraitEventTimer=1.3}
function disposeObject(g){g.userData.cleanupEntry?.();actorPool.remove(g);for(const entry of g.userData.flashMeshes||[])entry.m.material=entry.material;scene.remove(g);g.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.userData.ownMaterial)m.material.dispose()})}
function clearBossDefeat(){if(bossDefeat){disposeObject(bossDefeat.actor.g);bossDefeat=null}}
function clearEffects(){clearBossDebris();for(const e of effects)disposeObject(e.m);effects=[]}
function burst(pos,color,count=10){let excess=effects.filter(e=>e.v&&!e.fragment).length+count-280;for(let i=0;excess>0&&i<effects.length;){if(effects[i].v&&!effects[i].fragment){disposeObject(effects[i].m);effects.splice(i,1);excess--}else i++}for(let i=0;i<count;i++){const m=box(scene,.075,.075,.075,i%3?'#'+color: '#fff1ac',pos.x,pos.y,pos.z);m.castShadow=false;m.receiveShadow=false;effects.push({m,life:.4+Math.random()*.4,maxLife:.8,v:new T.Vector3((Math.random()-.5)*4,Math.random()*3+1,(Math.random()-.5)*4)})}}
function flashText(text,head=false){$('hit').textContent=head?'✦':'×';$('hit').style.color=head?'#ffe19a':'#b8ffdf';$('hit').style.display='block';$('damageNumber').textContent=text;$('damageNumber').style.opacity=1;hitTimer=.28}
function setCamera(){
 const bob=isMoving&&!reducedMotion&&groundY===0?Math.sin(elapsed*(isRunning?14:10))*.012:0;
 camera.position.copy(player.position);camera.position.y=1.68+groundY+bob-(reducedMotion?0:landDip);
 const jitter=!reducedMotion?shake:0;camera.rotation.set(-pitch+recoil+(Math.random()-.5)*jitter,yaw+(Math.random()-.5)*jitter*.5,reducedMotion?0:lean,'YXZ');
 camera.fov=T.MathUtils.lerp(camera.fov,controls.fov+(isRunning&&!reducedMotion?5:0),.12);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
// Shinjuku's dead are charred with live embers; Asakusa's are caked in ash.
function districtTint(color){const tint=[,['#241c1c',.42],['#b3b0aa',.46],['#1d5a5c',.42],['#4a3236',.36]][stageIndex];return tint?'#'+new T.Color(color).lerp(new T.Color(tint[0]),tint[1]).getHexString():color}
function districtMarks(g){
 if(stageIndex===1){glowBox(g,.05,.3,.02,'#ff7a2a',-.2,1.14,-.2);glowBox(g,.18,.05,.02,'#ffb347',-.12,1.02,-.2);glowBox(g,.05,.22,.02,'#ff7a2a',.24,1.33,-.2)}
 if(stageIndex===2){for(const side of [-1,1])box(g,.24,.07,.38,'#c9c6c0',side*.26,1.54,0);const cap=box(g,.5,.05,.46,'#c9c6c0',0,2.18,.01);g.userData.head.attach(cap)}
  // Drowned in Machida: weeds and glowing drips. In Adachi: burnt by fireworks that still glitter.
  if(stageIndex===3){for(const [x,y,h] of [[-.22,1.2,.5],[.1,1.3,.34],[.25,1.02,.44]])box(g,.06,h,.03,'#2f6b4a',x,y,-.2);glowBox(g,.05,.13,.02,'#6ff0dc',-.06,.98,-.2);const weed=box(g,.56,.08,.5,'#2f6b4a',0,2.14,0);g.userData.head.attach(weed)}
  if(stageIndex===4){for(const [x,y,c] of [[-.2,1.36,'#ff6f7d'],[-.08,1.22,'#ffd36a'],[.06,1.1,'#7fe8dc'],[.2,1.3,'#ffd36a'],[.24,1,'#ff6f7d'],[-.24,1.02,'#fff0cf']])glowBox(g,.055,.055,.02,c,x,y,-.2);box(g,.3,.24,.03,'#2a2024',.12,1.18,-.19)}
}
function spawnEnemy(x,z,type='walker',boss=false){
 const spec=ENEMY_TYPES[type],creature=type==='spider'||type==='bird';
 const g=creature?createCreature(type,boss):body(districtTint(spec.color),districtTint(spec.shirt));if(!creature)districtMarks(g);
 if(creature)scene.add(g);
 g.position.set(x,0,z);nav.resolve(g.position,.55);
 const headDetail=(part,name)=>{part.name=name;g.userData.head.attach(part)};
 // Each type reads by silhouette first, colour second.
 if(type==='flanker'){g.scale.set(.9,1.06,.9);headDetail(box(g,.62,.24,.56,'#2f2836',0,2.1,.05),'flanker-face-detail');box(g,.6,.5,.12,'#2f2836',0,1.82,.3);for(const arm of g.userData.arms)for(const k of [-1,0,1])box(arm,.045,.2,.045,'#d8d0bd',k*.07,-.78,-.04)}
 if(type==='spitter'){headDetail(glowBall(g,.2,'#a6dc55',0,1.62,-.21,1.15,.85,.95),'spitter-mask');headDetail(glowBox(g,.09,.16,.04,'#c8f56a',.04,1.6,-.42),'spitter-mask-detail');ball(g,.3,'#6f7c4c',0,1.06,-.14,1.05,1,.75)}
 if(type==='charger'){box(g,.98,.28,.58,'#454a54',0,1.52,.02);box(g,.5,.2,.4,'#3a3e47',0,1.25,.12);for(const side of [-1,1]){headDetail(box(g,.08,.26,.1,'#d9cfb8',side*.2,2.2,.02),'charger-head-detail');box(g,.32,.1,.32,'#454a54',side*.48,1.66,.02)}g.userData.head.position.z=-.07;g.userData.head.position.y=1.76;for(const arm of g.userData.arms)arm.scale.set(1.25,1.08,1.25)}
 if(type==='runner'){g.scale.set(.9,1.02,.9);box(g,.5,.34,.16,'#5b3027',0,1.92,.3);box(g,.5,.1,.42,'#5b3027',0,1.47,.02)}
 if(type==='heavy'){g.scale.set(1.15,1.12,1.15);box(g,.82,.56,.44,'#262c35',0,1.18,0);for(const side of [-1,1])box(g,.26,.14,.3,'#262c35',side*.42,1.55,0);headDetail(box(g,.62,.22,.56,'#22272f',0,2.12,.02),'heavy-helmet');headDetail(glowBox(g,.48,.09,.03,'#6fa7b8',0,2.03,-.3),'heavy-visor')}
 const wheeled=type==='cyclist'||type==='ringleader';
 if(wheeled){headDetail(box(g,.6,.17,.56,type==='cyclist'?'#d9a23a':'#26282c',0,2.15,0),'rider-helmet');headDetail(box(g,.5,.05,.16,'#26282c',0,2.08,-.34),'rider-peak');if(type==='cyclist'){box(g,.56,.52,.32,'#35805f',0,1.24,.36);box(g,.58,.07,.34,'#e9e2cf',0,1.3,.36)}else headDetail(glowBox(g,.5,.08,.03,'#ff6a4a',0,1.9,-.285),'rider-visor')}
 if(type==='warden'){for(const side of [-1,1]){box(g,.34,.16,.46,'#4b565e',side*.44,1.56,0);box(g,.14,.3,.14,'#e3b93a',side*.24,1.24,-.19)}box(g,.72,.16,.44,'#23282c',0,.84,0);headDetail(box(g,.64,.2,.6,'#e3b93a',0,2.13,0),'warden-hat');headDetail(box(g,.7,.05,.72,'#b98f24',0,2.03,-.04),'warden-brim');headDetail(glowBox(g,.16,.11,.05,'#fff3bd',0,2.15,-.32),'warden-lamp')}
 if(type==='warden'||type==='ringleader')g.scale.setScalar(1.34);
 const e={g,type,creature,...spec,maxHp:spec.hp,stun:0,windupLeft:0,cooldown:1,attackTarget:null,path:[],repath:0,phase:Math.random()*6,flankSign:Math.random()<.5?-1:1,chargeLeft:0,chargeDir:null,chargeHit:false};
 e.warning=ring(g.position,'#ffad6d',1.12);e.warning.visible=false;e.warning.userData.ownMaterial=true;if(wheeled){e.ride=.2*g.scale.y;e.gear=e.bike=bicycle(type==='ringleader');e.gear.position.y=-.2;g.add(e.gear);g.position.y=e.ride}if(type==='warden'){e.gear=e.shield=gateShield();e.shieldHp=34;g.add(e.gear)}
 if(type==='warden'||type==='ringleader')e.mid=true;if(wheeled||e.shield){e.rushSpeed=type==='warden'?8:type==='cyclist'?9.5:11;e.rushTime=type==='warden'?.8:.95}
 if(type==='charger'||e.gear)e.chargeTelegraph=createChargeTelegraph(e.warning);
 e.hp*=3;e.damage*=1.2;e.maxHp=e.hp;if(stageIndex>0){const {threat,speed}=STAGES[stageIndex];e.hp*=1+threat*.22;e.maxHp=e.hp;e.speed*=speed;e.damage+=threat*2}initLimbs(e);enemies.push(e);actorPool.add(g);return e;
}
// One strong zombie waits beyond the second gate. It can be fought or run from; beating it pays.
function spawnMidBoss(){
 const mid=MID_BOSSES[stageIndex],route=nav.findPath(player.position,exploration.checkpoints[2].itemPoint);let from=player.position.clone().setY(0),left=17,at=null;
 for(const p of route){const to=new T.Vector3(p.x,0,p.z),length=to.distanceTo(from);if(length>=left){at=from.clone().lerp(to,left/length);break}left-=length;from=to}
 at??=from.distanceTo(player.position)>8?from:player.position.clone().add(new T.Vector3(0,0,-11));
 const e=spawnEnemy(at.x,at.z,mid.type);e.midName=mid.name;e.cooldown=2;playEnemySound('boss_roar',e.g.position);notify('強い反応：'+mid.name+(e.shield?'。盾は銃弾を防ぎます。頭か、攻撃の直後を狙ってください。':'。走り抜けたあとが、撃つ機会です。'),5);return e;
}
// The bike or the shield is lost: what is left fights on foot like the others.
function dropGear(e){
 const gear=e.gear;if(!gear)return;for(const entry of e.flashMeshes||[])entry.m.material=entry.material;e.flashMeshes=null;e.g.userData.flashMeshes=null;
 const away=e.g.position.clone().sub(player.position).setY(0).normalize();for(const child of gear.children)throwFragment(child,away,false);
 gear.removeFromParent();gear.traverse(m=>{m.geometry?.dispose();if(m.userData.ownMaterial)m.material.dispose()});
 e.g.userData.shieldBounds=null;e.g.position.y=0;e.gear=e.bike=e.shield=null;e.ride=0;e.windupLeft=e.chargeLeft=0;e.warning.visible=false;e.cooldown=1.2;e.type=e.mid?'heavy':'walker';e.speed=e.mid?2:1.3;e.attackMode='';
 playEnemySound('metal_break',e.g.position);
}
function hitShield(e,amount,point){e.shieldHp-=amount;burst(point,'d5dde0',5);playEnemySound('metal_hit',point);flashText('GUARDED');if(e.shieldHp<=0){dropGear(e);notify('盾を破壊。今なら、全身に当たります。',3)}}
const SHIELD_UP=new T.Box3(new T.Vector3(-.55,.14,-.74),new T.Vector3(.55,1.58,-.54));
function poseGear(e,moving){
 const g=e.g,{arms,legs}=g.userData;
 if(e.bike){legs.forEach((leg,i)=>leg.rotation.x=.62+Math.sin(elapsed*(moving?13:2)+i*Math.PI)*(moving?.5:.08));arms.forEach(arm=>{arm.rotation.x=1.02;arm.position.y=1.42;arm.position.z=0});return}
 // The shield swings aside for an attack and comes back with the next breath.
 const guard=e.windupLeft<=0&&!(e.cooldown>1.1)&&e.chargeLeft<=0,bash=e.chargeLeft>0;
 g.userData.shieldBounds=guard||bash?SHIELD_UP:null;const s=e.shield;s.position.x=T.MathUtils.lerp(s.position.x,guard||bash?0:.78,.2);s.position.y=T.MathUtils.lerp(s.position.y,.86,.3);s.position.z=T.MathUtils.lerp(s.position.z,guard||bash?-.64:-.2,.2);s.rotation.y=T.MathUtils.lerp(s.rotation.y,guard||bash?0:-1.1,.2);
 arms.forEach((arm,i)=>{arm.rotation.x=e.attackMode==='stomp'&&e.windupLeft>0&&i===0?2.5:1.15;arm.position.y=1.42;arm.position.z=0});legs.forEach((leg,i)=>leg.rotation.x=moving?Math.sin(elapsed*(bash?13:6)+i*Math.PI)*.45:0);
}
// Riders and the gate warden: a straight rush, then an opening. The two strong ones have a second attack.
function updateGeared(e,dt){
 const g=e.g,t=enemyTarget(e),to=t.position.clone().sub(g.position).setY(0),dist=to.length(),hurt=(amount,text)=>t.kind==='player'?hurtPlayer(amount,text,g.position):hurtSurvivor(t.s,amount);
 if(e.chargeLeft>0){
  e.chargeLeft=Math.max(0,e.chargeLeft-dt);const before=g.position.clone();g.position.addScaledVector(e.chargeDir,e.rushSpeed*dt);nav.resolve(g.position,.5);const stuck=g.position.distanceTo(before)<dt*3;if(stuck)e.chargeLeft=0;
  if(!e.chargeHit&&groundY<1.1&&chargeContact(before.clone().setY(0),g.position.clone().setY(0),t.position,1.35,nav)){e.chargeHit=true;hurt(e.damage,e.bike?'自転車の突進が命中。横へよけてください。':'盾の突進が命中。横へよけてください。')}
  if(e.chargeLeft<=0){e.cooldown=e.mid?2.1:2.6;if(stuck&&e.mid){e.cooldown=2.8;playEnemySound('metal_hit',g.position);burst(g.position.clone().setY(1),'c9c6bc',14)}}
  g.rotation.y=Math.atan2(-e.chargeDir.x,-e.chargeDir.z);poseGear(e,true);return;
 }
 if(e.windupLeft>0){
  e.windupLeft=Math.max(0,e.windupLeft-dt);e.warning.visible=true;e.warning.scale.setScalar(e.attackMode==='stomp'?2.2:.9+Math.sin(elapsed*22)*.15);e.chargeTelegraph?.update(e,elapsed);poseGear(e,false);if(e.windupLeft>0)return;
  e.warning.visible=false;
  if(e.attackMode==='charge'){e.chargeLeft=e.rushTime;e.chargeHit=false;playEnemySound(e.mid?'metal_break':'metal_hit',g.position)}
  else if(e.attackMode==='stomp'){hazards.wave(g.position,{max:8.5,speed:6.5,damage:e.damage*.9,text:'門番の衝撃波が命中。ジャンプで越えられます。'});playEnemySound('hammer_impact',g.position);e.cooldown=2.5}
  else{for(const [i,[x,z]] of [[0,0],[2.5,1.4],[-2.2,-1.9]].entries())hazards.strike(t.position.clone().setY(0).add(new T.Vector3(x,0,z)),{radius:1.55,delay:1+i*.25,damage:e.damage*.9,kind:'parcel',text:'荷物が爆発。予告円の外へ。'});playEnemySound('transform_melee',g.position);e.cooldown=2.5}
  return;
 }
 const clear=nav.lineClear(g.position,t.position,0);
 if(e.cooldown===0&&clear&&dist<(e.mid?14:12)&&(dist>2.4||e.mid)){
  e.attackCycle=(e.attackCycle||0)+1;e.attackMode=e.shield&&(dist<3.4||dist<7&&e.attackCycle%2===0)?'stomp':e.type==='ringleader'&&e.attackCycle%2===0?'parcel':e.shield&&dist>10?'':'charge';
  if(e.attackMode){e.windupLeft=e.windup;e.chargeDir=dist>.05?to.clone().normalize():new T.Vector3(0,0,1);g.rotation.y=Math.atan2(-e.chargeDir.x,-e.chargeDir.z);playEnemySound('enemy_windup',g.position);poseGear(e,false);return}
 }
 // Riders circle and never stop beside their target; the warden walks straight up.
 let goal=t.position,stop=1.9;if(e.bike&&dist<11){const away=to.clone().normalize().negate(),side=new T.Vector3(-away.z,0,away.x).multiplyScalar(e.flankSign);goal=t.position.clone().addScaledVector(away,5.5).addScaledVector(side,5);nav.resolve(goal,.6);stop=.8}
 const moved=moveEntity(e,goal,e.speed,dt,stop);if(!moved&&dist>.1)g.rotation.y=Math.atan2(-to.x,-to.z);if(!moved&&e.bike)e.flankSign*=-1;poseGear(e,moved);
}
function rewardMidBoss(e){const at=e.g.position.clone().setY(0);dropWeapon(at,true);const g=createRepairItem(REPAIR_ITEMS[0]);scene.add(g);g.position.copy(at).add(new T.Vector3(1.6,0,0));nav.resolve(g.position,.35);pickups.push(g);addMissileCharge(50);notify((e.midName||'強敵')+' を撃破。武器と修理部品を落としました。',4)}
function hiddenFromPlayer(p,extra=null){const from=player.position.clone().add(new T.Vector3(0,1.6+groundY,0));return [.7,1.65].every(y=>{const v=p.clone().add(new T.Vector3(0,y,0)).sub(from),len=v.length(),ray=new T.Raycaster(from,v.normalize(),0,Math.max(0,len-.25));return ray.intersectObjects(extra?[...worldBlockers,extra]:worldBlockers,true).length>0})}
// Each entrance is temporary and owns its scenery; ending or killing the
// actor removes every piece and blocker without changing the permanent maze.
function startEnemyEntry(e,kind,hole=null){
 e.entryKind=kind;
 if(kind==='manhole'){
  hole.occupied=true;
  const origin=hole.origin;
  e.g.position.copy(origin).setY(-2.1);
  e.g.visible=false;
  const cleanup=()=>{hole.occupied=false;e.g.userData.cleanupEntry=null};
  e.g.userData.cleanupEntry=cleanup;
  e.entry={kind,hole,time:0,duration:1.8,origin,cleanup};
  return;
 }
 if(kind==='crawl'){e.initialCrawler=true;e.speed*=.55;e.crawl=1;e.g.rotation.x=-1.28;e.g.userData.head.rotation.x=1.28;e.g.position.y=.18;return}const root=new T.Group();scene.add(root);const origin=e.g.position.clone(),towards=player.position.clone().sub(origin).setY(0).normalize();if(towards.lengthSq()<.01)towards.set(0,0,1);let panel=null;
 if(kind==='wall'){root.position.copy(origin).addScaledVector(towards,.7);root.rotation.y=Math.atan2(towards.x,towards.z);panel=box(root,2.2,2.45,.25,'#625e61',0,1.22,0);for(let row=0;row<3;row++)for(let col=0;col<3;col++)box(root,.62,.07,.03,'#aaa18e',-.7+col*.7,.48+row*.65,.14);worldBlockers.push(panel);e.g.visible=false}
 if(kind==='roof')e.g.position.y=5;
 let cleaned=false;const removeRoot=()=>{if(cleaned)return;cleaned=true;if(panel){const i=worldBlockers.indexOf(panel);if(i>=0)worldBlockers.splice(i,1);panel=null}root.removeFromParent();root.traverse(m=>{if(m.geometry)m.geometry.dispose()});e.g.userData.cleanupEntry=null};e.g.userData.cleanupEntry=removeRoot;e.entry={kind,time:0,duration:kind==='wall'?1.05:1.15,root,origin,towards,broken:false,cleanup:removeRoot};
}
function updateEnemyEntry(e,dt){const p=e.entry;if(!p)return false;if(p.delay>0){p.delay=Math.max(0,p.delay-dt);return true}p.time+=dt;const u=Math.min(1,p.time/p.duration);if(p.kind==='wall'){if(!p.broken&&p.time>=.42){p.broken=true;p.cleanup();e.g.visible=true;playEnemySound('wood_break',p.origin);burst(p.origin.clone().add(new T.Vector3(0,1,0)),'b5aa98',28)}if(p.broken){e.g.position.copy(p.origin).addScaledVector(p.towards,Math.min(.6,(p.time-.42)*1.2));nav.resolve(e.g.position,.46)}}else if(p.kind==='manhole'){const {hole}=p;
  if(!hole.used){hole.used=true;playEnemySound('metal_hit',p.origin)}
  const opening=T.MathUtils.smoothstep(u,0,.42);
  hole.lid.position.set(p.origin.x+opening*.96,.10+Math.sin(opening*Math.PI)*.24,p.origin.z);
  hole.lid.rotation.z=Math.sin(opening*Math.PI)*.68;
  e.g.visible=u>=.36;
  e.g.position.y=-2.1*(1-T.MathUtils.smoothstep(u,.36,1))}else{e.g.position.y=5*(1-u)*(1-u);e.g.userData.arms.forEach((arm,i)=>arm.rotation.x=1.4+Math.sin(u*8+i)*.25)}if(u<1)return true;e.g.position.y=0;e.g.visible=true;p.cleanup();e.entry=null;e.cooldown=.6;if(p.kind==='roof'){playEnemySound('metal_hit',p.origin);burst(e.g.position.clone().add(new T.Vector3(0,.2,0)),'9c9b93',12)}return false}
function spawnGroup(count, roster=STREET_WAVES[Math.floor(entrySerial/5)%STREET_WAVES.length]){
 scene.updateMatrixWorld(true);const points=[];for(const dz of [-30,-22,-16,-10,10,16,22,30])for(const dx of [-30,-24,-18,-12,-6,0,6,12,18,24,30]){const p=new T.Vector3(player.position.x+dx,0,Math.max(-198,Math.min(17,player.position.z+dz)));nav.resolve(p,.55);const distance=p.distanceTo(player.position);if(distance<9||enemies.some(e=>e.g.position.distanceTo(p)<1.4))continue;const hidden=hiddenFromPlayer(p);if(hidden||(distance>12&&distance<25&&nav.lineClear(p,player.position,0)))points.push({p,hidden})}
 let spawned=0;while(spawned<count&&points.length&&enemies.length<28+STAGES[stageIndex].threat*4){
  const slotType=roster[spawned%roster.length];
  const type=slotType==='district-creature'?(c=>c?c[Math.floor(Math.random()*c.length)]:'runner')(STAGES[stageIndex].creature):slotType==='cyclist'&&enemies.filter(e=>e.bike).length>2?'runner':slotType;
  // Put blocking enemies closer and give ranged enemies room behind them.
  const preferred=points.filter(({p})=>type==='spitter'?p.distanceTo(player.position)>=15:type==='heavy'||type==='charger'?p.distanceTo(player.position)<15:true);
  const pool=preferred.length?preferred:points;
  const slot=pool[Math.floor(Math.random()*pool.length)];
  const {p,hidden}=slot;points.splice(points.indexOf(slot),1);if(enemies.some(e=>e.g.position.distanceTo(p)<1.4)||!nav.findPath(p,player.position).length)continue;let kind=['wall','manhole','roof','crawl','normal'][entrySerial++%5];if(!hidden&&(kind==='normal'||kind==='crawl'))kind='manhole';if((type==='bird'||type==='spider')&&kind==='crawl')kind=hidden?'normal':'wall';if(type==='cyclist')kind=hidden?'normal':'wall';if(kind==='roof'&&!obstacles.some(o=>{const dx=Math.max(0,Math.abs(p.x-o.x)-o.w/2),dz=Math.max(0,Math.abs(p.z-o.z)-o.d/2);return o.w>3&&o.d>3&&Math.hypot(dx,dz)<3.2}))kind='manhole';let spawn=p,hole=null;
  if(kind==='manhole'){
   hole=[...scenery.manholes].sort((a,b)=>a.origin.distanceToSquared(p)-b.origin.distanceToSquared(p)).find(h=>{
    const distance=h.origin.distanceTo(player.position);
    return !h.occupied&&!h.used&&distance>=9&&distance<=34
     &&!enemies.some(e=>e.g.position.distanceToSquared(h.origin)<2.25)
     &&nav.resolve(h.origin.clone(),.55).distanceToSquared(h.origin)<.015
     &&nav.findPath(h.origin,player.position).length;
   });
   if(hole)spawn=hole.origin;
   else kind=hidden?'normal':'wall';
  }
  const e=spawnEnemy(spawn.x,spawn.z,type);if(kind!=='normal'){startEnemyEntry(e,kind,hole);if(e.entry)e.entry.delay=.3+spawned*.4}spawned++}
}
function spawnSurvivors(){const first=STAGES[stageIndex].survivors[0],locations=[new T.Vector3(first[0],0,first[1]),scenery.layout.cell((stageIndex+2)%5,5),scenery.layout.cell((stageIndex+4)%5,9)];for(let i=0;i<locations.length;i++){const g=createSurvivor(stageIndex,i);scene.add(g);g.position.copy(locations[i]).setY(0);nav.resolve(g.position,.4);const marker=ring(g.position,'#b7f7dc',1.15),s={g,hp:100,rescued:false,evacuated:false,failed:false,started:false,leaveIn:0,path:[],repath:0,marker,name:'生存者'+(i+1),hurt:0,phase:i,fleeTimer:0,fleeGoal:null,origin:g.position.clone()};survivors.push(s);actorPool.add(g);for(const [dx,dz] of [[-2.3,-1.9],[2.3,-1.9],[0,2.4]]){const pos=nav.resolve(g.position.clone().add(new T.Vector3(dx,0,dz)),.5),e=spawnEnemy(pos.x,pos.z,'walker');e.ambush=true;e.encounterAttacker=true;e.encounterSurvivor=s;e.damage=6;e.cooldown=1.4}}}
function dropWeapon(point,guaranteed=false,dropHeight=0){const id=rollGun()||(guaranteed?['rifle','shotgun','heavy'][Math.floor(Math.random()*3)]:null);if(!id)return;const spec=GUNS[id],g=new T.Group();const model=createWeaponModel(id,spec.color);model.position.y=.85;model.scale.setScalar(1.15);g.add(model);const halo=new T.Mesh(new T.RingGeometry(.5,.65,24),new T.MeshBasicMaterial({color:spec.color,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide}));halo.rotation.x=-Math.PI/2;halo.position.y=.04;halo.userData.ownMaterial=true;g.add(halo);g.position.copy(point).setY(dropHeight);scene.add(g);gunDrops.push({g,id,life:60,fallVelocity:0});notify(spec.label+'が出現。近づくと装備します。');return id}
function grantWeapon(id){const spec=GUNS[id];if(equipped.id===id){reserve+=spec.mag+spec.reserve;audio.play('ready');return spec.label+'の弾を補充 / '+(spec.mag+spec.reserve)+'発'}equipped=spec;rotarySpeed=0;ammo=magSize();reserve=spec.reserve;reloadTimer=0;pendingPrimary=false;fingerView.reset();fingerView.setWeapon?.(id);audio.play('ready');return spec.label+'を装備 / '+(ammo+reserve)+'発'}
function showRescueReward(message){$('rewardText').textContent=message;$('rewardNotice').hidden=false;rewardNoticeLeft=4.5;notify('救助のお礼：'+message+'。ボス戦の補給も早く届きます。',4.5)}
function updateGunDrops(dt){for(let i=gunDrops.length-1;i>=0;i--){const d=gunDrops[i];d.life-=dt;d.g.rotation.y+=dt;if(d.g.position.y>0){d.fallVelocity=(d.fallVelocity||0)+9.8*dt;d.g.position.y=Math.max(0,d.g.position.y-d.fallVelocity*dt)}if(d.g.position.y===0&&d.g.position.distanceTo(player.position)<1.3){notify(grantWeapon(d.id));d.life=0}if(d.life<=0){disposeObject(d.g);gunDrops.splice(i,1)}}}
function spawnPickups(){for(let i=0;i<6;i++){const p=scenery.layout.cell((i*3+stageIndex)%5,(i*5+stageIndex)%12),g=createRepairItem(REPAIR_ITEMS[0]);scene.add(g);g.position.set(p.x,0,p.z);if(scenery.layout.items?.some(k=>Math.hypot(k.x-p.x,k.z-p.z)<1.6))g.position.x+=2;nav.resolve(g.position,.35);pickups.push(g)}}
function returnToTitle(){upgrades.reset();$('upgradeScreen').hidden=true;testMode=false;warpResume=false;$('testWarp').hidden=true;$('travelScreen').hidden=true;$('pause').hidden=true;vehicle.stop();$('vehicleScreen').hidden=true;$('vehicleCinematic').hidden=true;bossSupply.reset();bossCinematic=null;$('bossCinematic').hidden=true;rewardNoticeLeft=0;$('rewardNotice').hidden=true;clearBossDefeat();clearDamagePopups();staggerTime=0;staggerVelocity.set(0,0,0);releaseGrab(false);for(const e of enemies){cancelBossPropAttack(e);disposeObject(e.g);disposeObject(e.warning)}for(const s of survivors){disposeObject(s.g);disposeObject(s.marker)}for(const p of pickups)disposeObject(p);for(const d of gunDrops)disposeObject(d.g);for(const b of projectiles){disposeObject(b.mesh);if(b.marker)disposeObject(b.marker)}clearEffects();enemies=[];survivors=[];pickups=[];gunDrops=[];projectiles=[];bossCheckpoint=null;gateCheckpoint=null;bossSpawned=false;stageIndex=0;stage='advance';activeSurvivor=null;encounterState='waiting';encounterTime=0;rescued=0;kills=0;headshots=0;equipped=GUNS.arm;ammo=18;reserve=Infinity;hp=100;fingerView.reset();meleeView.reset();scenery.set(0);exploration.reset(0,scenery.layout);$('mapPanel').hidden=true;player.position.set(0,0,21);yaw=0;pitch=0;groundY=0;jumpAirborne=false;vertical=0;setCamera();runNext=null;$('stageSelect').hidden=true;state='intro';$('end').hidden=true;$('intro').hidden=false;$('crosshair').style.display='none';updateHUD()}
function startTravel(){if(state!=='won'&&state!=='select')return;if(stageIndex>=STAGES.length-1){returnToTitle();return}state='travel';travelTime=0;mouseDown=false;keys={};$('end').hidden=true;$('travelScreen').hidden=false;$('travelTitle').textContent=STAGES[stageIndex+1].name.split(' / ')[1];travel.update(0);showTravelLine();lock();}
// The five districts. A cleared one opens the next; any open one can be played again.
let runNext=null; // the district that continues the run in progress
const goingOn=()=>runNext??nextStage(progress,difficulty.easy);
function drawStageSelect(){renderStageSelect($,{stages:STAGES,progress,easy:difficulty.easy,next:goingOn(),best:campaign.best(difficulty.easy)})}
function openSelect(){
 if(!['intro','won','lost'].includes(state))return;if(state==='lost')runNext=null;state='select';mouseDown=false;keys={};$('end').hidden=true;$('intro').hidden=true;$('crosshair').style.display='none';drawStageSelect();$('stageSelect').hidden=false;document.exitPointerLock?.();updateHUD();
 $('stageCard'+(goingOn()??Math.min(stageIndex,progress.unlocked-1))).focus?.({preventScroll:true});
}
function launchStage(i){
 if(state!=='select'||!Number.isInteger(i)||i<0||i>=progress.unlocked)return;$('stageSelect').hidden=true;
 if(i===runNext&&i===stageIndex+1){runNext=null;campaign.enterStage(difficulty.easy);startTravel();return}
 // Anywhere else is a visit of its own: the build and the people are those of the best visits so far.
 runNext=null;campaign.reset(difficulty.easy);
 if(!i){story.reset();upgrades.reset();stageIndex=0;if(progress.record(0)||progress.record(0,true))begin();else startPrologue();return}
 story.resume(i,progress.fates());upgrades.restore(progress.build(i));upgrades.markStage();stageIndex=i;begin();
}
function showTravelLine(){const l=story.travelLine(stageIndex,travelTime);$('travelWho').textContent=l.who;$('travelText').textContent=l.text}
function begin(advance=false,{lockView=true,initialWave=true,variant=null}={}){
 if(advance===true&&stageIndex>=STAGES.length-1)return;bossSupply.reset();bossCinematic=null;$('bossCinematic').hidden=true;rewardNoticeLeft=0;$('rewardNotice').hidden=true;clearBossDefeat();bossApproach=null;releaseGrab(false);grabImmunity=0;emberFields.reset();hazards.reset();webLeft=0;exitHintLeft=0;blastFlashLeft=0;blastLight.intensity=0;bossCheckpoint=null;gateCheckpoint=null;$('restartStage').hidden=true;radioRing.visible=false;exitRing.visible=false;
 if(advance===true){stageIndex++;upgrades.grant();upgrades.markStage()}else upgrades.restart();upgradeDelay=1;upgradeReason='次の地区へ向けた整備';$('upgradeScreen').hidden=true;crateHintShown=false;story.enter(stageIndex);hitDirection.clear();bossSpawned=false;scenery.set(stageIndex,variant);exploration.reset(stageIndex,scenery.layout);$('mapPanel').hidden=true;const cfg=STAGES[stageIndex];radio.set(cfg.radio[0],0,cfg.radio[1]);exitPoint.set(cfg.exit[0],0,cfg.exit[1]);radioRing.position.copy(radio).setY(.04);exitRing.position.copy(exitPoint).setY(.04);antenna.position.set(cfg.radio[0],0,cfg.radio[1]-12);exitLight.position.copy(exitPoint).setY(3);

 for(const e of enemies){cancelBossPropAttack(e);disposeObject(e.g);disposeObject(e.warning)}for(const s of survivors){disposeObject(s.g);disposeObject(s.marker)}for(const p of pickups)disposeObject(p);clearEffects();for(const b of projectiles){disposeObject(b.mesh);if(b.marker)disposeObject(b.marker)}projectiles=[];pendingMelee=null;pendingPrimary=false;bloom=0;missileCharge=0;missileCooldown=0;fingerView.reset();props.reset();for(let i=3;i<props.items.length;i++){const p=scenery.layout.cell((i*2+stageIndex)%5,Math.min(11,(i-3)*2));props.relocate(props.items[i],p.x+1.9,p.z-1.9)}for(let i=0;i<9;i++){const p=scenery.layout.cell((i*2+stageIndex+1)%5,1+i);props.spawn(i%2?'bin':'crate',p.x-1.9,p.z+1.9)}const blockade=scenery.layout.passages.find(p=>p.row>=5&&p.row<=7&&scenery.layout.items.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>10));if(blockade){for(let i=0;i<8;i++){const across=(i-3.5)*1.1,x=blockade.x+(blockade.axis==='z'?across:0),z=blockade.z+(blockade.axis==='x'?across:0),base=props.spawn('crate',x,z);base.blockade=true;const top=props.spawn('crate',x,z,base.h);top.blockade=true;top.support=base}}
 for(const d of gunDrops)disposeObject(d.g);gunDrops=[];equipped=GUNS.arm;reserve=Infinity;fingerView.setWeapon?.(equipped.id);enemies=[];survivors=[];pickups=[];keys={};hp=100;ammo=magSize();kills=0;headshots=0;rescued=0;missionTime=0;
 clearDamagePopups();impactFx.clear();landDip=0;lean=0;staggerTime=0;staggerVelocity.set(0,0,0);footstepTimer=0;thrusterTimer=0;jumpAirborne=false;rotarySpeed=0;shotTimer=0;reloadTimer=0;meleeTimer=0;meleeAnim=0;hurtTimer=0;hitStop=0;groundY=0;vertical=0;recoil=0;shake=0;hitTimer=0;portraitEventTimer=0;waveTimer=18;mouseDown=false;dragLook=false;yaw=0;pitch=0;
 meleeView.reset();meleeWeapon=null;vehicle.stop();vehicleDone=false;missileReadyLeft=0;$('vehicleScreen').hidden=true;$('vehicleCinematic').hidden=true;$('missileReadyFX').hidden=true;state='playing';stage='advance';activeSurvivor=null;encounterState='waiting';encounterTime=0;routeTimer=0;routeStage='';routeWaypoint=null;entrySerial=0;player.position.set(0,0,21);$('intro').hidden=true;$('pause').hidden=true;$('end').hidden=true;$('crosshair').style.display='block';
 spawnSurvivors();spawnPickups();if(initialWave)spawnGroup(9,STREET_WAVES[0]);
 audio.unlock();music.setDistrict?.(stageIndex);music.update(state,stage);setCamera();showPlate();sayNext();updateHUD();if(lockView)lock();
}
// Browsers refuse to lock again right after Esc; only a first refusal means it never works.
let everLocked=false;
function lock(){if(pointerFallback)return;try{const p=renderer.domElement.requestPointerLock?.();if(!p&& !renderer.domElement.requestPointerLock){pointerFallback=true;return}p?.catch(()=>{if(everLocked){notify('画面をクリックすると、視点操作に戻ります',4);return}pointerFallback=true;notify('左ドラッグで視点操作 / Eで近接',4)})}catch{pointerFallback=true}}
// Leaving a run takes two presses, because it cannot be resumed.
let leaveArmed='';function armLeave(id){leaveArmed=id;for(const [key,label] of [['toSelect','ステージ選択へ'],['toTitle','タイトルへ戻る']])$(key).textContent=key===id?'この地区の進行は失われます。もう一度押すと戻ります':label}
function pause(){if(state!=='playing'&&state!=='boss_defeat'&&state!=='boss_cinematic'&&state!=='vehicle'&&state!=='vehicle_intro'&&state!=='vehicle_outro')return;pausedFrom=state;if(state==='vehicle'){vehicle.release();$('vehicleScreen').hidden=true;}if(state==='vehicle_intro'||state==='vehicle_outro')$('vehicleCinematic').hidden=true;state='paused';audio.setRotarySpeed?.(0);audio.setEngine?.(0);audio.hush?.();music.update(state,stage);pendingPrimary=false;mouseDown=false;dragLook=false;keys={};$('pause').hidden=false;armLeave('');$('crosshair').style.display='none';document.exitPointerLock?.();updateHUD()}
function showCampaignResult(scored=''){const r=campaign.complete(),partial=campaign.valid&&!r.recorded,t=partial?progress.totals(r.easy):r.totals,saved=story.saved(),home=partial?saved.filter(Boolean).length:t.rescued,box=$('endSummary'),fmt=formatTime;
 const rows=STAGES.map((cfg,i)=>{const s=t.stages[i];return `<tr><th>${cfg.name.split(' / ')[0]}</th><td>${s?s.rescued+' / '+SURVIVORS_PER_STAGE:'—'}</td><td>${s?s.kills:'—'}</td><td>${s?fmt(s.time):'—'}</td></tr>`}).join('');
 const retryRow=t.retries?`<tr class="retry"><th>再出撃 ${t.retries}回</th><td></td><td></td><td>${fmt(t.failedTime)}</td></tr>`:'';
 const badge=on=>on?' <b class="new">NEW</b>':'';
 let foot;
 if(r.recorded){const b=r.best;foot=`<p class="best">ベスト　<span>ランク ${b.rank}${badge(r.newRecords.rank)}</span> · <span>最多救助 ${b.rescued}人${badge(r.newRecords.rescued)}</span> · <span>最速 ${fmt(b.time)}${badge(r.newRecords.time)}</span></p><p class="criteria">${RANKS.map(x=>`<span>${x.rank}：救助${x.rescued}人${x.rescued<SURVIVORS_PER_STAGE*STAGES.length?'以上':''}・再出撃${x.retries?x.retries+'回以内':'なし'}</span>`).join(' / ')}</p>`}
 else if(partial)foot='<p class="best">地区ごとの最高記録の合計です。渋谷から続けてクリアすると、通しのランクが付きます。</p>';
  else foot=`<p class="best">TEST MODE を使ったため、記録は保存しません。</p>`;
 box.innerHTML=`<table><thead><tr><th>地区</th><th>救助</th><th>討伐</th><th>時間</th></tr></thead><tbody>${rows}${retryRow}</tbody><tfoot><tr><th>合計</th><td>${t.rescued} / ${SURVIVORS_PER_STAGE*STAGES.length}</td><td>${t.kills}</td><td>${fmt(t.time)}</td></tr></tfoot></table>${foot}`;
 const ending=endingFor(home);endingScene.show(home,saved);$('endingTitle').textContent=ending.title;$('endingText').textContent=ending.text;$('endingHint').textContent=ending.hint;$('ending').hidden=false;
 $('shareResult').hidden=!r.recorded;$('shareResult').textContent='結果をコピー';$('shareResult').onclick=async()=>{try{await navigator.clipboard.writeText(shareText(r,ending.title));$('shareResult').textContent='コピーしました'}catch{$('shareResult').textContent='コピーできませんでした'}};
 box.hidden=false;$('endtag').textContent='全地区の作戦が完了'+(r.easy?'（EASY）':'');$('endtitle').textContent=r.recorded?`ランク ${r.rank}`:partial?STAGES[stageIndex].name.split(' / ')[1]+'、突破':'テスト完了';$('endtext').textContent=partial?scored:`頭部への命中 ${t.headshots}回${scored?'\nこの地区　'+scored:''}`;
}
function finish(win,reason=''){const firstEnd=state!=='won'&&state!=='lost';bossSupply.reset();clearBossDebris();
 clearDamagePopups();impactFx.clear();landDip=0;lean=0;staggerTime=0;staggerVelocity.set(0,0,0);releaseGrab(false);emberFields.reset();blastFlashLeft=0;blastLight.intensity=0;
 vehicle.stop();$('vehicleScreen').hidden=true;$('vehicleCinematic').hidden=true;fingerView.reset();pendingMelee=null;pendingPrimary=false;for(const b of projectiles){disposeObject(b.mesh);if(b.marker)disposeObject(b.marker)}projectiles=[];meleeView.reset();state=win?'won':'lost';mouseDown=false;dragLook=false;keys={};$('end').hidden=false;$('pause').hidden=true;$('crosshair').style.display='none';
 $('endtag').textContent=win?'作戦完了':'作戦失敗';$('endtitle').textContent=win?'作戦を完了しました。':'もう一度、救いに行きます。';
 const time=formatTime(missionTime);$('endtext').textContent=win?`救助 ${rescued} · 討伐 ${kills} · HEADSHOT ${headshots} · ${time}。人類救済作戦、完了。`:`${reason}\n救助 ${rescued}人　討伐 ${kills}体`;
 const canRetryBoss=!win&&stage==='boss'&&!!bossCheckpoint;const canRetryGate=!win&&!canRetryBoss&&!!gateCheckpoint;$('restartStage').hidden=!canRetryBoss&&!canRetryGate;if(canRetryBoss||canRetryGate)$('endtitle').textContent='機体を修復し、再出撃します。';
 let result=null;if(firstEnd){if(win){const a=campaign.attempt;campaign.recordClear(stageIndex,{kills,headshots,rescued,time:missionTime});if(campaign.valid){const build=upgrades.snapshot();build.pending++;result=progress.clear(stageIndex,{kills,headshots,rescued,time:missionTime+a.failedTime,retries:a.retries},{easy:a.easy,fates:story.snapshot(stageIndex),build});runNext=stageIndex<STAGES.length-1?stageIndex+1:null}}else campaign.recordFailure()}$('endSelect').hidden=win;$('endSummary').hidden=true;$('ending').hidden=true;$('shareResult').hidden=true;
 if(win){$('endtag').textContent=stageIndex<STAGES.length-1?'大型ボスを撃破':'全地区の作戦が完了';$('endtitle').textContent=STAGES[stageIndex].name.split(' / ')[1]+'、突破';$('endtext').textContent=`救助 ${rescued}人　討伐 ${kills}体　${time}`;const scored=result?`スコア ${result.score.toLocaleString('ja-JP')}　ランク ${result.rank}${result.first?'':result.better.score?'　自己ベスト更新':result.better.time?'　最速を更新':''}`:'';$('restart').textContent=stageIndex<STAGES.length-1?(campaign.valid?'次の地区を選ぶ':'次の地区へ'):campaign.valid?'ステージ選択へ':'タイトルへ';if(stageIndex<STAGES.length-1){$('endtext').textContent+=`${scored?'\n'+scored:''}\n${story.roll(stageIndex)}`}else{showCampaignResult(scored);$('endingEcho').textContent=story.epilogue()}}else{if(!difficulty.easy&&campaign.totals().retries>=2)$('endtext').textContent+='\n難しいときは、PAUSE画面で EASY に切り替えられます。';$('restart').textContent=canRetryBoss?'ボス戦を再試行':canRetryGate?checkpointLabel()+'から再出撃':'このステージを再試行'}audio.play(win?'win':'lose');document.exitPointerLock?.();updateHUD();
}
function hurtPlayer(amount,source,origin=null){if(hurtTimer>0||state!=='playing')return;hp=Math.max(0,hp-amount*difficulty.damage*upgrades.armor);hurtTimer=.65;upgrades.hurt();if(hp<=0&&upgrades.reboot()){hp=50;hurtTimer=2;source='再起動。HP50で立ち上がりました。';eventPortrait('heal');audio.play('ready');story.radio([{who:'足立レイ',text:'……再起動。まだ、行けます。'}])}shake=.035;if(!grabbedBy&&hp>0){const direction=origin?player.position.clone().sub(origin).setY(0):new T.Vector3(0,0,1).applyAxisAngle(up,yaw);if(direction.lengthSq()<.0001)direction.set(0,0,1).applyAxisAngle(up,yaw);staggerVelocity.copy(direction.normalize()).multiplyScalar(5.2);staggerTime=.38;vertical=Math.max(vertical,2.2);pendingPrimary=false;pendingMelee=null;meleeAnim=0;meleeView.reset();}$('damage').style.opacity=.65;hitDirection.show(origin);audio.play('hurt');notify(source||'接触を検出。距離を取ってください。');if(hp<=0)finish(false,'機体のHPがなくなりました。');updateHUD()}
function restoreDefaultGun(){rotarySpeed=0;equipped=GUNS.arm;ammo=magSize();reserve=Infinity;reloadTimer=0;pendingPrimary=false;fingerView.setWeapon?.('arm');notify('取得銃の残弾を使い切りました。デフォルト銃に戻ります。')}
function reload(){if(state!=='playing'||staggerTime>0||reloadTimer>0||fingerView.pumping||ammo>=magSize()||reserve<=0)return;pendingPrimary=false;reloadTimer=1.35/upgrades.reloadRate;fingerView.reload(upgrades.reloadRate);audio.play('reload');notify('カートリッジ交換中。近接攻撃は使用できます。');updateHUD()}
function releaseGrab(feedback=true){const e=grabbedBy;grabbedBy=null;grabTick=0;if(e){e.grabbing=false;e.cooldown=2;e.stun=.6;grabImmunity=2;if(feedback){applyKnockback(e,player.position.clone().sub(e.g.position).negate().setY(0).normalize());audio.play('metal_break');notify('つかみを解除。距離を取ってください。')}}}
function startGrab(e){if(grabbedBy||grabImmunity>0||!usableArms(e).length||state!=='playing')return false;grabbedBy=e;e.grabbing=true;grabTick=.7;e.windupLeft=0;e.warning.visible=false;audio.play('warning');notify('つかまれています。E / 右クリックで近接攻撃して解除。',5);return true}
function updateGrab(dt){grabImmunity=Math.max(0,grabImmunity-dt);if(!grabbedBy)return;const e=grabbedBy;if(!enemies.includes(e)||!usableArms(e).length||e.g.position.distanceTo(player.position)>2.2||e.impulse){releaseGrab(false);return}e.g.userData.arms.forEach((a,i)=>{if(!e.limbs['arm'+i].broken){a.rotation.x=1.55;a.position.z=-.28}});grabTick-=dt;if(grabTick<=0){grabTick=.85;hurtPlayer(5,'拘束中。E / 右クリックの近接攻撃で解除できます。')}}
function throwFragment(root,dir,large=false,extraPush=0){const fragments=effects.filter(e=>e.fragment);if(fragments.length>=80){const old=fragments[0];disposeObject(old.m);effects.splice(effects.indexOf(old),1)}const m=cloneFragment(root);scene.add(m);m.updateMatrixWorld(true);const floorOffset=Math.max(.08,m.position.y-new T.Box3().setFromObject(m).min.y+.03);const v=dir.clone().multiplyScalar((large?6:4)+extraPush).add(new T.Vector3((Math.random()-.5)*4,3+Math.random()*3,(Math.random()-.5)*4));effects.push({m,fragment:true,floorOffset,v,life:2.5,maxLife:2.5,spin:new T.Vector3(Math.random()*6-3,Math.random()*6-3,Math.random()*6-3)});return m;}
function severPart(e,part,amount,dir){if(!part)return;for(const entry of e.flashMeshes||[])entry.m.material=entry.material;if(damageLimb(e,part,amount,root=>throwFragment(root,dir))){playEnemySound('metal_hit',e.g.position);flashText(PART_LABELS[part]+' BREAK');if(grabbedBy===e)releaseGrab(false);if(part.startsWith('arm')&&!e.boss){e.windupLeft=0;e.warning.visible=false;e.cooldown=1}if(part.startsWith('leg')){e.path=[];e.repath=0}if(e.boss&&part.startsWith('arm')&&e.attackKind==='slam'){e.windupLeft=0;e.warning.visible=false;e.cooldown=1}return true}return false}
function shatterEnemy(e,dir,extraPush=0){actorPool.remove(e.g);let first=null;for(const child of [...e.g.children]){if(!child.visible)continue;const part=throwFragment(child,dir,true,extraPush);if(!first)first=part}if(first)for(const popup of damagePopups)if(popup.life>0&&popup.follow===e.g){const point=popup.follow.position.clone().add(popup.offset);popup.follow=first;popup.offset=point.sub(first.position)}disposeObject(e.g);}
const BOSS_MELEE_WINDOW=2.4,BOSS_COUNTER_WINDUP=.95,BOSS_COUNTER_RADIUS=4.65;
function bossLeapCommitted(e){return e.leapAttack&&e.leapAttack.phase!=='windup'}
function cancelBossLeap(e){
 if(!e.leapAttack)return;
 e.leapAttack=null;e.warning.visible=false;e.warning.material.color.set('#ffad6d');
}
function guardBossMelee(e){
 const repeated=e.meleeRepeatLeft>0||e.meleeCounter>0;
 e.meleeRepeatLeft=BOSS_MELEE_WINDOW;
 if(!repeated)return false;
 if(!(e.meleeCounter>0)&&!(e.counterRest>0)&&!bossLeapCommitted(e)){
  cancelBossLeap(e);
  cancelBossPropAttack(e);
  e.windupLeft=0;e.dashLeft=0;e.followUpVolley=0;e.creatureMove=null;
  e.impulse=null;e.recovery=0;e.meleeCounter=BOSS_COUNTER_WINDUP;
  e.g.rotation.z=0;
  e.telegraph?.update(e,elapsed);
  showBossCounterRing(e);
  playEnemySound('warning',e.g.position);
  notify('ボスが近接を防いだ。予告円の外へ。',3);
 }
 playEnemySound('metal_hit',e.g.position);
 flashText('GUARDED');
 updateHUD();
 return true;
}
function damageEnemy(e,amount,dir,head=false,source='normal',impact=null,part=null){
 if(!enemies.includes(e))return;
 const kick=source==='kick',meleeHit=kick||source==='melee';
 if(meleeHit&&e.boss&&guardBossMelee(e))return;
 if(meleeHit&&e.shield){e.shieldHp-=8;if(e.shieldHp<=0)dropGear(e)}
 if(source!=='normal')amount*=upgrades.damage(source);
 showDamagePopup(amount,impact||e.g.position.clone().add(new T.Vector3(0,head?1.9:1.2,0)),head,meleeHit?e.g:null);const broken=part?severPart(e,part,amount,dir):false;const previousHp=e.hp;e.hp-=amount;
 if(e.boss&&stage==='boss'&&source!=='missile'){
  // A quarter of the boss's maximum HP fills the gauge with regular combat damage.
  const damage=previousHp-Math.max(0,e.hp);
  addMissileCharge(400*damage/e.maxHp);
 }
 e.flashTime=.1;if(!e.flashMeshes){e.flashMeshes=[];e.g.traverse(m=>{if(m.isMesh)e.flashMeshes.push({m,material:m.material})});e.g.userData.flashMeshes=e.flashMeshes}if(!e.boss&&!e.mid&&(source!=='normal'||amount>=2||!(e.staggerResistance>0))){e.stun=.28;e.staggerResistance=1.7;e.windupLeft=0;e.warning.visible=false;for(const arm of e.g.userData.arms)arm.position.z=0}playEnemySound(head?'head':'hit',impact||e.g.position);hitStop=Math.max(hitStop,kick?.065:.035);shake=reducedMotion?0:Math.max(shake,kick?.028:.009);const displayAmount=Number(amount.toFixed(2));flashText(head?`${displayAmount} / HEADSHOT`:`${displayAmount} / HIT`,head);burst(impact||e.g.position.clone().add(new T.Vector3(0,head?1.9:1.2,0)),head?'ffda91':'9eead4',head?14:8);if(broken)flashText(PART_LABELS[part]+' BREAK');
 if(head){headshots++;eventPortrait('headshot')}
 if(meleeHit&&!bossLeapCommitted(e)){cancelBossLeap(e);applyKnockback(e,dir,source)}
 if(kick&&e.hp>0&&!bossLeapCommitted(e)){
  cancelBossPropAttack(e);
  e.windupLeft=0;e.followUpVolley=0;e.creatureMove=null;e.spitDirection=null;
  e.warning.visible=false;
 }
 if(e.boss){e.stun=0;e.g.rotation.z=0}if(e.hp<=0){if(grabbedBy===e)releaseGrab(false);for(const entry of e.flashMeshes||[])entry.m.material=entry.material;burst(e.g.position.clone().add(new T.Vector3(0,1,0)),'b5d9cc',16);if(head&&e.g.userData.head)e.g.userData.head.visible=false;if(e.mid)rewardMidBoss(e);if(e.boss)startBossDefeat(e);else if(meleeHit)shatterEnemy(e,dir,kick?6:0);else if(head)effects.push({m:e.g,life:1.6,collapse:true,startRot:e.g.rotation.x});else if(e.impulse)effects.push({m:e.g,actor:e,life:1.3});else disposeObject(e.g);disposeObject(e.warning);enemies.splice(enemies.indexOf(e),1);kills++;chargeMissile(source);if(meleeHit&&upgrades.drain)hp=Math.min(100,hp+upgrades.drain);playEnemySound('kill',e.g.position);$('damageNumber').textContent=(head?'HEADSHOT · ':'')+'ELIMINATED';$('hit').style.color='#ffcb83'}updateHUD();
}
function startBossDefeat(actor){
 const leap=actor.leapAttack,roof=leap?.roof,at=actor.g.position;
 const onRoof=roof&&at.y>=roof.point.y-.05&&Math.abs(at.x-roof.point.x)<roof.obstacle.w/2&&Math.abs(at.z-roof.point.z)<roof.obstacle.d/2;
 const fallFrom=leap?at.y:null,fallTo=onRoof?roof.point.y:0;
 if(actor.mount)dismount(actor);cancelBossLeap(actor);bossSupply.reset();clearBossDebris();
 releaseGrab(false);bossDefeat={actor,time:0,pulses:0,clearProjectiles:true,fallFrom,fallTo};for(const b of projectiles){b.mesh.visible=false;if(b.marker)b.marker.visible=false}stage='boss_defeat';state='boss_defeat';mouseDown=false;pendingPrimary=false;pendingMelee=null;meleeView.reset();meleeAnim=0;keys={};staggerTime=0;emberFields.reset();hazards.reset();webLeft=0;actor.impulse=null;actor.g.rotation.x=0;actor.g.rotation.z=0;story.bossDown(stageIndex);audio.play('metal_break');
}
// One explosion of the defeat sequence. `size` 1 is a warning blast on the body, 3 tears it apart.
function bossBlast(at,size){
 const big=size>2;burst(at,'ffbd73',big?70:26);if(big)impactFx.explosion(at.clone().setY(.1));
 for(let i=0;i<(big?7:2);i++){const spread=big?1.6:0,ball=new T.Mesh(new T.PlaneGeometry((big?1.25:.9)*size,(big?1.25:.9)*size),new T.MeshBasicMaterial({map:impactFx.fireTexture,color:i%2?'#ff7a2e':'#ffb45a',transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending,fog:false}));ball.quaternion.copy(camera.quaternion);ball.position.copy(at).add(new T.Vector3((Math.random()-.5)*2*spread,Math.random()*spread,(Math.random()-.5)*2*spread));ball.userData.ownMaterial=true;scene.add(ball);const life=(big?.75:.4)+i*.09;effects.push({m:ball,life,maxLife:life,expanding:true})}
 for(let i=0;i<(big?9:2);i++){const smoke=new T.Mesh(new T.SphereGeometry(.22*size,8,6),new T.MeshBasicMaterial({color:i%2?'#3a3536':'#57504d',transparent:true,opacity:.35,depthWrite:false}));smoke.position.copy(at).add(new T.Vector3((Math.random()-.5)*size,Math.random()*size*.6,(Math.random()-.5)*size));smoke.userData.ownMaterial=true;scene.add(smoke);const life=1+Math.random()*.9;effects.push({m:smoke,life,maxLife:life,smoke:true})}
 if(big)for(const radius of [1,1.7]){const shock=ring(at,'#ffe2a1',radius);shock.userData.ownMaterial=true;effects.push({m:shock,life:.7,maxLife:.7,expanding:true})}
 blastLight.position.copy(at);blastFlashLeft=big?.4:.16;audio.play('missile_boom');if(big)audio.play('metal_break');shake=reducedMotion?0:big?.09:.035;
}
// The body flies apart in burning pieces; the empty actor stays until the sequence ends.
function breakBoss(actor){const g=actor.g,centre=g.position.clone();for(const child of [...g.children]){if(!child.visible)continue;const from=child.getWorldPosition(new T.Vector3()).sub(centre).setY(0),a=Math.random()*Math.PI*2;from.add(new T.Vector3(Math.sin(a),0,Math.cos(a)).multiplyScalar(.6)).normalize();throwFragment(child,from,true,1+Math.random()*4)}g.visible=false}
function updateBossDefeat(dt){if(!bossDefeat)return;const d=bossDefeat;d.time+=dt;missileReadyLeft=0;toastTimer=0;const fall=T.MathUtils.smoothstep(d.time,.35,1.85);if(d.fallFrom!==null)d.actor.g.position.y=T.MathUtils.lerp(d.fallFrom,d.fallTo,T.MathUtils.smoothstep(d.time,0,1.1));else if(d.actor.creature)d.actor.g.position.y=(1-fall)*(d.actor.type==='bird'?.75:0);d.actor.g.rotation.x=-fall*1.25;d.actor.g.rotation.z=(1-fall)*Math.sin(d.time*17)*.12;const at=d.actor.g.position.clone().add(new T.Vector3(0,Math.max(.45,1.9-fall),0));{const to=d.actor.g.position.clone().sub(player.position),want=Math.atan2(-to.x,-to.z),off=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw));if(d.pulses<4&&Math.abs(off)>.02)yaw+=off*Math.min(1,dt*3);if(d.pulses<4)pitch+=(T.MathUtils.clamp(Math.atan2(1.68+groundY-at.y,Math.max(2,Math.hypot(to.x,to.z))),-.9,.5)-pitch)*Math.min(1,dt*3)}while(d.pulses<3&&d.time>=[1.9,2.35,2.75][d.pulses]){bossBlast(at.clone().add(new T.Vector3((d.pulses-1)*.7,(d.pulses%2)*.5,(1-d.pulses)*.4)),1.3);d.pulses++}if(d.pulses===3&&d.time>=3.2){bossBlast(at,3.4);breakBoss(d.actor);d.pulses=4}if(d.time>=5.3){clearBossDefeat();finish(true)}}
function getSpread(){return .0015+(isMoving?.0055:0)+(isRunning?.008:0)+(groundY>.1?.012:0)+bloom*.012}
// Rotary cannon rounds are thin orange streaks: no ball at the tip, and the tail grows out of the muzzle.
const STREAK_LENGTH=5.5;
function makeStreak(b){for(const child of [...b.orb.children]){b.orb.remove(child);child.geometry.dispose();child.material.dispose()}const rod=(r,length)=>{const g=new T.CylinderGeometry(r,r*.35,length,6,1);g.translate(0,-length/2,0);return g};b.orb.geometry.dispose();b.orb.geometry=rod(.034,STREAK_LENGTH);b.orb.material.color.set('#ff7a14');b.orb.material.opacity=.6;const core=new T.Mesh(rod(.013,STREAK_LENGTH*.8),new T.MeshBasicMaterial({color:'#ff9a3c',transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending}));core.userData.ownMaterial=true;b.orb.add(core);b.mesh.material.color.set('#ff8a24');b.streakFrom=b.position.clone();stretchStreak(b)}
function stretchStreak(b){const flown=b.position.distanceTo(b.streakFrom),wide=Math.max(1,b.position.distanceTo(camera.position)/11);b.orb.scale.set(wide,Math.max(.02,Math.min(1,flown/STREAK_LENGTH)),wide)}
function makeProjectile(position,velocity,owner='player',target=null){const mesh=new T.Line(new T.BufferGeometry().setFromPoints([position,position]),new T.LineBasicMaterial({color:owner==='player'?'#fff1a6':'#bcf46c',transparent:true,opacity:.92}));mesh.userData.ownMaterial=true;scene.add(mesh);const b={position:position.clone(),velocity:velocity.clone(),gravity:owner==='player'?9:0,life:owner==='player'?2:ENEMY_PROJECTILE_LIFE,owner,target,mesh};{const geometry=owner==='player'?new T.CylinderGeometry(.10,.035,1.15,10,1,true):new T.SphereGeometry(.27,10,8);if(owner==='player')geometry.translate(0,-.575,0);const orb=new T.Mesh(geometry,new T.MeshBasicMaterial({color:owner==='player'?'#fff1a6':'#dfff96',transparent:owner==='player',opacity:owner==='player'?.48:1,depthWrite:owner!=='player',blending:owner==='player'?T.AdditiveBlending:T.NormalBlending}));orb.position.copy(position);orb.userData.ownMaterial=true;if(owner==='player'){const tip=new T.Mesh(new T.SphereGeometry(.105,10,8),new T.MeshBasicMaterial({color:'#fffbe5',transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending}));tip.userData.ownMaterial=true;orb.add(tip);const trailGeometry=new T.CylinderGeometry(.05,.005,1.5,8,1,true);trailGeometry.translate(0,-1.9,0);const trail=new T.Mesh(trailGeometry,new T.MeshBasicMaterial({color:'#ffe1a0',transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending}));trail.userData.ownMaterial=true;orb.add(trail);orb.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),velocity.clone().normalize())}mesh.add(orb);b.orb=orb}projectiles.push(b);return b}
function traceProjectile(origin,dir,distance,b){
 const r=new T.Raycaster(origin,dir,0,distance),out=new T.Vector3();let best=null,nearest=distance+.001;const cover=r.intersectObjects(worldBlockers);if(cover.length){const hit=cover[0];nearest=hit.distance;best={point:hit.point.clone(),prop:hit.object.userData.destructible,cover:true,object:hit.object,normal:hit.face?.normal.clone().transformDirection(hit.object.matrixWorld)}}
 function boxHit(box,info){if(r.ray.intersectBox(box,out)){const d=origin.distanceTo(out);if(d<=distance&&d<nearest){nearest=d;best={...info,point:out.clone()}}}}
 if(b.owner==='player'||b.owner==='missile'){const hit=traceEnemyHit(r.ray,nearest,enemies);if(hit){nearest=origin.distanceTo(hit.point);best=hit}}
 else{const pp=player.position.clone().add(new T.Vector3(0,groundY,0));boxHit(new T.Box3(pp.clone().add(new T.Vector3(-.43,.2,-.43)),pp.clone().add(new T.Vector3(.43,1.85,.43))),{player:true});for(const s of survivors)if(encounterState==='active'&&s===activeSurvivor&&!s.evacuated)boxHit(new T.Box3(s.g.position.clone().add(new T.Vector3(-.4,.1,-.4)),s.g.position.clone().add(new T.Vector3(.4,2.1,.4))),{survivor:s})}return best;
}
function updateProjectiles(dt){for(let i=projectiles.length-1;i>=0;i--){const b=projectiles[i];if(b.owner==='missile'){updateSalvoMissile(b,dt);if(state!=='playing')break;continue}const hit=advanceProjectile(b,dt,traceProjectile);if(hit){if(b.owner==='missile')explodeMissile(hit.point);else if(hit.shield)hitShield(hit.enemy,b.damage||1,hit.point);else if(hit.enemy){damageEnemy(hit.enemy,(b.damage||1)*(hit.head?3:hit.mount?.5:1),b.velocity.clone().normalize(),hit.head,'normal',hit.point,hit.part);if(b.owner==='player')afterBulletHit(b,hit)}else if(hit.prop)props.damage(hit.prop,b.owner==='player'?(b.damage||1):.5);else if(hit.player&&b.web)webPlayer(b.web);else if(hit.player)hurtPlayer(b.damage||8,'飛び道具を受けました。横へ動くと避けられます。',player.position.clone().sub(b.velocity));else if(hit.survivor)hurtSurvivor(hit.survivor,b.damage||8);else if(b.owner==='player'&&hit.normal)impactFx.surface(hit.point,hit.normal,hit.object,b.damage||1);else burst(hit.point,b.owner==='player'?'bac6cf':'b8dc79',5)}
 if(!hit&&b.life<=0&&b.owner==='missile')explodeMissile(b.position);if(hit||b.life<=0){disposeObject(b.mesh);const at=projectiles.indexOf(b);if(at>=0)projectiles.splice(at,1);if(state!=='playing')break;continue}if(b.owner==='missile'){b.mesh.position.copy(b.position);b.smoke-=dt;if(b.smoke<=0){burst(b.position.clone(),'d9d7c7',2);b.smoke=.08}continue}const tail=b.position.clone().addScaledVector(b.velocity.clone().normalize(),b.owner==='player'?-.9:-.4),attr=b.mesh.geometry.attributes.position;attr.setXYZ(0,tail.x,tail.y,tail.z);attr.setXYZ(1,b.position.x,b.position.y,b.position.z);attr.needsUpdate=true;b.mesh.geometry.computeBoundingSphere();if(b.orb){b.orb.position.copy(b.position);if(b.owner==='player')b.orb.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.velocity.clone().normalize());if(b.streakFrom)stretchStreak(b)}}}
function shoot(){if(state!=='playing'||staggerTime>0||shotTimer>0||reloadTimer>0||meleeAnim>0)return;if(ammo<=0){if(reserve>0)reload();else if(equipped.id!=='arm'&&rotarySpeed===0)restoreDefaultGun();return}if(equipped.id==='rifle'&&(!mouseDown||rotarySpeed<1)){if(mouseDown)fingerView.prepare();return}fingerView.prepare();if(!fingerView.ready){pendingPrimary=true;return}pendingPrimary=false;setCamera();fingerView.update(0,state,missileCharge===100);const muzzle=fingerView.getTip(),forward=camera.getWorldDirection(new T.Vector3()),aimHit=traceProjectile(camera.position,forward,65,{owner:'player'}),aimPoint=aimHit&&aimHit.point.clone().sub(muzzle).dot(forward)>.15?aimHit.point:camera.position.clone().addScaledVector(forward,40),direction=spreadDirection(aimPoint.sub(muzzle).normalize(),getSpread());fingerView.fire(equipped.id);impactFx.muzzle(muzzle,forward,({shotgun:2,heavy:3})[equipped.id]||1,equipped.id==='rifle');for(let i=0;i<(equipped.id==='rifle'?0:3);i++){const puff=new T.Mesh(new T.SphereGeometry(.12+i*.035,8,6),new T.MeshBasicMaterial({color:'#b8bcc0',transparent:true,opacity:.35,depthWrite:false}));puff.position.copy(muzzle).addScaledVector(forward,.18+i*.13);puff.userData.ownMaterial=true;scene.add(puff);effects.push({m:puff,life:.35+i*.07,maxLife:.35+i*.07,smoke:true})}ammo--;const interval=equipped.interval*upgrades.interval;shotTimer=equipped.id==='rifle'?Math.max(-interval,shotTimer)+interval:interval;recoil=.022;bloom=Math.min(1,bloom+.19);audio.play(({rifle:'shot_rifle',shotgun:'shot_scatter',heavy:'shot_heavy'})[equipped.id]||'shot');for(let i=0;i<equipped.pellets;i++){const dir=spreadDirection(direction,equipped.pellets>1?.09:0);const aim=forward.clone().add(dir).sub(direction).normalize(),round=makeProjectile(muzzle,dir.multiplyScalar(equipped.speed).add(new T.Vector3(0,1.2,0)));round.gravity=equipped.gravity;round.damage=equipped.damage*upgrades.damage('normal');round.pierce=upgrades.has('pierce')?1:0;round.aim=aim;round.mesh.material.color.set(equipped.color);round.orb.material.color.set(equipped.color);if(equipped.id==='rifle')makeStreak(round)}updateHUD()}

// Evolutions that act where a bullet lands.
function afterBulletHit(b,hit){
 if(state!=='playing')return;const dir=b.velocity.clone().normalize();
 if(b.pierce>0&&!hit.enemy.boss){// Shots climb from the low arm to the crosshair; past it they follow the line of sight.
  const onward=b.aim||dir,from=hit.point.clone().addScaledVector(onward,1.05);if(nav.lineClear(hit.point,from,0)){const next=makeProjectile(from,onward.clone().multiplyScalar(b.velocity.length()));next.gravity=b.gravity;next.damage=b.damage;next.mesh.material.color.copy(b.mesh.material.color);next.orb.material.color.copy(b.orb.material.color);if(b.streakFrom)makeStreak(next)}}
 if(upgrades.has('chain')){const at=hit.enemy.g.position,near=enemies.filter(e=>e!==hit.enemy&&!e.ambush&&!e.entry&&e.hp>0&&e.g.position.distanceTo(at)<5&&nav.lineClear(at,e.g.position,0)).sort((p,q)=>p.g.position.distanceTo(at)-q.g.position.distanceTo(at))[0];if(near){const to=near.g.position.clone().add(new T.Vector3(0,1.2,0)),middle=hit.point.clone().lerp(to,.5);middle.y+=.35;const arc=new T.Line(new T.BufferGeometry().setFromPoints([hit.point.clone(),middle,to]),new T.LineBasicMaterial({color:'#8fe9ff',transparent:true,opacity:.95}));arc.userData.ownMaterial=true;scene.add(arc);effects.push({m:arc,life:.12});damageEnemy(near,(b.damage||1)*.5,to.clone().sub(hit.point).setY(0).normalize(),false,'normal',to)}}
}
function launchMissile(){
 if(state!=='playing'||staggerTime>0||meleeAnim>0||missileCooldown>0)return;if(missileCharge<100){notify('ミサイル充填 '+Math.floor(missileCharge)+'%。'+(stage==='boss'?'ボスにダメージを与えて充填します。':'敵の討伐で充填します。'));return}
 missileCharge=0;missileReadyLeft=0;$('missileReadyFX').hidden=true;missileCooldown=2.5;setCamera();fingerView.update(0,state);fingerView.launch();const direction=camera.getWorldDirection(new T.Vector3()),targets=planSalvo(player.position,direction),muzzle=fingerView.getTip();for(let index=0;index<5;index++){const position=muzzle.clone().add(new T.Vector3((index-2)*.11,0,index*.035)),g=new T.Group();
 function piece(geometry,color,x,y,z){const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);m.userData.ownMaterial=true;g.add(m);return m}
 piece(new T.CylinderGeometry(.1,.1,.42,12),'#edf3eb',0,0,0);piece(new T.ConeGeometry(.105,.25,12),'#f39a3c',0,.33,0);piece(new T.SphereGeometry(.095,12,8),'#ffe5bf',0,.16,-.035);
 for(const side of [-1,1])piece(new T.BoxGeometry(.025,.035,.02),'#354350',side*.033,.17,-.12);
 for(let i=0;i<4;i++){const a=i*Math.PI/2,m=piece(new T.BoxGeometry(.04,.19,.16),'#f5a245',Math.cos(a)*.12,-.16,Math.sin(a)*.12);m.rotation.y=-a}
 const flame=piece(new T.ConeGeometry(.075,.26,10),'#ffd46c',0,-.33,0);flame.rotation.z=Math.PI;g.position.copy(position);g.quaternion.identity();scene.add(g);g.visible=index===0;
 const eligible=enemies.filter(e=>!e.ambush&&e.hp>0).sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position));const locked=eligible.length?eligible[index%eligible.length]:null;if(locked)targets[index].set(locked.g.position.x,0,locked.g.position.z);const marker=ring(targets[index],'#ffbf75',4.9);marker.material.opacity=.28;marker.userData.ownMaterial=true;projectiles.push({position:position.clone(),start:position.clone(),target:targets[index],locked,index,age:0,phase:'waiting',owner:'missile',mesh:g,marker,smoke:0});}eventPortrait('missile');audio.play('missile_launch');notify('足立ミサイル5連射。上昇後、広域へ降下します。',3);updateHUD();
}

function updateSalvoMissile(b,dt){
 b.age+=dt;if(!b.locked||!enemies.includes(b.locked)||b.locked.hp<=0){const candidates=enemies.filter(e=>!e.ambush&&e.hp>0).sort((a,c)=>a.g.position.distanceTo(b.target)-c.g.position.distanceTo(b.target));b.locked=candidates[0]||null}if(b.locked){b.target.set(b.locked.g.position.x,0,b.locked.g.position.z);b.marker.position.set(b.target.x,.05,b.target.z)}const previous=b.position.clone(),sample=sampleSalvoFlight(b.start,b.target,b.age,b.index),oldPhase=b.phase;b.phase=sample.phase;b.mesh.visible=sample.phase!=='waiting';
 if(sample.phase==='waiting')return;if(oldPhase==='waiting')audio.play('missile_ignite');
 let hit=null;if(!b.locked&&(sample.phase==='drop'||sample.phase==='impact')){const delta=sample.position.clone().sub(previous),distance=delta.length();if(distance>0)hit=traceProjectile(previous,delta.normalize(),distance,b)}
 b.position.copy(hit?hit.point:sample.position);b.mesh.position.copy(b.position);b.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),sample.direction);b.marker.material.opacity=.2+Math.sin(b.age*9)*.08;
 if(hit||sample.phase==='impact'){if(b.locked&&enemies.includes(b.locked)){const target=b.locked,dir=target.g.position.clone().sub(player.position).setY(0).normalize();damageEnemy(target,8*MISSILE_DAMAGE_MULTIPLIER,dir,false,'missile')}explodeMissile(b.position);disposeObject(b.mesh);disposeObject(b.marker);const at=projectiles.indexOf(b);if(at>=0)projectiles.splice(at,1);return}
 b.smoke-=dt;if(b.smoke<=0){burst(b.position.clone(),'e3d7bf',2);b.smoke=.075}
}

function explodeMissile(point){
 burst(point,'ffbf65',45);impactFx.explosion(point);audio.play('missile_boom');shake=reducedMotion?0:.035;const fireball=new T.Mesh(new T.PlaneGeometry(1.9,1.9),new T.MeshBasicMaterial({map:impactFx.fireTexture,color:'#ffa04a',transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending,fog:false}));fireball.quaternion.copy(camera.quaternion);fireball.position.copy(point).add(new T.Vector3(0,1.5,0));fireball.userData.ownMaterial=true;scene.add(fireball);effects.push({m:fireball,life:.4,maxLife:.4,expanding:true});const shock=ring(point,'#ffe2a1',1);shock.userData.ownMaterial=true;effects.push({m:shock,life:.42,maxLife:.42,expanding:true});
 blastLight.position.copy(point);blastFlashLeft=.16;blastLight.intensity=25;
 for(const p of [...props.items]){const distance=p.g.position.distanceTo(point);if(distance<5)props.damage(p,(6-distance*.5)*MISSILE_DAMAGE_MULTIPLIER)}
 for(const e of [...enemies]){const center=e.g.position.clone().add(new T.Vector3(0,1,0)),distance=center.distanceTo(point);if(distance>5)continue;const direction=center.clone().sub(point).normalize(),cover=new T.Raycaster(point.clone().addScaledVector(direction,.08),direction,0,Math.max(0,distance-.4));if(cover.intersectObjects(worldBlockers).length)continue;damageEnemy(e,(distance<1?8:4-distance*.25)*MISSILE_DAMAGE_MULTIPLIER,direction,false,'missile')}
}

function performMelee(){const forward=new T.Vector3(0,0,-1).applyAxisAngle(up,yaw),origin=player.position.clone().add(new T.Vector3(0,1.1,0));if(meleeWeapon.id==='rod')audio.play('hammer_impact');
 const kick=meleeWeapon.id==='kick';
 const kickDamage=meleeWeapon.dash?18:9;
 const kickHeight=groundY+1.1;
 const source=kick?'kick':'melee';
 let connected=false;
 for(const e of [...enemies]){const d=e.g.position.clone().sub(player.position);d.y=0;const distance=d.length();if(distance>4.2)continue;
  if(e.boss&&(bossLeapCommitted(e)||e.type==='bird'&&e.propAttack)&&kickHeight<e.g.position.y-.25)continue;
  d.normalize();if(distance>.2&&d.dot(forward)<0)continue;const sight=new T.Raycaster(origin,d,0,Math.max(0,distance-.4));let headImpact=null;
  if(kick&&e.g.visible&&e.g.userData.head?.visible){
   e.g.updateWorldMatrix(true,false);
   const head=enemyHeadCenter(e.g,new T.Vector3());
   const scale=e.g.getWorldScale(new T.Vector3());
   if(Math.abs(head.y-kickHeight)<.46*scale.y){
    const start=player.position.clone().setY(kickHeight);
    const delta=head.clone().sub(start);
    // The kick sweeps in front of Rei; the head only needs to cross that height.
    if(delta.length()<=4.5&&!new T.Raycaster(start,delta.clone().normalize(),0,Math.max(0,delta.length()-.25)).intersectObjects(worldBlockers).length)headImpact=head;
   }
  }
  if(headImpact){damageEnemy(e,kickDamage*2,d,true,source,headImpact);connected=true}
  else if(!sight.intersectObjects(worldBlockers).length){damageEnemy(e,kick?kickDamage:6,distance>.001?d:forward,false,source,null,Object.keys(e.limbs).find(key=>!e.limbs[key].broken));connected=true}
 }
 if(kick&&connected)audio.play('hammer_impact');
 for(const p of [...props.items]){const d=p.g.position.clone().sub(player.position);d.y=0;const distance=d.length();if(distance>4.2||distance>.2&&d.normalize().dot(forward)<0)continue;const center=p.g.position.clone().add(new T.Vector3(0,p.h*.6,0)),v=center.clone().sub(origin),r=new T.Raycaster(origin,v.clone().normalize(),0,v.length()+.1),hit=r.intersectObjects(worldBlockers)[0];if(hit?.object.userData.destructible===p)props.damage(p,meleeWeapon.id==='kick'&&meleeWeapon.dash?12:6)}
}
function melee(){if(state!=='playing'||staggerTime>0||meleeTimer>0)return;if(grabbedBy)releaseGrab();pendingPrimary=false;meleeTimer=MELEE_DURATION+.12;meleeAnim=MELEE_DURATION;mouseDown=false;meleeWeapon=(groundY>.05||vertical>0)?{id:'kick',label:'足立キック',sound:'melee_kick',dash:!!keys.ShiftLeft&&!!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD)}:chooseMelee();meleeView.start(meleeWeapon);pendingMelee={delay:MELEE_DURATION*.52};audio.play(meleeWeapon.sound);updateHUD()}
function hurtSurvivor(s,amount){if(state!=='playing'||s!==activeSurvivor||s.evacuated||encounterState!=='active')return;s.hp=Math.max(0,s.hp-amount);s.hurt=.6;playEnemySound('survivor_hurt',s.g.position);if(s.hp===0)resolveEncounter(false)}
function playVehicleHit(kind,target){const distance=target?Math.max(0,48-(target.progress??0)*42):0,pan=target?T.MathUtils.clamp(((target.x??320)-320)/320,-.85,.85):0,gain=Math.min(1,12/(6+distance));(audio.playAt||audio.play)(kind,{pan,gain})}
function playEnemySound(kind,position){const dx=position.x-player.position.x,dz=position.z-player.position.z,d=Math.hypot(dx,dz),pan=T.MathUtils.clamp((dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(.01,d),-.85,.85),gain=Math.min(1,12/(6+d));(audio.playAt||audio.play)(kind,{pan,gain})}
// Spiders throw silk: no damage, but it slows whoever it catches.
function shootWeb(e,offset=0){
 const origin=enemyHeadCenter(e.g,new T.Vector3()),to=e.locked.clone().add(new T.Vector3(0,1,0)).sub(origin),side=new T.Vector3(-to.z,0,to.x).normalize();
 const b=makeProjectile(origin,to.addScaledVector(side,offset).normalize().multiplyScalar(11),'enemy');b.web=e.boss?3.4:2.6;b.damage=2;b.orb.material.color.set('#f4f6f0');b.mesh.material.color.set('#f4f6f0');b.orb.scale.setScalar(e.boss?1.5:1.1);
 for(let i=0;i<3;i++){const strand=new T.Mesh(new T.TorusGeometry(.3,.025,4,10),new T.MeshBasicMaterial({color:'#dfe8e6',transparent:true,opacity:.8}));strand.rotation.set(i,i*1.3,0);strand.userData.ownMaterial=true;b.orb.add(strand)}playEnemySound('spit',e.g.position);
}
function spit(e,target,direction=null){e.g.updateWorldMatrix(true,true);const origin=e.creature?enemyHeadCenter(e.g,new T.Vector3()):e.g.localToWorld(new T.Vector3(0,1.72,-.1)),aim=direction?direction.clone():target.position.clone().add(new T.Vector3(0,1.1,0)).sub(origin).normalize();const b=makeProjectile(origin,aim.multiplyScalar(e.boss?BOSS_PROJECTILE_SPEED:10),'enemy');b.damage=e.boss?14+STAGES[stageIndex].threat*2:8;playEnemySound('spit',e.g.position)}

function moveEntity(e,target,speed,dt,stop=1){
 const pos=e.g.position,distance=Math.hypot(target.x-pos.x,target.z-pos.z);if(distance<=stop)return false;e.repath-=dt;if(e.repath<=0||!e.path.length){e.path=nav.findPath(pos,target);e.repath=.65+e.phase*.025}
 while(e.path.length&&Math.hypot(e.path[0].x-pos.x,e.path[0].z-pos.z)<.25)e.path.shift();if(!e.path.length)return false;const next=e.path[0],dx=next.x-pos.x,dz=next.z-pos.z,len=Math.hypot(dx,dz);const step=Math.min(speed*(e.limbs?legSpeed(e):1)*dt,len);pos.x+=dx/len*step;pos.z+=dz/len*step;nav.resolve(pos,.46);e.g.rotation.y=Math.atan2(-dx,-dz);return true;
}
// Conservative ground radius covers the animated fist plus its contact radius.
function punchWarningRadius(e){return (1.3+.9*T.MathUtils.clamp(e.crawl||0,0,1))*e.g.scale.x+.66*(e.boss?1.5:1)+.3}
function enemyTarget(e){const s=e.encounterSurvivor;if(e.encounterAttacker&&encounterState==='active'&&s===activeSurvivor&&!s.evacuated)return{position:s.g.position,kind:'survivor',s};return{position:player.position,kind:'player'}}
function updateEnemies(dt){
 for(const e of enemies){if(state!=='playing')break;if(e.entry&&updateEnemyEntry(e,dt))continue;
  if(e.boss){e.meleeRepeatLeft=Math.max(0,(e.meleeRepeatLeft||0)-dt);e.counterRest=Math.max(0,(e.counterRest||0)-dt)}
  e.staggerResistance=Math.max(0,(e.staggerResistance||0)-dt);if(e.ambush){const target=e.encounterSurvivor?.g.position;if(target)e.g.rotation.y=Math.atan2(-(target.x-e.g.position.x),-(target.z-e.g.position.z));e.g.userData.arms.forEach((a,i)=>a.rotation.x=1.05+Math.sin(elapsed*3+i*Math.PI+e.phase)*.12);continue}e.flashTime=Math.max(0,(e.flashTime||0)-dt);for(const entry of e.flashMeshes||[])entry.m.material=e.flashTime>0?hitFlashMaterial:entry.material;if(updateKnockback(e,dt,nav)){if(e.creatureMove){e.creatureMove=null;e.warning.visible=false;e.cooldown=.75}if(e.warning.visible){e.warning.position.set(e.g.position.x,.06,e.g.position.z);e.telegraph?.update(e,elapsed)}if(e.g.userData.head)e.g.userData.head.rotation.x=-e.g.rotation.x;continue}
  if(e.boss&&(e.creature||e.leapAttack)){updateBoss(e,dt);continue}
  if(e.creature){updateCreature(e,dt);continue}const lame=!!(e.limbs?.leg0?.broken||e.limbs?.leg1?.broken);if(lame&&e.gear)dropGear(e);const crawling=!e.mount&&!!(e.initialCrawler||lame);e.crawl=T.MathUtils.lerp(e.crawl||0,crawling?1:0,1-Math.exp(-10*dt));e.g.rotation.x=-1.28*e.crawl;e.g.position.y=.18*e.crawl+(e.ride||0);if(e.g.userData.head)e.g.userData.head.rotation.x=-e.g.rotation.x;if(e.grabbing)continue;if(e.boss){updateBoss(e,dt);if(e.mount)poseMount(e);continue}e.cooldown=Math.max(0,e.cooldown-dt);e.stun=Math.max(0,e.stun-dt);e.warning.position.set(e.g.position.x,.05,e.g.position.z);e.chargeTelegraph?.update(e,elapsed);if(e.stun>0){const flinch=Math.sin(Math.PI*(1-Math.min(1,e.stun/.28)));e.g.rotation.z=Math.sin(elapsed*25)*.06;e.g.userData.arms.forEach((arm,i)=>{arm.rotation.x=(e.crawl>.5?2.5:1.05)+flinch*(i?-.18:.18);arm.position.y=1.42;arm.position.z=0});continue}e.g.rotation.z=0;if(e.gear){updateGeared(e,dt);continue}
 if(e.chargeLeft>0){e.chargeLeft=Math.max(0,e.chargeLeft-dt);const before=e.g.position.clone();e.g.position.addScaledVector(e.chargeDir,7.5*legSpeed(e)*dt);nav.resolve(e.g.position,.5);if(e.g.position.distanceTo(before)<dt*3)e.chargeLeft=0;const target=enemyTarget(e);if(!e.chargeHit&&chargeContact(before,e.g.position,target.position,1.6,nav)){e.chargeHit=true;if(target.kind==='player')hurtPlayer(e.damage,'突進を受けました。予告後は横へ回避できます。',e.g.position);else hurtSurvivor(target.s,e.damage)}e.g.rotation.y=Math.atan2(-e.chargeDir.x,-e.chargeDir.z);continue}
 if(e.windupLeft>0&&e.attackMode==='punch'){e.warning.scale.setScalar(punchWarningRadius(e)/1.12);const t=e.attackTarget,center=t?.position.clone().add(new T.Vector3(0,(e.crawl>.5?.45:1.2)+(t.kind==='player'?groundY:0),0));e.warning.visible=true;if(updateZombiePunch(e,dt,center,()=>{if(!t||!nav.lineClear(e.g.position,t.position,0))return;if(t.kind==='player')hurtPlayer(e.damage,'ゾンビの拳が命中。振り出す前に距離を取ってください。',e.g.position);else hurtSurvivor(t.s,e.damage)})){e.warning.visible=false;e.cooldown=1.3}continue}
 if(e.windupLeft>0){e.windupLeft-=dt;e.warning.visible=true;const pulse=.75+Math.sin(elapsed*22)*.2;e.warning.scale.setScalar(e.attackMode==='grab'?1.9/1.12:pulse);e.chargeTelegraph?.update(e,elapsed);e.g.userData.arms.forEach(a=>a.rotation.x=1.4+e.windupLeft*.3);
 if(e.windupLeft<=0){e.warning.visible=false;e.cooldown=e.type==='spitter'?3.4:e.type==='charger'?3:1.3;const t=e.attackTarget;if(e.attackMode==='grab'){if(t?.kind==='player'&&groundY<.5&&e.g.position.distanceTo(player.position)<1.9&&nav.lineClear(e.g.position,player.position,0))startGrab(e);e.cooldown=2;continue}if(e.attackMode==='spit'){if(e.spitDirection)spit(e,null,e.spitDirection);e.spitDirection=null;continue}if(e.attackMode==='charge'){e.chargeLeft=.65;e.chargeHit=false;continue}if(t&&Math.hypot(t.position.x-e.g.position.x,t.position.z-e.g.position.z)<1.8&&nav.lineClear(e.g.position,t.position,0)){
 if(t.kind==='player')hurtPlayer(e.damage,'攻撃を受けました。オレンジの予告中に離れてください。',e.g.position);else{hurtSurvivor(t.s,e.damage)}}
 }continue;}
 const t=enemyTarget(e),hasArms=usableArms(e).length>0,crawlLength=(e.crawl||0)*1.55*e.g.scale.y,dist=Math.max(0,Math.hypot(t.position.x-e.g.position.x,t.position.z-e.g.position.z)-crawlLength),clear=nav.lineClear(e.g.position,t.position,0),ranged=e.type==='spitter'&&dist>4&&dist<15,charging=e.type==='charger'&&e.crawl<.5&&dist>3&&dist<10;
 if((ranged||charging||hasArms&&dist<1.65)&&e.cooldown===0&&clear){e.attackMode=ranged?'spit':charging?'charge':'punch';e.windupLeft=e.windup;e.attackTarget=t;e.g.rotation.y=Math.atan2(-(t.position.x-e.g.position.x),-(t.position.z-e.g.position.z));if(e.attackMode==='spit'){e.g.updateWorldMatrix(true,true);const origin=e.g.localToWorld(new T.Vector3(0,1.72,-.1));e.spitDirection=t.position.clone().add(new T.Vector3(0,1.1,0)).sub(origin).normalize()}if(e.attackMode==='punch'){if(t.kind==='player'&&e.type!=='runner'&&e.crawl<.5&&!grabbedBy&&grabImmunity===0&&(e.closeAttacks||0)%3===1){e.attackMode='grab';e.windupLeft=1.05}else startZombiePunch(e);e.closeAttacks=(e.closeAttacks||0)+1;}e.warning.visible=true;if(e.attackMode==='punch')e.warning.scale.setScalar(punchWarningRadius(e)/1.12);else if(e.attackMode==='grab')e.warning.scale.setScalar(1.9/1.12);e.chargeDir=t.position.clone().sub(e.g.position).setY(0).normalize();playEnemySound('enemy_windup',e.g.position);if(dist<8&&Math.random()<.35)playEnemySound('zombie',e.g.position);continue}
 let movementGoal=t.position,stop=1.2;const away=e.g.position.clone().sub(t.position).setY(0).normalize(),side=new T.Vector3(-away.z,0,away.x);
 if(e.type==='spitter'){movementGoal=t.position.clone().addScaledVector(away,9).addScaledVector(side,Math.sin(elapsed*.8+e.phase)*3);nav.resolve(movementGoal,.6);stop=.7}
 else if((e.type==='flanker'||e.type==='runner')&&dist>3){movementGoal=t.position.clone().addScaledVector(side,e.flankSign*(e.type==='flanker'?4:2.6));nav.resolve(movementGoal,.6);stop=1}
 else if(e.type==='walker'&&dist>3){movementGoal=t.position.clone().addScaledVector(side,Math.sin(elapsed*1.3+e.phase)*1.4);nav.resolve(movementGoal,.6)}
 for(let i=0;i<2;i++){const a=e.g.userData.arms[i];a.rotation.x=(e.crawl>.5?2.5:1.05)+(e.crawl||0)*Math.sin(elapsed*8+i*Math.PI+e.phase)*.45;a.position.y=1.42;a.position.z=0}const moved=moveEntity(e,movementGoal,e.speed,dt,stop);for(let i=0;i<2;i++)e.g.userData.legs[i].rotation.x=moved?Math.sin(elapsed*7+i*Math.PI+e.phase)*.45:0;
 // Keep the crowd separated so a single overlapping stack cannot hit at once.
 let sx=0,sz=0;for(const other of enemies){if(other===e)continue;const dx=e.g.position.x-other.g.position.x,dz=e.g.position.z-other.g.position.z,d=Math.hypot(dx,dz);if(d<.8){const separation=(.8-d)*.5,nx=d>.01?dx/d:Math.cos(e.phase),nz=d>.01?dz/d:Math.sin(e.phase);sx+=nx*separation;sz+=nz*separation}}const separationLength=Math.hypot(sx,sz),separationScale=separationLength?Math.min(1,dt*2.5/separationLength):0;e.g.position.x+=sx*separationScale;e.g.position.z+=sz*separationScale;nav.resolve(e.g.position,.46);
 if(state!=='playing')break;
 }
}
function updateSurvivors(dt){for(const s of survivors){if(s.evacuated){if(s.rescued){animateSurvivor(s.g,'saved',elapsed,player.position);s.leaveIn-=dt;if(s.leaveIn<=0)s.g.visible=false}continue}s.hurt=Math.max(0,s.hurt-dt);let fleeing=false;if(s===activeSurvivor&&encounterState==='active'){const threats=enemies.filter(e=>e.encounterAttacker&&e.encounterSurvivor===s&&!e.ambush).sort((a,b)=>a.g.position.distanceTo(s.g.position)-b.g.position.distanceTo(s.g.position));s.fleeTimer-=dt;if(threats.length&&s.fleeTimer<=0){const away=s.g.position.clone().sub(threats[0].g.position).setY(0);if(away.lengthSq()<.01)away.set(1,0,0);away.normalize();const side=new T.Vector3(-away.z,0,away.x),goal=s.g.position.clone().addScaledVector(away,4).addScaledVector(side,Math.sin(elapsed+s.phase)*1.4);if(goal.distanceTo(s.origin)>8)goal.lerp(s.origin,.5);s.fleeGoal=nav.resolve(goal,.46);s.fleeTimer=.8}s.phase+=dt;if(s.fleeGoal&&moveEntity(s,s.fleeGoal,1.05,dt,.35)){fleeing=true;animateSurvivor(s.g,'flee',elapsed);}}if(!fleeing)animateSurvivor(s.g,'wait',elapsed,player.position.distanceTo(s.g.position)<16?player.position:null);s.marker.position.set(s.g.position.x,.05,s.g.position.z);s.marker.material.opacity=s===activeSurvivor?.95:.55;s.g.rotation.z=s.hurt>0?Math.sin(elapsed*35)*.08:0}}
function resolveEncounter(success){const s=activeSurvivor;if(encounterState!=='active'||!s)return;const saved=success&&s.hp>0;encounterState=saved?'saved':'failed';story.resolve(stageIndex,survivors.indexOf(s),saved);s.evacuated=true;s.marker.visible=false;if(saved){rescued++;upgrades.grant();upgradeDelay=.35;upgradeReason='救助のお礼';s.rescued=true;s.leaveIn=5;s.g.visible=true;burst(s.g.position.clone().add(new T.Vector3(0,1,0)),'9ff1d6',12)}else{s.failed=true;s.g.rotation.x=-1.35;s.g.position.y=.2}for(const e of enemies)if(e.encounterSurvivor===s){e.ambush=false;e.encounterAttacker=false}activeSurvivor=null;stage='extract';if(saved){eventPortrait('rescue');audio.play('ready');if(hp<85){const before=hp;hp=Math.min(100,hp+25);eventPortrait('heal');showRescueReward('HP +'+(hp-before)+' / '+Math.ceil(hp)+'%')}else{const id=rollGun()||['rifle','shotgun','heavy'][Math.floor(Math.random()*3)];showRescueReward(grantWeapon(id))}}sayNext()}
function chooseBossApproach(){const z=T.MathUtils.clamp(player.position.z+(player.position.z<exitPoint.z+8?9:-10),-199,17);return nav.resolve(new T.Vector3(exitPoint.x,0,z),.55)}
function startBoss(cinematic=false){if(bossSpawned)return;releaseGrab(false);bossCheckpoint={stageIndex,kills,headshots,missionTime,gun:equipped.id,ammo,reserve,missileCharge,rescued,encounterState,people:story.snapshot(stageIndex),upgrades:upgrades.snapshot()};bossSpawned=true;stage='boss';radioRing.visible=false;exitRing.visible=false;beacons.visible=false;exitLight.intensity=3;for(const e of [...enemies]){disposeObject(e.g);disposeObject(e.warning)}enemies=[];if(!bossApproach||bossApproach.distanceTo(player.position)<7)bossApproach=chooseBossApproach();const e=spawnEnemy(bossApproach.x,bossApproach.z,STAGES[stageIndex].bossType||'heavy',true);e.boss=true;actorPool.remove(e.g);e.hp=e.maxHp=STAGES[stageIndex].bossHp*12;initLimbs(e);e.summonTimer=6;e.g.scale.setScalar(e.type==='spider'?2.15:e.type==='bird'?2.05:1.5);e.g.rotation.y=Math.atan2(-(player.position.x-e.g.position.x),-(player.position.z-e.g.position.z));e.damage=29+STAGES[stageIndex].threat*7;e.cooldown=2;e.windupLeft=0;e.speed=2.05+STAGES[stageIndex].threat*.27;e.windup=.9;e.warning.scale.setScalar(4.6/1.12);e.telegraph=createBossTelegraph(e.warning);if(!e.creature)e.visual=createBossStyle(e.g,stageIndex);if(STAGES[stageIndex].style==='dozer'){e.mount=bulldozer();e.ride=1.18;e.mount.position.y=-e.ride/1.5;e.g.add(e.mount);e.g.position.y=e.ride;e.g.userData.mountBounds=new T.Box3(new T.Vector3(-1.05,-.75,-1.5),new T.Vector3(1.05,.55,1.15));poseMount(e)}if(!e.creature)for(const side of [-1,1]){const plate=box(e.g,.24,.34,.42,'#565a61',side*.48,1.5,0);e.g.userData.arms[side<0?0:1].attach(plate);}prepareBossArsenal(e);audio.play('missile_boom');if(cinematic)startBossCinematic(e);else story.guide(STAGES[stageIndex].boss+'。ここで、止めます。');}
// Choose an unobstructed point in the same corridor as the boss.
function startBossCinematic(boss){let chosen=null;for(const distance of [8,7,6,5,4]){for(let i=0;i<16;i++){const a=i*Math.PI/8,candidate=boss.g.position.clone().add(new T.Vector3(Math.sin(a)*distance,0,Math.cos(a)*distance));const raw=candidate.clone();nav.resolve(candidate,.55);if(candidate.distanceTo(raw)>.2||!nav.lineClear(candidate,boss.g.position,.3))continue;chosen=candidate;break}if(chosen)break}if(chosen)player.position.copy(chosen);else{const route=nav.findPath(boss.g.position,player.position);if(route.length){const p=route[0];player.position.set(p.x,0,p.z);nav.resolve(player.position,.55)}}groundY=0;vertical=0;jumpAirborne=false;staggerTime=0;staggerVelocity.set(0,0,0);isMoving=false;isRunning=false;mouseDown=false;dragLook=false;keys={};pendingPrimary=false;pendingMelee=null;meleeAnim=0;recoil=0;shake=0;fingerView.reset();meleeView.reset();for(const b of projectiles){disposeObject(b.mesh);if(b.marker)disposeObject(b.marker)}projectiles=[];const d=boss.g.position.clone().sub(player.position);yaw=Math.atan2(-d.x,-d.z);pitch=0;boss.g.rotation.y=Math.atan2(d.x,d.z);bossCinematic={boss,time:0,roared:false};state='boss_cinematic';$('bossCinematic').hidden=false;$('bossCinematicName').textContent=STAGES[stageIndex].boss;$('bossCinematicLine').textContent='足立レイ「'+story.bossLine(stageIndex)+'」';story.drop();$('crosshair').style.display='none';$('mapPanel').hidden=true;setCamera()}
function updateBossCinematic(dt){const c=bossCinematic;if(!c)return;c.time+=dt;const e=c.boss,t=c.time,raise=Math.min(1,t/1.15),roar=Math.max(0,1-Math.abs(t-2)/1.1);if(e.creature){poseCreature(e,elapsed,false,raise);e.g.rotation.x-=.15*roar}else{e.g.rotation.x=-.08*roar;e.g.rotation.z=Math.sin(t*5)*.035*roar;e.g.userData.arms.forEach((arm,i)=>{arm.rotation.x=1.05+raise*.95+Math.sin(t*5+i)*.12*roar;arm.rotation.z=(i?1:-1)*(.2+raise*.35)});e.g.userData.head.rotation.x=-.2*roar;e.visual?.update(elapsed,false)}if(t>1.15&&!c.roared){c.roared=true;playEnemySound('boss_roar',e.g.position);playEnemySound('metal_hit',e.g.position);burst(e.g.position.clone().add(new T.Vector3(0,1.7,0)),'e9a577',14)}setCamera();camera.fov=controls.fov-Math.sin(Math.min(1,t/3.8)*Math.PI)*7;camera.updateProjectionMatrix();if(t>=3.8){e.g.rotation.x=0;e.g.rotation.z=0;e.g.userData.head.rotation.x=0;e.g.userData.arms.forEach(a=>{a.rotation.x=e.creature?0:1.05;a.rotation.z=0});e.cooldown=e.type==='spider'?2:.2;bossCinematic=null;state='playing';keys={};mouseDown=false;$('bossCinematic').hidden=true;$('crosshair').style.display='block';camera.fov=controls.fov;camera.updateProjectionMatrix();story.guide(STAGES[stageIndex].boss+'。ここで、止めます。')}}
function retryBoss(){
 if(state!=='lost'||!bossCheckpoint||bossCheckpoint.stageIndex!==stageIndex)return;
 const saved={...bossCheckpoint};begin();story.restore(stageIndex,saved.people);upgrades.restore(saved.upgrades);story.drop();exploration.unlockForRetry();exploration.parkVehicle();exploration.sealArrival();kills=saved.kills;headshots=saved.headshots;missionTime=saved.missionTime;equipped=GUNS[saved.gun]||GUNS.arm;ammo=saved.ammo;reserve=saved.reserve;missileCharge=saved.missileCharge;fingerView.setWeapon?.(equipped.id);rescued=saved.rescued;encounterState=saved.encounterState;vehicleDone=true;
 for(const s of survivors){s.rescued=survivors.indexOf(s)<saved.rescued;s.failed=!s.rescued;s.evacuated=true;s.g.visible=false;s.marker.visible=false;s.g.position.copy(exitPoint)}
 player.position.set(exitPoint.x,0,exitPoint.z+5);nav.resolve(player.position,.4);setCamera();startBoss(true);notify('ボス戦から再開します。',4);updateHUD();
}
// Exploration checkpoints: boarding the truck, arriving, and each opened gate.
// Progress returns to that moment; the maze is rebuilt from its saved variant.
function saveGateCheckpoint(step,vehiclePending=false){
 // Boarding ends a running rescue in the survivor's favour, as arrival always has.
 if(vehiclePending&&stage==='rescue')resolveEncounter(true);
 gateCheckpoint={stageIndex,variant:scenery.layout.variant,step,vehiclePending,stage:stage==='rescue'?'extract':stage,encounterState:encounterState==='active'?'waiting':encounterState,
  kills,headshots,rescued,missionTime,gun:equipped.id,ammo,reserve,missileCharge,people:story.snapshot(stageIndex),upgrades:upgrades.snapshot(),survivors:survivors.map(s=>({rescued:s.rescued,failed:s.failed}))};
}
// Beside the parked truck, on whichever side leads on to the next gate.
function placeAtArrival(){const from=exploration.checkpoints[0].gatePoint,goal=exploration.checkpoints[1].gatePoint;for(const dz of [12.2,6.5]){player.position.copy(from);player.position.z-=dz;nav.resolve(player.position,.4);if(nav.findPath(player.position,goal).length)return}}
function checkpointLabel(){const c=gateCheckpoint;return c.vehiclePending?'車両戦':c.step===1?'車両の到着地点':`ゲート ${c.step}/3 `}
function retryGate(){
 if(state!=='lost'||!gateCheckpoint||gateCheckpoint.stageIndex!==stageIndex)return;
 const saved=gateCheckpoint;begin(false,{initialWave:false,variant:saved.variant});gateCheckpoint=saved;story.restore(stageIndex,saved.people);upgrades.restore(saved.upgrades);
 ({kills,headshots,rescued,missionTime,ammo,reserve,missileCharge,stage,encounterState}=saved);equipped=GUNS[saved.gun]||GUNS.arm;fingerView.setWeapon?.(equipped.id);
 exploration.openCompletedCheckpoints(saved.step);const gate=exploration.checkpoints[saved.step-1];
 if(!saved.vehiclePending){exploration.parkVehicle();exploration.sealArrival();vehicleDone=true}
 const sealedZ=exploration.checkpoints[0].gatePoint.z-6;
 survivors.forEach((s,i)=>{const was=saved.survivors[i],behind=!saved.vehiclePending&&s.g.position.z>=sealedZ;if(!was.rescued&&!was.failed&&!behind)return;s.rescued=was.rescued;s.failed=!was.rescued;s.started=s.evacuated=true;s.g.visible=s.marker.visible=false});
 for(const e of [...enemies])if(e.encounterSurvivor?.evacuated){disposeObject(e.g);disposeObject(e.warning);enemies.splice(enemies.indexOf(e),1)}
 if(saved.vehiclePending)player.position.copy(gate.boardPoint);else if(saved.step===1)placeAtArrival();else{player.position.copy(gate.gatePoint);player.position.z-=7;nav.resolve(player.position,.4)}setCamera();
 notify(checkpointLabel()+'から再開します。',4);sayNext();
 if(saved.vehiclePending)startVehicleEvent();else{spawnGroup(6);if(saved.step===2)spawnMidBoss()}
 updateHUD();
}
function summonMinions(e){
 scene.updateMatrixWorld(true);const count=Math.min(4,8-enemies.filter(a=>!a.boss).length);let spawned=0;
 for(const [dx,dz] of [[-2.8,3.5],[2.8,3.5],[0,5],[-3,0],[3,0],[0,-3.5],[-4,5],[4,5]]){if(spawned>=count)break;const point=new T.Vector3(T.MathUtils.clamp(e.g.position.x+dx,-34,34),0,T.MathUtils.clamp(e.g.position.z+dz,-199,17));nav.resolve(point,.65);if(point.distanceTo(player.position)<2.7||point.distanceTo(e.g.position)<1.8||!nav.lineClear(point,point)||(!hiddenFromPlayer(point,e.g)&&point.clone().sub(e.g.position).setY(0).normalize().dot(e.g.position.clone().sub(player.position).setY(0).normalize())<.95)||!nav.findPath(point,player.position).length||enemies.some(a=>a!==e&&a.g.position.distanceTo(point)<1))continue;const minion=spawnEnemy(point.x,point.z,e.creature?e.type:spawned===1&&stageIndex>0?'runner':'walker');minion.cooldown=1.8;burst(minion.g.position.clone().add(new T.Vector3(0,.8,0)),'9dc5b9',10);spawned++}
 if(spawned){playEnemySound('metal_break',e.g.position);notify('増援を検知。',3)}
}

function fireBossVolley(e,offsets){
 const direction=e.locked.clone().sub(e.g.position).setY(0).normalize();
 const side=new T.Vector3(-direction.z,0,direction.x);
 for(const offset of offsets)spit(e,{position:e.locked.clone().addScaledVector(side,offset)});
 playEnemySound('boss_roar',e.g.position);
}
function updateCreature(e,dt){
 const {g,boss}=e,spider=e.type==='spider';
 const playerDistance=Math.hypot(player.position.x-g.position.x,player.position.z-g.position.z);
 const canFly=!spider&&usableArms(e).length>0;
 const impactRadius=boss?2.65:1.25;
 e.cooldown=Math.max(0,e.cooldown-dt);
 e.stun=Math.max(0,e.stun-dt);
 e.recovery=Math.max(0,(e.recovery||0)-dt);
 if(boss)e.summonTimer=Math.max(0,e.summonTimer-dt);

 if(e.creatureMove){
  const motion=e.creatureMove;
  motion.elapsed+=dt;
  const progress=Math.min(1,motion.elapsed/motion.duration);
  g.position.lerpVectors(motion.start,e.locked,progress);
  nav.resolve(g.position,boss?.82:.42);
  g.position.y+=Math.sin(Math.PI*progress)*motion.lift;
  poseCreature(e,elapsed,true);
  if(progress<1)return;
  e.creatureMove=null;e.warning.visible=false;
  e.cooldown=e.recovery=boss?1.35:.95;
  playEnemySound(boss?'hammer_impact':'metal_hit',g.position);
  if(boss)burst(g.position.clone().add(new T.Vector3(0,.25,0)),spider?'d8a4ce':'edb590',18);
  if(groundY<(spider?.9:1.85)&&Math.hypot(player.position.x-g.position.x,player.position.z-g.position.z)<impactRadius&&nav.lineClear(g.position,player.position,0)){
   hurtPlayer(e.damage,spider?'クモが飛びかかってきた。':'鳥の急降下攻撃が命中。',g.position);
  }
  return;
 }

 if(e.stun>0){poseCreature(e,elapsed);return}
 if(e.windupLeft>0){
  e.windupLeft=Math.max(0,e.windupLeft-dt);
  poseCreature(e,elapsed);
  if(e.windupLeft>0)return;
  if(e.attackKind==='summon'){
   summonMinions(e);e.summonTimer=10;
  }else if(e.attackKind==='venom'){
   fireBossVolley(e,[-1.65,0,1.65]);
  }else if(e.attackKind==='web'){
   e.webRest=boss?9:6.5;for(const offset of boss?[-2.4,0,2.4]:[0])shootWeb(e,offset);if(boss)hazards.web(e.locked,{radius:2.4,life:6.5});
  }else if(e.attackKind==='feathers'){
   // Burning feathers fall around the player; the gaps between the circles are the way out.
   const turn=Math.random()*Math.PI*2;for(let i=0;i<7;i++){const a=turn+i*Math.PI/3,r=i?3.3:0;hazards.strike(player.position.clone().setY(0).add(new T.Vector3(Math.cos(a)*r,0,Math.sin(a)*r)),{radius:1.3,delay:.95+i*.14,damage:e.damage*.6,kind:'feather',text:'燃える羽が命中。円のすき間へ。'})}
  }else{
   const dive=e.attackKind==='dive'&&canFly;
   e.creatureMove={elapsed:0,start:g.position.clone(),duration:dive?.8:.46,lift:dive?(boss?3.7:1.45):spider?.45:.23};
   playEnemySound(boss?'boss_roar':spider?'spider_attack':'bird_attack',g.position);
   return;
  }
  e.warning.visible=false;e.cooldown=e.recovery=1.35;
  return;
 }

 const clear=nav.lineClear(g.position,player.position,0);
 const summon=boss&&e.summonTimer===0&&enemies.length<6;
 const range=spider?(boss?9:3.4):canFly?(boss?12:5.4):2.6;
 e.webRest=Math.max(0,(e.webRest??(boss?4:1.5+e.phase*.3))-dt);const webbing=spider&&clear&&e.webRest===0&&playerDistance>(boss?4:3.4)&&playerDistance<(boss?14:11);
 if(e.cooldown===0&&(summon||webbing||(clear&&playerDistance<range))){
  e.attackCycle=(e.attackCycle||0)+1;
  const venom=spider&&boss&&(e.attackCycle%2===0||legSpeed(e)===.25);
  e.attackKind=summon?'summon':webbing?'web':venom?'venom':canFly&&boss&&e.attackCycle%3===0?'feathers':canFly?'dive':'pounce';
  e.windupLeft=summon?1.15:(boss?.9:e.windup);
  e.locked=player.position.clone().setY(0);
  g.rotation.y=Math.atan2(g.position.x-e.locked.x,g.position.z-e.locked.z);
  const targeted=e.attackKind==='dive'||e.attackKind==='pounce';
  if(targeted){
   const shift=e.locked.clone().sub(g.position).setY(0);
   const reach=(canFly?range:Math.min(range,boss?6:3.4))*(spider?legSpeed(e):1);
   if(shift.length()>reach)e.locked.copy(g.position).add(shift.setLength(reach)).setY(0);
   nav.resolve(e.locked,boss?.82:.42);
   if(!nav.lineClear(g.position,e.locked,.15))e.locked.copy(g.position).setY(0);
  }
  if(boss&&e.attackKind==='pounce'){startBossGroundLeap(e,e.locked);return}
  e.warning.position.copy(targeted?e.locked:g.position).setY(.07);
  e.warning.scale.setScalar((targeted?impactRadius:1.6)/1.12);
  e.warning.visible=true;
  playEnemySound(boss?'warning':'enemy_windup',g.position);
  poseCreature(e,elapsed);
  return;
 }
 const moved=moveEntity(e,player.position,e.speed,dt,spider?1.1:1.65);
 poseCreature(e,elapsed,moved);
}
const grounded=()=>['dozer','furnace'].includes(STAGES[stageIndex].style); // bosses that neither leap nor throw the street
function poseMount(e){e.g.userData.legs.forEach((leg,i)=>{leg.rotation.x=1.25;leg.rotation.z=(i?1:-1)*.12});if(!(e.meleeCounter>0))e.g.userData.arms.forEach(arm=>arm.rotation.x=Math.min(arm.rotation.x,1.2))}
// The bulldozer breaks down and its driver goes on by foot.
function dismount(e){
 const mount=e.mount;if(!mount)return;for(const entry of e.flashMeshes||[])entry.m.material=entry.material;e.flashMeshes=null;e.g.userData.flashMeshes=null;
 const at=e.g.position.clone().setY(.9);bossBlast(at,1.6);burst(at,'e7b23c',26);for(const [i,part] of [...mount.children].entries())throwFragment(part,new T.Vector3(Math.cos(i*1.7),0,Math.sin(i*1.7)),true);
 mount.removeFromParent();mount.traverse(m=>{m.geometry?.dispose();if(m.userData.ownMaterial)m.material.dispose()});e.mount=null;e.ride=0;e.g.userData.mountBounds=null;e.g.position.y=0;e.g.userData.legs.forEach(leg=>leg.rotation.set(0,0,0));
 e.windupLeft=e.dashLeft=e.stall=0;e.warning.visible=false;e.cooldown=e.recovery=2.2;e.attackCycle=0;
}
const BOSS_NOTES={punch:'パンチ予告。距離を取ってください。',summon:'増援召喚。周囲を警戒してください。',slam:'叩きつけ予告。離れて。',charge:'突進予告。横へ回避。',embers:'炎の予告。光る円から離れて。',volley:'飛び道具。横へ移動。',quake:'地割れ。一直線に走ります。横へ。',drive:'ブルドーザーの突撃。壁にぶつければ、止まります。',rubble:'がれきを飛ばします。すき間へ。',blade:'排土板が来ます。正面から離れて。',tyres:'タイヤが転がります。横か、ジャンプで。',mortar:'煙突の砲撃。円の外へ。',steam:'蒸気が広がります。ジャンプで越えて。'};
function styledMove(e,dist,arms,canCharge){
 const n=e.attackCycle;
 switch(STAGES[stageIndex].style){
  case'crossing':return dist>=4.6&&n%4===0?'quake':'';
  case'dozer':if(e.mount)return dist<4.4?'blade':n%2?'drive':'rubble';return dist<2.6&&arms?'punch':dist<5&&arms===2&&n%2===0?'slam':n%3===0&&canCharge?'charge':'tyres';
  case'furnace':return e.phaseTwo&&n%3===0?'embers':dist<2.6&&arms&&n%2?'punch':dist<8.5&&n%2===0?'steam':'mortar';
 }
 return'';
}
const STYLED=['quake','drive','rubble','blade','tyres','mortar','steam'];
function releaseBossMove(e){
 if(!STYLED.includes(e.attackKind))return false;
 const at=e.g.position.clone().setY(0),to=e.locked.clone().sub(at).setY(0),dir=to.lengthSq()>.01?to.normalize():new T.Vector3(0,0,1),turned=a=>dir.clone().applyAxisAngle(up,a);
 switch(e.attackKind){
  case'quake':for(let i=0;i<8;i++)hazards.strike(at.clone().addScaledVector(dir,2+i*1.9),{radius:1.35,delay:.3+i*.13,damage:e.damage*.6,kind:'stripe',text:'地割れが命中。走る線の横へ。'});playEnemySound('hammer_impact',at);break;
  case'drive':e.dashSpeed=12.5;e.dashLeft=1.5;e.dashHit=false;e.dashDir=dir;playEnemySound('boss_roar',at);break;
  case'rubble':fireBossVolley(e,[-4.2,-2.1,0,2.1,4.2]);break;
  case'blade':{const d=player.position.clone().sub(at).setY(0);playEnemySound('hammer_impact',at);burst(at.clone().addScaledVector(dir,2.2).setY(.6),'d8b06a',24);if(d.length()<4.8&&(d.length()<1||d.normalize().dot(dir)>.25)&&groundY<1.3&&nav.lineClear(at,player.position,0))hurtPlayer(e.damage,'排土板が命中。正面から離れてください。',at);break}
  case'tyres':for(const a of [-.3,0,.3])hazards.tyre(at.clone().addScaledVector(turned(a),1.5),turned(a),{damage:e.damage*.6});playEnemySound('transform_melee',at);break;
  case'mortar':{const aim=player.position.clone().setY(0);for(const [i,[x,z]] of [[0,0],[3,.6],[-2.7,1.6],[.8,-3],[-1.2,3.2]].entries())hazards.strike(aim.clone().add(new T.Vector3(x,0,z)),{radius:1.6,delay:1.05+i*.22,damage:e.damage*.6,kind:'shell',text:'煙突の砲撃が命中。予告円の外へ。'});burst(e.g.position.clone().setY(4.4),'ff9a55',18);playEnemySound('missile_launch',at);break}
  case'steam':hazards.wave(at,{max:11,speed:7.5,damage:e.damage*.6,color:'#ffe9d2',text:'蒸気が命中。ジャンプで越えられます。'});if(e.hp<e.maxHp*.5)e.secondSteam=.75;burst(at.clone().setY(1.4),'f4e6d8',26);playEnemySound('missile_ignite',at);break;
 }
 return true;
}
function prepareBossArsenal(e){
 if(e.type==='spider'||grounded())return;
 const offsets=[[-3.3,2.5,'car'],[3.3,-2.3,'lamp'],[-4,-3.3,'lamp'],[4,3.2,'car'],[0,-5,'bin'],[0,5,'crate']];
 for(const [x,z,kind] of offsets){
  const at=e.g.position.clone().setY(0).add(new T.Vector3(x,0,z)),valid=nav.resolve(at.clone(),kind==='car'?1.55:.7);
  if(valid.distanceToSquared(at)>.09||Math.hypot(at.x-player.position.x,at.z-player.position.z)<2)continue;
  if(kind==='car'||kind==='lamp')scenery.addStreetDecoration(kind,at.x,at.z);
  else props.spawn(kind,at.x,at.z);
 }
}
function graspableNear(e){
 const range=8.5,origin=e.g.position;
 const propsInReach=props.items.filter(p=>p.y===0&&!p.blockade).map(p=>({item:p,g:p.g,kind:p.kind,h:p.h,origin:'prop'}));
 const sceneryInReach=scenery.nearbyDecorations(origin,range).map(p=>({item:p,g:p.g,kind:p.kind,h:p.h,origin:'scenery'}));
 const enemiesInReach=enemies.filter(a=>a!==e&&!a.boss&&!a.ambush&&!a.entry&&!a.grabbing&&a.hp>0)
  .map(a=>({item:a,g:a.g,h:a.creature?1.2:2.1,kind:'enemy',origin:'enemy'}));
 const candidates=[...propsInReach,...sceneryInReach,...enemiesInReach].filter(c=>{
  const delta=c.g.position.clone().sub(origin).setY(0),distance=delta.length();
  if(distance<.25||distance>range)return false;
  const reach=c.kind==='car'?2.05:1.55;
  const approach=c.g.position.clone().addScaledVector(delta.normalize(),-reach).setY(0);
  c.approach=nav.resolve(approach,.62);
  return nav.lineClear(origin,c.approach,0);
 });
 const wantsEnemy=(e.debrisThrows||0)%3===1;
 candidates.sort((a,b)=>{
  const rank=c=>(c.origin==='enemy'&&wantsEnemy?-4:0)+(c.kind==='car'?-2:0)+c.approach.distanceTo(origin);
  return rank(a)-rank(b);
 });
 return candidates[0];
}
function takeDebris(candidate){
 const {item,g,origin}=candidate;
 if(origin==='prop')return props.take(item);
 if(origin==='scenery')return scenery.takeDecoration(item);
 const index=enemies.indexOf(item);
 if(index<0)return false;
 enemies.splice(index,1);actorPool.remove(g);disposeObject(item.warning);
 return true;
}
function discardDebris(candidate){
 if(candidate.origin==='prop')props.discard(candidate.item);
 else if(candidate.origin==='scenery')scenery.discardDecoration(candidate.item);
 else disposeObject(candidate.g);
}
const flyingDebris=[];
const BIRD_DROP_FALL_TIME=.78,BIRD_DROP_DEPARTURE_TIME=BIRD_DROP_FALL_TIME+.55,BIRD_DROP_DESCENT_TIME=1.05;
function cancelBossPropAttack(e){
 const a=e.propAttack;
 if(!a)return;
 if(a.marker)disposeObject(a.marker);
 if(a.guide)disposeObject(a.guide);
 if(a.phase==='windup')discardDebris(a.candidate);
 if(e.type==='bird')e.g.rotation.z=0;
 e.propAttack=null;
}
function clearBossDebris(){
 for(const e of enemies)cancelBossPropAttack(e);
 for(const item of flyingDebris){disposeObject(item.marker);discardDebris(item.candidate)}
 flyingDebris.length=0;
}
function startBossDebrisAttack(e){
 const arms=usableArms(e);
 if(e.type==='spider'||grounded()||!arms.length||e.debrisCooldown>0)return false;
 const distance=Math.hypot(e.g.position.x-player.position.x,e.g.position.z-player.position.z);
 const minRange=e.debrisThrows?5:3.4;
 if(stage!=='boss'||distance<minRange||distance>18)return false;
 const candidate=graspableNear(e);
 if(!candidate)return false;
 e.propAttack={candidate,grip:arms[0],phase:'approach',time:0};
 e.debrisCooldown=6.5;e.attackKind=e.type==='bird'?'drop-prop':'throw-prop';
 e.warning.visible=false;e.followUpVolley=0;
 return true;
}
function findBirdDropLanding(origin,target,radius){
 const bearing=Math.atan2(origin.x-target.x,origin.z-target.z);
 let fallback=null;
 for(const distance of [radius+3.6,radius+2.1]){
  for(const offset of [1,-1,2,-2,0,3,-3,4]){
   const angle=bearing+offset*Math.PI/4;
   const point=target.clone().add(new T.Vector3(Math.sin(angle)*distance,0,Math.cos(angle)*distance));
   const clearPoint=nav.resolve(point.clone(),.85);
   if(clearPoint.distanceToSquared(point)>=.04)continue;
   if(nav.lineClear(target,point,0))return point;
   fallback??=point;
  }
 }
 return fallback;
}
function updateBirdDropExit(e,a){
 const g=e.g;
 if(a.phase==='departing'){
  const t=Math.min(1,a.time/BIRD_DROP_DEPARTURE_TIME);
  const glide=T.MathUtils.smoothstep(t,0,1);
  poseCreature(e,elapsed,true);
  g.position.lerpVectors(a.departure,a.landing,glide);
  g.position.y=a.departure.y+.65*glide;
  g.rotation.y=a.departureYaw+a.turn*T.MathUtils.smoothstep(t,0,.55);
  g.rotation.z=-a.turn*.15*Math.sin(Math.PI*t);
  if(t===1){a.phase='descending';a.time=0;g.rotation.z=0}
  return;
 }
 const t=Math.min(1,a.time/BIRD_DROP_DESCENT_TIME);
 poseCreature(e,elapsed,true);
 g.position.y=T.MathUtils.lerp(a.departure.y+.65,.83,T.MathUtils.smoothstep(t,0,1));
 if(t===1){e.propAttack=null;e.cooldown=e.recovery=.85}
}
function updateBossPropAttack(e,dt){
 const a=e.propAttack,g=e.g,bird=e.type==='bird';
 a.time+=dt;
 if(a.phase==='departing'||a.phase==='descending'){updateBirdDropExit(e,a);return}
 if(!usableArms(e).includes(a.grip)){
  cancelBossPropAttack(e);e.cooldown=.7;return;
 }
 if(a.phase==='approach'){
  if(a.candidate.origin==='enemy'){
   const target=a.candidate.item;
   if(!enemies.includes(target)||target.grabbing){cancelBossPropAttack(e);e.cooldown=.5;return}
   const away=g.position.clone().sub(target.g.position).setY(0).normalize();
   a.candidate.approach.copy(target.g.position).setY(0).addScaledVector(away,Math.min(1.3,g.position.distanceTo(target.g.position)));
   nav.resolve(a.candidate.approach,.62);
  }
  const offset=a.candidate.approach.clone().sub(g.position).setY(0);
  const distance=offset.length();
  if(distance>.55&&a.time<2.8){
   g.rotation.y=Math.atan2(-offset.x,-offset.z);
   g.position.add(offset.setLength(Math.min(e.speed*1.4*dt,distance)));
   nav.resolve(g.position,.62);
   if(bird)poseCreature(e,elapsed,true);
   else g.userData.legs.forEach((p,i)=>p.rotation.x=Math.sin(elapsed*9+i*Math.PI)*.38);
   return;
  }
  if(distance>.65){cancelBossPropAttack(e);e.cooldown=.5;return}
  a.target=player.position.clone().setY(0);a.radius=a.candidate.kind==='car'?2.6:2;
  if(bird)a.landing=findBirdDropLanding(g.position,a.target,a.radius);
  if((bird&&!a.landing)||!takeDebris(a.candidate)){cancelBossPropAttack(e);e.cooldown=.5;return}
  a.phase='windup';a.time=0;a.start=g.position.clone();a.itemStart=a.candidate.g.position.clone();
  a.marker=ring(a.target,'#ff995d',a.radius);a.marker.position.y=.085;a.marker.userData.ownMaterial=true;
  if(!bird){
   const geometry=new T.BufferGeometry().setFromPoints([g.position.clone().setY(.08),a.target.clone().setY(.08)]);
   a.guide=new T.Line(geometry,new T.LineBasicMaterial({color:'#ff9b61',transparent:true,opacity:.6}));
   a.guide.userData.ownMaterial=true;scene.add(a.guide);
  }
  playEnemySound('warning',g.position);
  playEnemySound('metal_hit',a.itemStart);
 }
 const t=Math.min(1,a.time/(bird?1.55:1.1));
 const offset=a.target.clone().sub(g.position).setY(0);
 if(offset.lengthSq()>.05)g.rotation.y=Math.atan2(-offset.x,-offset.z);
 let grip;
 if(bird){
  poseCreature(e,elapsed,true);
  const flight=T.MathUtils.smoothstep(t,.14,.96);
  g.position.lerpVectors(a.start,a.target,flight);
  g.position.y=T.MathUtils.lerp(a.start.y,6.5+Math.min(1,a.candidate.h*.2),flight);
  grip=g.localToWorld(new T.Vector3(0,.26,-.05));
 }else{
  const arm=g.userData.arms[a.grip];
  arm.rotation.x=T.MathUtils.lerp(1.05,2.55,T.MathUtils.smoothstep(t,0,.8));
  grip=arm.userData.fist.getWorldPosition(new T.Vector3());
 }
 const item=a.candidate.g;
 grip.y-=a.candidate.h*.52;
 item.position.lerpVectors(a.itemStart,grip,T.MathUtils.smoothstep(t,0,.36));
 item.rotation.x=(bird?.3:-.4)*t;
 a.marker.material.opacity=.64+.24*Math.sin(elapsed*15);
 if(t<1)return;
 if(a.guide){disposeObject(a.guide);a.guide=null}
 // Keep the marker with the thrown object until the impact.
 flyingDebris.push({candidate:a.candidate,from:item.position.clone(),to:a.target,marker:a.marker,radius:a.radius,bird,age:0,duration:bird?BIRD_DROP_FALL_TIME:.72,damage:e.damage*(a.candidate.kind==='car'?1.28:1.05)});
 a.marker=null;e.debrisThrows=(e.debrisThrows||0)+1;
 playEnemySound('transform_melee',item.position);
 if(bird){
  a.phase='departing';a.time=0;a.departure=g.position.clone();a.departureYaw=g.rotation.y;
  const heading=Math.atan2(g.position.x-a.landing.x,g.position.z-a.landing.z),turn=heading-g.rotation.y;
  a.turn=Math.atan2(Math.sin(turn),Math.cos(turn));
 }
 else{e.propAttack=null;e.cooldown=e.recovery=1.15}
}
function updateFlyingDebris(dt){
 for(let i=flyingDebris.length-1;i>=0;i--){
  const d=flyingDebris[i],g=d.candidate.g,half=d.candidate.h*.5;
  d.age+=dt;
  const u=Math.min(1,d.age/d.duration);
  const before=g.position.clone().add(new T.Vector3(0,half,0));
  g.position.lerpVectors(d.from,d.to,u);
  g.position.y=d.bird?d.from.y*(1-u*u):g.position.y+Math.sin(Math.PI*u)*2.2;
  g.rotation.x+=dt*(d.bird?2.7:7.5);g.rotation.z+=dt*2;
  const center=g.position.clone().add(new T.Vector3(0,half,0)),delta=center.clone().sub(before),length=delta.length();
  const wall=new T.Raycaster(before,delta.normalize(),0,length).intersectObjects(worldBlockers)[0];
  const playerCenter=player.position.clone().add(new T.Vector3(0,groundY+.95,0));
  const hitDirect=!wall&&new T.Line3(before,center).closestPointToPoint(playerCenter,true,new T.Vector3()).distanceTo(playerCenter)<(d.radius>2?.95:.72);
  if(!wall&&!hitDirect&&u<1)continue;
  const point=wall?.point||g.position;
  flyingDebris.splice(i,1);disposeObject(d.marker);discardDebris(d.candidate);
  burst(point,d.candidate.kind==='enemy'?'a4bcb4':'c7ae91',22);
  playEnemySound(d.candidate.kind==='crate'?'wood_break':'hammer_impact',point);
  shake=reducedMotion?0:Math.max(shake,.042);
  const nearby=!wall&&groundY<1.15&&Math.hypot(point.x-player.position.x,point.z-player.position.z)<d.radius&&nav.lineClear(point,player.position,0);
  if(hitDirect||nearby)hurtPlayer(d.damage,d.bird?'落下物が命中。':'投げられた物が命中。',point);
  if(state!=='playing')break;
 }
}
function showBossCounterRing(e){
 const {warning}=e;
 warning.position.copy(e.g.position).setY(.07);
 warning.scale.setScalar(BOSS_COUNTER_RADIUS/1.12);
 warning.material.color.set('#ffc66d');
 warning.material.opacity=.76+Math.sin(elapsed*24)*.18;
 warning.visible=true;
}
function updateBossMeleeCounter(e,dt){
 e.meleeCounter=Math.max(0,e.meleeCounter-dt);
 const progress=1-e.meleeCounter/BOSS_COUNTER_WINDUP;
 const pose=Math.sin(progress*Math.PI*.5);
 if(e.creature){
  poseCreature(e,elapsed,false,.25+pose*.75);
  e.g.rotation.x=e.type==='bird'?.12-pose*.58:-pose*.4;
 }else{
  e.g.rotation.x=-pose*.25;
  e.g.userData.arms.forEach((arm,i)=>{arm.rotation.x=1.15+pose*1.05;arm.rotation.z=(i?1:-1)*pose*.32});
  e.visual?.update(elapsed,e.hp<e.maxHp*.5);
 }
 showBossCounterRing(e);
 if(e.meleeCounter>0)return;
 e.warning.visible=false;
 e.warning.material.color.set('#ffad6d');
 e.g.rotation.x=0;
 if(!e.creature)e.g.userData.arms.forEach(arm=>{arm.rotation.x=1.05;arm.rotation.z=0});
 e.counterRest=e.cooldown=e.recovery=1.15;
 const {x,z}=e.g.position;
 const center=new T.Vector3(x,.85,z);
 playEnemySound('hammer_impact',center);
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  burst(center.clone().add(new T.Vector3(Math.cos(angle)*2.2,0,Math.sin(angle)*2.2)),'ffbf77',4);
 }
 const inReach=Math.hypot(player.position.x-x,player.position.z-z)<BOSS_COUNTER_RADIUS;
 if(inReach&&nav.lineClear(e.g.position,player.position,0)){
  hurtPlayer(e.damage,'ボスの反撃が命中。連打せず、予告円の外へ。',e.g.position);
 }else{
  e.meleeRepeatLeft=0;
 }
}
const BOSS_ROOF_WINDUP=.72,BOSS_ROOF_COOLDOWN=9;
function faceBossLeap(e,target){
 const {x,z}=e.g.position;
 if(Math.hypot(target.x-x,target.z-z)>.05)e.g.rotation.y=Math.atan2(x-target.x,z-target.z);
}
function showBossLeapWarning(e,a){
 const w=e.warning;
 w.position.copy(a.target).setY(.075);
 w.scale.setScalar(a.radius/1.12);
 w.material.color.set(a.roof?'#ff9e74':'#ffd081');
 w.material.opacity=.77+Math.sin(elapsed*19)*.17;
 w.visible=true;
}
function startBossGroundLeap(e,target){
 e.windupLeft=0;e.followUpVolley=0;e.recovery=0;
 const radius=e.type==='spider'?2.65:3.25;
 e.leapAttack={phase:'windup',time:0,start:e.g.position.clone(),target:target.clone(),radius};
 e.telegraph?.update(e,elapsed);
 faceBossLeap(e,target);
 showBossLeapWarning(e,e.leapAttack);
 playEnemySound('warning',e.g.position);
}
function startBossRoofLeap(e){
 if(stage!=='boss'||e.type==='bird'||grounded()||e.roofCooldown>0||e.followUpVolley>0||legSpeed(e)<=.25)return false;
 const start=e.g.position.clone().setY(0);
 const roof=scenery.bossRoofs.find(({point,obstacle})=>{
  const distance=point.clone().setY(0).distanceTo(start);
  const playerDistance=Math.hypot(point.x-player.position.x,point.z-player.position.z);
  return distance>=3.8&&distance<=13&&playerDistance<=14&&nav.lineClear(start,point,.65,obstacle);
 });
 if(!roof)return false;
 e.roofCooldown=BOSS_ROOF_COOLDOWN;e.recovery=0;e.attackKind='roof-leap';
 e.leapAttack={phase:'ascending',time:0,start,roof,radius:e.type==='spider'?3.15:3.7};
 e.warning.visible=false;
 e.telegraph?.update(e,elapsed);
 faceBossLeap(e,roof.point);
 playEnemySound('boss_roar',e.g.position);
 return true;
}
function aimBossRoofStrike(a){
 const {point,obstacle}=a.roof;
 const target=nav.resolve(player.position.clone().setY(0),.9);
 if(Math.hypot(target.x-point.x,target.z-point.z)<=13&&nav.lineClear(target,target,.72)&&nav.lineClear(point,target,.55,obstacle))return target;
 return a.start.clone();
}
function poseBossLeap(e,load,strike=0){
 const g=e.g;
 if(e.creature){
  const height=g.position.y;
  poseCreature(e,elapsed,false,load);
  g.position.y=height;
  g.userData.legs.forEach((leg,i)=>leg.rotation.z=(i?1:-1)*load*.28);
 }else{
  g.userData.legs.forEach(leg=>leg.rotation.x=-load*.57+strike*.32);
  g.userData.arms.forEach((arm,i)=>{arm.rotation.x=1.05+load*1.0+strike*.95;arm.rotation.z=(i?1:-1)*load*.16});
  e.visual?.update(elapsed,e.hp<e.maxHp*.5);
 }
 g.rotation.x=-load*.22+strike*.43;
 if(g.userData.head)g.userData.head.rotation.x=-g.rotation.x;
}
function updateBossLeap(e,dt){
 const a=e.leapAttack,g=e.g;
 a.time+=dt;
 if(a.phase==='ascending'){
  const t=Math.min(1,a.time/.92),roof=a.roof.point;
  g.position.lerpVectors(a.start,roof,T.MathUtils.smoothstep(t,.35,1));
  g.position.y=roof.y*T.MathUtils.smoothstep(t,0,.46)+Math.sin(Math.PI*t)*1.2;
  poseBossLeap(e,.4+.5*Math.sin(t*Math.PI));
  if(t===1){
   g.position.copy(roof);a.phase='perched';a.time=0;a.target=aimBossRoofStrike(a);
   faceBossLeap(e,a.target);
   burst(roof,'c7b39a',12);
   playEnemySound('metal_hit',roof);
   playEnemySound('warning',g.position);
   showBossLeapWarning(e,a);
  }
  return;
 }
 showBossLeapWarning(e,a);
 if(a.phase==='windup'||a.phase==='perched'){
  const t=Math.min(1,a.time/(a.roof?BOSS_ROOF_WINDUP:.7));
  poseBossLeap(e,.2+t*.8);
  if(t===1){a.phase='strike';a.time=0;playEnemySound('boss_roar',g.position)}
  return;
 }
 const t=Math.min(1,a.time/(a.roof?.9:.79)),from=a.roof?.point||a.start;
 if(a.roof){
  g.position.lerpVectors(from,a.target,T.MathUtils.smoothstep(t,0,.67));
  g.position.y=from.y*(1-T.MathUtils.smoothstep(t,.57,1))+Math.sin(Math.PI*t)*.7;
 }else{
  g.position.lerpVectors(from,a.target,T.MathUtils.smoothstep(t,0,1));
  g.position.y+=4*t*(1-t)*(e.creature?2.1:2.6);
 }
 poseBossLeap(e,1-t,T.MathUtils.smoothstep(t,.45,.95));
 if(t<1)return;
 g.position.copy(a.target);
 poseBossLeap(e,0);
 cancelBossLeap(e);e.cooldown=e.recovery=1.25;
 playEnemySound('hammer_impact',g.position);
 burst(g.position.clone().setY(.22),e.creature?'d8a4ce':'ffb97b',a.roof?30:21);
 impactFx.dust(g.position,14,1.8);
 shake=reducedMotion?0:Math.max(shake,.035);
 if(groundY<1.05&&Math.hypot(g.position.x-player.position.x,g.position.z-player.position.z)<a.radius&&nav.lineClear(g.position,player.position,0)){
  hurtPlayer(e.damage*(a.roof?1.12:1),a.roof?'屋上からの突撃が命中。予告円の外へ。':'跳び込み攻撃が命中。予告円の外へ。',g.position);
 }
}
function updateBoss(e,dt){
 e.debrisCooldown=Math.max(0,(e.debrisCooldown||0)-dt);
 e.roofCooldown=Math.max(0,(e.roofCooldown??7.5)-dt);
 if(e.mount&&e.hp<=e.maxHp*.55){dismount(e);playEnemySound('boss_roar',e.g.position);notify('ブルドーザーを破壊。次は、本体です。',4);return}
 if(e.secondSteam>0&&(e.secondSteam-=dt)<=0)hazards.wave(e.g.position,{max:11,speed:7.5,damage:e.damage*.6,color:'#ffe9d2',text:'蒸気が命中。ジャンプで越えられます。'});
 if(e.stall>0){e.stall=Math.max(0,e.stall-dt);e.recovery=e.stall;e.g.rotation.z=Math.sin(elapsed*40)*.012;if(Math.random()<dt*9)burst(e.g.position.clone().add(new T.Vector3(0,1.6,0)),'8d8a86',2);if(!e.stall){e.recovery=0;e.g.rotation.z=0}return}
 if(e.meleeCounter>0){updateBossMeleeCounter(e,dt);return}
 if(e.leapAttack){updateBossLeap(e,dt);return}
 if(e.propAttack){updateBossPropAttack(e,dt);return}
 if(e.cooldown<=dt&&e.windupLeft<=0&&!e.creatureMove&&!(e.dashLeft>0)&&(startBossRoofLeap(e)||startBossDebrisAttack(e)))return;
 if(e.creature){updateCreature(e,dt);return}
 if(e.followUpVolley>0){
  e.followUpVolley=Math.max(0,e.followUpVolley-dt);
  if(e.followUpVolley===0)fireBossVolley(e,[-2.8,-.9,.9,2.8]);
 }
 e.summonTimer=Math.max(0,(e.summonTimer??8)-dt);
 e.cooldown=Math.max(0,e.cooldown-dt);e.warning.position.copy(e.g.position).setY(.06);e.telegraph?.update(e,elapsed);e.visual?.update(elapsed,e.hp<e.maxHp*.5);if(STAGES[stageIndex].embers&&!e.phaseTwo&&e.hp<=e.maxHp*.5){e.phaseTwo=true;playEnemySound('warning',e.g.position);notify(STAGES[stageIndex].boss+'：過熱。炎の予告円から離れてください。',4)}
 if(e.dashLeft>0){e.dashLeft-=dt;const before=e.g.position.clone();e.g.position.addScaledVector(e.dashDir,(e.mount?e.dashSpeed:11*legSpeed(e))*dt);nav.resolve(e.g.position,e.mount?1.35:.8);if(e.mount)for(const p of [...props.items])if(Math.hypot(p.x-e.g.position.x,p.z-e.g.position.z)<2.5)props.damage(p,999);if(before.distanceTo(e.g.position)<dt*3){e.dashLeft=0;if(e.mount){e.stall=2.4;playEnemySound('metal_break',e.g.position);burst(e.g.position.clone().addScaledVector(e.dashDir,1.8).setY(1),'d8b06a',26);shake=reducedMotion?0:.04;notify('壁に激突。動けない今が、機会です。',2.5)}}if(!e.dashHit&&chargeContact(before,e.g.position,player.position,e.mount?2.5:2,nav)){e.dashHit=true;hurtPlayer(e.damage,'大型ボスの突進。横へ回避してください。',e.g.position)}return}
 if(e.windupLeft>0&&e.attackKind==='punch'){e.warning.visible=true;e.warning.scale.setScalar(punchWarningRadius(e)/1.12);const target=player.position.clone().add(new T.Vector3(0,(e.crawl>.5?.45:1.45)+groundY,0));if(updateZombiePunch(e,dt,target,()=>{if(nav.lineClear(e.g.position,player.position,0))hurtPlayer(e.damage,'ボスの拳が命中。予告中に離れてください。',e.g.position)})){e.warning.visible=false;e.cooldown=1.35;e.recovery=e.cooldown}return}
 if(e.windupLeft>0){e.windupLeft-=dt;e.warning.visible=true;e.warning.scale.setScalar(['slam','blade'].includes(e.attackKind)?4.6/1.12:e.attackKind==='steam'?2.2:1);e.g.userData.arms.forEach(a=>a.rotation.x=2);if(e.windupLeft<=0){e.warning.visible=false;if(releaseBossMove(e)){}else if(e.attackKind==='summon'){summonMinions(e);e.summonTimer=10}else if(e.attackKind==='slam'){playEnemySound('hammer_impact',e.g.position);burst(e.g.position.clone().add(new T.Vector3(0,1,0)),'ffae71',24);if(e.g.position.distanceTo(player.position)<4.6&&nav.lineClear(e.g.position,player.position,0))hurtPlayer(e.damage*(usableArms(e).length===1?.65:1),'叩きつけ。予告円の外へ。',e.g.position)}else if(e.attackKind==='embers'){for(const dx of [-2.6,0,2.6])emberFields.spawn(e.locked.clone().add(new T.Vector3(dx,0,0)));audio.play('missile_boom');}else if(e.attackKind==='charge'){e.dashLeft=.85;e.dashHit=false;e.dashDir=e.locked.clone().sub(e.g.position).setY(0).normalize();playEnemySound('metal_break',e.g.position)}else{fireBossVolley(e,[-1.8,0,1.8]);if(e.attackCycle%2===0)e.followUpVolley=.4}e.cooldown=1.65-STAGES[stageIndex].threat*.18;e.recovery=e.cooldown;e.g.userData.arms.forEach(a=>a.rotation.x=.5)}return}
 const facing=player.position.clone().sub(e.g.position);e.g.rotation.y=Math.atan2(-facing.x,-facing.z);const dist=e.g.position.distanceTo(player.position);if(e.cooldown===0){
  e.attackCycle=(e.attackCycle||0)+1;e.recovery=0;
  const arms=usableArms(e).length;
  const canCharge=legSpeed(e)>.25;
  const compensatingCharge=arms<2&&dist>=2.6&&e.attackCycle%2===0;
  const style=STAGES[stageIndex].style,regularCharge=e.attackCycle%3===0&&style!=='crossing',styled=styledMove(e,dist,arms,canCharge);
  if(e.summonTimer===0&&enemies.filter(a=>!a.boss).length<8)e.attackKind='summon';
  else if(styled)e.attackKind=styled;
  else if(e.phaseTwo&&e.attackCycle%3===0)e.attackKind='embers';
  else if(stage==='boss'&&canCharge&&!compensatingCharge&&e.attackCycle%3===2&&dist>=5&&dist<=11){
   const landing=nav.resolve(player.position.clone().setY(0),.85);
   if(nav.lineClear(e.g.position,landing,.55)){e.attackKind='jump-slam';startBossGroundLeap(e,landing);return}
   e.attackKind='volley';
  }
  else if(dist<2.6&&arms)e.attackKind='punch';
  else if(canCharge&&compensatingCharge)e.attackKind='charge';
  else if(dist<5&&arms===2)e.attackKind='slam';
  else if(canCharge&&regularCharge)e.attackKind='charge';
  else e.attackKind='volley';e.windupLeft=e.attackKind==='summon'?1.6:['charge','embers','drive'].includes(e.attackKind)?1.25:1;e.locked=player.position.clone();if(e.attackKind==='punch'){startZombiePunch(e);e.warning.scale.setScalar(punchWarningRadius(e)/1.12)}playEnemySound('warning',e.g.position);notify('ボス：'+(BOSS_NOTES[e.attackKind]||BOSS_NOTES.volley));return}
 e.g.userData.arms.forEach(a=>a.rotation.x=1.05);moveEntity(e,player.position,e.speed,dt,e.mount?3:1.8);if(e.mount)nav.resolve(e.g.position,1.35);e.g.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(elapsed*4+i*Math.PI)*.3);
}
const beacons=new T.Group();scene.add(beacons);const beaconMeshes=[];for(let i=0;i<2;i++){const m=new T.Mesh(new T.CylinderGeometry(i?.22:.65,i?.22:.65,18,16,true),new T.MeshBasicMaterial({color:i?'#e7fff7':'#71e6cc',transparent:true,opacity:i?.35:.12,depthWrite:false,side:T.BackSide}));m.position.y=9;beacons.add(m);beaconMeshes.push(m)}
function updateBeacons(){beacons.visible=state==='playing'&&!['boss','clear','boss_intro'].includes(stage);if(!beacons.visible)return;beacons.position.copy(getGoal().pos);for(let i=0;i<beaconMeshes.length;i++)beaconMeshes[i].material.opacity=(i?.3:.12)*(1+Math.sin(elapsed*3)*.2);}
function updateMission(dt){
 const survivor=(stage==='advance'||stage==='extract')?survivors.find(s=>!s.evacuated&&!s.started&&player.position.distanceTo(s.g.position)<9&&nav.lineClear(player.position,s.g.position)):null;
 if(survivor){activeSurvivor=survivor;survivor.started=true;stage='rescue';encounterState='active';encounterTime=difficulty.rescueTime;for(const e of enemies)if(e.encounterSurvivor===survivor)e.ambush=false;audio.play('warning');story.call(stageIndex,survivors.indexOf(survivor));story.guide('今、助けます。まわりの敵を、先に倒します。')}
 if(stage==='rescue'){encounterTime=Math.max(0,encounterTime-dt);if(!activeSurvivor||activeSurvivor.hp<=0)resolveEncounter(false);else if(!enemies.some(e=>e.encounterAttacker&&e.encounterSurvivor===activeSurvivor))resolveEncounter(true);else if(encounterTime<=0)resolveEncounter(false)}
 exitHintLeft=Math.max(0,exitHintLeft-dt);const atExit=stage==='extract'&&(!exploration.enabled||exploration.gateOpen)&&player.position.distanceTo(exitPoint)<3.4;
 if(atExit&&waitingSurvivor()){if(!exitHintLeft){exitHintLeft=12;story.guide('まだ、生存者がいます。助けてから、先へ進みます。')}}
 else if(atExit){releaseGrab(false);for(const e of [...enemies]){disposeObject(e.g);disposeObject(e.warning)}enemies=[];for(const s of survivors)if(!s.started){s.g.visible=false;s.marker.visible=false}radioRing.visible=false;exitRing.visible=false;beacons.visible=false;stage='boss_intro';bossIntroLeft=2.5;bossApproach=chooseBossApproach();playEnemySound('warning',bossApproach);story.guide('大きな反応が、来ます。矢印の方です。');shake=reducedMotion?0:.025;return}
 if(stage==='clear'){if(enemies.length===0){stage='boss_intro';bossIntroLeft=2.5;bossApproach=chooseBossApproach();playEnemySound('warning',bossApproach);story.guide('大きな反応が、来ます。矢印の方です。');shake=reducedMotion?0:.025}return}
 if(stage==='boss_intro'){if(bossApproach&&bossApproach.distanceTo(player.position)<7){bossApproach=chooseBossApproach();routeTimer=0}bossIntroLeft-=dt;if(bossIntroLeft<=0)startBoss(true);return}
 if(stage==='boss'){if(bossSpawned&&!enemies.some(e=>e.boss))finish(true);return}
 waveTimer-=dt;if(waveTimer<=0){spawnGroup(6+Math.min(2,stageIndex));waveTimer=STAGES[stageIndex].interval}radioRing.visible=false;exitRing.visible=stage==='extract';exitLight.intensity=stage==='extract'?16:3;
}
function getGoal(){if(stage==='boss_defeat')return{pos:bossDefeat?.actor.g.position||exitPoint,title:'大型ボス撃破',tag:'CLEAR',index:'✓'};if(stage==='clear'){const nearest=[...enemies].sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position))[0];return{pos:nearest?.g.position||exitPoint,title:'残敵を排除',tag:'CLEAR',index:'!'}}if(stage==='boss_intro')return{pos:bossApproach||exitPoint,title:'大型反応接近',tag:'WARNING',index:'!'};if(stage==='boss')return{pos:enemies.find(e=>e.boss)?.g.position||exitPoint,title:'大型ボスを撃破',tag:'BOSS',index:'!'};if(stage==='advance'||stage==='rescue')return{pos:(activeSurvivor||survivors[0])?.g.position||radio,title:stage==='rescue'?'生存者を守る':'生存者の反応へ',tag:'RESCUE',index:'◇'};if(stage==='extract'){const waiting=waitingSurvivor();if(waiting)return{pos:waiting.g.position,title:'生存者の反応へ',tag:'RESCUE',index:'◇'};const objective=exploration.goal();if(objective)return objective}return{pos:exitPoint,title:'街路の先へ進む',tag:'EXIT',index:'02'}}
// The goal sign in words: a green guide sign for places to reach, a yellow caution sign for threats.
const GOAL_SIGNS={RESCUE:'生存者',VEHICLE:'救助車両',GATE:'ゲート',ITEM:'鍵',EXIT:'出口',CLEAR:'残っている敵',WARNING:'大型反応',BOSS:'ボス'};
// What a boss is doing, and what to do about it, in plain words.
const BOSS_WORDS={ROOFTOP:'屋上へ移動中',GRABBING:'物をつかんでいる','FLYING AWAY':'飛び去る',DESCENDING:'降りてくる',DIVING:'急降下',POUNCING:'飛びかかる',CHARGE:'突進中',APPROACHING:'接近中',ATTACK:'攻撃',WINGS:'翼',FORELEGS:'前脚',ARMS:'腕','REAR LEGS':'後ろ脚',LEGS:'脚'};
const MOVE_WORDS={'ROOFTOP STRIKE':'屋上からの攻撃','JUMP ATTACK':'跳躍攻撃',INCOMING:'落下中',DROP:'投下',THROW:'投てき',STALLED:'停止中',SLAM:'叩きつけ',PUNCH:'拳',VOLLEY:'連射','EMBER FALL':'火の雨',POUNCE:'飛びかかり',DIVE:'急降下',VENOM:'毒液',WEB:'クモの糸','BURNING FEATHERS':'燃える羽','GROUND SPLIT':'地割れ',BULLDOZER:'ブルドーザー',RUBBLE:'がれき',BLADE:'排土板',TYRES:'タイヤ','CHIMNEY FIRE':'煙突の砲撃',STEAM:'蒸気',SUMMON:'増援',GUARDED:'防御中',RECOVERING:'動きが止まった',COUNTER:'反撃',RUSH:'突進',SHOCKWAVE:'衝撃波','PARCEL BOMB':'荷物爆弾',GUARD:'防御中',CHARGE:'突進'};
const plainWords=text=>{const [lead,rest]=text.split(' / ');return rest?(MOVE_WORDS[lead]||lead)+'。'+rest.replace(' · ','　'):text.replace(/^[A-Z ]+/,w=>BOSS_WORDS[w.trim()]||w).replace(' · ','　')};
// Short captions beside the portrait. States that need no words have none.
const CAPTIONS={'GRABBED':'つかまれた','TARGET DOWN':'目標、停止','MISSION COMPLETE':'作戦完了','REPAIR REQUIRED':'修理が必要','DAMAGE DETECTED':'被弾','RESCUE COMPLETE':'救助完了','REPAIRED':'修復完了','HEADSHOT':'頭部に命中','MISSILES AWAY':'ミサイル発射','MISSILE READY':'ミサイル発射可能','MELEE ATTACK':'近接攻撃','RELOADING':'装填中','INCOMING ATTACK':'攻撃が来る','LOW POWER':'出力低下'};
// At the start of a district its name plate hangs large in the view, then moves to its corner.
let plateLeft=0;function showPlate(){plateLeft=2.6}
function toggleMap(){if(!exploration.enabled||!['playing','paused'].includes(state))return;$('mapPanel').hidden=!$('mapPanel').hidden;$('mapToggle').ariaExpanded=String(!$('mapPanel').hidden)}
function updateHUD(){
  const screen=state==='intro'||state==='select'?'intro':state==='paused'?'paused':state==='won'||state==='lost'?'end':'play';if(document.body?.dataset&&document.body.dataset.screen!==screen)document.body.dataset.screen=screen;
 $('openTestWarp').hidden=!testMode;
 $('vehicleTestWarp').hidden=!testMode;
 $('mapToggle').hidden=!exploration.enabled||!['playing','paused'].includes(state);if($('mapToggle').hidden)$('mapPanel').hidden=true;$('mapToggle').ariaExpanded=String(!$('mapPanel').hidden);$('mapTitle').textContent=STAGES[stageIndex].name.split(' / ')[1]+'の地図';const mapX=x=>(x+35)/70*100,mapY=z=>(23-z)/226*100,layout=scenery.layout,street=document.querySelector?.('.map-street');if(street&&street.dataset.stage!==String(layout.variant)){const rects=layout.walls.map(o=>'<rect x="'+(o.x-o.w/2+35)+'" y="'+(23-o.z-o.d/2)+'" width="'+o.w+'" height="'+o.d+'"/>').join('');const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 226" preserveAspectRatio="none"><rect width="70" height="226" fill="#344b58"/><g fill="#a7b3ad">'+rects+'</g></svg>';street.style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';street.style.backgroundSize='100% 100%';street.dataset.stage=String(layout.variant)}$('mapPlayer').style.left=mapX(player.position.x)+'%';$('mapPlayer').style.top=mapY(player.position.z)+'%';$('mapPlayer').style.transform=`translate(-50%,-50%) rotate(${-yaw}rad)`;for(let i=0;i<20;i++)$('mapWall'+i).style.display='none';for(let i=0;i<3;i++){const c=exploration.checkpoints[i],gate=layout.gates[i],marker=$('mapGate'+i);marker.dataset.open=c?.open?'yes':'no';if(c)marker.style.setProperty?.('--gate-color',c.item.color);marker.style.left=mapX(gate.x-gate.w/2)+'%';marker.style.width=gate.w/70*100+'%';marker.style.top=mapY(gate.z)+'%';$('mapRoom'+i).style.display='none';$('mapShortcut'+i).style.display='none';for(let j=0;j<3;j++)$('mapInner'+i+'_'+j).style.display='none'}const current=exploration.checkpoints.find(c=>!c.open);$('mapFuse').hidden=!current||!current.seen||current.collected;if(current){$('mapFuse').style.color=current.item.color;$('mapFuse').style.top=mapY(current.itemPoint.z)+'%';$('mapFuse').style.left=mapX(current.itemPoint.x)+'%'}const opened=exploration.checkpoints.filter(c=>c.open).length;$('mapInfo').innerHTML=`▲ 現在地　鍵とゲートは同じ色<br>開放 ${opened}/3 · ◆ 目的アイテム / M：閉じる`;
 const survivor=survivors.filter(s=>s.g.visible&&!s.failed).sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position))[0],bubble=$('survivorBubble');bubble.hidden=true;if(survivor&&state==='playing'&&survivor.g.visible&&!survivor.failed){bubble.textContent=survivor.rescued?'ありがとう！':'助けて！';bubble.dataset.state=survivor.rescued?'thanks':'help';const pos=survivor.g.position.clone().add(new T.Vector3(0,2.55,0)).project(camera);if(pos.z>-1&&pos.z<1&&Math.abs(pos.x)<.95&&Math.abs(pos.y)<.95&&player.position.distanceTo(survivor.g.position)<30&&nav.lineClear(player.position,survivor.g.position)){bubble.hidden=false;bubble.style.left=((pos.x+1)*50)+'%';bubble.style.top=((1-pos.y)*50)+'%'}}
 
 $('grabPrompt').hidden=!grabbedBy||state!=='playing';{const [roman,place]=STAGES[stageIndex].name.split(' / ');$('stagePlace').textContent=place;$('stageRoman').textContent=roman;$('stageNumber').textContent=`${stageIndex+1} / ${STAGES.length}`;$('stageName').dataset.fresh=plateLeft>0&&state==='playing'&&!['boss','boss_intro'].includes(stage)?'yes':'no';$('stageName').dataset.motion=reducedMotion?'off':'on'}$('webbed').hidden=webLeft<=0||state!=='playing';if(webLeft>0)$('webbedText').textContent='クモの糸 / 移動低下 '+webLeft.toFixed(1)+'s';const boss=enemies.find(e=>e.boss),mid=!boss&&enemies.find(e=>e.mid&&e.g.position.distanceTo(player.position)<26);$('bossHUD').hidden=!(boss||mid)||state!=='playing';$('bossHUD').dataset.mid=mid?'yes':'no';if(mid){$('bossName').textContent=mid.midName||mid.label;$('bossAction').textContent=plainWords(mid.chargeLeft>0?'RUSH / 横へ':mid.windupLeft>0?({charge:'RUSH / 進路の外へ',stomp:'SHOCKWAVE / ジャンプ',parcel:'PARCEL BOMB / 円の外へ'}[mid.attackMode]||'ATTACK')+' · '+mid.windupLeft.toFixed(1)+'s':mid.cooldown>1.1?'RECOVERING / 攻撃の機会':mid.shield?'GUARD / 頭を狙う':'APPROACHING');$('bossParts').textContent='';$('bossTrail').style.width=$('bossHealth').style.width=Math.max(0,mid.hp/mid.maxHp*100)+'%'}if(boss){$('bossName').textContent=STAGES[stageIndex].boss+(boss.mount?'（ブルドーザー）':'');$('bossAction').textContent=plainWords(boss.meleeCounter>0?'COUNTER / 円の外へ · '+boss.meleeCounter.toFixed(1)+'s':boss.leapAttack?({ascending:'ROOFTOP',perched:'ROOFTOP STRIKE / 円の外へ',windup:'JUMP ATTACK / 円の外へ',strike:'INCOMING / 円の外へ'}[boss.leapAttack.phase]):boss.propAttack?(boss.propAttack.phase==='approach'?'GRABBING':boss.propAttack.phase==='departing'?'FLYING AWAY':boss.propAttack.phase==='descending'?'DESCENDING':boss.type==='bird'?'DROP / 円の外へ':'THROW / 横へ回避'):boss.creatureMove?(boss.attackKind==='dive'?'DIVING':'POUNCING'):boss.stall>0?'STALLED / 攻撃の機会':boss.dashLeft>0?'CHARGE':boss.windupLeft>0?({slam:'SLAM / 円の外へ',punch:'PUNCH / 拳から離れる',volley:'VOLLEY / 横へ回避',charge:'CHARGE / 進路の外へ',embers:'EMBER FALL / 光る円の外へ',pounce:'POUNCE / 円の外へ',dive:'DIVE / 円の外へ',venom:'VENOM / 横へ回避',web:'WEB / 横へ回避',feathers:'BURNING FEATHERS / 円の外へ',quake:'GROUND SPLIT / 線の横へ',drive:'BULLDOZER / 進路の外へ',rubble:'RUBBLE / すき間へ',blade:'BLADE / 正面から離れる',tyres:'TYRES / 横かジャンプ',mortar:'CHIMNEY FIRE / 円の外へ',steam:'STEAM / ジャンプ',summon:'SUMMON / 増援に警戒'}[boss.attackKind]+' · '+boss.windupLeft.toFixed(1)+'s'):boss.recovery?(boss.counterRest>0&&boss.meleeRepeatLeft>0?'GUARDED / 射撃の機会':'RECOVERING / 攻撃の機会'):'APPROACHING');$('bossParts').textContent=BOSS_WORDS[boss.type==='bird'?'WINGS':boss.type==='spider'?'FORELEGS':'ARMS']+' '+usableArms(boss).length+'/2　'+BOSS_WORDS[boss.type==='spider'?'REAR LEGS':'LEGS']+' '+[0,1].filter(i=>!boss.limbs['leg'+i].broken).length+'/2';$('bossTrail').style.width=$('bossHealth').style.width=Math.max(0,boss.hp/boss.maxHp*100)+'%'}
 const directions=getThreatDirections(enemies,player.position,yaw);$('threatHUD').hidden=state!=='playing';
 for(let i=0;i<8;i++){const threat=directions[i],el=$('threat'+i);el.hidden=!threat||i===0;if(!threat)continue;const angle=i*Math.PI/4;el.style.left=(innerWidth/2+Math.sin(angle)*Math.min(innerWidth*.32,300))+'px';el.style.top=(innerHeight/2-Math.cos(angle)*Math.min(innerHeight*.29,210))+'px';el.dataset.urgent=threat.urgent?'yes':'no';$('threatArrow'+i).style.transform='rotate('+(i*45)+'deg)';$('threatText'+i).textContent=threat.label+' '+Math.ceil(threat.distance)+'m'+(threat.count>1?' ×'+threat.count:'');}

 const goal=getGoal(),distance=Math.round(player.position.distanceTo(goal.pos));if(state==='playing'&&(routeStage!==stage||routeTimer<=0)){const route=nav.findPath(player.position,goal.pos);routeWaypoint=route.length>1?route[0]:goal.pos;routeTimer=.8;routeStage=stage}const waypoint=state==='playing'&&routeWaypoint?routeWaypoint:goal.pos,relative=T.MathUtils.euclideanModulo(Math.atan2(-(waypoint.x-player.position.x),-(waypoint.z-player.position.z))-yaw+Math.PI,Math.PI*2)-Math.PI;
 $('phase').textContent=state==='playing'?'ACTIVE':state==='boss_defeat'||state==='won'?'COMPLETE':state==='lost'?'OFFLINE':'STANDBY';$('missionTitle').textContent=goal.title;$('goalDistance').textContent=`${GOAL_SIGNS[goal.tag]||goal.title} ${distance}m`;$('compass').dataset.kind=['CLEAR','WARNING','BOSS'].includes(goal.tag)?'danger':'guide';$('goalArrow').style.transform=`rotate(${-relative}rad)`;$('objectiveMarker').textContent=goal.index;
 const ahead=Math.abs(relative)<.8;$('objectiveMarker').style.opacity=state==='playing'&&ahead?1:0;$('objectiveMarker').style.left=`${50+T.MathUtils.clamp(-relative*44,-36,36)}%`;
 $('ammo').dataset.low=ammo<=Math.ceil(magSize()*.2)&&reloadTimer===0?'yes':'no';const nearbyDrop=gunDrops.filter(d=>d.g.position.distanceTo(player.position)<5).sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position))[0];$('lootHint').hidden=!nearbyDrop||state!=='playing';if(nearbyDrop)$('lootHint').textContent=GUNS[nearbyDrop.id].label+' · '+(GUNS[nearbyDrop.id].mag+GUNS[nearbyDrop.id].reserve)+'発 / '+(equipped.id===nearbyDrop.id?'近づいて補充':'近づいて装備');
 $('reserveAmmo').textContent=Number.isFinite(reserve)?'予備 '+reserve+'発':'予備 ∞';$('weaponName').textContent=equipped.label;$('kills').textContent=String(kills).padStart(2,'0');$('compass').style.visibility=['intro','won','lost'].includes(state)?'hidden':'';$('rescued').textContent=`${rescued}`;$('hptext').textContent=`${Math.ceil(hp)} / 100`;$('hpbar').style.width=hp+'%';$('healthPanel').dataset.critical=hp>0&&hp<30?'yes':'no';$('lowPower').dataset.on=state==='playing'&&hp>0&&hp<30?'yes':'no';$('lowPower').dataset.motion=reducedMotion?'off':'on';$('healthPanel').dataset.paused=state==='paused'?'yes':'no';$('healthPanel').dataset.motion=reducedMotion?'off':'on';$('ammo').innerHTML=reloadTimer>0?'…<span> 装填中</span>':ammo+'<span> / '+magSize()+'</span>';
 let progress=Math.max(0,Math.min(88,(21-player.position.z)/299*88));if(stage==='clear'||stage==='boss_intro')progress=92;if(stage==='boss')progress=96;if(stage==='boss_defeat')progress=99;if(state==='won')progress=100;$('progress').style.width=progress+'%';
 $('wave').textContent=stage==='boss'||stage==='boss_defeat'?'04 / BOSS':stage==='clear'||stage==='boss_intro'?'03 / ボス接近':stage==='rescue'?'02 / 救助':'01 / 進行';$('remaining').textContent=stage==='boss_defeat'?'大型反応 停止':stage==='boss'?'大型反応 '+Math.ceil(boss?.hp||0)+' HP':stage==='clear'?'残敵 '+enemies.length:stage==='boss_intro'?'大型反応接近':stage==='rescue'?'救助 残り '+Math.ceil(encounterTime)+'秒':'敵反応 '+enemies.filter(e=>!e.ambush).length;
 $('survivorList').textContent=encounterState==='active'?'生存者が襲撃中 · 残り '+Math.ceil(encounterTime)+'秒':encounterState==='saved'?rescued+'人 救助成功':encounterState==='failed'?'救助失敗':'生存者の反応を探知';
 $('status').textContent=hp<30?'出力が低下しています':'';$('meleeReady').textContent=meleeTimer>0?`近接 あと${meleeTimer.toFixed(1)}秒`:'';$('avatarRescue').textContent=`救助 ${rescued} / ${SURVIVORS_PER_STAGE}`;
 const nearest=enemies.reduce((a,e)=>e.ambush?a:Math.min(a,e.g.position.distanceTo(player.position)),99),warning=enemies.some(e=>!e.ambush&&((e.windupLeft>0&&e.g.position.distanceTo(player.position)<4)||(e.meleeCounter>0&&Math.hypot(e.g.position.x-player.position.x,e.g.position.z-player.position.z)<BOSS_COUNTER_RADIUS)));
 let speech=grabbedBy?'GRABBED':state==='intro'?'READY':state==='paused'?'STANDBY':state==='boss_defeat'?'TARGET DOWN':state==='won'?'MISSION COMPLETE':state==='lost'?'REPAIR REQUIRED':hurtTimer>0?'DAMAGE DETECTED':portraitEventTimer>0&&portraitEvent==='rescue'?'RESCUE COMPLETE':portraitEventTimer>0&&portraitEvent==='heal'?'REPAIRED':portraitEventTimer>0&&portraitEvent==='headshot'?'HEADSHOT':portraitEventTimer>0&&portraitEvent==='missile'?'MISSILES AWAY':missileCharge===100?'MISSILE READY':meleeAnim>0?'MELEE ATTACK':reloadTimer>0?'RELOADING':warning?'INCOMING ATTACK':hp<30?'LOW POWER':nearest<5?'ENEMY NEARBY':'ALL SYSTEMS READY';
 $('missileGauge').style.width=missileCharge+'%';$('missileLabel').textContent=missileCharge===100?'ミサイル発射可能':'ミサイル '+Math.floor(missileCharge)+'%';$('missileFire').disabled=missileCharge<100||state!=='playing';$('missileFire').dataset.ready=missileCharge===100?'yes':'no';$('reiSpeech').textContent=CAPTIONS[speech]||'';$('crosshair').style.transform=`translate(-50%,-50%) scale(${1+getSpread()*42+shotTimer*2})`;
 portrait.update({t:elapsed,mode:state,moving:isMoving,running:isRunning,jump:groundY,airborne:jumpAirborne,thrust:thrusterTimer,shot:shotTimer,melee:meleeAnim,reload:reloadTimer,hurt:hurtTimer,hp,weapon:meleeWeapon?.id,event:portraitEventTimer>0?portraitEvent:'',danger:warning,near:nearest<5,combat:threatInView(),turn,rescued,stage,missileCharge,firing:mouseDown&&reloadTimer<=0&&meleeAnim<=0&&(equipped.id!=='rifle'||rotarySpeed>=1)});
}
// Enemies behind maze walls do not count, or the portrait would never grow back.
function threatInView(){return state==='playing'&&(stage==='boss'||enemies.some(e=>{if(e.ambush||e.entry)return false;const d=e.g.position.distanceTo(player.position);return d<4||(d<15&&nav.lineClear(e.g.position,player.position,0))}))}
// Crate walls close a passage until smashed; say so the first time one is near.
function updateUpgrades(dt){
 if(state==='playing'){hp=Math.min(100,hp+upgrades.update(dt,hp));
  if(upgrades.takeCounter()){const at=player.position.clone();if(!reducedMotion)shake=.03;const shock=ring(at.clone().setY(.06),'#ffc98a',1);shock.userData.ownMaterial=true;effects.push({m:shock,life:.4,maxLife:.4,expanding:true});audio.play('metal_break');for(const e of [...enemies]){const d=e.g.position.clone().sub(at).setY(0),distance=d.length();if(e.boss||e.ambush||e.entry||distance>3.8||!nav.lineClear(at,e.g.position,0))continue;damageEnemy(e,2,distance>.1?d.normalize():new T.Vector3(0,0,-1),false,'kick');if(state!=='playing')break}}}
  if(state==='playing'&&upgrades.pending&&(upgradeDelay-=dt)<=0)openUpgrades();
  else if(state==='upgrade'&&upgradeReady>0&&(upgradeReady-=dt)<=0)$('upgradeScreen').dataset.ready='yes';
}
// A new upgrade stops the world and frees the mouse cursor until a card is taken.
// For a moment the cards ignore input, so that a shot in progress never picks one.
function showUpgrades(){renderUpgradeScreen(upgrades,$);$('upgradeReason').textContent=upgradeReason;upgradeReady=.45;$('upgradeScreen').dataset.ready='no'}
// How hard the truck is working: away from the barricade, slower through corners, coasting to a stop.
function engineSpeed(){if(state==='vehicle')return vehicle.pace?.()??1;if(state==='vehicle_intro')return Math.min(1,.2+vehicleCinematicTime*.34);if(state==='vehicle_outro')return Math.max(.16,1-vehicleCinematicTime/VEHICLE_OUTRO_DURATION);return 0}
function openUpgrades(){if(state!=='playing'||!upgrades.pending||!upgrades.offers().length)return;state='upgrade';mouseDown=false;dragLook=false;pendingPrimary=false;keys={};audio.setRotarySpeed?.(0);showUpgrades();$('upgradeScreen').hidden=false;$('crosshair').style.display='none';document.exitPointerLock?.()}
function closeUpgrades(){if(state!=='upgrade')return;state='playing';keys={};$('upgradeScreen').hidden=true;$('crosshair').style.display='block';updateHUD();lock()}
function pickUpgrade(i){if(state!=='upgrade'||upgradeReady>0)return;const id=upgrades.offers()[i],text=id&&upgrades.describe(id).text,got=id&&upgrades.choose(i);if(!got)return;audio.play('ready');if(got.evolved){audio.play('missile_ready');eventPortrait('heal')}notify(got.evolved?`進化：${got.label}。${text}`:`${got.label} Lv ${got.level}。${text}`,4);if(upgrades.pending&&upgrades.offers().length)showUpgrades();else closeUpgrades()}
function updateStory(dt){
 if(state==='playing'&&stage==='boss'){const boss=enemies.find(e=>e.boss);if(boss&&boss.hp<boss.maxHp*.5)story.bossHalf(stageIndex);if(hp>0&&hp<30)story.bossDanger()}
 // A single reminder when the same step has gone on for a while.
 if(state==='playing'&&(stage==='advance'||stage==='extract')){const key=stageIndex+nextStep();if(key!==guideKey){guideKey=key;guideLeft=45}else if(guideLeft>0&&(guideLeft-=dt)<=0)sayNext()}
 if(state!=='paused')story.update(dt,state==='playing'||state==='boss_defeat');
}
function hintCrateWall(){if(crateHintShown||toastTimer>0||stage==='rescue'||stage==='boss')return;if(props.items.some(p=>p.blockade&&Math.hypot(p.x-player.position.x,p.z-player.position.z)<6&&nav.lineClear(player.position,{x:p.x+(player.position.x-p.x)*.35,z:p.z+(player.position.z-p.z)*.35},0))){crateHintShown=true;story.guide('木箱が道をふさいでいます。撃つか、近接攻撃で壊します。')}}
// The opening looks down from the night sky to the street. Any key or click skips it.
function startPrologue(){begin();state='prologue';prologueTime=0;story.drop();$('prologue').hidden=false;$('crosshair').style.display='none';updatePrologue(0)}
function updatePrologue(dt){
 prologueTime+=dt;scenery.update(elapsed);const t=prologueTime/PROLOGUE_DURATION,l=story.prologueLine(prologueTime);
 pitch=reducedMotion?0:.55*(1-T.MathUtils.smoothstep(t,.35,1));setCamera();$('prologue').style.setProperty?.('--veil',(1-T.MathUtils.smoothstep(t,.3,.75)*.9).toFixed(3));$('prologue').dataset.who=l.who==='足立レイ'?'rei':'';$('prologueWho').textContent=l.who;$('prologueText').textContent=l.text;
 if(prologueTime>=PROLOGUE_DURATION)endPrologue();
}
function endPrologue(){if(state!=='prologue')return;state='playing';pitch=0;keys={};$('prologue').hidden=true;$('crosshair').style.display='block';story.enter(stageIndex,true);setCamera();showPlate();sayNext();updateHUD()}
function skipScene(){if(state==='prologue'&&prologueTime>.4)endPrologue();else if(state==='travel'&&travelTime>.6)travelTime=TRAVEL_DURATION}
function step(dt){
 if(state!=='playing')audio.setRotarySpeed?.(0);audio.setEngine?.(engineSpeed());music.setDistrict?.(stageIndex);
 music.route?.(audio.musicInput);audio.setScene?.({district:stageIndex,playing:state==='playing'||state==='upgrade',near:enemies.filter(e=>!e.ambush&&e.g.position.distanceTo(player.position)<18).length,boss:stage==='boss'||stage==='boss_intro'||state==='vehicle'||state==='boss_cinematic'||state==='boss_defeat',menu:state==='upgrade'},dt);
  music.update(state==='upgrade'?'playing':state,stage,dt);if(state==='playing'){plateLeft=Math.max(0,plateLeft-dt);contactShadows.update(player.position,enemies,props.items)}if(state!=='paused'){routeTimer-=dt;elapsed+=dt;toastTimer-=dt;if(toastTimer<=0)$('toast').style.opacity=0;missileReadyLeft=Math.max(0,missileReadyLeft-dt);$('missileReadyFX').hidden=missileReadyLeft<=0;rewardNoticeLeft=Math.max(0,rewardNoticeLeft-dt);$('rewardNotice').hidden=rewardNoticeLeft<=0}if(state==='vehicle'){missionTime+=dt;vehicle.update(dt);return}if(state==='vehicle_intro'||state==='vehicle_outro'){const intro=state==='vehicle_intro';vehicleCinematicTime+=dt;vehicleCinematic.draw(intro?'break':'stop',vehicleCinematicTime);if(intro&&!vehicleImpact&&vehicleCinematicTime>=1.15){vehicleImpact=true;audio.play('metal_break')}if(vehicleCinematicTime>=(intro?VEHICLE_INTRO_DURATION:VEHICLE_OUTRO_DURATION)){$('vehicleCinematic').hidden=true;if(intro){state='vehicle';$('vehicleScreen').hidden=false;vehicle.start()}else{state='playing';const gate=exploration.checkpoints[0];if(gate){releaseGrab(false);for(const e of enemies){disposeObject(e.g);disposeObject(e.warning)}enemies=[];for(const b of projectiles){disposeObject(b.mesh);if(b.marker)disposeObject(b.marker)}projectiles=[];pendingMelee=null;for(const survivor of survivors){if(survivor.started||survivor.evacuated||survivor.failed||survivor.g.position.z>=gate.gatePoint.z-6)continue;for(const [dx,dz] of [[-2.3,-1.9],[2.3,-1.9],[0,2.4]]){const pos=nav.resolve(survivor.g.position.clone().add(new T.Vector3(dx,0,dz)),.5),e=spawnEnemy(pos.x,pos.z,'walker');e.ambush=true;e.encounterAttacker=true;e.encounterSurvivor=survivor;e.damage=6;e.cooldown=1.4}}exploration.parkVehicle();exploration.sealArrival();placeAtArrival();if(stage==='advance')stage='extract';saveGateCheckpoint(1)}if(!document.pointerLockElement)lock();$('crosshair').style.display='block';sayNext();setCamera();updateHUD()}}return}if(state==='travel'){travelTime+=dt;travel.update(travelTime);showTravelLine();$('travelProgress').style.width=Math.min(100,travelTime/TRAVEL_DURATION*100)+'%';if(travelTime>=TRAVEL_DURATION){$('travelScreen').hidden=true;begin(true,{lockView:!!document.pointerLockElement})}return}
 if(state==='prologue'){updatePrologue(dt);return}
 if(state==='boss_cinematic'){scenery.update(elapsed);updateBossCinematic(dt)}
 if(state==='boss_defeat'){scenery.update(elapsed);updateSurvivors(dt);updateBossDefeat(dt);if(state==='boss_defeat'){shake*=Math.exp(-6*dt);setCamera()}}
 if(state==='playing'){
 missionTime+=dt;bossSupply.update(dt,player.position,stage==='boss'&&bossSpawned&&enemies.some(e=>e.boss));thrusterTimer=Math.max(0,thrusterTimer-dt);updateGrab(dt);updateGunDrops(dt);const spinning=equipped.id==='rifle'&&mouseDown&&ammo>0&&reloadTimer<=0&&staggerTime<=0&&meleeAnim<=0;rotarySpeed=T.MathUtils.clamp(rotarySpeed+(spinning?dt:-dt),0,1);
 if(rotarySpeed>1-1e-6)rotarySpeed=1;
 if(rotarySpeed<1e-6)rotarySpeed=0;
 audio.setRotarySpeed?.(rotarySpeed);
 if(spinning)fingerView.prepare();
 scenery.update(elapsed);updateBeacons();hintCrateWall();missileCooldown=Math.max(0,missileCooldown-dt);bloom=Math.max(0,bloom-dt*.65);if(pendingMelee){pendingMelee.delay-=dt;if(pendingMelee.delay<=0){pendingMelee=null;performMelee()}}shotTimer=equipped.id==='rifle'&&mouseDown&&reloadTimer<=0?Math.max(-dt,shotTimer-dt):Math.max(0,shotTimer-dt);if(shotTimer<=0&&ammo===0&&reserve===0&&equipped.id!=='arm'&&rotarySpeed===0&&!fingerView.pumping)restoreDefaultGun();meleeTimer=Math.max(0,meleeTimer-dt);meleeAnim=Math.max(0,meleeAnim-dt);hurtTimer=Math.max(0,hurtTimer-dt);hitTimer=Math.max(0,hitTimer-dt);portraitEventTimer=Math.max(0,portraitEventTimer-dt);recoil*=Math.exp(-18*dt);shake*=Math.exp(-12*dt);turn*=Math.exp(-8*dt);
 if(reloadTimer>0){reloadTimer=Math.max(0,reloadTimer-dt);if(!reloadTimer){const load=Math.max(0,Math.min(magSize()-ammo,reserve));ammo+=load;upgrades.reloaded();if(Number.isFinite(reserve))reserve-=load;audio.play('reload_done')}}
 const staggered=staggerTime>0;staggerTime=Math.max(0,staggerTime-dt);const moveStart=player.position.clone(),move=new T.Vector3((keys.KeyD?1:0)-(keys.KeyA?1:0),0,(keys.KeyS?1:0)-(keys.KeyW?1:0));if(staggered)move.set(0,0,0);isMoving=move.lengthSq()>0;isRunning=isMoving&&!!keys.ShiftLeft;move.normalize().applyAxisAngle(up,yaw);player.position.addScaledVector(move,dt*(isRunning?6.7:4.5)*(webLeft>0?.45:1)*upgrades.speed*(grabbedBy?.08:1));if(staggered){player.position.addScaledVector(staggerVelocity,dt);staggerVelocity.multiplyScalar(Math.exp(-5*dt))}nav.resolve(player.position,.4,groundY);resolveEnemyContact(player.position,enemies,moveStart,nav,groundY);if(isMoving&&!staggered&&player.position.distanceTo(moveStart)<.001){isMoving=false;isRunning=false;}
 const previousGroundY=groundY;vertical-=dt*13;let nextHeight=Math.max(0,groundY+vertical*dt),floor=0;if(vertical<=0)for(const p of props.items){const top=p.y+p.h;if(previousGroundY>=top-.03&&nextHeight<=top&&Math.abs(player.position.x-p.x)<p.w/2&&Math.abs(player.position.z-p.z)<p.d/2)floor=Math.max(floor,top)}groundY=Math.max(nextHeight,floor);const fallSpeed=-vertical;if(groundY===floor){vertical=0;jumpAirborne=false}if(previousGroundY>groundY&&vertical===0){audio.play('landing');footstepTimer=.2;landDip=T.MathUtils.clamp(fallSpeed*.022,0,.15);if(groundY===0)impactFx.dust(player.position,6,.6)}landDip*=Math.exp(-9*dt);lean=T.MathUtils.lerp(lean,staggered?0:((keys.KeyA?1:0)-(keys.KeyD?1:0))*.012,1-Math.exp(-9*dt));if(isMoving&&groundY===0&&player.position.distanceTo(moveStart)>.001){footstepTimer-=dt;if(footstepTimer<=0){audio.play(isRunning?'footstep_run':'footstep');footstepTimer=isRunning?.3:.46}}else footstepTimer=Math.min(footstepTimer,.12);setCamera();if(mouseDown)shoot();
 const worldDt=hitStop>0?dt*.2:dt;hitStop=Math.max(0,hitStop-dt);updateSurvivors(worldDt);updateEnemies(worldDt);resolveEnemyContact(player.position,enemies,moveStart,nav,groundY);setCamera();webLeft=Math.max(0,webLeft-worldDt);if(state==='playing')hazards.update(worldDt,player.position,groundY);if(state==='playing')emberFields.update(worldDt,player.position,groundY,point=>{if(nav.lineClear(point,player.position,0))hurtPlayer(6,'炎に接触。円から出るかジャンプしてください。',point)});if(state==='playing')updateProjectiles(dt);if(state==='playing')updateFlyingDebris(worldDt);props.update(dt);if(state==='playing'){const event=exploration.update(player.position,stage,worldDt,()=>stage==='rescue'||!!waitingSurvivor());if(event){routeTimer=0;if(event.type==='held'){audio.play('warning');story.guide(stage==='rescue'?'先に、この人を守ります。':'まだ、出発できません。生存者を、先に助けます。')}else if(event.type==='locked'){audio.play('warning');sayNext()}else if(event.type==='item'){audio.play('ready');audio.play('key_pickup');sayNext();if(stage==='extract'){spawnGroup(KEY_COUNTERATTACK.length,KEY_COUNTERATTACK);waveTimer=Math.max(waveTimer,10)}}else{audio.play('metal_break');if(event.step>1)sayNext();saveGateCheckpoint(event.step,event.step===1);if(event.step===2)spawnMidBoss();if(event.step===1)startVehicleEvent()}}if(state==='playing')updateMission(worldDt)}
 for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.rotation.y=elapsed*.7;p.userData.model.position.y=.8+Math.sin(elapsed*2+i)*.1;if(state==='playing'&&hp<100&&p.position.distanceTo(player.position)<1.3){hp=Math.min(100,hp+35);disposeObject(p);pickups.splice(i,1);eventPortrait('heal');audio.play('ready');notify(`${p.userData.label}を回収。HPを回復しました。`)}}
 }else{isMoving=false;isRunning=false;}
 if(bossDefeat?.clearProjectiles){for(const b of projectiles){disposeObject(b.mesh);if(b.marker)disposeObject(b.marker)}projectiles=[];bossDefeat.clearProjectiles=false}
 if(state!=='paused'){impactFx.update(dt,o=>worldBlockers.includes(o));blastFlashLeft=Math.max(0,blastFlashLeft-dt);blastLight.intensity=25*blastFlashLeft/.16}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];if(state==='paused')continue;e.life-=dt;if(e.actor)updateKnockback(e.actor,dt,nav);if(e.collapse)e.m.rotation.x=e.startRot-Math.min(1,(1.6-e.life)/.55)*1.35;if(e.smoke){const t=1-e.life/e.maxLife;e.m.scale.setScalar(1+t*2);e.m.position.y+=dt*.6;e.m.material.opacity=Math.max(0,e.life/e.maxLife)*.35}if(e.expanding){e.m.scale.setScalar(1+(1-e.life/e.maxLife)*4);e.m.material.opacity=Math.max(0,e.life/e.maxLife)*.7}if(e.fragment){e.v.y-=10*dt;e.m.position.addScaledVector(e.v,dt);e.m.rotation.x+=e.spin.x*dt;e.m.rotation.y+=e.spin.y*dt;e.m.rotation.z+=e.spin.z*dt;if(e.m.position.y<e.floorOffset){e.m.position.y=e.floorOffset;e.v.y=Math.abs(e.v.y)*.25;e.v.x*=Math.exp(-7*dt);e.v.z*=Math.exp(-7*dt)}if(e.life<.4)e.m.scale.multiplyScalar(Math.max(0,1-dt*9))}else if(e.v){e.v.y-=7*dt;e.m.position.addScaledVector(e.v,dt);e.m.rotation.x+=dt*4;e.m.scale.setScalar(Math.min(1,e.life*4))}if(e.life<=0){disposeObject(e.m);effects.splice(i,1)}}
 $('hit').style.display=hitTimer>0?'block':'none';$('damageNumber').style.opacity=hitTimer>0?1:0;$('damage').style.opacity=hurtTimer>0?hurtTimer*.6:0;$('slashFX').style.opacity=0;
 fingerView.update(dt,state,missileCharge===100);if(state==='playing'&&ammo===0&&reserve>0&&!fingerView.pumping&&meleeAnim<=0)reload();if(state==='playing'&&pendingPrimary&&fingerView.ready)shoot();if(state==='playing'||state==='boss_defeat')updateDamagePopups(dt);meleeView.update(dt,state);updateStory(dt);updateUpgrades(dt);if(state!=='paused')hitDirection.update(dt,player.position,yaw,state==='playing');guide.update(dt,state==='playing'&&!testMode?{move:isMoving,shoot:shotTimer>0,melee:meleeAnim>0,dash:isRunning,map:!$('mapPanel').hidden,covered:!$('mapPanel').hidden&&guide.step!=='map'}:null);scanLight.position.copy(camera.position).add(new T.Vector3(0,.7,-1));hudTimer-=dt;if(hudTimer<=0){updateHUD();hudTimer=.06}
}
function openTestWarp(){
 if((state!=='intro'&&!testMode)||!$('soundLab').hidden)return;
 const warp=$('testWarp');
 if(!warp.hidden)return;
 warpResume=['playing','vehicle','vehicle_intro','vehicle_outro','boss_cinematic'].includes(state);
 if(warpResume)pause();
 $('testDistrict').value=String(stageIndex);
 $('testExit').hidden=!testMode;
 warp.hidden=false;
 $('testDistrict').focus?.();
}
function closeTestWarp(){
 $('testWarp').hidden=true;
 if(warpResume&&state==='paused')$('resume').onclick();
 warpResume=false;
}
function warpToTestLocation(district,location){
 if(!Number.isInteger(district)||district<0||district>=STAGES.length)return;
 if(!['start','survivor','key0','gate0','vehicle','arrival','key1','gate1','key2','gate2','exit','boss'].includes(location))return;
 testMode=true;warpResume=false;campaign.invalidate();
 $('testWarp').hidden=true;$('travelScreen').hidden=true;
 stageIndex=district;
 begin(false,{lockView:false,initialWave:location==='start'});
 const checkpoints=exploration.checkpoints;
 const checkpointIndex=Number(location.at(-1));
 const isKey=location.startsWith('key'),isGate=location.startsWith('gate');
 const past=isKey||isGate?checkpointIndex:location==='arrival'?1:location==='boss'||location==='exit'?3:0;
 const vehicle=location==='vehicle';
 if(past||vehicle)exploration.openCompletedCheckpoints(vehicle?1:past);
 if(past){exploration.parkVehicle();exploration.sealArrival();vehicleDone=true}
 let destination=null;
 if(location==='survivor')destination=survivors[0].g.position.clone();
 if(isKey||isGate){
  const checkpoint=checkpoints[checkpointIndex];
  destination=(isKey?checkpoint.itemPoint:checkpoint.boardPoint).clone();
  if(isGate)exploration.collectCheckpoint(checkpoint);
 }
 if(vehicle)destination=checkpoints[0].boardPoint.clone();
 if(location==='arrival')destination=checkpoints[0].gatePoint.clone().add(new T.Vector3(0,0,-12.2));
 if(location==='boss'||location==='exit')destination=exitPoint.clone().add(new T.Vector3(0,0,5));
 if(destination){
  const route=nav.findPath(destination,isKey?checkpoints[checkpointIndex].boardPoint:{x:destination.x,z:destination.z+4});
  const near=route.find(p=>Math.hypot(p.x-destination.x,p.z-destination.z)>=2.5);
  const approach=isKey||isGate||location==='survivor';
  player.position.copy(approach&&near?new T.Vector3(near.x,0,near.z):destination);
  nav.resolve(player.position,.45);
  if(approach){
   const offset=destination.clone().sub(player.position);
   if(offset.lengthSq()>.04)yaw=Math.atan2(-offset.x,-offset.z);
  }
  if(location!=='survivor'){
   stage='extract';
   for(const s of survivors)if(s.g.position.z>player.position.z+10){s.started=s.evacuated=true;s.g.visible=s.marker.visible=false}
   for(const e of [...enemies])if(e.encounterSurvivor?.evacuated){disposeObject(e.g);disposeObject(e.warning);enemies.splice(enemies.indexOf(e),1)}
  }
 }
 notify('TEST MODE · STAGE '+(district+1),2);
 if(vehicle){startVehicleEvent();updateHUD();return}
 if(location==='boss'){startBoss(true);updateHUD();return}
 if(location!=='start'&&location!=='exit')spawnGroup(6);
 setCamera();updateHUD();lock();
}
function frame(){requestAnimationFrame(frame);const seconds=clock.getDelta(),dt=Math.min(seconds,.04);display.watch(seconds,state==='playing');step(dt);armView.update(dt,state,equipped.id,isMoving,rotarySpeed,camera);if(state!=='vehicle'){if(state!=='paused')actorPool.update();renderer.render(scene,camera);armView.render(renderer)}}

$('openTestWarp').onclick=$('introTestWarp').onclick=$('vehicleTestWarp').onclick=openTestWarp;
$('testWarpGo').onclick=()=>warpToTestLocation(Number($('testDistrict').value),$('testLocation').value);
$('testWarpBack').onclick=closeTestWarp;
$('testExit').onclick=()=>{returnToTitle();document.exitPointerLock?.();$('introTestWarp').focus?.()};
$('vehiclePause').onclick=pause;$('mapToggle').onclick=toggleMap;$('mapClose').onclick=toggleMap;$('missileFire').onclick=launchMissile;$('start').onclick=()=>{if(progress.unlocked>1){openSelect();return}state='select';launchStage(0)};$('restart').onclick=()=>{if(state==='won'){if(campaign.valid)openSelect();else startTravel()}else if(stage==='boss'&&bossCheckpoint){campaign.addFailedTime(missionTime-bossCheckpoint.missionTime);retryBoss()}else if(state==='lost'&&gateCheckpoint){campaign.addFailedTime(missionTime-gateCheckpoint.missionTime);retryGate()}else{if(state==='lost')campaign.addFailedTime(missionTime);begin()}};$('restartStage').onclick=()=>{if(state==='lost')campaign.addFailedTime(missionTime);begin()};$('resume').onclick=()=>{state=pausedFrom;$('pause').hidden=true;if(state==='vehicle'){$('vehicleScreen').hidden=false;$('crosshair').style.display='none'}else if(state==='vehicle_intro'||state==='vehicle_outro'){$('vehicleCinematic').hidden=false;$('crosshair').style.display='none'}else{$('crosshair').style.display=state==='boss_cinematic'?'none':'block';}lock();music.update(state,stage)};const volumePanel=bindPreferences(createPreferences(),$,{audio,music,setMotion:on=>{reducedMotion=!on}});$('openSoundLab').hidden=!showsSoundLab();
addEventListener('keydown',e=>{if(!$('testWarp').hidden){if(e.code==='Escape'){e.preventDefault();closeTestWarp()}return}if(e.code==='F8'&&testMode&&!e.repeat){e.preventDefault();openTestWarp();return}if(!$('soundLab').hidden){if(e.code==='Escape')$('closeSoundLab').click();return;}if(!$('pause').hidden&&e.target?.closest?.('#controlSettings'))return;if(['Space','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&(state==='playing'||!e.target?.closest?.('button,input,select,a')))e.preventDefault();keys[e.code]=true;if(state==='select'){if(e.repeat)return;if(e.code==='Escape')$('stageBack').onclick();else{const n=['1','2','3','4','5'].indexOf(e.code.replace(/^(Digit|Numpad)/,''));if(n>=0)launchStage(n)}return}if(state==='upgrade'){if(e.repeat)return;const n=['1','2','3'].indexOf(e.code.replace(/^(Digit|Numpad)/,''));if(n>=0)pickUpgrade(n);return}if(e.code==='KeyM'&&!e.repeat)toggleMap();if(e.code==='KeyQ'&&!e.repeat)launchMissile();if(e.code==='KeyR')reload();if(e.code==='KeyE'&&!e.repeat)melee();if(e.code==='Escape')pause();if(e.code==='Space'&&!e.repeat&&state==='playing'&&!staggerTime&&(groundY===0||props.items.some(p=>Math.abs(groundY-(p.y+p.h))<.03&&Math.abs(player.position.x-p.x)<p.w/2&&Math.abs(player.position.z-p.z)<p.d/2))){vertical=7;jumpAirborne=true;thrusterTimer=.24;audio.play('jump_thruster')}});
addEventListener('keydown',e=>{if(!e.repeat)skipScene()});addEventListener('mousedown',skipScene);addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)everLocked=true;if(!document.pointerLockElement&&!pointerFallback)pause()});
// The mouse stays captured through the drive, so nothing has to be paused or clicked on the way in or out.
$('vehicleCanvas').addEventListener?.('pointerdown',()=>{if(state==='vehicle'&&!document.pointerLockElement)lock()});
renderer.domElement.addEventListener('mousedown',e=>{if(state==='vehicle'&&e.button===0&&document.pointerLockElement){audio.unlock();vehicle.press();return}if(state!=='playing')return;if(e.button===2){melee();return}if(e.button===0){dragLook=true;mouseDown=true;audio.unlock();if(!pointerFallback&&!document.pointerLockElement)lock();shoot()}});
addEventListener('mouseup',()=>{mouseDown=false;dragLook=false;if(state==='vehicle')vehicle.release()});addEventListener('mousemove',e=>{if(state==='vehicle'&&document.pointerLockElement){vehicle.moveAim(e.movementX,e.movementY);return}if(state==='playing'&&(document.pointerLockElement||dragLook)){const look=controls.look(e.movementX,e.movementY);yaw+=look.yaw;pitch=T.MathUtils.clamp(pitch+look.pitch,-1.3,1.3);turn=T.MathUtils.clamp(-e.movementX*.02,-1,1)}});
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);display.apply()});
for(const i of [0,1,2])$('upgradeCard'+i).onclick=()=>pickUpgrade(i);
for(const i of STAGES.keys())$('stageCard'+i).onclick=()=>launchStage(i);$('stageBack').onclick=()=>{returnToTitle();$('start').focus?.()};$('endSelect').onclick=openSelect;$('toSelect').onclick=()=>{if(leaveArmed!=='toSelect'){armLeave('toSelect');return}const at=stageIndex;returnToTitle();stageIndex=at;openSelect();music.update(state,stage)};
$('toTitle').onclick=()=>{if(leaveArmed!=='toTitle'){armLeave('toTitle');return}returnToTitle();music.update(state,stage);$('start').focus?.()};
bindControls(controls,$,()=>{viewRig.scale.set(controls.viewScale,controls.viewScale,1);camera.fov=controls.fov;camera.updateProjectionMatrix()});
bindDifficulty(difficulty,$,()=>{if(state==='select')drawStageSelect();else if(difficulty.easy)campaign.useEasy()});
createSoundLab(audio,pause);$('musicGain').value=music.volume??.13;$('musicGainValue').textContent=Math.round((music.volume??.13)*100)+'%';{let n=-1;$('musicStagePreview').onclick=()=>{n=(n+1)%DISTRICT_TRACKS.length;$('musicStagePreview').textContent='通常BGMを試聴（'+['渋谷','新宿','浅草','町田','足立'][n]+'）';music.preview(DISTRICT_TRACKS[n])}}$('musicBossPreview').onclick=()=>music.preview('boss');$('musicVehiclePreview').onclick=()=>music.preview('vehicle');$('musicStopPreview').onclick=()=>music.stopPreview();$('closeSoundLab').addEventListener('click',()=>music.stopPreview());$('musicGain').oninput=()=>{music.setVolume(Number($('musicGain').value));$('musicGainValue').textContent=Math.round(Number($('musicGain').value)*100)+'%';volumePanel.show()};setCamera();updateHUD();frame();
