// Soft dark patches where things meet the ground, so enemies and crates stand on the street instead of floating.
// Everything is one instanced mesh: a single draw call, no shadow map.
import * as T from './vendor/three.module.js';
const SIZE={heavy:.95,charger:.9,runner:.55,flanker:.55,spider:.8,bird:.6,cyclist:.95,warden:1.15,ringleader:1.25},MAX=110,RANGE=46;
export function createContactShadows(scene){
 const rings=3,sides=20,position=[],color=[],index=[];
 position.push(0,0,0);color.push(0,0,0,.78);
 for(let k=1;k<=rings;k++)for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2,r=k/rings;position.push(Math.cos(a)*r,0,Math.sin(a)*r);color.push(0,0,0,[.78,.72,.4,0][k])}
 for(let i=0;i<sides;i++){const n=(i+1)%sides;index.push(0,1+n,1+i);for(let k=0;k<rings-1;k++){const a=1+k*sides+i,b=1+k*sides+n,c=a+sides,d=b+sides;index.push(a,b,c,b,d,c)}}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));geometry.setAttribute('color',new T.Float32BufferAttribute(color,4));geometry.setIndex(index);
 const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),MAX);
 mesh.name='contact-shadows';mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=1;mesh.raycast=()=>{};scene.add(mesh);
 const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3();
 return{
  mesh,
  update(eye,enemies,props){
   let n=0;const put=(x,z,w,d)=>{if(n>=MAX||Math.hypot(x-eye.x,z-eye.z)>RANGE)return;m.compose(p.set(x,.078,z),q,s.set(w,1,d));mesh.setMatrixAt(n++,m)};
   for(const e of enemies){if(e.ambush||!e.g.visible)continue;const size=1.35*(e.boss?2.3:SIZE[e.type]??.68),lift=Math.max(0,1-Math.max(0,e.g.position.y)/(e.boss?9:5));if(lift>.08)put(e.g.position.x,e.g.position.z,size*(.6+lift*.4),size*(.6+lift*.4))}
   for(const o of props)if(o.y<.15&&o.g.visible!==false)put(o.x,o.z,o.w*.95+.2,o.d*.95+.2);
   mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  }
 };
}
