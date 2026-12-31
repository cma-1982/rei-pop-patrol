import {createBoxKit} from './box-kit.js';

// Detail for the walls that close a street. The plain wall behind stays the thing that blocks shots and steps;
// `w` is its width, its middle is the origin (floor at -1.6, top at 1.6) and both faces are dressed.
const FACES=[[0,1],[Math.PI,-1]];
export function gateDetail(w,accent){
 const kit=createBoxKit(),half=w/2;
 for(const [ry,s] of FACES){kit.at(0,0,0,ry);const front=.42;
  for(let x=-half+.35;x<half;x+=.7)kit.box(.34,2.5,.1,Math.round(x*10)%3?'#4a525c':'#555e69',x,.12,front);
  kit.box(w,.34,.24,'#2b323b',0,1.43,front).box(w,.2,.24,'#2b323b',0,-1.2,front);
  for(let x=-half+.4,n=0;x<half-.2;x+=.62,n++)kit.box(.34,.42,.03,n%2?accent:'#1c222a',x,-.78,front+.07,{rz:-.5});
  for(const x of [-half+.3,-half/2,half/2,half-.3])kit.box(.42,3.2,.34,'#39424d',x,0,front+.02).box(.5,.22,.44,'#79838c',x,1.5,front+.02).box(.5,.3,.5,'#656e76',x,-1.45,front+.04);
  // Lock box with a lamp in the key's colour, and boards nailed over a damaged part.
  kit.box(.9,1.05,.22,'#222932',half*.25,-.12,front+.14).box(.62,.3,.05,accent,half*.25,.16,front+.27,{light:true}).box(.2,.34,.05,'#0d1116',half*.25,-.28,front+.27);
  kit.box(2.7,.26,.08,'#7d6146',-half*.27,.32,front+.1,{rz:.13*s}).box(2.4,.24,.08,'#6b523b',-half*.24,-.12,front+.12,{rz:-.1*s});
  for(const x of [-half*.75,half*.75])kit.box(.34,.2,.3,accent,x,1.75,front-.2,{light:true});
 }
 kit.at();for(let x=-half+.2,n=0;x<half;x+=.42,n++)kit.box(.05,.42,.05,'#8b949b',x,1.78,0,{rz:n%2?.5:-.5}).box(.05,.42,.05,'#6d767d',x,1.78,0,{rx:n%2?.6:-.6});kit.box(w,.035,.035,'#9aa3a9',0,1.86,0);
 return kit.build('gate-detail');
}
// Closing the vehicle's way out: concrete barriers, a scrapped car body, sheet metal and tyres heaped together.
export function heapDetail(w,accent,ruined=false){
 const kit=createBoxKit(),half=w/2,tones=['#6d6257','#565e66','#7b5644','#4b555d','#846a4a'];
 for(const [ry,s] of FACES){kit.at(0,0,0,ry);
  for(let x=-half+1.1,n=0;x<half-.6;x+=2.25,n++)kit.box(2.1,.95,.5,'#8f9597',x,-1.1,.5,{ry:(n%3-1)*.05}).box(2.2,.3,.8,'#73797b',x,-1.45,.52).box(.5,.4,.53,ruined?'#7e6a5e':'#c7612f',x,-1,.5);
  for(let n=0;n<11;n++){const u=(n*.618)%1,x=(u-.5)*(w-1.6);kit.box(1.2+(n%4)*.5,.5+(n%3)*.3,.12,tones[n%5],x,-.35+(n%4)*.5,.44+(n%3)*.05,{rz:((n*37)%11-5)*.075*s})}
  if(!ruined){for(let n=0;n<3;n++){const x=-half*.55+n*half*.55;kit.box(2.6,.32,.08,'#d6cfbd',x,.62+(n%2)*.35,.62,{rz:(n-1)*.09});for(let k=-1;k<=1;k++)kit.box(.34,.33,.1,accent,x+k*.85,.62+(n%2)*.35+k*.85*(n-1)*.09,.625,{rz:(n-1)*.09})}kit.box(.3,.22,.24,accent,-half*.8,1.7,.3,{light:true}).box(.3,.22,.24,accent,half*.8,1.7,.3,{light:true})}
  else for(let n=0;n<9;n++)kit.box(.06,1.1+(n%3)*.4,.06,'#8b6a55',-half+1+n*(w-2)/8,1.5,.1,{rz:((n*5)%7-3)*.12});
 }
 kit.at();for(let n=0;n<8;n++)kit.box(.9+(n%3)*.4,.4+(n%2)*.3,.8,tones[(n+2)%5],-half+.9+n*(w-1.8)/7,1.62+(n%2)*.12,0,{rz:((n*3)%5-2)*.14});
 return kit.build(ruined?'ruin-detail':'heap-detail');
}
