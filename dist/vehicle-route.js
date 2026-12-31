// The armoured truck's drive: a street grid, one route per run, and what blocks the road.
// Distances are measured along the route in metres. Heading 0 looks toward -z; right turns are +1.
export const BLOCK=55,ROAD=13,SPEED=11,TURN_RADIUS=13;
export const DRIVE={frontEnd:20,rearStart:22,rearEnd:34,finalStart:36,spawnEnd:47,end:50};
const JUNCTIONS=10;
export const OBSTACLES=[{at:95,kind:'barricade'},{at:150,kind:'wreck'},{at:205,kind:'barricade'},{at:480,kind:'wreck'},{at:535,kind:'wall'}];
export const OBSTACLE_STATS={barricade:{hp:9,damage:18},wreck:{hp:12,damage:20},wall:{hp:24,damage:30}};
export const phaseAt=t=>t<DRIVE.frontEnd?'front':t<DRIVE.rearStart?'turn':t<DRIVE.rearEnd?'rear':t<DRIVE.finalStart?'turn':'front';
// 0 looks ahead, 1 looks back, 2 is ahead again after a full turn.
export function lookAt(t){const ease=(a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};return ease(DRIVE.frontEnd,DRIVE.rearStart)+ease(DRIVE.rearEnd,DRIVE.finalStart)}

const forward=h=>({x:-Math.sin(h),z:-Math.cos(h)}),right=h=>({x:Math.cos(h),z:-Math.sin(h)});

// The route only ever heads "up" the map or sideways, so it can never cross itself.
export function createRoute(random=Math.random){
 const turns=Array(JUNCTIONS+3).fill(0);let side=0;
 const wants=Array(JUNCTIONS+3).fill(false);
 // The gunner swings round at junctions 4 and 7, and the last stretch needs a long view: go straight there.
 const opening=[1,2,3],chase=[5,6];for(const k of opening)wants[k]=true;wants[opening[Math.floor(random()*3)]]=false;for(const k of chase)wants[k]=random()<.6;wants[8]=random()<.75;
 if(!chase.some(k=>wants[k]))wants[chase[Math.floor(random()*2)]]=true;
 for(let k=1;k<turns.length;k++){if(!wants[k])continue;const turn=side?-side:random()<.5?-1:1;turns[k]=turn;side+=turn}
 const nodes=[{x:0,z:0,h:0}];for(let k=1;k<=JUNCTIONS+2;k++){const p=nodes[k-1],f=forward(p.h);nodes.push({x:p.x+f.x*BLOCK,z:p.z+f.z*BLOCK,h:p.h-turns[k]*Math.PI/2})}
 function pose(s){
  const k=Math.round(s/BLOCK);
  if(k>=1&&k<nodes.length&&turns[k]&&Math.abs(s-k*BLOCK)<TURN_RADIUS){
   const d=turns[k],h0=nodes[k-1].h,u=(s-k*BLOCK+TURN_RADIUS)/(2*TURN_RADIUS),f0=forward(h0),r0=right(h0),h=h0-d*u*Math.PI/2,r=right(h),n=nodes[k];
   return{x:n.x-f0.x*TURN_RADIUS+(r0.x-r.x)*d*TURN_RADIUS,z:n.z-f0.z*TURN_RADIUS+(r0.z-r.z)*d*TURN_RADIUS,h};
  }
  const i=Math.max(0,Math.min(nodes.length-1,Math.floor(s/BLOCK))),n=nodes[i],f=forward(n.h),d=s-i*BLOCK;return{x:n.x+f.x*d,z:n.z+f.z*d,h:n.h};
 }
 // A point beside the route, seen from the truck.
 function place(s,lateral,from){const p=pose(s),r=right(p.h),x=p.x+r.x*lateral-from.x,z=p.z+r.z*lateral-from.z,c=Math.cos(from.h),n=Math.sin(from.h);return{x:x*c-z*n,z:x*n+z*c,h:p.h-from.h}}
 return{turns,nodes,pose,place,
  next(s){const k=Math.floor((s-TURN_RADIUS)/BLOCK)+1;return k>=1&&k<=JUNCTIONS?{turn:turns[k],distance:k*BLOCK-s,index:k}:null},
  // The driver brakes for a corner and picks up speed again on the way out.
  pace(s){const k=Math.round(s/BLOCK);if(k<1||!turns[k])return 1;return .62+.38*Math.max(0,Math.min(1,(Math.abs(s-k*BLOCK)-TURN_RADIUS)/9))},
  cornering(s){const k=Math.round(s/BLOCK);return k>=1&&k<turns.length&&turns[k]&&Math.abs(s-k*BLOCK)<TURN_RADIUS?{turn:turns[k],amount:Math.sin(Math.PI*(s-k*BLOCK+TURN_RADIUS)/(2*TURN_RADIUS))}:null}};
}
