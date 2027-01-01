const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
(async()=>{
 const real=await import('./dist/vendor/three.module.js'),{createNavigator}=await import('./dist/navigation.js'),{createPortrait}=await import('./dist/portrait-simple.js');
 const {createMeleeView,chooseMelee,MELEE_DURATION}=await import('./dist/melee-view.js');
 const {planSalvo,sampleSalvoFlight}=await import('./dist/salvo.js'),{getThreatDirections}=await import('./dist/threats.js');
 const {createFingerView}=await import('./dist/finger-view.js');
 const {createWeaponModel}=await import('./dist/weapon-models.js'),{createSurvivor,animateSurvivor}=await import('./dist/survivors.js'),{spreadDirection,advanceProjectile}=await import('./dist/ballistics.js'),{createDestructibles}=await import('./dist/destructibles.js');
 const {createRepairItem,REPAIR_ITEMS}=await import('./dist/repair-items.js');
 const {STAGES,createStageScenery}=await import('./dist/stages.js');
 const {createActorBatchPool}=await import('./dist/actor-batch.js');
 const {batchStaticMeshes}=await import('./dist/static-batch.js');
 const {initLimbs,usableArms,legSpeed,damageLimb,cloneFragment,resolveEnemyContact,PART_LABELS}=await import('./dist/limbs.js');
 const {chargeContact}=await import('./dist/charge-contact.js');
 const {createExploration}=await import('./dist/exploration.js');const campaignModule={...await import('./dist/campaign.js'),...await import('./dist/stage-select.js')};const controlsModule=await import('./dist/controls.js');const endingModule=await import('./dist/ending.js');const difficultyModule=await import('./dist/difficulty.js');const guideModule=await import('./dist/guide.js');const hitDirectionModule=await import('./dist/hit-direction.js');const displayModule=await import('./dist/display.js');const storyModule=await import('./dist/story.js');const upgradesModule=await import('./dist/upgrades.js');const preferencesModule=await import('./dist/preferences.js');
 const {createEmberFields}=await import('./dist/ember-fields.js');const {createImpactFx}=await import('./dist/impact-fx.js');const {createContactShadows}=await import('./dist/contact-shadows.js');
 const {createBossSupply}=await import('./dist/boss-supply.js');
 const {traceEnemyHit}=await import('./dist/enemy-hit.js');
 const {createBossStyle}=await import('./dist/boss-style.js');const hazardsModule=await import('./dist/boss-hazards.js'),gearModule=await import('./dist/enemy-gear.js');
 const {createCreature,poseCreature,enemyHeadCenter}=await import('./dist/creatures.js');
 const {GUNS,rollGun}=await import('./dist/guns.js');
 const {applyKnockback,updateKnockback}=await import('./dist/knockback.js');
 const {startZombiePunch,updateZombiePunch}=await import('./dist/zombie-punch.js');
 const els=new Map(),messages=[],ctx2={fillRect(){},clearRect(){},save(){},restore(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 global.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const el=id=>{if(!els.has(id))els.set(id,{style:{},dataset:{},hidden:false,textContent:'',innerHTML:'',parentElement:{dataset:{}},append(){},addEventListener(){},getContext(){return ctx2}});return els.get(id)};
 const T={...real,WebGLRenderer:class{constructor(){this.domElement=el('canvas');this.shadowMap={}}setSize(){}setPixelRatio(){}render(s){s.updateMatrixWorld()}},Clock:class{getDelta(){return .04}}};
 const context={createBossSupply,createMusic:()=>({update(){},toggle(){}}),initLimbs,usableArms,legSpeed,damageLimb,cloneFragment,resolveEnemyContact,PART_LABELS,createActorBatchPool,batchStaticMeshes,createExploration,createEmberFields,createImpactFx,createContactShadows,chargeContact,traceEnemyHit,DISTRICT_TRACKS:['stage'],createBossStyle,...hazardsModule,...gearModule,createCreature,poseCreature,enemyHeadCenter,createBossTelegraph:()=>({update(){}}),BOSS_PROJECTILE_SPEED:9,ENEMY_PROJECTILE_LIFE:2.4,createChargeTelegraph:()=>({update(){}}),createArmView:()=>({update(){},render(){}}),T,startZombiePunch,updateZombiePunch,applyKnockback,updateKnockback,createSoundLab:()=>{},...campaignModule,...controlsModule,...endingModule,...difficultyModule,...guideModule,...hitDirectionModule,...displayModule,...storyModule,...upgradesModule,...preferencesModule,createTravelScreen:()=>({update(){}}),createVehicleCinematic:()=>({draw(){}}),VEHICLE_INTRO_DURATION:2.8,VEHICLE_OUTRO_DURATION:2.6,createVehicleBattle:(canvas,cb)=>({start(){},release(){},stop(){},update(){cb.onFinish()}}),createWeaponModel,createSurvivor,animateSurvivor,GUNS,rollGun,STAGES,createStageScenery,createRepairItem,REPAIR_ITEMS,planSalvo,sampleSalvoFlight,getThreatDirections,createFingerView,spreadDirection,advanceProjectile,createDestructibles,createMeleeView,chooseMelee,MELEE_DURATION,createNavigator,createPortrait,createAudio:()=>({play:s=>messages.push(s),toggle(){},unlock(){}}),console,Math,innerWidth:1280,innerHeight:800,devicePixelRatio:1,document:{getElementById:el,addEventListener(){},exitPointerLock(){}},addEventListener(){},requestAnimationFrame(){}};vm.createContext(context);
 const world=fs.readFileSync(path.join(__dirname,'dist/world.js'),'utf8').replace(/import .*?;\r?\n/g,'').replace(/export \{.*?\};/g,'');const objects=vm.runInContext(`(()=>{${world};return {scene,camera,renderer,obstacles,worldBlockers,box,ball,cyl,mat}})()`,context);Object.assign(context,objects);
 const main=fs.readFileSync(path.join(__dirname,'dist/mission-game.js'),'utf8').replace(/import .*?;\r?\n/g,'');vm.runInContext(main+`;globalThis.test={begin,startTravel,step,shoot,melee,reload,pause,hurtPlayer,performMelee,startBoss,updateBoss,updateGunDrops,props,launchMissile,damageEnemy,fingerView,getSpread,flight:updateProjectiles,player,camera,nav,spawnEnemy,moveEntity,updateHUD,radio,exitPoint,get:()=>({equipped,reserve,gunDrops,stageIndex,bossSpawned,pickups,state,stage,hp,ammo,kills,headshots,rescued,enemies,survivors,meleeTimer,reloadTimer,projectiles,bloom,missileCharge,missileCooldown}),clear(){for(const e of enemies){disposeObject(e.g);disposeObject(e.warning)}enemies=[]},key:(name,value)=>keys[name]=value,aim:(e,y=1.1)=>{player.position.set(0,0,4);e.g.position.set(0,0,-5);yaw=0;pitch=Math.atan2(1.68-y,9);recoil=0;shotTimer=0;fingerView.prepare();fingerView.update(.3,'playing');setCamera()},setView:(x,z,angle=0,verticalAngle=0)=>{player.position.set(x,0,z);yaw=angle;pitch=verticalAngle;recoil=0;shotTimer=0;fingerView.prepare();fingerView.update(.3,'playing');setCamera()}};`,context);


 context.autoplayPicks=process.argv.includes('--no-upgrades')?-1:Math.max(0,Number((process.argv.find(a=>a.startsWith('--start-upgrades='))||'').split('=')[1])||0);context.autoplayLevel=Math.min(4,Math.max(0,Number(process.argv[2])||0));context.autoplaySeed=Number(process.argv[3])||713;
 const result=vm.runInContext(`(()=>{
 let seed=autoplaySeed;const originalRandom=Math.random;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 try{
 // Spiders and birds carry their heads elsewhere than people do.
 const aimPoint=e=>e.creature?enemyHeadCenter(e.g,new T.Vector3()):e.g.localToWorld(new T.Vector3(0,1.84,0));
 stageIndex=autoplayLevel;upgrades.reset();for(let i=0;i<autoplayPicks;i++)upgrades.grant();upgrades.markStage();begin();let ticks=0,previousStage='',blocked=0,sealed=false,lastPosition=player.position.clone(),path=[],repath=0,events=[],lastKeys='';
 for(;ticks<15000&&['playing','boss_defeat','boss_cinematic','vehicle_intro','vehicle','vehicle_outro'].includes(state);ticks++){
  if(state!=='playing'){step(.04);continue}
  if(autoplayPicks>=0&&upgrades.pending&&upgrades.offers().length)upgrades.choose(0);
  const dt=.04,goal=getGoal().pos.clone();if(ticks%750===0&&stage==='extract')events.push({trace:Math.round(missionTime),player:player.position.toArray(),goal:goal.toArray(),route:nav.findPath(player.position,goal)});keys={};
  let enemy=enemies.filter(e=>{e.g.updateWorldMatrix(true,true);const head=aimPoint(e),d=head.clone().sub(camera.position),hit=traceProjectile(camera.position,d.clone().normalize(),d.length()+.5,{owner:'player'});return hit?.enemy===e}).sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position))[0];
  if(stage!==previousStage){events.push({stage,time:Math.round(missionTime),hp:Math.ceil(hp),rescued,kills});previousStage=stage;path=[];repath=0}
  let destination=goal.clone(),stop=stage==='advance'?3:stage==='rescue'?3.5:stage==='extract'?1:stage==='clear'?3:7;
  if(stage==='boss'&&enemy){const bz=STAGES[stageIndex].exit[1],route=[[-4,bz+5],[4,bz+5],[4,bz-1],[-4,bz-1]],pt=route[Math.floor((missionTime-32)/3)%4]||route[0];destination.set(pt[0],0,pt[1]);stop=.5}
  const followers=survivors.filter(s=>s.rescued&&!s.evacuated);if(stage==='escort'&&followers.some(s=>s.g.position.distanceTo(player.position)>6))stop=99;
  if(player.position.distanceTo(destination)>stop){repath-=dt;if(repath<=0||!path.length){path=nav.findPath(player.position,destination);repath=.5;
   // Crate walls are meant to be smashed: open the nearest one when no route is left.
   blocked=path.length||stage==='boss'?0:blocked+1;if(blocked>4){blocked=0;const crate=[...props.items].sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position)).find(p=>p.blockade)||props.items[0];if(crate){events.push({smashed:crate.kind,blockade:!!crate.blockade,time:Math.round(missionTime)});for(const c of [...props.items])if(c===crate||crate.blockade&&c.blockade)props.damage(c,999)}else if(!sealed){sealed=true;events.push({sealed:true,time:Math.round(missionTime),player:player.position.toArray(),goal:goal.toArray()})}}}while(path.length&&Math.hypot(path[0].x-player.position.x,path[0].z-player.position.z)<.4)path.shift()}
  else path=[];
  if(enemy){enemy.g.updateWorldMatrix(true,true);const head=aimPoint(enemy),d=head.clone().sub(player.position),height=head.y; yaw=Math.atan2(-d.x,-d.z);pitch=Math.atan2(1.68-height,Math.hypot(d.x,d.z));mouseDown=true;if(d.length()<2.4&&meleeTimer<=0)melee()}
  else{mouseDown=false;const d=destination.clone().sub(player.position);yaw=Math.atan2(-d.x,-d.z);pitch=0}
  if(path.length){const vector=new T.Vector3(path[0].x-player.position.x,0,path[0].z-player.position.z).normalize().applyAxisAngle(up,-yaw);if(vector.z<-.3)keys.KeyW=true;if(vector.z>.3)keys.KeyS=true;if(vector.x>.3)keys.KeyD=true;if(vector.x<-.3)keys.KeyA=true}
  if(missileCharge>=100&&(enemies.length>=3||stage==='boss'))launchMissile();step(dt);const keyState=exploration.checkpoints.map(c=>c.open?'O':c.collected?'I':c.seen?'S':'-').join('');if(keyState!==lastKeys){events.push({keys:keyState,time:Math.round(missionTime),player:player.position.toArray()});lastKeys=keyState}
 }
 events.push({state,stage,time:Math.round(missionTime),hp:Math.ceil(hp),rescued,kills,survivors:survivors.map(s=>Math.ceil(s.hp)),enemies:enemies.length,boss:enemies.filter(e=>e.boss).map(e=>({position:e.g.position.toArray(),hp:e.hp,windup:e.windupLeft,cooldown:e.cooldown})),player:player.position.toArray(),goal:{tag:getGoal().tag,position:getGoal().pos.toArray()},route:nav.findPath(player.position,getGoal().pos),nearObstacles:obstacles.filter(o=>Math.abs(o.z-player.position.z)<5).map(o=>({x:o.x,z:o.z,w:o.w,d:o.d})),checkpoints:exploration.checkpoints.map(c=>({seen:c.seen,collected:c.collected,open:c.open})),ammo,projectiles:projectiles.length});return events;
 }finally{Math.random=originalRandom}
 })()`,context,{timeout:90000});if(process.argv.includes('--assert-clear'))assert.equal(result.at(-1).state,'won','seeded normal-gameplay pilot must clear');console.log(JSON.stringify(process.argv.includes('--brief')?result.at(-1):result,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
