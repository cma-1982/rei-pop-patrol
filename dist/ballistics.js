import * as T from './vendor/three.module.js';

export function spreadDirection(direction,spread,random=Math.random){
 const forward=direction.clone().normalize(),right=new T.Vector3().crossVectors(forward,new T.Vector3(0,1,0)).normalize();
 if(right.lengthSq()<.01)right.set(1,0,0);const up=new T.Vector3().crossVectors(right,forward).normalize(),radius=Math.sqrt(random())*Math.tan(spread),angle=random()*Math.PI*2;
 return forward.addScaledVector(right,Math.cos(angle)*radius).addScaledVector(up,Math.sin(angle)*radius).normalize();
}
// Swept collision prevents a fast round from skipping a thin prop between frames.
export function advanceProjectile(projectile,dt,trace){
 const from=projectile.position.clone(),to=from.clone().addScaledVector(projectile.velocity,dt);to.y-=projectile.gravity*dt*dt/2;
 const delta=to.clone().sub(from),distance=delta.length(),hit=distance>0?trace(from,delta.clone().normalize(),distance,projectile):null;
 projectile.life-=dt;
 if(hit){projectile.position.copy(hit.point);return hit}
 projectile.position.copy(to);projectile.velocity.y-=projectile.gravity*dt;return null;
}
