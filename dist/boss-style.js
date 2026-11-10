import * as T from './vendor/three.module.js';
export function createBossStyle(parent,index){
 const glow=[];
 function mesh(geo,color,x,y,z,lit=false){const material=lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.78});const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=!lit;m.userData.ownMaterial=true;parent.add(m);if(lit)glow.push({m,material,color});return m}
 const box=(w,h,d,color,x,y,z,lit=false)=>mesh(new T.BoxGeometry(w,h,d),color,x,y,z,lit);
 const rivet=(x,y,z)=>mesh(new T.SphereGeometry(.035,6,4),'#b5c1c5',x,y,z);
 if(index===0){
  box(.72,.58,.11,'#554d43',0,1.17,-.23);box(.66,.12,.12,'#dfaa58',0,1.44,-.25);box(.66,.12,.12,'#dfaa58',0,.9,-.25);
  for(let i=0;i<5;i++){const stripe=box(.095,.37,.018,i%2?'#e0b063':'#343945',-.24+i*.12,1.17,-.296);stripe.rotation.z=-.36}
  box(.7,.16,.61,'#d4a154',0,2.13,0);box(.76,.04,.66,'#f1c878',0,2.06,-.02);
  for(const side of [-1,1]){box(.3,.25,.13,'#d1a56a',side*.5,1.5,-.27);rivet(side*.5,1.56,-.345);box(.065,.17,.035,'#383d47',side*.5,1.43,-.35)}
  box(.23,.12,.05,'#2c3c49',0,1.64,-.285);for(const [i,color] of ['#e78c65','#e6c47a','#9ccfb3'].entries())mesh(new T.SphereGeometry(.035,6,6),color,(i-1)*.07,1.64,-.32,true);
 }else if(index===1){
  box(.69,.59,.12,'#384e63',0,1.18,-.25);for(let row=0;row<3;row++)for(const side of [-1,1])box(.23,.11,.025,row===1?'#8dcdd3':'#5f8c9d',side*.15,1.02+row*.16,-.32,row===1);
  box(.68,.12,.6,'#3b5368',0,2.12,0);box(.34,.08,.03,'#94c8d2',0,2.03,-.3,true);
  for(const side of [-1,1]){box(.15,.56,.18,'#536a7d',side*.53,1.73,.04);box(.055,.12,.06,'#a3d9db',side*.53,2.06,.04,true);box(.04,.34,.04,'#91a8b1',side*.26,2.3,.12)}
  for(let i=0;i<3;i++)box(.6,.08,.1,'#354859',0,1.02+i*.2,.28);
 }else{
  box(.76,.55,.11,'#974d46',0,1.16,-.25);for(let i=0;i<5;i++)box(.12,.33,.08,i%2?'#72453e':'#bd7958',-.28+i*.14,.77,-.2);
  for(const side of [-1,1]){box(.25,.26,.5,'#704d44',side*.5,1.5,0);for(let row=0;row<3;row++)box(.26,.05,.04,'#c38e66',side*.5,1.43+row*.08,-.27)}
  box(.7,.12,.6,'#673e3c',0,2.1,0);box(.77,.05,.66,'#a25d4b',0,2.17,0);
  mesh(new T.CylinderGeometry(.14,.14,.35,12),'#dcaa6f',0,1.18,-.37,true);for(const y of [.97,1.39])box(.34,.06,.25,'#483e42',0,y,-.37);
  for(const side of [-1,1])box(.09,.2,.03,'#e8caa0',side*.2,1.86,-.27);
 }
 // Shoulder armour belongs to the articulated arm, including when severed.
 parent.updateWorldMatrix(true,true);for(const m of [...parent.children])if(m.isMesh&&Math.abs(m.position.x)>.38&&m.position.y>1.3&&m.position.y<2.2)parent.userData.arms[m.position.x<0?0:1].attach(m);for(const m of [...parent.children])if(m.isMesh&&Math.abs(m.position.x)<=.38&&m.position.y>=1.6)parent.userData.head.attach(m);
 return{update(t,low){for(const {m,material,color} of glow){const pulse=1+Math.sin(t*4)*.04;m.scale.setScalar(pulse);material.color.set(low?'#efab75':color)}}};
}
