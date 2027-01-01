import * as T from './vendor/three.module.js';
export function applyKnockback(actor,direction,kind='melee'){
 const kick=kind==='kick';
 const heavy=actor.boss||actor.mid;
 const push=actor.mount?(kick?3:1):heavy?(kick?11:5):(kick?27:16);
 const lift=actor.mount?0:heavy?(kick?4.5:1.8):(kick?7.2:5.5);
 actor.impulse=direction.clone().setY(0).normalize().multiplyScalar(push);
 actor.impulse.y=lift;
 actor.stun=heavy?.4:1;
 actor.path=[];actor.repath=0;actor.chargeLeft=0;actor.dashLeft=0;
}
export function updateKnockback(actor,dt,nav){if(!actor.impulse)return false;let remaining=dt;while(remaining>0){const h=Math.min(.015,remaining);remaining-=h;const old=actor.g.position.clone(),vx=actor.impulse.x,vz=actor.impulse.z;actor.g.position.addScaledVector(actor.impulse,h);nav.resolve(actor.g.position,.48);if(Math.abs(actor.g.position.x-old.x)<Math.abs(vx*h)*.4)actor.impulse.x=0;if(Math.abs(actor.g.position.z-old.z)<Math.abs(vz*h)*.4)actor.impulse.z=0;actor.impulse.y-=17*h;if(actor.g.position.y<=0){actor.g.position.y=0;actor.impulse.y=0}const drag=actor.g.position.y>0?2.2:9;actor.impulse.x*=Math.exp(-drag*h);actor.impulse.z*=Math.exp(-drag*h)}actor.stun=Math.max(0,actor.stun-dt);actor.g.rotation.x=actor.g.position.y>0?-.2:0;actor.g.rotation.z=actor.g.position.y>0?Math.sin(actor.g.position.y*2)*.13:0;if(actor.g.position.y===0&&Math.hypot(actor.impulse.x,actor.impulse.z)<.25){actor.impulse=null;actor.g.rotation.x=0;actor.g.rotation.z=0;return false}return true;}
