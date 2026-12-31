import * as T from './vendor/three.module.js';

function shape(parent,geometry,color,x,y,z,glow=false){
 const material=glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.8,flatShading:true});
 const mesh=new T.Mesh(geometry,material);
 mesh.position.set(x,y,z);mesh.castShadow=!glow;mesh.userData.ownMaterial=true;
 parent.add(mesh);
 return mesh;
}
function shell(parent,sizes,color,x,y,z,glow=false){
 const mesh=shape(parent,new T.SphereGeometry(1,10,7),color,x,y,z,glow);
 mesh.scale.set(...sizes);
 return mesh;
}
function block(parent,w,h,d,color,x,y,z,glow=false){
 return shape(parent,new T.BoxGeometry(w,h,d),color,x,y,z,glow);
}
function bar(parent,a,b,width,color,depth=width,glow=false){
 const start=new T.Vector3(...a),delta=new T.Vector3(...b).sub(start);
 const center=start.addScaledVector(delta,.5);
 const mesh=shape(parent,new T.BoxGeometry(width,delta.length(),depth),color,center.x,center.y,center.z,glow);
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 return mesh;
}
function taper(parent,a,b,width,depth,color,glow=false){
 const delta=new T.Vector3(...b).sub(new T.Vector3(...a));
 const center=new T.Vector3(...a).addScaledVector(delta,.5);
 const mesh=shape(parent,new T.ConeGeometry(width,delta.length(),4),color,center.x,center.y,center.z,glow);
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 mesh.scale.z=depth/width;
 return mesh;
}
function joint(parent,x,y,z,name){
 const group=new T.Group();
 group.name=name;group.position.set(x,y,z);parent.add(group);
 return group;
}

// Shinjuku: charred chitin with fire showing between the plates.
function buildSpider(g,head,arms,legs,boss){
 const char=boss?'#2b2228':'#33272a',plate=boss?'#4a3a40':'#574340',edge='#7b5f55',bone='#d3c5ab',fire='#ff7a2a',hot='#ffb950';
 const belly=[.45,.38,.56],by=.64,bz=.42;
 shell(g,belly,char,0,by,bz);
 // Glowing seams are thin discs matched to the abdomen's cross-section.
 for(const dz of [-.27,.02,.3]){
  const fit=Math.sqrt(1-(dz/belly[2])**2)*1.045;
  shell(g,[belly[0]*fit,belly[1]*fit,.022],fire,0,by,bz+dz,true);
 }
 for(const [dz,w] of [[-.13,.35],[.16,.33],[.41,.21]])shell(g,[w,.13,.115],plate,0,by+.31-Math.max(0,dz-.1)*.34,bz+dz);
 taper(g,[0,.68,.86],[0,.84,1.12],.12,.12,plate);
 if(!boss)for(const [z,h] of [[.3,.2],[.58,.17]])taper(g,[0,.99,z],[0,.99+h,z+.12],.065,.065,edge);
 shell(g,[.33,.24,.36],plate,0,.52,-.27);
 for(const side of [-1,1])taper(g,[side*.2,.66,-.2],[side*.36,.88,-.05],.08,.08,edge);

 shell(head,[.3,.22,.28],char,0,0,0);
 shell(head,[.23,.09,.22],plate,0,.15,-.03);
 for(const side of [-1,1]){
  shell(head,[.072,.066,.05],hot,side*.092,.05,-.25,true);
  for(const [x,y,z] of [[.2,.085,-.19],[.215,-.015,-.2],[.115,.145,-.2]])shell(head,[.036,.036,.034],fire,side*x,y,z,true);
  taper(head,[side*.13,.17,-.12],[side*.21,.35,-.23],.055,.055,edge);
  bar(head,[side*.11,-.07,-.2],[side*.14,-.2,-.35],.115,plate);
  taper(head,[side*.14,-.18,-.34],[side*.06,-.42,-.42],.058,.058,bone);
  for(const [pair,groups,z] of [['front',arms,-.27],['rear',legs,.34]]){
   const group=joint(g,side*.26,.46,z,type(pair,side));
   groups.push(group);
   for(const offset of [-.16,.16]){
    const start=[0,0,offset],knee=[side*(.74+offset),.42,offset*1.7],foot=[side*(1.22+offset),-.455,offset*2.9];
    bar(group,start,knee,.12,plate,.15);
    taper(group,knee,foot,.095,.095,char);
    shell(group,[.105,.105,.105],fire,...knee,true);
    taper(group,[knee[0]-side*.05,knee[1]+.02,knee[2]],[knee[0]+side*.07,knee[1]+.27,knee[2]],.06,.06,edge);
   }
  }
 }
 function type(pair,side){return 'spider-'+pair+'-'+side}
 if(boss)buildTowers(g);
}
// The Tower Weaver carries the skyline it brought down: lit offices, mast, sign.
function buildTowers(g){
 const lit=['#ffb14a','#ffd99a','#ff5a30','#7fd0d8'];
 for(const [x,z,w,h,lean] of [[-.17,.3,.27,.62,.14],[.17,.42,.25,.44,-.2],[-.03,.68,.24,.33,.08]]){
  const tower=joint(g,x,.88,z,'weaver-tower');tower.rotation.z=lean;tower.rotation.x=(z-.42)*.55;
  block(tower,w,h,w,'#3b3038',0,h/2,0);
  block(tower,w+.04,.035,w+.04,'#5c4a4c',0,h,0);
  for(let row=0;row<Math.floor(h/.13);row++)for(const col of [-1,1]){
   const pick=(row*3+col+Math.round(x*20)+40)%5;
   if(pick<4)block(tower,w*.24,.06,w+.014,lit[pick],col*w*.23,.1+row*.125,0,true);
   if((pick+row)%3)block(tower,w+.014,.06,w*.24,lit[(pick+1)%4],0,.1+row*.125,col*w*.23,true);
  }
 }
 bar(g,[-.25,1.48,.27],[-.32,1.76,.25],.022,'#8d7a74');
 shell(g,[.036,.036,.036],'#ff3b2e',-.32,1.77,.25,true);
 const sign=joint(g,.36,.98,.3,'weaver-sign');sign.rotation.z=-.38;
 block(sign,.05,.42,.17,'#1c171d',0,.18,0);
 block(sign,.058,.36,.025,'#ff5fa8',0,.18,-.06,true);block(sign,.058,.36,.025,'#ff5fa8',0,.18,.06,true);
 for(const y of [.08,.18,.28])block(sign,.058,.03,.07,'#8fe6ea',0,y,0,true);
 for(const [x,z,tx,tz] of [[-.3,.62,-.52,.7],[.28,.66,.47,.82],[.1,.86,.16,1.06]])bar(g,[x,.82,z],[tx,1.12,tz],.024,'#8a5a40');
}

// Asakusa: carrion birds of ash and bone with embers behind the ribs.
function buildBird(g,head,arms,legs,boss){
 const coal=boss?'#2c272b':'#34343c',feather=boss?'#8d8781':'#6d6b70',ash=boss?'#d2cdc4':'#a5a19c',bone='#dccfb4',raw='#7b3a33',fire='#ff6a26',hot='#ffb347';
 shell(g,[.34,.42,.54],coal,0,.84,.12);
 shell(g,[.29,.2,.4],feather,0,1.1,.14);
 shell(g,[.17,.25,.12],fire,0,.8,-.31,true);
 bar(g,[0,1.06,-.38],[0,.58,-.4],.06,bone,.04);
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const y=.98-i*.15,w=.29-i*.035;
  bar(g,[0,y,-.42],[side*w*.75,y+.03,-.37],.042,bone);
  bar(g,[side*w*.72,y+.03,-.38],[side*w*1.12,y+.07,-.16],.042,bone);
 }
 bar(g,[0,1.02,-.2],[0,1.2,-.42],.17,raw);
 for(const side of [-1,1])for(let i=0;i<3;i++)
  taper(g,[side*(.05+i*.085),1.2-i*.035,-.2+i*.03],[side*(.2+i*.13),1.3-i*.09,.13+i*.02],.085,.05,i%2?feather:ash);

 shell(head,[.18,.17,.23],bone,0,.02,.01);
 taper(head,[0,-.005,-.15],[0,-.05,-.56],.125,.1,boss?'#3b3230':'#4a4340');
 taper(head,[0,-.035,-.5],[0,-.19,-.57],.045,.05,boss?'#3b3230':'#4a4340');
 taper(head,[0,-.1,-.12],[0,-.2,-.4],.085,.05,bone);
 for(const side of [-1,1]){
  shell(head,[.075,.07,.07],'#120d10',side*.125,.045,-.115);
  shell(head,[.04,.04,.04],boss?'#ff3f24':hot,side*.158,.045,-.158,true);
  bar(head,[side*.18,.13,-.05],[side*.065,.085,-.22],.045,bone,.06);
 }
 for(const [x,len] of [[0,.42],[-.08,.32],[.08,.32]])taper(head,[x,.12,.08],[x*2.4,.12+len*.62,.12+len*.8],.07,.04,boss?fire:ash,boss);

 for(const side of [-1,1]){
  const wing=joint(g,side*.26,.98,.06,'bird-wing-'+side);
  arms.push(wing);
  bar(wing,[0,0,0],[side*.5,.14,.06],.15,coal,.2);
  bar(wing,[side*.48,.14,.06],[side*.95,.05,.1],.11,bone);
  taper(wing,[side*.5,.15,.02],[side*.52,.32,-.16],.05,.05,bone);
  taper(wing,[side*.86,.07,.1],[side*1.46,.02,.12],.13,.05,feather);
  for(let i=0;i<6;i++){
   // Burnt gaps keep the outline ragged; every feather leaves the wing bone.
   const gap=i===2||i===4,from=[side*(.12+i*.145),.05,.12],to=[side*(.34+i*.19),-.13,.78-i*.07-(gap?.24:0)];
   taper(wing,from,to,.125,.045,gap?coal:i%2?feather:ash);
   if(boss&&!gap)taper(wing,[from[0],.012,.2],[to[0]+side*.03,-.17,to[2]+.13],.085,.03,i%2?hot:fire,true);
  }
  const talons=joint(g,side*.2,.59,.02,'bird-talon-'+side);
  legs.push(talons);
  bar(talons,[0,.06,0],[0,-.16,.05],.15,coal);
  bar(talons,[0,-.14,.05],[0,-.4,-.1],.07,raw);
  for(const offset of [-.09,0,.09]){
   const tip=[offset,-.40,-.27];
   bar(talons,[0,-.4,-.09],tip,.05,raw);
   taper(talons,tip,[offset*1.2,-.53,-.37],.042,.042,bone);
  }
  taper(g,[side*.12,.8,.46],[side*.3,.6,1.08],.12,.05,feather);
 }
 taper(g,[0,.84,.48],[0,.62,1.2],.11,.05,ash);
 if(boss)buildShrineRope(g);
}
// A torn shrine rope with paper streamers marks the raptor of the temple gate.
function buildShrineRope(g){
 const rope=shape(g,new T.TorusGeometry(.33,.062,6,14),'#c9ac72',0,1.0,-.12);rope.rotation.x=1.02;
 for(const [x,y,z] of [[-.25,.86,-.34],[.25,.86,-.34],[-.1,.78,-.45],[.1,.78,-.45]]){
  block(g,.085,.1,.014,'#f0ece0',x,y,z);block(g,.085,.1,.014,'#f0ece0',x+.03,y-.09,z-.012);block(g,.085,.09,.014,'#d8d1c0',x,y-.175,z);
 }
 for(const side of [-1,1])taper(g,[side*.12,1.18,.2],[side*.24,1.52,.42],.08,.045,'#ff6a26',true);
}

export function createCreature(type,boss){
 const g=new T.Group();
 const spider=type==='spider';
 g.name=type;g.rotation.order='YXZ';
 const arms=[],legs=[];
 // Joints, weak points and body bounds are gameplay: restyling must not move them.
 const head=joint(g,0,spider?.51:1.24,spider?-.55:-.49,type+'-head');
 (spider?buildSpider:buildBird)(g,head,arms,legs,boss);
 const bodyBounds=spider
  ? new T.Box3(new T.Vector3(-.49,.13,-.53),new T.Vector3(.49,1,1))
  : new T.Box3(new T.Vector3(-.4,.36,-.43),new T.Vector3(.4,1.28,.67));
 // The boss's towers are solid too, so shots at them count as body hits.
 const extraBounds=spider&&boss?new T.Box3(new T.Vector3(-.36,1,.12),new T.Vector3(.36,1.42,.82)):null;
 const glow=[];
 g.traverse(m=>{if(m.isMesh&&m.material.isMeshBasicMaterial)glow.push({material:m.material,color:m.material.color.clone()})});
 g.userData={head,arms,legs,creature:type,bodyBounds,extraBounds,headRadius:spider?.32:.29,glow};
 return g;
}

export function poseCreature(e,time,moving=false,display=0){
 const {g,type}=e;
 const beat=time*(type==='bird'?11:15)+e.phase;
 const acting=e.windupLeft>0||e.creatureMove;
 // Embers breathe while roaming and flare during an attack wind-up.
 const heat=acting?1.3:.92+.12*Math.sin(time*3+e.phase);
 for(const {material,color} of g.userData.glow||[])material.color.copy(color).multiplyScalar(heat);
 if(type==='bird'){
  const wingCount=g.userData.arms.filter(wing=>wing.visible).length;
  const flap=Math.sin(beat)*(acting||moving?.52:.26);
  for(const [i,wing] of g.userData.arms.entries())wing.rotation.z=(i===0?1:-1)*(flap+display*.45);
  if(!e.creatureMove)g.position.y=wingCount?(e.boss?.83:.6)+.20*Math.sin(beat*.56)+display*.4:0;
  g.rotation.x=e.creatureMove?.34:acting?-.19:0;
 }else{
  for(const [i,pair] of [...g.userData.arms,...g.userData.legs].entries()){
   const phase=beat+(i%2)*Math.PI+(i>1?Math.PI*.5:0);
   pair.rotation.y=moving?Math.sin(phase)*.19:0;
   pair.rotation.z=(moving?Math.sin(phase+.7)*.115:0)+(i<2?(i===0?-1:1)*display*.19:0);
  }
  if(!e.creatureMove)g.position.y=0;
  g.rotation.x=acting?-.10:0;
 }
}

export function enemyHeadCenter(g,target){
 if(g.userData.creature)return g.userData.head.getWorldPosition(target);
 return g.localToWorld(target.set(0,1.84,0));
}
