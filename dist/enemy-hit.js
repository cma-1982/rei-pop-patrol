import * as T from './vendor/three.module.js';
const bodyBounds=new T.Box3(new T.Vector3(-.52,.1,-.34),new T.Vector3(.52,1.55,.34));
// Body rays are tested in actor-local space; head spheres follow the animated root.
// Knocked-back or leaning enemies therefore retain their visible weak point.
export function traceEnemyHit(ray,distance,enemies){
 let nearest=distance,best=null;const point=new T.Vector3(),head=new T.Vector3(),scale=new T.Vector3();
 for(const enemy of enemies){const g=enemy.g;g.updateWorldMatrix(true,false);const localRay=ray.clone().applyMatrix4(g.matrixWorld.clone().invert());
  const bounds=enemy.limbs?new T.Box3(new T.Vector3(-.33,.76,-.25),new T.Vector3(.33,1.55,.25)):bodyBounds;
  if(localRay.intersectBox(bounds,point)){point.applyMatrix4(g.matrixWorld);const d=ray.origin.distanceTo(point);if(d<=nearest){nearest=d;best={enemy,head:false,point:point.clone()}}}
  for(const [part,limb] of Object.entries(enemy.limbs||{})){if(limb.broken)continue;limb.root.updateWorldMatrix(true,false);const lr=ray.clone().applyMatrix4(limb.root.matrixWorld.clone().invert()),arm=part.startsWith('arm'),box=new T.Box3(new T.Vector3(arm?-.14:-.16,arm?-.72:-.8,-.2),new T.Vector3(arm?.14:.16,0,.18));if(lr.intersectBox(box,point)){point.applyMatrix4(limb.root.matrixWorld);const d=ray.origin.distanceTo(point);if(d<=nearest){nearest=d;best={enemy,head:false,part,point:point.clone()}}}}
  head.set(0,1.84,0).applyMatrix4(g.matrixWorld);g.getWorldScale(scale);const radius=.34*Math.max(scale.x,scale.y,scale.z);
  if(ray.intersectSphere(new T.Sphere(head,radius),point)){const d=ray.origin.distanceTo(point);if(d<=nearest){nearest=d;best={enemy,head:true,point:point.clone()}}}
 }
 return best;
}
