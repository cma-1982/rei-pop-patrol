import * as T from './vendor/three.module.js';
// Keep the articulated source skeletons for combat math, while drawing body parts
// with three shared instance buffers (box, sphere, four-sided spike). Boss costumes continue to render separately.
export function createActorBatchPool(scene,{capacity=1024}={}){
 const actors=new Map(),batches=new Map(),scaleMatrix=new T.Matrix4(),matrix=new T.Matrix4(),color=new T.Color();
 function make(shape,size,geometry,material){const mesh=new T.InstancedMesh(geometry,material,size);mesh.name='actor-batch-'+shape;mesh.count=0;mesh.castShadow=true;mesh.receiveShadow=shape==='box';mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);return{mesh,capacity:size,geometry,material}}
 for(const shape of ['box','sphere','spike']){const geometry=shape==='box'?new T.BoxGeometry(1,1,1):shape==='sphere'?new T.SphereGeometry(1,10,8):new T.ConeGeometry(1,1,4),material=new T.MeshStandardMaterial({color:'#ffffff',roughness:.82,flatShading:shape==='spike'});batches.set(shape,make(shape,capacity,geometry,material))}
 function remove(root){const actor=actors.get(root);if(!actor)return;for(const part of actor.parts)part.mesh.visible=part.visible;actors.delete(root)}
 function add(root){remove(root);const parts=[];root.traverse(mesh=>{if(!mesh.isMesh||!mesh.visible||Array.isArray(mesh.material))return;const p=mesh.geometry?.parameters;let shape,dimensions;if(mesh.geometry?.type==='BoxGeometry'){shape='box';dimensions=[p.width,p.height,p.depth]}else if(mesh.geometry?.type==='SphereGeometry'){shape='sphere';dimensions=[p.radius,p.radius,p.radius]}else if(mesh.geometry?.type==='ConeGeometry'&&p.radialSegments===4){shape='spike';dimensions=[p.radius,p.height,p.radius]}else return;parts.push({mesh,shape,dimensions,visible:mesh.visible});mesh.visible=false});actors.set(root,{parts})}
 function update(){
  const records={box:[],sphere:[],spike:[]};
  for(const [root,actor] of actors){if(!root.visible)continue;root.updateWorldMatrix(true,true);for(const part of actor.parts){let visible=true;for(let p=part.mesh.parent;p&&p!==root;p=p.parent)if(!p.visible){visible=false;break}if(visible)records[part.shape].push(part)}}
  for(const shape of ['box','sphere','spike']){const parts=records[shape];let batch=batches.get(shape);if(parts.length>batch.capacity){let size=batch.capacity;while(size<parts.length)size*=2;const old=batch.mesh;scene.remove(old);old.dispose();batch=make(shape,size,batch.geometry,batch.material);batches.set(shape,batch)}
   batch.mesh.count=parts.length;parts.forEach((part,i)=>{scaleMatrix.makeScale(...part.dimensions);matrix.copy(part.mesh.matrixWorld).multiply(scaleMatrix);batch.mesh.setMatrixAt(i,matrix);color.copy(part.mesh.material.color);if(part.mesh.material.isMeshBasicMaterial)color.multiplyScalar(1.45);batch.mesh.setColorAt(i,color)});
   batch.mesh.instanceMatrix.needsUpdate=true;if(batch.mesh.instanceColor)batch.mesh.instanceColor.needsUpdate=true;
  }
 }
 return{add,remove,update,get size(){return actors.size},get batches(){return [...batches.values()].map(b=>b.mesh)}};
}
