import * as T from './vendor/three.module.js';
import {STREET_SETS,streetModel} from './street-models.js';

// Models are built once and shared between stages; stage instances are discarded independently.
const library=new Map(),model=name=>{if(!library.has(name))library.set(name,streetModel(name));return library.get(name)};
export function createStreetProps(scene){
 const root=new T.Group();root.name='street-props';scene.add(root);
 function set(layout,stage){root.clear();if(typeof window==='undefined')return;
  const names=STREET_SETS[stage];for(const [i,wall] of layout.walls.entries()){
   if(i%2!==stage%2)continue;const horizontal=wall.w>wall.d,span=horizontal?wall.w:wall.d;
   for(const side of [-1,1]){const slot=((i>>1)*3+stage+(side>0?5:0))%names.length,name=names[slot],obj=model(name).clone(true),along=((i%3)-1)*Math.min(2.3,span*.18),offset=(horizontal?wall.d:wall.w)/2+.38;
    obj.position.x=wall.x+(horizontal?along:side*offset);obj.position.z=wall.z+(horizontal?side*offset:along);obj.rotation.y=horizontal?(side>0?0:Math.PI):(side>0?Math.PI/2:-Math.PI/2);
    if((name==='stop'||name==='busstop')&&i%5===0)obj.rotation.z=.16;obj.name='street-prop-'+name;root.add(obj);
   }
  }
 }
 return{set,clear(){root.clear()},root};
}
