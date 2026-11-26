import {createToolArt,sampleArmPose} from './tool-art.js';
import * as T from './vendor/three.module.js';
import {MELEE_DURATION} from './melee-view.js';
// Screen-space art: gameplay muzzle and hit tests still use the camera-space anchors.
export function createArmOverlay(camera,finger,melee){
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';document.getElementById('world').append(canvas);const c=canvas.getContext('2d');const armArt=typeof Image==='undefined'?null:new Image();if(armArt)armArt.src=new URL('./rei-firstperson-arm-v1.webp',import.meta.url).href;const loadArt=file=>{if(typeof Image==='undefined')return null;const i=new Image();i.src=new URL(file,import.meta.url).href;return i},gunArt=loadArt('./rei-guns-rear-v1.webp'),meleeArt=loadArt('./rei-melee-fps-v2.webp'),kickArt=loadArt('./rei-kick-fps-v2.webp'),rotaryArt=loadArt('./rei-rotary-compact-v1.webp'),drillArt=loadArt('./rei-drill-straight-v1.webp'),rodArt=loadArt('./rei-rod-punch-v2.webp'),caseArt=loadArt('./rei-ejected-cases-v1.webp');let time=0,rotaryAngle=0,lastEjection=0,cases=[];const available=i=>i?.complete&&i.naturalWidth;function sprite(i,col,row,rows,x,y,w,h){const cw=i.naturalWidth/4,ch=i.naturalHeight/rows;c.imageSmoothingEnabled=false;c.drawImage(i,cw*col,ch*row,cw,ch,x,y,w,h)}
 const poly=(points,fill,stroke='#242936')=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=2;c.stroke()};
 const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};

 // Perspective planes widen toward the camera, with the wrist receding ahead.
 function sleeve(){
  if(armArt?.complete&&armArt.naturalWidth){c.imageSmoothingEnabled=false;const h=armArt.naturalHeight,w=armArt.naturalWidth;c.drawImage(armArt,0,h*.39,w,h*.61,-142,10,210,270);return}
  poly([[-142,245],[-48,48],[-31,10],[30,10],[65,245]],'#687280');
  poly([[-142,245],[-48,48],[-31,10],[-14,27],[-25,70],[-92,245]],'#e8e7e2');
  poly([[-92,245],[-25,70],[-14,27],[27,27],[58,245]],'#afb8c2');
  poly([[27,27],[39,62],[65,245],[27,245],[10,65]],'#535f70');
  poly([[-56,60],[-42,38],[34,40],[39,60],[-36,79]],'#303947');
  poly([[-58,61],[-43,46],[34,47],[39,60],[-39,78]],'#e69b50');
  poly([[-54,61],[-42,51],[27,51],[29,56],[-40,70]],'#ffcc87');
  poly([[-59,107],[-31,82],[15,82],[25,151],[-85,174]],'#353f4e');
  poly([[-52,110],[-26,92],[4,92],[9,139],[-69,155]],'#e49a52');
  for(let i=0;i<3;i++)poly([[-45-i*5,117+i*10],[0,103+i*13],[1,108+i*13],[-47-i*5,122+i*10]],'#745c48');
  poly([[-113,204],[-89,181],[30,161],[34,173],[-93,202]],'#8b98a8');
  poly([[-114,208],[-92,188],[30,170],[31,177],[-97,207]],'#e4e6e2');
 }
 function cannon(d,id,flash){c.save();c.scale(id==='arm'?1:1.15,Math.max(.03,d)*(id==='arm'?.6:.9));
  // Broad breech at the wrist, narrowing barrel toward the distant muzzle.
  poly([[-38,37],[-39,-5],[-17,-67],[15,-67],[37,-7],[39,37]],'#778595');
  poly([[-38,18],[-36,-7],[-17,-67],[-3,-67],[-8,-4],[-14,27]],'#d8dede');
  poly([[-14,27],[-8,-4],[-3,-67],[15,-67],[30,-8],[23,26]],'#a9b6c1');
  poly([[23,26],[30,-8],[15,-67],[25,-53],[42,-3],[39,37]],'#495868');
  poly([[-38,27],[-14,37],[39,27],[39,39],[-14,49],[-38,39]],'#e7a05a');
  poly([[-32,27],[-13,32],[29,25],[30,29],[-13,38],[-32,32]],'#ffd398');
  for(let i=0;i<3;i++)poly([[-31+i*3,-1-i*12],[-11+i*2,3-i*13],[-11+i*2,8-i*13],[-33+i*3,4-i*12]],'#596979');
  const colors={arm:'#f5ad59',rifle:'#83d6dc',shotgun:'#f4c779',heavy:'#c6a2ef'},col=colors[id]||colors.arm;
  function tube(x){poly([[x-17,-18],[x-7,-80],[x+7,-80],[x+17,-18]],'#596b7d');poly([[x-12,-21],[x-5,-77],[x,-77],[x-3,-20]],'#c0cdd3');c.fillStyle='#263441';c.beginPath();c.ellipse(x,-80,8,3,0,0,Math.PI*2);c.fill();c.strokeStyle=col;c.lineWidth=3;c.stroke()}
  if(id==='shotgun'){tube(0);const p=finger.pumping?Math.sin(Math.PI*Math.max(0,Math.min(1,(finger.pumpProgress-.15)/.7))):0;c.save();c.translate(0,p*24);poly([[-24,-10],[-20,-41],[20,-41],[24,-10]],'#7e5c46');for(let i=0;i<4;i++)box(-19+i*10,-33,5,18,'#d9ad70');c.restore();box(-19,-67,38,5,'#e7c27d')}
  else if(id==='rifle'){const spin=rotaryAngle;poly([[-29,-13],[-20,-69],[20,-69],[29,-13]],'#3e5263');for(let i=0;i<6;i++){const a=spin+i*Math.PI/3,x=Math.cos(a)*14,y=-76+Math.sin(a)*5;poly([[x-5,-18],[x-4,y],[x+4,y],[x+5,-18]],i%2?'#94a9b0':'#586c78');c.fillStyle='#1e2a35';c.beginPath();c.ellipse(x,y,3.5,2.2,0,0,Math.PI*2);c.fill()}box(-24,-50,48,5,col);box(-27,-26,54,5,'#d8e0df')}
  else if(id==='heavy'){c.save();c.translate(0,finger.recoil*65);poly([[-17,-18],[-10,-126],[10,-126],[17,-18]],'#596b7d');poly([[-9,-23],[-5,-119],[0,-119],[-2,-23]],'#cbd6d7');poly([[-17,-133],[17,-133],[15,-116],[-15,-116]],'#3c4755');for(let i=0;i<3;i++)box(-13,-130+i*4,26,2,'#aebdbe');poly([[22,-23],[25,-66],[39,-72],[43,-31]],'#3a4655');box(29,-63,8,17,col);box(30,-60,6,10,'#1f2d38');c.restore()}
  else tube(0);
  if(id==='heavy'){for(let i=0;i<3;i++){const y=-56+i*14,w=11+i*5;poly([[-w,y],[0,y+4],[w,y],[w+1,y+5],[0,y+10],[-w-1,y+5]],col)}}
  if(flash){c.globalAlpha=Math.min(1,flash*10);poly([[-20,-84],[-9,-93],[0,-124],[9,-94],[22,-85],[8,-80],[0,-65],[-9,-80]],'#ffc06d','#ffb668');box(-4,-97,8,19,'#fff0c0')}c.restore()
 }
 function hand(){poly([[-25,28],[-30,-7],[-20,-34],[16,-36],[29,-16],[27,24]],'#d4d7d8');box(-21,-16,41,17,'#454b58');for(let i=0;i<4;i++){box(-20+i*10,-22,8,15,'#ece7df');box(-19+i*10,-7,7,6,'#858b95')}box(-17,13,32,8,'#e89d50')}
 const tools=createToolArt(c,poly,box);let ejectOrigin={x:0,y:0};
 function weapon(id,p){const deploy=Math.max(.02,Math.min(1,p/.2,(1-p)/.17));c.save();c.scale(deploy,deploy);tools.draw(id,time);c.restore()}
 function wrist(deployment){for(const side of [-1,1]){const x=side*(26+deployment*11);poly([[x-side*9,5],[x+side*10,12],[x+side*10,43],[x-side*10,36]],side<0?'#dce2df':'#8393a3');poly([[x-side*9,32],[x+side*10,38],[x+side*10,45],[x-side*10,39]],'#efad67')}}
 function reloadPort(progress,reloading){poly([[-42,38],[-22,43],[-25,78],[-49,72]],'#293b4b');if(!reloading||progress<.18||progress>.75){const slide=reloading?Math.max(0,1-(progress-.75)/.2):0;c.save();c.translate(-slide*100,slide*28);poly([[-41,40],[-24,45],[-27,74],[-46,70]],'#cfb279');poly([[-41,40],[-24,45],[-24,51],[-42,47]],'#80a8b5');c.restore()}}
 return{update(dt,state,id='arm',moving=false,rotarySpeed=0){
  finger.root.visible=false;melee.root.visible=false;melee.armRoot.visible=false;for(const shell of finger.cartridges)shell.mesh.visible=false;
  const w=innerWidth,h=innerHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}c.clearRect(0,0,w,h);if(state!=='playing'&&state!=='paused'){cases=[];return}if(state!=='paused'){time+=dt;rotaryAngle+=dt*(id==='rifle'?25*rotarySpeed:0)}
  const scale=Math.min(w/960,h/620),sway=moving?Math.sin(time*10)*4:Math.sin(time*2)*1.3;
  if(finger.raised>.005){const tip=finger.getTip().project(camera),mx=(tip.x+1)*w/2,my=(1-tip.y)*h/2;
   const angle=.2+Math.sin(time*2)*.008+(finger.reloading?Math.sin(finger.reloadProgress*Math.PI)*-.35:0);c.save();c.translate(mx,my);c.scale(scale,scale);c.rotate(angle);c.translate(sway,48);if(available(gunArt)){const row={arm:0,rifle:1,shotgun:2,heavy:3}[id]??0,col=finger.deployment<.75?0:finger.recoil>.075?2:(finger.reloading||finger.pumping)?3:1;if(id==='rifle'&&available(rotaryArt)){const firing=rotarySpeed>.01,frame=0;sprite(rotaryArt,frame,0,1,-150,-100,280,290);if(firing){
// Animate pieces sampled from the original barrels, keeping the illustrated collars in place.
const iw=rotaryArt.naturalWidth,ih=rotaryArt.naturalHeight,cw=iw/4;
for(const [y,height,left,right] of [[-29,12,-17,54],[1,14,-32,60]]){
 for(let j=0;j<3;j++){const x=left+(right-left)*j/3,width=(right-left)/3,shift=Math.sin(rotaryAngle+j*Math.PI*2/3)*6;c.save();c.beginPath();c.rect(x,y,width,height);c.clip();c.globalAlpha=.85;c.drawImage(rotaryArt,0,0,cw,ih,-150+shift,-100,280,290);c.restore()}
}
// The orange markings travel across both illustrated collars as the cluster turns.
for(const [y,height,left,width] of [[-48,13,5,42],[-16,14,-10,58]]){const shift=Math.sin(rotaryAngle)*8;c.save();c.beginPath();c.rect(left,y,width,height);c.clip();c.globalAlpha=.92;c.drawImage(rotaryArt,0,0,cw,ih,-150+shift,-100,280,290);c.restore()}
}}else sprite(gunArt,col,row,4,-150,-140,280,330)}else{sleeve();c.save();c.translate(0,20);c.rotate(finger.deployment*.45);c.scale(1,Math.max(.08,1-finger.deployment));hand();c.restore();cannon(finger.deployment,id,finger.recoil);wrist(finger.deployment);reloadPort(finger.reloadProgress,finger.reloading)}c.restore();const ex=-40+sway,ey=103;ejectOrigin={x:mx+(Math.cos(angle)*ex-Math.sin(angle)*ey)*scale,y:my+(Math.sin(angle)*ex+Math.cos(angle)*ey)*scale}}
  if(melee.remaining>0&&melee.current.id==='kick'){const p=1-melee.remaining/MELEE_DURATION,reach=Math.sin(Math.PI*Math.min(1,p*1.15));c.save();c.translate(w*(.62-.12*reach),h*(1.18-.38*reach));c.scale(scale,scale);c.rotate(-.35);if(available(kickArt))sprite(kickArt,Math.min(3,Math.floor(p*4)),0,1,-145,-200,290,290);else{poly([[-45,180],[-30,-40],[30,-40],[60,180]],'#657381');poly([[-35,-30],[-45,-90],[-25,-125],[38,-125],[55,-90],[35,-25]],'#e7e9e4')}const frame=Math.min(3,Math.floor(p*4)),bladeY=[-51,-115,-158,-87][frame],deploy=Math.max(0,Math.min(1,p*6,(1-p)*7));c.save();c.translate(0,bladeY);c.scale(deploy,deploy);poly([[-28,18],[-24,-4],[24,-4],[28,18]],'#e49a52');const teeth=Array.from({length:40},(_,i)=>{const a=i*Math.PI/20+time*35,r=i%2?32:39;return[Math.cos(a)*r,Math.sin(a)*r*.85]});poly(teeth,'#cad6d7','#435360');for(let i=0;i<5;i++){const a=time*35+i*Math.PI*2/5;c.strokeStyle=i%2?'#f5f4d9':'#718899';c.lineWidth=3;c.beginPath();c.moveTo(Math.cos(a)*9,Math.sin(a)*8);c.lineTo(Math.cos(a)*29,Math.sin(a)*25);c.stroke()}c.fillStyle='#526678';c.beginPath();c.ellipse(0,0,9,8,0,0,Math.PI*2);c.fill();c.fillStyle='#f0aa5c';c.fillRect(-3,-3,6,6);c.restore();c.restore()}else if(melee.remaining>0){const p=1-melee.remaining/MELEE_DURATION,id=melee.current.id,pose=sampleArmPose(id,p);c.save();c.translate(w*pose.x,h*pose.y);c.scale(scale*1.25*pose.scale,scale*1.25*pose.scale);c.rotate(pose.angle);if(id==='rod'&&available(rodArt)){sprite(rodArt,Math.min(3,Math.floor(p*4)),0,1,-155,-200,310,310)}else if(id==='drill'&&available(drillArt)){sprite(drillArt,Math.min(3,Math.floor(p*4)),0,1,-155,-200,310,310)}else if(available(meleeArt)){const row={chainsaw:0,drill:1,hammer:2,circular:3}[id]??2;sprite(meleeArt,Math.min(3,Math.floor(p*4)),row,4,-155,-200,310,310)}else{c.save();c.scale(-1,1);sleeve();c.restore();hand();weapon(id,p)}if(['drill','chainsaw','circular'].includes(id)){c.save();c.globalAlpha=.28+.12*Math.sin(time*40);c.strokeStyle='#ffe6b0';c.lineWidth=2;const phase=(time*180)%30;if(id==='circular'){for(let j=0;j<3;j++){c.beginPath();c.ellipse(0,-91,65+j*9,87+j*8,0,phase*.03+j*1.9,phase*.03+j*1.9+1.05);c.stroke()}}else{for(let side of [-1,1])for(let j=0;j<3;j++){const x=side*(48+j*9),y=-145+((phase+j*19)%55);c.beginPath();c.moveTo(x,y);c.lineTo(x-side*4,y+20+j*3);c.stroke()}}c.restore()}c.restore()}
  if(finger.ejectionCount!==lastEjection){if(finger.ejectionCount>lastEjection)for(let n=0;n<finger.ejectionCount-lastEjection;n++)cases.push({x:ejectOrigin.x,y:ejectOrigin.y,vx:finger.lastEjectionType==='cartridge'?-45:-800-Math.random()*160,vy:finger.lastEjectionType==='cartridge'?60:-160-Math.random()*70,life:1,angle:Math.random()*.3,type:finger.lastEjectionType});lastEjection=finger.ejectionCount}
  for(const shell of cases){if(state!=='paused'){shell.life-=dt;shell.x+=shell.vx*dt;shell.y+=shell.vy*dt;shell.vy+=(shell.type==='cartridge'?1400:2400)*dt;shell.angle+=dt*(shell.type==='cartridge'?1.2:3)}c.save();c.translate(shell.x,shell.y);c.rotate(shell.angle);if(available(caseArt)){const crop=shell.type==='cartridge'?[0,.285]:shell.type==='rifle'?[.30,.49]:shell.type==='shotgun'?[.51,.69]:[.72,1],iw=caseArt.naturalWidth,ih=caseArt.naturalHeight,w=shell.type==='cartridge'?155:shell.type==='shotgun'?100:shell.type==='rifle'?65:105,sw=iw*(crop[1]-crop[0]),sy=ih*.32,sh=ih*.39,h=w*sh/sw;c.imageSmoothingEnabled=false;c.drawImage(caseArt,iw*crop[0],sy,sw,sh,-w/2,-h/2,w,h)}else{const size=shell.type==='cartridge'?10:3*(shell.type==='shotgun'?1.7:shell.type==='rifle'?.6:shell.type==='heavy'?1.2:1);c.scale(size,size);if(shell.type==='cartridge'){poly([[-6,-12],[4,-12],[6,-8],[6,12],[-6,12]],'#d9e2e1');box(-6,-3,12,6,'#e79d50');box(-4,-10,8,4,'#609da9');box(-5,7,10,3,'#475d70')}else{poly([[-6,-12],[6,-12],[6,12],[-6,12]],shell.type==='shotgun'?'#b64e40':'#ccb17a');box(-6,8,12,4,'#e1bd75')}};c.restore()}cases=cases.filter(s=>s.life>0)
 }};
}
