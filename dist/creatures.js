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
 const color=spider?(boss?'#54314e':'#4c385a'):(boss?'#442938':'#415570');
 const bright=spider?(boss?'#cc66a4':'#ac76b5'):(boss?'#e07959':'#89b5bb');
 const eye=spider?'#ff85d0':'#ffbb57';
 if(spider){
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
  shell(g,[.42,.48,.58],color,0,.84,.08);
  shell(g,[.29,.34,.39],bright,0,.84,-.26);
  shell(head,[.265,.29,.29],color,0,0,0);
  shell(head,[.15,.09,.19],'#d09560',0,-.07,-.29);
  bar(head,[0,.15,.01],[0,.37,.22],.17,bright);
  for(const side of [-1,1]){
   shell(head,[.057,.054,.052],eye,side*.21,.032,-.17,true);
   const wing=joint(g,side*.26,.98,.06,'bird-wing-'+side);
   arms.push(wing);
   bar(wing,[0,0,0],[side*.83,.11,.14],.25,color,.36);
   for(let i=0;i<5;i++)bar(wing,[side*(.22+i*.145),0,.04],[side*(.66+i*.167),-.07,.54-i*.051],.2,i%2?color:bright,.13);
   const talons=joint(g,side*.2,.59,.02,'bird-talon-'+side);
   legs.push(talons);
   bar(talons,[0,0,0],[0,-.4,-.12],.10,'#a87d5f');
   for(const offset of [-.07,0,.07])bar(talons,[0,-.4,-.11],[offset,-.43,-.34],.045,'#e0b280');
   bar(g,[side*.13,.79,.44],[side*.24,.59,1.0],.18,bright,.13);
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
