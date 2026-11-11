import * as T from './vendor/three.module.js';
// All frontage decoration stays above actor height or outside the main road.
// Collision remains owned by the stage's street walls and parked vehicles.
export function addStreetFrontages(root,index){
 const add=(geometry,color,x,y,z,basic=false)=>{const m=new T.Mesh(geometry,basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.91}));m.position.set(x,y,z);root.add(m);return m};
 const box=(w,h,d,color,x,y,z,basic=false)=>add(new T.BoxGeometry(w,h,d),color,x,y,z,basic);
 function sign(x,y,z,text,color,w=2.2,h=.8){
  box(w+.12,h+.12,.16,'#1e2633',x,y,z-.05);
  const m=add(new T.PlaneGeometry(w,h),'#15222e',x,y,z+.05,true);
  if(typeof document!=='undefined'&&document.createElement){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;const c=canvas.getContext('2d');if(c?.fillText){c.fillStyle='#14202d';c.fillRect(0,0,512,192);c.strokeStyle=color;c.lineWidth=8;c.strokeRect(8,8,496,176);c.fillStyle=color;c.font='bold 58px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,99,470);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;m.material.color.set('#ffffff');m.material.map=texture;m.material.needsUpdate=true}}
  box(w,.035,.035,color,x,y-h/2,z+.09,true);return m;
 }
 const boards=index===0?['RECORDS','SHIBUYA','ARCADE','NIGHT MART']:index===1?['WEST EXIT','TOWER 02','CINEMA','HOTEL']:['ASAKUSA','茶 / TEA','雷門通り','RAMEN'];
 for(const side of [-1,1])for(let i=0;i<7;i++){
  const x=side*6.94,z=-18+i*6;
  // Streaks and chipped patches on street-facing walls.
  for(let k=0;k<4;k++){const y=.45+(i*3+k*7)%27/10,dz=-2.0+(i*13+k*9)%40/10;box(.025,.3+(k%3)*.25,.12+(k%2)*.12,k%2?'#2b3032':'#5b4a40',x-side*.11,y,z+dz)}
  if(index===2){
   box(.12,2.8,4.8,'#55433c',x,1.4,z);
   for(let j=0;j<6;j++)box(.15,2.5,.08,'#93745a',x-side*.08,1.35,z-2.2+j*.85);
   box(.8,.25,5.4,'#463e45',x-side*.25,3.1,z);box(1,.14,5.7,'#80706b',x-side*.32,3.3,z);
   for(const dz of [-1.6,1.6]){const lantern=add(new T.CylinderGeometry(.2,.2,.58,10),'#d97552',x-side*.45,2.55,z+dz,true);box(.46,.06,.46,'#4b3d3c',lantern.position.x,2.88,z+dz)}
   if(i%2===0)sign(side*5.9,3.6,z+.8,boards[(i+(side+1)/2)%4],'#efba87',2.1,.7);
  }else{
   const h=index===1?6+(i%3)*2:3.8+(i%2)*1.2;
   box(.12,h,5.5,index===1?'#293640':'#48404c',x,h/2,z);
   for(let level=0;level<(index===1?4:2);level++)for(let pane=0;pane<3;pane++){
    const lit=(i+pane+level)%4===0;box(.04,.7,.78,lit?(index===1?'#88b8bc':'#c7a27d'):'#1b2835',x-side*.08,1.7+level*1.55,z-1.65+pane*1.6,lit);
    box(.07,.06,.9,'#69737d',x-side*.12,1.3+level*1.55,z-1.65+pane*1.6);
   }
   box(.65,.18,4.7,index===1?'#476a79':'#90616b',x-side*.25,2.9,z);
   if(i%2===0)sign(side*5.95,3.55+(index===1?i%3:0),z+.6,boards[(i+(side+1)/2)%4],index===1?'#a3d9d5':i%4?'#c5a4cc':'#e8b17e');
   // Broken cornices and black fracture lines keep the facade visibly ruined.
   for(let j=0;j<3;j++){const shard=box(.4,.25,.7,'#77717a',x-side*.15,h+.1,z-1.6+j*1.3);shard.rotation.z=side*.3;shard.rotation.x=j*.2}
   for(let j=0;j<2;j++){const crack=box(.025,.9,.05,'#1b2330',x-side*.09,2+j*1.4,z-.6+j);crack.rotation.x=(j?1:-1)*.35}
  }
 }
 // Distinct landmarks within sight from the walkable route.
 if(index===0){
  for(let i=-5;i<=5;i++)box(.6,.012,3.5,'#aeb5ad',i,.035,9);
  for(const side of [-1,1]){sign(side*4.7,6.8,-10,side<0?'109':'RESCUE','#dea3b9',2.5,1.7);box(.1,1.8,.1,'#5b6170',side*4.7,5.25,-10)}
 }else if(index===1){
  for(const side of [-1,1]){box(.35,15,1.4,'#263644',side*6.7,7.5,-23);for(let y=4;y<15;y+=1.4)box(.06,.18,1.5,'#6ea9b8',side*6.48,y,-23,true)}
  sign(0,8,-24,'SHINJUKU','#93d5d4',7,1.05);
 }else{
  box(14,.5,1.7,'#514048',0,6.2,-22);box(10,.35,2,'#8d5149',0,6.7,-22);
  for(const side of [-1,1])box(.65,6,1,'#a05c51',side*6.8,3,-22);
  const lantern=add(new T.CylinderGeometry(.65,.65,1.3,14),'#cf7954',0,5.2,-22,true);sign(0,7.5,-22,'ASAKUSA','#e8bc87',4,.8);
 }
 // Dark asphalt scars and edge rubble, deliberately kept clear of the centre.
 for(let i=0;i<18;i++){const x=(i%2?1:-1)*(4.8+(i%3)*.4),z=-19+(i*7%39);const crack=box(.045,.01,.8+i%3*.25,'#293b4a',x,.04,z);crack.rotation.y=i*.7;
  if(i%3===0){const debris=box(.3,.15,.35,'#777880',x*1.23,.08,z);debris.rotation.y=i}}
}
