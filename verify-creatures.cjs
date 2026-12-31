const assert=require('assert');
(async()=>{
 const T=await import('./dist/vendor/three.module.js'),{createCreature,poseCreature}=await import('./dist/creatures.js'),{traceEnemyHit}=await import('./dist/enemy-hit.js'),{createActorBatchPool}=await import('./dist/actor-batch.js'),{createBossStyle}=await import('./dist/boss-style.js'),{initLimbs}=await import('./dist/limbs.js');
 const make=(type,boss)=>{const g=createCreature(type,boss),e={g,type,creature:true,boss,maxHp:10,hp:10,phase:0,windupLeft:0};initLimbs(e);return e};
 for(const [type,headAt] of [['spider',[0,.51,-.55]],['bird',[0,1.24,-.49]]])for(const boss of [false,true]){
  const e=make(type,boss),u=e.g.userData;
  assert.deepEqual(u.head.position.toArray(),headAt,type+' weak point stays put');
  assert.equal(u.arms.length,2);assert.equal(u.legs.length,2);
  assert(u.arms[0].position.x<0&&u.arms[1].position.x>0,'left limb first');
  for(const limb of [...u.arms,...u.legs])assert(limb.children.length>0,type+' limbs are visible');
  // A shot straight at the face is still a headshot, not a hit on new decoration.
  const hit=traceEnemyHit(new T.Ray(new T.Vector3(...headAt).add(new T.Vector3(0,0,-6)),new T.Vector3(0,0,1)),12,[e]);assert(hit?.head,type+' face counts as headshot');
  poseCreature(e,1);const calm=u.glow[0].material.color.r;e.windupLeft=.5;poseCreature(e,1);assert(u.glow[0].material.color.r>calm,'embers flare as an attack tell');
  // Stay within the old silhouette: nothing pokes through the ground.
  e.windupLeft=0;e.g.position.y=0;e.g.rotation.set(0,0,0);assert(new T.Box3().setFromObject(e.g).min.y>-.08,type+' feet stay on the ground');
 }
 const high=new T.Ray(new T.Vector3(-6,1.25,.4),new T.Vector3(1,0,0));
 assert(traceEnemyHit(high,12,[make('spider',true)])&&!traceEnemyHit(high,12,[make('spider',true)]).head,'towers on the boss take body hits');
 assert.equal(traceEnemyHit(high,12,[make('spider',false)]),null,'small spiders keep their hit area');
 const scene=new T.Scene(),pool=createActorBatchPool(scene);for(const type of ['spider','bird']){const e=make(type,false);scene.add(e.g);pool.add(e.g);let loose=0;e.g.traverse(m=>{if(m.isMesh&&m.visible)loose++});assert.equal(loose,0,'every small '+type+' part is batched')}
 pool.update();const spikes=pool.batches.find(m=>m.name.endsWith('spike'));assert(spikes.count>0);
 const e=make('bird',false);scene.add(e.g);let cone;e.g.traverse(m=>{if(!cone&&m.geometry?.type==='ConeGeometry')cone=m});const only=createActorBatchPool(new T.Scene());only.add(e.g);only.update();const matrix=new T.Matrix4(),batch=only.batches.find(m=>m.name.endsWith('spike'));batch.getMatrixAt(0,matrix);batch.geometry.computeBoundingBox();const {radius,height}=cone.geometry.parameters,want=new T.Box3(new T.Vector3(-radius,-height/2,-radius),new T.Vector3(radius,height/2,radius)).applyMatrix4(cone.matrixWorld),got=batch.geometry.boundingBox.clone().applyMatrix4(matrix);assert(want.min.distanceTo(got.min)<1e-5&&want.max.distanceTo(got.max)<1e-5,'spike instances keep size and direction');
 const giant=new T.Group(),part=(x,y)=>{const p=new T.Group();p.position.set(x,y,0);giant.add(p);return p};giant.userData={arms:[part(-.42,1.42),part(.42,1.42)],legs:[part(-.18,.78),part(.18,.78)],head:part(0,1.82)};
 const style=createBossStyle(giant,0);for(const p of [...giant.userData.arms,...giant.userData.legs,giant.userData.head])assert(p.children.length>0,'costume follows each breakable part');style.update(1,false);style.update(1,true);
 console.log('PASS: creature joints, headshots, attack glow, ground contact, tower hits, spike batching and colossus costume');
})().catch(e=>{console.error(e);process.exit(1)});
