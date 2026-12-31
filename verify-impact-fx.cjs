const assert=require('assert');
(async()=>{
 const T=await import('./dist/vendor/three.module.js'),{createImpactFx}=await import('./dist/impact-fx.js');
 const scene=new T.Scene(),fx=createImpactFx(scene),children=scene.children.length,wall={},gate={},n=new T.Vector3(1,0,0),live=a=>a.filter(Boolean).length;
 const lights=()=>{let c=0;scene.traverse(o=>{if(o.isLight)c++});return c},before=lights();

 fx.surface(new T.Vector3(2,1,3),n,wall,1);
 const mark=fx.marks[0],facing=new T.Vector3(0,0,1).applyQuaternion(mark.quaternion);
 assert(facing.distanceTo(n)<1e-6,'a bullet mark lies flat on the wall it hit');
 assert(mark.position.x>2&&mark.position.x<2.05,'and sits just in front of it');
 assert(fx.sparkCount>0&&fx.puffCount>0);

 fx.surface(new T.Vector3(0,1,0),n,gate,1);fx.update(.016,o=>o!==gate);
 assert.equal(live(fx.marks),1,'marks vanish with the gate or panel they were on');

 for(let i=0;i<500;i++){fx.surface(new T.Vector3(0,1,i*.01),n,wall,.3);fx.explosion(new T.Vector3(i,0,0));fx.muzzle(new T.Vector3(),n,1,true)}
 fx.update(.016);
 assert(fx.marks.length<=72&&fx.scorches.length<=10&&fx.sparkCount<=120&&fx.puffCount<=72,'pools stay bounded');
 assert.equal(scene.children.length,children,'effects never add scene objects');assert.equal(lights(),before,'firing never changes the light count');

 let low=9,high=0;for(let i=0;i<60;i++){fx.muzzle(new T.Vector3(),n,.3,true);high=Math.max(high,fx.glow.intensity);for(let k=0;k<3;k++)fx.update(.05/3);if(i>5)low=Math.min(low,fx.glow.intensity)}
 assert(low/high>.7,'rapid fire glows steadily instead of strobing');

 for(let i=0;i<400;i++)fx.update(.05);
 assert.equal(live(fx.marks)+live(fx.scorches)+fx.sparkCount+fx.puffCount,0,'everything fades');assert.equal(fx.glow.intensity,0);
 fx.explosion(new T.Vector3());fx.surface(new T.Vector3(),n,wall);fx.clear();
 assert.equal(live(fx.marks)+live(fx.scorches)+fx.sparkCount+fx.puffCount,0,'a new stage starts clean');
 console.log('PASS: impact marks align, follow their wall, stay bounded, fade, never strobe or change lights');
})().catch(e=>{console.error(e);process.exit(1)});
