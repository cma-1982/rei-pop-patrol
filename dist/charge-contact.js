import * as T from './vendor/three.module.js';

// Test the entire movement segment, then require a clear route to the target.
export function chargeContact(from,to,target,radius,nav){
 const closest=from.distanceToSquared(to)<1e-10?from:new T.Line3(from,to).closestPointToPoint(target,true,new T.Vector3());
 return closest.distanceTo(target)<radius&&nav.lineClear(closest,target,0);
}
