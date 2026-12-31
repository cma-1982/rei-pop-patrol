const assert=require('assert');
// Dressing is visual, except the gate posts: every random maze must stay walkable.
(async()=>{const T=await import('./dist/vendor/three.module.js'),{createStageScenery}=await import('./dist/stages.js'),{createNavigator}=await import('./dist/navigation.js'),{DISTRICT_STYLE}=await import('./dist/district-dressing.js');
 const scene=new T.Scene();scene.background=new T.Color();scene.fog=new T.Fog('#000',1,100);scene.add(new T.HemisphereLight(),new T.DirectionalLight());
 const obstacles=[],blockers=[],scenery=createStageScenery(scene,obstacles,blockers),limits={minX:-35,maxX:35,minZ:-203,maxZ:23};
 for(let run=0;run<45;run++){const index=run%3;scenery.set(index);scenery.update(run*.7);const l=scenery.layout,style=DISTRICT_STYLE[index];
  assert.equal(scene.background.getHexString(),new T.Color(style.fog).getHexString());assert.equal(scene.fog.far,style.fogFar);
  assert.equal(obstacles.length,blockers.length,'every collider has a matching blocker');
  const nav=createNavigator([...obstacles,...l.gates],300,1,.58,limits);
  assert(nav.findPath(l.start,l.items[0]).length,'first key reachable from the square, district '+index);
  assert(nav.findPath(l.items[0],l.gates[0].gatePoint).length,'first gate reachable, district '+index);
 }
 console.log('PASS: 45 random dressed districts stay walkable, with matching colliders and fog');
})().catch(e=>{console.error(e);process.exit(1)});
