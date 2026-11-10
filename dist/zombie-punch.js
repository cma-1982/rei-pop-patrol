import * as T from './vendor/three.module.js';
export function startZombiePunch(enemy){const sides=[0,1].filter(i=>!enemy.limbs?.['arm'+i]?.broken);if(!sides.length){enemy.windupLeft=0;return false}enemy.punchTime=0;enemy.punchHit=false;const next=1-(enemy.punchSide||0);enemy.punchSide=sides.includes(next)?next:sides[0];enemy.windupLeft=enemy.windup+.34;enemy.previousFist=null;return true;}
export function updateZombiePunch(enemy,dt,targetCenter,onHit){
 if(enemy.limbs?.['arm'+enemy.punchSide]?.broken){enemy.windupLeft=0;return true}const old=enemy.punchTime;enemy.punchTime+=dt;const t=enemy.punchTime,w=enemy.windup,arm=enemy.g.userData.arms[enemy.punchSide],other=enemy.g.userData.arms[1-enemy.punchSide];
 let x=0;if(t<w)x=.25*T.MathUtils.smoothstep(t,0,w);else if(t<w+.12)x=T.MathUtils.smoothstep(t,w,w+.12);else x=1-T.MathUtils.smoothstep(t,w+.12,w+.34);
 if(enemy.crawl>.5){arm.rotation.x=2.2+x*.94;arm.position.y=1.42+x*.2;arm.position.z=0;other.rotation.x=2.5;other.position.y=1.42;other.position.z=0}else{arm.rotation.x=t<w?1.05-x*1.7:.6+x*.95;arm.position.z=t<w?.07*x:-.62*x;other.rotation.x=1.05;other.position.z=0}
 enemy.g.updateWorldMatrix(true,true);const fist=arm.userData.fist.getWorldPosition(new T.Vector3()),previous=enemy.previousFist||fist;enemy.previousFist=fist.clone();
 if(!enemy.punchHit&&t>=w+.055&&old<=w+.17&&targetCenter){const closest=new T.Line3(previous,fist).closestPointToPoint(targetCenter,true,new T.Vector3());if(closest.distanceTo(targetCenter)<.66*(enemy.boss?1.5:1)){enemy.punchHit=true;onHit()}}
 enemy.windupLeft=Math.max(0,w+.34-t);if(enemy.windupLeft===0){for(const a of enemy.g.userData.arms){a.rotation.x=1.05;a.position.y=1.42;a.position.z=0}return true}return false;
}
