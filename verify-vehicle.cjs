const assert=require('assert');
(async()=>{
const T=await import('./dist/vendor/three.module.js'),{createVehicleBattle}=await import('./dist/vehicle-event.js'),{createVehicleView}=await import('./dist/vehicle-scene.js'),{createRoute,OBSTACLES,OBSTACLE_STATS,BLOCK,ROAD,TURN_RADIUS,DRIVE,SPEED,phaseAt}=await import('./dist/vehicle-route.js'),{createWeaponModel}=await import('./dist/weapon-models.js'),{DISTRICT_STYLE}=await import('./dist/district-dressing.js'),{createSurvivor,animateSurvivor,LOOKS}=await import('./dist/survivors.js');
const seeded=n=>()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296};
// Routes: always turn, always go straight somewhere, never jump, never cross themselves, stay on the road.
const shapes=new Set();
for(let seed=1;seed<=300;seed++){
 const r=createRoute(seeded(seed*7919));shapes.add(r.turns.join());
 const opening=r.turns.slice(1,4);assert(opening.some(Boolean)&&opening.some(t=>!t),'the first stretch has both a turn and a straight junction');assert(r.turns.slice(4,8).some(Boolean),'the rush has a turn');for(const k of [9,10])assert.equal(r.turns[k],0,'straight on at the finish');
 assert.equal(new Set(r.nodes.map(n=>Math.round(n.x)+','+Math.round(n.z))).size,r.nodes.length,'the route never crosses itself');
 for(let s=.5;s<BLOCK*10.5;s+=.5){const a=r.pose(s-.5),b=r.pose(s),d=Math.hypot(a.x-b.x,a.z-b.z);assert(d>.3&&d<.51,'no jump at '+s+': '+d);assert(Math.abs(a.h-b.h)<.09,'heading is continuous');
  const off=v=>Math.abs(v-Math.round(v/BLOCK)*BLOCK),lane=Math.min(off(b.x),off(b.z)),corner=off(b.x)>ROAD/2&&off(b.z)>ROAD/2;assert(!corner&&lane<ROAD/2,'the truck stays on the road')}
 for(const o of OBSTACLES)assert(!r.cornering(o.at),'obstacles stand on straight road');
}
assert(shapes.size>=20,'routes vary: '+shapes.size);assert.deepEqual([0,25,40].map(phaseAt),['front','rush','final']);

const events={},canvas={getBoundingClientRect:()=>({left:0,top:0,width:640,height:360}),addEventListener:(name,fn)=>events[name]=fn};let view,scale=1,seed=11;
const n={kills:0,damage:0,bumps:0,finished:0,heads:0,corners:0,broken:0,crashed:0,announced:0};
const battle=createVehicleBattle(canvas,{random:()=>seeded(seed+=101)(),getDamageScale:()=>scale,viewFactory:(c,o)=>(view=createVehicleView(c,{...o,rendererFactory:()=>({setSize(){},setPixelRatio(){},render(){}})})),getStage:()=>1,onHit:(t,head)=>{if(head&&!t.obstacle)n.heads++},onKill:()=>n.kills++,onDamage:d=>n.damage+=d,onBounce:()=>n.bumps++,onCorner:()=>n.corners++,onObstacle:()=>n.announced++,onBreak:()=>n.broken++,onCrash:()=>n.crashed++,onFinish:()=>n.finished++});
const step=(count,dt=.1)=>{for(let i=0;i<count&&battle.active;i++)battle.update(dt)};
const aim=(x,y)=>battle.aimAt({clientX:x,clientY:y}),fireAt=t=>{t.obstacle?aim(t.weakX,t.weakY):aim(t.x,t.y);battle.fire()};
const shoot=(t,times)=>{for(let i=0;i<times;i++){fireAt(t);battle.update(.14)}};
const drop=list=>{for(const t of [...list]){view.remove(t);battle.targets.splice(battle.targets.indexOf(t),1)}};
const clearTo=time=>{while(battle.active&&battle.time<time){drop(battle.targets);for(const o of battle.obstacles)o.hp=.5;const o=battle.obstacles.find(o=>o.inView);if(o)fireAt(o);battle.update(.05)}};

// An enemy grows as it comes nearer, and two body shots bring it down.
battle.start();assert.equal(view.scene.fog.color.getHexString(),new T.Color(DISTRICT_STYLE[1].fog).getHexString(),'the drive shares the sky of its district');assert(view.scene.getObjectByName('vehicle-city'));while(battle.time<2.4)battle.update(.1);const first=battle.targets.find(t=>!t.side)||battle.targets[0],radius=first.radius;assert(first.actor.isGroup&&first.actor.children.some(m=>m.isMesh));assert.equal(first.hp,1.5);
drop(battle.targets.filter(t=>t!==first));step(5);assert(first.radius>radius,'approaching enemy grows in perspective');events.pointerdown({clientX:first.x,clientY:first.y,pointerId:1});events.pointerup();assert.equal(first.hp,.5,'first shot connects');
const tracer=view.scene.getObjectByName('vehicle-tracer');assert(tracer,'the gun launches a visible tracer');const muzzle=tracer.position.clone();battle.update(.04);assert(tracer.position.distanceTo(muzzle)>1);battle.update(.1);fireAt(first);assert.equal(n.kills,1,'second shot kills the projected target');
// The body lies still on the road while the truck drives on.
const body=first.actor.parent;assert(body);const lying=first.actor.getWorldPosition(new T.Vector3()).z,place=first.actor.position.clone();battle.update(.1);assert(first.actor.getWorldPosition(new T.Vector3()).z>lying+.8,'the truck passes the body');assert(Math.hypot(first.actor.position.x-place.x,first.actor.position.z-place.z)<1e-6,'the body does not slide');

// Head shots use the real head geometry and do triple damage.
battle.start();assert(!view.scene.getObjectByName('vehicle-tracer'));while(battle.time<2.4)battle.update(.1);let ahead;for(let tries=0;tries<30&&!(ahead=battle.targets.find(t=>!t.side&&t.x>80&&t.x<560));tries++){battle.start();while(battle.time<2.6+tries%4)battle.update(.1)}assert(ahead,'an enemy straight ahead');drop(battle.targets.filter(t=>t!==ahead));view.scene.updateMatrixWorld(true);const headPoint=ahead.actor.userData.head.getWorldPosition(new T.Vector3()).project(view.camera),before={...n};aim((headPoint.x+1)*320,(1-headPoint.y)*180);battle.fire();assert.equal(n.heads,before.heads+1);assert.equal(n.kills,before.kills+1);assert.equal(ahead.actor.userData.head.visible,false);

// A body in the wheel track makes the truck bounce.
{let peak=0;const bumps=n.bumps;for(let attempt=0;attempt<8&&n.bumps===bumps;attempt++){battle.start();step(12);for(let i=0;i<160&&battle.active&&n.bumps===bumps;i++){for(const t of [...battle.targets])if(t.depth<22&&Math.abs(t.lane)<2)shoot(t,2);battle.update(.05)}for(let i=0;i<12;i++){battle.update(.05);peak=Math.max(peak,view.camera.position.y)}}assert(n.bumps>bumps&&peak>3.5,'wheels bump over a body: '+peak)}

// A captured mouse moves the sight by its own movement, stays on screen, and fires while held.
{battle.start();let seen;const watch=view.update;view.update=(dt,o)=>{seen={...o.aim};watch(dt,o)};battle.update(.02);assert.deepEqual(seen,{x:320,y:190});battle.moveAim(40,-30);battle.update(.02);assert.deepEqual(seen,{x:360,y:160});battle.moveAim(9999,-9999);battle.update(.02);assert.deepEqual(seen,{x:640,y:0});battle.press();assert.equal(battle.fire(),false,'the press itself fired');battle.update(.2);assert.equal(battle.fire(),false,'holding keeps firing');battle.release();battle.update(.2);assert.equal(battle.fire(),true,'released');view.update=watch}

// Obstacles: weak points count triple, breaking one is safe, ramming one hurts, and easy mode halves it.
battle.start();while(!battle.obstacles.some(o=>o.distance<26)){drop(battle.targets);battle.update(.05)}
{const o=battle.obstacles[0];assert.equal(o.kind,'barricade');assert.equal(o.weakSpots.length,3,'every drum is marked');assert(o.weakSpots.some(s=>Math.hypot(s.x-o.weakX,s.y-o.weakY)<1));assert(o.inView&&o.weakX>0&&o.weakX<640&&o.weakY>0&&o.weakY<360,'the obstacle is on screen');const hp=o.hp,damage=n.damage;drop(battle.targets);fireAt(o);assert.equal(o.hp,hp-3,'the drum takes triple damage');const broken=n.broken;for(let i=0;i<2;i++){battle.update(.14);drop(battle.targets);fireAt(o)}assert.equal(n.broken,broken+1);assert(!battle.obstacles.includes(o));assert.equal(o.actor,null);while(battle.time*SPEED<o.at+5){drop(battle.targets);battle.update(.05)}assert.equal(n.damage,damage,'a broken obstacle does no harm')}
{for(const [s,share] of [[1,1],[.5,.5]]){scale=s;battle.start();const crashed=n.crashed,damage=n.damage;while(battle.time*SPEED<OBSTACLES[0].at+2){drop(battle.targets);battle.update(.05)}assert.equal(n.crashed,crashed+1);assert.equal(n.damage-damage,OBSTACLE_STATS.barricade.damage*share,'ramming costs health');assert.equal(battle.health,100-OBSTACLE_STATS.barricade.damage*share)}scale=1}
{// Running into every obstacle destroys the truck, but not before the last stretch.
 battle.start();while(battle.active&&battle.time*SPEED<470){drop(battle.targets);battle.update(.05)}assert(battle.active&&battle.health>0,'five crashes are survivable');while(battle.active){drop(battle.targets);battle.update(.05)}assert.equal(battle.health,0)}
{// An exploding drum takes the enemies beside it along.
 battle.start();while(!battle.obstacles.some(o=>o.distance<30)){drop(battle.targets);battle.update(.05)}while(!battle.targets.length)battle.update(.05);const o=battle.obstacles[0],t=battle.targets[0],kills=n.kills;drop(battle.targets.slice(1));t.depth=o.at-battle.time*SPEED;t.actor.position.set(40,0,0);t.actor.updateMatrixWorld(true);o.hp=1;fireAt(o);assert.equal(n.kills,kills+1)}

// Unshot enemies latch on, keep hurting the truck, and can be shot off.
battle.start();step(48);const attached=battle.targets.find(t=>t.state==='attached');assert(attached);assert(battle.health<100);assert.notEqual(attached.actor.parent,view.scene);const hurt=battle.health;step(16);assert(battle.health<hurt);const kills=n.kills,actor=attached.actor;shoot(attached,2);assert(n.kills>kills);const fallY=actor.position.y;battle.update(.1);assert(actor.position.y<fallY,'shot-off enemy visibly falls');

// The gun looks ahead all the way, heavy ones join the rush, and the whole drive can be finished.
{battle.start();const finished=n.finished,corners=n.corners;let least=1;const watch=view.update;view.update=(...a)=>{watch(...a);least=Math.min(least,Math.cos(view.camera.rotation.y))};clearTo(DRIVE.rushStart+.1);assert.equal(battle.phase,'rush');
 let heavy;for(let i=0;i<120&&!(heavy=battle.targets.find(t=>t.heavy));i++){drop(battle.targets);step(1)}for(let i=0;i<60&&heavy.depth>25;i++){drop(battle.targets.filter(t=>t!==heavy));step(1)}assert.equal(heavy.hp,7);drop(battle.targets.filter(t=>t!==heavy));const k=n.kills;for(let i=0;i<7;i++){drop(battle.targets.filter(t=>t!==heavy));fireAt(heavy);battle.update(.14)}assert.equal(n.kills,k+1,'heavy needs seven body shots');
 clearTo(DRIVE.finalStart+.1);assert.equal(battle.phase,'final');clearTo(60);view.update=watch;assert(least>.9,'the camera never leaves the road ahead: '+least);assert.equal(n.finished,finished+1);assert.equal(n.corners-corners,battle.route.turns.slice(1,10).filter(Boolean).length,'one skid per corner');assert.equal(view.fallenCount,0);assert(battle.time<DRIVE.end+1)}

battle.start();assert.equal(battle.health,100);assert.equal(battle.targets.length+battle.obstacles.length,0);const wins=n.finished;step(400);assert.equal(battle.health,0,'an unattended truck is lost');assert(!battle.active);assert.equal(n.finished,wins);battle.start();step(48);const stopped=battle.targets.find(t=>t.state==='attached').actor;battle.stop();assert.equal(stopped.parent,null);assert(n.announced>0);
for(const id of ['rifle','shotgun','heavy']){const g=createWeaponModel(id,'#ffffff');assert(g.children.length&&g.children.every(m=>m.userData.ownMaterial),'weapon models free their materials');let n=0;g.traverse(m=>n+=m.geometry?.attributes.position.count||0);assert(n>1500,'weapon models are modelled in detail')}
// The fifteen survivors: same skeleton as before, few draws, and all different.
{const seen=new Set();for(let s=0;s<5;s++)for(let i=0;i<3;i++){const g=createSurvivor(s,i),u=g.userData;assert(u.legs.length===2&&u.arms.length===2&&u.head&&u.arms.every(a=>a.userData.fist));let meshes=0;g.traverse(m=>{if(m.isMesh)meshes++});assert(meshes<=14,'one mesh per limb segment: '+meshes);assert(u.arms.every(a=>a.userData.fore)&&u.legs.every(l=>l.userData.shin)&&u.face,'elbows, knees and a face');const b=new T.Box3().setFromObject(g);assert(b.min.y>-.06&&b.min.y<.06&&b.max.y>(LOOKS[s][i].who==='hina'?1.45:1.65)&&b.max.y<2.6,`stands on the ground: ${b.min.y} ${b.max.y}`);for(const mode of ['wait','flee','saved'])animateSurvivor(g,mode,1.3,{x:3,z:4});assert(u.arms.every(a=>a.rotation.x<1),'thanks without waving');animateSurvivor(g,'flee',1);assert(Math.abs(u.head.position.z-u.head.position.y*Math.tan(u.torso.rotation.x))<1e-6,'the head stays on the neck');seen.add(JSON.stringify(LOOKS[s][i]))}assert.equal(seen.size,15)}
console.log('PASS: '+shapes.size+' routes, junctions, obstacles, weak points, crashes, clingers, a forward view, finish and reset');
})().catch(e=>{console.error(e);process.exit(1)});
