import * as T from './vendor/three.module.js';

// Survivors drawn as pixel art, in the manner of Rei's portrait: a flat picture that always faces the viewer.
// The sheets are made by art/survivor-mina.cjs and art/survivor-cast.cjs. Each cell keeps an empty margin so that mipmaps don't mix frames.
export const SHEET={cell:[80,96],cols:6,rows:4,feet:90.6,metres:2.05/92};
export const FRAMES={wait:[0,1],blink:2,thanks:[3,4],smile:5,front:6,side:12,back:18,run:6};
// Same order as PEOPLE in story.js and LOOKS in survivors.js.
export const CAST=['mina','takumi','haru','yuji','sachi','ren','gen','nagi','akari','mei','daichi','rin','kaede','tetsu','hina'];
const loaded=new Map();

if(typeof Image!=='undefined')for(const who of CAST){
 const image=new Image();image.onload=()=>{const map=new T.Texture(image);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;loaded.set(who,map)};
 image.src=new URL('./survivor-'+who+'.png',import.meta.url).href;
}
// Until the picture has arrived the modelled figure is used instead, so nobody is ever invisible.
export const hasPixelSurvivor=who=>loaded.has(who);

// Which way a runner is seen: `heading` is the model's rotation (0 looks toward -z), x and z point from the runner to the viewer.
export function viewOf(heading,x,z,last='front'){
 const l=Math.hypot(x,z)||1,dx=-Math.sin(heading),dz=-Math.cos(heading),front=(dx*x+dz*z)/l,right=(dx*z-dz*x)/l;
 // The current view is favoured a little so that it doesn't flicker on the border.
 if(Math.abs(right)>Math.abs(front)*(last==='side'?.6:.9))return{view:'side',flip:right<0};
 return{view:front>0?'front':'back',flip:false};
}

export function createPixelSurvivor(who,stage,index){
 const [w,h]=SHEET.cell,k=SHEET.metres,root=new T.Group(),map=loaded.get(who)||null;root.name='survivor-'+stage+'-'+index;root.rotation.order='YXZ';
 const picture=new T.Mesh(new T.PlaneGeometry(w*k,h*k).translate(0,(SHEET.feet-h/2)*k,0),new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide,color:'#eee6f2'}));picture.name='survivor-picture';picture.userData.ownMaterial=true;
 const shadow=new T.Mesh(new T.CircleGeometry(.42,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#000000',transparent:true,opacity:.4,depthWrite:false}));shadow.name='survivor-shadow';shadow.userData.ownMaterial=true;shadow.position.y=.03;shadow.scale.z=.6;
 root.add(picture,shadow);
 const state=root.userData={pixel:who,picture,shadow,mode:'wait',time:0,frame:0,flip:false,view:'front',yaw:0,seed:stage*3+index},at=new T.Vector3(),turn=new T.Quaternion(),angle=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3(1,1,1);
 // Chosen for the camera that is about to draw it.
 picture.onBeforeRender=(renderer,scene,camera)=>{
  const fallen=root.rotation.x<-1;at.setFromMatrixPosition(root.matrixWorld);const x=camera.matrixWorld.elements[12]-at.x,z=camera.matrixWorld.elements[14]-at.z;
  if(!fallen)state.yaw=Math.atan2(x,z);shadow.visible=!fallen;
  pick(state,fallen,root.rotation.y,x,z);
  angle.set(root.rotation.x,state.yaw,root.rotation.z);picture.matrixWorld.compose(at,turn.setFromEuler(angle),one);
  const map=picture.material.map;if(map){const col=state.frame%SHEET.cols,row=Math.floor(state.frame/SHEET.cols);map.repeat.set((state.flip?-1:1)/SHEET.cols,1/SHEET.rows);map.offset.set((col+(state.flip?1:0))/SHEET.cols,1-(row+1)/SHEET.rows)}
 };
 return root;
}

function pick(s,fallen,heading,x,z){
 const t=s.time+s.seed*1.7;s.flip=false;
 if(fallen){s.frame=FRAMES.blink;return}
 if(s.mode==='flee'){const v=viewOf(heading,x,z,s.view);s.view=v.view;s.flip=v.flip;s.frame=FRAMES[v.view]+Math.floor(s.time*10)%FRAMES.run;return}
 if(s.mode==='saved'){s.frame=t%3>2.2?FRAMES.smile:FRAMES.thanks[Math.floor(t*1.7)%2];return}
 s.frame=t%3.1<.13?FRAMES.blink:FRAMES.wait[Math.floor(t*1.7)%2];
}

export function animatePixelSurvivor(g,mode,time){const s=g.userData;s.mode=mode;s.time=time}
