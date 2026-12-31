import * as T from './vendor/three.module.js';

// Collects many coloured boxes and draws them with one or two draw calls.
export function createBoxKit(){
 const lit=[],glow=[],base=new T.Matrix4(),local=new T.Matrix4(),turn=new T.Quaternion(),euler=new T.Euler();
 return{
  at(x=0,y=0,z=0,ry=0){base.makeRotationY(ry).setPosition(x,y,z);return this},
  box(w,h,d,color,x,y,z,{rx=0,ry=0,rz=0,light=false}={}){local.compose(new T.Vector3(x,y,z),turn.setFromEuler(euler.set(rx,ry,rz)),new T.Vector3(w,h,d));(light?glow:lit).push({matrix:base.clone().multiply(local),color});return this},
  build(name='box-kit'){
   const group=new T.Group();group.name=name;
   for(const [list,material] of [[lit,()=>new T.MeshStandardMaterial({roughness:.88})],[glow,()=>new T.MeshBasicMaterial()]]){
    if(!list.length)continue;const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material(),list.length),color=new T.Color();
    list.forEach((b,i)=>{mesh.setMatrixAt(i,b.matrix);mesh.setColorAt(i,color.set(b.color))});mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.frustumCulled=false;group.add(mesh);
   }
   return group;
  }
 };
}
export function disposeKit(group){group.removeFromParent();group.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();m.dispose?.()}})}
