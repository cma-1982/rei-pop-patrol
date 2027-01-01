import {batchStaticMeshes} from './static-batch.js';
import {makeMaze} from './maze-layout.js';
import {createNavigator} from './navigation.js';
import {createStreetProps} from './street-props.js';
import {vendingModel,wreckModel,containerDetail} from './street-models.js';
import {dressDistrict,DISTRICT_STYLE} from './district-dressing.js';
import * as T from './vendor/three.module.js';
const layouts=[0,1,2,3,4].map(i=>makeMaze(i));
// `threat` scales enemy health and damage; it grows slowly at the end so that the last districts test stamina, not luck.
// `creature`: small spiders or birds that hunt in the streets. `embers`: the boss calls down fire below half health.
export const STAGES=[
 {name:'SHIBUYA / 渋谷区',motif:'崩れた繁華街の迷路',color:'#b56772',fog:'#292439',boss:'CROSSING COLOSSUS',bossHp:32,speed:1,interval:12,threat:0},
 {name:'SHINJUKU / 新宿区',motif:'炎上する高層街の路地',color:'#658da6',fog:'#192b38',boss:'TOWER WEAVER',bossType:'spider',bossHp:48,speed:1.14,interval:10,threat:1,creature:['spider']},
 {name:'ASAKUSA / 台東区',motif:'灰に沈む門前町の迷路',color:'#c77947',fog:'#32232a',boss:'ASH RAPTOR',bossType:'bird',bossHp:68,speed:1.28,interval:8,threat:2,creature:['bird']},
 {name:'MACHIDA / 神奈川県町田市',motif:'雨に沈む駅前の迷路',color:'#4fa39c',fog:'#1d353c',boss:'TERMINAL HULK',bossHp:60,speed:1.29,interval:8,threat:1.7,creature:['bird']},
 {name:'ADACHI / 足立区',motif:'夜明け前の下町の迷路',color:'#d98a6a',fog:'#93656a',boss:'PHANTOM STACK',bossHp:92,speed:1.34,interval:7.5,threat:2.6,creature:['spider','bird'],embers:true}
].map((stage,i)=>({...stage,radio:[layouts[i].survivor.x,layouts[i].survivor.z],survivors:[[layouts[i].survivor.x,layouts[i].survivor.z]],exit:[layouts[i].exit.x,layouts[i].exit.z]}));
export function createStageScenery(scene,obstacles=[],blockers=[]){
 const root=new T.Group();scene.add(root);const streetProps=createStreetProps(scene);let layout,dressing=null;const collisionObstacles=[],collisionMeshes=[],flames=[],manholes=[],decorations=[],bossRoofs=[];
 const drains=new T.Group();scene.add(drains);
 const decorRoot=new T.Group();scene.add(decorRoot);
 function mesh(w,h,d,color,x,y,z,basic=false,parent=root){const m=new T.Mesh(new T.BoxGeometry(w,h,d),basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.94}));m.position.set(x,y,z);parent.add(m);return m}
 function sign(text,x,y,z,vertical,color){if(typeof document==='undefined')return;const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;const c=canvas.getContext('2d');if(!c)return;c.fillStyle='#192633';c.fillRect(0,0,512,192);c.strokeStyle=color;c.lineWidth=8;c.strokeRect(8,8,496,176);c.fillStyle=color;c.font='bold 58px sans-serif';c.textAlign='center';c.fillText(text,256,120);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(3.4,1.2),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));m.position.set(x,y,z);if(vertical)m.rotation.y=Math.PI/2;decorRoot.add(m);decorations.push({g:m,kind:'sign',h:1.2})}
 function solid(w,h,d,color,x,z){const m=mesh(w,h,d,color,x,h/2,z),o={x,z,w,d};obstacles.push(o);collisionObstacles.push(o);blockers.push(m);collisionMeshes.push(m);return o}
 function clear(){streetProps.clear();for(const item of [...decorations]){takeDecoration(item);discardDecoration(item)}for(const part of [...drains.children]){drains.remove(part);part.traverse(child=>{child.geometry.dispose();child.material.dispose()})}manholes.length=0;for(const o of collisionObstacles){const i=obstacles.indexOf(o);if(i>=0)obstacles.splice(i,1)}for(const o of collisionMeshes){const i=blockers.indexOf(o);if(i>=0)blockers.splice(i,1)}collisionObstacles.length=0;collisionMeshes.length=0;for(const m of [...root.children]){root.remove(m);m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()}flames.length=0;dressing=null}
 // Passing a variant rebuilds exactly that maze, for checkpoint retries.
 function set(index,variant=null){clear();bossRoofs.length=0;
  // Validate every section with the parked vehicle, barricade and wrecks before building.
  function usable(m){const wrecks=[];for(let i=0;i<3;i++){const c=m.cell((i*2+index)%5,2+i*4);wrecks.push({x:c.x+3,z:c.z+3,w:1.8,d:2.8})}const first=m.gates[0],parked={x:first.x,z:first.gatePoint.z-10,w:6.1,d:2.35},arrival={x:first.x,z:first.z,w:first.w,d:first.d},base=[...m.walls,...wrecks,{x:3,z:5,w:6,d:1.3}],limits={minX:-35,maxX:35,minZ:-203,maxZ:23};for(let i=0;i<3;i++){const obs=base.concat(i===0?m.gates:[arrival,parked,...m.gates.slice(i)]);if(i===0)obs.push({x:first.x,z:first.z+3.6,w:6.1,d:2.35});const nav=createNavigator(obs,300,1,.58,limits),start=i===0?m.start:i===1?{x:first.gatePoint.x,z:first.gatePoint.z-6.5}:m.gates[i-1].gatePoint,g=m.gates[i].gatePoint;if(!nav.findPath(start,g).length||!nav.findPath(g,m.items[i]).length)return false;
    // The player gets off on the far side of the parked truck; that pocket must open too.
    if(i===1&&!nav.findPath({x:first.gatePoint.x,z:first.gatePoint.z-12.2},g).length)return false}return true}
  if(variant!==null)layout=makeMaze(index,variant);
  else for(let tries=0;tries<24;tries++){layout=makeMaze(index,Math.floor(Math.random()*4294967295));if(usable(layout))break}
  if(!usable(layout)){if(variant===null)layout=makeMaze(index,Math.floor(Math.random()*4294967295));for(const wall of layout.walls){if(wall.w>wall.d)wall.d=Math.min(wall.d,6.4);else wall.w=Math.min(wall.w,6.4)}}const cfg=STAGES[index];cfg.radio=[layout.survivor.x,layout.survivor.z];cfg.survivors=[[layout.survivor.x,layout.survivor.z]];cfg.exit=[layout.exit.x,layout.exit.z];const look=DISTRICT_STYLE[index];scene.background.set(look?.fog??cfg.fog);scene.fog.color.set(look?.fog??cfg.fog);scene.fog.near=look?.fogNear??22;scene.fog.far=look?.fogFar??75;const roofs=[];
  mesh(72,.2,216,look?.ground[0]??'#435966',0,-.12,-95);mesh(70,.025,214,look?.ground[1]??'#344a54',0,.005,-95);
  if(look)for(const l of scene.children){if(l.name==='world-ground')l.material.color.set(look.apron);if(l.isHemisphereLight){l.color.set(look.light[0]);l.groundColor.set(look.light[1])}else if(l.isDirectionalLight)l.color.set(look.light[2])}
  if(STAGES[index].bossType!=='bird'){ // roofs that a heavy boss jumps from
   for(const side of [-1,1]){
    const x=layout.exit.x+side*8;
    if(Math.abs(x)>30)continue;
    layout.walls.push({x,z:layout.exit.z-1.5,w:6,d:5.8,roofHeight:index===1?4.9:4.45});
   }
  }
  const names=index===0?['ARCADE','RECORDS','NIGHT MART','SHIBUYA']:[['WEST EXIT','CINEMA','HOTEL','TOWER 02'],['ASAKUSA','TEA','RAMEN','MARKET'],['BUS STOP','RECORDS','VINTAGE','MACHIDA'],['SENTO','FACTORY','SENJU','RIVERSIDE']][index-1];
  for(const [i,o] of layout.walls.entries()){
   const h=o.roofHeight??4.2+(i+index)%3*1.15;roofs[i]=h;
   const obstacle=solid(o.w,h,o.d,look?look.walls[i%look.walls.length]:index===2?'#554449':index===1?'#354550':'#403e48',o.x,o.z);
   const horizontal=o.w>o.d,span=horizontal?o.w:o.d,face=(horizontal?o.d:o.w)/2;
   mesh(o.w+.12,.14,o.d+.12,'#62616a',o.x,h,o.z);
   if(o.roofHeight)bossRoofs.push({point:new T.Vector3(o.x,h+.07,o.z),obstacle});
   for(const side of [-1,1]){
    if(!look)for(let j=0;j<3;j++){const along=(j-1)*Math.min(3.5,span/4),x=o.x+(horizontal?along:side*(face+.035)),z=o.z+(horizontal?side*(face+.035):along);mesh(horizontal?1.35:.07,1.15,horizontal?.07:1.35,j===1?'#836e5e':'#202e38',x,2,z);mesh(horizontal?1.5:.09,.12,horizontal?.09:1.5,'#81918e',x,1.35,z);for(let k=0;k<2;k++)mesh(horizontal?.13:.04,.35+k*.24,horizontal?.04:.13,k?'#2c3034':'#56483f',x+(horizontal?(k-.5)*.42:0),.55+k*.62,z+(horizontal?0:(k-.5)*.42))}
    if(i%4===0){const x=o.x+(horizontal?0:side*(face+.12)),z=o.z+(horizontal?side*(face+.12):0);mesh(horizontal?4:.22,.24,horizontal?.22:4,index===2?'#ad6349':'#798e90',x,3.25,z);if(side===1&&i%8===0)sign(names[(i/8)%names.length],x,3.85,z,!horizontal,index===2?'#efb37d':'#a5d7cf')}
   }
  }
  // Damaged street furniture is kept against building faces, clear of the route.
  for(const [i,o] of layout.walls.entries()){if(i%7!==0)continue;const horizontal=o.w>o.d,side=i%2?1:-1,x=o.x+(horizontal?0:side*(o.w/2+.35)),z=o.z+(horizontal?side*(o.d/2+.35):0);const g=vendingModel(i/7+index);g.position.set(x,0,z);g.rotation.y=horizontal?(side>0?0:Math.PI):side*Math.PI/2;decorRoot.add(g);decorations.push({g,kind:'vending',h:2});}
  // Some key locations are inside damaged buildings, entered from the maze.
  for(const p of layout.items){mesh(13.8,.24,13.8,'#303942',p.x,4.5,p.z);for(const dx of [-3,3])mesh(1.4,.08,.35,'#eac78c',p.x+dx,4.32,p.z,true)}
  // Opening cover keeps the first wave hidden, without dividing the maze.
  solid(6,2.6,1.3,'#4c5059',3,5);{const g=containerDetail(['#7a4150','#4a6a86','#8a4a34','#2f7a74','#a05a3c'][index],['渋谷','新宿','浅草','町田','足立'][index]);for(const m of [...g.children]){m.position.x+=3;m.position.z+=5;root.add(m)}}
  for(let i=0;i<14;i++){const c=layout.cell((i*3+index)%5,(i*5+index)%12);for(let n=0;n<9;n++){const a=n*2.4+i,r=.25+(n*.37%1)*1.25,paper=n%3===2,m=mesh(paper?.3:.22+(n%4)*.12,paper?.012:.06+(n%3)*.05,paper?.21:.2+(n%3)*.1,paper?'#b9b3a2':n%2?'#6f6d6b':'#5a5a5e',c.x+Math.cos(a)*r*.8,paper?.03:.05,c.z+Math.sin(a)*r);m.rotation.y=a*1.7}}
  for(let i=0;i<3;i++){const c=layout.cell((i*2+index)%5,2+i*4);addStreetDecoration('car',c.x+3,c.z+3,true)}
  dressing=dressDistrict(root,layout,index,roofs,solid);
  batchStaticMeshes(root,{exclude:[...flames,...(dressing?.exclude||[])]});streetProps.set(layout,index);
  const positions=[{x:-2,z:14},{x:.2,z:6.5}];
  for(let row=0;row<12;row++)for(let column=0;column<5;column++){
   if((column+row+index)%3!==0)continue;
   const cell=layout.cell(column,row);
   if(layout.items.some(item=>Math.hypot(cell.x-item.x,cell.z-item.z)<4))continue;
   positions.push({x:cell.x,z:cell.z-1.8});
  }
  for(const {x,z} of positions){
   if(obstacles.some(o=>Math.abs(x-o.x)<o.w/2+.8&&Math.abs(z-o.z)<o.d/2+.8))continue;
   const origin=new T.Vector3(x,0,z);
   const rim=new T.Mesh(new T.CylinderGeometry(.7,.7,.055,16),new T.MeshStandardMaterial({color:'#748186',roughness:.85}));
   rim.position.set(x,.032,z);drains.add(rim);
   const opening=new T.Mesh(new T.CircleGeometry(.59,16),new T.MeshBasicMaterial({color:'#121b22'}));
   opening.rotation.x=-Math.PI/2;opening.position.set(x,.064,z);drains.add(opening);
   const lid=new T.Mesh(new T.CylinderGeometry(.59,.59,.07,16),new T.MeshStandardMaterial({color:'#434f58',roughness:.75}));
   lid.position.set(x,.10,z);drains.add(lid);
   for(let i=-2;i<=2;i++){
    const tread=new T.Mesh(new T.BoxGeometry(.82-Math.abs(i)*.10,.014,.037),new T.MeshStandardMaterial({color:'#65747e'}));
    tread.position.set(0,.037,i*.18);lid.add(tread);
   }
   manholes.push({origin,lid,occupied:false,used:false});
  }
 }
 function addStreetDecoration(kind,x,z,onFire=false){
  const g=new T.Group();g.name='throwable-'+kind;g.position.set(x,0,z);decorRoot.add(g);
  const build=(w,h,d,color,x,y,z,basic=false)=>mesh(w,h,d,color,x,y,z,basic,g);
  const item={g,kind,h:kind==='car'?1.65:3.6,flames:[]};
  if(kind==='car'){
   const body=build(1.8,.75,2.8,'#454c58',0,.375,0);body.visible=false; // what stops bullets; the model is what you see
   g.add(...wreckModel(Math.abs(Math.round(x+z))).children);
   item.obstacle={x,z,w:1.8,d:2.8};item.blocker=body;
   if(onFire)for(let i=0;i<3;i++){
    const flame=new T.Mesh(new T.ConeGeometry(.25+i*.07,1+i*.2,7),new T.MeshBasicMaterial({color:i%2?'#ffbc54':'#ec6535'}));
    flame.position.set((i-1)*.35,1.2,.7);g.add(flame);flames.push(flame);item.flames.push(flame);
    const smoke=new T.Mesh(new T.SphereGeometry(.55+i*.18,8,6),new T.MeshStandardMaterial({color:'#3c3941',transparent:true,opacity:.3,depthWrite:false}));
    smoke.position.set(0,2+i*.7,.7);g.add(smoke);
   }
  }else{
   build(.32,.14,.3,'#524e49',0,.07,0);
   item.blocker=build(.18,3.35,.18,'#526774',0,1.72,0);
   build(.18,.17,.68,'#526774',0,3.37,-.27);
   build(.35,.14,.48,'#dbb375',0,3.29,-.59,true);
   item.obstacle={x,z,w:.33,d:.33};
  }
  obstacles.push(item.obstacle);blockers.push(item.blocker);decorations.push(item);
  g.updateWorldMatrix(true,true);
  return item;
 }
 function nearbyDecorations(position,range){
  const nearby=decorations.filter(item=>item.g.position.distanceToSquared(position)<range*range);
  for(const g of streetProps.root.children){
   if(g.position.distanceToSquared(position)>=range*range)continue;
   const size=new T.Box3().setFromObject(g).getSize(new T.Vector3());
   nearby.push({g,kind:g.name.replace('street-prop-',''),h:size.y,shared:true});
  }
  return nearby;
 }
 function takeDecoration(item){
  if(item.shared){if(item.g.parent!==streetProps.root)return false}
  else{
   const index=decorations.indexOf(item);if(index<0)return false;
   decorations.splice(index,1);
   const o=obstacles.indexOf(item.obstacle);if(o>=0)obstacles.splice(o,1);
   const b=blockers.indexOf(item.blocker);if(b>=0)blockers.splice(b,1);
   for(const flame of item.flames||[]){const at=flames.indexOf(flame);if(at>=0)flames.splice(at,1)}
  }
  scene.attach(item.g);
  return true;
 }
 function discardDecoration(item){
  item.g.removeFromParent();
  if(!item.shared)item.g.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()});
 }
 function update(t){for(let i=0;i<flames.length;i++)flames[i].scale.y=.8+Math.sin(t*11+i)*.22;dressing?.update(t)}
 return{set,update,manholes,bossRoofs,addStreetDecoration,nearbyDecorations,takeDecoration,discardDecoration,get layout(){return layout}};
}
