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
 const {traceEnemyHit}=await import('./dist/enemy-hit.js');
 const {createBossStyle}=await import('./dist/boss-style.js');const hazardsModule=await import('./dist/boss-hazards.js'),gearModule=await import('./dist/enemy-gear.js');
 const {createCreature,poseCreature,enemyHeadCenter}=await import('./dist/creatures.js');
 const {createBossSupply}=await import('./dist/boss-supply.js');
 const {GUNS,rollGun}=await import('./dist/guns.js');
 const {applyKnockback,updateKnockback}=await import('./dist/knockback.js');
 const {startZombiePunch,updateZombiePunch}=await import('./dist/zombie-punch.js');
 const els=new Map(),messages=[],spatialSounds=[],ctx2={drawImage(){},fillRect(){},clearRect(){},save(){},restore(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 global.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const el=id=>{if(!els.has(id))els.set(id,{style:{},dataset:{},hidden:id==='testWarp',textContent:'',innerHTML:'',parentElement:{dataset:{}},append(){},addEventListener(){},getContext(){return ctx2}});return els.get(id)};
 const T={...real,WebGLRenderer:class{constructor(){this.domElement=el('canvas');this.shadowMap={}}setSize(){}setPixelRatio(){}render(s){s.updateMatrixWorld()}},Clock:class{getDelta(){return .04}}};
 let vehicleCallbacks;const context={createBossSupply,createMusic:()=>({update(){},toggle(){}}),initLimbs,usableArms,legSpeed,damageLimb,cloneFragment,resolveEnemyContact,PART_LABELS,createActorBatchPool,batchStaticMeshes,createExploration,createEmberFields,createImpactFx,createContactShadows,chargeContact,traceEnemyHit,DISTRICT_TRACKS:['stage'],createBossStyle,...hazardsModule,...gearModule,createCreature,poseCreature,enemyHeadCenter,createBossTelegraph:()=>({update(){}}),BOSS_PROJECTILE_SPEED:9,ENEMY_PROJECTILE_LIFE:2.4,createChargeTelegraph:()=>({update(){}}),createArmView:()=>({update(){},render(){}}),T,startZombiePunch,updateZombiePunch,applyKnockback,updateKnockback,createSoundLab:()=>{},...campaignModule,...controlsModule,...endingModule,...difficultyModule,...guideModule,...hitDirectionModule,...displayModule,...storyModule,...upgradesModule,...preferencesModule,createTravelScreen:()=>({update(){}}),createVehicleCinematic:()=>({draw(){}}),VEHICLE_INTRO_DURATION:2.8,VEHICLE_OUTRO_DURATION:2.6,createVehicleBattle:(canvas,cb)=>(vehicleCallbacks=cb,{start(){},release(){},stop(){},update(){cb.onFinish()}}),createWeaponModel,createSurvivor,animateSurvivor,GUNS,rollGun,STAGES,createStageScenery,createRepairItem,REPAIR_ITEMS,planSalvo,sampleSalvoFlight,getThreatDirections,createFingerView,spreadDirection,advanceProjectile,createDestructibles,createMeleeView,chooseMelee,MELEE_DURATION,createNavigator,createPortrait,createAudio:()=>({play:s=>messages.push(s),playAt:(s,position)=>{messages.push(s);spatialSounds.push({kind:s,...position})},toggle(){},unlock(){}}),console,Math,innerWidth:1280,innerHeight:800,devicePixelRatio:1,document:{getElementById:el,addEventListener(){},exitPointerLock(){}},addEventListener(){},requestAnimationFrame(){}};vm.createContext(context);
 const world=fs.readFileSync(path.join(__dirname,'dist/world.js'),'utf8').replace(/import .*?;\r?\n/g,'').replace(/export \{.*?\};/g,'');const objects=vm.runInContext(`(()=>{${world};return {scene,camera,renderer,obstacles,worldBlockers,box,ball,cyl,mat}})()`,context);Object.assign(context,objects);
 const main=fs.readFileSync(path.join(__dirname,'dist/mission-game.js'),'utf8').replace(/import .*?;\r?\n/g,'');vm.runInContext(main+`;globalThis.test={settle:n=>{const s=survivors[n];s.started=s.evacuated=s.failed=true},openGate:n=>{const c=exploration.checkpoints[n];exploration.collectCheckpoint(c);player.position.copy(c.boardPoint);keys={}},exploration,scenery,obstacles,campaign,endVehicle:()=>{vehicle.stop();state='vehicle_outro';vehicleCinematicTime=99},vehicleDown:()=>{state='vehicle';finish(false,'x')},setStage:i=>stageIndex=i,setRun:o=>{({kills=kills,rescued=rescued,missionTime=missionTime,ammo=ammo}=o)},lose:()=>finish(false,'x'),cp:()=>gateCheckpoint,time:()=>missionTime,burst,explodeMissile,effectState:()=>({effects,blastLight}),begin,retryBoss,startTravel,step,shoot,melee,reload,pause,hurtPlayer,performMelee,startBoss,updateBoss,emberFields,updateGunDrops,props,launchMissile,damageEnemy,fingerView,getSpread,flight:updateProjectiles,player,camera,nav,spawnEnemy,moveEntity,updateHUD,radio,exitPoint,get:()=>({equipped,reserve,gunDrops,stageIndex,bossSpawned,pickups,state,stage,hp,ammo,kills,headshots,rescued,enemies,survivors,meleeTimer,reloadTimer,projectiles,bloom,missileCharge,missileCooldown}),clear(){for(const e of enemies){disposeObject(e.g);disposeObject(e.warning)}enemies=[]},key:(name,value)=>keys[name]=value,aim:(e,y=1.1)=>{player.position.set(0,0,4);e.g.position.set(0,0,-5);yaw=0;pitch=Math.atan2(1.68-y,9);recoil=0;shake=0;shotTimer=0;fingerView.prepare();fingerView.update(.3,'playing');setCamera()},setView:(x,z,angle=0,verticalAngle=0)=>{player.position.set(x,0,z);yaw=angle;pitch=verticalAngle;recoil=0;shake=0;shotTimer=0;fingerView.prepare();fingerView.update(.3,'playing');setCamera()}};`,context);

 const t=context.test,node=id=>els.get(id),wallsOf=()=>JSON.stringify(t.scenery.layout.walls);
 const only=process.argv[2]===undefined?null:Number(process.argv[2]),half=process.argv[3]===undefined?null:Number(process.argv[3]); // stage and half, to run the parts side by side
 for(let stageNo=0;stageNo<5;stageNo++)if(only===null||only===stageNo)for(let round=half?10:0;round<(half===0?10:20);round++){
  t.setStage(stageNo);t.campaign.reset();t.begin();
  // Before any checkpoint a defeat still restarts the stage.
  t.lose();assert(node('restart').textContent.includes('このステージ'));assert(node('restartStage').hidden);
  t.setStage(stageNo);t.begin();const maze=wallsOf();
  const die=()=>{t.clear();t.lose();assert.equal(t.get().state,'lost');assert(!node('restartStage').hidden,'full restart stays available')};
  // 1. Boarding: losing the vehicle battle returns to the vehicle battle.
  t.setRun({kills:7,missionTime:100});t.openGate(0);t.step(.04);assert.equal(t.get().state,'playing','the truck waits for the first survivor');assert(!t.exploration.checkpoints[0].open);t.settle(0);t.step(.04);assert.equal(t.get().state,'vehicle_intro');assert(t.cp().vehiclePending);
  t.setRun({kills:20,missionTime:150});t.vehicleDown();assert(node('restart').textContent.includes('車両戦'));node('restart').onclick();
  assert.equal(t.get().state,'vehicle_intro');assert.equal(t.get().kills,7);assert.equal(wallsOf(),maze,'same maze');
  // 2. Arrival.
  t.endVehicle();t.step(.04);assert.equal(t.get().state,'playing');assert(!t.cp().vehiclePending);assert.notEqual(t.get().stage,'advance');
  // The two-high crate wall is meant to be smashed, so clear it before pathing.
  const reach=(n,msg)=>{for(const crate of t.props.items.filter(p=>p.kind==='crate'||p.kind==='bin'))t.props.damage(crate,999);assert(t.nav.findPath(t.player.position,t.exploration.checkpoints[n].itemPoint).length,msg)};
  reach(1,'the arrival point is never sealed in');
  t.setRun({kills:30});die();assert(node('restart').textContent.includes('到着地点'));node('restart').onclick();
  assert.equal(t.get().state,'playing');assert.equal(t.get().hp,100);assert.equal(t.get().kills,7);assert.equal(wallsOf(),maze);reach(1,'second key reachable after retry');
  assert(t.get().survivors.filter(s=>s.g.visible).every(s=>s.g.position.z<gatesZ(t)),'no survivor left behind the sealed wall');
  // 3. Gates two and three, dying twice at each.
  for(const n of [1,2]){t.clear();t.setRun({kills:40+n,missionTime:200+n*50,ammo:9});t.openGate(n);t.step(.04);assert.equal(t.cp().step,n+1);
   for(let again=0;again<2;again++){t.setRun({kills:99,missionTime:260+n*50});die();assert(node('restart').textContent.includes('ゲート '+(n+1)));node('restart').onclick();
    assert.equal(t.get().kills,40+n);assert.equal(t.get().ammo,9);assert.equal(wallsOf(),maze);assert.equal(t.exploration.checkpoints.filter(c=>c.open).length,n+1);
    assert(t.player.position.z<t.exploration.checkpoints[n].gate.mesh.position.z,'restart stands past the gate');
    assert(!t.obstacles.some(o=>Math.abs(o.x-t.player.position.x)<o.w/2+.2&&Math.abs(o.z-t.player.position.z)<o.d/2+.2),'restart is not inside an obstacle');
    assert(t.get().enemies.every(e=>e.g.position.distanceTo(t.player.position)>2.5),'no enemy on top of the player');
    if(n===1)reach(2,'third key reachable after retry');else assert(t.nav.findPath(t.player.position,{x:t.exitPoint.x,z:t.exitPoint.z+3}).length,'boss square reachable');
   }}
  assert.equal(t.campaign.totals().retries,7,'each defeat counts as a retry');
  // 4. The boss checkpoint takes over, and the full restart clears everything.
  t.startBoss(false);die();assert(node('restart').textContent.includes('ボス戦'));node('restartStage').onclick();assert.equal(t.cp(),null);assert.equal(t.get().kills,0);assert.equal(t.player.position.z,21);
 }
 function gatesZ(t){return t.exploration.checkpoints[0].gatePoint.z}
 console.log('PASS: checkpoints at the vehicle, arrival and both gates across 60 random mazes');
})().catch(e=>{console.error(e);process.exit(1)});
