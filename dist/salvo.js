import * as T from './vendor/three.module.js';

export function planSalvo(player,forward){
 const direction=new T.Vector3(forward.x,0,forward.z);if(direction.lengthSq()<.01)direction.set(0,0,-1);direction.normalize();
 const center=player.clone().addScaledVector(direction,12);center.x=T.MathUtils.clamp(center.x,-15,15);center.z=T.MathUtils.clamp(center.z,-280,20);center.y=.06;
 const right=new T.Vector3(-direction.z,0,direction.x);
 return [[0,0],[-6,0],[6,0],[0,-6],[0,6]].map(([x,z])=>center.clone().addScaledVector(right,x).addScaledVector(direction,z));
}
export function sampleSalvoFlight(start,target,age,index){
 const t=age-index*.09,high=22+index*.8,rise=.72,arc=.42,drop=.82+index*.04,top=new T.Vector3(start.x,high,start.z);
 if(t<0)return{phase:'waiting',position:start.clone(),direction:new T.Vector3(0,1,0)};
 if(t<rise)return{phase:'rise',position:start.clone().lerp(top,t/rise),direction:new T.Vector3(0,1,0)};
 if(t<rise+arc){const u=(t-rise)/arc,position=top.clone().lerp(new T.Vector3(target.x,high,target.z),u);position.y+=Math.sin(u*Math.PI)*3;return{phase:'arc',position,direction:new T.Vector3(target.x-start.x,Math.cos(u*Math.PI)*Math.PI*3,target.z-start.z).normalize()}}
 if(t<rise+arc+drop){const u=(t-rise-arc)/drop;return{phase:'drop',position:new T.Vector3(target.x,T.MathUtils.lerp(high,target.y,u*u),target.z),direction:new T.Vector3(0,-1,0)}}
 return{phase:'impact',position:target.clone(),direction:new T.Vector3(0,-1,0)};
}
