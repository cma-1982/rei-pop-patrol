import * as T from './vendor/three.module.js';
// Crossing Colossus (Shibuya): a giant wearing the scramble crossing it tore up.
// The other two bosses are creatures and get their look from creatures.js.
export function createBossStyle(parent){
 const glow=[],{arms,legs,head}=parent.userData;
 function mesh(geo,color,x,y,z,lit=false,to=parent){const material=lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.85,flatShading:true});const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=!lit;m.userData.ownMaterial=true;to.add(m);if(lit)glow.push({m,material,color});return m}
 const box=(w,h,d,color,x,y,z,lit=false,to=parent)=>mesh(new T.BoxGeometry(w,h,d),color,x,y,z,lit,to);
 const tilt=(m,x,y,z)=>{m.rotation.set(x,y,z);return m};
 // Chest: a slab of asphalt with crosswalk paint, split by a burning crack.
 box(.88,.64,.14,'#2d2f36',0,1.17,-.26);
 for(const [x,h,y] of [[-.33,.54,1.17],[-.15,.4,1.24],[.05,.56,1.17],[.24,.3,1.03],[.38,.5,1.19]])box(.1,h,.02,'#dcd8cb',x,y,-.338);
 for(const [x,y,h,a] of [[.15,1.39,.2,.5],[.17,1.22,.22,-.35],[.13,1.03,.22,.42]])tilt(box(.045,h,.03,'#ff6a30',x,y,-.345,true),0,0,a);
 // Belt: hazard barrier.
 box(.74,.14,.46,'#d9a441',0,.83,0);for(let i=0;i<4;i++)tilt(box(.075,.17,.02,'#26282e',-.27+i*.18,.83,-.235),0,0,-.5);
 // Head: a horizontal traffic signal stuck on red. Its lamps sit on the weak point.
 const signal=new T.Group();signal.position.set(0,.25,-.3);signal.rotation.z=.07;head.add(signal);
 box(.92,.3,.17,'#3a4149',0,0,0,false,signal);box(.98,.04,.24,'#59636c',0,.17,-.02,false,signal);
 for(const [x,color,lit] of [[.29,'#1f5a50',false],[0,'#7a5a22',false],[-.29,'#ff2f26',true]]){
  const lamp=mesh(new T.CylinderGeometry(.115,.115,.04,12),color,x,-.01,-.1,lit,signal);lamp.rotation.x=Math.PI/2;
  box(.27,.035,.15,'#2b3037',x,.12,-.15,false,signal);
 }
 // Shoulders and fists: broken kerb concrete held together by rebar.
 for(const [i,side] of [[0,-1],[1,1]]){
  const arm=arms[i],rest=new T.Group();rest.rotation.x=-1.05;rest.position.y=.08;arm.add(rest);
  tilt(box(.46,.36,.52,'#77736e',side*.1,.1,0,false,rest),.12,.2*side,.2*side);
  tilt(box(.28,.24,.3,'#8f8a82',side*.2,.32,.06,false,rest),.3,.4,.25*side);
  for(const [x,z,a] of [[.14,-.08,.3],[.26,.1,.55]])tilt(box(.028,.4,.028,'#8a4f36',side*x,.46,z,false,rest),0,0,-a*side);
  tilt(box(.34,.32,.36,'#77736e',0,-.62,0,false,arm),.1,.25*side,.08);
  tilt(box(.2,.17,.2,'#8f8a82',side*.1,-.74,-.1,false,arm),.4,.3,.2);
  box(.24,.05,.26,'#dcd8cb',0,-.36,0,false,arm);
  tilt(box(.3,.36,.34,'#3a3c43',0,-.36,-.01,false,legs[i]),0,0,.05*side);box(.31,.05,.35,'#dcd8cb',0,-.3,-.01,false,legs[i]);
 }
 // Back: a stop sign still bolted to its bent pole.
 tilt(box(.05,1.25,.05,'#aeb4b8',.3,1.95,.3),0,0,-.16);
 const sign=mesh(new T.CylinderGeometry(.33,.33,.035,3),'#c8302c',.41,2.62,.27);sign.rotation.set(Math.PI/2,0,0);box(.3,.06,.012,'#ece7dc',.41,2.67,.246);
 const rim=mesh(new T.CylinderGeometry(.38,.38,.025,3),'#ece7dc',.41,2.62,.285);rim.rotation.copy(sign.rotation);
 return{update(t,low){for(const {material,color} of glow)material.color.set(low?'#ffb060':color).multiplyScalar(low?1+.25*Math.sin(t*11):1+.08*Math.sin(t*4))}};
}
