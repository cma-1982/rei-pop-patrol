// A red arc around the crosshair that keeps pointing at whatever just hit the player.
const LIFE=1.3,FADE=.5;

// Clockwise angle from straight ahead, in radians. yaw 0 looks toward -z.
export function hitAngle(origin,position,yaw){
 const dx=origin.x-position.x,dz=origin.z-position.z;if(Math.hypot(dx,dz)<.3)return null;
 return Math.atan2(dx*Math.cos(yaw)-dz*Math.sin(yaw),-dx*Math.sin(yaw)-dz*Math.cos(yaw));
}

export function createHitDirection($){
 let left=0,source=null;
 return{
  show(origin){if(!origin)return;source={x:origin.x,z:origin.z};left=LIFE},
  clear(){left=0;$('hitDirection').hidden=true},
  update(dt,position,yaw,visible){
   if(left<=0)return;left-=dt;const angle=visible&&left>0?hitAngle(source,position,yaw):null;$('hitDirection').hidden=angle===null;if(angle===null)return;
   $('hitDirection').style.transform=`rotate(${angle.toFixed(3)}rad)`;$('hitDirection').style.opacity=Math.min(1,left/FADE).toFixed(2);
  }
 };
}
