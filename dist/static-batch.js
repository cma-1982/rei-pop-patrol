import * as T from './vendor/three.module.js';
// Bake only opaque, untextured static decoration. Original meshes stay available
// to the existing ray/collision lists; their visibility does not affect ray tests.
export function batchStaticMeshes(root,{exclude=[],minimum=4}={}){
 const excluded=new Set(exclude),groups=new Map();root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();
 root.traverse(m=>{if(!m.isMesh||m.isInstancedMesh||!m.visible||excluded.has(m)||!m.geometry?.attributes.position||!m.geometry.attributes.normal)return;const a=m.material;if(!a||Array.isArray(a)||a.transparent||a.vertexColors||a.map||a.normalMap||a.alphaMap)return;
  const key=JSON.stringify([a.type,a.color?.getHex(),a.emissive?.getHex(),a.emissiveIntensity,a.roughness,a.metalness,a.side,a.depthTest,a.depthWrite,a.toneMapped,a.wireframe,a.flatShading,m.castShadow,m.receiveShadow,m.renderOrder,m.layers.mask]);
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(m);
 });
 let sources=0,batches=0;
 for(const meshes of groups.values()){
  if(meshes.length<minimum)continue;const chunks=meshes.map(m=>{const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();return g.applyMatrix4(inverse.clone().multiply(m.matrixWorld))}),count=chunks.reduce((n,g)=>n+g.attributes.position.count,0);
  const positions=new Float32Array(count*3),normals=new Float32Array(count*3),uvs=new Float32Array(count*2);let offset=0;
  for(const g of chunks){positions.set(g.attributes.position.array,offset*3);normals.set(g.attributes.normal.array,offset*3);if(g.attributes.uv)uvs.set(g.attributes.uv.array,offset*2);offset+=g.attributes.position.count;g.dispose()}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('normal',new T.BufferAttribute(normals,3));geometry.setAttribute('uv',new T.BufferAttribute(uvs,2));geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const first=meshes[0],merged=new T.Mesh(geometry,first.material);merged.name='static-batch';merged.castShadow=first.castShadow;merged.receiveShadow=first.receiveShadow;merged.renderOrder=first.renderOrder;merged.layers.mask=first.layers.mask;merged.userData.staticBatch=true;root.add(merged);
  for(const m of meshes){m.visible=false;m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;m.userData.staticBatchSource=true}
  sources+=meshes.length;batches++;
 }
 return{sources,batches};
}
