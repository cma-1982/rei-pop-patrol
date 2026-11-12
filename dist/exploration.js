import * as T from './vendor/three.module.js';

const ITEMS=[
 [{name:'ヒューズ',sign:'FUSE',color:'#ffa54a'},{name:'保守キー',sign:'SERVICE KEY',color:'#8edbc7'},{name:'アクセスカード',sign:'ACCESS CARD',color:'#e2bf76'}],
 [{name:'カードキー',sign:'KEY CARD',color:'#81cfe0'},{name:'制御回路',sign:'CIRCUIT',color:'#b5db94'},{name:'認証キー',sign:'SECURITY KEY',color:'#daa9e6'}],
 [{name:'歯車',sign:'GEAR',color:'#e1a86c'},{name:'操作ハンドル',sign:'HANDLE',color:'#dfc789'},{name:'封印の鍵',sign:'GATE KEY',color:'#df9990'}]
];
export function createExploration(scene,obstacles,blockers){
 const root=new T.Group();scene.add(root);const owned=[];let enabled=false,checkpoints=[];
 function clear(){for(const e of owned){if(e.obstacle){const i=obstacles.indexOf(e.obstacle);if(i>=0)obstacles.splice(i,1)}if(e.blocker){const i=blockers.indexOf(e.blocker);if(i>=0)blockers.splice(i,1)}e.mesh.geometry.dispose();e.mesh.material.map?.dispose();e.mesh.material.dispose();root.remove(e.mesh)}owned.length=0;checkpoints=[]}
 function mesh(w,h,d,color,x,y,z,solid=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.8,emissive:color,emissiveIntensity:solid?0:.15}));m.position.set(x,y,z);root.add(m);const e={mesh:m};if(solid){e.obstacle={x,z,w,d};e.blocker=m;obstacles.push(e.obstacle);blockers.push(m)}owned.push(e);return e}
 function remove(e){if(!e)return;e.mesh.visible=false;if(e.obstacle){const i=obstacles.indexOf(e.obstacle);if(i>=0)obstacles.splice(i,1);e.obstacle=null}if(e.blocker){const i=blockers.indexOf(e.blocker);if(i>=0)blockers.splice(i,1);e.blocker=null}}
 function open(e){remove(e);e.mesh.visible=true;e.opening=true}
 function label(text,x,y,z,w,faceSouth=false){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas),m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:texture,transparent:true,side:T.DoubleSide}));m.position.set(x,y,z);if(faceSouth)m.rotation.y=Math.PI;root.add(m);owned.push({mesh:m});const set=value=>{ctx.fillStyle='#152b34';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#f2bc79';ctx.lineWidth=6;ctx.strokeRect(3,3,506,122);ctx.fillStyle='#fff0c5';ctx.font='bold 36px sans-serif';ctx.textAlign='center';ctx.fillText(value,256,79);texture.needsUpdate=true};set(text);return{set}}
 function detail(parent,w,h,d,color,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.7}));m.position.set(x,y,z);parent.mesh.add(m);owned.push({mesh:m})}
 function reset(index){clear();enabled=index>=0&&index<ITEMS.length;if(!enabled)return;
  for(let i=0;i<3;i++){const offset=i*84,side=index===1?-1:1,item=ITEMS[index][i],gatePoint=new T.Vector3(-4.5*side,0,-41-offset),itemPoint=new T.Vector3(1*side,0,-17-offset);mesh(.45,2.8,22,'#44515b',-.9*side,1.4,-24-offset,true);mesh(6.6,.18,22,'#343b45',2.3*side,3.12,-24-offset);for(const z of [-31,-25,-19]){const lamp=mesh(1.25,.08,.22,'#ffe0a0',2.3*side,2.98,z-offset);lamp.mesh.material.emissiveIntensity=1.4}for(let j=0;j<3;j++){const inner=(j===1)!==(i%2===1);mesh(inner?3.7:2.9,2.2,.4,inner?'#6b625d':'#59616a',(inner?.95:4.05)*side,1.1,[-30,-24,-20][j]-offset,true)}const door=mesh(6.3,2.5,.5,'#aa7652',2.3*side,1.25,-12.8-offset,true);
   const gate=mesh(14,3.2,.6,'#6d5650',0,1.6,-43-offset,true);for(let n=0;n<9;n++){const stripe=new T.Mesh(new T.BoxGeometry(.55,1.5,.05),new T.MeshStandardMaterial({color:n%2?'#d4a361':'#293a42'}));stripe.position.set(-6+n*1.5,0,.32);stripe.rotation.z=-.35;gate.mesh.add(stripe);owned.push({mesh:stripe})}
   mesh(.8,.9,.3,'#f4aa54',-4.5*side,1.2,-42.62-offset);const gateLabel=label(item.sign+' REQUIRED',-4.5*side,2.45,-42.62-offset,2.7),pickup=mesh(.45,.75,.45,item.color,itemPoint.x,1.05,itemPoint.z);detail(pickup,.49,.11,.49,'#c8d8da',0,.37,0);detail(pickup,.49,.11,.49,'#738d95',0,-.37,0);detail(pickup,.27,.25,.03,'#b6f3d2',0,0,.24);mesh(.9,.2,.7,'#85999c',itemPoint.x,.58,itemPoint.z);label(item.sign,1*side,2.55,-16.4-offset,2.6,true);mesh(1.1,.8,.32,'#45545b',1.7*side,.9,-15.2-offset);mesh(.75,.35,.04,'#8bc8b5',1.7*side,1.15,-15.01-offset);
   checkpoints.push({item,gatePoint,itemPoint,gate,door,pickup,gateLabel,seen:false,collected:false,open:false});
  }
 }
 function update(position,phase,dt=.04){if(!enabled)return null;for(const e of owned)if(e.opening){e.mesh.position.y+=dt*3.5;if(e.mesh.position.y>5){e.mesh.visible=false;e.opening=false}}
  for(let i=0;i<checkpoints.length;i++){const c=checkpoints[i];if(!c.collected)c.pickup.mesh.rotation.y+=dt*.8;if(!c.collected&&Math.hypot(position.x-c.itemPoint.x,position.z-c.itemPoint.z)<1.1){c.collected=true;remove(c.pickup);open(c.door);return{type:'item',step:i+1,name:c.item.name}}
   if(!c.open&&Math.hypot(position.x-c.gatePoint.x,position.z-c.gatePoint.z)<2.2){if(c.collected){c.open=true;open(c.gate);c.gateLabel.set('GATE OPEN');return{type:'opened',step:i+1,name:c.item.name}}if(!c.seen&&phase==='extract'){c.seen=true;return{type:'locked',step:i+1,name:c.item.name}}}}
  return null
 }
 function goal(){const c=checkpoints.find(x=>!x.open);if(!c)return null;const step=checkpoints.indexOf(c)+1;if(c.collected||!c.seen)return{pos:c.gatePoint,title:c.collected?c.item.name+'をゲートに使う':`封鎖ゲート ${step}/3 を確認`,tag:'GATE',index:'!'};return{pos:c.itemPoint,title:`建物内で${c.item.name}を探す`,tag:'ITEM',index:'◇'}}
 function unlockForRetry(){for(const c of checkpoints){c.seen=c.collected=c.open=true;remove(c.pickup);remove(c.door);remove(c.gate);c.gateLabel.set('GATE OPEN')}}
 return{reset,update,goal,unlockForRetry,get enabled(){return enabled},get checkpoints(){return checkpoints},get gateOpen(){return checkpoints.every(c=>c.open)},get gatePoint(){return checkpoints.find(c=>!c.open)?.gatePoint||checkpoints.at(-1)?.gatePoint},get fusePoint(){return checkpoints.find(c=>!c.open)?.itemPoint||checkpoints.at(-1)?.itemPoint}};
}
