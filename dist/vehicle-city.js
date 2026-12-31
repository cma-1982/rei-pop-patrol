import * as T from './vendor/three.module.js';
import {createBoxKit} from './box-kit.js';
import {BLOCK,ROAD} from './vehicle-route.js';

// Scenery for the drive: blocks on a street grid, real junctions, and the obstacles on the road.
export const CITY_STYLE=[
 {sky:'#292439',road:'#3a4757',walk:'#59687a',walls:['#38364a','#413d54','#30384a','#4a4456'],trim:'#6a6480',lit:['#ffc98a','#7fd8ef','#ff7fc0'],signs:['#ff4f9e','#38d3ee','#a6ff78','#ffb347'],lamp:'#ffe0a0'},
 {sky:'#192b38',road:'#36444c',walk:'#526570',walls:['#2c3b48','#35454f','#3f3d49','#28343f'],trim:'#5f7681',lit:['#ff9f63','#ffcf86','#6fd9d2'],signs:['#ff5d4a','#ffb03a','#4fe0d0','#e65bd0'],lamp:'#ffb46e'},
 {sky:'#32232a',road:'#4d4546',walk:'#6d6160',walls:['#54403c','#604a40','#463739','#6a5345'],trim:'#8c3f36',lit:['#ffca7a','#ff9a5c','#ffe3b0'],signs:['#e2473a','#ffba4d','#f2e2c0','#d9662f'],lamp:'#ff9c55'}
];
const hash=(a,b,c=0)=>{const n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return n-Math.floor(n)};

function building(kit,i,j,col,row,style,detailed){
 const size=12.1,r=n=>hash(i*9+col,j*9+row,n),cx=i*BLOCK+BLOCK/2+(col-1)*12.4,cz=j*BLOCK+BLOCK/2+(row-1)*12.4;
 const height=r(1)<.1?2.6+r(2)*2:7+Math.floor(r(2)*5)*3+(detailed?0:r(3)*12),wall=style.walls[Math.floor(r(4)*style.walls.length)];
 kit.at(cx,0,cz).box(size,height,size,wall,0,height/2,0).box(size+.35,.35,size+.35,style.trim,0,height,0);
 if(r(5)<.5)kit.box(3,1.6,2.4,style.trim,(r(6)-.5)*5,height+.9,(r(7)-.5)*5);
 if(!detailed||height<6)return;
 const faces=[];if(col===0)faces.push(-Math.PI/2);if(col===2)faces.push(Math.PI/2);if(row===0)faces.push(Math.PI);if(row===2)faces.push(0);
 faces.forEach((ry,f)=>{
  kit.at(cx,0,cz,ry);const front=size/2,sign=style.signs[Math.floor(r(10+f)*style.signs.length)],open=r(12+f)<.4;
  kit.box(size*.86,2.3,.14,open?'#1b2029':'#4d5560',0,1.3,front);
  if(open)for(let n=-1;n<=1;n++)kit.box(2.6,1.5,.06,n===0?style.lit[0]:'#2b3340',n*3.2,1.4,front+.08,{light:n===0});
  else for(let n=0;n<4;n++)kit.box(size*.84,.05,.06,'#343b45',0,.6+n*.5,front+.08);
  kit.box(size*.9,.18,1.3,style.trim,0,2.75,front+.55,{rx:.12}).box(size*.7,.62,.16,r(14+f)<.6?sign:'#3a3f4a',0,3.25,front+.1,{light:r(14+f)<.6});
  for(let y=5;y<Math.min(height-1,18);y+=3)for(let n=-1;n<=1;n++){const v=hash(cx+n*3,cz+y,f+20),on=v<.24;kit.box(2,1.5,.1,on?style.lit[Math.floor(v*12.4)]:'#1d2430',n*3.6,y,front+.02,{light:on});if(v>.8)kit.box(2.3,.12,.5,style.trim,n*3.6,y-.9,front+.2)}
  if(r(16+f)<.45&&height>9)kit.box(.22,3.6,1.1,sign,size*.36,6.2,front+.75,{light:true}).box(.3,3.9,1.25,'#20242e',size*.36-.08,6.2,front+.72);
 });
}

function car(kit,x,z,ry,color){const at=(...b)=>kit.box(...b);kit.at(x,0,z,ry);at(1.85,.62,4.2,color,0,.68,0);at(1.6,.58,2.1,'#1d242d',0,1.24,.15);at(1.5,.1,1.9,color,0,1.55,.15);for(const a of [-1,1])for(const b of [-1.3,1.3])at(.25,.62,.62,'#15181e',a*.88,.34,b);at(1.5,.12,.08,'#7d3b34',0,.8,2.12)}

export function buildCity(route,index){
 const style=CITY_STYLE[index]||CITY_STYLE[0],kit=createBoxKit(),cells=new Map();
 const xs=route.nodes.map(n=>n.x),zs=route.nodes.map(n=>n.z);kit.at().box(Math.max(...xs)-Math.min(...xs)+420,.2,Math.max(...zs)-Math.min(...zs)+420,style.road,(Math.max(...xs)+Math.min(...xs))/2,-.1,(Math.max(...zs)+Math.min(...zs))/2);
 for(const n of [...route.nodes,{x:0,z:BLOCK}]){const gx=Math.round(n.x/BLOCK),gz=Math.round(n.z/BLOCK);for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){const key=(gx+i)+','+(gz+j),near=i>=-1&&i<1&&j>=-1&&j<1;cells.set(key,cells.get(key)||near)}}
 for(const [key,near] of cells){const [i,j]=key.split(',').map(Number),wide=BLOCK-ROAD;kit.at(i*BLOCK+BLOCK/2,0,j*BLOCK+BLOCK/2).box(wide,.18,wide,style.walk,0,.09,0);for(let col=0;col<3;col++)for(let row=0;row<3;row++)if(col!==1||row!==1)building(kit,i,j,col,row,style,near)}
 // Junctions: crossings on all four arms, signals, and a closed road where the route bends away.
 route.nodes.forEach((n,k)=>{
  for(let arm=0;arm<4;arm++){kit.at(n.x,0,n.z,arm*Math.PI/2);for(let s=0;s<7;s++)kit.box(.8,.03,2.6,'#aab1b8',-4.8+s*1.6,.02,8.3);kit.box(.16,3.9,.16,'#2a323c',7,1.95,7).box(2.2,.12,.12,'#2a323c',5.9,3.85,7).box(1,.36,.26,'#161b22',5,3.8,7).box(.22,.22,.06,'#ff5a4a',4.72,3.8,7.16,{light:true})}
  const turn=route.turns[k];if(!turn)return;const h=route.nodes[k-1].h;kit.at(n.x,0,n.z,h);
  for(let b=0;b<5;b++){const x=-5+b*2.5;kit.box(2.3,.95,.6,'#8c9298',x,.5,-11.5).box(2.4,.25,1,'#747a80',x,.13,-11.5)}
  for(let b=0;b<3;b++){const x=(b-1)*3.4;kit.box(2.6,1.7,.12,'#20252e',x,2.35,-11.6).box(.14,2.6,.14,'#3b434d',x,1.3,-11.75);for(const v of [-1,1])kit.box(1.05,.26,.06,'#ffb03a',x,2.35+v*.32,-11.5,{rz:-v*turn*.72,light:true})}
 });
 // Along the route: lane marks, lamps, abandoned cars at the kerb and rubbish on the pavement.
 for(let s=-50;s<BLOCK*(route.nodes.length-1);s+=5){
  const p=route.pose(s),off=Math.abs(s-Math.round(s/BLOCK)*BLOCK),r=n=>hash(Math.round(s),index+3,n);if(off<11)continue;
  kit.at(p.x,0,p.z,p.h).box(.17,.025,2.4,'#c9c3ae',0,.015,0);
  if(Math.round(s/5)%3===0)for(const side of [-1,1])kit.box(.15,4.4,.15,'#2c3641',side*7.1,2.2,0).box(1.5,.1,.12,'#2c3641',side*6.4,4.4,0).box(.7,.1,.3,style.lamp,side*5.9,4.33,0,{light:true});
  if(r(1)<.3){const side=r(2)<.5?-1:1;car(kit,p.x+Math.cos(p.h)*side*5.3,p.z-Math.sin(p.h)*side*5.3,p.h+(r(3)-.5)*.5,['#5a4a48','#4a5663','#6a5a48','#3f4650'][Math.floor(r(4)*4)])}
  else if(r(1)<.55){const side=r(2)<.5?-1:1;for(let n=0;n<3;n++)kit.box(.7+r(n+5)*.6,.5,.7,n%2?'#5b4c40':'#39414a',side*(6.9+r(n+8)),.4,r(n+11)*3-1.5,{ry:r(n+14)*3})}
 }
 return kit.build('vehicle-city');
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
