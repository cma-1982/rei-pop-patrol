import {batchStaticMeshes} from './static-batch.js';
import {addStreetFrontages} from './street-frontages.js';
import * as T from './vendor/three.module.js';
export const STAGES=[
 {name:'SHIBUYA / 渋谷区',motif:'崩れたスクランブル交差点',color:'#b56772',fog:'#292439',boss:'CROSSING COLOSSUS',bossHp:32,speed:1,interval:20,radio:[0,-32],exit:[0,-278],survivors:[[-3.5,-32]]},
 {name:'SHINJUKU / 新宿区',motif:'炎上する高層街',color:'#658da6',fog:'#192b38',boss:'TOWER BREAKER',bossHp:48,speed:1.14,interval:16,radio:[-1,-33],exit:[-1,-278],survivors:[[3.5,-33]]},
 {name:'ASAKUSA / 台東区',motif:'灰に沈む門前町',color:'#c77947',fog:'#32232a',boss:'ASH GUARDIAN',bossHp:68,speed:1.28,interval:13,radio:[1,-31],exit:[1,-278],survivors:[[-3.5,-31]]}
];
export function createStageScenery(scene,obstacles=[],blockers=[]){
 const root=new T.Group();scene.add(root);const flames=[],collisionObstacles=[],collisionMeshes=[];
 function mesh(geo,color,x,y,z,glow=false){const mat=glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.94});const m=new T.Mesh(geo,mat);m.position.set(x,y,z);root.add(m);return m}
 const box=(w,h,d,c,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
 function fireAtmosphere(x,z,baseY=2.4){
  const glow=mesh(new T.CircleGeometry(2.4,24),'#ee792f',x,.032,z,true);glow.name='fire-ground-glow';glow.rotation.x=-Math.PI/2;glow.material.transparent=true;glow.material.opacity=.12;glow.material.depthWrite=false;flames.push({f:glow,phase:x+z,glow:true});
  for(let j=0;j<3;j++){const smoke=mesh(new T.SphereGeometry(.6+j*.16,8,6),'#3d3b43',x,baseY+j*1.1,z);smoke.name='fire-smoke';smoke.material.transparent=true;smoke.material.opacity=.35;smoke.material.depthWrite=false;flames.push({f:smoke,phase:j,smoke:true,baseX:x,baseY,baseZ:z})}
 }
 function clear(){for(const o of collisionObstacles){const i=obstacles.indexOf(o);if(i>=0)obstacles.splice(i,1)}for(const m of collisionMeshes){const i=blockers.indexOf(m);if(i>=0)blockers.splice(i,1)}collisionObstacles.length=0;collisionMeshes.length=0;const geometries=new Set(),materials=new Set(),textures=new Set();for(const m of [...root.children]){root.remove(m);if(m.geometry)geometries.add(m.geometry);if(m.material){materials.add(m.material);if(m.material.map)textures.add(m.material.map)}}for(const g of geometries)g.dispose();for(const t of textures)t.dispose();for(const m of materials)m.dispose();flames.length=0}
 function set(index){clear();addStreetFrontages(root,index);const cfg=STAGES[index];scene.background.set(cfg.fog);scene.fog.color.set(cfg.fog);
  // District-specific obstructions keep an open passage on either side.
  const routeBlocks=index===1?[[0,5,2.6,5,2.3,'#4c5864'],[-2,-7,2.8,1.2,1.1,'#8d7458']]:index===2?[[-4,7,2.5,3,2,'#775044'],[3,-4,2.5,3,2,'#785541']]:[];
  for(const [x,z,w,d,h,color] of routeBlocks){const m=box(w,h,d,color,x,h/2,z),o={x,z,w,d};obstacles.push(o);collisionObstacles.push(o);blockers.push(m);collisionMeshes.push(m);box(w+.2,.16,d+.2,index===2?'#9b5b4c':'#b89958',x,h+.1,z);for(const side of [-1,1])box(.14,h,.12,'#3a424c',x+side*(w/2-.1),h/2,z-d/2-.07)}
  if(index===1){
   // Charred bus: a recognisable obstruction rather than an anonymous block.
   box(2.22,.72,.035,'#1c303a',0,1.72,7.515);box(.08,.8,.05,'#87959b',0,1.72,7.54);box(2.1,.12,.07,'#8e9ba0',0,.65,7.56);
   for(const side of [-1,1]){box(.16,.16,.08,'#d8b373',side*.95,.87,7.55);for(const dz of [-1.5,1.5]){const tire=mesh(new T.CylinderGeometry(.4,.4,.25,10),'#1b2029',side*1.31,.4,5+dz);tire.rotation.z=Math.PI/2}for(const dz of [-1.4,-.35,.7])box(.035,.7,.8,'#21313b',side*1.31,1.72,5+dz)}
   for(let i=0;i<3;i++){const f=mesh(new T.ConeGeometry(.22,.85+i*.12,6),i%2?'#ffb557':'#d56f48',(i-1)*.5,2.65,3.5);flames.push({f,phase:i})}
   fireAtmosphere(0,3.5,3);
  }
  if(index===2)for(const [x,z,w,d,h] of routeBlocks){box(w+.4,.18,d+.4,'#a5644b',x,h+.25,z);for(let i=0;i<6;i++)box(.06,1.5,.04,'#b38a60',x-w*.42+i*w*.168,h*.5,z+d/2+.03);box(w,.12,.08,'#433b37',x,.7,z+d/2+.06)}


  for(const side of [-1,1])for(let i=0;i<8;i++){const x=side*11,z=-21+i*6,h=index===1?8+(i%3)*3:index===2?3.8+(i%2)*.6:4+(i%3)*2;const wall=box(8,h,6.05,'#34343e',x,h/2,z),o={x,z,w:8,d:6.05};obstacles.push(o);collisionObstacles.push(o);blockers.push(wall);collisionMeshes.push(wall);for(let j=0;j<2;j++)box(.06,1.2,.7,'#171e28',side*6.97,2+j*1.8,z-.8+j)}
  for(let i=0;i<24;i++){const side=i%2?1:-1,x=side*(24+(i%3)*3),z=-25+i*2.3,h=4+(i*3%11);box(4,h,4,'#3b3e48',x,h/2,z);box(4.3,.3,4.2,'#242932',x,h-.2,z);for(let j=0;j<3;j++){const shard=box(.9,.7,.25,'#858078',x-1.1+j, h+.2+j*.24,z+1.6);shard.rotation.z=(j-1)*.4}for(let y=1.5;y<h-1;y+=1.6)for(const dx of [-1,1])box(.65,.8,.04,(i+y)%3<1?'#b17a4a':'#1e2530',x+dx,y,z+2.03)}
  // Broken city blocks create intersections and two routes around each building.
  const junctions=[-65,-149,-233];
  const inJunction=z=>junctions.some(center=>Math.abs(z-center)<19);
  const solid=(w,h,d,color,x,z)=>{const m=box(w,h,d,color,x,h/2,z),o={x,z,w,d};obstacles.push(o);collisionObstacles.push(o);blockers.push(m);collisionMeshes.push(m);return m};
  // A single wreck provides cover for the opening enemy wave.
  const coverZ=index===0?5:12,coverX=index%2===0?2.5:-2.5;
  solid(9,2.6,1.3,'#4c5059',coverX,coverZ);box(9,.15,1.5,'#a18767',coverX,2.65,coverZ);
  box(34,.2,264,'#74858c',0,-.12,-153);box(32,.025,264,'#4a6474',0,.005,-153);
  for(const side of [-1,1])for(let i=0;i<43;i++){const x=side*9.5,z=-27-i*6;if(inJunction(z))continue;const h=index===1?8+(i%3)*2:index===2?4.2+(i%2):5+(i%3);solid(8,h,6.05,index===2?'#493b3d':'#34343e',x,z);for(let j=0;j<2;j++){box(.055,1.15,.9,index===1?'#648e95':index===2?'#85584c':'#66525b',side*5.47,2+j*1.7,z+(j?1.4:-1.4));box(.065,.12,1.2,'#c7a67a',side*5.46,1.32+j*1.7,z+(j?1.4:-1.4))}}
  for(const side of [-1,1]){solid(1,5,264,'#32343c',side*16.5,-153);for(const z of [-43,-127,-211])solid(10,4,.9,'#393b43',side*11.5,z)}
  for(const [i,z] of junctions.entries()){const x=(index+i)%2?2:-2,h=5+(i%2);solid(12,h,18,index===2?'#554448':'#3b4048',x,z);box(12.4,.25,18.4,'#282f36',x,h,z);for(const side of [-1,1])for(let j=0;j<4;j++){box(.06,1.15,1.1,j%2?'#292f36':'#887363',x+side*6.03,2,z-5.4+j*3.5);box(.09,.18,1.4,'#8f7a65',x+side*6.04,1.3,z-5.4+j*3.5)}for(let j=0;j<5;j++){const rubble=box(.7+j*.12,.25+j*.08,.8,'#615c5b',x-4+j*2,.2,z+9.8);rubble.rotation.y=j*.5}}
  const endWall=box(14,4,1,'#3d4048',0,2,-284),endObstacle={x:0,z:-284,w:14,d:1};obstacles.push(endObstacle);collisionObstacles.push(endObstacle);blockers.push(endWall);collisionMeshes.push(endWall);
  // Burnt vehicles and rubble sit outside the walkable central routes.
  for(const [x,z] of [[5,-4],[-23,-14],[-23,-18],[23,16]]){const collider={x,z,w:2.2,d:4};obstacles.push(collider);collisionObstacles.push(collider);const chassis=box(2,.7,3.8,'#39343c',x,.6,z),roof=box(1.7,.65,1.8,'#282c36',x,1.2,z-.2);blockers.push(chassis,roof);collisionMeshes.push(chassis,roof);box(1.3,.4,.04,'#121c25',x,1.2,z-1.12);for(const dx of [-1,1])for(const dz of [-1.1,1.1]){const tire=mesh(new T.CylinderGeometry(.35,.35,.24,10),'#171a23',x+dx,.35,z+dz);tire.rotation.z=Math.PI/2}fireAtmosphere(x,z+1);for(let j=0;j<4;j++){const f=mesh(new T.ConeGeometry(.22+j*.05,.9+j*.1,6),j%2?'#ffb840':'#e35d32',x+(j-1.5)*.3,1.1,z+1);flames.push({f,phase:j})}}
  for(let i=0;i<50;i++){const x=(i%2?1:-1)*(22+(i*7%8)),z=-23+(i*11%47);const m=box(.3+i%3*.2,.2+i%4*.1,.5,'#67616b',x,.12,z);m.rotation.set(i*.3,i,.2)}
  if(index===0){for(let i=0;i<8;i++)for(const side of [-1,1]){const m=box(1.6,.025,.5,'#b8aea5',side*(7+i*.7),.04,side*7);m.rotation.y=side*.7}for(const x of [-26,26]){box(6,8,.6,'#242b38',x,7,-22);box(4.5,4,.05,'#a05b77',x,8,-21.65)}}
  if(index===1){for(const x of [-27,27]){box(6,25,7,'#252e3c',x,12.5,-24);for(let y=3;y<24;y+=2)box(4,.25,.08,'#79c3ca',x,y,-20.45)}box(11,1.3,.5,'#8e5959',0,9,-28)}
  if(index===2){for(const x of [-7,7])box(1.1,7,1.2,'#9e443f',x,3.5,-26);box(18,.7,3,'#463d43',0,7,-26);box(15,.7,2.4,'#6a4547',0,8,-26);mesh(new T.CylinderGeometry(.9,.9,2,12),'#a8543f',0,5.3,-26);for(let i=0;i<6;i++){box(4,3,3,'#51424a',-19+i*7,1.5,-29);box(4.6,.4,3.5,'#6d4848',-19+i*7,3.2,-29)}}
  // Dirt is decorative and never enters the collision lists.
  for(const side of [-1,1])for(let i=0;i<43;i++){const z=-27-i*6,x=side*5.455;if(inJunction(z))continue;for(let j=0;j<5;j++){const dz=-2.1+((i*7+j*11)%43)/10,y=.45+((i*11+j*9)%37)/10;box(.025,.25+((i+j)%4)*.22,.13+((i*3+j)%3)*.09,j%3?'#292d32':'#53463f',x,y,z+dz)}box(.03,.22,2.8,'#393a38',x,.28,z)}
  for(let i=0;i<110;i++){const x=(i%2?1:-1)*(3.4+(i*7%20)/10),z=16-i*2.6;const m=box(.15+(i%3)*.17,.014,.35+(i%4)*.19,i%3?'#364750':'#625e56',x,.027,z);m.rotation.y=(i%7)*.4}
  batchStaticMeshes(root,{exclude:flames.map(f=>f.f)});
 }
 function update(t){for(const {f,phase,smoke,glow,baseX,baseY,baseZ} of flames){if(glow){f.material.opacity=.1+Math.sin(t*9+phase)*.025;continue}if(smoke&&baseY!==undefined){const age=((t*.38+phase/3)%1+1)%1;f.position.set(baseX+Math.sin(t*.7+phase)*.22,baseY+age*3.3,baseZ+Math.cos(t*.55+phase)*.12);f.scale.setScalar(.7+age*.65);f.material.opacity=.36*Math.sin(Math.PI*age);continue}if(smoke){f.scale.setScalar(.9+Math.sin(t+phase)*.1);continue}f.scale.y=.8+Math.sin(t*13+phase)*.2;f.rotation.y=t+phase}}
 return{set,update};
}
