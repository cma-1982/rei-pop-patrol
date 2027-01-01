import * as T from './vendor/three.module.js';
import {makeMaze} from './maze-layout.js';
import {createRescueVehicle} from './rescue-vehicle.js';
import {gateDetail,heapDetail} from './barricade-models.js';
const ITEMS=[
 [{name:'ヒューズ',sign:'FUSE',color:'#ffa54a'},{name:'保守キー',sign:'SERVICE KEY',color:'#8edbc7'},{name:'アクセスカード',sign:'ACCESS CARD',color:'#e2bf76'}],
 [{name:'カードキー',sign:'KEY CARD',color:'#81cfe0'},{name:'制御回路',sign:'CIRCUIT',color:'#b5db94'},{name:'認証キー',sign:'SECURITY KEY',color:'#daa9e6'}],
 [{name:'歯車',sign:'GEAR',color:'#e1a86c'},{name:'操作ハンドル',sign:'HANDLE',color:'#dfc789'},{name:'封印の鍵',sign:'GATE KEY',color:'#df9990'}],
 [{name:'バスの鍵',sign:'BUS KEY',color:'#7fe0cf'},{name:'駅務室の鍵',sign:'STATION KEY',color:'#ffd88a'},{name:'非常レバー',sign:'LEVER',color:'#ff9a8a'}],
 [{name:'燃料バルブ',sign:'FUEL VALVE',color:'#ffb27a'},{name:'工場の鍵',sign:'FACTORY KEY',color:'#a8d8d0'},{name:'水門の鍵',sign:'SLUICE KEY',color:'#ffd36a'}]
];
export function createExploration(scene,obstacles,blockers){
 const root=new T.Group();scene.add(root);const owned=[];let enabled=false,checkpoints=[],vehicle=null,vehicleEntry=null,arrivalWall=null;
 function clear(){for(const e of owned){if(e.obstacle){const i=obstacles.indexOf(e.obstacle);if(i>=0)obstacles.splice(i,1)}if(e.blocker){const i=blockers.indexOf(e.blocker);if(i>=0)blockers.splice(i,1)}if(e.mesh===vehicle)e.mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});e.mesh.geometry?.dispose();e.mesh.material?.map?.dispose();e.mesh.material?.dispose();root.remove(e.mesh)}owned.length=0;checkpoints=[];vehicle=null;vehicleEntry=null;arrivalWall=null}
 function mesh(w,h,d,color,x,y,z,solid=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.8,emissive:color,emissiveIntensity:solid?0:.15}));m.position.set(x,y,z);root.add(m);const e={mesh:m};if(solid){e.obstacle={x,z,w,d};e.blocker=m;obstacles.push(e.obstacle);blockers.push(m)}owned.push(e);return e}
 function dress(e,detail){e.mesh.material.color.set('#3a414a');e.mesh.add(detail);for(const m of detail.children)owned.push({mesh:m})}
 function remove(e){if(!e)return;e.mesh.visible=false;if(e.obstacle){const i=obstacles.indexOf(e.obstacle);if(i>=0)obstacles.splice(i,1);e.obstacle=null}if(e.blocker){const i=blockers.indexOf(e.blocker);if(i>=0)blockers.splice(i,1);e.blocker=null}}
 function open(e){remove(e);e.mesh.visible=true;e.opening=true}
 function label(text,x,y,z,w,color='#f2bc79'){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas),m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:texture,transparent:true,side:T.DoubleSide}));m.position.set(x,y,z);root.add(m);owned.push({mesh:m});const set=value=>{ctx.fillStyle='#152b34';ctx.fillRect(0,0,512,128);ctx.strokeStyle=color;ctx.lineWidth=6;ctx.strokeRect(3,3,506,122);ctx.fillStyle='#fff0c5';ctx.font='bold 36px sans-serif';ctx.textAlign='center';ctx.fillText(value,256,79);texture.needsUpdate=true};set(text);return{set,hide(){m.visible=false},mesh:m}}
 function reset(index,layout){clear();enabled=index>=0&&index<ITEMS.length;if(!enabled)return;const maze=layout||makeMaze(index);
  for(let i=0;i<3;i++){const item=ITEMS[index][i],g=maze.gates[i],p=maze.items[i],gatePoint=new T.Vector3(g.gatePoint.x,0,g.gatePoint.z),itemPoint=new T.Vector3(p.x,0,p.z),gate=mesh(g.w,3.2,g.d,'#6d5650',g.x,1.6,g.z,true);
   if(i===0){gate.mesh.material.color.set('#72736c');gate.mesh.name='vehicle-barricade';vehicle=createRescueVehicle();vehicle.position.set(g.x,0,g.z+3.6);root.add(vehicle);vehicleEntry={mesh:vehicle,obstacle:{x:vehicle.position.x,z:vehicle.position.z,w:6.1,d:2.35}};obstacles.push(vehicleEntry.obstacle);owned.push(vehicleEntry)}
   dress(gate,i===0?heapDetail(g.w,item.color):gateDetail(g.w,item.color));
   const gateLabel=label((i===0?'VEHICLE / ':'')+item.sign+' REQUIRED',g.x,i===0?3.5:2.5,g.z+.78,3.3,item.color),pickup=mesh(.6,.8,.6,item.color,p.x,1.05,p.z);mesh(.9,.2,.9,'#85999c',p.x,.58,p.z);label(item.sign,p.x,2.55,p.z+.4,2.6,item.color);
   const boardPoint=i===0?vehicle.position.clone().add(new T.Vector3(0,0,2.3)):gatePoint;checkpoints.push({item,gatePoint,boardPoint,itemPoint,gate,door:null,pickup,gateLabel,seen:false,collected:false,open:false})
  }
 }
 // `hold` keeps the truck from leaving, even with the key in hand.
 function update(position,phase,dt=.04,hold=()=>false){if(!enabled)return null;for(const e of owned)if(e.opening){e.mesh.position.y+=dt*3.5;if(e.mesh.position.y>5){e.mesh.visible=false;e.opening=false}}
  for(let i=0;i<checkpoints.length;i++){const c=checkpoints[i];if(!c.collected)c.pickup.mesh.rotation.y+=dt*.8;if(!c.collected&&Math.hypot(position.x-c.itemPoint.x,position.z-c.itemPoint.z)<1.1){c.collected=true;remove(c.pickup);return{type:'item',step:i+1,name:c.item.name}}
   if(!c.open&&Math.hypot(position.x-c.boardPoint.x,position.z-c.boardPoint.z)<(i===0?1.35:2.2)){if(c.collected&&i===0&&hold()){if(!c.held){c.held=true;return{type:'held',step:1,name:c.item.name}}continue}if(c.collected){c.open=true;if(i===0){remove(c.gate);c.gateLabel.hide();if(vehicleEntry)remove(vehicleEntry)}else{open(c.gate);c.gateLabel.hide()}return{type:'opened',step:i+1,name:c.item.name}}if(!c.seen&&phase==='extract'){c.seen=true;return{type:'locked',step:i+1,name:c.item.name}}}else if(c.held&&Math.hypot(position.x-c.boardPoint.x,position.z-c.boardPoint.z)>5)c.held=false}
  return null
 }
 function goal(){const c=checkpoints.find(x=>!x.open);if(!c)return null;const step=checkpoints.indexOf(c)+1;if(c.collected||!c.seen)return{pos:c.boardPoint,title:c.collected?c.item.name+(step===1?'を車両に使う':'をゲートに使う'):(step===1?'救助車両を確認':`封鎖ゲート ${step}/3 を確認`),tag:step===1?'VEHICLE':'GATE',index:'!'};return{pos:c.itemPoint,title:`街の中で${c.item.name}を探す`,tag:'ITEM',index:'◇'}}
 function collectCheckpoint(c){c.seen=c.collected=true;remove(c.pickup)}
 function openCompletedCheckpoints(count){
  for(const c of checkpoints.slice(0,count)){collectCheckpoint(c);c.open=true;remove(c.gate);c.gateLabel.hide()}
  if(count>0&&vehicleEntry)remove(vehicleEntry);
 }
 function unlockForRetry(){openCompletedCheckpoints(checkpoints.length)}
 function parkVehicle(){const c=checkpoints[0];if(vehicle&&c){vehicle.position.set(c.gatePoint.x,0,c.gatePoint.z-10);vehicle.visible=true;if(vehicleEntry&&!vehicleEntry.obstacle){vehicleEntry.obstacle={x:vehicle.position.x,z:vehicle.position.z,w:6.1,d:2.35};obstacles.push(vehicleEntry.obstacle)}}}
 function sealArrival(){const c=checkpoints[0];if(!c||arrivalWall)return;const g=c.gate.mesh.geometry.parameters;arrivalWall=mesh(g.width,3.2,Math.max(.8,g.depth),'#777773',c.gate.mesh.position.x,1.6,c.gate.mesh.position.z,true);arrivalWall.mesh.name='arrival-wall';dress(arrivalWall,heapDetail(g.width,'#777773',true))}
 return{reset,update,goal,unlockForRetry,parkVehicle,sealArrival,collectCheckpoint,openCompletedCheckpoints,get enabled(){return enabled},get checkpoints(){return checkpoints},get gateOpen(){return checkpoints.every(c=>c.open)},get gatePoint(){return checkpoints.find(c=>!c.open)?.gatePoint||checkpoints.at(-1)?.gatePoint},get fusePoint(){return checkpoints.find(c=>!c.open)?.itemPoint||checkpoints.at(-1)?.itemPoint}};
}
