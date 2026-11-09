import * as T from './vendor/three.module.js';
export function createEmberFields(scene){
 const fields=[];
 function dispose(field){scene.remove(field.root);field.root.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}
 function reset(){for(const field of fields)dispose(field);fields.length=0}
 function spawn(position,radius=1.35){
  const root=new T.Group();root.position.copy(position).setY(0);scene.add(root);
  const add=(geometry,color,opacity=1)=>{const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false,side:T.DoubleSide}));root.add(m);return m};
  const floor=add(new T.CircleGeometry(radius,32),'#b96537',.26);floor.rotation.x=-Math.PI/2;floor.position.y=.025;
  const ring=add(new T.RingGeometry(radius-.05,radius,32),'#ffd293',.85);ring.rotation.x=-Math.PI/2;ring.position.y=.04;
  const flames=[];for(let i=0;i<7;i++){const a=i*2.399,r=i?radius*.6:0,m=add(new T.ConeGeometry(.11,.45,5),i%2?'#ffbb6b':'#e77a46');m.position.set(Math.cos(a)*r,.22,Math.sin(a)*r);flames.push(m)}
  fields.push({root,radius,life:4,age:0,flames,floor,ring});
 }
 function update(dt,position,jump,onDamage){
  let contacting=null;
  for(let i=fields.length-1;i>=0;i--){const field=fields[i];field.life-=dt;field.age+=dt;if(field.life<=0){dispose(field);fields.splice(i,1);continue}
   const fade=Math.min(1,field.life/.6);field.floor.material.opacity=.26*fade;field.ring.material.opacity=.8*fade;
   field.flames.forEach((m,k)=>{m.scale.y=(.75+Math.sin(field.age*17+k)*.25)*fade;m.position.y=.22*m.scale.y});
   if(jump<.35&&Math.hypot(position.x-field.root.position.x,position.z-field.root.position.z)<field.radius)contacting=field.root.position;
  }
  if(contacting)onDamage(contacting);
 }
 return{spawn,update,reset,get fields(){return fields}};
}
