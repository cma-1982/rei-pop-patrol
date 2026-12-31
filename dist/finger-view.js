import * as T from './vendor/three.module.js';

export function createFingerView(camera,callbacks={}){
 const root=new T.Group();root.name='left-finger';camera.add(root);root.visible=false;
 const materials=new Map(),spent=[];
 const material=color=>{if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false}));return materials.get(color)};
 function mesh(parent,geometry,color,x=0,y=0,z=0){const m=new T.Mesh(geometry,material(color));m.position.set(x,y,z);m.renderOrder=940;m.frustumCulled=false;parent.add(m);return m}
 const box=(p,w,h,d,c,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 box(root,.16,.17,.88,'#383840',0,-.17,.35);box(root,.19,.065,.15,'#ff9134',0,-.23,-.1);
 // Layered jacket cuff and black mechanical wrist, matching the approved illustration.
 box(root,.205,.205,.15,'#303039',0,-.17,.1);box(root,.22,.035,.15,'#ff963d',0,-.28,.1);
 for(const side of [-1,1]){box(root,.025,.12,.29,'#54515d',side*.105,-.14,.31);box(root,.028,.075,.13,'#ff963d',side*.12,-.13,.27);box(root,.03,.035,.055,'#ffcf79',side*.125,-.1,.26)}
 for(let i=0;i<3;i++)box(root,.18,.023,.028,'#24232d',0,-.16,.04+i*.045);
 const shells=[];for(const side of [-1,1]){const g=new T.Group();g.position.set(side*.08,-.15,.05);root.add(g);box(g,.085,.19,.55,'#e8eff2',side*.02,0,.12);box(g,.09,.04,.25,'#f4a047',side*.02,-.06,.1);shells.push({g,side})}
 const hand=new T.Group();hand.name='folding-left-hand';hand.position.set(0,-.13,-.22);root.add(hand);
 box(hand,.19,.12,.19,'#34343d');box(hand,.17,.035,.13,'#e8e9ed',0,.075,0);box(hand,.09,.02,.05,'#ff963d',0,.095,-.015);box(hand,.055,.055,.27,'#e8e9ed',.065,.035,-.205);
 for(const x of [-.065,-.005]){box(hand,.055,.07,.12,'#4b4a55',x,-.04,-.07);box(hand,.05,.045,.065,'#e8e9ed',x,-.075,-.09)}
 const thumb=box(hand,.065,.06,.12,'#ececf0',-.11,-.01,0);thumb.rotation.z=-.4;
 const fingerTip=new T.Object3D();fingerTip.position.set(.065,-.095,-.58);root.add(fingerTip);
 const gun=new T.Group();gun.name='integrated-arm-cannon';root.add(gun);
 box(gun,.17,.18,.35,'#3d3b45',0,0,-.12);box(gun,.19,.055,.3,'#e5eef1',0,.105,-.13);box(gun,.18,.05,.16,'#f4a44e',0,-.1,-.11);
 const barrel=mesh(gun,new T.CylinderGeometry(.061,.07,.38,16),'#a7a6b2',0,0,-.43);barrel.rotation.x=Math.PI/2;
 const muzzle=mesh(gun,new T.TorusGeometry(.061,.019,6,16),'#f7b15a',0,0,-.63);muzzle.name='arm-cannon-muzzle';
 mesh(gun,new T.CircleGeometry(.043,16),'#24232c',0,0,-.645);
 for(let i=0;i<3;i++)box(gun,.03,.13,.032,'#ff9b32',-.095,0,-.06-i*.08);
 const variants=new Map();for(const id of ['rifle','shotgun','heavy']){const g=new T.Group();g.name='gun-'+id;g.visible=false;gun.add(g);variants.set(id,g);const color={rifle:'#83d6dc',shotgun:'#f4c779',heavy:'#c6a2ef'}[id];if(id==='rifle'){box(g,.15,.04,.48,'#e8e9ed',0,.12,-.35);for(let i=0;i<3;i++)box(g,.04,.04,.04,color,-.11,.04,-.25-i*.1)}if(id==='shotgun'){for(const x of [-.095,.095]){const tube=mesh(g,new T.CylinderGeometry(.045,.045,.36,12),'#55515f',x,0,-.47);tube.rotation.x=Math.PI/2;mesh(g,new T.TorusGeometry(.045,.014,4,12),color,x,0,-.655)}box(g,.3,.05,.23,'#e8e9ed',0,.1,-.3)}if(id==='heavy'){for(let i=0;i<3;i++)mesh(g,new T.TorusGeometry(.1,.025,6,16),color,0,0,-.24-i*.14);box(g,.25,.06,.35,'#e8e9ed',0,.14,-.3)}}
 const gunTip=new T.Object3D();gunTip.position.set(0,0,-.67);gun.add(gunTip);
 const glow=mesh(gun,new T.SphereGeometry(.035,10,8),'#fff0a1',0,0,-.685);glow.visible=false;
 const port=new T.Group();port.name='cartridge-port';port.position.set(-.09,-.15,-.14);root.add(port);box(port,.035,.15,.16,'#435b6b');const hatch=box(port,.035,.16,.17,'#e8eef0',-.025,.01,0);
 const installed=box(root,.07,.17,.075,'#d2b470',-.105,-.17,-.12);installed.name='installed-cartridge';
 let reloadRate=1,kick=0,launch=0,time=0,hold=0,deployment=0,raised=0,reloadTime=-1,ejected=false,ejectionCount=0,pumpRemaining=0,pumpEjected=false,weaponId='arm',lastEjectionType='cartridge';
 function removeSpent(p){p.mesh.parent?.remove(p.mesh);p.mesh.traverse(m=>{m.geometry?.dispose();if(m.userData.ownMaterial)m.material.dispose()})}
 function eject(type='cartridge'){
  const g=new T.Group();g.name='ejected-cartridge';const casing=new T.Mesh(new T.BoxGeometry(.07,.16,.065),new T.MeshBasicMaterial({color:type==='shotgun'?'#b34e3e':'#d8bd79'})),cap=new T.Mesh(new T.BoxGeometry(.075,.025,.07),new T.MeshBasicMaterial({color:'#537b88'}));cap.position.y=.075;for(const m of [casing,cap]){m.userData.ownMaterial=true;g.add(m)}
  root.updateWorldMatrix(true,true);g.position.copy(port.getWorldPosition(new T.Vector3()));const q=camera.getWorldQuaternion(new T.Quaternion()),velocity=new T.Vector3(-1.35,1.65,-.85).applyQuaternion(q);(camera.parent||camera).add(g);spent.push({mesh:g,velocity,life:1.15,bounced:false});ejectionCount++;lastEjectionType=type;callbacks.onEject?.(type);
 }
 function prepare(){const fresh=hold<=0&&deployment<.2;hold=1;if(fresh)callbacks.onTransform?.()}
 function reset(){pumpRemaining=0;pumpEjected=false;weaponId='arm';kick=0;launch=0;hold=0;deployment=0;raised=0;reloadTime=-1;ejected=false;root.visible=false;for(const p of spent)removeSpent(p);spent.length=0}
 function update(dt,state,ready=false){
  if(state==='paused')return;root.visible=state==='playing';if(!root.visible)return;time+=dt;if(pumpRemaining>0){pumpRemaining=Math.max(0,pumpRemaining-dt);if(!pumpEjected&&pumpRemaining<=.43){pumpEjected=true;eject('shotgun');callbacks.onPump?.()}}kick=Math.max(0,kick-dt);launch=Math.max(0,launch-dt);hold=Math.max(0,hold-dt);
  if(reloadTime>=0){reloadTime+=dt*reloadRate;hold=.7;if(!ejected&&reloadTime>=.24){ejected=true;eject()}if(reloadTime>=1.35){reloadTime=-1;ejected=false}}
  const goal=hold>0?1:0;deployment=T.MathUtils.lerp(deployment,goal,1-Math.exp(-15*dt));
  raised=T.MathUtils.lerp(raised,goal,1-Math.exp(-(goal?18:10)*dt));
  const lowered=1-raised,settle=Math.sin(time*2.2)*.002*raised;
  root.position.set(-.3-lowered*.09,-.27+settle-lowered*.72+kick*.08-(reloadTime>=0?Math.sin(reloadTime/1.35*Math.PI)*.07:0),-.42+lowered*.12+kick*.13+launch*.08);root.rotation.set(-.015+lowered*.4+kick*.18,reloadTime>=0?Math.sin(reloadTime/1.35*Math.PI)*-.18:0,-.04-lowered*.14-(reloadTime>=0?Math.sin(reloadTime/1.35*Math.PI)*.25:0));
  root.visible=raised>.005;
  for(const shell of shells){shell.g.rotation.z=shell.side*deployment*.65;shell.g.position.x=shell.side*(.08+deployment*.03)}
  hand.rotation.x=T.MathUtils.smoothstep(deployment,0,.65)*1.6;hand.position.z=-.22+deployment*.24;hand.scale.setScalar(Math.max(.001,1-deployment*.8));hand.visible=deployment<.95;
  gun.visible=deployment>.02;gun.position.set(0,-.16,-.08-deployment*.13);gun.scale.set(Math.max(.02,deployment),Math.max(.02,deployment),.08+deployment*.92);
  glow.visible=kick>.06||ready;glow.scale.setScalar(ready?1+Math.sin(time*5)*.15:1.2);hatch.rotation.z=reloadTime>=.1&&reloadTime<1?-.85:0;installed.visible=reloadTime<.24||reloadTime>1.02;installed.position.x=-.105-(reloadTime>1.02?.18*(1-T.MathUtils.smoothstep(reloadTime,1.02,1.28)):0);
  for(let i=spent.length-1;i>=0;i--){const p=spent[i];p.life-=dt;p.velocity.y-=7.5*dt;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.rotation.x+=dt*9;p.mesh.rotation.z+=dt*6;if(p.mesh.position.y<.08&&!p.bounced){p.mesh.position.y=.08;p.velocity.y=Math.abs(p.velocity.y)*.25;p.bounced=true;p.life=Math.min(p.life,.35);callbacks.onLand?.()}if(p.life<=0){removeSpent(p);spent.splice(i,1)}}
 }
 return{root,update,prepare,setWeapon(id){weaponId=id;for(const [key,g] of variants)g.visible=key===id;barrel.scale.set(id==='heavy'?1.3:1,1,id==='heavy'?1.3:1)},fire(id=weaponId){kick=.15;hold=1;if(id==='shotgun'){pumpRemaining=.66;pumpEjected=false}else if(id==='rifle'||id==='heavy'||id==='arm')eject(id)},reload(rate=1){reloadRate=rate;reloadTime=0;ejected=false;prepare()},launch(){launch=.4;kick=.18;prepare()},getTip(){root.updateWorldMatrix(true,true);return(deployment>.8?gunTip:fingerTip).getWorldPosition(new T.Vector3())},reset,get recoil(){return kick},get reloadProgress(){return Math.max(0,reloadTime)/1.35},get ready(){return deployment>.92&&raised>.92},get raised(){return raised},get deployment(){return deployment},get ejectionCount(){return ejectionCount},get cartridges(){return spent},get reloading(){return reloadTime>=0},get pumping(){return pumpRemaining>0},get pumpProgress(){return pumpRemaining>0?1-pumpRemaining/.66:1},get lastEjectionType(){return lastEjectionType}};
}
