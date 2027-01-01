import * as T from './vendor/three.module.js';
export const BOSS_PROJECTILE_SPEED=9,ENEMY_PROJECTILE_LIFE=2.4;
// Markers are children of the warning mesh, so all resources follow enemy cleanup.
export function createBossTelegraph(warning){
 const root=new T.Group();root.rotation.x=Math.PI/2;warning.add(root);
 const material=()=>new T.MeshBasicMaterial({color:'#ffad6d',transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide});
 const laneRoot=new T.Group();root.add(laneRoot);const lane=new T.Mesh(new T.PlaneGeometry(1,1),material());lane.name='boss-charge-lane';lane.userData.ownMaterial=true;lane.rotation.x=-Math.PI/2;laneRoot.add(lane);
 const targets=[];for(let i=0;i<3;i++){const m=new T.Mesh(new T.RingGeometry(.64,.78,32),material());m.name='boss-volley-target-'+i;m.rotation.x=-Math.PI/2;m.userData.ownMaterial=true;root.add(m);targets.push(m)}
 const volleyLanes=[];for(let i=0;i<3;i++){const group=new T.Group();root.add(group);const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material());mesh.name='boss-volley-lane-'+i;mesh.rotation.x=-Math.PI/2;mesh.userData.ownMaterial=true;group.add(mesh);volleyLanes.push({group,mesh})}
 return{update(e,t){
  const visible=e.windupLeft>0||e.dashLeft>0;root.visible=visible;
  root.scale.setScalar(1/(warning.scale.x||1));const isSlam=['slam','punch','blade','steam'].includes(e.attackKind),drive=e.attackKind==='drive',volley=['volley','tyres','rubble'].includes(e.attackKind);warning.material.color.set(e.attackKind==='summon'?'#9eead4':'#ffad6d');warning.material.opacity=visible&&(isSlam||e.attackKind==='summon')?.45+Math.sin(t*12)*.1:0;
  laneRoot.visible=visible&&(drive||e.attackKind==='charge'||e.attackKind==='quake');
  if(laneRoot.visible){const dir=e.dashDir&&e.dashLeft>0?e.dashDir:e.locked.clone().sub(e.g.position).setY(0).normalize();laneRoot.rotation.y=Math.atan2(-dir.x,-dir.z);const length=drive?19:e.attackKind==='quake'?16.5:9.7;lane.scale.set(drive?5:e.attackKind==='quake'?2.6:4,length,1);lane.position.set(0,.01,-length/2);lane.material.opacity=.2+Math.sin(t*15)*.07}
  if(visible&&volley)e.g.updateWorldMatrix(true,false);
  volleyLanes.forEach(({group,mesh},i)=>{group.visible=visible&&volley;if(group.visible){const origin=e.g.localToWorld(new T.Vector3(0,1.72,-.1)),delta=e.locked.clone().add(new T.Vector3((i-1)*1.8,1.1,0)).sub(origin),horizontal=Math.hypot(delta.x,delta.z),length=BOSS_PROJECTILE_SPEED*ENEMY_PROJECTILE_LIFE*horizontal/delta.length();group.visible=horizontal>.01;if(group.visible){group.position.set(origin.x-e.g.position.x,0,origin.z-e.g.position.z);group.rotation.y=Math.atan2(-delta.x,-delta.z);mesh.scale.set(1.2,length,1);mesh.position.set(0,.015,-length/2);mesh.material.opacity=.16+Math.sin(t*12)*.04}}});
  targets.forEach((m,i)=>{m.visible=visible&&(volley||e.attackKind==='embers');if(m.visible){const ember=e.attackKind==='embers';m.scale.setScalar(ember?1.35/.78:1);m.position.set(e.locked.x-e.g.position.x+(i-1)*(ember?2.6:1.8),.02,e.locked.z-e.g.position.z);m.material.opacity=.55+Math.sin(t*12)*.18}})
 }};
}
