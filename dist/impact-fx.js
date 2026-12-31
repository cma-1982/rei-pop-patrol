import * as T from './vendor/three.module.js';

// Bullet marks, sparks, dust, scorch marks and the muzzle glow. Every pool has a fixed size,
// so a long fight costs the same few draw calls as a single shot. Nothing here collides.
const MARKS=72,MARK_LIFE=14,SCORCHES=10,SCORCH_LIFE=16,SPARKS=120,PUFFS=72;

// Shades are linear light, not sRGB: 10 out of 255 already shows as mid grey.
function radialTexture(alphaAt,shadeAt=()=>255,size=64){
 const data=new Uint8Array(size*size*4),c=(size-1)/2;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(x-c)/c,dy=(y-c)/c,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),i=(y*size+x)*4,s=shadeAt(r,a);
  data[i]=data[i+1]=data[i+2]=s;data[i+3]=255*T.MathUtils.clamp(alphaAt(r,a),0,1);
 }
 const texture=new T.DataTexture(data,size,size);texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
}

export function createImpactFx(scene){
 const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1),matrix=new T.Matrix4(),quaternion=new T.Quaternion(),spin=new T.Quaternion(),size=new T.Vector3(),hidden=new T.Matrix4().makeScale(0,0,0);
 const wobble=a=>Math.sin(a*5+.6)*.07+Math.sin(a*9+2)*.05;

 function decals(count,life,texture,opacity,order){
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,count),slots=Array.from({length:count},()=>null);
  mesh.frustumCulled=false;mesh.renderOrder=order;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);for(let i=0;i<count;i++)mesh.setMatrixAt(i,hidden);mesh.count=0;scene.add(mesh);
  let next=0;
  const place=(i,s,scale)=>{mesh.setMatrixAt(i,matrix.compose(s.position,s.quaternion,size.set(s.size*scale,s.size*scale,1)));mesh.instanceMatrix.needsUpdate=true};
  const drop=i=>{slots[i]=null;mesh.setMatrixAt(i,hidden);mesh.instanceMatrix.needsUpdate=true};
  return{mesh,slots,
   add(point,normal,width,owner=null){
    quaternion.setFromUnitVectors(forward,normal).multiply(spin.setFromAxisAngle(forward,Math.random()*Math.PI*2));
    const s={position:point.clone().addScaledVector(normal,.012+next*.00012),quaternion:quaternion.clone(),size:width,life,owner};
    slots[next]=s;mesh.count=Math.max(mesh.count,next+1);place(next,s,1);next=(next+1)%count;
   },
   update(dt,alive){for(let i=0;i<mesh.count;i++){const s=slots[i];if(!s)continue;s.life-=dt;if(s.life<=0||s.owner&&!alive(s.owner)){drop(i);continue}if(s.life<.8)place(i,s,s.life/.8)}},
   clear(){for(let i=0;i<mesh.count;i++)drop(i);mesh.count=0;next=0}};
 }
 const marks=decals(MARKS,MARK_LIFE,radialTexture((r,a)=>r<.3?.95:r<.62+wobble(a)?.6*(1-(r-.3)/.45):0,r=>r<.27?1:r<.4?72:16),.9,1);
 const scorches=decals(SCORCHES,SCORCH_LIFE,radialTexture((r,a)=>(1-T.MathUtils.smoothstep(r,.25,.92+wobble(a)))*.85,()=>1),.8,1);

 const sparkPosition=new T.BufferAttribute(new Float32Array(SPARKS*6),3).setUsage(T.DynamicDrawUsage),sparkColor=new T.BufferAttribute(new Float32Array(SPARKS*6),3).setUsage(T.DynamicDrawUsage);
 const sparkGeometry=new T.BufferGeometry();sparkGeometry.setAttribute('position',sparkPosition);sparkGeometry.setAttribute('color',sparkColor);
 const sparkLines=new T.LineSegments(sparkGeometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));sparkLines.frustumCulled=false;sparkLines.visible=false;scene.add(sparkLines);
 let sparks=[];

 const puffPosition=new T.BufferAttribute(new Float32Array(PUFFS*3),3).setUsage(T.DynamicDrawUsage),puffColor=new T.BufferAttribute(new Float32Array(PUFFS*4),4).setUsage(T.DynamicDrawUsage);
 const puffGeometry=new T.BufferGeometry();puffGeometry.setAttribute('position',puffPosition);puffGeometry.setAttribute('color',puffColor);
 const puffPoints=new T.Points(puffGeometry,new T.PointsMaterial({size:.62,map:radialTexture(r=>(1-T.MathUtils.smoothstep(r,0,1))*.8),vertexColors:true,transparent:true,depthWrite:false}));puffPoints.frustumCulled=false;puffPoints.visible=false;scene.add(puffPoints);
 let puffs=[];

 // Always in the scene at zero, so firing never changes the light count and recompiles shaders.
 const glow=new T.PointLight('#ffc27a',0,11,1.5);glow.name='muzzle-glow';scene.add(glow);let glowLevel=0,glowDecay=20;

 function spark(point,normal,count,speed){
  for(let i=0;i<count;i++){
   const v=new T.Vector3(Math.random()-.5,Math.random()-.35,Math.random()-.5).multiplyScalar(1.5).add(normal).multiplyScalar(speed*(.45+Math.random()*.75)),life=.16+Math.random()*.22;
   sparks.push({p:point.clone().addScaledVector(normal,.03),v,life,max:life});
  }
  if(sparks.length>SPARKS)sparks.splice(0,sparks.length-SPARKS);
 }
 function puff(point,velocity,life,shade,alpha){puffs.push({p:point.clone(),v:velocity,life,max:life,shade,alpha});if(puffs.length>PUFFS)puffs.shift()}

 const fireTexture=radialTexture((r,a)=>1-T.MathUtils.smoothstep(r,.12,.86+wobble(a)*1.6));
 return{
  fireTexture,marks:marks.slots,scorches:scorches.slots,get sparkCount(){return sparks.length},get puffCount(){return puffs.length},glow,
  surface(point,normal,owner,power=1){
   marks.add(point,normal,.15+Math.min(2.5,power)*.055,owner);
   spark(point,normal,power<.5?3:6,3.2+power*.5);
   if(power>=.5||Math.random()<.35)puff(point.clone().addScaledVector(normal,.14),normal.clone().multiplyScalar(.5).add(new T.Vector3(0,.25,0)),.45+Math.random()*.2,.62,.3);
  },
  // A 20-rounds-a-second gun must not strobe: it gets a dim glow that barely decays between shots.
  muzzle(point,direction,power=1,sustained=false){
   glow.position.copy(point).addScaledVector(direction,.5);glowLevel=sustained?5:9+power*4;glowDecay=sustained?6:20;glow.intensity=glowLevel;
  },
  explosion(point){
   scorches.add(new T.Vector3(point.x,.02,point.z),up,4.6);
   spark(point.clone().setY(Math.max(.3,point.y)),up,26,7.5);this.dust(point,10,1.5,.3);
  },
  dust(point,count=8,spread=1,shade=.6){
   for(let i=0;i<count;i++){const a=i/count*Math.PI*2+Math.random()*.5,v=new T.Vector3(Math.cos(a)*spread*2.2,.35+Math.random()*.5,Math.sin(a)*spread*2.2);puff(new T.Vector3(point.x+Math.cos(a)*spread*.4,.18,point.z+Math.sin(a)*spread*.4),v,.6+Math.random()*.4,shade,.42)}
  },
  update(dt,alive=()=>true){
   marks.update(dt,alive);scorches.update(dt,alive);
   glowLevel*=Math.exp(-glowDecay*dt);glow.intensity=glowLevel<.05?0:glowLevel;
   sparks=sparks.filter(s=>(s.life-=dt)>0);
   sparks.forEach((s,i)=>{s.v.y-=11*dt;s.p.addScaledVector(s.v,dt);const heat=s.life/s.max;sparkPosition.setXYZ(i*2,s.p.x,s.p.y,s.p.z);sparkPosition.setXYZ(i*2+1,s.p.x-s.v.x*.022,s.p.y-s.v.y*.022,s.p.z-s.v.z*.022);sparkColor.setXYZ(i*2,heat,heat*.78,heat*.42);sparkColor.setXYZ(i*2+1,heat*.45,heat*.16,0)});
   sparkLines.visible=sparks.length>0;if(sparks.length){sparkGeometry.setDrawRange(0,sparks.length*2);sparkPosition.needsUpdate=sparkColor.needsUpdate=true}
   puffs=puffs.filter(s=>(s.life-=dt)>0);
   puffs.forEach((s,i)=>{s.v.multiplyScalar(Math.exp(-3.2*dt));s.p.addScaledVector(s.v,dt);const t=s.life/s.max;puffPosition.setXYZ(i,s.p.x,s.p.y,s.p.z);puffColor.setXYZW(i,s.shade,s.shade*.96,s.shade*.9,s.alpha*Math.min(1,t*1.6)*Math.min(1,(1-t)*9))});
   puffPoints.visible=puffs.length>0;if(puffs.length){puffGeometry.setDrawRange(0,puffs.length);puffPosition.needsUpdate=puffColor.needsUpdate=true}
  },
  clear(){marks.clear();scorches.clear();sparks=[];puffs=[];sparkLines.visible=puffPoints.visible=false;glowLevel=glow.intensity=0}
 };
}
