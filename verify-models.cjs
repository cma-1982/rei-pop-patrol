const assert=require('assert'),fs=require('fs'),path=require('path');
(async()=>{
 const T=await import('./dist/vendor/three.module.js'),{chamferBox,KitMaterial,FINISH,streetReflection}=await import('./dist/finish.js'),{createModelKit,STREET_SETS,streetModel,vendingModel,wreckModel,copies}=await import('./dist/street-models.js');
 const {KEY_ITEMS,createKeyItem,createItemStand}=await import('./dist/key-items.js'),{createWeaponModel}=await import('./dist/weapon-models.js'),{createRepairItem,REPAIR_ITEMS}=await import('./dist/repair-items.js'),{createRescueVehicle}=await import('./dist/rescue-vehicle.js');
 const bounds=o=>new T.Box3().setFromObject(o).getSize(new T.Vector3()),finite=o=>o.traverse(m=>{if(m.geometry)for(const key of ['position','normal','color'])for(const v of m.geometry.attributes[key]?.array||[])assert(Number.isFinite(v),key+' is a number')});

 // Cutting the edges never changes the size, and every face points outward.
 for(const size of [[1,1,1],[.05,2,.4],[3,.01,.5],[.3,.3,.02]]){const g=chamferBox(...size);g.computeBoundingBox();const s=g.boundingBox.getSize(new T.Vector3());[s.x,s.y,s.z].forEach((v,i)=>assert(Math.abs(v-size[i])<1e-6,'outer size kept'));
  const p=g.attributes.position,n=g.attributes.normal,ix=g.index,A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3();for(let i=0;i<ix.count;i+=3){A.fromBufferAttribute(p,ix.getX(i));B.fromBufferAttribute(p,ix.getX(i+1)).sub(A);C.fromBufferAttribute(p,ix.getX(i+2)).sub(A);N.fromBufferAttribute(n,ix.getX(i));const turn=B.cross(C).dot(N);assert(turn>0&&A.dot(N)>0,'faces outward')}}

 // Finishes travel with the vertices and survive clone().
 const kit=createModelKit();kit.box(1,1,1,'#ff0000',0,0,0,{f:'metal'}).as('wood').tube(.1,.1,1,'#00ff00',0,0,0);const made=kit.build('x').children[0],finish=made.geometry.attributes.finish;
 const near=(i,f)=>FINISH[f].forEach((v,j)=>assert(Math.abs(finish.array[i*2+j]-v)<1e-6));near(0,'metal');near(finish.count-1,'wood');
 const twin=made.material.clone();assert(twin instanceof KitMaterial&&twin.onBeforeCompile===made.material.onBeforeCompile&&twin.customProgramCacheKey()==='kit-finish'&&twin.envMap===streetReflection());
 const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>#include <roughnessmap_fragment>#include <metalnessmap_fragment>'};twin.onBeforeCompile(shader);assert(/vFinish=finish/.test(shader.vertexShader)&&/roughnessFactor=/.test(shader.fragmentShader)&&/metalnessFactor=/.test(shader.fragmentShader));
 const source=fs.readFileSync(path.join(__dirname,'dist/vendor/three.module.js'),'utf8');for(const chunk of ['color_fragment','roughnessmap_fragment','metalnessmap_fragment','begin_vertex'])assert(source.includes('#include <'+chunk+'>'),'the bundled three.js still has '+chunk);

 // Every key in the game has a model of its own that fits over its stand.
 const names=[...fs.readFileSync(path.join(__dirname,'dist/exploration.js'),'utf8').matchAll(/\{name:'([^']+)'/g)].map(m=>m[1]);assert.equal(names.length,15);assert.deepEqual([...names].sort(),[...KEY_ITEMS].sort());
 const shapes=new Set();for(const name of names){const g=createKeyItem(name,'#ffa54a');finite(g);const s=bounds(g);assert(s.y>.6&&s.y<1.4&&s.x<1.1&&s.z<.8,name+' fits '+s.toArray());shapes.add(s.toArray().map(v=>v.toFixed(3)).join());assert(g.children.length<=12)}assert.equal(shapes.size,15,'no two keys share a shape');
 {const s=bounds(createItemStand('#ffa54a'));assert(s.y<.74&&s.x<1.2,'the key floats clear of its stand')}

 let triangles=0;const count=g=>{finite(g);g.traverse(m=>{if(m.geometry)triangles+=(m.geometry.index||m.geometry.attributes.position).count/3})};
 for(const name of new Set(STREET_SETS.flat()))count(streetModel(name));for(let i=0;i<3;i++){count(vendingModel(i));count(wreckModel(i))}for(const id of ['rifle','shotgun','heavy'])count(createWeaponModel(id,'#ffffff'));for(const kind of REPAIR_ITEMS){const g=createRepairItem(kind);count(g);assert.equal(g.userData.model.position.y,.8)}
 const truck=createRescueVehicle();count(truck);const t=bounds(truck);assert(t.x<6.7&&t.z<2.6,'truck keeps its footprint '+t.toArray());assert(truck.children.length<=2,'one draw for paint, one for lamps');assert(triangles<120000,'model budget '+triangles);
 const list=copies('test',()=>kit.build('y'));assert(Array.isArray(list));
 console.log('PASS: chamfered boxes, finishes, fifteen keys, weapons, repair items, truck and street models');
})().catch(e=>{console.error(e);process.exit(1)});
