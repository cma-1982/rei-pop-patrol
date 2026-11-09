// Original animated 64 x 80 pixel illustration.
export function createPortrait(canvas,label){
 canvas.width=64;canvas.height=80;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;let last=-1;const sheet=typeof Image==='undefined'?null:new Image();if(sheet)sheet.src=new URL('./rei-actions.png',import.meta.url).href;
 const colors={ink:'#30394c',edge:'#704c3d',hair:'#f39b42',shade:'#cc6b32',gold:'#ffc777',skin:'#fff0da',blush:'#efb29d',white:'#f4f5ec',silver:'#b7cbd2',steel:'#708a9a',mint:'#9ff1d6',eye:'#b85c2f',light:'#fff4b3'};
 function r(x,y,w,h,color){c.fillStyle=colors[color];c.fillRect(Math.round(x),Math.round(y),w,h)}
 function p(points,color){c.fillStyle=colors[color];c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
 function spark(x,y,color='light'){r(x,y-3,1,7,color);r(x-3,y,7,1,color)}
 function draw(v){
  if(v.t-last<1/15)return;last=v.t;
  const walk=v.moving&&v.mode==='playing',hurt=v.hurt>.42,fire=v.shot>.08,slash=v.melee>0,reload=v.reload>0,jump=v.jump>.1,win=v.mode==='won',lost=v.mode==='lost',happy=win||v.event==='rescue',blink=v.t%4.7>4.53,repair=v.event==='heal';
  const text=win?'MISSION CLEAR':lost?'REBOOT':v.mode==='paused'?'PAUSED':hurt?'DAMAGE':v.event==='missile'?'MISSILE!':v.event==='rescue'?'RESCUED':v.event==='headshot'?'HEADSHOT':repair?'REPAIRED':v.interact>0?'SCANNING':slash?({chainsaw:'CHAINSAW',drill:'DRILL',hammer:'HAMMER',circular:'CIRCULAR SAW'}[v.weapon]||'SLASH!'):fire?'FIRE!':reload?'RELOADING':jump?'JUMP':v.danger?'DODGE!':v.hp<30?'LOW POWER':walk?(v.running?'RUNNING':'MOVING'):v.mode==='playing'?'READY':'STANDBY';
  label.textContent=text;canvas.parentElement.dataset.action=text;
  if(sheet?.complete&&sheet.naturalWidth){
   let frame=0;
   if(lost||v.hp<30)frame=11;
   if(walk)frame=2+Math.floor(v.t*(v.running?10:6))%2;
   if(blink&&!walk)frame=1;
   if(jump)frame=3;
   if(reload||v.interact>0)frame=5;
   if(fire||v.event==='headshot')frame=4;
   if(slash)frame=6;
   if(repair)frame=8;
   if(happy)frame=10;
   if(v.event==='missile')frame=9;
   if(hurt)frame=7;
   const w=sheet.naturalWidth/4,h=sheet.naturalHeight/3;
   c.clearRect(0,0,64,80);c.drawImage(sheet,(frame%4)*w,Math.floor(frame/4)*h,w,h,-8,5,80,71);
   return;
  }

  c.clearRect(0,0,64,80);r(18,77,30,1,'steel');r(14,76,4,1,'steel');r(48,76,4,1,'steel');
  c.save();const step=walk?Math.round(Math.sin(v.t*12)*2):0;c.translate(fire?1:0,Math.abs(step)*.5-(jump?3:0));
  // Side ponytail behind the shoulder.
  p([[46,14],[54,15],[57,21],[56,35],[60,43],[57,50],[54,48],[53,54],[48,49],[48,35],[45,26]],'edge');
  p([[49,17],[53,18],[54,24],[53,35],[57,43],[55,47],[53,44],[52,50],[49,46],[50,32],[47,25]],'hair');r(51,21,2,17,'gold');r(48,17,7,4,'ink');r(49,18,5,2,'silver');
  // Boots, segmented legs, white jacket and orange details.
  for(const [x,s] of [[24,step],[36,-step]]){r(x,59,7,12+s,'ink');r(x+1,61,5,5+s,'silver');r(x+2,65+s,3,2,'steel');r(x,68+s,7,5,'white');r(x-2,72+s,10,4,'ink');r(x-1,72+s,8,2,'hair');r(x,71+s,4,1,'gold')}
  p([[24,41],[40,41],[44,49],[42,56],[46,62],[20,62],[24,54],[21,49]],'ink');
  p([[25,43],[31,44],[31,55],[24,56],[23,49]],'white');p([[34,44],[40,43],[42,49],[40,56],[34,55]],'white');
  r(31,41,4,3,'silver');p([[31,44],[35,44],[34,48],[36,54],[33,57],[30,54],[32,48]],'hair');r(32,45,1,5,'gold');
  r(25,47,2,6,'silver');r(26,47,1,3,'steel');r(39,49,1,5,'steel');r(23,57,19,3,'hair');r(30,57,6,3,'silver');r(32,58,2,1,'mint');r(25,61,16,1,'steel');r(37,47,3,3,'mint');r(38,48,1,1,'white');
  // The left arm rests between shots; the right arm becomes a tool.
  if(fire||reload){r(14,45,11,7,'ink');r(14,46,11,4,'white');r(10,44,8,8,'steel');r(9,45,3,6,'hair');r(12,46,4,4,'silver');if(fire){spark(6,48);r(2,46,4,4,'light')}if(reload){r(9,55,3,5,'gold');spark(7,40,'mint')}}
  else{p([[21,44],[25,46],[22,55],[22,60],[17,59],[17,52]],'ink');r(19,46,4,8,'white');r(18,54,4,3,'hair');r(18,58,4,4,'skin');r(19,58,2,1,'silver')}
  const armUp=slash||happy||v.interact>0;
  if(armUp){r(42,40,6,12,'ink');r(43,40,4,9,'white');r(43,37,4,4,'hair');r(43,34,4,3,'skin')}
  else{p([[41,44],[45,44],[49,53],[48,60],[43,61],[43,54]],'ink');r(43,46,4,8,'white');r(44,54,4,3,'hair');r(44,58,4,4,'skin');r(45,58,2,1,'silver')}
  // Larger eyes and face, with a warm outlined silhouette.
  p([[22,8],[40,8],[47,13],[50,23],[48,35],[43,41],[23,41],[17,35],[16,22],[18,14]],'edge');
  p([[22,10],[39,10],[45,15],[47,24],[45,35],[41,39],[23,39],[19,34],[18,22],[20,15]],'hair');
  p([[22,22],[42,22],[45,27],[44,35],[39,40],[27,40],[22,36],[21,29]],'skin');r(27,39,12,2,'blush');r(29,40,8,2,'skin');
  r(18,26,4,9,'ink');r(19,27,3,7,'silver');r(19,29,2,2,'mint');r(44,26,4,9,'ink');r(44,27,3,7,'silver');r(45,29,2,2,'mint');r(24,34,4,2,'blush');r(39,34,4,2,'blush');
  const look=Math.max(-1,Math.min(1,Math.round(v.turn||0)));
  for(const x of [25,37]){if(hurt||lost){r(x,29,2,1,'ink');r(x+2,30,3,1,'ink');r(x,31,2,1,'ink')}else if(blink||happy){r(x,30,5,1,'ink');if(happy)r(x+1,29,3,1,'ink')}else{r(x,27,5,1,'edge');r(x,28,6,6,'white');r(x+1+look,28,4,6,'eye');r(x+2+look,29,2,4,'ink');r(x+1+look,28,2,2,'white');r(x+2+look,33,2,1,'gold');r(x-1,28,1,2,'edge')}}
  if(fire||slash){r(32,36,4,3,'edge');r(33,37,2,1,'blush')}else if(happy){r(31,35,1,1,'edge');r(32,36,3,1,'edge');r(35,35,1,1,'edge')}else r(32,36,3,1,'edge');
  // Asymmetric fringe, light strands, head band and antenna.
  p([[20,16],[27,13],[40,15],[45,21],[44,27],[39,24],[36,21],[36,27],[32,26],[28,21],[27,25],[23,22],[21,28],[19,25]],'hair');
  p([[22,15],[28,12],[39,13],[42,16],[31,15],[24,18]],'gold');r(23,17,2,4,'gold');r(31,17,2,4,'gold');r(40,19,2,3,'gold');r(21,12,22,3,'ink');r(23,12,18,1,'steel');r(23,11,3,3,'silver');r(39,11,3,3,'silver');r(45,6,2,10,'ink');r(45,5,2,2,'mint');p([[25,12],[24,8],[27,4],[31,2],[29,7],[32,9],[33,12]],'edge');p([[26,11],[26,8],[29,5],[28,8],[31,10],[31,12]],'hair');r(44,13,3,14,'ink');r(45,10,2,15,'steel');r(46,23,5,12,'ink');r(47,24,3,10,'silver');r(47,26,2,6,'steel');r(48,28,1,2,'mint');
  p([[18,28],[22,31],[23,40],[19,38]],'shade');r(20,31,1,6,'gold');p([[44,31],[47,28],[47,39],[43,42]],'shade');r(45,32,1,6,'hair');
  if(slash){r(43,28,5,10,'steel');r(43,34,5,3,'hair');if(v.weapon==='hammer'){r(45,20,2,13,'silver');r(40,17,12,6,'ink');r(41,18,10,4,'silver');r(41,18,2,4,'hair')}else if(v.weapon==='drill'){p([[42,29],[49,29],[45,17]],'silver');r(44,23,3,1,'steel');r(43,26,5,1,'steel')}else if(v.weapon==='circular'){p([[42,19],[48,19],[52,23],[52,28],[48,32],[42,32],[39,28],[39,23]],'silver');r(43,23,5,5,'white');r(45,25,2,2,'hair')}else{r(43,16,6,15,'ink');r(44,17,4,13,'silver');for(let y=18;y<30;y+=3)r(43,y,1,1,'white');r(44,30,5,4,'hair')}}
  if(v.interact>0){r(23,27+Math.floor(v.t*8)%9,21,1,'mint');r(44,30,7,5,'mint');r(45,31,5,3,'ink')}
  if(v.event==='headshot'){r(37,28,6,6,'skin');r(37,30,5,1,'ink');spark(12,22)}
  if(v.hp<30&&!lost){r(17,23,2,4,'mint');r(16,26,3,2,'mint')}
  if(repair){spark(12,35,'mint');spark(52,58,'mint')}if(v.danger){r(56,7,2,7,'blush');r(56,17,2,2,'blush')}if(hurt)spark(10,18,'blush');if(happy)spark(55,26);
  if(v.event==='missile'||v.missileCharge===100){r(55,49,5,11,'white');p([[55,49],[57,45],[60,49]],'hair');r(54,58,7,3,'hair');r(57,52,1,3,'mint');if(v.event==='missile')r(56,61,3,5,'light')}
  c.restore();
 }return{update:draw};
}
