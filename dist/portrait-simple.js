// Original 48 × 64 pixel illustration: eight colors, simple shapes.
export function createPortrait(canvas,label){
 canvas.width=48;canvas.height=64;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;let last=-1;
 const colors={ink:'#30384b',hair:'#f7973d',skin:'#fff0d6',white:'#edf1ed',gray:'#8d9baa',pink:'#efa99b',mint:'#9ff1d6',light:'#ffdb8d'};
 function r(x,y,w,h,color){c.fillStyle=colors[color];c.fillRect(Math.round(x),Math.round(y),w,h)}
 function draw(v){if(v.t-last<1/12)return;last=v.t;const walk=v.moving&&v.mode==='playing',hurt=v.hurt>.42,fire=v.shot>.08,slash=v.melee>0,reload=v.reload>0,jump=v.jump>.1,win=v.mode==='won',happy=win||v.event==='rescue',blink=v.t%4>3.83;
 const text=win?'MISSION CLEAR':v.mode==='lost'?'REBOOT':v.mode==='paused'?'PAUSED':hurt?'DAMAGE':v.event==='rescue'?'RESCUED':v.event==='headshot'?'HEADSHOT':v.event==='heal'?'REPAIRED':v.interact>0?'SCANNING':slash?'SLASH!':fire?'FIRE!':reload?'RECHARGING':jump?'JUMP':v.danger?'DODGE!':v.hp<30?'LOW POWER':walk?(v.running?'RUNNING':'MOVING'):win?'MISSION CLEAR':v.mode==='paused'?'PAUSED':v.mode==='lost'?'REBOOT':v.mode==='playing'?'READY':'STANDBY';label.textContent=text;canvas.parentElement.dataset.action=text;
 c.clearRect(0,0,48,64);c.save();c.translate(fire?1:0,(walk?Math.round(Math.sin(v.t*13)):0)-(jump?3:0));const step=walk?Math.round(Math.sin(v.t*13)):0;
 r(17,48,5,11+step,'ink');r(26,48,5,11-step,'ink');r(15,58+step,8,4,'hair');r(25,58-step,8,4,'hair');r(14,46,20,7,'gray');r(16,29,16,17,'white');r(22,30,4,14,'ink');r(16,44,16,3,'hair');r(22,44,4,3,'white');
 r(12,32,4,12,'white');r(12,42,4,3,'hair');r(13,45,4,3,'skin');if(slash||happy||v.interact>0){r(32,27,4,13,'white');r(32,25,4,4,'hair');r(32,22,4,4,'skin')}else{r(32,32,4,12,'white');r(32,42,4,3,'hair');r(32,45,4,3,'skin')}
 const sway=walk?Math.round(Math.sin(v.t*13)):0;r(34,9,6,19,'hair');r(37+sway,21,4,12,'hair');r(36+sway,30,3,5,'hair');r(34,12,2,15,'white');r(11,9,24,18,'hair');r(14,6,18,5,'hair');r(14,15,18,14,'skin');r(17,28,12,3,'skin');r(11,23,3,9,'hair');r(32,23,3,9,'hair');
 if(hurt){r(17,20,3,1,'ink');r(19,21,2,1,'ink');r(27,20,3,1,'ink');r(26,21,2,1,'ink')}else if(blink||happy){r(17,21,4,1,'ink');r(27,21,4,1,'ink')}else{r(17,18,4,6,'hair');r(18+Math.round(v.turn||0),19,2,4,'ink');r(27,18,4,6,'hair');r(28+Math.round(v.turn||0),19,2,4,'ink');r(18,18,1,1,'white');r(28,18,1,1,'white')}
 r(15,25,3,1,'pink');r(29,25,3,1,'pink');r(23,26,3,fire||slash?2:1,'ink');r(13,10,20,6,'hair');r(16,14,4,4,'hair');r(22,14,5,6,'hair');r(29,14,4,3,'hair');r(15,8,17,2,'ink');r(15,7,3,2,'gray');r(34,5,2,7,'ink');
 if(v.event==='headshot'){r(26,19,6,6,'skin');r(27,21,4,1,'ink');r(4,17,1,5,'light');r(2,19,5,1,'light')}if(v.interact>0){r(14,17+Math.floor(v.t*10)%8,18,1,'mint');r(33,20,5,6,'mint');r(34,21,3,4,'ink')}if(v.hp<30){r(12,15,3,5,'white');r(13,15,1,5,'gray');r(7,10,2,4,'mint')}if(v.event==='heal'){r(5,23,2,7,'mint');r(3,25,6,2,'mint')}if(v.danger){r(39,8,2,6,'pink');r(39,16,2,2,'pink')}if(slash){r(34,10,2,13,'mint');r(37,11,1,4,'white');r(40,15,1,7,'mint')}else if(!win){r(9,36,12,5,'hair');r(8,36,3,5,'mint');if(fire){r(3,35,4,6,'light');r(1,37,8,2,'white')}}
 if(reload){r(7,28,1,6,'mint');r(5,30,5,1,'mint');r(3,26,1,1,'white')}if(hurt){r(4,15,1,5,'pink');r(2,17,5,1,'pink')}if(happy){r(41,17,1,5,'light');r(39,19,5,1,'light')}c.restore();
 }return{update:draw};
}
