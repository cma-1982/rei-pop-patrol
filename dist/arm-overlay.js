import * as T from './vendor/three.module.js';
// Screen-space art: gameplay muzzle and hit tests still use the camera-space anchors.
export function createArmOverlay(camera,finger,melee){
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';document.getElementById('world').append(canvas);const c=canvas.getContext('2d');let time=0,lastEjection=0,cases=[];
 const poly=(points,fill,stroke='#242936')=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=2;c.stroke()};
 const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
 function sleeve(){poly([[-48,225],[-39,45],[-31,10],[31,10],[48,225]],'#59616c');poly([[-40,222],[-31,51],[-23,29],[24,29],[38,222]],'#c7cbd1');poly([[-40,222],[-31,51],[-23,29],[-13,34],[-19,222]],'#f0ece5');poly([[17,32],[31,45],[43,220],[25,220]],'#858d9a');box(-35,43,68,17,'#e58f40');box(-27,47,50,5,'#ffc17c');box(-18,73,35,58,'#343b49');box(-11,81,21,37,'#eb9c4f');for(let i=0;i<3;i++)box(-10,88+i*9,18,3,'#56483d');box(-30,144,56,9,'#8e969f');box(-29,155,55,5,'#ede8df')}
 function cannon(d,id,flash){c.save();c.scale(1,Math.max(.03,d));poly([[-31,32],[-29,-42],[-19,-61],[21,-61],[31,-40],[33,32]],'#9ba4b0');poly([[-28,16],[-27,-40],[-17,-54],[3,-54],[4,19]],'#e2e4e3');poly([[5,-53],[22,-48],[30,-32],[30,21],[8,22]],'#646e7c');box(-28,20,60,11,'#f0a454');for(let i=0;i<3;i++)box(-26,-20+i*9,12,4,'#eaa05b');
 const colors={arm:'#f5ad59',rifle:'#83d6dc',shotgun:'#f4c779',heavy:'#c6a2ef'},col=colors[id]||colors.arm;
 if(id==='shotgun'){for(const x of [-14,14]){poly([[x-12,-26],[x-10,-78],[x+9,-78],[x+12,-26]],'#8894a0');c.fillStyle='#252c38';c.beginPath();c.ellipse(x,-77,10,6,0,0,Math.PI*2);c.fill();c.strokeStyle=col;c.stroke()}}
 else{poly([[-14,-29],[-11,-80],[11,-80],[15,-29]],'#788592');box(-7,-74,6,40,'#d8dcde');c.fillStyle='#242a35';c.beginPath();c.ellipse(0,-80,12,7,0,0,Math.PI*2);c.fill();c.strokeStyle=col;c.lineWidth=4;c.stroke();if(id==='rifle'){box(-8,-99,16,17,col);box(-4,-96,8,12,'#293747')}if(id==='heavy'){for(let i=0;i<3;i++){box(-21,-63+i*12,42,6,col);box(-17,-61+i*12,34,2,'#f2e2ee')}}}
 if(flash){c.globalAlpha=Math.min(1,flash*10);poly([[-20,-84],[-9,-93],[0,-124],[9,-94],[22,-85],[8,-80],[0,-65],[-9,-80]],'#ffc06d','#ffb668');box(-4,-97,8,19,'#fff0c0')}c.restore()}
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
   c.save();c.translate(mx,my);c.scale(scale,scale);c.rotate(-.16+Math.sin(time*2)*.008+(finger.reloading?Math.sin(finger.reloadProgress*Math.PI)*-.35:0));c.translate(sway,80);sleeve();hand();cannon(finger.deployment,id,finger.recoil);c.restore()}
  if(melee.remaining>0){const p=1-melee.remaining/.74,id=melee.current.id,swing=Math.sin(Math.min(1,Math.max(0,(p-.18)/.5))*Math.PI/2);c.save();c.translate(w*(.78-.23*swing),h*(.92-.22*Math.sin(p*Math.PI)));c.scale(scale*1.25,scale*1.25);c.rotate(id==='drill'?-.05:id==='hammer'?-.65+1.25*swing:.65-1.3*swing);sleeve();hand();weapon(id,p);c.restore()}
  if(finger.ejectionCount!==lastEjection){if(finger.ejectionCount>lastEjection)cases.push({x:w*.3,y:h*.66,vx:-230,vy:-190,life:1,angle:0});lastEjection=finger.ejectionCount}
  for(const shell of cases){if(state!=='paused'){shell.life-=dt;shell.x+=shell.vx*dt;shell.y+=shell.vy*dt;shell.vy+=650*dt;shell.angle+=dt*8}c.save();c.translate(shell.x,shell.y);c.rotate(shell.angle);poly([[-6,-12],[6,-12],[6,12],[-6,12]],'#ccb17a');box(-6,-12,12,4,'#667c89');c.restore()}cases=cases.filter(s=>s.life>0)
 }};
}
