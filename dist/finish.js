import * as T from './vendor/three.module.js';

// Surfaces for everything built with createModelKit(): chamfered edges, baked shade and five finishes in one material.

// What metal and gloss reflect: a dark street with a cool moon above and warm windows along the horizon.
let street=null;
export function streetReflection(){
 if(street)return street;const w=128,h=64,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const up=y/(h-1)*2-1,i=(y*w+x)*4,row=Math.exp(-((up-.06)**2)/.012),block=Math.sin(x*.42)+Math.sin(x*1.13+2),lit=block>.55?row:0;
  const moon=Math.exp(-(((x-88)/9)**2+((up-.62)/.17)**2)),sky=up>0?.1+.1*up:.045;
  data[i]=Math.min(255,255*(sky*.72+lit*.62+moon*.85));data[i+1]=Math.min(255,255*(sky*.86+lit*.42+moon*.95));data[i+2]=Math.min(255,255*(sky*1.35+lit*.3+moon));data[i+3]=255;
 }
 street=new T.DataTexture(data,w,h);street.mapping=T.EquirectangularReflectionMapping;street.minFilter=street.magFilter=T.LinearFilter;street.userData.shared=true;street.needsUpdate=true;return street;
}

// Roughness and metalness of each part travel with its vertices, so a whole model still needs one draw call.
export const FINISH={metal:[.38,.62],paint:[.4,.12],plastic:[.58,0],wood:[.94,0],stone:[.97,0],rubber:[.86,0],gloss:[.16,.1]};
// Methods live on the class, so that clone() keeps them.
export class KitMaterial extends T.MeshStandardMaterial{
 constructor(options){super({vertexColors:true,envMap:streetReflection(),envMapIntensity:1.1,...options})}
 onBeforeCompile(shader){
  shader.vertexShader='attribute vec2 finish;\nvarying vec2 vFinish;\nvarying vec3 vSpot;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFinish=finish;vSpot=position;');
  shader.fragmentShader=`varying vec2 vFinish;varying vec3 vSpot;
float kitHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float kitWear(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kitHash(i),kitHash(i+vec3(1,0,0)),f.x),mix(kitHash(i+vec3(0,1,0)),kitHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(kitHash(i+vec3(0,0,1)),kitHash(i+vec3(1,0,1)),f.x),mix(kitHash(i+vec3(0,1,1)),kitHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float wear=kitWear(vSpot*7.);diffuseColor.rgb*=.92+.13*wear;')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(vFinish.x+(wear-.5)*.24,.08,1.);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=vFinish.y;');
 }
 customProgramCacheKey(){return'kit-finish'}
}

// A box with its edges cut off. Vertices from `userData.edge` on belong to the cut, which catches the light.
export function chamferBox(w,h,d){
 const size=[w/2,h/2,d/2],b=Math.min(.022,Math.min(w,h,d)*.2);if(b<.0045){const g=new T.BoxGeometry(w,h,d);g.userData.edge=Infinity;return g}
 const pos=[],nor=[],idx=[],a=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
 const point=(s,axis)=>s.map((v,i)=>v*(size[i]-(i===axis?0:b)));
 const face=(points,normal)=>{
  n.set(...normal).normalize();a.set(...points[1]).sub(c.set(...points[0]));const q=new T.Vector3(...points[2]).sub(c);if(a.cross(q).dot(n)<0)points.reverse();
  const at=pos.length/3;for(const p of points){pos.push(...p);nor.push(n.x,n.y,n.z)}for(let i=2;i<points.length;i++)idx.push(at,at+i-1,at+i);
 };
 const S=[-1,1],put=(pairs)=>{const s=[0,0,0];for(const [i,v] of pairs)s[i]=v;return s};
 for(let i=0;i<3;i++)for(const s of S){const j=(i+1)%3,k=(i+2)%3;face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>point(put([[i,s],[j,u],[k,v]]),i)),put([[i,s]]))}
 const edge=pos.length/3;
 for(let i=0;i<3;i++){const j=(i+1)%3,k=(i+2)%3;for(const u of S)for(const v of S){const p=(t,axis)=>point(put([[i,t],[j,u],[k,v]]),axis);face([p(-1,j),p(1,j),p(1,k),p(-1,k)],put([[j,u],[k,v]]))}}
 for(const x of S)for(const y of S)for(const z of S)face([0,1,2].map(axis=>point([x,y,z],axis)),[x,y,z]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);g.userData.edge=edge;return g;
}

// A finish guessed from the colour, for parts that do not name one.
const hsl={h:0,s:0,l:0};
export function guessFinish(color){color.getHSL(hsl,T.SRGBColorSpace);const {h,s,l}=hsl;if(s<.2&&l<.24)return'rubber';if(s<.17&&l<.8)return'metal';if(h>.04&&h<.13&&s<.52&&l<.66)return'wood';return'plastic'}

// Shade that never changes: undersides are dark, and things that stand on the street are darkest at the foot.
export function bakeShade(geometry,ground){
 const p=geometry.attributes.position,n=geometry.attributes.normal,c=geometry.attributes.color;
 for(let i=0;i<p.count;i++){const up=n.getY(i);let f=up<0?1+up*.38:1+up*.05;if(ground){const t=Math.min(1,Math.max(0,p.getY(i)/.5));f*=.66+.34*t*(2-t)}c.setXYZ(i,c.getX(i)*f,c.getY(i)*f,c.getZ(i)*f)}
}
