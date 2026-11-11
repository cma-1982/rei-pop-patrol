import {MELEE_DURATION} from './melee-view.js';
export function createPortrait(canvas,label){
 canvas.width=128;canvas.height=128;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const image=file=>{if(typeof Image==='undefined')return null;const i=new Image();i.src=new URL(file,import.meta.url).href;return i},bust=image('./rei-bust-actions.png'),shotSheet=image('./rei-bust-fire-v2.png'),extra=image('./rei-actions.png'),meleeSheet=image('./rei-melee-actions.png'),kickSheet=image('./rei-portrait-kick-v1.png'),rodSheet=image('./rei-portrait-rod-v1.png'),healSheet=image('./rei-heal-v1.png');
 let active='idle',started=0,until=0,lastTime=0,clock=0,previous='',lastFrame=-1,activeWeapon='rod';
 const duration={shot:.36,melee:MELEE_DURATION,hurt:.64,reload:1.35,heal:.75,rescue:.8,missile:1,jump:.4,head:.4};
 const titles={idle:'READY',walk:'MOVING',shot:'FIRE!',melee:'MELEE',hurt:'DAMAGE',reload:'RELOADING',heal:'REPAIRED',rescue:'RESCUED',missile:'MISSILE!',jump:'JUMP',head:'HEADSHOT',lost:'REBOOT',won:'MISSION CLEAR'};
 function update(v){
  const dt=Math.max(0,Math.min(.2,v.t-lastTime));lastTime=v.t;if(v.mode!=='paused')clock+=dt;
  const requested=v.mode==='lost'?'lost':v.mode==='won'?'won':v.hurt>.42?'hurt':v.event==='missile'?'missile':v.event==='rescue'?'rescue':v.event==='heal'?'heal':v.melee>0?'melee':v.reload>0?'reload':(v.firing||v.shot>.02)?'shot':v.event==='headshot'?'head':v.jump>.1?'jump':v.moving?'walk':'idle';
  if(v.mode==='intro'){active='idle';until=0;started=clock}
  else if(v.mode!=='paused'&&(v.mode==='lost'||v.mode==='won'||clock>=until)){
   if(requested!==active||(duration[requested]&&requested!==previous)){active=requested;activeWeapon=v.weapon||'rod';started=clock;until=clock+(duration[active]||0)}
   else if(duration[active]&&clock>=until&&requested===active){started=clock;until=clock+duration[active]}
  }
  previous=requested;
  const text=v.mode==='paused'?'PAUSED':active==='melee'?({kick:'ADACHI KICK',chainsaw:'CHAINSAW',drill:'DRILL',rod:'ROD PUNCH',circular:'CIRCULAR SAW'}[activeWeapon]||'MELEE'):active==='walk'&&v.running?'RUNNING':titles[active]||'READY';label.textContent=text;canvas.parentElement.dataset.action=text;
  let sheet=bust,col=0,row=0;
  if(active==='shot'||active==='head'){if(active==='shot')sheet=shotSheet;row=1;col=requested==='shot'&&active==='shot'?1+Math.floor(clock*12)%2:3}
  else if(active==='melee'){sheet=activeWeapon==='kick'?kickSheet:activeWeapon==='rod'?rodSheet:meleeSheet;row=activeWeapon==='kick'||activeWeapon==='rod'?0:({chainsaw:0,drill:1,hammer:2,circular:3}[activeWeapon]??2);col=Math.min(3,Math.floor((clock-started)/(MELEE_DURATION/4)))}
  else if(active==='hurt'){row=3;col=Math.min(3,Math.floor((clock-started)/.16))}
  else if(active==='heal'){sheet=healSheet;col=Math.min(3,Math.floor((clock-started)/(duration.heal/4)))}
  else if(['reload','heal','rescue','missile','lost','won'].includes(active)){sheet=extra;const frame={reload:5,heal:8,rescue:10,missile:9,lost:11,won:10}[active];col=frame%4;row=Math.floor(frame/4)}
  else{const cycle=Math.floor(clock*(active==='walk'?10:4))%16;col=cycle<12?0:cycle-12}
  if(!sheet?.complete||!sheet.naturalWidth){c.clearRect(0,0,128,128);return}
  const w=sheet.naturalWidth/4,h=sheet.naturalHeight/(sheet===extra?3:sheet===kickSheet||sheet===rodSheet||sheet===healSheet?1:4);c.clearRect(0,0,128,128);
  if(sheet===rodSheet||sheet===healSheet)c.drawImage(sheet,col*w,row*h,w,h,0,-21.3,128,170.6);
  else if(sheet===kickSheet)c.drawImage(sheet,col*w,row*h,w,h,0,0,128,170.6);
  else if(sheet!==extra)c.drawImage(sheet,col*w,row*h,w,h,0,0,128,128);
  else c.drawImage(sheet,col*w+w*.18,row*h,w*.69,h*.66,0,0,128,128);
  lastFrame=col;
 }
 return{update,get animation(){return active},get frame(){return lastFrame}};
}
