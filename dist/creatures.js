import * as T from './vendor/three.module.js';

function shape(parent,geometry,color,x,y,z,glow=false){
 const material=glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.8,flatShading:true});
 const mesh=new T.Mesh(geometry,material);
 mesh.position.set(x,y,z);mesh.castShadow=!glow;mesh.userData.ownMaterial=true;
 parent.add(mesh);
 return mesh;
}
function shell(parent,sizes,color,x,y,z,glow=false){
 return shape(parent,new T.SphereGeometry(1,10,7),color,x,y,z,glow).scale.set(...sizes);
}
function bar(parent,a,b,width,color,depth=width){
 const start=new T.Vector3(...a),delta=new T.Vector3(...b).sub(start);
 const center=start.addScaledVector(delta,.5);
 const mesh=shape(parent,new T.BoxGeometry(width,delta.length(),depth),color,center.x,center.y,center.z);
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
}
function taper(parent,a,b,width,depth,color){
 const delta=new T.Vector3(...b).sub(new T.Vector3(...a));
 const center=new T.Vector3(...a).addScaledVector(delta,.5);
 const mesh=shape(parent,new T.ConeGeometry(width,delta.length(),4),color,center.x,center.y,center.z);
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 mesh.scale.z=depth/width;
}
function joint(parent,x,y,z,name){
 const group=new T.Group();
 group.name=name;group.position.set(x,y,z);parent.add(group);
 return group;
}

export function createCreature(type,boss){
 const g=new T.Group();
 const spider=type==='spider';
 g.name=type;g.rotation.order='YXZ';
 const arms=[],legs=[];
 const head=joint(g,0,spider?.51:1.24,spider?-.55:-.49,type+'-head');
 if(spider){
  const color=boss?'#54314e':'#4c385a',bright=boss?'#cc66a4':'#ac76b5',eye='#ff85d0';
  shell(g,[.53,.43,.68],color,0,.56,.32);
  shell(g,[.34,.3,.4],bright,0,.68,.48);
  shell(g,[.34,.26,.36],color,0,.5,-.3);
  shell(head,[.31,.23,.29],color,0,0,0);
  for(const side of [-1,1]){
   for(let i=0;i<3;i++)shell(head,[.051,.055,.045],eye,side*(.08+i*.077),.06-i*.04,-.276+i*.03,true);
   bar(head,[side*.17,-.06,-.19],[side*.16,-.25,-.37],.075,'#ded2c9');
   for(const [pair,groups,z] of [['front',arms,-.27],['rear',legs,.34]]){
    const group=joint(g,side*.26,.46,z,type+'-'+pair+'-'+side);
    groups.push(group);
    for(const offset of [-.16,.16]){
     const start=[0,0,offset],knee=[side*(.77+offset),.33,offset*1.7],foot=[side*(1.2+offset),-.43,offset*2.9];
     bar(group,start,knee,.13,bright);bar(group,knee,foot,.115,color);
     shell(group,[.096,.096,.096],'#716180',...knee);
    }
   }
  }
 }else{
  const color=boss?'#332837':'#283143',feather=boss?'#60434e':'#495971',bone=boss?'#af8981':'#9997a4';
  shell(g,[.42,.48,.58],color,0,.84,.08);
  shell(g,[.29,.34,.26],feather,0,.84,-.28);
  shell(head,[.255,.26,.28],color,0,0,0);
  shell(head,[.126,.085,.16],bone,0,-.068,-.27);
  taper(head,[0,-.06,-.31],[0,-.22,-.49],.112,.074,bone);
  taper(head,[0,.1,.13],[0,.32,.38],.16,.11,feather);
  for(const side of [-1,1]){
   shell(head,[.092,.066,.091],'#0b0b14',side*.158,.028,-.19);
   shell(head,[.032,.020,.051],boss?'#ff392f':'#ff5648',side*.205,.023,-.237,true);
   bar(head,[side*.207,.092,-.118],[side*.067,.041,-.252],.051,feather,.07);
   for(let i=0;i<3;i++){
    taper(g,[side*(.15+i*.063),1.15-i*.05,-.31],[side*(.34+i*.048),.85-i*.066,-.14],.079,.100,feather);
   }
   const wing=joint(g,side*.26,.98,.06,'bird-wing-'+side);
   arms.push(wing);
   bar(wing,[0,0,0],[side*.91,.10,.14],.22,color,.35);
   taper(wing,[side*.64,.09,.11],[side*1.44,.08,.02],.17,.095,feather);
   for(let i=0;i<6;i++){
    const gap=i===2||i===4;
    taper(wing,[side*(.16+i*.137),.035,.12],[side*(.47+i*.18),-.11,.64-i*.07-(gap?.17:0)],.142,.061,gap?color:feather);
   }
   const talons=joint(g,side*.2,.59,.02,'bird-talon-'+side);
   legs.push(talons);
   bar(talons,[0,0,0],[0,-.4,-.12],.10,feather);
   for(const offset of [-.08,0,.08]){
    const tip=[offset,-.40,-.27];
    bar(talons,[0,-.4,-.11],tip,.049,bone);
    taper(talons,tip,[offset,-.51,-.35],.036,.033,bone);
   }
   taper(g,[side*.13,.79,.44],[side*.25,.58,1.03],.126,.075,feather);
  }
 }
 const bodyBounds=spider
  ? new T.Box3(new T.Vector3(-.49,.13,-.53),new T.Vector3(.49,1,1))
  : new T.Box3(new T.Vector3(-.4,.36,-.43),new T.Vector3(.4,1.28,.67));
 g.userData={head,arms,legs,creature:type,bodyBounds,headRadius:spider?.32:.29};
 return g;
}

export function poseCreature(e,time,moving=false,display=0){
 const {g,type}=e;
 const beat=time*(type==='bird'?11:15)+e.phase;
 const acting=e.windupLeft>0||e.creatureMove;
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
