const assert=require('assert');
(async()=>{const T=await import('./dist/vendor/three.module.js'),{createNavigator}=await import('./dist/navigation.js'),{createBossSupply}=await import('./dist/boss-supply.js');
 const scene=new T.Scene(),obstacles=[{x:0,z:2.2,w:1,d:1}],nav=createNavigator(obstacles,40),player=new T.Vector3(),drops=[];let calls=0;
 const supply=createBossSupply(scene,nav,p=>drops.push(p.clone()),()=>calls++);
 for(let i=0;i<179;i++)supply.update(.1,player,true);assert.equal(calls,0,'no early drone');
 for(let i=0;i<20;i++)supply.update(.1,player,true);assert.equal(calls,1);assert(supply.flying);assert.equal(drops.length,1);assert(drops[0].distanceTo(player)<3&&drops[0].distanceTo(player)>1.3,'weapon arrives nearby');assert(nav.lineClear(player,drops[0],.15),'weapon drop is accessible');assert(scene.getObjectByName('supply-drone'),'drone is visible');
 for(let i=0;i<25;i++)supply.update(.1,player,true);assert(!supply.flying);assert(!scene.getObjectByName('supply-drone'));
 for(let i=0;i<400;i++)supply.update(.1,player,true);assert.equal(drops.length,2,'drone returns periodically');supply.reset();assert(!scene.getObjectByName('supply-drone'),'reset cleans up drone');for(let i=0;i<200;i++)supply.update(.1,player,false);assert.equal(drops.length,2,'no delivery outside boss fight');
 console.log('PASS: boss supply drone, reachable nearby drop, repeat delivery and cleanup');})().catch(e=>{console.error(e);process.exit(1)});
