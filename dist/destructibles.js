import * as T from './vendor/three.module.js';
import {createModelKit,copies} from './street-models.js';

// Four kinds of wooden crate, all 1.15 wide and 1.3 high: a slatted one, a stencilled plywood case,
// one roped under a tarpaulin and one already broken open.
const nail='#3b3a39';
function crateModel(n){
 const k=createModelKit(),type=n%4,turn=[[0,0,1],[Math.PI/2,1,0],[Math.PI,0,-1],[-Math.PI/2,-1,0]];
 const face=(w,h,t,c,a,y,out,o={})=>{for(const [ry,x,z] of turn){const side=Math.cos(ry),s2=Math.sin(ry);k.box(w,h,t,typeof c==='function'?c(ry):c,x*out+a*side,y,z*out-a*s2,{ry,...o})}};
 const wood=type===0?['#a87c4e','#93693f','#b98c5b','#85603c']:type===3?['#7d6a52','#6b5a46','#8d785d','#5f5140']:['#b08a58','#a27c4c','#bd9866','#957246'],post=type===0?'#c79c63':type===3?'#94805f':'#d0a86c';
 k.box(.94,1.14,.94,type===0||type===3?'#241c16':wood[0],0,.65,0);
 if(type===0||type===3){ // slats with dark gaps between them
  turn.forEach(([ry,x,z],f)=>{for(let i=0;i<5;i++){if(type===3&&f===0&&(i===2||i===3))continue;const tilt=type===3&&(f+i)%4===1?.05:0;k.box(.98,.185,.045,wood[(i*3+f)%4],x*.495,.24+i*.208,z*.495,{ry,rz:tilt})}});
  for(let i=0;i<5;i++)k.box(.2,.05,1.1,wood[(i+1)%4],-.44+i*.22,1.265,0,{ry:type===3&&i===3?.06:0});
 }else{for(const y of [.36,.95])face(.9,.012,.012,'#7c5c38',0,y,.475);k.box(1.06,.05,1.06,wood[1],0,1.265,0)}
 for(const a of [-1,1])for(const b of [-1,1]){k.box(.13,1.25,.13,post,a*.5,.645,b*.5);for(const y of [.1,1.18])k.box(.17,.17,.17,type===1?'#59646a':'#6b5136',a*.49,y,b*.49)}
 for(const y of [.09,1.19])face(.9,.13,.06,post,0,y,.525);
 if(type===0)for(const [ry,x,z] of turn)k.box(1.24,.11,.04,post,x*.54,.645,z*.54,{ry,rz:.78}).box(.07,.07,.05,nail,x*.56,.645,z*.56,{ry});
 face(.03,.03,.02,nail,-.4,1.19,.56);face(.03,.03,.02,nail,.4,1.19,.56);face(.03,.03,.02,nail,-.4,.09,.56);face(.03,.03,.02,nail,.4,.09,.56);
 if(type===1){for(const [ry,x,z] of turn)k.print(x?'天地無用':'われもの注意',x?.5:.66,x?.125:.11,x?'#2b2622':'#b0382a',wood[0],x*.482,.78,z*.482,{ry});face(.3,.05,.012,'#2b2622',0,.5,.48);for(const s of [-.1,.1])face(.045,.18,.012,'#2b2622',s,.6,.48);for(const x of [-.39,.39])k.box(.06,1.16,1.14,'#59646a',x,.66,0).box(.06,.02,1.16,'#59646a',x,1.29,0)}
 if(type===2){k.box(1.1,.34,1.1,'#3f6f8f',0,1.1,0).box(1.06,.03,1.06,'#4b7f9f',0,1.285,0);for(let i=0;i<4;i++)face(.16,.2+(i%2)*.12,.03,i%2?'#36617e':'#3f6f8f',-.38+i*.25,.9,.545);for(const x of [-.3,.3])k.box(.04,1.24,1.17,'#d9c48e',x,.66,0);k.box(1.17,1.24,.04,'#d9c48e',0,.66,0).ball(.06,'#d9c48e',-.3,1.29,0).ball(.06,'#d9c48e',.3,1.29,0);face(.2,.13,.012,'#efe6cf',.18,.45,.49)}
 if(type===3){for(const [x,y,r] of [[-.2,.7,.4],[.18,.75,-.5],[0,.6,1.2],[.3,.64,.2],[-.34,.66,-1]])k.box(.3,.025,.05,'#d8bd78',x,y,.47,{rz:r});k.tube(.07,.07,.2,'#c8412f',-.14,.72,.47,{n:10}).tube(.07,.07,.2,'#4f8a5e',.1,.69,.48,{n:10}).box(.5,.15,.045,wood[2],.2,.48,.56,{rz:-.32}).box(.34,.1,.04,wood[1],-.3,.9,.55,{rz:.6})}
 return k.build('crate',{ground:true});
}

// A household bin: ribbed tub, wheels at the back and a lid that no longer closes.
function binModel(n){
 const k=createModelKit(),[body,rib,lid]=[['#3f7fa6','#2f6384','#8fc0d8'],['#5b8f63','#44704b','#a8d0a8'],['#8b9296','#6c7378','#c3cacb']][n%3],f='plastic';k.as(f);
 k.tube(.36,.29,.9,body,0,.5,0,{n:24}).tube(.3,.31,.05,rib,0,.04,0,{n:24});for(let i=0;i<12;i++){const a=i*Math.PI/6;k.box(.035,.62,.03,rib,Math.sin(a)*.325,.46,Math.cos(a)*.325,{ry:a,rx:.078})}
 for(const [y,r] of [[.17,.305],[.79,.352]])k.ring(r,.02,rib,0,y,0,{rx:Math.PI/2});k.ring(.375,.03,rib,0,.94,0,{rx:Math.PI/2});
 k.tube(.37,.42,.07,lid,.03,1,0,{rz:.09,n:24}).tube(.24,.35,.05,lid,.025,1.055,0,{rz:.09,n:24}).ring(.415,.016,rib,.033,.97,0,{rx:Math.PI/2,ry:-.09}).ring(.085,.02,rib,.02,1.07,0,{rz:.09});
 for(const s of [-1,1])k.box(.06,.1,.18,lid,s*.385,.84,0).box(.09,.03,.13,rib,s*.4,.9,0).tube(.07,.07,.05,'#1d2226',s*.2,.07,-.27,{rz:Math.PI/2,n:14,f:'rubber'});
 k.box(.28,.24,.03,'#efe9d6',0,.58,.345,{rx:.078});k.print('燃えるゴミ',.24,.048,'#c8412f','#efe9d6',0,.65,.368,{rx:.078}).box(.18,.018,.012,rib,0,.58,.361).box(.14,.018,.012,rib,0,.54,.358).box(.17,.1,.012,'#c7b48a',-.1,.95,.2,{rx:.9,rz:.3}).ball(.075,'#d9d4c6',.2,.99,.22,{s:[1,.7,.8]});
 return k.build('bin',{ground:true});
}

export const PROP_LAYOUT=[['crate',3,9],['crate',-3,10],['crate',4.8,3],['crate',-5.5,1],['crate',2.8,-5],['crate',-2.7,-14],['bin',-3,14],['bin',4,7],['bin',-4.5,-6],['bin',4.8,-15]];
export function createDestructibles(scene,obstacles,colliders,onDamage=()=>{},onBreak=()=>{}){
 const items=[];let serial=0;
 function spawn(kind,x,z,y=0){const g=new T.Group();g.position.set(x,y,z);g.name=kind;scene.add(g);const p={id:serial++,kind,g,x,z,y,hp:kind==='crate'?3:2,maxHp:kind==='crate'?3:2,w:kind==='crate'?1.15:.8,d:kind==='crate'?1.15:.8,h:kind==='crate'?1.3:1.1,flash:0,meshes:[],materials:[]};
 for(const m of kind==='crate'?copies('crate'+p.id%4,()=>crateModel(p.id)):copies('bin'+p.id%3,()=>binModel(p.id))){m.castShadow=m.receiveShadow=true;m.userData.destructible=p;p.materials.push(m.material);p.meshes.push(m);colliders.push(m);g.add(m)}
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
