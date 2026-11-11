import * as T from './vendor/three.module.js';

export const MELEE_WEAPONS=Object.freeze([
 {id:'chainsaw',label:'チェーンソー',sound:'melee_chainsaw'},
 {id:'drill',label:'ドリル',sound:'melee_drill'},
 {id:'hammer',label:'ハンマー',sound:'melee_hammer'},
 {id:'circular',label:'回転のこぎり',sound:'melee_circular'}
]);
export function chooseMelee(random=Math.random){return MELEE_WEAPONS[Math.min(3,Math.max(0,Math.floor(random()*4)))]}
export const MELEE_DURATION=1.05;


const POSES={
 chainsaw:[[.6,-.35,-.95,-.05,-.35,.1],[.7,-.25,-.9,-.05,-.5,.1],[.12,-.3,-1.15,-.1,.9,-.15],[.55,-.8,-.95,-.1,.3,0]],
 drill:[[.48,-.42,-.9,0,.1,0],[.5,-.4,-.78,0,.1,0],[.07,-.23,-1.3,0,0,0],[.48,-.8,-.9,0,.1,0]],
 hammer:[[.45,-.42,-1,.15,.15,0],[.45,-.12,-.95,.35,.1,0],[.14,-.34,-1.2,-1.05,.1,.06],[.45,-.85,-1,-.2,.15,0]],
 circular:[[.6,-.38,-.95,0,-.3,0],[.67,-.28,-.9,0,-.4,.1],[.1,-.3,-1.17,0,.6,-.2],[.55,-.8,-.95,0,.25,0]]
};
export function sampleMeleePose(id,p){const points=POSES[id]||POSES.hammer,times=[0,.18,.52,1];p=T.MathUtils.clamp(p,0,1);let i=0;while(i<2&&p>times[i+1])i++;const t=(p-times[i])/(times[i+1]-times[i]),f=t*t*(3-2*t),a=points[i],b=points[i+1],v=a.map((n,k)=>T.MathUtils.lerp(n,b[k],f));return{position:v.slice(0,3),rotation:v.slice(3)}}

// Camera-attached view model. No player body is placed in the world.
export function createMeleeView(camera,callbacks={}){
 const root=new T.Group();root.name='melee-arm';root.scale.setScalar(.7);root.visible=false;camera.add(root);
 const materials=new Map();const material=color=>{if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false}));return materials.get(color)};
 function mesh(parent,geometry,color,x=0,y=0,z=0){const m=new T.Mesh(geometry,material(color));m.position.set(x,y,z);m.renderOrder=950;m.frustumCulled=false;parent.add(m);return m}
 const box=(p,w,h,d,c,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 const cylinder=(p,r,h,c,x=0,y=0,z=0)=>mesh(p,new T.CylinderGeometry(r,r,h,16),c,x,y,z);
 // The white sleeve, orange cuff and pale robotic hand remain consistent.
 const armRoot=new T.Group();armRoot.name='melee-forearm';armRoot.visible=false;camera.add(armRoot);const sleeve=box(armRoot,1,1,1,'#e8e9ed');sleeve.renderOrder=945;const cuff=box(armRoot,.17,.18,.075,'#f39b43');cuff.renderOrder=948;
 const armorRoot=new T.Group();armorRoot.name='right-arm-armor';armRoot.add(armorRoot);
 box(armorRoot,.175,.05,.32,'#e8e9ed',0,.09,0);box(armorRoot,.18,.025,.08,'#ff963d',0,.12,.1);
 for(const side of [-1,1]){box(armorRoot,.027,.15,.4,'#46424e',side*.09,0,0);box(armorRoot,.03,.07,.16,'#ff963d',side*.105,0,-.04);box(armorRoot,.032,.022,.09,'#ffd38d',side*.107,.02,-.04)}
 const foldedHand=mesh(root,new T.SphereGeometry(.12,10,8),'#383640',.04,-.25,-.18);foldedHand.name='folding-right-hand';
 box(foldedHand,.16,.06,.12,'#e8e9ed',0,.07,0);for(const x of [-.07,0,.07]){box(foldedHand,.045,.065,.13,'#cbc9d1',x,-.03,-.09);box(foldedHand,.045,.04,.035,'#4c4654',x,-.03,-.12)}
 const collar=cylinder(root,.115,.25,'#34323c',.04,-.19,-.19);collar.name='arm-weapon-collar';
 const shells=[];for(const side of [-1,1]){const hinge=new T.Group();hinge.position.set(.04+side*.095,-.24,-.13);root.add(hinge);box(hinge,.07,.19,.2,'#e4edf1',side*.015,.035,0);box(hinge,.075,.045,.21,'#f5a348',side*.015,-.035,0);shells.push({g:hinge,side})}

 const models=new Map(),parts={};
 for(const spec of MELEE_WEAPONS){const g=new T.Group();g.name=spec.id;g.visible=false;root.add(g);models.set(spec.id,g)}
 // Chainsaw: motor housing, black loop handle and moving chain teeth.
 {const g=models.get('chainsaw');box(g,.29,.28,.43,'#f3a53b',.04,.02,-.26);box(g,.3,.08,.3,'#34323c',.04,-.1,-.24);box(g,.13,.22,.67,'#a7a6b2',.04,.075,-.77);
 mesh(g,new T.SphereGeometry(.11,12,8),'#c9e1e7',.04,.075,-1.09).scale.set(.6,1,1);
 box(g,.38,.06,.075,'#334953',.04,.29,-.25);for(const s of [-1,1])box(g,.06,.18,.075,'#334953',.04+s*.16,.2,-.25);
 const teeth=[];for(let i=0;i<20;i++)teeth.push(box(g,.16,.045,.055,'#f5f7df'));parts.chainsaw=teeth;
 for(let i=0;i<3;i++)box(g,.01,.14,.025,'#7e6243',.191,.03,-.18-i*.055);}
 // Drill: cyan motor, rotating conical bit and a dark spiral flute.
 {const g=models.get('drill');const motor=cylinder(g,.16,.38,'#b1afba',.04,.02,-.37);motor.rotation.x=Math.PI/2;box(g,.22,.08,.24,'#f2a245',.04,.16,-.33);
 const spin=new T.Group();spin.position.set(.04,.02,-.58);g.add(spin);const bit=mesh(spin,new T.ConeGeometry(.125,.53,16),'#d5e7ed',0,0,-.265);bit.rotation.x=-Math.PI/2;
 const points=[];for(let i=0;i<=64;i++){const t=i/64,r=.127*(1-t)+.004,a=t*Math.PI*9;points.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,-t*.53))}
 mesh(spin,new T.TubeGeometry(new T.CatmullRomCurve3(points),64,.012,5,false),'#617f91');parts.drill=spin;}
 // Hammer: long handle and a broad, toy-like metal head.
 {const g=models.get('hammer');cylinder(g,.044,.75,'#56515e',.04,.16,-.24);cylinder(g,.056,.25,'#f3a44a',.04,-.09,-.24);
 box(g,.3,.28,.59,'#9bb5c4',.04,.54,-.24);const face=box(g,.32,.31,.08,'#e0ebdf',.04,.54,-.61);face.name='hammer-strike-face';box(g,.32,.31,.08,'#e0ebdf',.04,.54,.13);box(g,.32,.3,.18,'#f3a44a',.04,.54,-.24);}
 // Circular saw: a spinning disk with explicit teeth and a compact housing.
 {const g=models.get('circular');g.rotation.y=.45;box(g,.28,.22,.35,'#f2a247',.04,-.015,-.32);const spin=new T.Group();spin.position.set(.04,.2,-.53);g.add(spin);
 const blade=cylinder(spin,.3,.045,'#c6dde5');blade.rotation.z=Math.PI/2;for(let i=0;i<20;i++){const a=i/20*Math.PI*2;const tooth=box(spin,.07,.065,.07,'#edf5e7',0,Math.cos(a)*.32,Math.sin(a)*.32);tooth.rotation.x=-a}
 const hub=cylinder(spin,.075,.09,'#ff963d');hub.rotation.z=Math.PI/2;box(g,.38,.06,.08,'#344c59',.04,.12,-.14);parts.circular=spin;}
 let current=null,remaining=0,spinTime=0;
 function reset(){remaining=0;current=null;root.visible=false;armRoot.visible=false;for(const m of models.values())m.visible=false}
 function start(spec){reset();current=spec;remaining=MELEE_DURATION;callbacks.onTransform?.(spec);if(models.has(spec.id))models.get(spec.id).visible=true;root.visible=true;update(0,'playing')}
 function update(dt,state){
 if(state==='paused')return;if(state!=='playing'){reset();return}remaining=Math.max(0,remaining-dt);root.visible=remaining>0;armRoot.visible=root.visible;if(!root.visible)return;
 const p=1-remaining/MELEE_DURATION,pose=sampleMeleePose(current.id,p),opening=T.MathUtils.smoothstep(p,0,.3),closing=1-T.MathUtils.smoothstep(p,.8,1),deployment=opening*closing;spinTime+=dt;for(const model of models.values()){model.scale.set(Math.max(.001,deployment)*1.55,Math.max(.001,deployment)*1.55,(.08+.92*deployment)*1.5);model.position.set(-.022,.12,(1-deployment)*.25+.09)}for(const shell of shells)shell.g.rotation.z=shell.side*deployment*.8;foldedHand.scale.setScalar(Math.max(.001,1-deployment));foldedHand.rotation.x=deployment*1.7;foldedHand.visible=deployment<.92;root.position.fromArray(pose.position);root.rotation.set(...pose.rotation);const wrist=new T.Vector3(.04,-.28,-.06).multiplyScalar(.7).applyEuler(root.rotation).add(root.position),anchor=new T.Vector3(.68,-.85,-.12),along=anchor.clone().sub(wrist),orientation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),along.clone().normalize());sleeve.position.copy(wrist).lerp(anchor,.5);sleeve.scale.set(.155,.17,along.length());sleeve.quaternion.copy(orientation);cuff.position.copy(wrist);cuff.quaternion.copy(orientation);armorRoot.position.copy(sleeve.position);armorRoot.quaternion.copy(orientation);armorRoot.scale.z=Math.min(1.5,along.length()/.4);
 if(current.id==='drill')parts.drill.rotation.z=spinTime*60;
 if(current.id==='circular')parts.circular.rotation.x=spinTime*48;
 if(current.id==='chainsaw'){root.position.y+=Math.sin(spinTime*115)*.006;parts.chainsaw.forEach((tooth,i)=>{const a=i/20*Math.PI*2+spinTime*30;tooth.position.set(.04,.075+Math.sin(a)*.14,-.77+Math.cos(a)*.36);tooth.rotation.x=-a})}
 }
 return{start,update,reset,root,armRoot,get deployment(){return current&&models.has(current.id)?models.get(current.id).scale.x:0},get current(){return current},get remaining(){return remaining}};
}
