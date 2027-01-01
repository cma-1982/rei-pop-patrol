import {createModelKit,wreckModel} from './street-models.js';

// Detail for the walls that close a street. The plain wall behind stays the thing that blocks shots and steps;
// `w` is its width, its middle is the origin (floor at -1.6, top at 1.6) and both faces are dressed.
const FACES=[1,-1];
// Everything on one face is written for +z; the other face is the same turned half round.
function facing(k,s){
 const ry=s>0?0:Math.PI;
 return{box:(w,h,d,c,x,y,z,o={})=>k.box(w,h,d,c,x*s,y,z*s,{...o,ry:ry+(o.ry||0),rx:(o.rx||0)*s,rz:(o.rz||0)*s}),bar:(a,b,r,c,o)=>k.bar([a[0]*s,a[1],a[2]*s],[b[0]*s,b[1],b[2]*s],r,c,o),
  tube:(r,R,h,c,x,y,z,o)=>k.tube(r,R,h,c,x*s,y,z*s,o),ball:(r,c,x,y,z,o)=>k.ball(r,c,x*s,y,z*s,o),ring:(r,t,c,x,y,z,o)=>k.ring(r,t,c,x*s,y,z*s,o),print:(t,w,h,f,b,x,y,z,o={})=>k.print(t,w,h,f,b,x*s,y,z*s,{...o,ry})};
}
function sandbags(f,x,count,z){for(let row=0;row<3;row++)for(let i=0;i<count-row;i++)f.ball(.25,['#9a8a68','#8b7c5d','#a59574'][(i+row*2)%3],x+(i-(count-row-1)/2)*.44,-1.48+row*.2,z,{s:[1,.46,.62]})}
// Two sliding steel leaves on a rail, locked in the middle by a console in the key's colour.
export function gateDetail(w,accent){
 const k=createModelKit(),half=w/2,leaf=half-.55;
 for(const s of FACES){const f=facing(k,s),z=.42;
  for(const side of [-1,1]){const mid=side*(leaf/2+.14);
   for(let x=-leaf/2+.16,n=0;x<leaf/2;x+=.32,n++)f.box(.17,2.36,.07,n%5===2?'#64727a':'#56636b',mid+x,.02,z).box(.15,2.36,.03,'#414c54',mid+x+.16,.02,z-.02);
   for(const y of [1.22,-.02,-1.2])f.box(leaf,.15,.13,'#2c353c',mid,y,z+.05);for(const e of [-1,1])f.box(.16,2.56,.15,'#2c353c',mid+e*(leaf/2-.06),0,z+.05);
   f.bar([mid-leaf/2+.1,-.08,z+.09],[mid+leaf/2-.1,1.14,z+.09],.035,'#3a454d').bar([mid+leaf/2-.1,-.08,z+.09],[mid-leaf/2+.1,1.14,z+.09],.035,'#3a454d');
   for(let x=-leaf/2+.2,n=0;x<leaf/2-.05;x+=.3,n++)f.box(.17,.36,.02,n%2?'#e0b336':'#20262b',mid+x,-.62,z+.055,{rz:-.5});
   for(const [a,y,len,r] of [[-.25,.5,.7,.3],[.22,-.3,.5,-.5],[.3,.8,.4,.1]])f.box(len,.07,.02,'#7c4b36',mid+a*leaf,y,z+.048,{rz:r});
   for(const e of [-.34,.34])f.tube(.1,.1,.1,'#8a969b',mid+e*leaf,-1.43,z+.06,{rx:Math.PI/2,n:10});
   f.box(1.9,.62,.05,'#e9e4d2',mid,.62,z+.13).print(side<0?'この先 封鎖中':'関係者以外立入禁止',1.74,side<0?.3:.24,side<0?'#b3281f':'#22282d','#e9e4d2',mid,.7,z+.16).box(1.7,.05,.02,accent,mid,.44,z+.16);
  }
  f.box(w,.14,.3,'#20272d',0,-1.53,z+.04).box(w,.24,.34,'#3a454d',0,1.45,z).box(w,.05,.36,'#7c888d',0,1.59,z);
  for(const x of [-half+.28,half-.28]){f.box(.5,3.2,.46,'#8b9193',x,0,z-.02).box(.58,.3,.56,'#6f7678',x,-1.45,z).box(.56,.14,.54,'#a2a8a8',x,1.56,z);for(let i=0;i<4;i++)f.box(.52,.14,.48,i%2?'#20262b':'#e0b336',x,-1.12+i*.15,z-.02);f.tube(.13,.15,.24,accent,x,1.76,z-.1,{light:true}).tube(.16,.16,.05,'#2c353c',x,1.9,z-.1)}
  // The lock: console, lit panel, key slot and the two bolts it drives.
  f.box(.84,1.5,.2,'#232b31',0,-.1,z+.14).box(.94,.1,.26,'#7c888d',0,.68,z+.14).box(.94,.1,.26,'#7c888d',0,-.88,z+.14).box(.6,.34,.03,accent,0,.38,z+.25,{light:true}).box(.5,.05,.02,'#101519',0,.38,z+.27).box(.34,.42,.05,'#0e1317',0,-.16,z+.25).box(.06,.2,.03,accent,0,-.16,z+.28,{light:true});
  for(const side of [-1,1])f.bar([side*.42,.06,z+.16],[side*1.05,.06,z+.16],.065,'#a6b0b2').box(.16,.3,.2,'#4b565e',side*1.0,.06,z+.14);for(const y of [-.56,-.68])f.box(.5,.05,.02,'#59646a',0,y,z+.25);
  sandbags(f,-half+1.5,4,z+.42);sandbags(f,half-1.4,3,z+.42);
 }
 for(let x=-half+.3,n=0;x<half-.1;x+=.3,n++)k.ring(.2,.012,n%2?'#aab4b6':'#8a9498',x,1.83,0,{ry:1.15+(n%3)*.1,rx:n%2*.2});k.bar([-half+.2,1.82,0],[half-.2,1.82,0],.014,'#8a9498');
 return k.build('gate-detail');
}
// Closing the vehicle's way out: cars wedged between concrete blocks, tyres and sandbags, sheets wired above them.
export function heapDetail(w,accent,ruined=false){
 const k=createModelKit(),half=w/2,tones=['#6f7a80','#7a4f3c','#56636b','#8b7355','#4f6a72'];
 for(const s of FACES){const f=facing(k,s);
  for(let n=0;n<10;n++){const x=-half+.9+n*(w-1.8)/9;f.box(1.3+(n%3)*.3,1.15+(n%4)*.16,.07,tones[(n*3)%5],x,.72+(n%3)*.14,.44,{rz:((n*37)%11-5)*.03});for(let i=-2;i<=2;i++)f.box(.05,1.05,.03,tones[(n*3+1)%5],x+i*.24,.72+(n%3)*.14,.485,{rz:((n*37)%11-5)*.03})}
  for(const x of [-half+.75,0,half-.75]){f.box(1.4,.36,.62,'#8f9597',x,-1.42,.5).box(1.3,.62,.34,'#a0a6a6',x,-.95,.48).box(1.34,.1,.38,'#7d8486',x,-.6,.48).box(.3,.16,.36,ruined?'#7e6a5e':'#c7612f',x,-.95,.49);for(let i=-1;i<=1;i++)f.box(.05,.3,.02,'#5f6668',x+i*.35,-1.05,.66)}
  for(const [x,r] of [[-1.15,3],[1.2,2]])for(let i=0;i<r;i++)f.ring(.24,.11,'#1d2226',x,-1.48+i*.2,.62,{rx:Math.PI/2});
  if(!ruined){f.box(3.4,.66,.06,'#e9e4d2',0,.5,.58,{rz:.03}).print('通り抜けできません',3.1,.34,'#b3281f','#e9e4d2',0,.55,.63).box(3.1,.06,.02,accent,0,.28,.62,{rz:.03});for(const x of [-half*.62,half*.62])f.box(.26,.22,.2,accent,x,1.68,.34,{light:true}).box(2.2,.24,.06,'#e0b336',x,.28,.6,{rz:-.06});for(const x of [-half*.62,half*.62])for(let i=-2;i<=2;i++)f.box(.16,.245,.02,'#20262b',x+i*.42,.28-i*.025,.635,{rz:-.5})}
  else{for(let n=0;n<7;n++)f.bar([-half+1+n*(w-2)/6,1.1,.3],[-half+1.2+n*(w-2)/6+((n*5)%7-3)*.1,2+(n%3)*.25,.1],.025,'#8b6a55');for(let n=0;n<9;n++)f.box(.34+(n%3)*.14,.2+(n%2)*.14,.3,['#8f9597','#777d7f','#a0a6a6'][n%3],-half+.8+n*(w-1.6)/8,-1.48,.78,{ry:n,rz:n%2*.3})}
  sandbags(f,half*.36,3,.72);
 }
 for(let n=0;n<7;n++)k.bar([-half+.6+n*(w-1.2)/7,1.45,-.1],[-half+1.9+n*(w-1.2)/7,1.72+(n%2)*.16,.12],.05,tones[(n+1)%5]);
 const g=k.build(ruined?'ruin-detail':'heap-detail');
 // Cars stand across the street inside the heap, so that a flank shows on either side.
 for(const [i,x] of [-half*.52,half*.52].entries())for(const m of wreckModel(i+(ruined?1:0)).children.slice()){const turned=m.clone();turned.geometry=m.geometry.clone();turned.updateMatrix();turned.geometry.applyMatrix4(turned.matrix);turned.position.set(0,0,0);turned.rotation.set(0,0,0);turned.geometry.rotateY(Math.PI/2);turned.geometry.scale(1,1,.8);turned.position.set(x,-1.6,0);m.geometry.dispose();g.add(turned)}
 return g;
}
