import * as T from './vendor/three.module.js';

// The warning is parented to the existing ground ring so it shares its lifetime.
export function createChargeTelegraph(warning){
 const root=new T.Group();root.rotation.x=Math.PI/2;warning.add(root);
 const direction=new T.Group();root.add(direction);const lane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:'#ffad6d',transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}));
 lane.name='zombie-charge-lane';lane.rotation.x=-Math.PI/2;lane.userData.ownMaterial=true;direction.add(lane);root.visible=false;
 return {update(e,t){
  root.visible=e.windupLeft>0&&e.attackMode==='charge'&&!!e.chargeDir;
  if(!root.visible)return;
  root.scale.setScalar(1/(warning.scale.x||1));direction.rotation.y=Math.atan2(-e.chargeDir.x,-e.chargeDir.z);
  // The charger travels at most 4.875 units, riders further; contact reaches 1.6 units beyond it.
  const run=(e.rushSpeed||7.5)*(e.rushTime||.65);lane.scale.set(e.gear?2.7:3.2,run+3.2,1);lane.position.set(0,.015,-run/2);lane.material.opacity=.18+Math.sin(t*12)*.04;
 }};
}
