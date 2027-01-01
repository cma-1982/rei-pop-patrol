import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {createPixelSurvivor,animatePixelSurvivor,hasPixelSurvivor} from './pixel-survivors.js';

// The fifteen people of the story (same order as PEOPLE in story.js), drawn in the same anime manner as Rei:
// smooth lofted bodies, painted faces, hair made of locks, stepped shading and an ink outline.
// The outline is baked into each mesh as an inverted hull, so it costs no extra draw calls.
const INK='#2b2630',WHITE='#f6f3ec',D=Math.PI/180;
export const LOOKS=[
 [
  {who:'mina',skin:'#ffc9b2',hair:'#7a4a3a',style:'long',eyes:'#b0603c',face:'soft',scale:.94,build:.92},
  {who:'takumi',skin:'#eaa98a',hair:'#2f2b36',style:'short',eyes:'#4b6b52',face:'sharp',scale:1.04,build:1.08},
  {who:'haru',skin:'#ffc5ab',hair:'#3f3a5c',style:'messy',eyes:'#5a62b0',face:'boy',scale:.92,build:.92}
 ],[
  {who:'yuji',skin:'#d69674',hair:'#2a272d',style:'short',eyes:'#5a4632',face:'rough',scale:1.08,build:1.2},
  {who:'sachi',skin:'#f8bfa5',hair:'#5c3a30',style:'bun',eyes:'#3f8a86',face:'calm',scale:.99,build:.96},
  {who:'ren',skin:'#fec4ab',hair:'#d4452f',style:'spiky',eyes:'#c98a2a',face:'sharp',scale:1.03,build:1}
 ],[
  {who:'gen',skin:'#de9f7e',hair:'#e2e0da',style:'elder',eyes:'#5a4a3a',face:'elder',scale:.95,build:1.04},
  {who:'nagi',skin:'#ffc9b2',hair:'#3f3a5c',style:'pony',eyes:'#5a62b0',face:'calm',scale:.98,build:.94},
  {who:'akari',skin:'#ffccb5',hair:'#a5683a',style:'bob',eyes:'#3f8f5c',face:'soft',scale:.95,build:.92}
 ],
 // The modelled figures only stand in until the pictures load, so the newcomers borrow an outfit (`like`).
 [
  {who:'mei',like:'mina',skin:'#ffc9b2',hair:'#8a6a3a',style:'long',eyes:'#4f8a4a',face:'soft',scale:.95,build:.92},
  {who:'daichi',like:'haru',skin:'#eab592',hair:'#2a2a33',style:'short',eyes:'#4a5a7a',face:'sharp',scale:1.05,build:1.08},
  {who:'rin',like:'ren',skin:'#ffd0ba',hair:'#3fb3a0',style:'bob',eyes:'#b0603c',face:'sharp',scale:.98,build:.94}
 ],[
  {who:'kaede',like:'mina',skin:'#f6bfa0',hair:'#7a3238',style:'pony',eyes:'#b0603c',face:'calm',scale:.98,build:.95},
  {who:'tetsu',like:'yuji',skin:'#de9f7e',hair:'#b4bac2',style:'short',eyes:'#5a4a3a',face:'elder',scale:1,build:1.14},
  {who:'hina',like:'akari',skin:'#ffd0ba',hair:'#3b2c34',style:'bob',eyes:'#8a5a3a',face:'soft',scale:.78,build:.84}
 ]
];

// --- shapes -----------------------------------------------------------------------------------
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k;
// Closed loops of equal length become one smooth skin. `open` loops are C shaped: outside, then back along the inside.
function skinOf(rows,open=false){
 const n=rows[0].length,pos=[],index=[];for(const r of rows)for(const v of r)pos.push(v.x,v.y,v.z);
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;index.push(a,a+n,b,b,a+n,b+n)}
 for(const end of [0,rows.length-1]){const o=end*n,flip=end?1:0,tri=(a,b,c)=>flip?index.push(a,c,b):index.push(a,b,c);
  if(open)for(let j=0;j<n/2-1;j++){tri(o+j,o+j+1,o+n-1-j);tri(o+j+1,o+n-2-j,o+n-1-j)}
  else{const c=new T.Vector3();for(const v of rows[end])c.add(v);c.divideScalar(n);const m=pos.length/3;pos.push(c.x,c.y,c.z);for(let j=0;j<n;j++)tri(o+j,o+(j+1)%n,m)}}
 let volume=0;const p=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]];for(let i=0;i<index.length;i+=3){const [a,b,c]=[p(index[i]),p(index[i+1]),p(index[i+2])];volume+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])}
 if(volume<0)for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g;
}
// Rings are [height, half width, half depth, z offset, fold depth], bottom to top. `at` blends them smoothly.
function at(rings,y){
 let i=0;while(i<rings.length-2&&y>rings[i+1][0])i++;const a=rings[i],b=rings[i+1],p=rings[i-1]||a,q=rings[i+2]||b,h=b[0]-a[0],t=clamp((y-a[0])/h,0,1),t2=t*t,t3=t2*t;
 return[y,...[1,2,3,4].map(k=>{const v=r=>r[k]||0,m0=p===a?(v(b)-v(a)):(v(b)-v(p))/(b[0]-p[0])*h,m1=q===b?(v(b)-v(a)):(v(q)-v(a))/(q[0]-a[0])*h;const r=(2*t3-3*t2+1)*v(a)+(t3-2*t2+t)*m0+(-2*t3+3*t2)*v(b)+(t3-t2)*m1;return k<3?Math.max(.001,r):r})];
}
// Angle 0 is the front (-z), a quarter turn is +x.
const edge=([y,x,z,cz,fold],a,lift=0)=>{const f=1+(fold||0)*Math.cos(a*9+1),s=Math.sin(a),c=Math.cos(a),e=.9;return new T.Vector3((x*f+lift)*Math.sign(s)*Math.abs(s)**e,y,(cz||0)-(z*f+lift)*Math.sign(c)*Math.abs(c)**e)};
const heights=(rings,y0,y1,step)=>{const n=Math.max(2,Math.ceil((y1-y0)/step)),out=[];for(let i=0;i<=n;i++)out.push(mix(y0,y1,i/n));return out};
function loft(rings,{seg=22,step=.028}={}){const y0=rings[0][0],y1=rings.at(-1)[0];return skinOf(heights(rings,y0,y1,step).map(y=>{const r=at(rings,y),row=[];for(let j=0;j<seg;j++)row.push(edge(r,j/seg*Math.PI*2));return row}))}
// Part of a loft lifted off its surface: open coats, bands, pockets, collars. `a0`/`a1` may depend on height.
function wrap(rings,y0,y1,a0,a1,lift=.006,{thick=.012,seg=18,step=.03}={}){const L=typeof lift==='function'?lift:()=>lift;
 const f=v=>typeof v==='function'?v:()=>v;return skinOf(heights(rings,y0,y1,step).map(y=>{const r=at(rings,y),k=(y-y0)/(y1-y0),s=f(a0)(k),e=f(a1)(k),row=[];for(let j=0;j<=seg;j++)row.push(edge(r,mix(s,e,j/seg),L(j/seg)));for(let j=seg;j>=0;j--)row.push(edge(r,mix(s,e,j/seg),typeof lift==='function'?-.012:lift-thick));return row}),true);
}
// A ribbon or lock of hair along a curve; `width` is a list of half widths from root to tip.
function ribbon(points,width,thick,{steps=9,seg=7,centre=null}={}){
 const curve=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:new T.Vector3(...p)),false,'centripetal'),rows=[],w=t=>{const k=t*(width.length-1),i=Math.min(width.length-2,Math.floor(k));return mix(width[i],width[i+1],k-i)};
 for(let i=0;i<=steps;i++){const t=i/steps,p=curve.getPoint(t),d=curve.getTangent(t),out=centre?p.clone().sub(centre):new T.Vector3(0,0,-1);out.addScaledVector(d,-out.dot(d));if(out.lengthSq()<1e-8)out.set(1,0,0);out.normalize();const side=new T.Vector3().crossVectors(d,out),a=w(t),b=Math.min(thick,a*.8);rows.push(Array.from({length:seg},(_,j)=>{const q=j/seg*Math.PI*2;return p.clone().addScaledVector(side,Math.cos(q)*a).addScaledVector(out,Math.sin(q)*b)}))}
 return skinOf(rows);
}
// A box with rounded edges and one smooth surface.
function rounded(w,h,d,r=.02,n=3){
 r=Math.min(r,w/2,h/2,d/2);const g=new T.BoxGeometry(w,h,d,n,n,n),p=g.attributes.position,nn=g.attributes.normal,v=new T.Vector3(),core=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);core.set(clamp(v.x,-w/2+r,w/2-r),clamp(v.y,-h/2+r,h/2-r),clamp(v.z,-d/2+r,d/2-r));v.sub(core);if(v.lengthSq()>1e-9)v.normalize();else v.fromBufferAttribute(nn,i);nn.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,core.x+v.x*r,core.y+v.y*r,core.z+v.z*r)}
 return g;
}

// --- surface ----------------------------------------------------------------------------------
const tone=(hex,k)=>{const c=new T.Color(hex);return k<0?c.multiplyScalar(1+k):c.lerp(new T.Color('#ffffff'),k)};
// Three flat steps of light, a little light of their own so faces read at night, and a rim along the edge.
function toon(options={}){
 const steps=new T.DataTexture(new Uint8Array([105,105,165,215]),4,1,T.RedFormat);steps.minFilter=steps.magFilter=T.NearestFilter;steps.needsUpdate=true;
 const m=new T.MeshToonMaterial({gradientMap:steps,...options});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*(.09+.16*smoothstep(.62,.68,1.-abs(dot(normalize(vNormal),normalize(vViewPosition)))));')};
 return m;
}
let cloth=null,glow=null;const faces=new Map();

// --- faces --------------------------------------------------------------------------------------
// Head shape: [height from the middle of the head, half width, half depth, z offset].
const SKULL=[[-.2,.012,.012,-.108],[-.192,.04,.035,-.1],[-.165,.08,.078,-.072],[-.115,.126,.132,-.034],[-.05,.156,.17,-.008],[.03,.17,.186,.004],[.1,.164,.18,.01],[.16,.128,.142,.012],[.195,.07,.08,.012],[.21,.012,.014,.012]];
const PX=384,FRAMES=4; // worried, worried blink, smiling, laughing
const FX=x=>(x+.16)*1200,FY=y=>(.12-y)*1200;
function paintFace(look){
 if(faces.has(look.who))return faces.get(look.who);
 const canvas=typeof document!=='undefined'&&document.createElement?.('canvas');if(!canvas?.getContext)return null;
 const c=canvas.getContext('2d');if(!c?.bezierCurveTo)return null;canvas.width=PX*FRAMES;canvas.height=PX;const skin='#'+tone(look.skin,-.22).getHexString(T.SRGBColorSpace),deep='#'+tone(look.skin,-.42).getHexString(T.SRGBColorSpace),brow='#'+tone(look.hair,look.face==='elder'?-.1:-.25).getHexString(T.SRGBColorSpace),iris=new T.Color(look.eyes),css=(k)=>'#'+(k<0?iris.clone().multiplyScalar(1+k):iris.clone().lerp(new T.Color('#fff'),k)).getHexString(T.SRGBColorSpace);
 const K={soft:{w:52,h:52,lash:9,wing:1,brow:6},calm:{w:51,h:45,lash:9,wing:1,brow:6},boy:{w:49,h:47,lash:7,wing:0,brow:8},sharp:{w:49,h:39,lash:8,wing:.5,brow:9},rough:{w:43,h:32,lash:7,wing:0,brow:13},elder:{w:39,h:25,lash:6,wing:0,brow:12}}[look.face];
 const line=(w,color,draw)=>{c.lineWidth=w;c.strokeStyle=color;c.lineCap=c.lineJoin='round';c.beginPath();draw();c.stroke()};
 for(let f=0;f<FRAMES;f++){
  c.save();c.translate(f*PX,0);c.beginPath();c.rect(0,0,PX,PX);c.clip();
  const happy=f>1,shut=f===1||f===3,ey=FY(-.05);
  // Cheeks and nose.
  for(const s of [-1,1]){const x=192+s*96,y=ey+58,g=c.createRadialGradient(x,y,2,x,y,30);g.addColorStop(0,`rgba(240,104,92,${happy?.5:look.face==='rough'||look.face==='elder'?.2:.34})`);g.addColorStop(1,'rgba(240,104,92,0)');c.fillStyle=g;c.fillRect(x-32,y-32,64,64)}
  c.fillStyle=skin;c.beginPath();c.moveTo(189,ey+36);c.lineTo(203,ey+52);c.lineTo(186,ey+54);c.fill();
  for(const s of [-1,1]){
   c.save();c.translate(192+s*80,ey);c.scale(s,1); // +x is the outer corner
   const {w,h}=K;
   if(shut){line(K.lash,INK,()=>{if(happy){c.moveTo(-w*.85,h*.35);c.quadraticCurveTo(0,-h*.75,w*.95,h*.3)}else{c.moveTo(-w*.85,h*.1);c.quadraticCurveTo(0,h*.75,w*.95,h*.05)}});if(K.wing)line(5,INK,()=>{c.moveTo(w*.85,happy?h*.2:h*.2);c.lineTo(w*1.2,happy?h*.42:h*.4)})}
   else{
    const lid=()=>{c.moveTo(-w*.9,h*.12);c.bezierCurveTo(-w*.6,-h*.95,w*.45,-h*1.12,w,-h*.18)},shape=()=>{c.beginPath();lid();c.bezierCurveTo(w*.85,h*.75,w*.3,h*.98,-w*.1,h*.94);c.bezierCurveTo(-w*.55,h*.88,-w*.8,h*.55,-w*.9,h*.12);c.closePath()};
    c.save();shape();c.fillStyle='#fffdf8';c.fill();c.clip();
    const ix=-w*.02,iw=w*.6,ih=h*(h>30?.98:1.12),g=c.createLinearGradient(0,-ih,0,ih);g.addColorStop(0,css(-.72));g.addColorStop(.45,css(-.2));g.addColorStop(1,css(.5));c.fillStyle=g;c.beginPath();c.ellipse(ix,0,iw,ih,0,0,7);c.fill();line(3.5,css(-.8),()=>c.ellipse(ix,0,iw,ih,0,0,7));
    c.fillStyle=css(-.86);c.beginPath();c.ellipse(ix,-h*.05,iw*.42,ih*.48,0,0,7);c.fill();
    c.fillStyle=css(.68);c.beginPath();c.ellipse(ix,ih*.62,iw*.5,ih*.2,0,0,7);c.fill();
    c.fillStyle='rgba(60,40,70,.3)';c.fillRect(-w*1.2,-h*1.2,w*2.4,h*.62);c.restore();
    // Lights sit on the same side of both eyes.
    c.fillStyle='#fff';c.beginPath();c.ellipse(ix-s*iw*.38,-h*.38,iw*.34,h*.27,0,0,7);c.fill();c.beginPath();c.arc(ix+s*iw*.42,h*.4,iw*.16,0,7);c.fill();
    line(K.lash,INK,lid);if(K.wing){line(K.lash*.75,INK,()=>{c.moveTo(w*.92,-h*.2);c.quadraticCurveTo(w*1.12,-h*.3,w*1.26,-h*(.5*K.wing))});line(4,INK,()=>{c.moveTo(w*.7,-h*.55);c.lineTo(w*.98,-h*.85)})}
    line(2.6,deep,()=>{c.moveTo(-w*.45,-h*1.02);c.quadraticCurveTo(w*.2,-h*1.4,w*.85,-h*.72)});line(2.6,deep,()=>{c.moveTo(w*.1,h*1.02);c.quadraticCurveTo(w*.55,h*.95,w*.85,h*.45)});
   }
   if(look.face==='elder'){for(const q of [0,1,2])line(2.4,deep,()=>{c.moveTo(w*1.15,-2+q*7);c.lineTo(w*1.55,-9+q*11)});line(2.6,deep,()=>{c.moveTo(-w*.7,h*1.5);c.quadraticCurveTo(0,h*1.95,w*.7,h*1.55)})}
   const by=-Math.max(h,30)*1.05-17;line(K.brow,brow,()=>{if(happy){c.moveTo(-w*.72,by+2);c.quadraticCurveTo(w*.1,by-15,w*.95,by+4)}else{c.moveTo(-w*.68,by-9);c.quadraticCurveTo(w*.1,by-9,w*.98,by+10)}});
   c.restore();
  }
  // Mouth.
  const my=FY(-.142);
  if(happy){c.beginPath();c.moveTo(166,my-7);c.quadraticCurveTo(192,my-1,218,my-7);c.quadraticCurveTo(212,my+24,192,my+24);c.quadraticCurveTo(172,my+24,166,my-7);c.fillStyle='#93342f';c.fill();c.save();c.clip();c.fillStyle='#fff';c.fillRect(160,my-9,64,10);c.fillStyle='#f0837a';c.beginPath();c.ellipse(192,my+24,17,10,0,0,7);c.fill();c.restore();line(4,'#7d2f2c',()=>{c.moveTo(164,my-8);c.quadraticCurveTo(192,my-1,220,my-8)})}
  else{c.beginPath();c.ellipse(192,my+3,look.face==='soft'?11:13,look.face==='soft'?8:6,0,0,7);c.fillStyle='#93342f';c.fill();line(4,'#7d2f2c',()=>{c.moveTo(177,my+1);c.quadraticCurveTo(192,my-9,207,my+1)})}
  line(2.4,skin,()=>{c.moveTo(184,my+34);c.lineTo(200,my+34)});
  if(look.face==='rough'){c.fillStyle='rgba(58,46,50,.5)';for(let i=0;i<230;i++){const a=(i*137.5)%360*D,r=Math.sqrt(i/230),x=192+Math.cos(a)*r*98,y=my+8+Math.sin(a)*r*46;if(Math.abs(x-192)<34&&Math.abs(y-my-4)<17)continue;c.fillRect(x,y,2.6,3.4)}}
  if(look.who==='haru'){c.fillStyle='#f1d9b0';c.save();c.translate(286,ey+62);c.rotate(-.4);c.fillRect(-19,-7,38,14);c.fillStyle='#dcb98a';c.fillRect(-6,-7,12,14);c.restore()}
  if(look.who!=='mina'&&look.who!=='nagi')line(4,'rgba(110,84,74,.55)',()=>{c.moveTo(88,ey+68);c.lineTo(106,ey+80);c.moveTo(84,ey+80);c.lineTo(94,ey+86)});
  c.restore();
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=T.ClampToEdgeWrapping;t.repeat.set(1/FRAMES,1);faces.set(look.who,canvas);return canvas;
}
function facePatch(){
 const nx=22,ny=22,pos=[],uv=[],index=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const y=mix(-.194,.115,j/ny),r=at(SKULL,y),x=mix(-1,1,i/nx)*Math.min(.15,r[1]*.93),z=r[3]-r[2]*(1-Math.min(1,Math.abs(x)/r[1])**(2/.9))**.45-.0025;pos.push(x,y,z);uv.push((.16-x)/.32,(y+.2)/.32)}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,e=a+nx+1;index.push(a,e,b,b,e,e+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}

// --- people -------------------------------------------------------------------------------------
const NECK=1.485,HEAD=.19,ELBOW=.27,KNEE=.4;
export function createSurvivor(stage,index){
 const look=LOOKS[stage]?.[index]||LOOKS[0][0],who=look.like||look.who,b=look.build;if(hasPixelSurvivor(look.who))return createPixelSurvivor(look.who,stage,index);
 cloth??=toon({vertexColors:true});glow??=new T.MeshBasicMaterial({vertexColors:true});
 const root=new T.Group();root.name='survivor-'+stage+'-'+index;root.rotation.order='YXZ';const bones=[];
 const bone=(parent,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);g.userData.parts=[[],[]];bones.push(g);return g};
 const torso=bone(root,0,0,0),head=bone(root,0,NECK,0),legs=[-1,1].map(s=>bone(root,s*.078*b,.84,0)),arms=[-1,1].map(s=>bone(root,s*.168*b,1.365,0)),shins=legs.map(l=>bone(l,0,-KNEE,0)),fores=arms.map(a=>bone(a,0,-ELBOW,0));
 legs.forEach((l,i)=>l.userData.shin=shins[i]);arms.forEach((a,i)=>a.userData.fore=fores[i]);
 // Adds a shape and its ink line. `color` may depend on position; `fade` thins the line where limbs join.
 const put=(part,g,color,{x=0,y=0,z=0,rx=0,ry=0,rz=0,light=false,line=.0055,fade=null}={})=>{
  g.deleteAttribute('uv');if(x||y||z||rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z));
  const p=g.attributes.position,n=g.attributes.normal,count=p.count,a=new Float32Array(count*3),v=new T.Vector3(),fixed=typeof color==='function'?null:new T.Color(color);for(let i=0;i<count;i++)(fixed||new T.Color(color(v.fromBufferAttribute(p,i)))).toArray(a,i*3);
  g.setAttribute('color',new T.BufferAttribute(a,3));part.userData.parts[light?1:0].push(g);if(light||!line)return;
  const hull=g.clone(),hp=hull.attributes.position,hc=hull.attributes.color;for(let i=0;i<count;i++){v.fromBufferAttribute(p,i);const k=line*(fade?clamp(fade(v),0,1):1);hp.setXYZ(i,v.x+n.getX(i)*k,v.y+n.getY(i)*k,v.z+n.getZ(i)*k);hc.setXYZ(i,a[i*3]*.13+.006,a[i*3+1]*.1+.004,a[i*3+2]*.13+.01)}
  const ix=hull.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}part.userData.parts[0].push(hull);
 };
 const box=(part,w,h,d,c,x,y,z,o={})=>put(part,rounded(w,h,d,o.r||Math.min(w,h,d)*.3),c,{x,y,z,line:.004,...o});
 const orb=(part,r,c,x,y,z,o={})=>{const g=new T.SphereGeometry(r,14,10);if(o.s)g.scale(...o.s);put(part,g,c,{x,y,z,line:.004,...o})};
 const tube=(part,r1,r2,h,c,x,y,z,o={})=>put(part,new T.CylinderGeometry(r1,r2,h,16),c,{x,y,z,line:.004,...o}),hoop=(part,r,t,c,x,y,z,o={})=>put(part,new T.TorusGeometry(r,t,7,26,o.arc||Math.PI*2),c,{x,y,z,line:.003,...o});
 const wide=(rings,k=b,d=(k+1)/2)=>rings.map(([y,x,z,...rest])=>[y,x*k,z*d,...rest]);
 const strap=(rings,list,w,c,lift=.012)=>{const way=new T.CatmullRomCurve3(list.map(([a,y])=>new T.Vector3(a/100,y,0)),false,'centripetal').getPoints(22);put(torso,ribbon(way.map(q=>edge(at(rings,q.y),q.x*100*D,lift)),[w,w],.006,{steps:34,seg:6,centre:new T.Vector3(0,1.1,0)}),c,{line:.003})};

 // Base body.
 const BODY=wide([[.8,.14,.1,.005],[.88,.152,.108,.006],[1,.13,.092],[1.12,.142,.1,-.004],[1.25,.162,.11,-.006],[1.34,.158,.1],[1.4,.112,.08,.004],[1.44,.062,.062,.006]]);
 put(torso,loft([[1.38,.056,.056,.008],[1.46,.047,.049,.004],[1.57,.05,.052,-.004]]),look.skin,{line:.004});

 function trousers(c,{loose=1,hem=c,skinFrom=null}={}){
  put(torso,loft(wide([[.72,.1,.085],[.8,.15,.108,.005],[.9,.156,.113,.006],[.97,.142,.102]])),c);
  legs.forEach((l,i)=>{put(l,loft([[-.43,.056*loose,.06*loose,.004],[-.3,.062*loose,.068*loose],[-.12,.074*loose,.082*loose],[.02,.078,.09],[.07,.05,.06]]),c,{fade:v=>Math.min((v.y+.42)*12,(.02-v.y)*14)});
   put(shins[i],loft([[-.355,.058*loose,.064*loose,0,.05],[-.31,.052*loose,.058*loose,0,.03],[-.15,.052*loose,.062*loose,.006],[.02,.056*loose,.06*loose,.004],[.05,.03,.034]]),c,{fade:v=>(-.01-v.y)*14});if(hem!==c)put(shins[i],wrap([[-.355,.058*loose,.064*loose],[-.3,.054*loose,.06*loose]],-.352,-.318,0,Math.PI*2,.004),hem,{line:.003})});
 }
 function bareLegs(c){legs.forEach((l,i)=>{put(l,loft([[-.43,.042,.045,.002],[-.25,.055,.06],[0,.066,.078],[.05,.04,.05]]),c,{fade:v=>(v.y+.42)*12});put(shins[i],loft([[-.37,.03,.034,.008],[-.28,.034,.04,.008],[-.14,.045,.053,.012],[.01,.042,.045,.002],[.04,.024,.026]]),c,{fade:v=>(-.01-v.y)*14})})}
 function shoes(c,{sole='#f4f1ea',high=false,toe=c}={}){for(const s of shins){put(s,loft([[-.437,.047,.105,-.035],[-.425,.05,.112,-.036],[-.41,.05,.112,-.036]]),sole,{line:.004});put(s,loft([[-.412,.047,.107,-.036],[-.385,.047,.098,-.03],[-.355,.043,.066,-.008],[-.33,.04,.05,.004],[high?-.25:-.318,.043,.05,.006]]),v=>v.z<-.1?toe:c,{line:.004});for(let i=0;i<3;i++)box(s,.05,.008,.012,sole,0,-.368+i*.014,-.085+i*.017,{line:0,rx:-.6})}}
 function sleeves(c,{loose=1,cuff=null,short=false,long=0}={}){arms.forEach((a,i)=>{
  put(a,loft([[-.285,.045*loose,.047*loose,0,short?.06:0],[-.2,.049*loose,.052*loose],[-.08,.056*loose,.06*loose],[0,.06*b,.066],[.035,.045,.055],[.055,.012,.018]]),c,{fade:v=>Math.min(short?1:(v.y+.27)*14,(.01-v.y)*14)});
  if(short){put(fores[i],loft([[-.225,.024,.022],[-.12,.033,.034],[-.02,.036,.037],[.03,.03,.03]]),look.skin,{line:.004});return}
  put(fores[i],loft([[-.215-long,.038*loose,.04*loose,0,.05],[-.18,.044*loose,.047*loose,0,.03],[-.08,.044*loose,.048*loose],[.01,.045*loose,.047*loose],[.045,.02,.024]]),c,{fade:v=>(-.005-v.y)*14});
  if(cuff)put(fores[i],wrap([[-.215-long,.038*loose,.04*loose],[-.17,.043*loose,.046*loose]],-.213-long,-.178-long,0,Math.PI*2,.005),cuff,{line:.003})})}
 function hands(c=look.skin){fores.forEach((f,i)=>{const s=i?1:-1,o={line:.003};
  put(f,loft([[-.3,.016,.03,-.002],[-.265,.02,.036,-.002],[-.225,.019,.025],[-.195,.02,.022]],{seg:12}),c,o);
  for(let k=0;k<4;k++){const z=-.026+k*.0165,l=[.05,.06,.056,.044][k];put(f,ribbon([[0,-.285,z],[-s*.006,-.3-l*.45,z],[-s*.02,-.3-l*.9,z]],[.0095,.009,.007],.009,{steps:5,seg:6,centre:new T.Vector3(s,-.3,z)}),c,o)}
  put(f,ribbon([[-s*.004,-.24,-.022],[-s*.014,-.272,-.045],[-s*.022,-.298,-.05]],[.012,.01,.007],.01,{steps:5,seg:6,centre:new T.Vector3(s,-.26,0)}),c,o);
  const fist=new T.Object3D();fist.position.set(0,-.29,0);f.add(fist);arms[i].userData.fist=fist})}
 const jacket=(rings,c,gap,{lift=.014,y0=rings[0][0]+.001,y1=rings.at(-1)[0]-.01}={})=>put(torso,wrap(rings,y0,y1,k=>gap(k)*D,k=>(360-gap(k))*D,lift,{thick:.016,seg:34}),c);
 const collar=(c,r=.074,h=.05,gap=24)=>put(torso,wrap([[1.4,r+.018,r+.012,.006],[1.4+h,r,r,.008]],1.402,1.4+h,gap*D,(360-gap)*D,0,{thick:.012,step:.02}),c,{line:.004});
 const lapels=(c,y0=1.16,y1=1.42)=>{for(const s of [-1,1])put(torso,ribbon([edge(at(BODY,y0),s*13*D,.024),edge(at(BODY,(y0+y1)/2),s*26*D,.03),edge(at(BODY,y1),s*48*D,.028)],[.008,.036,.02],.006,{seg:6,centre:new T.Vector3(0,1.2,.1)}),c,{line:.004})};
 const buttons=(rings,c,n,y0,dy,a=0,r=.0095,lift=.012)=>{for(let i=0;i<n;i++){const p=edge(at(rings,y0-i*dy),a*D,lift);orb(torso,r,c,p.x,p.y,p.z,{line:.0025,s:[1,1,.5]})}};

 // What each of them wears and carries through the night.
 if(who==='mina'){
  const HOOD=wide([[.86,.162,.12,.005,.04],[.9,.182,.138,.004,.03],[1.02,.172,.13],[1.2,.178,.13],[1.33,.168,.114],[1.4,.12,.092,.006],[1.44,.07,.07,.01]]);
  bareLegs('#4a4357');put(torso,loft([[.6,.215,.185,0,.075],[.72,.19,.16,0,.06],[.86,.158,.122,0,.02],[.92,.146,.108]],{seg:54}),'#46548a');put(torso,wrap([[.6,.215,.185,0,.075],[.72,.19,.16,0,.06]],.622,.636,0,Math.PI*2,.004,{seg:54,thick:.008}),WHITE,{line:0});
  put(torso,loft(HOOD),'#f4a9bd');put(torso,wrap(HOOD,.862,.9,0,Math.PI*2,.005),'#dd8aa4',{line:.003});put(torso,wrap(HOOD,.94,1.07,k=>(-46+k*14)*D,k=>(46-k*14)*D,.009),'#ec9ab2',{line:.004});
  put(torso,ribbon([[-.11,1.43,-.045],[-.135,1.43,.06],[0,1.38,.155],[.135,1.43,.06],[.11,1.43,-.045]],[.03,.05,.075,.05,.03],.034,{steps:18,seg:9,centre:new T.Vector3(0,1.5,0)}),'#ec9ab2');for(const s of [-1,1]){put(torso,ribbon([edge(at(HOOD,1.4),s*22*D,.012),edge(at(HOOD,1.31),s*17*D,.012),edge(at(HOOD,1.22),s*19*D,.014)],[.005,.005],.005,{seg:6}),WHITE,{line:.0025})}
  sleeves('#f4a9bd',{loose:1.22,cuff:'#dd8aa4',long:.02});hands();shoes('#f3efe8',{sole:'#ffffff',toe:'#ff9fb8',high:true});
  hoop(torso,.092,.011,'#3f4460',0,1.475,.0,{rx:1.35,rz:0});for(const s of [-1,1]){tube(torso,.036,.036,.026,'#4fcbdc',s*.082,1.44,-.075,{rx:1.3,rz:s*.5});tube(torso,.024,.024,.032,'#2f3450',s*.084,1.437,-.078,{rx:1.3,rz:s*.5,line:0})}
 }
 if(who==='takumi'){
  const C='#1f8a72',J=wide([[.82,.158,.122,.004,.03],[.88,.166,.126,.004],[1.02,.156,.114],[1.2,.17,.12],[1.33,.168,.11],[1.4,.118,.088,.006],[1.44,.072,.07,.008]]);
  trousers('#474d5e',{loose:1.1,hem:'#343947'});for(const l of legs)box(l,.022,.12,.085,'#3b4151',Math.sign(l.position.x)*.074,-.2,0);
  put(torso,loft(J),C);put(torso,wrap(J,.822,.856,0,Math.PI*2,.005),'#16695a',{line:.003});put(torso,wrap(J,1.1,1.145,0,Math.PI*2,.004),'#e9f27a',{line:.003});put(torso,wrap(J,1.114,1.13,0,Math.PI*2,.006),'#f7fbe8',{line:0});put(torso,wrap(J,.84,1.42,-2.2*D,2.2*D,.004),'#0f4d43',{line:0});put(torso,wrap(J,1.2,1.27,24*D,50*D,.006),'#f7fbe8',{line:.003});
  collar('#16695a',.074,.06,16);sleeves(C,{loose:1.12,cuff:'#e9f27a'});hands();shoes('#d8763a',{sole:'#f4f1ea'});
  box(torso,.4,.42,.27,'#ef7f33',0,1.2,.275,{r:.03,line:.006});box(torso,.36,.02,.275,'#c9601f',0,1.33,.277,{line:0});box(torso,.41,.03,.05,'#f7fbe8',0,1.12,.394,{line:0});box(torso,.18,.12,.01,'#3a4152',0,1.23,.41);for(const s of [-1,1])strap(J,[[s*150,1.4],[s*70,1.415],[s*34,1.33],[s*32,1.1],[s*70,.99]],.019,'#3a4152');
  box(fores[1],.2,.15,.17,'#cda26b',-.075,-.34,-.03,{r:.008});box(fores[1],.035,.153,.173,'#eee0c0',-.075,-.34,-.03,{r:.004,line:0});
 }
 if(who==='haru'){
  const C='#2c3557',J=wide([[.8,.15,.112,.004,.02],[.9,.156,.114,.004],[1.02,.142,.102],[1.2,.158,.112],[1.33,.16,.104],[1.4,.114,.084,.006],[1.44,.068,.068,.008]]);
  trousers('#27304f');put(torso,loft(J),C);put(torso,wrap(J,.81,1.42,-1.4*D,1.4*D,.004),'#161c33',{line:0});buttons(J,'#f0c94f',5,1.35,.105,0,.011,.008);collar(C,.066,.062,5);put(torso,wrap([[1.44,.058,.058,.008],[1.475,.056,.056,.008]],1.445,1.472,0,Math.PI*2,.002),WHITE,{line:0});
  put(torso,wrap(J,1.23,1.265,-46*D,-26*D,.006),'#222a47',{line:.003});sleeves(C,{cuff:'#222a47'});hands();shoes('#6a4636',{sole:'#3a2a26'});
  strap(J,[[-60,1.42],[-22,1.3],[20,1.12],[62,.94],[88,.86]],.017,'#8f5a38');strap(J,[[-60,1.42],[-130,1.36],[-190,1.15],[-242,.9],[-272,.86]],.017,'#8f5a38');box(torso,.09,.2,.27,'#a4683f',.2,.76,.01,{r:.02});box(torso,.1,.11,.275,'#8a5432',.203,.812,.01,{r:.02});box(torso,.014,.05,.03,'#f0c94f',.256,.765,.01);
 }
 if(who==='yuji'){
  const C='#d89a35',Y='#f1f27e',J=wide([[.6,.19,.15,.004,.03],[.72,.182,.142,.004,.02],[.9,.172,.128,.002],[1.05,.165,.12],[1.22,.178,.126],[1.34,.172,.114],[1.4,.124,.094,.006],[1.44,.082,.08,.008]]);
  trousers('#b57c28',{loose:1.28,hem:Y});put(torso,loft(J),C);for(const y of [.66,1.1]){put(torso,wrap(J,y,y+.055,0,Math.PI*2,.005),Y,{line:.003});put(torso,wrap(J,y+.018,y+.037,0,Math.PI*2,.007),'#fbfbe8',{line:0})}put(torso,wrap(J,.61,1.42,-3*D,3*D,.007),'#8f6120',{line:.003});for(let i=0;i<4;i++){const p=edge(at(J,1.3-i*.15),0,.018);box(torso,.06,.018,.012,'#3a3a44',p.x,p.y,p.z)}
  put(torso,wrap(J,.955,1.0,0,Math.PI*2,.012),'#3a3a44',{line:.004});box(torso,.055,.05,.02,'#cfd3d8',0,.977,-.137);collar('#a87324',.086,.085,14);sleeves(C,{loose:1.3,cuff:Y});hands('#4a4a55');shoes('#33333c',{sole:'#1f1f26',high:true});
  strap(J,[[-150,1.38],[-60,1.41],[-28,1.28],[-30,1.0]],.02,'#3a3a44',.02);tube(torso,.062,.062,.36,'#d9422e',0,1.16,.2);orb(torso,.062,'#d9422e',0,1.34,.2);box(torso,.05,.05,.05,'#cfd3d8',0,1.41,.2);put(torso,ribbon([[.02,1.41,.2],[.16,1.45,.1],[.17,1.32,-.12],[.1,1.2,-.15]],[.012,.012],.012,{steps:16,seg:7,centre:new T.Vector3(0,1.3,0)}),'#3a3a44',{line:.003});box(torso,.06,.05,.04,'#f0c94f',.095,1.19,-.158);
 }
 if(who==='sachi'){
  const S='#58b3b4',J=wide([[.5,.215,.18,.01,.05],[.7,.186,.15,.006,.035],[.9,.162,.122,.004],[1.03,.146,.106],[1.2,.158,.114],[1.33,.16,.106],[1.41,.112,.084,.006]]);
  trousers(S);put(torso,loft(BODY),S);put(torso,wrap(BODY,1.28,1.43,k=>-(3+k*30)*D,k=>(3+k*30)*D,.003),look.skin,{line:0});for(const s of [-1,1])put(torso,ribbon([edge(at(BODY,1.27),0,.01),edge(at(BODY,1.35),s*18*D,.012),edge(at(BODY,1.42),s*42*D,.012)],[.012,.012],.005,{seg:6,centre:new T.Vector3(0,1.3,.1)}),'#3d9294',{line:.0025});
  jacket(J,'#f3f6f8',k=>k<.45?20-k*8:16+(k-.45)*26,{});lapels('#e3e9ee');sleeves('#f3f6f8',{loose:1.14,cuff:'#dbe3e9'});hands();shoes('#f3efe8',{sole:'#cfd8dd'});
  put(torso,wrap(J,.78,.9,30*D,62*D,.02),'#e6ecf0',{line:.003});put(torso,wrap(J,.78,.9,-62*D,-30*D,.02),'#e6ecf0',{line:.003});{const p=edge(at(J,1.21),-38*D,.024);box(torso,.06,.04,.008,'#ffffff',p.x,p.y,p.z,{ry:.55});box(torso,.06,.012,.01,'#4a7ad0',p.x,p.y+.012,p.z,{ry:.55,line:0})}
  put(torso,ribbon([edge(at(J,1.43),-150*D,.03),edge(at(J,1.4),-58*D,.034),edge(at(BODY,1.26),-22*D,.03),edge(at(BODY,1.16),0,.034),edge(at(BODY,1.26),22*D,.03),edge(at(J,1.4),58*D,.034),edge(at(J,1.43),150*D,.03)],[.007,.007],.007,{steps:26,seg:6,centre:new T.Vector3(0,1.3,0)}),'#39455c',{line:.002});{const p=edge(at(BODY,1.13),0,.036);tube(torso,.02,.02,.012,'#cfd8dd',p.x,p.y,p.z,{rx:Math.PI/2})}
  strap(J,[[-60,1.42],[-24,1.3],[18,1.1],[66,.92],[88,.84]],.018,'#3f5a66',.03);box(torso,.11,.22,.29,'#e8574a',.235,.72,.01,{r:.03});box(torso,.012,.1,.032,WHITE,.292,.72,.01,{line:0});box(torso,.012,.032,.1,WHITE,.292,.72,.01,{line:0});
 }
 if(who==='ren'){
  const C='#3a3444',J=wide([[.86,.156,.118,.004],[.93,.16,.118,.002],[1.02,.148,.106],[1.2,.162,.116],[1.33,.166,.108],[1.41,.114,.086,.006]]);
  trousers('#4c6591',{loose:.96,hem:'#8fa8cf'});box(shins[0],.05,.05,.01,'#8fa8cf',0,-.03,-.058,{line:.002});put(torso,loft(BODY),'#f0e6cf');put(torso,ribbon([[-.045,1.21,-.121],[.012,1.24,-.127],[-.01,1.18,-.123],[.045,1.21,-.121]],[.008,.012,.004],.005,{seg:6}),'#d4452f',{line:0});
  put(torso,wrap(BODY,.84,.885,0,Math.PI*2,.006),'#2a2430',{line:.003});box(torso,.05,.04,.016,'#e2c25a',0,.862,-.118);jacket(J,C,k=>26-k*4);lapels('#4c4559',1.17,1.42);sleeves(C,{loose:1.1,cuff:'#2a2430'});hands();shoes('#c23b30',{high:true,toe:'#f4f1ea'});
  for(const s of [-1,1]){put(torso,ribbon([edge(at(J,.88),s*27*D,.02),edge(at(J,1.15),s*24*D,.02)],[.005,.005],.004,{seg:6}),'#d8dce4',{line:0});arms.forEach((a,i)=>{if((i?1:-1)===s)box(a,.07,.014,.03,'#d8dce4',0,.035,0,{line:.002})})}orb(torso,.014,'#e2c25a',-.095,1.28,-.112);orb(torso,.012,'#4fcbdc',-.07,1.25,-.12);
  // Guitar slung across the back.
  const body=(w,h,y,x)=>{const g=loft([[-.035,w,h],[-.02,w+.008,h+.008],[.02,w+.008,h+.008],[.035,w,h]],{seg:26,step:.012});g.rotateX(Math.PI/2);return[g,x,y]};for(const [g,x,y] of [body(.155,.135,.98,.05),body(.118,.11,1.17,-.045)])put(torso,g,'#b8572c',{x,y,z:.2});tube(torso,.045,.045,.01,INK,.0,1.08,.243,{rx:Math.PI/2,line:0});box(torso,.05,.5,.03,'#4d3021',-.185,1.44,.205,{rz:.46});box(torso,.075,.12,.026,'#33241c',-.325,1.72,.205,{rz:.46});for(const k of [-1,1])for(let q=0;q<3;q++)orb(torso,.009,'#d8dce4',-.325+k*.045-q*.014+.02,1.69+q*.032+k*.02,.205,{line:.002});
  strap(J,[[-70,1.42],[-26,1.3],[14,1.12],[58,.95],[96,.92]],.016,'#e2a93c',.024);
 }
 if(who==='gen'){
  const C='#2f56a0',J=wide([[.66,.186,.146,.004,.03],[.8,.176,.136,.004,.02],[.95,.16,.12],[1.05,.156,.114],[1.2,.166,.12],[1.33,.168,.11],[1.41,.116,.088,.006]]);
  trousers('#efe8d8',{loose:1.12,hem:'#cfc4ab'});put(torso,loft(BODY),'#f7f2e6');for(const s of [-1,1])put(torso,ribbon([edge(at(BODY,1.1),-s*4*D,.008),edge(at(BODY,1.3),s*12*D,.01),edge(at(BODY,1.43),s*50*D,.01)],[.02,.02],.005,{seg:6,centre:new T.Vector3(0,1.3,.1)}),'#e2d9c4',{line:.0025});
  jacket(J,C,k=>14+k*10);for(const s of [-1,1])put(torso,ribbon([edge(at(J,.67),s*17*D,.02),edge(at(J,.95),s*21*D,.022),edge(at(J,1.2),s*26*D,.024),edge(at(J,1.4),s*50*D,.024)],[.022,.022],.007,{steps:14,seg:6,centre:new T.Vector3(0,1.1,.1)}),'#c23a30',{line:.003});
  put(torso,wrap(J,.93,.985,0,Math.PI*2,.02),WHITE,{line:.004});put(torso,wrap(J,.68,.72,24*D,336*D,.018),WHITE,{line:0,seg:30});tube(torso,.095,.095,.012,WHITE,0,1.22,.138,{rx:Math.PI/2,line:.003});tube(torso,.055,.055,.014,'#c23a30',0,1.22,.142,{rx:Math.PI/2,line:0});
  sleeves(C,{loose:1.32,short:true});arms.forEach(a=>put(a,wrap([[-.285,.06,.062],[-.2,.065,.069]],-.284,-.255,0,Math.PI*2,.004),WHITE,{line:.003}));hands();shoes('#3a3340',{sole:'#d8c9a4'});
 }
 if(who==='nagi'){
  const C='#c4526c',K=wide([[.13,.128,.118,.004,.03],[.3,.14,.13,.004,.025],[.6,.155,.138,.004,.01],[.82,.158,.125,.004],[.95,.142,.108],[1.05,.14,.104],[1.2,.154,.112],[1.33,.156,.104],[1.4,.11,.084,.008],[1.435,.07,.068,.014]],1);
  legs.forEach((l,i)=>{put(shins[i],loft([[-.4,.032,.05,-.01],[-.3,.034,.038],[-.1,.04,.045]]),'#fffaf0',{line:.004});put(shins[i],loft([[-.437,.046,.1,-.03],[-.41,.046,.1,-.03]]),'#d98a4a',{line:.004});put(shins[i],loft([[-.41,.036,.085,-.026],[-.385,.034,.07,-.018],[-.36,.03,.04]]),'#fffaf0',{line:.003})});
  put(torso,loft(K,{seg:28}),v=>v.y<.3?tone(C,-.12*(1-(v.y-.13)/.17)):new T.Color(C));put(torso,ribbon([edge(at(K,.14),24*D,.006),edge(at(K,.5),16*D,.006),edge(at(K,.9),4*D,.006)],[.008,.008],.005,{steps:14,seg:6,centre:new T.Vector3(0,.5,.1)}),'#8d3450',{line:0});
  for(const [a,y,r] of [[-38,.34,.034],[-20,.24,.024],[50,.4,.03],[64,.25,.036],[-70,.5,.026],[130,.35,.034],[180,.28,.04],[-140,.45,.03]]){const p=edge(at(K,y),a*D,.004);for(let q=0;q<5;q++)orb(torso,r*.42,q%2?'#ffd9df':'#fff1ee',p.x+Math.cos(a*D)*Math.cos(q*1.257)*r*.55,p.y+Math.sin(q*1.257)*r*.55,p.z+Math.sin(a*D)*Math.cos(q*1.257)*r*.55,{line:0,s:[.8,.8,.8]})}
  for(const s of [-1,1]){put(torso,ribbon([edge(at(K,1.05),-s*14*D,.004),edge(at(K,1.29),s*12*D,.01),edge(at(K,1.42),s*56*D,.01)],[.02,.021],.006,{seg:6,centre:new T.Vector3(0,1.3,.1)}),s>0?'#a83f5a':'#a83f5a',{line:.003});put(torso,ribbon([edge(at(K,1.07),-s*12*D,.006),edge(at(K,1.31),s*13*D,.014),edge(at(K,1.43),s*52*D,.012)],[.007,.007],.006,{seg:6,centre:new T.Vector3(0,1.3,.1)}),'#fffaf0',{line:0})}put(torso,wrap(K,1.34,1.42,k=>-(2+k*22)*D,k=>(2+k*22)*D,.003),look.skin,{line:0});
  put(torso,wrap(K,.93,1.1,0,Math.PI*2,.014),'#f0c469',{line:.004});put(torso,wrap(K,1.0,1.025,0,Math.PI*2,.02),'#4f9a94',{line:.003});box(torso,.18,.16,.07,'#e2ac48',0,1.03,.15,{r:.03});box(torso,.08,.17,.03,'#f0c469',0,1.03,.19);
  arms.forEach((a,i)=>{const s=i?1:-1;put(a,loft([[-.29,.05,.062],[-.15,.055,.066],[0,.06,.068],[.035,.045,.055],[.055,.012,.018]]),C,{fade:v=>Math.min((v.y+.26)*12,(.01-v.y)*14)});put(fores[i],loft([[-.2,.034,.13,.07],[-.17,.04,.14,.078],[-.05,.05,.1,.04],[.02,.05,.062],[.045,.02,.026]]),v=>v.y<-.17?'#e9869a':C,{fade:v=>(-.005-v.y)*14})});hands();
  const A=K.filter(r=>r[0]>=.13);put(torso,wrap(A,.36,.94,k=>-(44-k*8)*D,k=>(44-k*8)*D,.018),'#fff6e6',{line:.004});put(torso,wrap(A,.9,.945,0,Math.PI*2,.024),'#ecd9b8',{line:.003});put(torso,wrap(A,.55,.68,-24*D,24*D,.026),'#f7e8cc',{line:.003});
 }
 if(who==='akari'){
  const C='#f0ae3a',J=wide([[.8,.162,.126,.004,.03],[.88,.166,.126,.003],[1.02,.148,.108],[1.2,.16,.116],[1.33,.162,.106],[1.41,.112,.084,.006]]);
  bareLegs('#5a4a52');put(torso,loft([[.55,.2,.175,0,.03],[.72,.182,.15,0,.02],[.88,.152,.115],[.95,.136,.1]],{seg:40}),'#3f5a78');put(torso,loft(BODY),'#fffaf0');for(const s of [-1,1])put(torso,ribbon([edge(at(BODY,1.4),s*4*D,.016),edge(at(BODY,1.385),s*30*D,.024),edge(at(BODY,1.43),s*64*D,.016)],[.008,.026,.012],.006,{seg:6,centre:new T.Vector3(0,1.3,.1)}),'#ffffff',{line:.003});
  for(const s of [-1,1]){orb(torso,.022,'#d9422e',s*.024,1.378,-.106,{s:[1.25,.8,.5]});put(torso,ribbon([[s*.008,1.375,-.108],[s*.02,1.33,-.125],[s*.026,1.29,-.13]],[.007,.012,.008],.005,{seg:6}),'#d9422e',{line:.0025})}orb(torso,.011,'#b53022',0,1.38,-.114);
  jacket(J,C,k=>9+k*k*24);put(torso,wrap(J,.802,.84,9*D,351*D,.02,{seg:34}),'#d08f26',{line:.003});buttons(J,'#8a5a34',4,1.16,.085,14,.0095,.022);sleeves(C,{loose:1.16,cuff:'#d08f26',long:.02});hands();shoes('#8a4f3a',{sole:'#4a3230'});
  box(torso,.27,.32,.12,'#55705f',0,1.16,.21,{r:.018});box(torso,.18,.07,.01,'#1f2c28',-.025,1.25,.272);box(torso,.03,.03,.012,'#ff6a4a',.1,1.25,.272,{light:true});for(let i=0;i<4;i++)box(torso,.16,.009,.008,'#3e5447',-.02,1.1+i*.024,.272,{line:0});tube(torso,.004,.008,.62,'#cfd8dd',.105,1.62,.21,{rz:-.05,line:.002});orb(torso,.014,'#ff6a4a',.12,1.94,.21,{light:true});for(const s of [-1,1])strap(J,[[s*160,1.36],[s*80,1.415],[s*36,1.33],[s*36,1.1],[s*90,1]],.016,'#3e5447',.022);
 }

 // Head.
 const H=(g,c,o={})=>put(head,g,c,{...o,y:(o.y||0)+HEAD}),centre=new T.Vector3(0,.02,.01),light=tone(look.hair,.3),dark=tone(look.hair,-.3),mid=new T.Color(look.hair),ring=v=>{const y=v.y-HEAD+Math.sin(Math.atan2(v.x,-v.z)*14)*.012;return y>.1&&y<.135?light:v.y-HEAD<-.13?dark:mid};
 H(loft(SKULL,{seg:30,step:.018}),look.skin,{line:.005});for(const s of [-1,1]){const e=new T.SphereGeometry(.036,12,9);e.scale(.45,1.05,.75);H(e,look.skin,{x:s*.165,y:-.035,z:.012,rz:s*-.15,line:.004})}
 const texture=paintFace(look),faceMaterial=toon({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});if(texture){const map=new T.CanvasTexture(texture);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.repeat.set(1/FRAMES,1);faceMaterial.map=map}else faceMaterial.opacity=0;
 const face=new T.Mesh(facePatch(),faceMaterial);face.name='survivor-face';face.position.y=HEAD;face.userData.ownMaterial=true;head.add(face);

 // Hair: a scalp shell whose hairline follows the face, then locks laid from the crown down.
 const on=(a,t,k=1)=>new T.Vector3(Math.sin(a*D)*Math.cos(t*D)*.184*k,.02+Math.sin(t*D)*.203*k,.012-Math.cos(a*D)*Math.cos(t*D)*.2*k);
 function scalp(front=38,side=2,rear=-42,k=1.03){const g=new T.SphereGeometry(1,40,28);g.deleteAttribute('uv');const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i),a=Math.abs(Math.atan2(v.x,-v.z))/D,t=Math.asin(clamp(v.y,-1,1))/D,low=a<48?front:a<80?mix(front,side,(a-48)/32):mix(side,rear,clamp((a-80)/45,0,1)),r=T.MathUtils.smoothstep(t,low-5,low+5),q=mix(.5,k,r);p.setXYZ(i,v.x*.184*q,.02+v.y*.203*q,.012+v.z*.2*q)}g.computeVertexNormals();H(g,ring)}
 const lock=(a,t0,t1,w,{drop=0,out=0,swing=0,lift=1.07,k=[.55,1,.95,.6,.05],c=ring,thick=.016}={})=>{const a1=a+swing,end=on(a1,t1,lift),pts=[on(a*.8,t0,1.02),on(mix(a*.85,a1,.4),mix(t0,t1,.35),lift+.015),on(mix(a,a1,.75),mix(t0,t1,.72),lift+.01),end];if(drop){const o=new T.Vector3(Math.sin(a1*D),0,-Math.cos(a1*D));pts.push(end.clone().addScaledVector(o,out*.6).add(new T.Vector3(0,-drop*.55,0)),end.clone().addScaledVector(o,out).add(new T.Vector3(0,-drop,0)))}H(ribbon(pts,k.map(q=>q*w),thick,{steps:drop?14:9,seg:8,centre}),c,{line:.0045})};
 const tuft=(a,t,length,w,lean=0,rise=0)=>{const root=on(a,t,.94),dir=root.clone().sub(centre).normalize(),side=new T.Vector3(Math.sin((a+90)*D),0,-Math.cos((a+90)*D));H(ribbon([root,root.clone().addScaledVector(dir,length*.45).addScaledVector(side,lean*.25*length),root.clone().addScaledVector(dir,length*.8).addScaledVector(side,lean*.65*length).add(new T.Vector3(0,rise*length*.5,0)),root.clone().addScaledVector(dir,length).addScaledVector(side,lean*length).add(new T.Vector3(0,rise*length,0))],[w,w*.95,w*.55,.002],w*.6,{steps:9,seg:8,centre:root.clone().addScaledVector(side,-lean-.01).setY(root.y-.4)}),ring,{line:.0045})};
 const bangs=(list,o={})=>{for(const [a,t1,w,swing=0] of list)lock(a,74,t1,w,{swing,...o})},backs=(from,to,n,t1,w,o={})=>{for(let i=0;i<n;i++)lock(mix(from,to,n>1?i/(n-1):0),70,t1,w,{swing:(i%2?5:-5),...o,drop:o.drop?o.drop*(i%2?.92:1):0})};
 if(look.style==='long'){scalp();backs(100,260,8,-22,.052,{drop:.34,out:.03});bangs([[-55,-12,.036,-6],[-37,-1,.04,-5],[-15,1,.042,5],[8,4,.04,-4],[30,0,.04,6],[52,-12,.036,6]]);for(const s of [-1,1])lock(s*74,66,-14,.034,{drop:.24,out:.012,swing:s*-6});box(head,.055,.018,.012,'#ffd34f',-.128,HEAD+.092,-.146,{rz:.5,ry:.75});box(head,.055,.018,.012,'#ffd34f',-.12,HEAD+.118,-.146,{rz:.5,ry:.75})}
 if(look.style==='short'){scalp(40,8,-32);backs(95,265,9,-30,.044);bangs([[-48,4,.036,-14],[-27,9,.04,-10],[-5,6,.04,-12],[17,10,.04,-10],[40,5,.036,8]]);for(const s of [-1,1])lock(s*78,50,-10,.026)}
 if(look.style==='messy'){scalp(38,4,-38);backs(92,268,10,-36,.046,{lift:1.1});bangs([[-56,-10,.036,-8],[-38,-4,.04,8],[-18,1,.042,-10],[3,-4,.042,9],[23,2,.04,-9],[43,-5,.038,10]]);for(const s of [-1,1])lock(s*76,56,-20,.03,{lift:1.1});for(const [a,t,l,s] of [[170,72,.13,.5],[230,60,.11,-.4],[120,58,.11,.5],[190,38,.1,-.3]])tuft(a,t,l,.034,s,.1)}
 if(look.style==='bun'){scalp(40,2,-40,1.05);backs(105,255,7,-34,.05);bangs([[-54,-14,.028,-6],[-30,6,.046,-24],[-8,16,.044,-28],[14,13,.044,28],[36,3,.042,20],[56,-14,.026,6]]);for(const s of [-1,1])lock(s*70,60,-16,.016,{drop:.1,out:.01});orb(head,.088,ring,0,HEAD+.215,.135,{line:.005,s:[1.08,.92,1]});for(let i=0;i<5;i++){const a=i*1.257;H(ribbon([[0,.32,.13],[Math.sin(a)*.075,.275,.135+Math.cos(a)*.07],[Math.sin(a+.7)*.092,.205,.135+Math.cos(a+.7)*.085]],[.012,.026,.008],.012,{centre:new T.Vector3(0,.215,.135)}),i%2?light:mid,{line:.003})}hoop(head,.07,.013,'#58b3b4',0,HEAD+.16,.115,{rx:1.0})}
 if(look.style==='spiky'){scalp(38,4,-36);backs(95,265,9,-34,.044,{lift:1.12});for(const [a,t,l,s,r] of [[-34,66,.13,-.5,.12],[26,70,.14,.45,.12],[-85,58,.16,-.1,.3],[80,56,.16,.15,.3],[-130,62,.17,.2,.1],[135,60,.17,-.2,.1],[180,74,.15,.1,.1],[180,40,.16,0,-.1],[-140,32,.14,.2,-.2],[142,30,.14,-.2,-.2],[-95,28,.12,.1,0],[95,26,.12,-.1,0]])tuft(a,t,l,.05,s,r);bangs([[-54,-10,.034,-8],[-35,-1,.04,-12],[-13,4,.04,-14],[9,-2,.042,10],[31,3,.04,14],[52,-9,.034,8]],{lift:1.1});for(const s of [-1,1])lock(s*76,56,-24,.026,{lift:1.1})}
 if(look.style==='elder'){scalp(52,4,-34,1.015);backs(100,260,8,-28,.04);bangs([[-40,48,.036,-26],[-14,54,.036,-20],[12,55,.036,20],[38,48,.036,26]],{lift:1.05});for(const s of [-1,1]){lock(s*80,46,-12,.03);H(ribbon([[s*.03,.062,-.186],[s*.075,.078,-.176],[s*.125,.05,-.14]],[.008,.016,.004],.01,{centre}),look.hair,{line:.003});H(ribbon([[s*.004,-.108,-.186],[s*.04,-.122,-.18],[s*.082,-.15,-.146]],[.012,.017,.003],.012,{centre}),look.hair,{line:.003})}for(let i=-3;i<=3;i++)H(ribbon([[i*.026,-.165,-.142+Math.abs(i)*.012],[i*.022,-.205,-.146+Math.abs(i)*.012],[i*.012,-.262+Math.abs(i)*.016,-.132]],[.02,.02,.003],.014,{centre}),i%2?light:mid,{line:.003})}
 if(look.style==='pony'){scalp(40,2,-40,1.05);backs(110,250,6,-32,.05);bangs([[-55,-13,.034,-5],[-36,0,.042,-6],[-12,4,.044,-4],[12,3,.044,5],[36,-1,.042,6],[55,-14,.034,5]]);for(const s of [-1,1])lock(s*70,60,-12,.022,{drop:.15,out:.008});for(const [x,d,w] of [[-.035,.02,.036],[0,.05,.046],[.035,.03,.036],[.012,-.01,.04]])H(ribbon([[0,.165,.2],[x*.8,.17,.27+d*.4],[x*1.3,.06,.3+d],[x*1.6,-.1,.285+d],[x*.9,-.25-d,.25+d]],[.022,w,w*1.05,w*.75,.004],.026,{steps:15,seg:8,centre:new T.Vector3(0,0,0)}),v=>v.y-HEAD<-.12?dark:v.y-HEAD>.03&&v.y-HEAD<.08?light:mid,{line:.0045});hoop(head,.034,.013,'#f0c469',0,HEAD+.165,.215,{rx:0});}
 if(look.style==='bob'){scalp(38,0,-40,1.05);backs(82,278,12,-34,.044,{drop:.07,out:-.012,lift:1.12});bangs([[-56,-12,.036,-3],[-38,-1,.042,-2],[-16,2,.044,0],[7,2,.044,0],[30,0,.042,2],[52,-11,.036,3]]);for(const s of [-1,1])lock(s*70,64,-26,.034,{drop:.06,out:-.02,lift:1.1})}
 // Things worn on the head.
 if(who==='takumi'){const g=new T.SphereGeometry(1,32,14,0,Math.PI*2,0,Math.PI*.5);g.scale(.214,.16,.228);H(g,'#1f8a72',{y:.095,z:.014});H(wrap([[.07,.206,.22,.014],[.11,.21,.224,.014]],.075,.108,0,Math.PI*2,.006),'#16695a',{line:.004});H(wrap([[.08,.206,.22,.014],[.1,.206,.22,.014]],.082,.094,-62*D,62*D,k=>.003+.1*Math.sin(k*Math.PI)**.6,{step:.01,seg:26}),'#16695a',{line:.005});box(head,.09,.06,.012,'#f7fbe8',0,HEAD+.165,-.196,{rx:-.32});box(head,.05,.02,.014,'#ef7f33',0,HEAD+.165,-.2,{rx:-.32,line:0})}
 if(who==='yuji'){const g=new T.SphereGeometry(1,32,14,0,Math.PI*2,0,Math.PI*.5);g.scale(.222,.185,.24);H(g,'#f4f1ea',{y:.085,z:.014});H(wrap([[.07,.215,.235,.014],[.1,.215,.235,.014]],.075,.093,0,Math.PI*2,.026,{thick:.045,step:.01}),'#dcd8cd',{line:.005});box(head,.035,.03,.36,'#d9422e',0,HEAD+.262,.014,{r:.014});box(head,.075,.07,.016,'#f0c94f',0,HEAD+.165,-.215,{rx:-.3});H(wrap([[.1,.222,.24,.014],[.15,.2,.222,.014]],.102,.122,0,Math.PI*2,.003),'#d9422e',{line:0})}
 if(who==='sachi'){for(const s of [-1,1])hoop(head,.053,.0045,'#4a3f55',s*.07,HEAD-.05,-.194,{line:0,ry:s*-.16});box(head,.034,.006,.006,'#4a3f55',0,HEAD-.044,-.202,{line:0});for(const s of [-1,1])box(head,.005,.007,.17,'#4a3f55',s*.144,HEAD-.03,-.105,{line:0,ry:s*-.32})}
 if(who==='gen'){H(wrap([[.045,.18,.196,.012],[.1,.176,.192,.012]],.062,.1,0,Math.PI*2,.02),WHITE,{line:.004});H(wrap([[.045,.18,.196,.012],[.1,.176,.192,.012]],.076,.086,0,Math.PI*2,.023),'#c23a30',{line:0});for(const [rz,l] of [[.7,.09],[-.5,.075]])box(head,.03,l,.012,WHITE,.03*Math.sign(rz),HEAD+.05,.232,{rz})}
 if(who==='nagi'){for(let q=0;q<5;q++)orb(head,.02,'#ff8a76',.135+Math.cos(q*1.257)*.024,HEAD+.105+Math.sin(q*1.257)*.024,-.128+Math.cos(q*1.257)*.014,{line:.003,s:[1,1,.6]});orb(head,.013,'#ffd34f',.139,HEAD+.105,-.146,{line:.002});for(let q=0;q<3;q++)orb(head,.009,q%2?'#ffd34f':'#ff8a76',.168,HEAD+.06-q*.026,-.108,{line:.002})}
 if(who==='akari'){hoop(head,.212,.013,'#4a5068',0,HEAD+.02,.01,{arc:Math.PI});for(const s of [-1,1]){tube(head,.052,.052,.036,'#4a5068',s*.212,HEAD-.02,.01,{rz:Math.PI/2});tube(head,.034,.034,.042,'#ff9a4a',s*.214,HEAD-.02,.01,{rz:Math.PI/2,line:0})}put(head,ribbon([[.212,HEAD-.05,-.01],[.2,HEAD-.12,-.1],[.1,HEAD-.155,-.195]],[.006,.006],.006,{steps:10,seg:6,centre}),'#4a5068',{line:.002});orb(head,.017,'#d9422e',.09,HEAD-.155,-.2)}
 // The lantern hangs straight down whatever the arm does.
 let hang=null;if(who==='gen'){hang=bone(fores[1],-.015,-.3,0);put(hang,new T.CylinderGeometry(.004,.004,.09,6),INK,{y:-.045,line:0});const L=[[-.32,.045,.045],[-.29,.082,.082],[-.2,.1,.1],[-.11,.082,.082],[-.085,.045,.045]];put(hang,loft(L),v=>Math.abs(v.y+.2)<.04?'#ffc27a':'#ff9a4a',{light:true});for(const y of [-.27,-.235,-.2,-.165,-.13])hoop(hang,at(L,y)[1]+.001,.003,'#c4602a',0,y,0,{rx:Math.PI/2,line:0});for(const y of [-.325,-.08])tube(hang,.05,.05,.018,INK,0,y,0,{line:0});box(hang,.05,.07,.006,'#8a2c22',0,-.2,-.1,{line:0})}

 for(const part of bones){part.userData.parts.forEach((parts,i)=>{if(!parts.length)return;const m=new T.Mesh(mergeGeometries(parts),i?glow:cloth);m.castShadow=!i;part.add(m);for(const g of parts)g.dispose()});delete part.userData.parts}
 root.scale.setScalar(look.scale);root.userData={legs,arms,head,torso,look,face,hang,seed:stage*3+index};return root;
}

// Body language while waiting for help, and after it arrived. `towards` is where they look.
export function animateSurvivor(g,mode,time,towards=null){
 if(g.userData.pixel){animatePixelSurvivor(g,mode,time);return}
 const {legs,arms,head,torso,face,hang,look,seed=0}=g.userData;if(!torso)return;const t=time+seed*1.7,happy=mode==='saved',blink=(t*.37+seed*.21)%1<(happy?.3:.035),pose=(i,x,z,bend,y=0)=>{arms[i].rotation.set(x,y,z);arms[i].userData.fore.rotation.set(bend,0,0)};
 if(face?.material.map)face.material.map.offset.x=((happy?2:0)+(blink?1:0))/FRAMES;
 if(towards){const want=Math.atan2(-(towards.x-g.position.x),-(towards.z-g.position.z)),d=Math.atan2(Math.sin(want-g.rotation.y),Math.cos(want-g.rotation.y));g.rotation.y+=d*.12}
 // Head and arms ride on the leaning torso.
 const settle=()=>{const r=torso.rotation.x,ride=(b,y)=>{b.position.y=y*Math.cos(r);b.position.z=y*Math.sin(r)};ride(head,NECK);for(const a of arms)ride(a,1.365);if(hang)hang.rotation.set(-(arms[1].rotation.x+arms[1].userData.fore.rotation.x)+Math.sin(t*2.1)*.05,0,-arms[1].rotation.z)};
 if(mode==='flee'){
  torso.rotation.x=-.1;head.rotation.set(-.06,Math.sin(t*5)*.35,0);
  const narrow=look.who==='nagi'?.12:1; // small steps in a kimono
  legs.forEach((l,i)=>{const w=Math.sin(time*9+i*Math.PI);l.rotation.x=(.12+w*.62)*narrow;l.userData.shin.rotation.x=(-.25-Math.max(0,-Math.cos(time*9+i*Math.PI))*1.05)*narrow*1.3});
  arms.forEach((a,i)=>pose(i,.1-Math.sin(time*9+i*Math.PI)*.7,(i?1:-1)*.12,1.35));settle();return;
 }
 const breath=Math.sin(t*1.8);legs.forEach((l,i)=>{l.rotation.x=i===seed%2?.05:-.03;l.userData.shin.rotation.x=i===seed%2?-.1:0});
 if(happy){torso.rotation.x=0;head.rotation.set(.05+Math.sin(t*3)*.04,0,Math.sin(t*2.2)*.08);pose(0,2.45,-.42,.55+Math.sin(t*8)*.12);arms[0].rotation.z=-.42+Math.sin(t*8)*.16;if(look.who==='gen'||look.who==='takumi')pose(1,.5,.06,1.0);else pose(1,.12,.1,.5);settle();return}
 // Hands held together at the chest, shivering, looking from side to side.
 const shiver=Math.sin(t*19)*.01;torso.rotation.x=-.04+breath*.012;head.rotation.set(-.04,Math.sin(t*.9)*.38,Math.sin(t*17)*.01);
 if(look.who==='gen'){pose(0,.25,-.05,.5+shiver);pose(1,.7+breath*.03,.1,.75+shiver)}
 else if(look.who==='takumi'){pose(0,.42,.3,1.15+shiver);pose(1,.5+breath*.02,-.05,1.0+shiver)}
 else for(const i of [0,1])pose(i,.42+breath*.02,(i?-1:1)*.34,1.72+shiver+i*.05,(i?1:-1)*.32);
 settle();
}
