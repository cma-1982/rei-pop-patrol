import * as T from './vendor/three.module.js';

// Districts four and five: Machida in the rain, and Adachi just before sunrise.
// Styles and landmarks only; district-dressing.js and vehicle-city.js place them, and pass in their tools.
export const SUBURB_STYLE={
 3:{
  // A station town under heavy rain: teal dark, wet asphalt, arcades and bus stops.
  ground:['#3c5057','#2f4148'],apron:'#22353b',light:['#b4dde0','#2c4043','#bfe2dc'],
  fog:'#1d353c',fogNear:20,fogFar:100,
  walls:['#435054','#4d5a57','#3b4a51','#565850'],
  skyline:['#24353b','#2b3e42','#203038','#304141'],heights:[9,20],
  windows:[['#b9f2e6',.34],['#ffd89a',.3],['#7fd0e8',.2],['#f2f6e0',.16]],
  neon:['#4fe0c4','#ffd24a','#ff7a6a','#8fd0ff','#d6f0a0'],billboards:.16,
  signs:['仲見世','古着','レコード','ゲーム','カラオケ','喫茶','眼鏡','ラーメン'],
  panes:[null,'#b9f2e6',null,null,'#ffd89a',null,'#7fd0e8',null],facade:'#2d3b3f',
  shops:[['#d8cfa0','#5a5030','古着 / USED','#3f7f6a'],['#9cc7c9','#30525e','レコード','#2f6f8a'],['#d9a27a','#6b3424','ラーメン','#b0553a']],
  shopWeights:[.18,.18,.12,.1,.1,.16,.08,.08],upper:{every:3,min:2.5,max:6},
  landmarks:[{side:-1,z:-30,r:12},{side:1,z:-26,r:8}],railZ:-39,drift:{color:'#a9d6dc',count:900,size:.06,rise:-13,streak:.55}
 },
 4:{
  // Low houses, chimneys and an iron bridge. The sky is the first light of the whole game.
  ground:['#6f6266','#5b5157'],apron:'#54474f',light:['#ffdcd2','#57454e','#ffc9a0'],
  fog:'#93656a',fogNear:28,fogFar:135,
  walls:['#66524e','#745e54','#585157','#7d6255'],
  skyline:['#5a4852','#644f56','#52434f','#6d5558'],heights:[5,10],
  windows:[['#ffd9a0',.5],['#ffc27a',.3],['#fff0d0',.2]],
  neon:['#ff8a5c','#ffd36a','#7fd8d0','#ff6f7d','#fff0cf'],billboards:0,
  signs:['銭湯','町工場','もんじゃ','駄菓子','たい焼','酒屋','床屋','足立'],
  panes:[null,'#ffd9a0',null,null,'#ffc27a',null,null,'#ffe6b8'],facade:'#47373d',
  shops:[['#e2b878','#7a4526','酒屋','#3f5f7a'],['#e6c6a4','#74503f','駄菓子','#b8573c'],['#bcd6ce','#4a5a58','銭湯  ゆ','#2f5f8f']],
  shopWeights:[.16,.16,.15,.14,.14,.14,.05,.06],wood:true,gables:true,tile:['#57484e','#664f4c'],
  landmarks:[{side:-1,z:-34,r:17},{side:1,z:-30,r:9}],railZ:-39,drift:{color:'#ffd3d8',count:460,size:.1,rise:-.5}
 }
};

function picture(w,h,draw){try{if(typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');if(!c?.fillRect||!c.beginPath||!c.arc)return null;draw(c);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}catch{return null}}
// The same tools, measured from a building's own centre and turned with it.
function local(kit,x,z,ry){const c=Math.cos(ry),s=Math.sin(ry),X=(a,b)=>x+c*a+s*b,Z=(a,b)=>z-s*a+c*b;
 return{...kit,solid:(w,h,d,color,a,y,b,r=0)=>kit.solid(w,h,d,color,X(a,b),y,Z(a,b),r+ry),glow:(w,h,d,color,a,y,b,r=0,fog=true)=>kit.glow(w,h,d,color,X(a,b),y,Z(a,b),r+ry,fog),add:(g,m,a,y,b,r=0)=>kit.add(g,m,X(a,b),y,Z(a,b),r+ry)}}
const basic=o=>new T.MeshBasicMaterial(o),matte=color=>new T.MeshStandardMaterial({color,roughness:.85});
function text(c,words,x,y,size,color,family='sans-serif'){c.fillStyle=color;c.font=`bold ${size}px ${family}`;c.textAlign='center';c.textBaseline='middle';c.fillText(words,x,y)}

// --- Machida -------------------------------------------------------------------------------------------
// Station building with a clock that stopped at midnight.
export function station(kit,x,z,ry){const {solid,glow,add,rand,flicker}=local(kit,x,z,ry);
 solid(24,13,11,'#47565a',0,6.5,-5);solid(25,.8,12,'#2f3d41',0,13.3,-5);solid(9,19,9,'#55666a',0,9.5,-3.5);solid(9.8,.7,9.8,'#2f3d41',0,19.3,-3.5);
 for(let f=0;f<3;f++)for(const side of [-1,1])for(let k=0;k<4;k++)glow(1.25,1.7,.08,rand()<.55?(rand()<.5?'#b9f2e6':'#ffd89a'):'#1c2b30',side*(5.6+k*1.75),4.2+f*3,.55);
 const face=picture(256,256,c=>{c.fillStyle='#1d282b';c.fillRect(0,0,256,256);c.fillStyle='#f4f7e4';c.beginPath();c.arc(128,128,118,0,7);c.fill();c.strokeStyle='#26343a';c.lineWidth=9;for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.moveTo(128+Math.sin(a)*94,128-Math.cos(a)*94);c.lineTo(128+Math.sin(a)*110,128-Math.cos(a)*110);c.stroke()}c.lineWidth=13;c.beginPath();c.moveTo(128,140);c.lineTo(122,66);c.stroke();c.lineWidth=8;c.beginPath();c.moveTo(128,146);c.lineTo(136,34);c.stroke()});
 add(new T.CircleGeometry(3.1,32),basic({map:face,color:face?'#ffffff':'#f4f7e4',fog:false}),0,14.6,1.1);add(new T.TorusGeometry(3.2,.24,8,32),matte('#26343a'),0,14.6,1.1);
 const name=picture(1024,160,c=>{c.fillStyle='#f4f7f4';c.fillRect(0,0,1024,160);c.fillStyle='#2f8f86';c.fillRect(0,128,1024,18);text(c,'町　田',512,64,104,'#1c2b30')});
 const board=add(new T.PlaneGeometry(10.4,1.62),basic({map:name,color:name?'#ffffff':'#f4f7f4',fog:false}),0,10,1.15);flicker.push({m:board,base:1,kind:'neon'});
 solid(20,.35,4.6,'#3b4a4e',0,3.4,2.6);for(const a of [-9,-3,3,9])solid(.35,3.4,.35,'#2b373b',a,1.7,4.4);glow(20,.12,.1,'#4fe0c4',0,3.3,4.9);
}
// A round shopping tower with lit rings.
function roundTower({add,glow,solid,flicker},x,z){add(new T.CylinderGeometry(6.2,6.2,21,20),matte('#4d5c62'),x,10.5,z);for(let k=0;k<5;k++){const m=add(new T.CylinderGeometry(6.28,6.28,.5,20,1,true),basic({color:['#4fe0c4','#ffd24a'][k%2]}),x,4+k*3.8,z);if(k===2)flicker.push({m,base:1,kind:'neon'})}solid(2,4.5,2,'#3b474c',x,23,z);glow(.4,.4,.4,'#ff4b4b',x,25.5,z,0,false)}
// The town's old quarrel, settled with a spray can.
export function townArch(kit){const {solid,glow,add,block,flicker}=kit;
 for(const side of [-1,1]){block(.7,6.2,.7,'#2c5a57',side*6.3,-3.9);glow(.12,5.2,.12,'#4fe0c4',side*5.88,3.1,-3.5)}
 solid(14.4,2.5,.6,'#1e3b3d',0,6.9,-3.9);glow(14.6,.14,.7,'#4fe0c4',0,8.2,-3.9,0,false);glow(14.6,.14,.7,'#ffd24a',0,5.6,-3.9,0,false);
 const face=picture(1536,256,c=>{c.fillStyle='#f2efe2';c.fillRect(0,0,1536,256);c.fillStyle='#2f8f86';c.fillRect(0,0,1536,20);c.fillRect(0,236,1536,20);
  text(c,'東京都',360,176,104,'#22343a');text(c,'町田市',1120,136,180,'#22343a');
  c.strokeStyle='#d8342c';c.lineCap='round';c.lineWidth=20;c.beginPath();c.lineWidth=15;c.moveTo(170,196);c.lineTo(560,160);c.moveTo(182,170);c.lineTo(548,196);c.stroke();
  c.save();c.translate(388,76);c.rotate(-.045);text(c,'神奈川県',0,0,118,'#d8342c','cursive, sans-serif');c.restore();c.fillStyle='#d8342c';for(const [x,h] of [[640,70],[700,96],[668,48]])c.fillRect(x,84,6,h)});
 flicker.push({m:add(new T.PlaneGeometry(12.6,2.1),basic({map:face,color:face?'#ffffff':'#f2efe2',fog:false}),0,6.9,-3.57),base:1,kind:'neon'});
 const back=picture(1024,170,c=>{c.fillStyle='#1e3b3d';c.fillRect(0,0,1024,170);text(c,'またのお越しを　/　SEE YOU',512,88,66,'#f2efe2')});add(new T.PlaneGeometry(12.6,2.1),basic({map:back,color:back?'#ffffff':'#1e3b3d',fog:false}),0,6.9,-4.23,Math.PI);
}
export function bus({solid,glow},x,z,ry,tint='#2f8f86'){const q=local({solid,glow,add(){}},x,z,ry);
 q.solid(2.5,2.3,8.6,tint,0,1.65,0);q.solid(2.54,.5,8.64,'#efe9d6',0,1.35,0);q.solid(2.3,.25,8.2,'#dfe5de',0,2.9,0);
 for(const side of [-1,1]){for(let k=0;k<5;k++)q.solid(.06,.85,1.3,k%3===1?'#0f1a1e':'#22343b',side*1.27,2.15,-3.1+k*1.55);for(const a of [-2.7,2.6])q.solid(.3,.95,.95,'#14191c',side*1.15,.5,a)}
 q.solid(2.2,1,.06,'#16262c',0,2.1,4.33);q.glow(1.5,.3,.05,'#ffb03a',0,2.72,4.35);for(const side of [-1,1])q.glow(.34,.24,.05,'#fff2c0',side*.85,.95,4.33);q.solid(2.5,.25,.3,'#4a5258',0,.62,4.35)}
// Covered walkway on stilts. `posts` are [x, height it stands on].
export function skyDeck({solid,glow,rand},z,posts,length=120,y=8.6){
 solid(length,.6,5.2,'#56666a',0,y,z);for(const e of [-2.5,2.5]){solid(length,.95,.12,'#7e9496',0,y+.8,z+e);glow(length,.09,.06,'#4fe0c4',0,y-.2,z+e*1.06)}
 for(const [x,base] of posts)solid(1.2,y-base,1.2,'#414f53',x,base+(y-base)/2,z);
 for(let x=-length/2+6;x<length/2;x+=9){solid(.16,2.7,.16,'#9fb3b3',x,y+1.6,z);solid(8.2,.14,3.4,'#8fb4b4',x+1,y+3,z);if(rand()<.6)glow(1.5,.08,.5,'#e8fff2',x+1,y+2.86,z);if(rand()<.35)solid(1.8,.6,.8,'#3d6b4a',x+3.5,y+.6,z-1.6)}
}
export function machida(kit){const {solid,glow,add,rand,style,layout,roofs,pools,block}=kit;
 station(kit,-46,-29,Math.atan2(46,50));roundTower(kit,46,-26);townArch(kit);
 const posts=[-41,41,-55,55].map(x=>[x,0]);for(const [i,o] of layout.walls.entries()){const top=roofs[i]??5;if(Math.abs(o.z-style.railZ)<=o.d/2-.2&&Math.abs(o.x)<=35&&top<8)posts.push([o.x,top])}skyDeck(kit,style.railZ,posts);
 // Two stranded buses are real cover, parked along the edges of the square.
 for(const [x,z,tint] of [[-25,7,'#2f8f86'],[25,10,'#b5524a']]){block(2.5,2.8,8.6,tint,x,z);bus(kit,x,z,x<0?.0:Math.PI,tint)}
 for(let z=19;z>-7;z-=3.2)for(const x of [-19,19])solid(.2,.02,1.9,'#d9d2b0',x,.035,z);
 for(let k=0;k<26;k++)solid(.62,.03,.62,'#d8b23e',-15+k*1.2,.03,-7.4); // tactile paving along the platform side
 for(let i=0;i<22;i++){const r=.7+rand()*1.5,g=new T.CircleGeometry(r,24);g.rotateX(-Math.PI/2);g.scale(1,1,.5+rand()*.4);add(g,basic({color:['#35535a','#304c53','#3b5b62'][i%3]}),(rand()-.5)*58,.046+i*.0004,-7+rand()*28,rand()*3).name='puddle'}
 for(const x of [-21.5,21.5]){solid(.14,2.7,.14,'#8fa4a6',x,1.35,2);add(new T.CylinderGeometry(.5,.5,.1,18).rotateX(Math.PI/2),basic({color:'#ff7a6a'}),x,2.9,2);glow(.9,.7,.08,'#e8f5e4',x,2,2)}
 pools.push({x:0,z:-4,r:7,color:'#4fe0c4'},{x:-25,z:12.5,r:5,color:'#ffd89a'},{x:25,z:5,r:5,color:'#ffd89a'},{x:-20,z:-6,r:8,color:'#4fe0c4'},{x:20,z:-6,r:8,color:'#ff7a6a'});
}

// --- Adachi ---------------------------------------------------------------------------------------------
// A sky that always surrounds the viewer: rose at the horizon, the last of the night above, and the sun about to rise.
export function dawnSky(add){
 const g=new T.SphereGeometry(70,24,16),p=g.attributes.position,colors=new Float32Array(p.count*3),c=new T.Color(),low=new T.Color('#93656a'),glow=new T.Color('#ffb98a'),mid=new T.Color('#8a6a92'),top=new T.Color('#2f355f');
 for(let i=0;i<p.count;i++){const y=p.getY(i)/70,toward=Math.max(0,-p.getZ(i)/70);c.copy(low);if(y>0){c.lerp(mid,Math.min(1,y*2.1));if(y>.32)c.lerp(top,Math.min(1,(y-.32)*1.9))}c.lerp(glow,.75*toward*toward*Math.max(0,1-Math.abs(y-.06)*3.2));c.toArray(colors,i*3)}
 g.setAttribute('color',new T.BufferAttribute(colors,3));
 const follow=(m,order)=>{m.renderOrder=order;m.frustumCulled=false;m.onBeforeRender=(r,s,camera)=>{const e=camera.matrixWorld.elements;m.matrixWorld.makeTranslation(e[12],e[13],e[14])};return m};
 const options={fog:false,depthWrite:false};
 const sky=follow(add(g,basic({...options,vertexColors:true,side:T.BackSide}),0,0,0),-3);sky.name='district-sky';
 const disc=(r,color,opacity,order)=>{const d=new T.CircleGeometry(r,28);d.translate(13,9.5,-64);return follow(add(d,basic({...options,color,transparent:opacity<1,opacity}),0,0,0),order)};
 // Opaque and drawn before the city, so that houses always stand in front.
 return[sky,disc(6.2,'#f2a582',1,-2.6),disc(4.9,'#ffc79a',1,-2.4),disc(3.7,'#fff3d6',1,-2.2)];
}
// The "ghost chimneys" of Senju: four of them, though from some streets they look like three, or one.
export function ghostChimneys(kit,x,z,h=40){const {add,solid,glow,flicker}=kit;
 solid(21,8,13,'#5d4a50',x,4,z);solid(21.6,.6,13.6,'#463a42',x,8.2,z);for(let k=0;k<6;k++)glow(.1,2.2,1.3,k%3?'#ffc27a':'#6b5358',x+10.56,4.4,z-5+k*2);for(let k=0;k<8;k++)glow(1.5,2.2,.1,k%3?'#ffc27a':'#6b5358',x-8+k*2.3,4.4,z+6.56);
 for(const [i,[a,b]] of [[-7,-1],[-1.5,3.4],[1.5,-3.4],[7,1]].entries()){const H=h-(i%2)*1.5;add(new T.CylinderGeometry(1.05,1.75,H,14),matte('#8a767a'),x+a,H/2+4,z+b);for(const q of [.5,.72,.92])add(new T.CylinderGeometry(1.5-q*.35,1.53-q*.35,.9,14),matte('#a8594c'),x+a,4+H*q,z+b);const tip=add(new T.CylinderGeometry(1.14,1.14,.35,14),basic({color:'#ffb070',fog:false}),x+a,H+4,z+b);if(i===1)flicker.push({m:tip,base:1,kind:'neon'});
  const puffs=[];for(let k=0;k<5;k++){const puff=add(new T.SphereGeometry(1.1+k*.55,8,6),basic({color:'#e9b9a8',transparent:true,opacity:.3-k*.04,depthWrite:false}),x+a+k*1.9,H+5.5+k*1.5,z+b);puff.name='district-smoke';puffs.push(puff)}}
}
// An iron arch bridge, seen from below as the road passes under it.
export function ironBridge({solid,add},z,posts,length=120,y=9){const rust='#8d4f45',dark='#5f3c3c';
 solid(length,.7,4.2,dark,0,y,z);for(const e of [-2,2])solid(length,.5,.2,rust,0,y+.6,z+e);for(const [x,base] of posts)solid(1.3,y-base,1.6,'#6f6268',x,base+(y-base)/2,z);
 const span=30,rise=7;for(let at=-length/2+span/2;at<length/2;at+=span)for(const e of [-2,2]){let prev=null;for(let k=0;k<=12;k++){const u=k/12,a=at+(u-.5)*span,b=y+.6+Math.sin(Math.PI*u)*rise;if(prev){const [pa,pb]=prev,l=Math.hypot(a-pa,b-pb),m=solid(l+.15,.55,.34,rust,(a+pa)/2,(b+pb)/2,z+e);m.rotation.z=Math.atan2(b-pb,a-pa)}prev=[a,b];if(k%2===0&&k>0&&k<12)solid(.16,b-y-.5,.16,rust,a,(b+y+.5)/2,z+e)}}
 for(let at=-length/2+span/2;at<length/2;at+=span)for(const u of [-.3,0,.3])solid(.2,.2,4,rust,at+u*span,y+.6+Math.sin(Math.PI*(u+.5))*rise,z);
}
export function welcomeGate(kit){const {solid,glow,add,block,flicker}=kit;
 for(const side of [-1,1]){block(.75,6.2,.75,'#6b4038',side*6.3,-3.9);solid(1,.4,1,'#8f8288',side*6.3,.2,-3.9);for(const y of [3.1,4.4]){add(new T.CylinderGeometry(.42,.42,.95,12),basic({color:'#ffe0a8'}),side*5.55,y,-3.4);solid(.5,.1,.5,'#3a2a2a',side*5.55,y+.52,-3.4)}}
 solid(14.6,2.3,.6,'#5a342f',0,6.9,-3.9);solid(15.4,.35,1.5,'#4a3b40',0,8.2,-3.9);
 const board=(words,color,bg,z,ry)=>{const map=picture(1536,240,c=>{c.fillStyle=bg;c.fillRect(0,0,1536,240);text(c,words,768,126,Math.min(170,1400/[...words].length),color,'serif')});return add(new T.PlaneGeometry(12.6,1.97),basic({map,color:map?'#ffffff':bg,fog:false}),0,6.9,z,ry)};
 flicker.push({m:board('おかえりなさい　足立区','#fff3d6','#a8453a',-3.57,0),base:1,kind:'lamp'});board('いってらっしゃい','#a8453a','#f6e6c8',-4.23,Math.PI);
 for(let i=0;i<13;i++)add(new T.SphereGeometry(.15,8,6),basic({color:'#ffe9b8',fog:false}),-6.6+i*1.1,5.55,-3.6);
}
function bathhouse({solid,add,glow},x,z,gable){solid(17,7,14,'#7a5f54',x,3.5,z);gable(add,16,19,4.6,'#57484e',x,7,z);solid(5,3.2,7,'#6b4f46',x-9.6,1.6,z);gable(add,6.4,8.6,2,'#57484e',x-9.6,3.2,z);add(new T.CylinderGeometry(.9,1.15,24,12),matte('#8a767a'),x+5,12,z-5);glow(.1,1.3,4.4,'#2f5f8f',x-12.15,2.1,z);for(const s of [-1,1])glow(.1,1.6,1.4,'#ffd9a0',x-8.56,4.9,z+s*3.4)}
export function adachi(kit){const {solid,add,rand,style,layout,roofs,pools,gable}=kit;
 kit.free.push(...dawnSky(add));ghostChimneys(kit,-50,-34);bathhouse(kit,49,-30,gable);welcomeGate(kit);
 const posts=[-41,41,-55,55].map(x=>[x,0]);for(const [i,o] of layout.walls.entries()){const top=roofs[i]??5;if(Math.abs(o.z-style.railZ)<=o.d/2-.2&&Math.abs(o.x)<=35&&top<8)posts.push([o.x,top])}ironBridge(kit,style.railZ,posts);
 // The square: worn paving, a hopscotch someone drew, and petals that nobody has swept.
 for(let z=21;z>-10;z-=2.1)for(let k=-2;k<=2;k++){if(rand()<.1)continue;solid(1.9,.02,1.95,['#857a7c','#7a6f72','#90837f'][Math.floor(rand()*3)],k*2.05,.03,z)}
 for(const [a,b] of [[0,0],[-.5,1],[.5,1],[0,2],[-.5,3],[.5,3],[0,4]]){const x=-12+a*1.1,z=12-b*1.1;for(const [w,d,dx,dz] of [[1,.07,0,-.5],[1,.07,0,.5],[.07,1,-.5,0],[.07,1,.5,0]])solid(w,.02,d,'#f3e9dc',x+dx,.04,z+dz)}
 for(let i=0;i<70;i++){const g=new T.CircleGeometry(.12+rand()*.5,7);g.rotateX(-Math.PI/2);g.scale(1,1,.5+rand()*.4);add(g,matte('#e9b3ba'),(rand()-.5)*60,.05+i*.0004,-7+rand()*28,rand()*3).name='petals'}
 // Cherry trees of the old river bank, outside the walls of the square.
 for(const [x,z] of [[-37.5,14],[-37.5,2],[37.5,16],[37.5,3]]){solid(.7,4.6,.7,'#4b3638',x,2.3,z);for(let k=0;k<7;k++)add(new T.IcosahedronGeometry(1.5+rand()*.8,1),matte(k%2?'#f0b6c0':'#f9d3d6'),x+(rand()-.5)*4.4,5+rand()*2.4,z+(rand()-.5)*4.4)}
 pools.push({x:0,z:-3,r:7,color:'#ffb070'},{x:-22,z:-5,r:9,color:'#ff9a78'},{x:22,z:-5,r:9,color:'#ffd36a'});
}
