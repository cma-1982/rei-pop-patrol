export const THREAT_LABELS=['前','右前','右','右後','後','左後','左','左前'];
export function getThreatDirections(enemies,player,yaw,radius=14){
 const slots=Array(8).fill(null);
 for(const e of enemies){if(e.ambush)continue;const dx=e.g.position.x-player.x,dz=e.g.position.z-player.z,distance=Math.hypot(dx,dz);if(distance>radius)continue;
 const angle=Math.atan2(dx,-dz)+yaw,index=((Math.round(angle/(Math.PI/4))%8)+8)%8,urgent=distance<4||e.windupLeft>0||e.chargeLeft>0;
 if(!slots[index])slots[index]={index,label:THREAT_LABELS[index],distance,count:0,urgent};const slot=slots[index];slot.distance=Math.min(slot.distance,distance);slot.count++;slot.urgent||=urgent;
 }return slots;
}
