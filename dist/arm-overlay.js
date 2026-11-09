import * as T from './vendor/three.module.js';
// Screen-space art: gameplay muzzle and hit tests still use the camera-space anchors.
export function createArmOverlay(camera,finger,melee){
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';document.getElementById('world').append(canvas);const c=canvas.getContext('2d');let time=0,lastEjection=0,cases=[];
 const poly=(points,fill,stroke='#242936')=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=2;c.stroke()};
 const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};

 // Perspective planes widen toward the camera, with the wrist receding ahead.
 function sleeve(){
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
 function cannon(d,id,flash){c.save();c.scale(1,Math.max(.03,d)*.6);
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
  if(id==='shotgun'){tube(-11);tube(11)}else tube(0);
  if(id==='rifle'){poly([[-10,-32],[-5,-65],[5,-65],[10,-32]],'#c1dade');box(-4,-52,8,14,col);box(-2,-48,4,7,'#304351')}
  if(id==='heavy'){for(let i=0;i<3;i++){const y=-56+i*14,w=11+i*5;poly([[-w,y],[0,y+4],[w,y],[w+1,y+5],[0,y+10],[-w-1,y+5]],col)}}
  if(flash){c.globalAlpha=Math.min(1,flash*10);poly([[-20,-84],[-9,-93],[0,-124],[9,-94],[22,-85],[8,-80],[0,-65],[-9,-80]],'#ffc06d','#ffb668');box(-4,-97,8,19,'#fff0c0')}c.restore()
 }
 function hand(){poly([[-25,28],[-30,-7],[-20,-34],[16,-36],[29,-16],[27,24]],'#d4d7d8');box(-21,-16,41,17,'#454b58');for(let i=0;i<4;i++){box(-20+i*10,-22,8,15,'#ece7df');box(-19+i*10,-7,7,6,'#858b95')}box(-17,13,32,8,'#e89d50')}
 function weapon(id,p){const deploy=Math.min(1,p/.2,(1-p)/.17);c.save();c.scale(Math.max(.02,deploy),Math.max(.02,deploy));
 if(id==='hammer'){poly([[-13,42],[-12,-124],[12,-124],[14,42]],'#596473');box(-14,-4,29,36,'#e79c50');poly([[-83,-160],[70,-160],[83,-142],[83,-83],[-83,-83]],'#8798a9');poly([[-83,-160],[-52,-174],[67,-174],[70,-160]],'#c9d1d6');box(-83,-153,19,67,'#d8deda');box(61,-153,22,67,'#d8deda');box(-17,-158,35,73,'#e8a253');box(-10,-145,21,45,'#fbc482')}
 if(id==='drill'){poly([[-29,28],[-35,-74],[-23,-94],[24,-94],[36,-73],[29,28]],'#8f9da9');box(-26,-72,51,17,'#ed9f50');poly([[-23,-95],[0,-229],[23,-95]],'#c8d2d7');for(let i=0;i<10;i++){const y=-105-i*11,w=21*(1-i/12),shift=Math.sin(time*65+i)*4;poly([[-w,y+shift],[w,y-8+shift],[w-2,y-2+shift],[-w+2,y+6+shift]],'#677787')}}
 if(id==='chainsaw'){poly([[-37,32],[-42,-51],[-30,-72],[31,-72],[41,-51],[36,32]],'#e8a052');poly([[-24,-56],[-24,-213],[-12,-234],[13,-234],[26,-213],[26,-56]],'#a5b0ba');box(-12,-211,24,147,'#657381');for(let i=0;i<14;i++){const y=-66-((i*12+time*160)%157);box(-29,y,9,7,'#e7e9df');box(23,y,9,7,'#e7e9df')}box(-31,-34,62,13,'#343d49');box(-23,-8,46,7,'#ffc77d')}
 if(id==='circular'){poly([[-35,32],[-36,-80],[24,-101],[39,-80],[31,32]],'#e4a054');c.save();c.translate(0,-119);c.rotate(time*40);poly(Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2,r=i%2?64:74;return[Math.cos(a)*r,Math.sin(a)*r]}),'#c1cbd3');c.fillStyle='#7b8d9e';c.beginPath();c.arc(0,0,24,0,Math.PI*2);c.fill();box(-8,-8,16,16,'#eda85a');c.restore()}
 c.restore()}
 return{update(dt,state,id='arm',moving=false){
  finger.root.visible=false;melee.root.visible=false;melee.armRoot.visible=false;for(const shell of finger.cartridges)shell.mesh.visible=false;
  const w=innerWidth,h=innerHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}c.clearRect(0,0,w,h);if(state!=='playing'&&state!=='paused'){cases=[];return}if(state!=='paused')time+=dt;
  const scale=Math.min(w/960,h/620),sway=moving?Math.sin(time*10)*4:Math.sin(time*2)*1.3;
  if(finger.raised>.005){const tip=finger.getTip().project(camera),mx=(tip.x+1)*w/2,my=(1-tip.y)*h/2;
   c.save();c.translate(mx,my);c.scale(scale,scale);c.rotate(.2+Math.sin(time*2)*.008+(finger.reloading?Math.sin(finger.reloadProgress*Math.PI)*-.35:0));c.translate(sway,48);sleeve();hand();cannon(finger.deployment,id,finger.recoil);c.restore()}
  if(melee.remaining>0){const p=1-melee.remaining/.74,id=melee.current.id,swing=Math.sin(Math.min(1,Math.max(0,(p-.18)/.5))*Math.PI/2);c.save();c.translate(w*(.78-.23*swing),h*(.92-.22*Math.sin(p*Math.PI)));c.scale(scale*1.25,scale*1.25);c.rotate(id==='drill'?-.05:id==='hammer'?-.65+1.25*swing:.65-1.3*swing);c.save();c.scale(-1,1);sleeve();c.restore();hand();weapon(id,p);c.restore()}
  if(finger.ejectionCount!==lastEjection){if(finger.ejectionCount>lastEjection)cases.push({x:w*.3,y:h*.66,vx:-230,vy:-190,life:1,angle:0});lastEjection=finger.ejectionCount}
  for(const shell of cases){if(state!=='paused'){shell.life-=dt;shell.x+=shell.vx*dt;shell.y+=shell.vy*dt;shell.vy+=650*dt;shell.angle+=dt*8}c.save();c.translate(shell.x,shell.y);c.rotate(shell.angle);poly([[-6,-12],[6,-12],[6,12],[-6,12]],'#ccb17a');box(-6,-12,12,4,'#667c89');c.restore()}cases=cases.filter(s=>s.life>0)
 }};
}
