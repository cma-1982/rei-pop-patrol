const assert=require('assert');
(async()=>{const T=await import('./dist/vendor/three.module.js'),{createChargeTelegraph}=await import('./dist/charge-telegraph.js');
 const warning=new T.Mesh(new T.RingGeometry(1,1.12,32),new T.MeshBasicMaterial());warning.rotation.x=-Math.PI/2;warning.position.set(2,.05,-7);const cue=createChargeTelegraph(warning);
 for(const scale of [.55,.95,1.7])for(const dir of [new T.Vector3(0,0,-1),new T.Vector3(1,0,0),new T.Vector3(-1,0,1).normalize()]){
  warning.scale.setScalar(scale);const e={windupLeft:.5,attackMode:'charge',chargeDir:dir};cue.update(e,1);warning.updateWorldMatrix(true,true);const lane=warning.getObjectByName('zombie-charge-lane'),center=lane.getWorldPosition(new T.Vector3()),offset=center.clone().sub(warning.position).setY(0);assert(offset.clone().normalize().dot(dir)>.999999);assert(Math.abs(offset.length()-2.4375)<1e-6);const end=lane.localToWorld(new T.Vector3(0,.5,0)).sub(warning.position).setY(0);assert(Math.abs(end.dot(dir)-6.475)<1e-6);assert(Math.abs(lane.scale.x-3.2)<1e-6);e.windupLeft=0;cue.update(e,1);assert(!lane.parent.parent.visible);e.windupLeft=1;e.attackMode='punch';cue.update(e,1);assert(!lane.parent.parent.visible)
 }
 console.log('PASS: charger danger corridor follows locked direction and full contact range at any ring scale, and hides after interruption or another attack');
})().catch(e=>{console.error(e);process.exit(1)});
