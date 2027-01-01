import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {SUBURB_STYLE,machida,adachi} from './district-suburbs.js';

// Visual-only city dressing: skyline, landmarks, signage, rooftops and wires.
// Nothing here collides; every object is a direct child of the stage root so the
// stage's clear() disposes it, and plain meshes are merged by static-batch.
export const DISTRICT_STYLE={
 0:{
  ground:['#435060','#38424f'],apron:'#263b4a',light:['#a9beff','#31404d','#b6caff'],
  fog:'#2a2140',fogNear:24,fogFar:108,
  walls:['#3d3849','#453c4f','#393f4f','#4a3d48'],
  skyline:['#262234','#2b2639','#232737','#2f2638'],heights:[12,32],
  windows:[['#ffcf8a',.38],['#7fe6ff',.24],['#ff7ad1',.16],['#e8ecff',.22]],
  neon:['#ff4fa3','#4fe3ff','#ffd34f','#b07bff','#5dffb0'],billboards:.28,
  signs:['カラオケ','ラーメン','居酒屋','薬局','BAR','漫画喫茶','24H','ゲーム'],
  panes:[null,'#ffcf8a',null,'#7fe6ff',null,null,'#ff7ad1',null],facade:'#2f2b3a',
  shops:[['#d9b98a','#7a4a2e','薬 / DRUG','#b2477e'],['#d9a27a','#6b3424','ラーメン','#b0553a'],['#9cc7c9','#30525e','CAFE  喫茶','#2f7f8a']],
  shopWeights:[.2,.2,.08,.08,.07,.17,.1,.1],upper:{every:3,min:2.5,max:7},
  landmarks:[{side:-1,z:-30,r:7.5},{side:1,z:-18,r:7.5}],railZ:-39
 },
 1:{
  // Burning high-rises: soot-brown sky, ember light, narrow canyon streets.
  ground:['#5a4a44','#453a38'],apron:'#3a302e',light:['#ffc3a0','#3d2c28','#ffbe94'],
  fog:'#3d241c',fogNear:20,fogFar:112,
  walls:['#3b3536','#443a37','#35363c','#4a3c36'],
  skyline:['#2a2224','#332725','#25232a','#38292a'],heights:[20,46],
  windows:[['#ff9a3d',.46],['#ffd08a',.24],['#ff5a2a',.18],['#9fd8dc',.12]],
  neon:['#ff6a2a','#36d6d0','#ff3d4f','#ffc24a','#f3efe2'],billboards:.12,
  signs:['ホテル','映画館','バー','焼肉','麻雀','サウナ','質屋','酒場'],
  panes:[null,'#ff8a3a',null,null,'#ffc27a',null,null,'#ff5a2a'],facade:'#332c2c',
  shops:[['#c98a5a','#5a2a1c','HOTEL','#a8392f'],['#8fc4bd','#28484a','映画館','#23696b'],['#d99a4e','#6b2f16','焼肉','#b04a1f']],
  shopWeights:[.2,.18,.08,.07,.07,.24,.13,.03],upper:{every:2,min:5,max:12,windows:true},
  landmarks:[{side:-1,z:-34,r:13},{side:1,z:-26,r:9}],drift:{color:'#ff9a48',count:420,size:.09,rise:1.1}
 },
 2:{
  // Temple town under falling ash: pale grey air, red gate and lanterns.
  ground:['#6a6764','#5b5856'],apron:'#4c4a48',light:['#dcdce4','#4a4340','#efe6da'],
  fog:'#4a4a50',fogNear:18,fogFar:104,
  walls:['#5a4a40','#64503f','#524943','#6a5646'],
  skyline:['#3b3a3f','#444145','#36373d','#4a4443'],heights:[7,13],
  windows:[['#ffc983',.6],['#ffe3b0',.25],['#e8563a',.15]],
  neon:['#e8563a','#f0b45a','#efe2c6','#d8463a','#f2c98a'],billboards:0,
  signs:['だんご','せんべい','人形焼','茶屋','そば','天ぷら','土産','甘味'],
  panes:[null,'#ffc983',null,null,null,'#f0a860',null,null],facade:'#4a3a30',
  shops:[['#e2b878','#7a4526','御茶屋','#5c6b3c'],['#e0a868','#74381f','だんご','#a5382c'],['#dfc08c','#6d4a2c','手焼せんべい','#7a4a2a']],
  shopWeights:[.2,.18,.12,.12,.1,.17,.11,0],wood:true,gables:true,lanterns:true,
  landmarks:[{side:-1,z:-30,r:10},{side:1,z:-52,r:8}],drift:{color:'#c9c6c0',count:620,size:.07,rise:-.55}
 },
 ...SUBURB_STYLE
};

// Dust in the air, or rain: with `streak` every drop is a short line (two points that fall together).
export function driftMesh({color,size,streak},position){const g=new T.BufferGeometry();
 if(streak){const pair=new Float32Array(position.length*2);for(let i=0;i<position.length/3;i++)for(let k=0;k<2;k++){pair[i*6+k*3]=position[i*3];pair[i*6+k*3+1]=position[i*3+1]+k*streak;pair[i*6+k*3+2]=position[i*3+2]}
  g.setAttribute('position',new T.BufferAttribute(pair,3));return new T.LineSegments(g,new T.LineBasicMaterial({color,transparent:true,opacity:.5,depthWrite:false}))}
 g.setAttribute('position',new T.BufferAttribute(position,3));return new T.Points(g,new T.PointsMaterial({color,size,transparent:true,opacity:.85,depthWrite:false}))}
// Where particle `i` is at time t; `place` receives x, y, z for every vertex that belongs to it.
export function driftMove({rise,streak},base,attribute,t,place=(x,y,z)=>[x,y,z]){const n=base.length/3;for(let i=0;i<n;i++){const v=rise*(.6+(i%7)*.12),y=(((base[i*3+1]+t*v)%11)+11)%11,[x,yy,z]=place(base[i*3]+(streak?0:Math.sin(t*.5+i)*.8),y,base[i*3+2]);if(streak){attribute.setXYZ(i*2,x,yy,z);attribute.setXYZ(i*2+1,x,yy+streak,z)}else attribute.setXYZ(i,x,yy,z)}attribute.needsUpdate=true}

function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
const hasCanvas=()=>typeof document!=='undefined'&&!!document.createElement;

export function signAtlas(words,colors){try{return drawSignAtlas(words,colors)}catch{return null}}
function drawSignAtlas(words,colors){
 if(!hasCanvas())return null;const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const c=canvas.getContext('2d');if(!c?.fillText)return null;
 c.fillStyle='#000';c.fillRect(0,0,1024,512);
 words.forEach((word,i)=>{const x=i*128,color=colors[i%colors.length],chars=[...word],broken=i%3===2;
  c.fillStyle='#140d1c';c.fillRect(x+6,6,116,500);c.strokeStyle=color;c.lineWidth=6;c.shadowColor=color;c.shadowBlur=14;c.strokeRect(x+12,12,104,488);
  const step=Math.min(92,440/chars.length);c.font=`bold ${Math.round(step*.82)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';
  chars.forEach((ch,k)=>{c.fillStyle=broken&&k===chars.length-1?'#3a2b40':color;c.shadowBlur=broken&&k===chars.length-1?0:18;c.fillText(ch,x+64,256-(chars.length-1)*step/2+k*step)});
  c.shadowBlur=0;
 });
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}
export function screenTexture(){try{return drawScreen()}catch{return null}}
function drawScreen(){
 if(!hasCanvas())return null;const canvas=document.createElement('canvas');canvas.width=512;canvas.height=288;const c=canvas.getContext('2d');if(!c?.fillText)return null;
 const bars=['#d9d9d9','#d9d94a','#4ad9d9','#4ad94a','#d94ad9','#d94a4a','#4a4ad9'];
 c.fillStyle='#0b0c14';c.fillRect(0,0,512,288);
 bars.forEach((b,i)=>{c.fillStyle=b;c.globalAlpha=.55;c.fillRect(i*73,0,73,110)});c.globalAlpha=1;
 c.fillStyle='#ff2e5f';c.fillRect(0,118,512,56);c.fillStyle='#fff';c.font='bold 40px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('緊急避難指示 / EVACUATE',256,147);
 c.fillStyle='#7fe6ff';c.font='bold 26px sans-serif';c.fillText('SHIBUYA  ZONE 01  —  NO SIGNAL',256,206);
 for(let y=0;y<288;y+=4){c.fillStyle='rgba(0,0,0,.28)';c.fillRect(0,y,512,2)}
 // Dead panel blocks and cracks: the screen survived, but only just.
 c.fillStyle='#06070c';c.fillRect(330,0,182,92);c.fillRect(0,230,120,58);
 c.strokeStyle='#05060a';c.lineWidth=5;c.beginPath();c.moveTo(380,0);c.lineTo(352,70);c.lineTo(395,128);c.lineTo(360,212);c.lineTo(402,288);c.moveTo(352,70);c.lineTo(286,104);c.stroke();
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return texture;
}
export function poolTexture(){try{return drawPool()}catch{return null}}
function drawPool(){
 if(!hasCanvas())return null;const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const c=canvas.getContext('2d');if(!c?.createRadialGradient)return null;
 const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);
 const texture=new T.CanvasTexture(canvas);return texture;
}


function canvasTexture(w,h,draw){try{if(!hasCanvas())return null;const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');if(!c?.fillRect||!c.beginPath)return null;draw(c);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}catch{return null}}
// Ground floors, eight variants in a 4x2 atlas: shutters, lit shops, wrecks, a store.
export function shopAtlas({neon,shops,wood}){return canvasTexture(1024,512,c=>{
 const R=(n=>()=>{n=(n*16807)%2147483647;return n/2147483647})(97);
 const lit=(x,y,top,bottom,label,band)=>{const g=c.createLinearGradient(0,y+40,0,y+250);g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(x+12,y+44,232,202);
  c.fillStyle='rgba(40,24,22,.85)';for(let k=0;k<3;k++){c.fillRect(x+22+k*76,y+120,58,9);c.fillRect(x+22+k*76,y+170,58,9)}c.fillStyle='#24171a';c.fillRect(x+150,y+150,38,96);
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;c.beginPath();c.moveTo(x+60,y+44);c.lineTo(x+90,y+110);c.lineTo(x+70,y+170);c.moveTo(x+90,y+110);c.lineTo(x+150,y+95);c.stroke();
  c.fillStyle=band;c.fillRect(x+12,y+8,232,24);c.fillStyle='#fff';c.font='bold 18px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(label,x+128,y+21)};
 for(let v=0;v<8;v++){const x=(v%4)*256,y=Math.floor(v/4)*256;c.save();c.beginPath();c.rect(x,y,256,256);c.clip();
  c.fillStyle=wood?'#3a2c23':'#262a33';c.fillRect(x,y,256,256);c.fillStyle=wood?'#2a1f19':'#1a1d24';c.fillRect(x,y,256,36);
  if(v<=1){c.fillStyle=wood?(v?'#6b523d':'#5d4634'):v?'#545a52':'#4a5260';c.fillRect(x+10,y+40,236,206);
   if(wood){for(let xx=x+10;xx<x+246;xx+=v?14:26){c.fillStyle='#33251c';c.fillRect(xx,y+40,v?5:3,206)}c.fillStyle='#33251c';c.fillRect(x+10,y+(v?120:140),236,7);if(!v){c.fillStyle='#7d6048';c.save();c.translate(x+128,y+140);c.rotate(.32);c.fillRect(-120,-9,240,18);c.restore()}}
   else for(let yy=y+44;yy<y+246;yy+=9){c.fillStyle=v?'#40463f':'#363c48';c.fillRect(x+10,yy,236,3)}
   if(!wood)for(let k=0;k<2+v;k++){c.strokeStyle=neon[(k+v*2)%neon.length];c.globalAlpha=.6;c.lineWidth=7;c.beginPath();let px=x+30+R()*150,py=y+120+R()*80;c.moveTo(px,py);for(let j=0;j<6;j++){px+=R()*40-12;py+=R()*50-25;c.lineTo(px,py)}c.stroke();c.globalAlpha=1}
   if(v===1){c.fillStyle='#14161c';c.fillRect(x+10,y+190,236,56)}c.fillStyle='rgba(10,10,14,.45)';c.fillRect(x+10,y+200,236,46);
   c.fillStyle='#1d2027';c.fillRect(x+16,y+10,224,22);c.fillStyle='#55505c';c.font='bold 16px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(v?'貸店舗 / FOR RENT':'閉店 / CLOSED',x+128,y+21)}
  else if(v<=4){lit(x,y,...shops[v-2]);if(wood)for(let k=0;k<4;k++){c.fillStyle=shops[v-2][3];c.fillRect(x+16+k*57,y+44,53,44);c.fillStyle='rgba(255,240,215,.8)';c.beginPath();c.arc(x+42+k*57,y+65,9,0,7);c.fill()}}
  else if(v===5||v===6){c.fillStyle='#0f1117';c.fillRect(x+12,y+44,232,202);c.fillStyle='#2b2f3a';for(let k=0;k<5;k++)c.fillRect(x+20+R()*200,y+200+R()*30,20+R()*30,10);
   c.fillStyle='rgba(170,190,210,.45)';for(let k=0;k<7;k++){c.beginPath();const bx=x+12+R()*232,by=y+44+R()*40;c.moveTo(bx,by);c.lineTo(bx+12+R()*20,by+30+R()*60);c.lineTo(bx-6,by+20);c.fill()}
   if(v===6){c.fillStyle='rgba(255,80,60,.35)';c.fillRect(x+12,y+44,232,202);c.fillStyle='#d9534a';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('立入禁止',x+128,y+150)}
   c.fillStyle='#3a3f4c';c.fillRect(x+12,y+8,232,24)}
  else{c.fillStyle='#c9dbe6';c.fillRect(x+12,y+44,232,202);c.fillStyle='#4fb6c9';c.fillRect(x+12,y+8,232,10);c.fillStyle='#c64f8a';c.fillRect(x+12,y+20,232,10);
   c.fillStyle='#8299aa';for(let k=0;k<4;k++)c.fillRect(x+22,y+80+k*40,212,8);c.fillStyle='#a9bccb';c.fillRect(x+110,y+140,40,106);
   c.strokeStyle='rgba(40,50,70,.5)';c.lineWidth=2;c.beginPath();c.moveTo(x+180,y+44);c.lineTo(x+200,y+120);c.lineTo(x+170,y+200);c.stroke()}
  c.fillStyle='#14161c';c.fillRect(x,y,8,256);c.fillRect(x+248,y,8,256);c.restore()}
})}
// Upper floors: window bays, lit in different ways, with a ledge at the base.
export function windowAtlas(lits,facade){return canvasTexture(1024,256,c=>{
 for(let v=0;v<4;v++){const x=v*256;c.fillStyle=facade;c.fillRect(x,0,256,256);c.fillStyle='#3d384a';c.fillRect(x,236,256,20);
  for(let k=0;k<2;k++){const wx=x+30+k*112,wy=48,lit=lits[(v*2+k)%lits.length];c.fillStyle='#17151e';c.fillRect(wx-6,wy-6,96,148);
   if(lit){const g=c.createLinearGradient(0,wy,0,wy+136);g.addColorStop(0,lit);g.addColorStop(1,'#2a2030');c.fillStyle=g}else c.fillStyle='#1d2330';c.fillRect(wx,wy,84,136);
   c.fillStyle='#17151e';c.fillRect(wx+40,wy,4,136);c.fillRect(wx,wy+64,84,4);if(v===3&&k===1){c.fillStyle='#5f6472';c.fillRect(wx+10,wy+150,64,34)}}}
})}

function shibuya({solid,glow,add,rand,style,layout,roofs,flicker,pools}){
 // 2. Scramble crossing in the opening square.
 const paint='#c9ccd2',C={x:0,z:5},S=7,band=3.5;
 const stripe=(x,z,len,ry)=>{if(rand()<.12)return;solid(.5,.02,len,paint,x,.035,z,ry)};
 for(let k=-S;k<=S;k+=1.05){stripe(k,C.z+S+band/2,band,0);stripe(k,C.z-S-band/2,band,0);stripe(C.x-S-band/2,C.z+k,band,Math.PI/2);stripe(C.x+S+band/2,C.z+k,band,Math.PI/2)}
 for(const dir of [1,-1])for(let t=-S+.8;t<=S-.8;t+=1.05)stripe(C.x+t,C.z+dir*t,band*.9,dir*Math.PI/4);
 for(let i=0;i<10;i++){const g=solid(1+rand()*2.2,.012,1+rand()*1.6,'#2a2f3a',C.x+(rand()-.5)*2*(S+band),.04,C.z+(rand()-.5)*2*(S+band),rand()*3)}

 // 3. Landmark: a damaged giant screen tower watching over the crossing.
 const towerAt={x:-47,z:-30},faceAngle=Math.atan2(0-towerAt.x,21-towerAt.z);
 solid(15,36,13,'#2c2738',towerAt.x,18,towerAt.z,faceAngle);
 const fx=Math.sin(faceAngle),fz=Math.cos(faceAngle),sx=towerAt.x+fx*6.6,sz=towerAt.z+fz*6.6;
 solid(19.2,11.2,.5,'#14131b',sx,24,sz,faceAngle);
 const screen=add(new T.PlaneGeometry(18,10.1),new T.MeshBasicMaterial({color:'#ffffff',map:screenTexture(),fog:false}),sx+fx*.27,24,sz+fz*.27,faceAngle);
 flicker.push({m:screen,base:1,kind:'screen'});
 for(let i=0;i<5;i++)glow(.3,.3,.3,i%2?'#ff3b3b':'#ffd34f',sx+Math.cos(faceAngle)*(-6+i*3),29.2,sz-Math.sin(faceAngle)*(-6+i*3),0,false);
 // A second, smaller screen across the square keeps both sides lit.
 const otherAt={x:46,z:-18},otherAngle=Math.atan2(0-otherAt.x,21-otherAt.z);solid(11,22,11,'#2a2536',otherAt.x,11,otherAt.z,otherAngle);
 const ox=Math.sin(otherAngle),oz=Math.cos(otherAngle);const ad=glow(7,3.6,.2,'#ff4fa3',otherAt.x+ox*5.7,15.5,otherAt.z+oz*5.7,otherAngle,false);flicker.push({m:ad,base:1,kind:'neon'});
 glow(7,.25,.22,'#4fe3ff',otherAt.x+ox*5.75,13.4,otherAt.z+oz*5.75,otherAngle,false);

 // 4. Elevated railway crossing over the maze, resting on rooftops.
 const railZ=style.railZ,deckY=9.6;
 solid(120,.8,3.4,'#34323f',0,deckY,railZ);for(const dz of [-1.55,1.55])solid(120,.7,.18,'#4b4857',0,deckY+.6,railZ+dz);for(const dz of [-.75,.75])solid(120,.08,.12,'#8d919c',0,deckY+.45,railZ+dz);
 for(const x of [-41,41,-55,55])solid(1.3,deckY,1.3,'#37353f',x,deckY/2,railZ);
 for(const [i,o] of layout.walls.entries()){if(Math.abs(o.z-railZ)>o.d/2-.2||Math.abs(o.x)>35)continue;const top=roofs[i]??5;if(top>=deckY-.4)continue;solid(1.1,deckY-top,1.1,'#3a3844',o.x,top+(deckY-top)/2,railZ)}
 for(let x=-56;x<=56;x+=8){solid(.14,3,.14,'#55525e',x,deckY+1.9,railZ+1.6);solid(.12,.12,1.8,'#55525e',x,deckY+3.3,railZ+.8)}
 const car=(x,ry,lean)=>{const m=solid(17,3,2.9,'#a9b2b8',x,deckY+1.95,railZ,ry);m.rotation.z=lean;const s=glow(17.05,.28,2.95,'#3f8f5e',x,deckY+1.35,railZ,ry);s.rotation.z=lean;for(let k=-3;k<=3;k++)if(rand()<.6)glow(1.4,.8,3,rand()<.5?'#dfe8ff':'#9fb2c4',x+k*2.2*Math.cos(ry),deckY+2.4+k*2.2*Math.sin(lean),railZ-k*2.2*Math.sin(ry),ry)};
 car(-9,.05,.02);car(9.5,-.09,-.05);
 pools.push({x:-22,z:-2,r:9,color:'#ff4fa3'},{x:20,z:4,r:7,color:'#4fe3ff'},{x:C.x,z:C.z,r:6,color:'#b07bff'});
}

// Cones merged per fire so each blaze is one draw; animated by stretching upward.
export function fire({add,animated,rand},x,y,z,size,count=7){
 const parts=[];for(let i=0;i<count;i++){const a=i*2.4,r=size*.42*Math.sqrt(i/count),h=size*(1.5-.8*i/count)*(.8+rand()*.4),g=new T.ConeGeometry(size*(.34-.012*i),h,6);g.translate(Math.cos(a)*r,h/2,Math.sin(a)*r);
  const c=new T.Color(['#ffd86a','#ff9a35','#f2552a'][i%3]),n=g.attributes.position.count,arr=new Float32Array(n*3);for(let v=0;v<n;v++)c.toArray(arr,v*3);g.setAttribute('color',new T.BufferAttribute(arr,3));parts.push(g)}
 const m=add(mergeGeometries(parts),new T.MeshBasicMaterial({vertexColors:true,fog:false}),x,y,z);m.name='district-fire';for(const g of parts)g.dispose();animated.push({m,phase:rand()*6});return m}
export function smoke({add,rand},x,y,z,size,lean=.5){
 const parts=[];for(let i=0;i<9;i++){const g=new T.SphereGeometry(size*(.45+i*.13),7,5);g.translate(i*size*lean*.5+(rand()-.5)*size*.4,i*size*.85,(rand()-.5)*size*.5);parts.push(g)}
 const m=add(mergeGeometries(parts),new T.MeshBasicMaterial({color:'#1d1517',transparent:true,opacity:.42,depthWrite:false}),x,y,z);m.name='district-smoke';for(const g of parts)g.dispose()}
// Hip roof (four-sided) and gable roof with overhanging eaves.
function hip(add,w,d,h,color,x,y,z){const g=new T.ConeGeometry(Math.SQRT1_2,1,4);g.rotateY(Math.PI/4);g.scale(w,h,d);g.computeVertexNormals();return add(g,new T.MeshStandardMaterial({color,roughness:.9,flatShading:true}),x,y+h/2,z)}
export function gable(add,w,d,h,color,x,y,z){
 const alongX=w>=d,L=(alongX?w:d)/2,W=(alongX?d:w)/2,v=(a,b,c)=>alongX?[a,b,c]:[-c,b,a],A=v(-L,0,-W),B=v(L,0,-W),C=v(L,0,W),D=v(-L,0,W),E=v(-L,h,0),F=v(L,h,0);
 const tri=[D,C,F,D,F,E,B,A,E,B,E,F,A,D,E,C,B,F,A,B,C,A,C,D].flat(),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tri,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(tri.length/3*2),2));g.computeVertexNormals();
 return add(g,new T.MeshStandardMaterial({color,roughness:.92}),x,y,z)}
// A board with text; w:h should match the canvas shape.
function board({add},text,w,h,fg,bg,x,y,z,ry=0,vertical=false){
 const cw=vertical?192:1024,ch=vertical?512:Math.round(1024*h/w),map=canvasTexture(cw,ch,c=>{c.fillStyle=bg;c.fillRect(0,0,cw,ch);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';const chars=[...text];if(vertical){const step=ch*.86/chars.length;c.font=`bold ${Math.min(cw*.8,step*.92)}px serif`;chars.forEach((t,i)=>c.fillText(t,cw/2,ch*.07+step*(i+.5)))}else{c.font=`bold ${Math.min(ch*.72,cw*.92/chars.length)}px sans-serif`;c.fillText(text,cw/2,ch*.53)}});
 return add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color:map?'#ffffff':bg,fog:false}),x,y,z,ry)}

// Landmarks also seen from the armoured truck (vehicle-city.js).
export function burningTower(kit,x,z,h){const {solid,glow,rand,windowColor}=kit;
  solid(9,h,8.5,'#2c2426',x,h/2,z);solid(7,2.4,6.5,'#211b1e',x,h+1.2,z);
  for(let f=2;f<h-2;f+=1.9)for(let k=-3;k<=3;k++){const hot=f>h*.62;if(rand()<(hot?.72:.2))glow(.07,1.15,.82,hot?(rand()<.5?'#ff8a2e':'#ffc04e'):windowColor(),x+4.54,f,z+k*1.12);if(rand()<(hot?.6:.16))glow(.9,1.15,.07,hot?'#ff7a2a':windowColor(),x+k*1.15,f,z+4.29)}
  fire(kit,x,h+2,z,5.5,9);fire(kit,x+4.3,h*.72,z+2,2.6);fire(kit,x+4.2,h*.63,z-2.4,2.1);fire(kit,x+1,h*.8,z+4.1,2.3);smoke(kit,x,h+6,z,7);
}
export function neonArch(kit){const {solid,glow,flicker,block}=kit;
 for(const side of [-1,1]){block(.7,6.4,.7,'#4a2320',side*6.3,-3.9);glow(.12,5.4,.12,'#ff6a2a',side*5.88,3.2,-3.5)}
 solid(14.4,2.1,.7,'#2a1614',0,6.7,-3.9);glow(14.6,.14,.8,'#ffc24a',0,7.8,-3.9,0,false);glow(14.6,.14,.8,'#ff3d4f',0,5.6,-3.9,0,false);
 const face=board(kit,'新宿夜光街',12.4,1.65,'#ffe9b8','#b3202a',0,6.7,-3.53);flicker.push({m:face,base:1,kind:'neon'});board(kit,'EXIT  /  出口',12.4,1.65,'#ffc24a','#2a1614',0,6.7,-4.27,Math.PI);
 for(let i=0;i<13;i++)glow(.2,.2,.2,i%2?'#ffc24a':'#fff0cc',-6.6+i*1.1,8.05,-3.9,0,false);
}
export function thunderGate(kit){const {add,solid,animated,block}=kit,red='#a8372b',tile='#4a4b50';
 for(const side of [-1,1]){for(const dz of [-1.3,1.3]){block(.75,5.9,.75,red,side*6.2,-3.4+dz);solid(.95,.35,.95,'#77726b',side*6.2,.17,-3.4+dz)}solid(.5,3.6,2.2,'#7d2a22',side*6.35,1.9,-3.4)}
 solid(14,.6,.6,red,0,5.6,-2.1);solid(14,.6,.6,red,0,5.6,-4.7);solid(14.6,.5,3.6,'#7d2a22',0,6.15,-3.4);for(let i=0;i<13;i++)solid(.3,.32,4.2,'#c9a13f',-6.6+i*1.1,6.5,-3.4);
 gable(add,17.5,6.4,2.5,tile,0,6.65,-3.4);solid(17.6,.35,.5,'#36373c',0,9.15,-3.4);for(const side of [-1,1])solid(.5,.8,.6,'#c9a13f',side*8.7,9.4,-3.4);
 {const g=new T.CylinderGeometry(1.25,1.25,2.3,18,1,true),map=canvasTexture(1024,512,c=>{c.fillStyle='#c8341f';c.fillRect(0,0,1024,512);c.fillStyle='rgba(60,8,4,.35)';for(let y=20;y<512;y+=34)c.fillRect(0,y,1024,5);c.fillStyle='#17100e';c.font='bold 190px serif';c.textAlign='center';c.textBaseline='middle';for(const x of [0,512,1024]){c.fillText('雷',x,150);c.fillText('門',x,365)}});
  const m=add(g,new T.MeshBasicMaterial({map,color:map?'#ffffff':'#c8341f',fog:false}),0,4.35,-3.4);animated.push({m,sway:true});for(const y of [3.1,5.6])add(new T.CylinderGeometry(1,1,.3,18),new T.MeshStandardMaterial({color:'#231a18'}),0,y,-3.4)}
 for(const side of [-1,1])for(const x of [2.6,4.6]){add(new T.CylinderGeometry(.34,.34,.85,10),new T.MeshBasicMaterial({color:'#ff8a4a'}),side*x,4.75,-2.1);solid(.4,.1,.4,'#231a18',side*x,5.22,-2.1)}
}
export function pagoda(kit,x,z){const {add,solid,glow,rand}=kit,tile='#4a4b50';
 let y=0,w=13;for(let k=0;k<5;k++){solid(w*.62,4.4,w*.62,'#8d3428',x,y+2.2,z);for(const s of [-1,1]){solid(.3,4.4,.3,'#c9a13f',x+w*.31,y+2.2,z+s*w*.2)}for(const q of [-1,0,1])glow(.08,1.5,1,rand()<.7?'#ffc983':'#5a3a2a',x+w*.31+.05,y+2.2,z+q*w*.18);
   const roof=hip(add,w*1.32,w*1.32,2.6,tile,x,y+4,z);if(k===4)roof.rotation.z=.13;y+=5.3;w*=.87}
  const spire=solid(.35,8,.35,'#c9a13f',x-.4,y+3.4,z);spire.rotation.z=.13;for(let k=0;k<5;k++)add(new T.CylinderGeometry(.75-k*.08,.75-k*.08,.14,10),new T.MeshStandardMaterial({color:'#c9a13f'}),x-.2-k*.12,y+1.6+k*.9,z);fire(kit,x+2.5,14.5,z+4.2,1.7)}

// Shinjuku: twin towers ablaze, a high-rise toppled over the street, neon arch.
function shinjuku(kit){
 const {solid,glow,rand,windowColor,pools,flicker,block}=kit;
 for(const [x,z,h] of [[-46,-30,50],[-49,-41,42]])burningTower(kit,x,z,h);
 // The toppled tower leans in over the rooftops from the right.
 const lean=.42,bx=52,bz=-26,H=44;const at=(u,v)=>[bx-Math.sin(lean)*u+Math.cos(lean)*v,Math.cos(lean)*u+Math.sin(lean)*v];
 {const [x,y]=at(H/2-3,0),m=solid(9,H,10,'#322a2c',x,y,bz);m.rotation.z=lean;
  for(let u=3;u<H-5;u+=2)for(let k=-3;k<=3;k++){if(rand()>.34)continue;const [wx,wy]=at(u,-4.54),g=glow(.07,1.1,.9,rand()<.3?'#ff7a2a':windowColor(),wx,wy,bz+k*1.3);g.rotation.z=lean}
  for(let k=0;k<7;k++){const [wx,wy]=at(H-3+rand()*1.5,-4+k*1.3),r=solid(.3,2+rand()*3,.3,'#4a3b38',wx,wy,bz-4+rand()*8);r.rotation.z=lean+(rand()-.5)*.8}
  const [fx,fy]=at(H-4,-2);fire(kit,fx,fy,bz,3.4);const [gx,gy]=at(24,-4);fire(kit,gx,gy,bz+3,1.9);smoke(kit,fx,fy+4,bz,4.5,.7)}
 // Neon arch over the only way in. Posts stand against the corner buildings.
 neonArch(kit);
 // Lane paint, torn asphalt and glowing fissures. All flat, so nothing blocks.
 for(let z=20;z>-7;z-=4)for(const x of [-9,9])solid(.22,.02,2.2,'#b9b0a2',x,.035,z);
 for(let i=0;i<14;i++)solid(1.2+rand()*3,.012,1+rand()*2,'#241f22',(rand()-.5)*56,.04,-6+rand()*26,rand()*3);
 for(let i=0;i<9;i++){let x=(rand()-.5)*50,z=-6+rand()*24,a=rand()*6;for(let k=0;k<5;k++){const l=.8+rand()*.9;glow(.09,.02,l,k%2?'#ff7a2a':'#ffb347',x+Math.sin(a)*l/2,.05,z+Math.cos(a)*l/2,a);x+=Math.sin(a)*l;z+=Math.cos(a)*l;a+=(rand()-.5)*1.5}}
 pools.push({x:0,z:-3,r:7,color:'#ff5a2a'},{x:-25,z:-4,r:11,color:'#ff7a2a'},{x:24,z:0,r:9,color:'#ff9a3d'},{x:-4,z:13,r:6,color:'#36d6d0'});
}

// Asakusa: lantern gate, five-storey pagoda, a tall broadcast tower in the ash.
function asakusa(kit){
 const {add,solid,glow,rand,pools,flicker,animated,block}=kit,red='#a8372b',tile='#4a4b50';
 thunderGate(kit);
 // Pagoda with a broken top storey.
 pagoda(kit,-46,-30);
 {const x=50,z=-52;for(let k=0;k<6;k++)add(new T.CylinderGeometry(2.5-k*.36,2.9-k*.36,11,10),new T.MeshStandardMaterial({color:k%2?'#747a84':'#666c76',roughness:.7}),x,5.5+k*11,z);for(const [y,r] of [[40,3.4],[54,2.6]]){add(new T.CylinderGeometry(r,r*.7,2.6,12),new T.MeshStandardMaterial({color:'#858b95'}),x,y,z);const ring=add(new T.CylinderGeometry(r+.08,r+.08,.4,12),new T.MeshBasicMaterial({color:'#e8563a',fog:false}),x,y+.5,z);flicker.push({m:ring,base:1,kind:'neon'})}solid(.4,12,.4,'#8a8f98',x,71,z)}
 // Stone approach, ash drifts, rows of lanterns on both sides of the square.
 for(let z=21;z>-11;z-=1.55)for(let k=-3;k<=3;k++){if(rand()<.07)continue;solid(1.36,.02,1.42,['#7c7a78','#868380','#72716f'][Math.floor(rand()*3)],k*1.45,.03,z)}
 for(let i=0;i<26;i++){const g=new T.CircleGeometry(.7+rand()*1.9,9);g.rotateX(-Math.PI/2);g.scale(1,1,.55+rand()*.4);const m=add(g,new T.MeshStandardMaterial({color:'#8f8d8a',roughness:1}),(rand()-.5)*60,.047+i*.0004,-7+rand()*28,rand()*3);m.name='ash'}
 for(const side of [-1,1])for(let row=0;row<2;row++)for(let i=0;i<9;i++){const x=side*(11+i*2.45),y=4.4+row*1.35;solid(.12,.12,.12,'#231a18',x,y+.44,-8.15);add(new T.CylinderGeometry(.33,.33,.75,9),new T.MeshBasicMaterial({color:(i+row)%4?'#f0683e':'#f5e0bb'}),x,y,-8.15)}
 pools.push({x:0,z:-6,r:8,color:'#ff6a3a'},{x:-20,z:-5,r:9,color:'#ff7a45'},{x:20,z:-5,r:9,color:'#ff7a45'});
}

export function dressDistrict(root,layout,index,roofs,block){
 const style=DISTRICT_STYLE[index];if(!style)return null;
 const rand=rng((layout.variant??0)^(0x5bd1e995+index*7919));const pick=list=>list[Math.floor(rand()*list.length)];
 const flicker=[];
 function add(geometry,material,x,y,z,ry=0){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.y=ry;root.add(m);return m}
 const solid=(w,h,d,color,x,y,z,ry=0)=>add(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.9}),x,y,z,ry);
 const glow=(w,h,d,color,x,y,z,ry=0,fog=true)=>add(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color,fog}),x,y,z,ry);
 const windowColor=()=>{let r=rand();for(const [c,p] of style.windows){if((r-=p)<=0)return c}return style.windows[0][0]};

 // 1. Skyline beyond the maze so no direction looks onto an empty plain.
 function tower(x,z,w,d,h,face){
  solid(w,h,d,pick(style.skyline),x,h/2,z);
  const along=face==='x'?d:w,normal=face==='x'?Math.sign(-x):Math.sign(-z),cols=Math.max(2,Math.floor(along/1.7)),floors=Math.floor((h-2)/2.3);
  for(let f=0;f<floors;f++)for(let k=0;k<cols;k++){if(rand()>.24)continue;const a=-along/2+.9+k*(along-1.8)/Math.max(1,cols-1),y=2+f*2.3;
   if(face==='x')glow(.06,1.05,.72,windowColor(),x+normal*(w/2+.03),y,z+a);else glow(.72,1.05,.06,windowColor(),x+a,y,z+normal*(d/2+.03))}
  if(h>26){glow(.35,.35,.35,'#ff3b3b',x,h+.3,z,0,false)}
  if(style.gables&&h<14)gable(add,w+1.2,d+1.2,2.2,'#393a40',x,h,z);
  if(rand()<style.billboards){const bw=Math.min(along*.8,7),c=pick(style.neon);if(face==='x'){glow(.12,bw*.45,bw,c,x+normal*(w/2+.1),h*.72,z)}else glow(bw,bw*.45,.12,c,x,h*.72,z+normal*(d/2+.1))}
 }
 const landmarks=style.landmarks,[lo,hi]=style.heights;
 for(const side of [-1,1])for(let z=34;z>-222;){const d=7+rand()*6,w=8+rand()*7,cz=z-d/2,nearSquare=cz>-24,h=nearSquare?Math.min(lo,9)+rand()*(index===1?14:6):lo+rand()*(hi-lo)+(index===0&&rand()<.15?10:0);z-=d+.6+rand()*1.4;
  if(landmarks.some(l=>l.side===side&&Math.abs(cz-l.z)<d/2+l.r))continue;tower(side*(37.5+w/2+rand()*3),cz,w,d,h,'x')}
 for(const [z0,dir] of [[33,1],[-212,-1]])for(let x=-40;x<40;){const w=7+rand()*7,d=8+rand()*6,h=lo+rand()*(hi-lo)*.9;tower(x+w/2,z0+dir*(d/2+rand()*2),w,d,h,'z');x+=w+.6+rand()*1.5}

 // 2. Landmarks, street markings and opening-square light, per district.
 const railZ=style.railZ??1e6,animated=[];
 const pools=[],free=[],kit={add,solid,glow,rand,pick,style,layout,roofs,flicker,animated,pools,windowColor,block,gable,free}; // `free`: meshes that place themselves
 [shibuya,shinjuku,asakusa,machida,adachi][index](kit);

 // 5a. Street-facing facades: shop fronts at street level, window bays above.
 const shopTex=shopAtlas(style),winTex=windowAtlas(style.panes,style.facade),shopParts=[],winParts=[];
 const weighted=w=>{let r=rand();for(let k=0;k<w.length;k++){if((r-=w[k])<=0)return k}return w.length-1};
 const tile=(parts,cols,variant,w,h,cx,cy,cz,ry,rows=1)=>{const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv,col=variant%cols,row=Math.floor(variant/cols);for(let v=0;v<uv.count;v++){uv.setX(v,(col+uv.getX(v))/cols);uv.setY(v,1-(row+1-uv.getY(v))/rows)}g.rotateY(ry);g.translate(cx,cy,cz);parts.push(g)};
 if(shopTex&&winTex)for(const [i,o] of layout.walls.entries()){
  if(Math.abs(o.x)>35.5)continue;const h=roofs[i]??5,skin=.03+i*.0008,inside=(x,z)=>layout.walls.some(q=>q!==o&&Math.abs(x-q.x)<q.w/2-.05&&Math.abs(z-q.z)<q.d/2-.05&&(roofs[layout.walls.indexOf(q)]??5)>=h);
  for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const len=nx?o.d:o.w,fx=o.x+nx*(o.w/2+skin),fz=o.z+nz*(o.d/2+skin),ry=nx?nx*Math.PI/2:(nz>0?0:Math.PI),count=Math.max(1,Math.round(len/3.6)),seg=len/count;
   for(let k=0;k<count;k++){const a=-len/2+seg*(k+.5),cx=fx+(nx?0:a),cz=fz+(nx?a:0),e=seg/2;
    if([-e,0,e].every(q=>inside(cx+(nx?nx*.12:q),cz+(nx?q:nz*.12))))continue;
    tile(shopParts,4,weighted(style.shopWeights),seg,2.55,cx,1.275,cz,ry,2);
    for(let y=2.55;y+1.6<=h-.25;y+=3)tile(winParts,4,Math.floor(rand()*4),seg,Math.min(3,h-.25-y),cx,y+Math.min(3,h-.25-y)/2,cz,ry)}
  }
 }
 if(shopParts.length){add(mergeGeometries(shopParts),new T.MeshBasicMaterial({map:shopTex,color:'#cbc4cf'}),0,0,0).name='district-shopfronts';for(const g of shopParts)g.dispose()}else shopTex?.dispose();

 // 5. Rooftop clutter, upper floors and blade signs on the maze buildings.
 const atlas=signAtlas(style.signs,style.neon),signParts=[],up=style.upper;
 for(const [i,o] of layout.walls.entries()){
  const h=roofs[i]??5,horizontal=o.w>o.d,span=horizontal?o.w:o.d,thick=horizontal?o.d:o.w;if(Math.abs(o.x)>35.5)continue;
  const nearRail=Math.abs(o.z-railZ)<o.d/2+3;
  const clear=o.roofHeight!=null; // The boss lands on these roofs; keep them empty.
  if(style.gables){gable(add,o.w+1.1,o.d+1.1,1.5+Math.min(1.3,thick*.14),style.tile?style.tile[i%2]:i%2?'#46474d':'#3e3f46',o.x,h+.05,o.z);solid(horizontal?span+1.2:.3,.22,horizontal?.3:span+1.2,'#33343a',o.x,h+1.6+Math.min(1.3,thick*.14),o.z)}
  if(up&&i%up.every===0&&!nearRail&&!clear&&span>8){const extra=up.min+rand()*(up.max-up.min),uw=(horizontal?span:thick)*.55,ud=(horizontal?thick:span)*.55;solid(uw,extra,ud,pick(style.walls),o.x,h+extra/2,o.z);
   if(up.windows&&winTex){for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){const len=nx?ud:uw,count=Math.max(1,Math.round(len/3.4)),seg=len/count;for(let q=0;q<count;q++)for(let y=0;y+2.4<=extra;y+=2.9){const a=-len/2+seg*(q+.5);tile(winParts,4,Math.floor(rand()*4),seg,Math.min(2.9,extra-y),o.x+(nx?nx*(uw/2+.03):a),h+y+Math.min(2.9,extra-y)/2,o.z+(nz?nz*(ud/2+.03):a),nx?nx*Math.PI/2:(nz>0?0:Math.PI))}}
    if(i%6===0)fire(kit,o.x+(rand()-.5)*uw*.5,h+extra,o.z+(rand()-.5)*ud*.5,1.5+rand())}
   else for(let k=0;k<3;k++)if(rand()<.55){const y=h+1+k*1.6;if(y>h+extra-.6)break;if(horizontal)glow(uw*.7,.45,.05,windowColor(),o.x,y,o.z+(rand()<.5?-1:1)*(ud/2+.03));else glow(.05,.45,ud*.7,windowColor(),o.x+(rand()<.5?-1:1)*(uw/2+.03),y,o.z)}}
  if(!style.gables&&!clear)for(let k=0;k<2;k++){const ax=o.x+(rand()-.5)*(o.w-1.6),az=o.z+(rand()-.5)*(o.d-1.6);solid(.95,.62,.7,'#5f6472',ax,h+.38,az)}
  if(!style.gables&&!clear&&i%4===1){const tx=o.x+(rand()-.5)*(o.w-2.5),tz=o.z+(rand()-.5)*(o.d-2.5);add(new T.CylinderGeometry(.75,.75,1.5,10),new T.MeshStandardMaterial({color:'#7a7f88',roughness:.8}),tx,h+1.35,tz);solid(1.5,.6,1.5,'#4c505a',tx,h+.3,tz)}
  if(!style.gables&&!clear&&i%5===2&&!nearRail){const c=pick(style.neon),bw=Math.min(span*.6,5),ry=horizontal?0:Math.PI/2;for(const s of [-1,1])solid(.14,1.6,.14,'#4a4754',o.x+(horizontal?s*bw*.4:0),h+.8,o.z+(horizontal?0:s*bw*.4));const panel=glow(bw,2,.14,c,o.x,h+2.4,o.z,ry);if(i%10===2)flicker.push({m:panel,base:1,kind:'neon'})}
  if(!clear&&!style.gables&&i%6===3){solid(.12,4,.12,'#6b6f7b',o.x+(rand()-.5)*(o.w-1),h+2,o.z+(rand()-.5)*(o.d-1));}
  // Neon awning strip just above head height on corridor faces.
  for(const side of [-1,1]){
   const fx=horizontal?0:side*(thick/2+.12),fz=horizontal?side*(thick/2+.12):0;
   if(style.lanterns){if((i+side)%2===0){const n=Math.floor(span/2.3);for(let q=0;q<n;q++){const a=(q-(n-1)/2)*2.3,lx=o.x+(horizontal?a:fx*1+side*.28),lz=o.z+(horizontal?fz+side*.28:a);add(new T.CylinderGeometry(.17,.17,.42,7),new T.MeshBasicMaterial({color:q%4===3?'#f5e0bb':'#f0683e'}),lx,2.98,lz);solid(.07,.1,.07,'#231a18',lx,3.24,lz)}}}
   else if((i+side)%3===0)glow(horizontal?span*.62:.05,.09,horizontal?.05:span*.62,pick(style.neon),o.x+fx,3.05,o.z+fz);
   // Blade signs at building corners, sticking out into the street.
   if(atlas&&(i+(side>0?1:0))%2===0){
    const slot=Math.floor(rand()*style.signs.length),color=style.neon[slot%style.neon.length],end=(rand()<.5?-1:1)*(span/2-1),out=.66;
    const px=o.x+(horizontal?end:side*(thick/2+out)),pz=o.z+(horizontal?side*(thick/2+out):end),cy=Math.max(4.15,Math.min(h-.7,4.4)),ry=horizontal?Math.PI/2:0;
    solid(horizontal?.1:1.12,3.2,horizontal?1.12:.1,'#17121f',px,cy,pz);
    for(const flip of [-1,1]){const g=new T.PlaneGeometry(1.02,3.05),uv=g.attributes.uv;for(let v=0;v<uv.count;v++){uv.setX(v,(slot+uv.getX(v))/8)}
     g.rotateY(ry+(flip>0?0:Math.PI));g.translate(px+(horizontal?flip*.06:0),cy,pz+(horizontal?0:flip*.06));signParts.push(g)}
    pools.push({x:o.x+(horizontal?end:side*(thick/2+1.2)),z:o.z+(horizontal?side*(thick/2+1.2):end),r:2.1,color});
   }
  }
 }
 if(signParts.length){const signs=add(mergeGeometries(signParts),new T.MeshBasicMaterial({map:atlas,color:'#ffffff'}),0,0,0);signs.name='district-signs';for(const g of signParts)g.dispose()}else atlas?.dispose();

 if(winParts.length){add(mergeGeometries(winParts),new T.MeshBasicMaterial({map:winTex,color:'#b9b4c8'}),0,0,0).name='district-windows';for(const g of winParts)g.dispose()}else winTex?.dispose();

 // 6. Coloured light pools on the street under the signs and screens.
 const discs=pools.map(p=>{const g=new T.CircleGeometry(p.r,20);g.rotateX(-Math.PI/2);g.translate(p.x,.05,p.z);const col=new T.Color(p.color),n=g.attributes.position.count,arr=new Float32Array(n*3);for(let v=0;v<n;v++)col.toArray(arr,v*3);g.setAttribute('color',new T.BufferAttribute(arr,3));return g});
 if(discs.length){const m=add(mergeGeometries(discs),new T.MeshBasicMaterial({map:poolTexture(),vertexColors:true,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false}),0,0,0);m.name='district-light-pools';m.renderOrder=1;for(const g of discs)g.dispose()}

 // 7. Overhead power lines strung between neighbouring rooftops.
 const anchors=[];for(const [i,o] of layout.walls.entries()){if(Math.abs(o.x)>35.5)continue;const h=(roofs[i]??5)+.15;for(const sx of [-1,1])for(const sz of [-1,1])anchors.push({x:o.x+sx*(o.w/2-.2),z:o.z+sz*(o.d/2-.2),y:h,wall:i})}
 const points=[],seen=new Set();
 for(const [a,p] of anchors.entries()){if(rand()>.5)continue;let best=-1,bd=1e9;for(const [b,q] of anchors.entries()){if(q.wall===p.wall)continue;const d=Math.hypot(p.x-q.x,p.z-q.z);if(d>4.5&&d<13&&d<bd&&Math.abs(q.z-railZ)>3&&Math.abs(p.z-railZ)>3){bd=d;best=b}}
  if(best<0)continue;const key=[a,best].sort((x,y)=>x-y).join(':');if(seen.has(key))continue;seen.add(key);const q=anchors[best];
  for(let wire=0;wire<3;wire++){const off=wire*.28,sag=.35+bd*.05;let prev=null;for(let s=0;s<=8;s++){const t=s/8,pt=new T.Vector3(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t-off-Math.sin(Math.PI*t)*sag,p.z+(q.z-p.z)*t);if(prev)points.push(prev,pt);prev=pt}}}
 if(points.length){const wires=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:'#15131b'}));wires.name='district-wires';root.add(wires)}

 // 8. Drifting embers or falling ash across the whole district.
 let drift=null,base=null;if(style.drift){const {count}=style.drift,pos=new Float32Array(count*3);for(let i=0;i<count;i++){pos[i*3]=(rand()-.5)*70;pos[i*3+1]=rand()*11;pos[i*3+2]=23-rand()*(i%3?110:225)}
  base=pos.slice();drift=driftMesh(style.drift,pos);drift.name='district-drift';drift.frustumCulled=false;root.add(drift)}

 return{
  exclude:[...[...flicker,...animated].map(f=>f.m),...free],
  update(t){
   for(const f of animated){if(f.sway)f.m.rotation.z=Math.sin(t*.8)*.03;else f.m.scale.y=.9+Math.sin(t*7+f.phase)*.1+Math.sin(t*12.7+f.phase*2)*.06}
   if(drift)driftMove(style.drift,base,drift.geometry.attributes.position,t);
   for(const [k,f] of flicker.entries()){const n=Math.sin(t*(f.kind==='screen'?23:9)+k*1.7),out=f.kind==='screen'?(Math.sin(t*.9+k)>.96?.25:1):(Math.sin(t*1.3+k*2)>.93?.15:1);(f.color??=f.m.material.color.clone(),f.m.material.color.copy(f.color).multiplyScalar(f.base*out*(.9+.1*n)))}
  }
 };
}
