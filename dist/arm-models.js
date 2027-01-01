import * as T from './vendor/three.module.js';
import {createModelKit} from './street-models.js';

// Rei's own arm, leg and close-combat tools, after the drawings the game used before (art/rei-firstperson-arm-v1.webp).
// The wrist is at the origin, the elbow toward +z, the back of the hand toward +y. `side` is -1 for the left arm.
const SLEEVE='#3f373e',DARK='#272329',PLATE='#dcd3d8',SHADE='#a89ea6',ORANGE='#f5861f',GLOW='#ffae3d',STEEL='#aab0b6',GUN='#5d5960',BRASS='#c8963f';
const paint={f:'paint'},metal={f:'metal'},rubber={f:'rubber'},light={light:true},TAU=Math.PI*2;

// A cross-section [radius, z] swept round the arm from angle a0 to a1. Angle 0 is up, positive toward +x.
function sweep(profile,a0=0,a1=TAU,steps=0){
 if(a0>a1)[a0,a1]=[a1,a0];const whole=a1-a0>TAU-.001,n=steps||Math.max(3,Math.ceil((a1-a0)*5.5)),pos=[],nor=[],idx=[],m=profile.length;
 let area=0;for(let i=0;i<m;i++){const p=profile[i],q=profile[(i+1)%m];area+=p[0]*q[1]-q[0]*p[1]}const out=area>0?1:-1;
 for(let i=0;i<m;i++){const p=profile[i],q=profile[(i+1)%m],dr=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dr,dz)||1,nr=out*dz/l,nz=-out*dr/l,at=pos.length/3;
  for(let j=0;j<=n;j++){const a=a0+(a1-a0)*j/n,s=Math.sin(a),c=Math.cos(a);for(const v of [p,q]){pos.push(s*v[0],c*v[0],v[1]);nor.push(s*nr,c*nr,nz)}}
  for(let j=0;j<n;j++){const k=at+j*2;if(out>0)idx.push(k,k+1,k+2,k+1,k+3,k+2);else idx.push(k,k+2,k+1,k+1,k+2,k+3)}}
 if(!whole)for(const [a,d] of [[a0,-1],[a1,1]]){const s=Math.sin(a),c=Math.cos(a),at=pos.length/3;for(const v of profile){pos.push(s*v[0],c*v[0],v[1]);nor.push(c*d,-s*d,0)}for(let i=1;i<m-1;i++)if(out*d>0)idx.push(at,at+i+1,at+i);else idx.push(at,at+i,at+i+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));
 // Keep every face turned outward, whatever the order of the profile.
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3();for(let i=0;i<idx.length;i+=3){A.fromArray(pos,idx[i]*3);B.fromArray(pos,idx[i+1]*3).sub(A);C.fromArray(pos,idx[i+2]*3).sub(A);N.fromArray(nor,idx[i]*3);if(B.cross(C).dot(N)<0)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]]}
 g.setIndex(idx);return g;
}
// An armour plate with cut edges that follows the limb: radii at its front and rear end, and its thickness.
const slab=(z0,z1,r0,r1,t)=>{const b=Math.min(t*.45,(z1-z0)*.3);return[[r0,z0],[r0+t-b,z0],[r0+t,z0+b],[r1+t,z1-b],[r1+t-b,z1],[r1,z1]]};

// Cloth over a limb: a radius per station, with soft folds across it.
function cloth(stations,fold=.0032){
 const n=30,rows=64,z0=stations[0][0],z1=stations.at(-1)[0],pos=[],idx=[];
 const radius=z=>{let i=0;while(i<stations.length-2&&z>stations[i+1][0])i++;const [a,p]=stations[i],[b,q]=stations[i+1],t=(z-a)/(b-a);return p+(q-p)*t*t*(3-2*t)};
 for(let i=0;i<=rows;i++){const z=z0+(z1-z0)*i/rows;for(let j=0;j<=n;j++){const a=j%n/n*TAU,r=radius(z)+fold*Math.sin(z*58+Math.sin(a*2+z*7)*1.9)+fold*.8*Math.sin(a*3+z*16);pos.push(Math.sin(a)*r,Math.cos(a)*r,z)}}
 for(let i=0;i<rows;i++)for(let j=0;j<n;j++){const k=i*(n+1)+j;idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);g.computeVertexNormals();
 const N=g.attributes.normal;let flip=0;for(let j=0;j<n;j++)flip+=N.getX(j)*pos[j*3]+N.getY(j)*pos[j*3+1];if(flip<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);for(let i=0;i<N.count;i++)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i))}
 for(let i=0;i<=rows;i++){const a=i*(n+1),b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}
 return g;
}
const polish=g=>{g.traverse(m=>{m.frustumCulled=false;if(m.material?.isMeshStandardMaterial){m.material.emissive.set('#ffffff');m.material.emissiveIntensity=.03}});return g};
function tools(k,side=1){
 const put=(g,c,o,x=0,y=0,z=0)=>k.put(g,c,x,y,z,o);
 return{put,
  plate:(c,z0,z1,r0,r1,a0,a1,t=.012,o=paint)=>put(sweep(slab(z0,z1,r0,r1,t),a0*side,a1*side),c,o),
  band:(c,z0,z1,r0,r1=r0,t=.012,o=paint)=>put(sweep(slab(z0,z1,r0,r1,t)),c,o),
  // A lit window let into a pale frame.
  pane(a,r,z,w,l,frame=true){const piece=(c,w,l,up,o)=>{const h=w/2/r;put(sweep(slab(z-l/2,z+l/2,r-.012,r-.012,.012+up),(a-h)*side,(a+h)*side),c,o)};if(frame)piece(PLATE,w+.02,l+.02,.006,paint);piece(GLOW,w,l,frame?.009:.003,light)}};
}

export function createForearm(side=-1){
 const k=createModelKit(),{put,plate,band,pane}=tools(k,-side);
 put(cloth([[0,.06],[.1,.064],[.3,.09],[.5,.105],[.72,.128],[1.25,.155]]),SLEEVE,rubber);
 // Wrist: a dark joint and a pale ring with lit windows.
 k.tube(.074,.074,.05,DARK,0,0,.04,{rx:Math.PI/2,n:28,...rubber}).tube(.07,.062,.03,DARK,0,0,0,{rx:Math.PI/2,n:28,...rubber});band(PLATE,.022,.075,.07,.074,.016);for(const a of [0,-1.15,1.15,2.3,-2.3])pane(a,.088,.048,a?.022:.036,.026,false);band(SHADE,.075,.084,.07,.07,.01);
 for(const a of [-.75,.75])plate(ORANGE,.088,.125,.066,.07,a-.16,a+.16,.006);
 // Outer plate with two stripes, then the orange band in its pale clasp.
 plate(PLATE,.105,.3,.07,.094,-1.75,-.05,.013);plate(PLATE,.15,.3,.079,.094,-.12,.28,.013);for(const z of [.165,.215])plate(ORANGE,z,z+.03,.0905+(z-.165)*.13,.0945+(z-.165)*.13,-1.5,-.42,.003);
 band(PLATE,.3,.33,.094,.097,.015);band(ORANGE,.33,.392,.097,.1,.013);plate(PLATE,.315,.43,.102,.106,1.2,1.85,.02);pane(1.52,.127,.372,.03,.06,false);band(DARK,.392,.415,.099,.101,.008,rubber);
 // Upper plate and the broad ring below the elbow.
 plate(PLATE,.45,.7,.103,.127,-1.6,.12,.014);plate(SHADE,.5,.66,.1085,.1235,.3,.62,.008);band(PLATE,.71,.775,.13,.134,.018);pane(-1,.151,.742,.07,.03,false);pane(.55,.151,.742,.07,.03,false);
 return polish(k.build('rei-forearm'));
}

// A mechanical hand, closed. Its fingers reach toward -z and curl down.
export function createFist(side=-1){
 const k=createModelKit(),m=side;
 k.tube(.05,.058,.05,DARK,0,0,-.02,{rx:-Math.PI/2,n:16,...rubber}).box(.13,.07,.1,SLEEVE,0,-.002,-.085,rubber);
 k.box(.085,.022,.075,PLATE,0,.04,-.078,{rx:.06,...paint}).box(.05,.02,.03,PLATE,0,.041,-.126,{rx:-.2,...paint}).box(.014,.012,.03,ORANGE,0,.047,-.045,paint);
 for(const s of [-1,1])k.box(.032,.022,.085,PLATE,s*.058,.028,-.078,{rz:-s*.55,...paint}).box(.012,.025,.06,ORANGE,s*.049,.0355,-.075,{rz:-s*.55,...paint});
 [-.051,-.0175,.0165,.05].forEach((x,i)=>{const y=[-.008,.004,.007,0][i],w=[.027,.03,.031,.029][i],z=[.004,-.004,-.006,0][i];
  k.tube(.0145,.0145,w*.8,DARK,x,y+.024,z-.136,{rz:Math.PI/2,n:10,...metal}).box(w,.032,.046,PLATE,x,y+.021,z-.164,{rx:-.18,...paint}).box(w*.55,.006,.013,ORANGE,x,y+.0385,z-.157,{rx:-.18,...paint})
   .tube(.014,.014,w*.8,DARK,x,y+.008,z-.189,{rz:Math.PI/2,n:10,...metal}).box(w,.045,.028,PLATE,x,y-.018,z-.192,{rx:.12,...paint}).box(w*.94,.024,.042,SHADE,x,y-.047,z-.168,{rx:.1,...paint})});
 k.box(.032,.034,.055,DARK,-m*.073,-.014,-.085,{ry:m*.3,...rubber}).box(.03,.03,.05,PLATE,-m*.078,-.022,-.125,{ry:-m*.25,...paint}).box(.028,.027,.04,PLATE,-m*.062,-.038,-.158,{ry:-m*.75,...paint});
 return polish(k.build('rei-fist'));
}

// The standard cannon: a stub that unfolds from the wrist. Same units as createWeaponModel(); muzzle at z=-.62.
export function createCannon(){
 const k=createModelKit(),{plate,band,pane}=tools(k);
 band(SLEEVE,-.1,.5,.1,.13,.05,rubber);band(PLATE,.42,.52,.15,.165,.06);band(ORANGE,.36,.42,.14,.15,.05);for(let i=0;i<4;i++)band(DARK,.1+i*.06,.13+i*.06,.14,.145,.045,rubber);
 band(PLATE,-.04,.07,.15,.16,.06);for(let i=0;i<6;i++)pane(i*TAU/6+.5,.222,.015,.085,.05,false);
 band(GUN,-.55,-.02,.09,.1,.055,metal);band(ORANGE,-.3,-.1,.13,.135,.035);
 for(let i=0;i<5;i++){const a=i*TAU/5;plate(PLATE,-.5,-.06,.145,.175,a-.46,a+.46,.04);pane(a,.212,-.27,.09,.13,false)}
 band(PLATE,-.58,-.5,.1,.12,.055);band(ORANGE,-.62,-.58,.075,.095,.05);k.tube(.078,.078,.012,'#0e1013',0,0,-.56,{rx:Math.PI/2,n:20}).ring(.085,.012,GLOW,0,0,-.615,light);
 return polish(k.build('rei-cannon'));
}

// Cartridge that slides into the forearm, and what is thrown out after a shot.
export function createCase(type){
 const k=createModelKit();
 if(type==='cartridge')k.box(.05,.085,.1,PLATE,0,0,0,paint).box(.054,.03,.06,ORANGE,0,.006,-.006,paint).box(.056,.012,.04,GLOW,0,.03,0,light).box(.046,.02,.104,GUN,0,-.04,0,metal);
 else{const [r,l]={arm:[.011,.045],rifle:[.009,.052],shotgun:[.018,.07],heavy:[.016,.09]}[type]||[.011,.045],red=type==='shotgun';k.tube(r,r,l,red?'#9c3b2c':BRASS,0,0,0,{rx:Math.PI/2,n:14,f:red?'plastic':'metal'}).tube(r*1.12,r*1.12,l*(red?.28:.08),BRASS,0,0,l*.42,{rx:Math.PI/2,n:14,...metal}).tube(r*.8,r*.8,.002,DARK,0,0,-l*.5,{rx:Math.PI/2,n:12})}
 return polish(k.build('case-'+type));
}

// Close combat. Each tool stands on the wrist and points toward -z; `moving` turns while it works.
function hub(k){
 const {band,pane}=tools(k);k.tube(.078,.078,.085,DARK,0,0,-.07,{rx:Math.PI/2,n:28,...rubber}).tube(.062,.062,.06,DARK,0,0,-.005,{rx:Math.PI/2,n:28,...rubber});band(PLATE,-.1,-.035,.07,.074,.026);for(let i=0;i<6;i++)pane(i*TAU/6,.1,-.067,.04,.026,false);band(ORANGE,-.122,-.1,.062,.068,.02);return k;
}
const DEPTH=Math.PI/2;
function slabShape(points,thick,c,k,y,z,o){const s=new T.Shape();points.forEach(([x,v],i)=>i?s.lineTo(x,v):s.moveTo(x,v));s.closePath();k.extrude(s,thick,c,0,y,z,{rx:-DEPTH,...o})}
function disc(k,r,teeth,c,o){const p=[];for(let i=0;i<teeth;i++){const a=i/teeth*TAU,b=(i+.72)/teeth*TAU;p.push([Math.cos(a)*r,Math.sin(a)*r],[Math.cos(b)*r*.87,Math.sin(b)*r*.87])}slabShape(p,.012,c,k,0,0,o)}
function sawBlade(r){const k=createModelKit();disc(k,r,22,STEEL,metal);k.tube(r*.72,r*.72,.0145,'#8d949b',0,0,0,{n:36,...metal}).tube(r*.36,r*.36,.024,ORANGE,0,0,0,{n:28,...paint}).tube(r*.28,r*.28,.032,GUN,0,0,0,{n:24,...metal}).tube(r*.1,r*.1,.044,PLATE,0,0,0,{n:6,...paint});for(let i=0;i<5;i++){const a=i*TAU/5;k.tube(r*.06,r*.06,.0165,DARK,Math.cos(a)*r*.55,0,Math.sin(a)*r*.55,{n:10})}return polish(k.build('saw-blade'))}
const CHAIN={half:.062,length:.4,from:-.2};
// Where tooth number t (0-1) is on the bar: along one side, round the tip, and back.
export function chainPoint(t){const {half:h,length:l,from}=CHAIN,arc=Math.PI*h,total=l*2+arc*2;let s=(t%1+1)%1*total;if(s<l)return[h,from-s,0];s-=l;if(s<arc){const a=s/h;return[Math.cos(a)*h,from-l-Math.sin(a)*h,a]}s-=arc;if(s<l)return[-h,from-l+s,Math.PI];s-=l;const a=s/h;return[-Math.cos(a)*h,from+Math.sin(a)*h,Math.PI+a]}
export function createTool(id){
 const root=new T.Group();root.name='tool-'+id;const k=hub(createModelKit()),u=root.userData;
 if(id==='chainsaw'){
  k.box(.15,.085,.13,PLATE,0,.005,-.17,paint).box(.1,.02,.08,ORANGE,0,.049,-.17,paint);for(const z of [-.145,-.17,-.195])k.box(.07,.01,.01,GLOW,0,.061,z,light);for(const s of [-1,1])k.box(.03,.1,.16,PLATE,s*.083,0,-.16,{ry:s*.12,...paint}).box(.01,.03,.08,ORANGE,s*.1,.005,-.16,{ry:s*.12,...paint});
  k.tube(.032,.032,.03,ORANGE,.055,.05,-.215,{n:18,...paint}).tube(.02,.02,.036,GUN,.055,.052,-.215,{n:14,...metal});
  const bar=[];for(let i=0;i<=10;i++){const a=-DEPTH+i/10*Math.PI;bar.push([Math.sin(a)*.056,.38+Math.cos(a)*.056])}slabShape([[.056,0],[-.056,0],...bar],.022,STEEL,k,0,-.2,metal);k.box(.022,.027,.26,GUN,0,0,-.42,metal).box(.012,.03,.22,GLOW,0,0,-.42,light);
  const t=createModelKit();t.box(.02,.03,.018,GUN,0,0,0,metal).put(new T.ConeGeometry(.011,.026,4),PLATE,.017,0,0,{rz:-DEPTH,...metal});const one=t.build('tooth').children[0];one.material.emissive.set('#ffffff');one.material.emissiveIntensity=.03;
  const teeth=new T.InstancedMesh(one.geometry,one.material,30),M=new T.Object3D();teeth.frustumCulled=false;root.add(teeth);u.move=time=>{for(let i=0;i<30;i++){const [x,z,a]=chainPoint(i/30+time*1.7);M.position.set(x,0,z);M.rotation.set(0,a,0);M.updateMatrix();teeth.setMatrixAt(i,M.matrix)}teeth.instanceMatrix.needsUpdate=true};u.move(0);
 }else if(id==='drill'){
  const {band,pane}=tools(k);band(PLATE,-.2,-.125,.082,.078,.03);band(DARK,-.215,-.2,.07,.07,.03,rubber);for(let i=0;i<5;i++)pane(i*TAU/5,.116,-.16,.05,.034);
  const d=createModelKit();d.tube(.001,.075,.5,GUN,0,0,-.25,{rx:-DEPTH,n:24,...metal});const p=[];for(let i=0;i<=110;i++){const t=i/110,r=.088*(1-t)+.004,a=t*TAU*6.2;p.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,-t*.505))}
  d.put(new T.TubeGeometry(new T.CatmullRomCurve3(p),200,.0125,6,false),PLATE,0,0,0,metal);const spin=polish(d.build('drill-bit'));spin.position.z=-.215;root.add(spin);u.move=time=>spin.rotation.z=time*34;
 }else if(id==='circular'){
  for(const s of [-1,1])k.box(.036,.1,.17,PLATE,s*.07,0,-.18,{ry:s*.1,...paint}).box(.01,.04,.09,ORANGE,s*.09,.005,-.18,{ry:s*.1,...paint});k.box(.12,.03,.14,PLATE,0,.05,-.175,paint).box(.05,.012,.05,GLOW,0,.067,-.17,light).box(.1,.03,.2,GUN,0,-.045,-.2,metal).box(.05,.02,.2,GUN,0,-.03,-.32,metal).tube(.03,.03,.05,GUN,0,-.02,-.39,{n:16,...metal});
  const blade=sawBlade(.19);blade.position.set(0,0,-.39);root.add(blade);u.move=time=>blade.rotation.y=time*40;
 }else{
  // The fist shoots out on a piston.
  const {band}=tools(k);band(PLATE,-.19,-.125,.05,.06,.03);band(ORANGE,-.2,-.185,.046,.05,.026);const rod=createModelKit();rod.tube(.03,.03,1,STEEL,0,0,-.5,{rx:DEPTH,n:18,...metal});const shaft=polish(rod.build('piston')),head=createFist(1);head.scale.setScalar(1.5);root.add(shaft,head);
  const ring=createModelKit(),r=tools(ring);r.band(ORANGE,0,.03,.034,.034,.018);r.band(PLATE,-.03,0,.034,.04,.03);const clasp=polish(ring.build('clasp'));root.add(clasp);
  u.extend=x=>{const l=.02+x*.34;shaft.position.z=-.16;shaft.scale.z=l;head.position.z=clasp.position.z=-.17-l;clasp.position.z+=.02};u.extend(0);
 }
 root.add(polish(k.build('tool-body')));return root;
}

// The leg for the flying kick: shin toward +z, toes up, the sole away from Rei, and the blade that springs out round the toe.
// A boot upper lofted from heel to toe: [y, half width, height above the sole].
function upper(stations,z0){
 const n=20,pos=[],idx=[];for(const [y,w,h] of stations)for(let j=0;j<=n;j++){const a=-1.75+3.5*j/n,c=Math.cos(a);pos.push(Math.sin(a)*w,y,z0+Math.max(0,(c+.18)/1.18)*h)}
 for(let i=0;i<stations.length-1;i++)for(let j=0;j<n;j++){const k=i*(n+1)+j;idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);g.computeVertexNormals();
 const m=(stations.length>>1)*(n+1)+(n>>1);if(g.attributes.normal.getZ(m)<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals()}return g;
}
// The sole seen from below: round toe, narrow arch, round heel.
function soleShape(grow=0){const pts=[[0,.305],[.05,.29],[.083,.24],[.088,.18],[.07,.09],[.056,.02],[.064,-.05],[.052,-.1],[0,-.118]],all=[...pts,...pts.slice(1,-1).reverse().map(([x,y])=>[-x,y])].map(([x,y])=>new T.Vector2(x+Math.sign(x)*grow,y+(y>.09?grow:-grow))),s=new T.Shape(),c=new T.SplineCurve([...all,all[0]]).getPoints(64);c.pop();s.setFromPoints(c);return s}

export const SHIN=.54;
// Rei's right leg in three jointed parts. Shin and boot: ankle at the origin, knee toward +z, toes toward +y.
// Thigh: knee at the origin, hip toward +z, kneecap toward +y.
export function createLeg(){
 const g=new T.Group(),joint=(name,k)=>{const p=new T.Group();p.name=name;p.add(polish(k.build(name)));g.add(p);return p};g.name='rei-leg';
 const s=createModelKit(),S=tools(s);
 // Shin: slim ankle, full calf behind, a long pale guard in front.
 S.put(cloth([[-.03,.056],[.08,.058],[.3,.088],[.44,.084],[SHIN,.088]],.0018),SLEEVE,rubber);s.ball(.088,SLEEVE,0,-.034,.31,{s:[.96,.95,1.75],...rubber});
 S.plate(PLATE,.1,.47,.062,.098,-1.15,1.15,.018);S.plate(ORANGE,.11,.46,.0805,.1165,-.16,.16,.004);for(const z of [.28,.34])S.put(sweep(slab(z,z+.032,.094+(z-.28)*.1,.097+(z-.28)*.1,.008),.55,1.05,6),ORANGE,paint),S.put(sweep(slab(z,z+.032,.094+(z-.28)*.1,.097+(z-.28)*.1,.008),-1.05,-.55,6),ORANGE,paint);S.band(DARK,.2,.225,.079,.082,.012,rubber);
 const shin=joint('leg-shin',s);
 // Boot: high shaft with straps, rounded toe cap, thick pale midsole, heel block and treads.
 const b=createModelKit(),B=tools(b),Z=-.1;
 B.band(DARK,-.02,.085,.064,.07,.012,rubber);B.band(ORANGE,.07,.095,.07,.071,.014);
 B.put(upper([[-.112,.012,.03],[-.1,.045,.1],[-.07,.061,.15],[-.02,.066,.165],[.03,.066,.15],[.08,.071,.118],[.15,.083,.092],[.2,.086,.08]],Z),DARK,{f:'gloss'});
 B.put(upper([[.185,.088,.085],[.23,.084,.082],[.265,.07,.066],[.29,.046,.042],[.303,.012,.012]],Z),PLATE,paint);B.put(upper([[.17,.0885,.093],[.18,.0905,.0945],[.19,.0905,.0925],[.2,.0885,.0885]],Z),ORANGE,paint);
 for(const [y,w,h] of [[.045,.07,.146],[.1,.077,.117]])B.put(upper([[y-.014,w,h],[y-.01,w+.005,h+.006],[y+.01,w+.005,h+.003],[y+.014,w+.001,h-.004]],Z),PLATE,paint);
 for(const x of [-1,1])b.tube(.032,.032,.018,PLATE,x*.073,-.01,0,{rz:DEPTH,n:20,...paint}).tube(.02,.02,.024,GLOW,x*.0745,-.01,0,{rz:DEPTH,n:18,...light});
 b.extrude(soleShape(.006),.034,PLATE,0,0,Z-.012,paint).extrude(soleShape(.008),.012,ORANGE,0,0,Z-.033,paint).extrude(soleShape(0),.02,DARK,0,0,Z-.047,rubber);
 b.box(.1,.085,.03,DARK,0,-.06,Z-.066,rubber);for(let i=0;i<5;i++)b.box(.13-(i===4?.03:0),.022,.02,DARK,0,.1+i*.04,Z-.062,rubber);
 const boot=joint('leg-boot',b),turn=new T.Group(),blade=sawBlade(.12);blade.rotation.x=DEPTH;turn.position.set(0,.18,Z-.064);turn.add(blade);boot.add(turn);
 // Knee and thigh: a big round kneecap is what tells a leg from an arm.
 const t=createModelKit(),H=tools(t);
 t.ball(.092,DARK,0,0,0,{...rubber}).ball(.1,PLATE,0,.045,-.012,{s:[.96,.78,1.08],...paint}).ball(.05,ORANGE,0,.107,-.016,{s:[1,.4,1.1],...paint});for(const x of [-1,1])t.tube(.045,.045,.03,PLATE,x*.1,0,0,{rz:DEPTH,n:20,...paint}).tube(.026,.026,.036,GLOW,x*.101,0,0,{rz:DEPTH,n:18,...light});
 H.put(cloth([[.02,.094],[.16,.118],[.42,.15],[.9,.17]],.0025),SLEEVE,rubber);H.plate(PLATE,.15,.62,.118,.158,-.95,.95,.018);H.plate(ORANGE,.165,.605,.1365,.1765,-.12,.12,.004);H.band(ORANGE,.66,.7,.16,.163,.012);
 const thigh=joint('leg-thigh',t);
 g.userData={shin,boot,thigh,blade,turn};return g;
}