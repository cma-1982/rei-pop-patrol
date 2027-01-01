import * as T from './vendor/three.module.js';
import {createBoxKit} from './box-kit.js';
import {batchStaticMeshes} from './static-batch.js';
import {BLOCK,ROAD,TURN_RADIUS} from './vehicle-route.js';
import {DISTRICT_STYLE,shopAtlas,windowAtlas,signAtlas,screenTexture,poolTexture,fire,burningTower,neonArch,thunderGate,pagoda,driftMesh,driftMove} from './district-dressing.js';
import {station,townArch,skyDeck,dawnSky,ghostChimneys,ironBridge,welcomeGate} from './district-suburbs.js';

// Scenery for the drive: the same shop fronts, windows, signs and landmarks as the district on foot,
// laid out on a street grid with real junctions, plus the obstacles on the road.
const EXTRA=[{walk:'#525f70',trim:'#5d5670',lamp:'#ffe0a0'},{walk:'#5f524d',trim:'#6b5148',lamp:'#ffb46e'},{walk:'#7a7672',trim:'#3e3f46',lamp:'#ffc983'},{walk:'#4e6469',trim:'#3f585c',lamp:'#d2f5e4'},{walk:'#7e6d70',trim:'#6a4c48',lamp:'#ffd9a0'}];
const hash=(a,b,c=0)=>{const n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return n-Math.floor(n)};

// The atlases are drawn once per district and kept.
const atlases=new Map();
function atlasFor(index,style){if(!atlases.has(index)){const set={shop:shopAtlas(style),window:windowAtlas(style.panes,style.facade),sign:signAtlas(style.signs,style.neon),pool:poolTexture()};for(const t of Object.values(set))if(t)t.userData.shared=true;atlases.set(index,set)}return atlases.get(index)}

// Many textured panels in one mesh. Each lies at (x,y,z), faces `ry`, and shows part of an atlas.
function panels(){
 const position=[],uv=[],color=[],index=[],c=new T.Color();
 return{
  get count(){return index.length/6},
  wall(x,y,z,ry,w,h,[u0,v0,u1,v1]){const n=position.length/3,cx=Math.cos(ry)*w/2,cz=-Math.sin(ry)*w/2;position.push(x-cx,y-h/2,z-cz,x+cx,y-h/2,z+cz,x+cx,y+h/2,z+cz,x-cx,y+h/2,z-cz);uv.push(u0,v0,u1,v0,u1,v1,u0,v1);index.push(n,n+1,n+2,n,n+2,n+3)},
  floor(x,z,r,tint,y=.045){const n=position.length/3;c.set(tint);position.push(x-r,y,z+r,x+r,y,z+r,x+r,y,z-r,x-r,y,z-r);uv.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)color.push(c.r,c.g,c.b);index.push(n,n+1,n+2,n,n+2,n+3)},
  mesh(material,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(color.length)g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);const m=new T.Mesh(g,material);m.name=name;m.frustumCulled=false;return m}
 };
}
const tile=(cols,rows,n)=>{const c=n%cols,r=Math.floor(n/cols)%rows;return[c/cols,1-(r+1)/rows,(c+1)/cols,1-r/rows]};

function car(kit,x,z,ry,color){const at=(...b)=>kit.box(...b);kit.at(x,0,z,ry);at(1.85,.62,4.2,color,0,.68,0);at(1.6,.58,2.1,'#1d242d',0,1.24,.15);at(1.5,.1,1.9,color,0,1.55,.15);for(const a of [-1,1])for(const b of [-1.3,1.3])at(.25,.62,.62,'#15181e',a*.88,.34,b);at(1.5,.12,.08,'#7d3b34',0,.8,2.12)}

export function buildCity(route,index){
 const style=DISTRICT_STYLE[index]||DISTRICT_STYLE[0],extra=EXTRA[index]||EXTRA[0],maps=atlasFor(index,style),kit=createBoxKit(),shops=panels(),windows=panels(),signs=panels(),pools=panels(),wires=[],flicker=[],animated=[],free=[],cells=new Map();
 const pick=(list,v)=>list[Math.floor(v*list.length)%list.length],weighted=(w,v)=>{for(let k=0;k<w.length;k++)if((v-=w[k])<=0)return k;return 0},lit=v=>{for(const [c,p] of style.windows)if((v-=p)<=0)return c;return style.windows[0][0]};
 const xs=route.nodes.map(n=>n.x),zs=route.nodes.map(n=>n.z);kit.at().box(Math.max(...xs)-Math.min(...xs)+420,.2,Math.max(...zs)-Math.min(...zs)+420,style.ground[0],(Math.max(...xs)+Math.min(...xs))/2,-.1,(Math.max(...zs)+Math.min(...zs))/2);

 function building(i,j,col,row,near){
  const size=12.1,r=n=>hash(i*9+col,j*9+row,n+index*50),cx=i*BLOCK+BLOCK/2+(col-1)*12.4,cz=j*BLOCK+BLOCK/2+(row-1)*12.4,[lo,hi]=style.heights;
  const floors=near?(style.gables?1+Math.floor(r(1)*2):index===1?3+Math.floor(r(1)*5):2+Math.floor(r(1)*4)):Math.round((lo+r(1)*(hi-lo)-2.6)/3),h=2.85+floors*3;
  kit.at(cx,0,cz).box(size,h,size,pick(near?style.walls:style.skyline,r(2)),0,h/2,0);
  const faces=[];if(col===0)faces.push(-Math.PI/2);if(col===2)faces.push(Math.PI/2);if(row===0)faces.push(Math.PI);if(row===2)faces.push(0);
  if(style.gables&&h<15){const along=faces[0]!==undefined&&Math.abs(Math.sin(faces[0]))>.5?Math.PI/2:0;kit.at(cx,0,cz,along);for(const s of [-1,1])kit.box(size+1.5,.3,7.3,style.tile?style.tile[+(r(3)<.5)]:r(3)<.5?'#46474d':'#3e3f46',0,h+1.25,s*3.15,{rx:s*.4});kit.box(size+1.6,.35,.6,'#33343a',0,h+2.65,0).box(size-.4,1.5,7,pick(style.walls,r(2)),0,h+.6,0);
  }else{kit.box(size+.35,.4,size+.35,extra.trim,0,h+.05,0);if(r(4)<.6)kit.box(2.6,1.7,2.2,'#5f6472',(r(5)-.5)*6,h+1,(r(6)-.5)*6);if(r(7)<.4){kit.box(.14,4.5,.14,'#6b6f7b',(r(8)-.5)*8,h+2.4,(r(9)-.5)*8)}
   if(h>26)kit.box(.45,.45,.45,'#ff3b3b',0,h+.6,0,{light:true})}
  faces.forEach((ry,f)=>{const nx=Math.sin(ry),nz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry),q=n=>r(n+f*23+20),front=size/2+.04,at=(a,out=0)=>[cx+nx*(front+out)+tx*a,cz+nz*(front+out)+tz*a];
   for(let k=0;k<3;k++){const a=(k-1)*size/3,[x,z]=at(a);if(near)shops.wall(x,1.42,z,ry,size/3,2.85,tile(4,2,weighted(style.shopWeights,q(k))));for(let y=0;y<floors;y++)windows.wall(x,4.35+y*3,z,ry,size/3,3,tile(4,1,Math.floor(hash(x*3.1+y*7,z*1.7,index)*4)))}
   if(!near){if(q(4)<style.billboards){kit.at(cx,0,cz,ry).box(8,3.8,.2,pick(style.neon,q(5)),0,h*.7,front+.1,{light:true})}return}
   kit.at(cx,0,cz,ry);const neon=pick(style.neon,q(6));
   if(style.lanterns){kit.box(size,.16,1.1,'#5a3a2c',0,3,front+.5,{rx:.2});for(let n=0;n<5;n++)kit.round(.36,.46,n%4===3?'#f5e0bb':'#f0683e',(n-2)*2.3,2.55,front+.75)}
   else{kit.box(size*.92,.14,.9,extra.trim,0,2.98,front+.42);if(q(7)<.62)kit.box(size*.8,.1,.08,neon,0,3.1,front+.9,{light:true})}
   if(q(8)<.3&&floors>1){const [x,z]=at(0,1.6);if(!style.gables)kit.box(size*.62,1.8,.16,'#17121f',0,4.4+(floors-1)*1.4,front+.22).box(size*.58,1.55,.1,pick(style.neon,q(9)),0,4.4+(floors-1)*1.4,front+.31,{light:true});pools.floor(x,z,3.6,neon)}
   // Blade signs with the district's own words, readable from both directions.
   for(const s of [-1,1])if(q(11+s)<.55){const slot=Math.floor(q(14+s)*style.signs.length),a=s*(size/2-.9),y=style.gables?4.3:4.9,[x,z]=at(a,.95);kit.at(cx,0,cz,ry).box(.12,3.7,1.3,'#17121f',a,y,front+.95);for(const side of [-1,1])signs.wall(x+tx*side*.08,y,z+tz*side*.08,ry+side*Math.PI/2,1.18,3.5,[slot/8,0,(slot+1)/8,1]);const [px,pz]=at(a,2);pools.floor(px,pz,2.8,style.neon[slot%style.neon.length])}
  });
 }
 for(const n of [...route.nodes,{x:0,z:BLOCK}]){const gx=Math.round(n.x/BLOCK),gz=Math.round(n.z/BLOCK);for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){const key=(gx+i)+','+(gz+j),near=i>=-1&&i<1&&j>=-1&&j<1;cells.set(key,cells.get(key)||near)}}
 // The view straight ahead at each bend is kept clear for a landmark.
 const vistas=[];route.nodes.forEach((n,k)=>{if(route.turns[k]&&k<=10){const h=route.nodes[k-1].h;vistas.push({x:n.x-Math.sin(h)*34,z:n.z-Math.cos(h)*34,h,k,n:vistas.length})}});
 for(const [key,near] of cells){const [i,j]=key.split(',').map(Number),wide=BLOCK-ROAD;kit.at(i*BLOCK+BLOCK/2,0,j*BLOCK+BLOCK/2).box(wide,.18,wide,extra.walk,0,.09,0);
  for(let col=0;col<3;col++)for(let row=0;row<3;row++){if(col===1&&row===1)continue;const x=i*BLOCK+BLOCK/2+(col-1)*12.4,z=j*BLOCK+BLOCK/2+(row-1)*12.4;if(vistas.some(v=>Math.hypot(v.x-x,v.z-z)<13.5))continue;building(i,j,col,row,near)}}

 // Junctions: crossings on all four arms, signals, and arrows where the route bends away.
 const paint=style.gables?'#b9b4aa':'#c9ccd2';
 route.nodes.forEach((n,k)=>{
  for(let arm=0;arm<4;arm++){kit.at(n.x,0,n.z,arm*Math.PI/2);for(let s=0;s<7;s++)kit.box(.8,.03,2.6,paint,-4.8+s*1.6,.02,8.3);kit.box(.16,3.9,.16,'#2a323c',7,1.95,7).box(2.2,.12,.12,'#2a323c',5.9,3.85,7).box(1,.36,.26,'#161b22',5,3.8,7).box(.22,.22,.06,'#ff5a4a',4.72,3.8,7.16,{light:true})}
  if(index===0){kit.at(n.x,0,n.z);for(const dir of [1,-1])for(let t=-5.6;t<=5.6;t+=1.12)kit.box(.5,.02,3,paint,t,.022,dir*t,{ry:dir*Math.PI/4})}
  if(index===1){let x=n.x-5,z=n.z-4,a=hash(k,3)*6;for(let q=0;q<12;q++){const l=.9+hash(k,q)*1.1;kit.at().box(.1,.02,l,q%2?'#ff7a2a':'#ffb347',x+Math.sin(a)*l/2,.03,z+Math.cos(a)*l/2,{ry:a,light:true});x+=Math.sin(a)*l;z+=Math.cos(a)*l;a+=(hash(k,q,2)-.5)*1.6}}
  const turn=route.turns[k];if(!turn)return;const h=route.nodes[k-1].h;kit.at(n.x,0,n.z,h);
  for(let b=0;b<5;b++){const x=-5+b*2.5;kit.box(2.3,.95,.6,'#8c9298',x,.5,-11.5).box(2.4,.25,1,'#747a80',x,.13,-11.5)}
  for(let b=0;b<3;b++){const x=(b-1)*3.4;kit.box(2.9,1.9,.12,'#20252e',x,2.4,-11.6).box(.14,2.6,.14,'#3b434d',x,1.3,-11.75);for(const v of [-1,1])kit.box(1.2,.3,.06,'#ffb03a',x,2.4+v*.37,-11.5,{rz:-v*turn*.72,light:true})}
  // Rubber left by everyone who took this corner before.
  const from=k*BLOCK-TURN_RADIUS;for(let s=0;s<TURN_RADIUS*2;s+=1){const p=route.pose(from+s);for(const side of [-1.5,1.5])kit.at(p.x,0,p.z,p.h).box(.26,.012,.95,'#1b1d22',side,.03,0)}
 });
 // Along the route: lane marks, lamps, abandoned cars at the kerb, rubbish and wires overhead.
 for(let s=-50;s<BLOCK*(route.nodes.length-1);s+=5){
  const p=route.pose(s),k=Math.round(s/BLOCK),off=Math.abs(s-k*BLOCK),r=n=>hash(Math.round(s),index+3,n),side=r(2)<.5?-1:1,c=Math.cos(p.h),n=-Math.sin(p.h);if(off<(route.turns[k]?TURN_RADIUS+1:11))continue;
  kit.at(p.x,0,p.z,p.h).box(.17,.025,2.4,paint,0,.015,0);
  if(style.lanterns)for(const e of [-1,1])for(let q=0;q<3;q++)kit.box(1.3,.02,1.5,['#7c7a78','#868380','#72716f'][q],e*(3.4+(q%2)*1.4),.012,-2+q*1.6);
  else if(r(9)<.35)kit.box(1.5+r(10)*2,.012,1.2+r(11)*1.5,style.ground[1],(r(12)-.5)*8,.012,0,{ry:r(13)*3});
  if(Math.round(s/5)%3===0){for(const e of [-1,1]){kit.box(.15,4.4,.15,'#2c3641',e*7.1,2.2,0).box(1.5,.1,.12,'#2c3641',e*6.4,4.4,0).box(.7,.1,.3,extra.lamp,e*5.9,4.33,0,{light:true});pools.floor(p.x+c*e*5.6,p.z+n*e*5.6,3,extra.lamp)}
   for(let w=0;w<3;w++){let prev=null;for(let q=0;q<=8;q++){const u=q/8,a=(u-.5)*17,pt=[p.x+c*a+Math.sin(p.h)*w*.4,8.2-w*.3-Math.sin(Math.PI*u)*.9,p.z+n*a+Math.cos(p.h)*w*.4];if(prev)wires.push(...prev,...pt);prev=pt}}}
  if(style.lanterns&&Math.round(s/5)%3===1){kit.at(p.x,0,p.z,p.h).box(15,.05,.05,'#231a18',0,6.3,0);for(let q=0;q<8;q++)kit.round(.5,.66,q%4===1?'#f5e0bb':'#f0683e',-6.3+q*1.8,5.9-Math.sin(Math.PI*q/7)*.35,0)}
  if(r(1)<.3)car(kit,p.x+c*side*5.3,p.z+n*side*5.3,p.h+(r(3)-.5)*.5,['#5a4a48','#4a5663','#6a5a48','#3f4650'][Math.floor(r(4)*4)]);
  else if(r(1)<.55)for(let q=0;q<3;q++)kit.at(p.x,0,p.z,p.h).box(.7+r(q+5)*.6,.5,.7,q%2?'#5b4c40':'#39414a',side*(6.9+r(q+8)),.4,r(q+11)*3-1.5,{ry:r(q+14)*3});
 }
 const city=new T.Group();city.name='vehicle-city';city.add(kit.build('vehicle-blocks'));
 const basic=o=>new T.MeshBasicMaterial(o);
 if(maps.shop)city.add(shops.mesh(basic({map:maps.shop,color:'#cbc4cf'}),'vehicle-shopfronts'));
 city.add(windows.mesh(basic(maps.window?{map:maps.window,color:'#b9b4c8'}:{color:style.facade}),'vehicle-windows'));
 if(maps.sign)city.add(signs.mesh(basic({map:maps.sign}),'vehicle-signs'));
 if(maps.pool){const m=pools.mesh(basic({map:maps.pool,vertexColors:true,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false}),'vehicle-light-pools');m.renderOrder=1;city.add(m)}
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(wires,3));const w=new T.LineSegments(g,new T.LineBasicMaterial({color:'#15131b'}));w.frustumCulled=false;city.add(w)}

 // Landmarks use the same builders as on foot, inside a group placed on the route.
 let seed=7+index;const rand=()=>hash(seed++,index,9);
 function site(x,z,h,draw,scale=1){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=h;g.scale.setScalar(scale);city.add(g);
  const add=(geometry,material,x,y,z,ry=0)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.y=ry;g.add(m);return m},solid=(w,h,d,color,x,y,z,ry=0)=>add(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.9}),x,y,z,ry),glow=(w,h,d,color,x,y,z,ry=0,fog=true)=>add(new T.BoxGeometry(w,h,d),basic({color,fog}),x,y,z,ry);
  draw({add,solid,glow,rand,flicker,animated,windowColor:()=>lit(rand()),block:(w,h,d,color,x,z)=>solid(w,h,d,color,x,h/2,z)})}
 const across=(s,draw,scale)=>{const p=route.pose(s);site(p.x,p.z,p.h,draw,scale)};
 function bigScreen({add,solid,glow}){solid(17,30,12,'#2c2738',0,15,-6);solid(19.2,11.2,.5,'#14131b',0,17,.3);const m=add(new T.PlaneGeometry(18,10.1),basic({map:screenTexture(),fog:false}),0,17,.58);flicker.push({m,screen:true});for(let q=0;q<5;q++)glow(.35,.35,.35,q%2?'#ff3b3b':'#ffd34f',-6+q*3,22.9,.3,0,false);for(const s of [-1,1])glow(.3,24,.3,s<0?'#ff4fa3':'#4fe3ff',s*8.6,13,.2)}
 function viaduct({solid,glow}){solid(76,.9,3.6,'#34323f',0,9.4,0);for(const e of [-1.6,1.6])solid(76,.8,.2,'#4b4857',0,10.1,e);for(const x of [-8.2,8.2])solid(1.3,9,1.3,'#37353f',x,4.5,0);for(const [x,ry,rz] of [[-9,.05,.02],[9.5,-.09,-.05]]){solid(17,3,2.9,'#a9b2b8',x,11.5,0,ry).rotation.z=rz;glow(17.05,.28,2.95,'#3f8f5e',x,10.9,0,ry).rotation.z=rz;for(let q=-3;q<=3;q++)if(rand()<.65)glow(1.4,.8,3,rand()<.5?'#dfe8ff':'#9fb2c4',x+q*2.2,11.95+q*2.2*Math.sin(rz),0,ry)}}
 for(const v of vistas)site(v.x,v.z,v.h,k=>{if(index===0)bigScreen(k);else if(index===1){burningTower(k,-4.8,-4,v.n%2?34:42);burningTower(k,5.4,-8,v.n%2?44:33)}else if(index===2)pagoda(k,0,-3);else if(index===3)station(k,0,-1,0);else ghostChimneys(k,0,-4,34)});
 const street=[[-8.4,0],[8.4,0],[-36,0],[36,0]];if(index===4)site(0,0,0,({add})=>free.push(...dawnSky(add)));
 for(const s of [32,462])across(s,k=>{if(index===0)viaduct(k);else if(index===1)neonArch(k);else if(index===2)thunderGate(k);else if(index===3){if(s<99)townArch(k);else skyDeck(k,0,street,76,9.4)}else if(s<99)welcomeGate(k);else ironBridge(k,0,street,90,9.6)},index===2?1.5:index>2&&s<99?1.3:1); // the gunner's head must clear the big lantern
 if(index===1)for(const s of [80,135,300,350,520]){const e=hash(s,2)<.5?-1:1;across(s,k=>fire(k,e*8.2,.2,0,1.5))}
 batchStaticMeshes(city,{exclude:[...[...flicker,...animated].map(f=>f.m),...free]});

 // Embers or ash that travel with the truck.
 let drift=null,base=null;const span=64;if(style.drift){const count=360;base=new Float32Array(count*3);for(let i=0;i<count;i++){base[i*3]=hash(i,1)*span;base[i*3+1]=hash(i,2)*11;base[i*3+2]=hash(i,3)*span}drift=driftMesh({...style.drift,size:style.drift.size*1.25},base.slice());drift.frustumCulled=false;drift.name='vehicle-drift';city.add(drift)}
 const wrap=(v,c)=>c-span/2+((((v-c+span/2)%span)+span)%span);
 city.userData.update=(t,at)=>{
  for(const f of animated)if(f.sway)f.m.rotation.z=Math.sin(t*2)*.04;else f.m.scale.y=.9+Math.sin(t*7+f.phase)*.1+Math.sin(t*12.7+f.phase*2)*.06;
  for(const [k,f] of flicker.entries()){f.color??=f.m.material.color.clone();f.m.material.color.copy(f.color).multiplyScalar((Math.sin(t*(f.screen?.9:1.3)+k*2)>.95?.3:1)*(.92+.08*Math.sin(t*(f.screen?23:9)+k)))}
  if(drift)driftMove(style.drift,base,drift.geometry.attributes.position,t,(x,y,z)=>[wrap(x,at.x),y,wrap(z,at.z)]);
 };
 return city;
}

// Obstacles are separate meshes so they can be shot, flash and fly apart. Local +z faces the truck.
export function buildObstacle(kind,material){
 const g=new T.Group();g.name='vehicle-obstacle-'+kind;
 const mesh=(geometry,color,x,y,z,light)=>{const m=new T.Mesh(geometry,material(color,light));m.position.set(x,y,z);g.add(m);return m};
 const box=(w,h,d,c,x,y,z,{rx=0,ry=0,rz=0,light=false}={})=>{const m=mesh(new T.BoxGeometry(w,h,d),c,x,y,z,light);m.rotation.set(rx,ry,rz);return m};
 function drum(x,z,y=0){for(const m of [mesh(new T.CylinderGeometry(.52,.52,1.35,14),'#d8402f',x,y+.68,z),mesh(new T.CylinderGeometry(.55,.55,.2,14),'#ffd27a',x,y+.7,z,true),mesh(new T.CylinderGeometry(.4,.4,.08,12),'#6e2720',x,y+1.38,z)])m.userData.weak=true}
 function jersey(x,z,ry=0){box(2.3,.85,.45,'#a0a5a6',x,.65,z,{ry});box(2.35,.3,.95,'#83898b',x,.15,z,{ry});box(.5,.5,.5,'#c7612f',x,.75,z,{ry})}
 function board(x,y,z,rz){box(4.2,.42,.12,'#d9d2bf',x,y,z,{rz});for(let n=0;n<4;n++)box(.42,.43,.14,'#c8492f',x+(-1.5+n)*Math.cos(rz),y+(-1.5+n)*Math.sin(rz),z+.01,{rz:rz+.02})}
 function wreck(x,z,ry,color,roll=0){const c=new T.Group();c.position.set(x,0,z);c.rotation.set(0,ry,roll);g.add(c);const put=(w,h,d,col,a,b,e)=>{const m=box(w,h,d,col,a,b,e);c.add(m)};put(4.5,.75,1.95,color,0,.8,0);put(2.4,.7,1.7,'#1b2027',-.2,1.5,0);put(2.2,.12,1.6,color,-.2,1.9,0);put(.1,.5,1.7,'#2a2f36',2.28,.8,0);for(const a of [-1.45,1.45])for(const b of [-.95,.95])put(.72,.72,.25,'#14171c',a,.4,b);put(1.2,.3,.05,'#7b4a35',.9,.85,.99)}
 function container(x,y,z,ry,color,dark){const c=new T.Group();c.position.set(x,y,z);c.rotation.y=ry;g.add(c);const put=(w,h,d,col,a,b,e)=>c.add(box(w,h,d,col,a,b,e));put(6.2,2.5,2.4,color,0,1.25,0);for(let n=0;n<9;n++)put(.2,2.1,.12,dark,-2.8+n*.7,1.25,1.22);put(6.3,.18,2.5,dark,0,2.45,0);put(6.3,.18,2.5,dark,0,.09,0)}
 const fire=(x,y,z,s=1)=>{for(const [c,w,h] of [['#ff7a2e',.8,1.1],['#ffc861',.45,.7]]){const m=box(w*s,h*s,w*s,c,x,y+h*s/2,z,{ry:.6,light:true});m.userData.flame=true}};
 if(kind==='barricade'){for(let n=0;n<5;n++)jersey(-5+n*2.5,(n%2)*.35,(n-2)*.06);for(const x of [-3.6,-.4,2.8])box(.16,2.5,.16,'#544a40',x,1.25,-.5);board(-2.2,1.7,-.35,.1);board(1.6,1.95,-.35,-.13);board(-.2,2.45,-.35,.05);drum(-2.5,.35,1.05);drum(2.5,.35,1.05);drum(.9,1.1);box(.3,.24,.3,'#ffad3d',-3.6,2.6,-.5,{light:true});box(.3,.24,.3,'#ffad3d',2.8,2.6,-.5,{light:true})}
 else if(kind==='wreck'){wreck(-2.7,0,.25,'#6d4a3c');wreck(2.5,-.3,-.3,'#44525d');wreck(.2,-1.7,1.35,'#5c5a50',.12);jersey(-5.8,.7,.3);jersey(5.7,.6,-.3);fire(-3.6,1.2,.1);fire(3.3,1.1,-.2,.8);drum(-2.9,.1,1.95);drum(2.4,-.3,1.95);drum(-.1,1.2)}
 else{container(-3.2,0,0,.05,'#a8553a','#7e3d2a');container(3.1,0,-.3,-.07,'#3f6d78','#2c505a');container(.3,2.55,-.2,.14,'#8d7c46','#6a5c33');jersey(-4.4,2,.1);jersey(4.4,2,-.1);for(const x of [-2.4,2.4]){box(1.3,1.2,1.2,'#6b563c',x,.6,2);box(1.36,.12,1.26,'#a58352',x,1.18,2);drum(x,2,1.22)}drum(0,2.2);fire(-5.6,.1,1.6)}
 return g;
}
