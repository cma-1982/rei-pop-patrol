import * as T from './vendor/three.module.js';

export const PROP_LAYOUT=[['crate',3,9],['crate',-3,10],['crate',4.8,3],['crate',-5.5,1],['crate',2.8,-5],['crate',-2.7,-14],['bin',-3,14],['bin',4,7],['bin',-4.5,-6],['bin',4.8,-15]];
export function createDestructibles(scene,obstacles,colliders,onDamage=()=>{},onBreak=()=>{}){
 const items=[];let serial=0;
 function spawn(kind,x,z,y=0){const g=new T.Group();g.position.set(x,y,z);g.name=kind;scene.add(g);const p={id:serial++,kind,g,x,z,y,hp:kind==='crate'?3:2,maxHp:kind==='crate'?3:2,w:kind==='crate'?1.15:.8,d:kind==='crate'?1.15:.8,h:kind==='crate'?1.3:1.1,flash:0,meshes:[],materials:[]};
 const materials=new Map(),material=color=>{if(!materials.has(color)){const m=new T.MeshStandardMaterial({color,roughness:.87});materials.set(color,m);p.materials.push(m)}return materials.get(color)};
 function add(geometry,color,a,b,c){const m=new T.Mesh(geometry,material(color));m.position.set(a,b,c);m.castShadow=true;m.receiveShadow=true;m.userData.destructible=p;g.add(m);p.meshes.push(m);colliders.push(m);return m}
 const box=(w,h,d,color,a,b,c)=>add(new T.BoxGeometry(w,h,d),color,a,b,c);
 if(kind==='crate'){const [body,plank,frame]=[['#8a6844','#745539','#c79c63'],['#7c6350','#66503f','#b58f66'],['#94713f','#7b5c34','#d0a65c'],['#6f6452','#5a5143','#a89672']][p.id%4];
  box(1.02,1.2,1.02,body,0,.65,0);for(const y of [.42,.86])box(1.05,.05,1.05,plank,0,y,0);
  for(const y of [.08,1.22])box(1.15,.16,1.15,frame,0,y,0);for(const a of [-1,1])for(const b of [-1,1])box(.17,1.24,.17,frame,a*.49,.65,b*.49);
  for(const s of [-1,1]){const front=box(1.22,.13,.06,frame,0,.65,s*.53);front.rotation.z=s*.75;const flank=box(.06,.13,1.22,frame,s*.53,.65,0);flank.rotation.x=s*.75}
  box(.34,.22,.03,p.id%3?'#3f4a50':'#b5482f',.22,.95,.53)}
 else{add(new T.CylinderGeometry(.36,.32,1,12),'#608f94',0,.53,0);add(new T.CylinderGeometry(.41,.41,.09,12),'#a6c0bf',0,1.07,0);box(.18,.065,.13,'#344d5b',0,1.15,0);for(const side of [-1,1])box(.07,.25,.13,'#b4c7bd',side*.37,.79,0);for(let i=-1;i<=1;i++)box(.045,.65,.035,'#385a65',i*.16,.51,.315)}
 if(kind!=='crate'){for(let k=0;k<4;k++)box(.08,.1+k*.04,.025,k%2?'#445e5d':'#69574b',-.2+k*.13,.25+k*.14,.35)}
 p.obstacle={x,z,w:p.w,d:p.d,minY:y,maxY:y+p.h,destructible:p};obstacles.push(p.obstacle);items.push(p);g.updateMatrixWorld(true);return p;
 }
 function take(p){
  const i=items.indexOf(p);if(i<0)return false;
  for(const above of items)if(above.support===p){
   above.support=null;above.y=0;above.g.position.y=0;
   above.obstacle.minY=0;above.obstacle.maxY=above.h;above.g.updateMatrixWorld(true);
  }
  items.splice(i,1);
  const oi=obstacles.indexOf(p.obstacle);if(oi>=0)obstacles.splice(oi,1);
  for(const m of p.meshes){const ci=colliders.indexOf(m);if(ci>=0)colliders.splice(ci,1)}
  return true;
 }
 function discard(p){
  for(const m of p.meshes)m.geometry.dispose();
  for(const m of p.materials)m.dispose();
  p.g.removeFromParent();
 }
 function remove(p){if(take(p))discard(p)}
 function damage(p,amount){if(!items.includes(p))return false;p.hp-=amount;p.flash=.16;onDamage(p);if(p.hp<=0){const point=p.g.position.clone().add(new T.Vector3(0,p.h/2,0));remove(p);onBreak(p,point);return true}p.g.scale.y=.96;p.g.rotation.z=.035;return false}
 function update(dt){for(const p of items){p.flash=Math.max(0,p.flash-dt);for(const material of p.materials){material.emissive.setHex(0xffbc73);material.emissiveIntensity=p.flash/.16*.55}p.g.scale.y=T.MathUtils.lerp(p.g.scale.y,1,Math.min(1,dt*20));p.g.rotation.z*=Math.exp(-18*dt)}}
 function relocate(p,x,z){if(!items.includes(p))return;p.x=x;p.z=z;p.obstacle.x=x;p.obstacle.z=z;p.g.position.set(x,0,z);p.g.updateMatrixWorld(true)}
 function reset(){for(const p of [...items])remove(p);for(const [kind,x,z] of PROP_LAYOUT)spawn(kind,x,z)}
 reset();return{items,damage,update,reset,spawn,relocate,take,discard};
}
