export function createPortrait(canvas,label){
 canvas.width=128;canvas.height=128;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const image=file=>{if(typeof Image==='undefined')return null;const i=new Image();i.src=new URL(file,import.meta.url).href;return i},bust=image('./rei-bust-actions.png'),extra=image('./rei-actions.png'),meleeSheet=image('./rei-melee-actions.png');
 let active='idle',started=0,until=0,lastTime=0,clock=0,previous='',lastFrame=-1,activeWeapon='hammer';
 const duration={shot:.36,melee:.74,hurt:.64,reload:1.35,heal:.75,rescue:.8,missile:1,jump:.4,head:.4};
 const titles={idle:'READY',walk:'MOVING',shot:'FIRE!',melee:'MELEE',hurt:'DAMAGE',reload:'RELOADING',heal:'REPAIRED',rescue:'RESCUED',missile:'MISSILE!',jump:'JUMP',head:'HEADSHOT',lost:'REBOOT',won:'MISSION CLEAR'};
 function update(v){
  const dt=Math.max(0,Math.min(.2,v.t-lastTime));lastTime=v.t;if(v.mode!=='paused')clock+=dt;
  const requested=v.mode==='lost'?'lost':v.mode==='won'?'won':v.hurt>.42?'hurt':v.event==='missile'?'missile':v.event==='rescue'?'rescue':v.event==='heal'?'heal':v.melee>0?'melee':v.reload>0?'reload':(v.firing||v.shot>.02)?'shot':v.event==='headshot'?'head':v.jump>.1?'jump':v.moving?'walk':'idle';
  if(v.mode==='intro'){active='idle';until=0;started=clock}
  else if(v.mode!=='paused'&&(v.mode==='lost'||v.mode==='won'||clock>=until)){
   if(requested!==active||(duration[requested]&&requested!==previous)){active=requested;activeWeapon=v.weapon||'hammer';started=clock;until=clock+(duration[active]||0)}
   else if(duration[active]&&clock>=until&&requested===active){started=clock;until=clock+duration[active]}
  }
  previous=requested;
  const text=v.mode==='paused'?'PAUSED':active==='melee'?({chainsaw:'CHAINSAW',drill:'DRILL',hammer:'HAMMER',circular:'CIRCULAR SAW'}[activeWeapon]||'MELEE'):active==='walk'&&v.running?'RUNNING':titles[active]||'READY';label.textContent=text;canvas.parentElement.dataset.action=text;
  let sheet=bust,col=0,row=0;
  if(active==='shot'||active==='head'){row=1;col=requested==='shot'&&active==='shot'?1+Math.floor(clock*12)%2:3}
  else if(active==='melee'){sheet=meleeSheet;row={chainsaw:0,drill:1,hammer:2,circular:3}[activeWeapon]??2;col=Math.min(3,Math.floor((clock-started)/(.74/4)))}
  else if(active==='hurt'){row=3;col=Math.min(3,Math.floor((clock-started)/.16))}
  else if(['reload','heal','rescue','missile','lost','won'].includes(active)){sheet=extra;const frame={reload:5,heal:8,rescue:10,missile:9,lost:11,won:10}[active];col=frame%4;row=Math.floor(frame/4)}
  else{const cycle=Math.floor(clock*(active==='walk'?10:4))%16;col=cycle<12?0:cycle-12}
  if(!sheet?.complete||!sheet.naturalWidth){c.clearRect(0,0,128,128);return}
  const w=sheet.naturalWidth/4,h=sheet.naturalHeight/(sheet===extra?3:4);c.clearRect(0,0,128,128);
  if(sheet!==extra){if(active==='shot')c.drawImage(bust,0,0,w,h,0,0,128,128);else c.drawImage(sheet,col*w,row*h,w,h,0,0,128,128)}
  else c.drawImage(sheet,col*w+w*.18,row*h,w*.69,h*.66,0,0,128,128);
  if(active==='shot'){
   // Foreshortened left arm: the muzzle faces the viewer, matching Rei's gaze.
   const flash=col===2, y=flash?1:0, rect=(x,yy,w,h,color)=>{c.fillStyle=color;c.fillRect(x,yy+y,w,h)};
   rect(82,88,25,28,'#252d38');rect(85,89,20,24,'#72808b');rect(84,92,7,20,'#d1d8d6');rect(99,92,7,19,'#4c5b69');rect(86,108,18,5,'#eda454');
   rect(73,91,25,23,'#29323b');rect(75,89,21,22,'#a6b2b8');rect(78,91,16,18,'#4d5d6c');rect(80,93,12,14,'#172431');rect(82,95,8,10,'#46606a');rect(84,97,4,6,'#edaa5b');rect(77,108,18,3,'#f3ae61');
   if(flash){rect(83,88,6,4,'#fff2ba');rect(81,95,10,10,'#fff1b6');rect(84,91,4,18,'#ffd170');rect(77,98,18,4,'#ffe399')}
  }
  lastFrame=col;
 }
 return{update,get animation(){return active},get frame(){return lastFrame}};
}
