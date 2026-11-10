import {batchStaticMeshes} from './static-batch.js';
import * as T from './vendor/three.module.js';
const $=id=>document.getElementById(id), scene=new T.Scene();scene.background=new T.Color('#141d36');scene.fog=new T.Fog('#1c2947',22,75);
const camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.1,140), renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;$('world').append(renderer.domElement);
scene.add(new T.HemisphereLight(0xa9beff,0x31404d,1.35));const sun=new T.DirectionalLight(0xb6caff,2.1);sun.position.set(-12,25,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.normalBias=.04;scene.add(sun);
const mats={};function mat(c){return mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.82})}function box(parent,w,h,d,c,x=0,y=0,z=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}function ball(parent,r,c,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(new T.SphereGeometry(r,10,8),mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m}function cyl(parent,r1,r2,h,c,x,y,z){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,12),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
box(scene,180,.35,180,'#36516b',0,-.4,0);box(scene,48,.2,48,'#74858c',0,-.12,0);box(scene,12,.025,48,'#4a6474',0,.005,0);box(scene,48,.025,12,'#4a6474',0,.006,0);
for(let i=-22;i<=22;i+=4){box(scene,.16,.03,1.3,'#f4f5dd',i,.03,0);box(scene,1.3,.03,.16,'#f4f5dd',0,.03,i)}
const obstacles=[];function obstacle(x,z,w,d,h,c){box(scene,w,h,d,c,x,h/2,z);obstacles.push({x,z,w,d});}
const colors=['#777078','#687777','#84716e','#7d7765','#687888'];
for(let i=0;i<16;i++){if(i===12)continue;const a=i/16*Math.PI*2,x=Math.cos(a)*32,z=Math.sin(a)*32,h=4+(i*7%6);box(scene,7,h,6,colors[i%5],x,h/2,z);box(scene,7.5,.4,6.5,'#f5efd9',x,h+.15,z);for(let j=0;j<3;j++){box(scene,1.1,1.4,.08,'#5d5551',x-2+j*2,2,z+3.04);if(h>5)box(scene,1.1,1.4,.08,'#5d5551',x-2+j*2,5,z+3.04)}box(scene,2.1,2.6,.13,'#f7ddad',x,1.3,z+3.07)}
for(const [x,z] of [[-16,-15],[15,-16],[-17,15],[17,13],[-10,-20],[21,-8],[-21,-5],[8,21]]){cyl(scene,.17,.24,2.8,'#9b8871',x,1.4,z);ball(scene,1.8,'#5c6b63',x,3.4,z,1,1.1,1);ball(scene,1.2,'#718273',x-.7,4,z+.2);cyl(scene,2.2,2.2,.3,'#e7dab2',x,.12,z);obstacles.push({x,z,w:1,d:1})}
for(const [x,z,c] of [[-8,-8,'#f5b77e'],[9,8,'#e8a5ab'],[-10,10,'#8cbdba'],[12,-9,'#f5c871']]){obstacle(x,z,2.5,2.5,1.3,c);box(scene,2.7,.15,2.7,'#fff0cb',x,1.38,z);box(scene,1.1,.1,1.1,'#fff5d7',x,1.5,z)}
// A little park kiosk and striped canopy.
box(scene,4,2.3,2.7,'#796657',-18,1.15,-11);box(scene,4.6,.28,3.5,'#f8eee0',-18,2.7,-11);for(let i=0;i<6;i++)box(scene,.38,.06,3.5,'#ed8864',-20+i*.8,2.88,-11);box(scene,3.3,1,.1,'#90b8a9',-18,1.7,-9.62);
for(let i=0;i<14;i++){let x=(i*17%60)-30,z=(i*23%65)-30;const cloud=new T.Group();scene.add(cloud);for(let k=0;k<3;k++)ball(cloud,1.8,'#8998ab',x+k*1.6,15+i%4,z,1.4,.55,1)}
for(let i=0;i<55;i++){const a=i*2.4,r=25+(i%4)*1.5;ball(scene,.13,i%2?'#fff0a0':'#eca5a9',Math.cos(a)*r,.2,Math.sin(a)*r)}

// Moon, stars and warm lamps keep the night playful and readable.
const moon=ball(scene,2,'#f2e9c0',-20,28,-45);moon.material=new T.MeshBasicMaterial({color:'#fff0c7'});
const starGeo=new T.BufferGeometry(),starPts=[];for(let i=0;i<140;i++){const a=i*2.399,r=45+Math.random()*35;starPts.push(Math.cos(a)*r,20+Math.random()*40,Math.sin(a)*r)}starGeo.setAttribute('position',new T.Float32BufferAttribute(starPts,3));scene.add(new T.Points(starGeo,new T.PointsMaterial({color:'#d6e4ff',size:.13})));
for(const [x,z] of [[-6,-13],[6,13],[-13,6],[13,-6],[-18,18],[18,-18]]){cyl(scene,.09,.13,3.8,'#42596c',x,1.9,z);const lamp=ball(scene,.3,'#ffd49d',x,4,z);lamp.material=new T.MeshStandardMaterial({color:'#ffe3ad',emissive:'#ffb967',emissiveIntensity:2});const light=new T.PointLight('#ffc985',15,13,1.5);light.position.set(x,3.9,z);scene.add(light);cyl(scene,.43,.5,.12,'#80929b',x,.05,z)}
const fill=new T.PointLight('#ffcfac',25,26,1.2);fill.position.set(0,7,5);scene.add(fill);const rim=new T.PointLight('#9ee9ed',18,22,1.3);rim.position.set(1,5,-10);scene.add(rim);



// Decorative details are grouped so they never affect navigation or projectile collisions.
const details=new T.Group();scene.add(details);
for(let i=0;i<16;i++){if(i===12)continue;const a=i/16*Math.PI*2,x=Math.cos(a)*32,z=Math.sin(a)*32,h=4+(i*7%6);for(let j=0;j<3;j++){for(const y of [2,...(h>5?[5]:[])]){const wx=x-2+j*2;box(details,1.25,.09,.09,'#43546d',wx,y+.73,z+3.1);box(details,1.25,.09,.09,'#43546d',wx,y-.73,z+3.1);box(details,.07,1.4,.09,'#66808c',wx,y,z+3.1);box(details,1.25,.08,.1,'#fff0c8',wx,y-.8,z+3.11)}}box(details,7.1,.15,.14,'#809ca5',x,h-.4,z+3.08);box(details,2.5,.18,.22,'#678c92',x,2.75,z+3.13)}
for(let i=-20;i<=20;i+=4){for(const side of [-1,1]){box(details,.12,.025,2.1,'#c6bca5',side*6.05,.035,i);box(details,2.1,.025,.12,'#c6bca5',i,.035,side*6.05)}}
for(const [x,z] of [[-16,-15],[15,-16],[-17,15],[17,13],[-10,-20],[21,-8],[-21,-5],[8,21]]){cyl(details,2.24,2.24,.1,'#b2a382',x,.31,z);for(let j=0;j<7;j++){const a=j*Math.PI*2/7;ball(details,.27,j%2?'#efa6a1':'#f0d78f',x+Math.cos(a)*1.8,.48,z+Math.sin(a)*1.8,1,.65,1)}}
for(const [x,z] of [[-6,-13],[6,13],[-13,6],[13,-6],[-18,18],[18,-18]]){box(details,.15,.15,.8,'#718798',x,3.8,z);cyl(details,.38,.3,.1,'#657c89',x,4.3,z);cyl(details,.16,.23,.45,'#657c89',x,.28,z)}
obstacles.push({x:-18,z:-11,w:4.6,d:3.5});
const worldBlockers=scene.children.filter(c=>c.isMesh&&c.position.y>.2);
scene.updateMatrixWorld(true);batchStaticMeshes(scene);
export {T,scene,camera,renderer,obstacles,worldBlockers,box,ball,cyl,mat};
