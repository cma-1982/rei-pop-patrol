import * as T from './vendor/three.module.js';
// Costumes for the bosses that walk like people. Two others are creatures and get their look from creatures.js.
export function createBossStyle(parent,stage=0){
 const glow=[],wear=[colossus,,,hulk,stack][stage]||colossus,{arms,legs,head}=parent.userData;
 function mesh(geo,color,x,y,z,lit=false,to=parent){const material=lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.85,flatShading:true});const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=!lit;m.userData.ownMaterial=true;to.add(m);if(lit)glow.push({m,material,color});return m}
 const box=(w,h,d,color,x,y,z,lit=false,to=parent)=>mesh(new T.BoxGeometry(w,h,d),color,x,y,z,lit,to);
 const tilt=(m,x,y,z)=>{m.rotation.set(x,y,z);return m};
 const tube=(r,R,h,color,x,y,z,lit=false,to=parent,n=14)=>mesh(new T.CylinderGeometry(r,R,h,n),color,x,y,z,lit,to);
 const rests=arms.map(arm=>{const rest=new T.Group();rest.rotation.x=-1.05;rest.position.y=.08;arm.add(rest);return rest});
 wear();
 return{update(t,low){for(const {material,color} of glow)material.color.set(low?'#ffb060':color).multiplyScalar(low?1+.25*Math.sin(t*11):1+.08*Math.sin(t*4))}};
 // Crossing Colossus (Shibuya): a giant wearing the scramble crossing it tore up.
 function colossus(){
 // Chest: a slab of asphalt with crosswalk paint, split by a burning crack.
 box(.88,.64,.14,'#2d2f36',0,1.17,-.26);
 for(const [x,h,y] of [[-.33,.54,1.17],[-.15,.4,1.24],[.05,.56,1.17],[.24,.3,1.03],[.38,.5,1.19]])box(.1,h,.02,'#dcd8cb',x,y,-.338);
 for(const [x,y,h,a] of [[.15,1.39,.2,.5],[.17,1.22,.22,-.35],[.13,1.03,.22,.42]])tilt(box(.045,h,.03,'#ff6a30',x,y,-.345,true),0,0,a);
 // Belt: hazard barrier.
 box(.74,.14,.46,'#d9a441',0,.83,0);for(let i=0;i<4;i++)tilt(box(.075,.17,.02,'#26282e',-.27+i*.18,.83,-.235),0,0,-.5);
 // Head: a horizontal traffic signal stuck on red. Its lamps sit on the weak point.
 const signal=new T.Group();signal.position.set(0,.25,-.3);signal.rotation.z=.07;head.add(signal);
 box(.92,.3,.17,'#3a4149',0,0,0,false,signal);box(.98,.04,.24,'#59636c',0,.17,-.02,false,signal);
 for(const [x,color,lit] of [[.29,'#1f5a50',false],[0,'#7a5a22',false],[-.29,'#ff2f26',true]]){
  const lamp=mesh(new T.CylinderGeometry(.115,.115,.04,12),color,x,-.01,-.1,lit,signal);lamp.rotation.x=Math.PI/2;
  box(.27,.035,.15,'#2b3037',x,.12,-.15,false,signal);
 }
 // Shoulders and fists: broken kerb concrete held together by rebar.
 for(const [i,side] of [[0,-1],[1,1]]){
  const arm=arms[i],rest=rests[i];
  tilt(box(.46,.36,.52,'#77736e',side*.1,.1,0,false,rest),.12,.2*side,.2*side);
  tilt(box(.28,.24,.3,'#8f8a82',side*.2,.32,.06,false,rest),.3,.4,.25*side);
  for(const [x,z,a] of [[.14,-.08,.3],[.26,.1,.55]])tilt(box(.028,.4,.028,'#8a4f36',side*x,.46,z,false,rest),0,0,-a*side);
  tilt(box(.34,.32,.36,'#77736e',0,-.62,0,false,arm),.1,.25*side,.08);
  tilt(box(.2,.17,.2,'#8f8a82',side*.1,-.74,-.1,false,arm),.4,.3,.2);
  box(.24,.05,.26,'#dcd8cb',0,-.36,0,false,arm);
  tilt(box(.3,.36,.34,'#3a3c43',0,-.36,-.01,false,legs[i]),0,0,.05*side);box(.31,.05,.35,'#dcd8cb',0,-.3,-.01,false,legs[i]);
 }
 // Back: a stop sign still bolted to its bent pole.
 tilt(box(.05,1.25,.05,'#aeb4b8',.3,1.95,.3),0,0,-.16);
 const sign=mesh(new T.CylinderGeometry(.33,.33,.035,3),'#c8302c',.41,2.62,.27);sign.rotation.set(Math.PI/2,0,0);box(.3,.06,.012,'#ece7dc',.41,2.67,.246);
 const rim=mesh(new T.CylinderGeometry(.38,.38,.025,3),'#ece7dc',.41,2.62,.285);rim.rotation.copy(sign.rotation);
 }
 // Terminal Hulk (Machida): the last bus of the night, with the station clock for a head.
 function hulk(){
  box(.98,.78,.2,'#2f8f86',0,1.2,-.28);box(1,.11,.22,'#efe9d6',0,1.06,-.28);box(.82,.27,.03,'#16262c',0,1.34,-.39);tilt(box(.02,.24,.02,'#8fa4a6',-.16,1.32,-.41),0,0,.5);tilt(box(.02,.24,.02,'#8fa4a6',.2,1.32,-.41),0,0,.5);
  box(.62,.11,.04,'#ffb03a',0,1.55,-.39,true);box(1.04,.1,.26,'#4a5258',0,.85,-.28);for(const x of [-.36,.36]){const lamp=tube(.085,.085,.04,'#fff2b8',x,.98,-.4,true);lamp.rotation.x=Math.PI/2}box(.86,.1,.44,'#3c4a4e',0,.72,0);
  const clock=new T.Group();clock.position.set(0,.24,-.28);clock.rotation.z=-.09;head.add(clock);const flat=m=>{m.rotation.x=Math.PI/2;return m};
  flat(tube(.4,.4,.16,'#33444a',0,0,0,false,clock,24));flat(tube(.345,.345,.04,'#f4f7e4',0,0,-.08,true,clock,24));for(let i=0;i<12;i++){const a=i*Math.PI/6;tilt(box(.022,i%3?.05:.09,.012,'#26343a',Math.sin(a)*.285,Math.cos(a)*.285,-.105,false,clock),0,0,-a)}
  tilt(box(.04,.19,.014,'#d8342c',-.03,.08,-.112,false,clock),0,0,.3);tilt(box(.026,.27,.014,'#26343a',.02,.11,-.116,false,clock),0,0,-.12);box(.52,.06,.34,'#26343a',0,.41,.02,false,clock);
  for(const [i,side] of [[0,-1],[1,1]]){const rest=rests[i],arm=arms[i];
   const wheel=tube(.29,.29,.24,'#1d2328',side*.14,.1,0,false,rest,18);wheel.rotation.z=Math.PI/2;for(const [r,c,x] of [[.16,'#9fb0b2',.27],[.06,'#4a5258',.285]]){const hub=tube(r,r,.03,c,side*x,.1,0,false,rest,12);hub.rotation.z=Math.PI/2}
   tilt(box(.33,.3,.36,'#2b7a73',0,-.62,0,false,arm),.1,.2*side,.05);box(.35,.06,.38,'#efe9d6',0,-.6,0,false,arm);box(.05,.44,.05,'#e6b83c',side*.13,-.3,-.13,false,arm);
   const ring=mesh(new T.TorusGeometry(.085,.022,6,14),'#f4f7f4',side*.12,-.86,.05,false,arm);ring.rotation.y=.5*side;box(.03,.14,.03,'#8a6b45',side*.12,-.72,.05,false,arm);
   box(.31,.3,.34,'#d8b23e',0,-.38,-.01,false,legs[i]);for(const a of [-.08,.08])for(const b of [-.3,-.44])box(.07,.07,.03,'#f0d36a',a,b,-.19,false,legs[i])}
  tilt(box(.05,1.3,.05,'#aeb9ba',.34,1.98,.3),0,0,-.14);const disc=tube(.25,.25,.04,'#d8463a',.43,2.66,.28,false,parent,20);disc.rotation.x=Math.PI/2;box(.34,.09,.05,'#f4f7f4',.43,2.66,.27);tilt(box(.3,.36,.04,'#f4f7f4',.4,2.2,.28),0,0,-.14);
 }
 // Phantom Stack (Adachi): a furnace giant carrying the four chimneys that were torn down long ago.
 function stack(){
  const iron='#494049',rust='#a8543c',pale='#8a767a';
  box(.94,.76,.18,iron,0,1.19,-.27);for(const y of [.88,1.5])box(.98,.07,.22,rust,0,y,-.27);for(const x of [-.42,.42])for(const y of [.98,1.1,1.28,1.4])box(.04,.04,.03,'#c9a58a',x,y,-.37);
  const ring=tube(.3,.3,.06,'#2e2830',0,1.18,-.37,false,parent,20);ring.rotation.x=Math.PI/2;const fire=tube(.245,.245,.04,'#ff7a2e',0,1.18,-.39,true,parent,20);fire.rotation.x=Math.PI/2;for(const x of [-.12,0,.12])box(.032,.46,.03,'#231d24',x,1.18,-.42);
  const gauge=tube(.07,.07,.03,'#fff0c8',.34,1.43,-.38,true);gauge.rotation.x=Math.PI/2;
  // Head: a riveted mask with one burning slit, under a bridge arch.
  const mask=new T.Group();mask.position.set(0,.02,-.28);head.add(mask);box(.62,.6,.14,'#3a333b',0,.02,0,false,mask);box(.66,.09,.2,rust,0,.32,0,false,mask);box(.44,.085,.05,'#ffb347',0,.06,-.07,true,mask);for(const x of [-.16,-.05,.06,.17])box(.05,.15,.04,'#6b5a5c',x,-.17,-.075,false,mask);
  const arch=mesh(new T.TorusGeometry(.4,.04,6,18,Math.PI),rust,0,.34,.06,false,mask);for(const x of [-.24,-.08,.08,.24])box(.025,Math.sqrt(.16-x*x),.025,rust,x,.34+Math.sqrt(.16-x*x)/2,.06,false,mask);
  for(const [i,side] of [[0,-1],[1,1]]){const rest=rests[i],arm=arms[i];
   tilt(box(.44,.34,.5,iron,side*.1,.1,0,false,rest),0,0,.18*side);tilt(box(.48,.07,.54,rust,side*.1,.24,0,false,rest),0,0,.18*side);for(const a of [-.14,.14])box(.05,.05,.03,'#c9a58a',side*.1+a,.1,-.26,false,rest);
   for(const a of [-.11,.11])box(.05,.5,.27,rust,a,-.3,0,false,arm);for(const [y,r] of [[-.2,.7],[-.38,-.7]])tilt(box(.25,.04,.29,rust,0,y,0,false,arm),0,0,r);box(.36,.3,.38,'#37323b',0,-.63,0,false,arm);box(.4,.08,.42,pale,0,-.76,0,false,arm);
   tube(.16,.17,.4,pale,0,-.34,0,false,legs[i]);for(const y of [-.2,-.48])tube(.19,.19,.06,rust,0,y,0,false,legs[i])}
  for(const [i,x] of [-.4,-.14,.14,.4].entries()){const lean=-x*.34,h=1.3-(i%2)*.1,t=tilt(tube(.075,.115,h,pale,x,1.75+h/2,.33),0,0,lean),top=(d,c,r,hh,lit)=>tilt(tube(r,r,hh,c,x-Math.sin(lean)*d,1.75+h/2+Math.cos(lean)*d,.33,lit),0,0,lean);top(h*.3,rust,.1,.1,false);top(h*.02,rust,.11,.1,false);top(h*.5,'#ff8a4a',.085,.05,true);t.castShadow=true}
  box(.98,.16,.2,iron,0,1.62,.3);
 }
}
