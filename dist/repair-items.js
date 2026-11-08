import * as T from './vendor/three.module.js';

export const REPAIR_ITEMS=[{id:'battery',label:'電池'},{id:'screw',label:'ネジ'},{id:'gear',label:'ギア'}];
export function createRepairItem(kind){
 const root=new T.Group(),model=new T.Group();root.add(model);root.userData.kind=kind.id;root.userData.label=kind.label;root.userData.model=model;
 function part(geometry,color,x=0,y=0,z=0){const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.45,metalness:.35,emissive:color,emissiveIntensity:.25}));m.userData.ownMaterial=true;m.position.set(x,y,z);model.add(m);return m}
 const box=(w,h,d,c,x=0,y=0,z=0)=>part(new T.BoxGeometry(w,h,d),c,x,y,z);
 if(kind.id==='battery'){
  part(new T.CylinderGeometry(.19,.19,.62,12),'#8ce4c6');
  for(const y of [-.3,.3])part(new T.CylinderGeometry(.2,.2,.07,12),'#e8f4e8',0,y);
  part(new T.CylinderGeometry(.08,.08,.07,12),'#ffc576',0,.36);
  box(.16,.035,.025,'#254958',0,.13,-.195);box(.035,.16,.025,'#254958',0,.13,-.195);
  box(.15,.035,.025,'#254958',0,-.19,-.195);
 }else if(kind.id==='screw'){
  part(new T.CylinderGeometry(.085,.085,.52,12),'#d2e5ed',0,-.08);
  for(let i=0;i<6;i++){const thread=part(new T.TorusGeometry(.092,.028,4,12),'#a6c3d4',0,-.3+i*.08);thread.rotation.x=Math.PI/2;thread.rotation.z=.13}
  part(new T.CylinderGeometry(.22,.22,.13,8),'#c9e5ef',0,.25);
  box(.3,.012,.046,'#37566a',0,.322);box(.046,.012,.3,'#37566a',0,.322);
  model.rotation.z=-.3;model.rotation.x=.4;
 }else{
  const shape=new T.Shape();for(let i=0;i<40;i++){const angle=i/40*Math.PI*2,r=i%4===0||i%4===3?.27:.36,x=Math.cos(angle)*r,y=Math.sin(angle)*r;i?shape.lineTo(x,y):shape.moveTo(x,y)}shape.closePath();
  const hole=new T.Path();hole.absarc(0,0,.12,0,Math.PI*2,true);shape.holes.push(hole);
  part(new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),'#ffc879',0,0,-.06);
  part(new T.TorusGeometry(.145,.025,4,16),'#fff0bb',0,0,-.071);
 }
 const halo=new T.Mesh(new T.RingGeometry(.38,.42,32),new T.MeshBasicMaterial({color:'#9ff4d7',side:T.DoubleSide,transparent:true,opacity:.65,depthWrite:false}));halo.rotation.x=-Math.PI/2;halo.position.y=.05;halo.userData.ownMaterial=true;root.add(halo);
 model.position.y=.8;return root;
}
