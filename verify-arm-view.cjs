// Rei's own arms and leg: models instead of drawings, but the same timing and the same muzzle.
const assert=require('assert');
(async()=>{
 const T=await import('./dist/vendor/three.module.js'),{createArmView,sampleBlow,sampleKick}=await import('./dist/arm-view.js'),{createFingerView}=await import('./dist/finger-view.js'),{createMeleeView,MELEE_WEAPONS,MELEE_DURATION}=await import('./dist/melee-view.js'),{createForearm,createFist,createCannon,createTool,createLeg,createCase,chainPoint}=await import('./dist/arm-models.js'),{createWeaponModel}=await import('./dist/weapon-models.js');
 const world=new T.Scene(),camera=new T.PerspectiveCamera(72,16/9,.1,140);world.add(camera,new T.HemisphereLight(),new T.DirectionalLight());
 const finger=createFingerView(camera),melee=createMeleeView(camera),view=createArmView(finger,melee,world),find=n=>view.scene.getObjectByName(n);
 const step=(n,id='arm',dt=.02,spin=0)=>{for(let i=0;i<n;i++){finger.update(dt,'playing');melee.update(dt,'playing');view.update(dt,'playing',id,false,spin,camera)}};
 // Every model is sound: outward faces, no broken numbers, few draws.
 for(const g of [createForearm(-1),createForearm(1),createFist(-1),createFist(1),createCannon(),createLeg(),...MELEE_WEAPONS.map(w=>createTool(w.id)),...['cartridge','arm','rifle','shotgun','heavy'].map(createCase)]){let draws=0;g.updateMatrixWorld(true);g.traverse(m=>{if(!m.isMesh)return;draws++;const p=m.geometry.attributes.position,n=m.geometry.attributes.normal;for(const v of p.array)assert(Number.isFinite(v));for(let i=0;i<n.count;i+=7){const l=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));assert(l>.9&&l<1.1,g.name+' normal '+l)}});assert(draws>0&&draws<=9,g.name+' draws '+draws);const size=new T.Box3().setFromObject(g).getSize(new T.Vector3());assert(size.length()>.02&&size.length()<3,g.name)}
 // The left arm mirrors the right one.
 {const a=new T.Box3().setFromObject(createFist(-1)),b=new T.Box3().setFromObject(createFist(1));assert(Math.abs(a.min.x+b.max.x)<1e-4&&Math.abs(a.max.x+b.min.x)<1e-4)}
 // Nothing shows until the arm is raised; the old stand-ins stay hidden.
 step(1);assert(!find('left-arm').visible&&!find('right-arm').visible&&!finger.root.visible);
 // Shots leave from the muzzle that is seen, for every gun.
 const muzzles={arm:[0,0,-.62],rifle:[0,0,-1.105],shotgun:[0,.04,-1.085],heavy:[0,.02,-1.83]};
 for(const [id,p] of Object.entries(muzzles)){finger.reset();finger.setWeapon(id);finger.prepare();for(let i=0;i<30;i++){finger.prepare();step(1,id)}assert(finger.ready);view.scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const shown=['arm','rifle','shotgun','heavy'].filter(n=>find('gun-'+n).visible);assert.deepEqual(shown,[id]);assert(!find('rei-fist').visible,'the hand has folded away');
  view.camera.updateProjectionMatrix();const seen=find('gun-'+id).children[0].localToWorld(new T.Vector3(...p)).project(view.camera),real=finger.getTip().project(camera);assert(Math.hypot(seen.x-real.x,seen.y-real.y)<.05,id+' muzzle '+[seen.x-real.x,seen.y-real.y])}
 // Barrels spin, the pump slides, the long barrel kicks back.
 {const m=createWeaponModel('rifle','#fff',{moving:true});assert(m.userData.moving);assert(!createWeaponModel('rifle','#fff').userData.moving);
  const part=id=>find('gun-'+id).children[0].userData.moving;const a=part('rifle').rotation.z;finger.reset();finger.setWeapon('rifle');for(let i=0;i<20;i++){finger.prepare();step(1,'rifle',.02,1)}assert(part('rifle').rotation.z-a>5);const b=part('rifle').rotation.z;view.update(.1,'paused','rifle',false,1,camera);assert.equal(part('rifle').rotation.z,b,'pause freezes it');
  finger.reset();finger.setWeapon('shotgun');for(let i=0;i<20;i++){finger.prepare();step(1,'shotgun')}finger.fire('shotgun');let far=0;for(let i=0;i<35;i++){step(1,'shotgun');far=Math.max(far,part('shotgun').position.z)}assert(far>.15&&view.cases.some(c=>c.type==='shotgun'));
  finger.reset();finger.setWeapon('heavy');for(let i=0;i<20;i++){finger.prepare();step(1,'heavy')}finger.fire('heavy');step(1,'heavy');assert(part('heavy').position.z>.2&&find('muzzle-flash').visible);step(8,'heavy');assert(!find('muzzle-flash').visible)}
 // Reloading throws one cartridge out to the left and puts a new one in.
 {finger.reset();finger.setWeapon('arm');for(let i=0;i<20;i++){finger.prepare();step(1)}step(60);assert.equal(view.cases.length,0);finger.reload();step(15);assert.equal(view.cases.filter(c=>c.type==='cartridge').length,1);assert(!find('case-cartridge').visible);const x=view.cases[0].mesh.position.x;step(5);assert(view.cases[0].mesh.position.x<x);step(60);assert.equal(view.cases.length,0);assert(find('case-cartridge').visible||finger.raised<1)}
 // One tool at a time; it unfolds, strikes forward and is put away. The blow lands where the damage is dealt.
 for(const spec of MELEE_WEAPONS){melee.start(spec);step(1);assert(find('right-arm').visible&&!find('rei-leg').visible);for(const w of MELEE_WEAPONS)assert.equal(find('tool-'+w.id).visible,w.id===spec.id);const small=find('tool-'+spec.id).scale.z;step(Math.round(MELEE_DURATION*.5/.02));assert(small<.3&&find('tool-'+spec.id).scale.z>.99);view.scene.updateMatrixWorld(true);const c=new T.Box3().setFromObject(find('tool-'+spec.id)).getCenter(new T.Vector3());c.project(view.camera);assert(Math.abs(c.x)<.55&&c.y<.15&&c.y>-.95,spec.id+' is in view '+[c.x,c.y]);step(40);assert(!find('right-arm').visible);assert(sampleBlow(spec.id,.52)[2]<sampleBlow(spec.id,.18)[2]-.05,'forward')}
 melee.start({id:'kick'});step(25);assert(find('rei-leg').visible&&!find('right-arm').visible);
 // A leg, not an arm: three parts that meet, a raised knee first, then an L of shin and upright boot with its side to the eye.
 {const leg=find('rei-leg'),{shin,boot,thigh,blade}=leg.userData,P=n=>n.clone().project(view.camera);view.scene.updateMatrixWorld(true);const knee=shin.localToWorld(new T.Vector3(0,0,.54));assert(knee.distanceTo(thigh.getWorldPosition(new T.Vector3()))<1e-5&&boot.position.distanceTo(shin.position)<1e-6);
  const heel=P(boot.localToWorld(new T.Vector3(0,-.11,-.1))),toe=P(boot.localToWorld(new T.Vector3(0,.3,-.1))),k=P(knee);assert(toe.y-heel.y>.3,'the boot stands up');assert(k.x-heel.x>.3,'the shin crosses the view');assert(Math.abs(toe.x)<.35&&toe.y<.2&&heel.y>-.9,'the boot is in view');
  const size=new T.Box3().setFromObject(blade).getSize(new T.Vector3()).length();assert(size<.5,'the saw stays smaller than the sole');
  const up=sampleKick(.24),out=sampleKick(.52);assert(up.knee[1]>.8&&up.ankle[1]<-.8&&out.ankle[2]<up.ankle[2]-.2,'knee up, then out')}step(40);assert(!find('rei-leg').visible);
 for(let i=0;i<60;i++){const [x,z]=chainPoint(i/60),[X,Z]=chainPoint((i+1)/60);assert(Math.hypot(x-X,z-Z)<.03,'the chain is closed')}
 // Drawn over the street, and not at all outside play.
 {const calls=[],r={autoClear:true,getSize:v=>v.set(1600,900),clearDepth(){calls.push('depth')},render(){calls.push('render:'+r.autoClear)},compile(){calls.push('compile')}};view.update(.02,'playing','arm',false,0,camera);view.render(r);view.render(r);assert.deepEqual(calls,['compile','depth','render:false','depth','render:false']);assert(r.autoClear);calls.length=0;view.update(.02,'vehicle','arm',false,0,camera);view.render(r);assert.deepEqual(calls,[])}
 console.log('PASS: arm models, muzzle agreement, moving parts, reload, four tools, kick and drawing order');
})().catch(e=>{console.error(e);process.exit(1)});
