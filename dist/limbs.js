import * as T from './vendor/three.module.js';
export const PART_LABELS={arm0:'左腕',arm1:'右腕',leg0:'左脚',leg1:'右脚'};
export function initLimbs(e){
 e.limbs={};for(const [prefix,groups] of [['arm',e.g.userData.arms],['leg',e.g.userData.legs]])groups.forEach((root,i)=>{root.visible=true;e.limbs[prefix+i]={root,hp:Math.max(e.boss?8:1.5,e.maxHp*(e.boss?.14:.28)),broken:false}});
}
export function usableArms(e){return [0,1].filter(i=>!e.limbs?.['arm'+i]?.broken)}
export function legSpeed(e){const missing=[0,1].filter(i=>e.limbs?.['leg'+i]?.broken).length;return missing===2?.25:missing===1?.58:1}
export function damageLimb(e,key,damage,onBreak){const limb=e.limbs?.[key];if(!limb||limb.broken)return false;limb.hp-=damage;if(limb.hp>0)return false;onBreak?.(limb.root);limb.broken=true;limb.root.visible=false;return true}
// Clone owned geometry/materials: flying pieces must survive disposal of the actor.
export function cloneFragment(root){root.updateWorldMatrix(true,true);const clone=root.clone(true);root.matrixWorld.decompose(clone.position,clone.quaternion,clone.scale);clone.visible=true;clone.traverse(m=>{m.userData={};if(m.isMesh){m.visible=true;m.geometry=m.geometry.clone();m.material=m.material.clone();m.userData.ownMaterial=true;m.castShadow=true}});return clone}
export function resolveEnemyContact(position,enemies,previous,nav,groundY=0){
 for(let pass=0;pass<3;pass++)for(const e of enemies){if(e.entry||e.g.position.y>groundY+1.7)continue;const radius=e.mount?2.1:e.boss?1.3:.87,length=(e.crawl||0)*1.55*e.g.scale.y,sx=-Math.sin(e.g.rotation.y)*length,sz=-Math.cos(e.g.rotation.y)*length,rx=position.x-e.g.position.x,rz=position.z-e.g.position.z,along=length?Math.max(0,Math.min(1,(rx*sx+rz*sz)/(length*length))):0,cx=e.g.position.x+sx*along,cz=e.g.position.z+sz*along,dx=position.x-cx,dz=position.z-cz,d=Math.hypot(dx,dz);if(d>=radius)continue;
  let nx=dx,nz=dz;if(d<.00001){nx=previous.x-cx;nz=previous.z-cz;if(Math.hypot(nx,nz)<.00001)nz=1}const normalLength=Math.hypot(nx,nz);position.x=cx+nx/normalLength*radius;position.z=cz+nz/normalLength*radius;nav.resolve(position,.4,groundY);
 }
}
