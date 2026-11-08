import * as T from './vendor/three.module.js';

export function createFingerView(camera,callbacks={}){
 const root=new T.Group();root.name='left-finger';camera.add(root);root.visible=false;
 const materials=new Map(),spent=[];
 const material=color=>{if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false}));return materials.get(color)};
 function mesh(parent,geometry,color,x=0,y=0,z=0){const m=new T.Mesh(geometry,material(color));m.position.set(x,y,z);m.renderOrder=940;m.frustumCulled=false;parent.add(m);return m}
 const box=(p,w,h,d,c,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 box(root,.16,.17,.88,'#a7bdc6',0,-.17,.35);box(root,.19,.065,.15,'#f6a34b',0,-.23,-.1);
 const shells=[];for(const side of [-1,1]){const g=new T.Group();g.position.set(side*.08,-.15,.05);root.add(g);box(g,.085,.19,.55,'#e8eff2',side*.02,0,.12);box(g,.09,.04,.25,'#f4a047',side*.02,-.06,.1);shells.push({g,side})}
 const hand=new T.Group();hand.name='folding-left-hand';hand.position.set(0,-.13,-.22);root.add(hand);
 box(hand,.19,.12,.19,'#f5e7d1');box(hand,.055,.055,.27,'#fff0d6',.065,.035,-.205);
 for(const x of [-.065,-.005]){box(hand,.055,.07,.12,'#e6d9c2',x,-.04,-.07);box(hand,.05,.045,.065,'#fff0d6',x,-.075,-.09)}
 const thumb=box(hand,.065,.06,.12,'#ffedd2',-.11,-.01,0);thumb.rotation.z=-.4;
 const fingerTip=new T.Object3D();fingerTip.position.set(.065,-.095,-.58);root.add(fingerTip);
 const gun=new T.Group();gun.name='integrated-arm-cannon';root.add(gun);
 box(gun,.17,.18,.35,'#587b8c',0,0,-.12);box(gun,.19,.055,.3,'#e5eef1',0,.105,-.13);box(gun,.18,.05,.16,'#f4a44e',0,-.1,-.11);
 const barrel=mesh(gun,new T.CylinderGeometry(.061,.07,.38,16),'#c8dce3',0,0,-.43);barrel.rotation.x=Math.PI/2;
 const muzzle=mesh(gun,new T.TorusGeometry(.061,.019,6,16),'#f7b15a',0,0,-.63);muzzle.name='arm-cannon-muzzle';
 mesh(gun,new T.CircleGeometry(.043,16),'#263e50',0,0,-.645);
 for(let i=0;i<3;i++)box(gun,.03,.13,.032,'#8bdcd0',-.095,0,-.06-i*.08);
 const gunTip=new T.Object3D();gunTip.position.set(0,0,-.67);gun.add(gunTip);
 const glow=mesh(gun,new T.SphereGeometry(.035,10,8),'#fff0a1',0,0,-.685);glow.visible=false;
 const port=new T.Group();port.name='cartridge-port';port.position.set(-.09,-.15,-.14);root.add(port);box(port,.035,.15,.16,'#435b6b');const hatch=box(port,.035,.16,.17,'#e8eef0',-.025,.01,0);
 const installed=box(root,.07,.17,.075,'#d2b470',-.105,-.17,-.12);installed.name='installed-cartridge';
 let kick=0,launch=0,time=0,hold=0,deployment=0,raised=0,reloadTime=-1,ejected=false,ejectionCount=0;
 function removeSpent(p){p.mesh.parent?.remove(p.mesh);p.mesh.traverse(m=>{m.geometry?.dispose();if(m.userData.ownMaterial)m.material.dispose()})}
 function eject(){
  const g=new T.Group();g.name='ejected-cartridge';const casing=new T.Mesh(new T.BoxGeometry(.07,.16,.065),new T.MeshBasicMaterial({color:'#d8bd79'})),cap=new T.Mesh(new T.BoxGeometry(.075,.025,.07),new T.MeshBasicMaterial({color:'#537b88'}));cap.position.y=.075;for(const m of [casing,cap]){m.userData.ownMaterial=true;g.add(m)}
  root.updateWorldMatrix(true,true);g.position.copy(port.getWorldPosition(new T.Vector3()));const q=camera.getWorldQuaternion(new T.Quaternion()),velocity=new T.Vector3(-1.35,1.65,-.85).applyQuaternion(q);(camera.parent||camera).add(g);spent.push({mesh:g,velocity,life:1.15,bounced:false});ejectionCount++;callbacks.onEject?.();
 }
 function prepare(){const fresh=hold<=0&&deployment<.2;hold=1;if(fresh)callbacks.onTransform?.()}
 function reset(){kick=0;launch=0;hold=0;deployment=0;raised=0;reloadTime=-1;ejected=false;root.visible=false;for(const p of spent)removeSpent(p);spent.length=0}
 function update(dt,state,ready=false){
  if(state==='paused')return;root.visible=state==='playing';if(!root.visible)return;time+=dt;kick=Math.max(0,kick-dt);launch=Math.max(0,launch-dt);hold=Math.max(0,hold-dt);
  if(reloadTime>=0){reloadTime+=dt;hold=.7;if(!ejected&&reloadTime>=.24){ejected=true;eject()}if(reloadTime>=1.35){reloadTime=-1;ejected=false}}
  const goal=hold>0?1:0;deployment=T.MathUtils.lerp(deployment,goal,1-Math.exp(-15*dt));
  raised=T.MathUtils.lerp(raised,goal,1-Math.exp(-(goal?18:10)*dt));
  const lowered=1-raised;
  root.position.set(-.3-lowered*.09,-.27-lowered*.72+kick*.08-(reloadTime>=0?Math.sin(reloadTime/1.35*Math.PI)*.07:0),-.42+lowered*.12+kick*.13+launch*.08);root.rotation.set(-.015+lowered*.4,0,-.04-lowered*.14-(reloadTime>=0?Math.sin(reloadTime/1.35*Math.PI)*.25:0));
  root.visible=raised>.005;
  for(const shell of shells){shell.g.rotation.z=shell.side*deployment*.65;shell.g.position.x=shell.side*(.08+deployment*.03)}
  hand.rotation.x=deployment*1.6;hand.position.z=-.22+deployment*.24;hand.scale.setScalar(Math.max(.001,1-deployment*.8));hand.visible=deployment<.95;
  gun.visible=deployment>.02;gun.position.set(0,-.16,-.08-deployment*.13);gun.scale.set(Math.max(.02,deployment),Math.max(.02,deployment),.08+deployment*.92);
  glow.visible=kick>.06||ready;glow.scale.setScalar(ready?1+Math.sin(time*5)*.15:1.2);hatch.rotation.z=reloadTime>=.1&&reloadTime<1?-.85:0;installed.visible=reloadTime<.24||reloadTime>1.02;installed.position.x=-.105-(reloadTime>1.02?.18*(1-T.MathUtils.smoothstep(reloadTime,1.02,1.28)):0);
  for(let i=spent.length-1;i>=0;i--){const p=spent[i];p.life-=dt;p.velocity.y-=7.5*dt;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.rotation.x+=dt*9;p.mesh.rotation.z+=dt*6;if(p.mesh.position.y<.08&&!p.bounced){p.mesh.position.y=.08;p.velocity.y=Math.abs(p.velocity.y)*.25;p.bounced=true;p.life=Math.min(p.life,.35);callbacks.onLand?.()}if(p.life<=0){removeSpent(p);spent.splice(i,1)}}
 }
 return{root,update,prepare,fire(){kick=.15;hold=1},reload(){reloadTime=0;ejected=false;prepare()},launch(){launch=.4;kick=.18;prepare()},getTip(){root.updateWorldMatrix(true,true);return(deployment>.8?gunTip:fingerTip).getWorldPosition(new T.Vector3())},reset,get ready(){return deployment>.92&&raised>.92},get raised(){return raised},get deployment(){return deployment},get ejectionCount(){return ejectionCount},get cartridges(){return spent},get reloading(){return reloadTime>=0}};
}
