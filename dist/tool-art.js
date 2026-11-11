const keyframes={
 rod:[[.81,1.15,-.08,.8],[.79,1.02,-.12,.95],[.70,.76,-.18,1.22],[.78,1.00,-.12,.96],[.88,1.3,-.08,.8]],
 chainsaw:[[.9,1.1,.45,.8],[.87,.86,.45,1],[.55,.87,-.65,1.05],[.76,1,.1,.95],[.9,1.3,.3,.8]],
 drill:[[.78,1.16,-.10,.78],[.77,1.02,-.12,.92],[.73,.73,-.16,1.23],[.77,.98,-.12,.95],[.79,1.27,-.10,.78]],
 circular:[[.9,1.1,.4,.8],[.88,.87,.4,1],[.56,.9,-.7,1.08],[.79,1.03,.1,.95],[.9,1.3,.3,.8]]
};
export function sampleArmPose(id,p){const points=keyframes[id]||keyframes.rod,times=[0,.18,.52,.82,1];p=Math.max(0,Math.min(1,p));let i=0;while(i<3&&p>times[i+1])i++;const t=(p-times[i])/(times[i+1]-times[i]),f=t*t*(3-2*t),v=points[i].map((n,k)=>n+(points[i+1][k]-n)*f);return{x:v[0],y:v[1],angle:v[2],scale:v[3]}}
export function createToolArt(c,poly,box){
 const ellipse=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()};
 const extrude=(points,dx,dy,face,side)=>{const back=points.map(([x,y])=>[x+dx,y+dy]);poly(back,side);for(let i=0;i<points.length;i++){const j=(i+1)%points.length;poly([points[i],points[j],back[j],back[i]],side)}poly(points,face)};
 const bolt=(x,y)=>{ellipse(x,y,4,3,'#e4e7de');box(x-2,y-1,4,1,'#677683')};
 return{draw(id,time){
  if(id==='rod'){
   extrude([[-11,42],[-12,-117],[11,-117],[15,42]],8,-5,'#687889','#303f50');
   for(let i=0;i<4;i++)poly([[-11,4+i*8],[15,3+i*8],[15,7+i*8],[-11,8+i*8]],i%2?'#d88c47':'#f2b66d');
   const head=[[-40,-160],[38,-159],[44,-147],[42,-99],[-40,-98]];extrude(head,19,-19,'#9aadb9','#4c6174');
   poly([[-84,-160],[-65,-178],[80,-178],[61,-159]],'#d1dadb');
   poly([[-84,-158],[-65,-163],[-65,-100],[-84,-98]],'#e5e8dc');
   poly([[58,-157],[73,-147],[72,-100],[58,-100]],'#677a8c');
   poly([[-20,-159],[11,-159],[11,-99],[-20,-99]],'#e4a058');box(-13,-150,17,41,'#f7be77');
   for(const x of [-48,37])for(const y of [-146,-112])bolt(x,y);
   poly([[-55,-155],[50,-155],[51,-149],[-55,-148]],'#c6d3d7');
  }
  if(id==='chainsaw'){
   extrude([[-38,33],[-42,-51],[-29,-74],[27,-74],[39,-50],[35,33]],12,-9,'#e4a15a','#8a603f');
   extrude([[-21,-58],[-22,-207],[-12,-229],[11,-229],[23,-207],[23,-58]],9,-7,'#c0cbd0','#677888');
   poly([[-11,-65],[-12,-202],[-5,-216],[5,-216],[12,-200],[12,-65]],'#667b8c');
   for(let i=0;i<14;i++){const y=-68-((i*12+time*170)%148);poly([[-26,y],[-19,y-2],[-19,y+6],[-27,y+8]],'#eef0e2');poly([[22,y-2],[30,y-6],[29,y+2],[22,y+6]],'#d6dfde')}
   box(-30,-33,59,13,'#33414f');box(-23,-8,46,6,'#ffd195');for(const x of [-25,24])bolt(x,16);
   for(let i=0;i<4;i++)box(26,-55+i*8,8,3,'#795637');
  }
  if(id==='drill'){
   extrude([[-31,31],[-35,-66],[-23,-92],[21,-92],[33,-66],[29,31]],13,-7,'#a5b5c1','#536b7f');
   poly([[-29,-64],[-22,-83],[19,-83],[28,-64]],'#e9a762');box(-28,-57,55,8,'#f5be7c');
   ellipse(0,-91,24,8,'#465b6c');ellipse(0,-96,20,7,'#c7d1d5');
   poly([[-19,-97],[0,-225],[19,-97]],'#a1b3bf');poly([[-5,-98],[0,-225],[7,-99]],'#e7e9df');
   for(let i=0;i<11;i++){const y=-105-i*10,r=18*(1-i/12),a=time*65+i*.9;poly([[-r,y+Math.sin(a)*4],[r,y-7+Math.cos(a)*3],[r-1,y-2+Math.cos(a)*3],[-r+1,y+5+Math.sin(a)*4]],'#627b8f')}
   for(let i=0;i<3;i++)box(-24,-35+i*10,12,4,'#596e80');bolt(21,15);
  }
  if(id==='circular'){
   extrude([[-33,31],[-35,-72],[-20,-94],[22,-94],[37,-72],[31,31]],13,-7,'#df9e57','#88613f');
   c.save();c.translate(0,-126);ellipse(9,0,43,70,'#526b80');
   const tooth=Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2+time*40,r=i%2?.91:1;return[Math.cos(a)*45*r,Math.sin(a)*74*r]});poly(tooth,'#c9d3d6');
   for(let i=0;i<6;i++){const a=i*Math.PI/3+time*40;c.strokeStyle=i%2?'#9aabb6':'#e3e8e1';c.lineWidth=3;c.beginPath();c.moveTo(Math.cos(a)*13,Math.sin(a)*20);c.lineTo(Math.cos(a)*34,Math.sin(a)*58);c.stroke()}
   ellipse(0,0,13,21,'#6d8698');ellipse(0,0,7,12,'#eab575');c.restore();
   poly([[-39,-103],[-34,-129],[-17,-149],[6,-154],[29,-136],[36,-114],[28,-111],[17,-133],[-5,-140],[-22,-130],[-28,-103]],'#e8af70');
   box(-23,-44,44,7,'#4d5b69');bolt(-21,12);bolt(21,12);
  }
 }};
}
