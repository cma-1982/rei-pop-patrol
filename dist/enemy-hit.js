import * as T from './vendor/three.module.js';
import {enemyHeadCenter} from './creatures.js';
const bodyBounds=new T.Box3(new T.Vector3(-.52,.1,-.34),new T.Vector3(.52,1.55,.34));
// Body rays are tested in actor-local space; head spheres follow the animated root.
// Knocked-back or leaning enemies therefore retain their visible weak point.
export function traceEnemyHit(ray,distance,enemies){
 let nearest=distance,best=null;const point=new T.Vector3(),head=new T.Vector3(),scale=new T.Vector3();
 for(const enemy of enemies){const g=enemy.g;g.updateWorldMatrix(true,false);const localRay=ray.clone().applyMatrix4(g.matrixWorld.clone().invert());
  const bounds=g.userData.bodyBounds??(enemy.limbs?new T.Box3(new T.Vector3(-.33,.76,-.25),new T.Vector3(.33,1.55,.25)):bodyBounds);
  for(const box of [bounds,g.userData.extraBounds,g.userData.mountBounds,g.userData.shieldBounds])if(box&&localRay.intersectBox(box,point)){point.applyMatrix4(g.matrixWorld);const d=ray.origin.distanceTo(point);if(d<=nearest){nearest=d;best={enemy,head:false,point:point.clone()};if(box===g.userData.shieldBounds)best.shield=true;if(box===g.userData.mountBounds)best.mount=true}}
  for(const [part,limb] of Object.entries(enemy.limbs||{})){if(limb.broken)continue;
   if(g.userData.creature){
    limb.root.updateWorldMatrix(true,true);
    limb.root.traverse(partMesh=>{
     if(!partMesh.isMesh)return;
     if(!partMesh.geometry.boundingBox)partMesh.geometry.computeBoundingBox();
     const limbRay=ray.clone().applyMatrix4(partMesh.matrixWorld.clone().invert());
     if(!limbRay.intersectBox(partMesh.geometry.boundingBox,point))return;
     point.applyMatrix4(partMesh.matrixWorld);const d=ray.origin.distanceTo(point);
     if(d<=nearest){nearest=d;best={enemy,head:false,part,point:point.clone()}}
    });
    continue;
   }
   limb.root.updateWorldMatrix(true,false);const lr=ray.clone().applyMatrix4(limb.root.matrixWorld.clone().invert()),arm=part.startsWith('arm'),box=new T.Box3(new T.Vector3(arm?-.14:-.16,arm?-.72:-.8,-.2),new T.Vector3(arm?.14:.16,0,.18));if(lr.intersectBox(box,point)){point.applyMatrix4(limb.root.matrixWorld);const d=ray.origin.distanceTo(point);if(d<=nearest){nearest=d;best={enemy,head:false,part,point:point.clone()}}}}
  enemyHeadCenter(g,head);g.getWorldScale(scale);const radius=(g.userData.headRadius??.34)*Math.max(scale.x,scale.y,scale.z);
  if(ray.intersectSphere(new T.Sphere(head,radius),point)){const d=ray.origin.distanceTo(point);if(d<=nearest){nearest=d;best={enemy,head:true,point:point.clone()}}}
 }
 return best;
}
