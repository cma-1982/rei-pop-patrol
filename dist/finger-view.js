import * as T from './vendor/three.module.js';

export function createFingerView(camera){
 const root=new T.Group();root.name='left-finger';camera.add(root);root.visible=false;
 const mats=new Map(),material=color=>{if(!mats.has(color))mats.set(color,new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false}));return mats.get(color)};
 function mesh(geo,color,x,y,z){const m=new T.Mesh(geo,material(color));m.position.set(x,y,z);m.renderOrder=940;m.frustumCulled=false;root.add(m);return m}
 const box=(w,h,d,c,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
 box(.18,.19,.9,'#e9eff1',0,-.17,.35);box(.19,.06,.78,'#abbfc8',0,-.245,.35);box(.205,.205,.08,'#f3a04b',0,-.17,-.12);
 box(.19,.12,.19,'#f5e7d1',0,-.13,-.23);
 // The left index finger points down camera -Z, while the other fingers curl in.
 box(.055,.055,.27,'#fff0d6',.065,-.095,-.435);box(.06,.055,.035,'#6e8e98',.065,-.095,-.36);
 for(const x of [-.065,-.005]){box(.055,.07,.12,'#e6d9c2',x,-.17,-.3);box(.05,.045,.065,'#fff0d6',x,-.205,-.32)}
 const thumb=box(.065,.06,.12,'#ffedd2',-.11,-.14,-.23);thumb.rotation.z=-.4;
 const tip=new T.Object3D();tip.position.set(.065,-.095,-.577);root.add(tip);
 const glow=mesh(new T.SphereGeometry(.035,10,8),'#fff2a0',.065,-.095,-.59);glow.visible=false;
 let kick=0,launch=0,time=0;
 function update(dt,state,ready=false){if(state==='paused')return;root.visible=state==='playing';if(!root.visible)return;time+=dt;kick=Math.max(0,kick-dt);launch=Math.max(0,launch-dt);root.position.set(-.3,-.27+kick*.08,-.42+kick*.13+launch*.08);root.rotation.set(-.015,0,-.04);glow.visible=kick>.06||ready;glow.scale.setScalar(ready?1+Math.sin(time*5)*.15:1.2)}
 return{root,update,fire(){kick=.15},launch(){launch=.4;kick=.18},getTip(){root.updateWorldMatrix(true,true);return tip.getWorldPosition(new T.Vector3())},reset(){kick=0;launch=0;root.visible=false}};
}
