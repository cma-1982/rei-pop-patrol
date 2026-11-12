import {batchStaticMeshes} from './static-batch.js';
import {makeMaze} from './maze-layout.js';
import * as T from './vendor/three.module.js';
const layouts=[0,1,2].map(makeMaze);
export const STAGES=[
 {name:'SHIBUYA / 渋谷区',motif:'崩れた繁華街の迷路',color:'#b56772',fog:'#292439',boss:'CROSSING COLOSSUS',bossHp:32,speed:1,interval:20},
 {name:'SHINJUKU / 新宿区',motif:'炎上する高層街の路地',color:'#658da6',fog:'#192b38',boss:'TOWER BREAKER',bossHp:48,speed:1.14,interval:16},
 {name:'ASAKUSA / 台東区',motif:'灰に沈む門前町の迷路',color:'#c77947',fog:'#32232a',boss:'ASH GUARDIAN',bossHp:68,speed:1.28,interval:13}
].map((stage,i)=>({...stage,radio:[layouts[i].survivor.x,layouts[i].survivor.z],survivors:[[layouts[i].survivor.x,layouts[i].survivor.z]],exit:[layouts[i].exit.x,layouts[i].exit.z]}));
export function createStageScenery(scene,obstacles=[],blockers=[]){
 const root=new T.Group();scene.add(root);let layout;const collisionObstacles=[],collisionMeshes=[],flames=[];
 function mesh(w,h,d,color,x,y,z,basic=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.94}));m.position.set(x,y,z);root.add(m);return m}
 function solid(w,h,d,color,x,z){const m=mesh(w,h,d,color,x,h/2,z),o={x,z,w,d};obstacles.push(o);collisionObstacles.push(o);blockers.push(m);collisionMeshes.push(m)}
 function clear(){for(const o of collisionObstacles){const i=obstacles.indexOf(o);if(i>=0)obstacles.splice(i,1)}for(const o of collisionMeshes){const i=blockers.indexOf(o);if(i>=0)blockers.splice(i,1)}collisionObstacles.length=0;collisionMeshes.length=0;for(const m of [...root.children]){root.remove(m);m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()}flames.length=0}
 function set(index){clear();layout=makeMaze(index,Math.floor(Math.random()*4294967295));const cfg=STAGES[index];cfg.radio=[layout.survivor.x,layout.survivor.z];cfg.survivors=[[layout.survivor.x,layout.survivor.z]];cfg.exit=[layout.exit.x,layout.exit.z];scene.background.set(cfg.fog);scene.fog.color.set(cfg.fog);
  mesh(72,.2,216,'#435966',0,-.12,-95);mesh(70,.025,214,'#344a54',0,.005,-95);
  for(const [i,o] of layout.walls.entries()){const h=4.2+(i+index)%3*1.15;solid(o.w,h,o.d,index===2?'#554449':index===1?'#354550':'#403e48',o.x,o.z);const horizontal=o.w>o.d;for(let j=0;j<3;j++){const along=(j-1)*o.w/4,across=(j-1)*o.d/4;mesh(horizontal?1.3:.05,1.05,horizontal?.05:1.3,j===1?'#8c745f':'#202b35',o.x+(horizontal?along:0),2,o.z+(horizontal?0:across))}mesh(o.w+.12,.14,o.d+.12,'#62616a',o.x,h,o.z)}
  // Some key locations are inside damaged buildings, entered from the maze.
  for(const p of layout.items){mesh(13.8,.24,13.8,'#303942',p.x,4.5,p.z);for(const dx of [-3,3])mesh(1.4,.08,.35,'#eac78c',p.x+dx,4.32,p.z,true)}
  // Opening cover keeps the first wave hidden, without dividing the maze.
  solid(6,2.6,1.3,'#4c5059',3,5);mesh(6,.15,1.5,'#a18767',3,2.65,5);
  for(let i=0;i<14;i++){const c=layout.cell((i*3+index)%5,(i*5+index)%12);mesh(1.2,.08,2.8,'#7d7771',c.x,.06,c.z);mesh(.25,.03,1.3,'#b1a38b',c.x,.08,c.z)}
  for(let i=0;i<3;i++){const c=layout.cell((i*2+index)%5,2+i*4);const flame=mesh(.65,1.4,.65,'#ea7d3d',c.x,1,c.z,true);flames.push(flame);mesh(1.5,.65,2.6,'#292d36',c.x,.34,c.z)}
  batchStaticMeshes(root,{exclude:flames});
 }
 function update(t){for(let i=0;i<flames.length;i++)flames[i].scale.y=.8+Math.sin(t*11+i)*.22}
 return{set,update,get layout(){return layout}};
}
