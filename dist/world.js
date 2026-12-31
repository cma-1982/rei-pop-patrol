import * as T from './vendor/three.module.js';
const $=id=>document.getElementById(id),scene=new T.Scene();scene.background=new T.Color('#141d36');scene.fog=new T.Fog('#1c2947',22,75);
const camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.1,140),renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;$('world').append(renderer.domElement);
scene.add(new T.HemisphereLight(0xa9beff,0x31404d,1.35));const sun=new T.DirectionalLight(0xb6caff,2.1);sun.position.set(-12,25,15);scene.add(sun);
const mats={};function mat(c){return mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.82})}function box(parent,w,h,d,c,x=0,y=0,z=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);parent.add(m);return m}function ball(parent,r,c,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(new T.SphereGeometry(r,10,8),mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}function cyl(parent,r1,r2,h,c,x,y,z){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,12),mat(c));m.position.set(x,y,z);parent.add(m);return m}
const ground=box(scene,220,.3,260,'#263b4a',0,-.42,-90);ground.receiveShadow=true;ground.name='world-ground';
const moon=ball(scene,2,'#f2e9c0',-50,40,-90);moon.material=new T.MeshBasicMaterial({color:'#fff0c7'});
const obstacles=[],worldBlockers=[];
export {T,scene,camera,renderer,obstacles,worldBlockers,box,ball,cyl,mat};
