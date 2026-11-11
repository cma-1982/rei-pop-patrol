import * as T from './vendor/three.module.js';

// Shibuya's control room and gate share the same collision lists as the street.
export function createExploration(scene,obstacles,blockers){
 const root=new T.Group();scene.add(root);const owned=[];let enabled=false,gate,door,fuse,gateLabel,gateSeen=false,hasFuse=false,gateOpen=false;
 const gatePoint=new T.Vector3(-4.5,0,-41),fusePoint=new T.Vector3(4.5,0,-31);
 function clear(){for(const entry of owned){if(entry.obstacle){const i=obstacles.indexOf(entry.obstacle);if(i>=0)obstacles.splice(i,1)}if(entry.blocker){const i=blockers.indexOf(entry.blocker);if(i>=0)blockers.splice(i,1)}entry.mesh.geometry.dispose();entry.mesh.material.map?.dispose();entry.mesh.material.dispose();root.remove(entry.mesh)}owned.length=0;gate=door=fuse=gateLabel=null}
 function mesh(w,h,d,color,x,y,z,solid=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.8,emissive:color,emissiveIntensity:color==='#ffa54a'?.45:0}));m.position.set(x,y,z);root.add(m);const entry={mesh:m};if(solid){entry.obstacle={x,z,w,d};entry.blocker=m;obstacles.push(entry.obstacle);blockers.push(m)}owned.push(entry);return entry}
 function remove(entry){if(!entry)return;entry.mesh.visible=false;if(entry.obstacle){let i=obstacles.indexOf(entry.obstacle);if(i>=0)obstacles.splice(i,1);entry.obstacle=null}if(entry.blocker){let i=blockers.indexOf(entry.blocker);if(i>=0)blockers.splice(i,1);entry.blocker=null}}
 function open(entry){remove(entry);entry.mesh.visible=true;entry.opening=true}
 function label(text,x,y,z,w){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas),m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:texture,transparent:true,side:T.DoubleSide}));m.position.set(x,y,z);root.add(m);owned.push({mesh:m});const set=value=>{ctx.fillStyle='#152b34';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#f2bc79';ctx.lineWidth=6;ctx.strokeRect(3,3,506,122);ctx.fillStyle='#fff0c5';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.fillText(value,256,79);texture.needsUpdate=true};set(text);return{set}}
 function detail(parent,w,h,d,color,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.7}));m.position.set(x,y,z);parent.mesh.add(m);owned.push({mesh:m})}
 function reset(index){clear();enabled=index===0;gateSeen=hasFuse=gateOpen=false;if(!enabled)return;
  // A side room has a northern entrance and a locked southern shortcut.
  mesh(.45,2.8,7.2,'#44515b',2.15,1.4,-31.4,true);
  door=mesh(2.2,2.5,.5,'#aa7652',4.5,1.25,-35.2,true);
  // The wall around the shortcut leaves a doorway when the shutter opens.
  mesh(1.25,2.8,.45,'#58616a',2.85,1.4,-35.2,true);mesh(1.25,2.8,.45,'#58616a',6.15,1.4,-35.2,true);
  gate=mesh(14,3.2,.6,'#6d5650',0,1.6,-43,true);for(let i=0;i<9;i++){const stripe=new T.Mesh(new T.BoxGeometry(.55,1.5,.05),new T.MeshStandardMaterial({color:i%2?'#d4a361':'#293a42'}));stripe.position.set(-6+i*1.5,0,.32);stripe.rotation.z=-.35;gate.mesh.add(stripe);owned.push({mesh:stripe})}mesh(.8,.9,.3,'#f4aa54',-4.5,1.2,-42.62);gateLabel=label('FUSE REQUIRED',-4.5,2.45,-42.62,2.4);fuse=mesh(.45,.75,.45,'#ffa54a',fusePoint.x,1.05,fusePoint.z);detail(fuse,.49,.11,.49,'#c8d8da',0,.37,0);detail(fuse,.49,.11,.49,'#738d95',0,-.37,0);detail(fuse,.27,.25,.03,'#b6f3d2',0,0,.24);
  mesh(.9,.2,.7,'#85999c',fusePoint.x,.58,fusePoint.z);label('CONTROL ROOM',4.5,2.55,-27.75,2.6);mesh(1.1,.8,.32,'#45545b',5.25,.9,-33.2);mesh(.75,.35,.04,'#8bc8b5',5.25,1.15,-33.01);
 }
 function update(position,phase,dt=.04){if(!enabled)return null;for(const e of owned)if(e.opening){e.mesh.position.y+=dt*3.5;if(e.mesh.position.y>5){e.mesh.visible=false;e.opening=false}}if(fuse&&!hasFuse)fuse.mesh.rotation.y+=dt*.8;
  if(!hasFuse&&Math.hypot(position.x-fusePoint.x,position.z-fusePoint.z)<1.1){hasFuse=true;remove(fuse);open(door);return'fuse'}
  const distance=Math.hypot(position.x-gatePoint.x,position.z-gatePoint.z);if(!gateOpen&&distance<2.2){if(hasFuse){gateOpen=true;open(gate);gateLabel.set('GATE OPEN');return'opened'}if(!gateSeen&&phase==='extract'){gateSeen=true;return'locked'}}return null}
 function goal(){if(!enabled||gateOpen)return null;if(hasFuse||!gateSeen)return{pos:gatePoint,title:hasFuse?'ヒューズをゲートに使う':'封鎖ゲートを確認',tag:'GATE',index:'!'};return{pos:fusePoint,title:'制御室でヒューズを探す',tag:'FUSE',index:'◇'}}
 function unlockForRetry(){if(!enabled)return;gateSeen=hasFuse=gateOpen=true;remove(fuse);remove(door);remove(gate);gateLabel.set('GATE OPEN')}
 return{reset,update,goal,unlockForRetry,get enabled(){return enabled},get hasFuse(){return hasFuse},get gateOpen(){return gateOpen},get gateSeen(){return gateSeen},gatePoint,fusePoint};
}
