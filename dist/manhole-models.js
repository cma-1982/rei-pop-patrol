import * as T from './vendor/three.module.js';
import {createModelKit,copies} from './street-models.js';
// Cast iron covers with each district's own painted design, over a shaft with a ladder.
const textures=new Map(),TAU=Math.PI*2;
function paint(key,draw){
 if(textures.has(key))return textures.get(key);let map=null;
 try{if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');if(c?.arc&&c.createRadialGradient){c.translate(128,128);draw(c);map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.userData.shared=true}}}catch{map=null}
 textures.set(key,map);return map;
}
const disc=(c,r,color,x=0,y=0)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()},bar=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
const shape=(c,color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
const IRON='#39424a',LINE='#aab3b2';
const DESIGNS=[
 c=>{disc(c,84,'#2f4a66');for(const turn of [0,Math.PI/2]){c.save();c.rotate(Math.PI/4+turn);for(let i=-3;i<=3;i++)bar(c,'#e9e6d8',i*14-4,-82,8,164);c.restore()}disc(c,24,'#2f4a66');disc(c,17,'#d9503c');disc(c,7,'#f4e9c8')},
 c=>{disc(c,84,'#3a2b4f');disc(c,30,'#f0b64a',34,-34);for(const [x,w,h,o] of [[-66,26,70,'#c8d0d6'],[-34,22,104,'#8fa3b5'],[-8,22,104,'#c8d0d6'],[20,26,62,'#8fa3b5'],[50,20,42,'#c8d0d6']]){bar(c,o,x,46-h,w,h);for(let y=52-h;y<40;y+=12)for(let i=4;i<w-4;i+=8)bar(c,'#3a2b4f',x+i,y,4,6)}bar(c,'#d9503c',-70,46,140,8)},
 c=>{disc(c,84,'#1f3d4a');bar(c,'#8f2a24',-62,-56,124,14);bar(c,'#8f2a24',-52,-42,12,92);bar(c,'#8f2a24',40,-42,12,92);c.save();c.scale(1,1.15);disc(c,34,'#d8402f',0,2);c.restore();bar(c,'#22201f',-22,-38,44,8);bar(c,'#22201f',-22,36,44,8);c.fillStyle='#22201f';c.font='bold 40px serif';c.textAlign='center';c.textBaseline='middle';c.fillText('雷',0,4)},
 c=>{disc(c,84,'#3f7a5a');disc(c,30,'#a8693c',34,-4);disc(c,19,'#c98a52',38,-10);disc(c,34,'#8f5430',-14,22);disc(c,22,'#8f5430',-28,-20);shape(c,'#8f5430',[[-42,-32],[-40,-54],[-26,-38]]);shape(c,'#8f5430',[[-26,-40],[-16,-54],[-14,-32]]);disc(c,17,'#f0dcb8',-20,28);disc(c,4,'#1b1b1b',-36,-22);disc(c,10,'#d9a441',-46,12)},
 c=>{disc(c,84,'#27506f');for(let i=0;i<5;i++){const a=i*TAU/5-Math.PI/2;disc(c,23,'#f3b6c4',Math.cos(a)*27,Math.sin(a)*27);shape(c,'#27506f',[[Math.cos(a)*56,Math.sin(a)*56],[Math.cos(a-.13)*48,Math.sin(a-.13)*48],[Math.cos(a)*40,Math.sin(a)*40],[Math.cos(a+.13)*48,Math.sin(a+.13)*48]])}disc(c,10,'#d9607c');for(let i=0;i<14;i++){const a=i*TAU/14;disc(c,i%2?4:6,i%2?'#ffd36a':'#f4f1e4',Math.cos(a)*68,Math.sin(a)*68)}}
];
const cover=i=>paint('cover'+i,c=>{disc(c,128,IRON);for(let r=0;r<3;r++)for(let n=0;n<40-r*3;n++){const a=(n+r*.5)*TAU/(40-r*3);c.save();c.rotate(a);bar(c,r%2?'#56626a':'#6b777d',-5,-122+r*11,8,8);c.restore()}disc(c,90,LINE);disc(c,86,IRON);DESIGNS[i](c);for(const s of [-1,1])bar(c,'#15191c',s*106-9,-5,18,10)});
const shaft=()=>paint('shaft',c=>{const g=c.createRadialGradient(0,-26,8,0,0,128);g.addColorStop(0,'#020304');g.addColorStop(.62,'#0a0f13');g.addColorStop(1,'#3d474c');c.fillStyle=g;c.fillRect(-128,-128,256,256);for(let i=0;i<5;i++)bar(c,['#8a6a4a','#6b523b','#4b3a2c','#2d241d','#17130f'][i],-34+i*4,104-i*19,68-i*8,6-i*.8)});
export function createManhole(district=0){
 const fixed=copies('manhole',()=>{const base=createModelKit();base.box(1.72,.012,1.72,'#232a30',0,.012,0,{ry:.06}).tube(.72,.76,.04,'#59646a',0,.03,0,{n:28}).ring(.655,.035,'#87938f',0,.055,0,{rx:Math.PI/2});for(let i=0;i<8;i++){const a=i*Math.PI/4;base.box(.07,.02,.05,'#2c3439',Math.cos(a)*.7,.052,Math.sin(a)*.7,{ry:-a})}return base.build('manhole')});
 const opening=new T.Mesh(new T.CircleGeometry(.62,28),new T.MeshBasicMaterial({map:shaft(),color:shaft()?'#ffffff':'#0a0f13'}));opening.rotation.x=-Math.PI/2;opening.position.y=.056;
 const lid=copies('manhole-lid',()=>{const k=createModelKit();k.tube(.6,.57,.065,'#39424a',0,0,0,{n:28});for(let i=0;i<20;i++){const a=i*Math.PI/10;k.box(.05,.05,.03,'#59646a',Math.cos(a)*.595,0,Math.sin(a)*.595,{ry:-a})}for(let i=-1;i<2;i++)k.box(.9,.03,.05,'#2c3439',0,-.04,i*.25);return k.build('manhole-lid')})[0],top=new T.Mesh(new T.CircleGeometry(.595,28),new T.MeshStandardMaterial({map:cover(district),color:cover(district)?'#ffffff':'#59646a',roughness:.6}));top.rotation.x=-Math.PI/2;top.position.y=.0345;top.receiveShadow=true;lid.name='manhole-lid';lid.add(top);
 return{fixed:[...fixed,opening],lid};
}
