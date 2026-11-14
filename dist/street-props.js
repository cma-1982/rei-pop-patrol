import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

// Models are shared between stages; stage instances are discarded independently.
const entries=[['construction-barrier',1.05],['construction-cone',.7],['dumpster',1.2],['electricity-pole-single',3.8],['light-curved',3.5],['road-sign-stop',2.4],['road-sign-warning',2.35],['traffic-light',3.2]];
let library;
function loadLibrary(){
 if(library)return library;
 const loader=new GLTFLoader();
 library=Promise.all(entries.map(async ([name,height])=>{
  const gltf=await loader.loadAsync(new URL('./models/kenney-roads/'+name+'.glb',import.meta.url).href);
  const g=gltf.scene;g.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3());
  const scale=height/Math.max(.01,size.y);g.scale.setScalar(scale);g.position.y=-bounds.min.y*scale;
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=true;for(const material of (Array.isArray(m.material)?m.material:[m.material])){material.color?.multiplyScalar(.67);if(material.map){material.map.magFilter=T.NearestFilter;material.map.minFilter=T.NearestMipmapLinearFilter}}}});
  return g;
 }));return library;
}
export function createStreetProps(scene){
 const root=new T.Group();root.name='street-props';scene.add(root);let revision=0;
 function set(layout,stage){const current=++revision;root.clear();if(typeof window==='undefined')return;
  loadLibrary().then(models=>{if(current!==revision)return;for(const [i,wall] of layout.walls.entries()){
   if(i%2!==stage%2)continue;const horizontal=wall.w>wall.d,span=horizontal?wall.w:wall.d;
   for(const side of [-1,1]){const slot=(i*7+stage*3+(side>0?2:0))%models.length;const obj=models[slot].clone(true),along=((i%3)-1)*Math.min(2.3,span*.18),offset=(horizontal?wall.d:wall.w)/2+.38;
    obj.position.x=wall.x+(horizontal?along:side*offset);obj.position.z=wall.z+(horizontal?side*offset:along);obj.rotation.y=horizontal?(side>0?0:Math.PI):(side>0?Math.PI/2:-Math.PI/2);
    if((slot===5||slot===6)&&i%5===0)obj.rotation.z=.16;obj.name='street-prop-'+entries[slot][0];root.add(obj);
   }
  }}).catch(error=>console.warn('Street props unavailable:',error));
 }
 return{set,clear(){revision++;root.clear()},root};
}
