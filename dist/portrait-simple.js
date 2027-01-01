import {MELEE_DURATION} from './melee-view.js';
export function createPortrait(canvas,label){
 canvas.width=128;canvas.height=128;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const image=file=>{if(typeof Image==='undefined')return null;const i=new Image();i.src=new URL(file,import.meta.url).href;return i},bust=image('./rei-bust-actions.webp'),shotSheet=image('./rei-bust-fire-v2.webp'),extra=image('./rei-actions.webp'),meleeSheet=image('./rei-melee-actions.webp'),kickSheet=image('./rei-portrait-kick-v2.webp'),rodSheet=image('./rei-portrait-rod-v1.webp'),healSheet=image('./rei-heal-v1.webp'),jumpSheet=image('./rei-thruster-wings-v1.webp'),missileSheet=image('./rei-portrait-missile-v1.webp'),victorySheet=image('./rei-victory-v1.png');
 let active='idle',started=0,until=0,lastTime=0,clock=0,previous='',lastFrame=-1,activeWeapon='rod',wasAirborne=false,landingPending=false,landingStarted=null,ignitionPending=false,ignitionStarted=null,missilePending=false,previousEvent='',combatUntil=-1;
 const duration={shot:.36,melee:MELEE_DURATION,hurt:.64,reload:1.35,heal:.75,rescue:.8,missile:1.3,jump:.4,head:.4};
 const titles={idle:'READY',walk:'MOVING',shot:'FIRE!',melee:'MELEE',hurt:'DAMAGE',reload:'RELOADING',heal:'REPAIRED',rescue:'RESCUED',missile:'MISSILE!',jump:'JUMP',head:'HEADSHOT',lost:'REBOOT',won:'MISSION CLEAR'};
 function update(v){
  if(v.mode==='boss_defeat')v={...v,mode:'won'}; // the V sign starts as the boss falls
  const dt=Math.max(0,Math.min(.2,v.t-lastTime));lastTime=v.t;if(v.mode!=='paused')clock+=dt;
  if(v.mode!=='paused'){
   if(v.event==='missile'&&previousEvent!=='missile')missilePending=true;previousEvent=v.event||'';
   if(v.mode==='intro'||v.mode==='lost'||v.mode==='won'){landingPending=false;landingStarted=null;wasAirborne=false;ignitionPending=false;ignitionStarted=null;missilePending=false;previousEvent=''}
   else{if(v.airborne){if(!wasAirborne){ignitionPending=true;if(active==='jump'){ignitionStarted=clock;ignitionPending=false;started=clock;until=clock+duration.jump}}landingPending=false;landingStarted=null}else if(wasAirborne){landingPending=true;ignitionPending=false;ignitionStarted=null;if(active==='jump'){landingStarted=clock;until=clock+.28}}wasAirborne=!!v.airborne;if(landingStarted!==null&&clock-landingStarted>=.28){landingPending=false;landingStarted=null;until=0}}
  }
  const requested=v.mode==='lost'?'lost':v.mode==='won'?'won':ignitionPending&&v.airborne?'jump':v.hurt>.42?'hurt':(missilePending||v.event==='missile')?'missile':v.event==='rescue'?'rescue':v.event==='heal'?'heal':v.melee>0?'melee':v.reload>0?'reload':(v.firing||v.shot>.02)?'shot':v.event==='headshot'?'head':(v.airborne||landingPending)?'jump':v.moving?'walk':'idle';
  if(v.mode==='intro'){active='idle';until=0;started=clock}
  else if(v.mode!=='paused'&&(v.mode==='lost'||v.mode==='won'||clock>=until)){
   if(requested!==active||(duration[requested]&&requested!==previous)){active=requested;activeWeapon=v.weapon||'rod';if(active==='missile')missilePending=false;started=clock;until=clock+(duration[active]||0);if(active==='jump'&&ignitionPending&&v.airborne){ignitionStarted=clock;ignitionPending=false}if(active==='jump'&&landingPending&&!v.airborne){landingStarted=clock;until=clock+.28}}
   else if(active!=='jump'&&duration[active]&&clock>=until&&requested===active){started=clock;until=clock+duration[active]}
  }
  previous=requested;
  const text=v.mode==='paused'?'PAUSED':active==='melee'?({kick:'ADACHI KICK',chainsaw:'CHAINSAW',drill:'DRILL',rod:'ROD PUNCH',circular:'CIRCULAR SAW'}[activeWeapon]||'MELEE'):active==='walk'&&v.running?'RUNNING':titles[active]||'READY';label.textContent=text;canvas.parentElement.dataset.action=text;
  // Shrink while enemies are in view; linger so the size does not flutter.
  if(v.mode==='playing'){if(v.combat)combatUntil=clock+2.5}else if(v.mode!=='paused')combatUntil=-1;
  canvas.parentElement.dataset.combat=clock<combatUntil?'yes':'no';
  let sheet=bust,col=0,row=0;
  if(active==='shot'||active==='head'){if(active==='shot')sheet=shotSheet;row=1;col=requested==='shot'&&active==='shot'?1+Math.floor(clock*12)%2:3}
  else if(active==='melee'){sheet=activeWeapon==='kick'?kickSheet:activeWeapon==='rod'?rodSheet:meleeSheet;row=activeWeapon==='kick'||activeWeapon==='rod'?0:({chainsaw:0,drill:1,hammer:2,circular:3}[activeWeapon]??2);col=Math.min(3,Math.floor((clock-started)/(MELEE_DURATION/4)))}
  else if(active==='hurt'){row=3;col=Math.min(3,Math.floor((clock-started)/.16))}
  else if(active==='jump'){sheet=jumpSheet;col=landingStarted!==null?(clock-landingStarted<.14?1:0):ignitionStarted!==null&&clock-ignitionStarted<.24?(clock-ignitionStarted<.04?0:clock-ignitionStarted<.08?1:clock-ignitionStarted<.16?2:3):1}
  else if(active==='heal'){sheet=healSheet;col=Math.min(3,Math.floor((clock-started)/(duration.heal/4)))}
  else if(active==='missile'){sheet=missileSheet;const age=clock-started;col=age<.15?0:age<.3?1:2+Math.floor((age-.3)/.12)%2}
  else if(active==='won'){sheet=victorySheet;col=Math.floor(clock*5)%4}
  else if(active==='rescue'){sheet=bust;row=1;col=0}
  else if(['reload','heal','lost'].includes(active)){sheet=extra;const frame={reload:5,heal:8,rescue:10,missile:9,lost:11}[active];col=frame%4;row=Math.floor(frame/4)}
  else{const cycle=Math.floor(clock*(active==='walk'?10:4))%16;col=cycle<12?0:cycle-12}
  if(!sheet?.complete||!sheet.naturalWidth){c.clearRect(0,0,128,128);return}
  const w=sheet.naturalWidth/4,h=sheet.naturalHeight/(sheet===extra?3:sheet===kickSheet||sheet===rodSheet||sheet===healSheet||sheet===jumpSheet||sheet===missileSheet||sheet===victorySheet?1:4);c.clearRect(0,0,128,128);
  // A small body sway follows movement without interrupting the current action.
  const moving=v.moving&&!(v.jump>.03),phase=clock*(v.running?13:8),dx=moving?Math.round(Math.sin(phase)*(v.running?3:1.5)):0,dy=moving?Math.round(Math.abs(Math.sin(phase))*(v.running?4:2)):0;
  if(sheet===missileSheet)c.drawImage(sheet,col*w,0,w,h,0,-55,128,170.6);
  else if(sheet===jumpSheet)c.drawImage(sheet,col*w,0,w,h,-20,[-43,-40,-40,-39][col],167.4,223.2);
  else if(sheet===rodSheet||sheet===healSheet)c.drawImage(sheet,col*w,row*h,w,h,dx,-21.3+dy,128,170.6);
  else if(sheet===kickSheet)c.drawImage(sheet,col*w,row*h,w,h,dx,dy,128,170.6);
  else if(active==='lost')c.drawImage(sheet,col*w+w*.04,row*h+h*.22,w*.68,h*.74,0,4,128,124); // the kneeling pose sits lower and further left than the rest
  else if(sheet!==extra)c.drawImage(sheet,col*w,row*h,w,h,dx,dy,128,128);
  else c.drawImage(sheet,col*w+w*.18,row*h,w*.69,h*.66,dx,dy,128,128);
  // Brief pixel jets at the monitor edges make the jump ignition visible.
  if(v.thrust>0&&sheet!==jumpSheet){const pulse=Math.min(1,v.thrust/.08);c.globalAlpha=pulse;for(const x of [2,118]){c.fillStyle='#52dff4';c.fillRect(x,99,8,15);c.fillStyle='#c9fcff';c.fillRect(x+2,101,4,9);c.fillStyle='#64b9ff';c.fillRect(x+2,114,4,Math.round(7*pulse));}c.globalAlpha=1;}
  lastFrame=col;
 }
 return{update,get animation(){return active},get frame(){return lastFrame}};
}

