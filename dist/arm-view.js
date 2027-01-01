import * as T from './vendor/three.module.js';
import {createWeaponModel} from './weapon-models.js';
import {createForearm,createFist,createCannon,createCase,createTool,createLeg,SHIN} from './arm-models.js';
import {MELEE_DURATION} from './melee-view.js';

// What Rei sees of her own body, as models. finger-view.js and melee-view.js keep the timing and the muzzle that
// shots leave from; this draws them in a scene of its own over the street, so an arm never sinks into a wall.
const MUZZLE=[0,-.16,-.88],SIZE=.86;
// Length from the mount to the muzzle in model units, and the scale across and along.
const GUNS={arm:[.62,.4,.4],rifle:[1.105,.4,.4],shotgun:[1.085,.4,.4],heavy:[1.83,.4,.33]},MOUNT=.52;
// Right arm: [x, y, z, pitch, yaw, roll] of the wrist in front of the eye, at 0, 18, 52, 82 and 100 % of a blow.
const BLOWS={
 chainsaw:[[.75,-1.05,-.7,.5,.1,-.2],[.62,-.42,-.85,.85,-.35,-.75],[.02,-.42,-.95,.4,.45,.35],[-.12,-.62,-.85,.3,.7,.5],[.35,-1.15,-.7,.3,.3,.2]],
 drill:[[.55,-1.05,-.6,.5,.2,0],[.46,-.52,-.62,.5,.2,0],[.17,-.47,-.95,.38,.14,0],[.36,-.52,-.7,.35,.2,0],[.5,-1.1,-.6,.5,.2,0]],
 rod:[[.55,-1.05,-.6,.5,.15,-.3],[.48,-.5,-.62,.3,.2,-.5],[.2,-.36,-.9,.14,.14,-.1],[.36,-.52,-.7,.25,.2,-.3],[.5,-1.1,-.6,.5,.15,-.3]],
 circular:[[.75,-1.05,-.7,.5,.1,-.2],[.66,-.4,-.85,.8,-.3,-.6],[.06,-.42,-.95,.5,.4,.3],[-.1,-.62,-.85,.35,.6,.5],[.35,-1.15,-.7,.3,.3,.2]]
},TIMES=[0,.18,.52,.82,1];
export function sampleBlow(id,p){const keys=BLOWS[id]||BLOWS.rod;p=Math.max(0,Math.min(1,p));let i=0;while(i<3&&p>TIMES[i+1])i++;const t=(p-TIMES[i])/(TIMES[i+1]-TIMES[i]),f=t*t*(3-2*t);return keys[i].map((n,j)=>n+(keys[i+1][j]-n)*f)}

// The flying kick: where the ankle is, and which way the knee, the hip (from the knee) and the toes lie from there.
// The knee comes up first, then the shin snaps across the view so that the boot is seen from its side.
const KICK=[
 {at:0,ankle:[.46,-1.6,-.62],knee:[-.05,.95,-.2],hip:[.15,-.5,.85],toe:[-.1,-.25,-1]},
 {at:.24,ankle:[.3,-.84,-.86],knee:[-.12,.95,-.1],hip:[.25,-.55,.8],toe:[-.35,-.1,-1]},
 {at:.46,ankle:[-.06,-.3,-1.12],knee:[.72,-.36,.5],hip:[.3,-.75,.6],toe:[.12,1,-.05]},
 {at:.62,ankle:[-.03,-.31,-1.1],knee:[.72,-.38,.5],hip:[.3,-.75,.6],toe:[.12,1,-.02]},
 {at:.8,ankle:[.36,-.8,-.86],knee:[.05,.9,.1],hip:[.25,-.6,.75],toe:[-.2,.2,-1]},
 {at:1,ankle:[.46,-1.6,-.62],knee:[-.05,.95,-.1],hip:[.15,-.5,.85],toe:[-.1,-.25,-1]}];
export function sampleKick(p){p=Math.max(0,Math.min(1,p));let i=0;while(i<KICK.length-2&&p>KICK[i+1].at)i++;const a=KICK[i],b=KICK[i+1],t=(p-a.at)/(b.at-a.at),f=i===1?t*t*t*(4-3*t):t*t*(3-2*t),o={};for(const k of ['ankle','knee','hip','toe'])o[k]=a[k].map((n,j)=>n+(b[k][j]-n)*f);return o}

// A round light that fades to nothing.
function softGlow(){const n=64,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot(x-31.5,y-31.5)/32,v=Math.max(0,1-r),i=(y*n+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=255*v*v*(.55+.45*v)}const t=new T.DataTexture(d,n,n);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}

export function createArmView(finger,melee,world=null){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,16/9,.05,12);
 const sky=new T.HemisphereLight('#a9beff','#3a3340',1.5),key=new T.DirectionalLight('#dfe6ff',1.9),sun=new T.DirectionalLight('#b6caff',1),flare=new T.PointLight('#ff9a3c',0,2.5,1.6);key.position.set(-.6,1.2,.9);scene.add(sky,key,sun,flare);
 const add=(p,...c)=>{p.add(...c);return p},group=(p,name)=>{const g=new T.Group();g.name=name;p.add(g);return g};
 // Left arm: everything hangs from the muzzle, so the picture and the shots always agree.
 const left=group(scene,'left-arm'),aim=group(left,'left-aim');aim.position.set(...MUZZLE);aim.rotation.set(.13,-.16,.1);aim.scale.setScalar(SIZE);
 const arm=group(aim,'left-wrist'),forearm=createForearm(-1),hand=createFist(-1),guns={};arm.add(forearm,hand);
 for(const [id,[,across,along]] of Object.entries(GUNS)){const holder=group(arm,'gun-'+id),model=id==='arm'?createCannon():createWeaponModel(id,{rifle:'#83d6dc',shotgun:'#f4c779',heavy:'#c6a2ef'}[id],{moving:true});model.scale.set(across,across,along);model.position.z=-MOUNT*along;model.traverse(m=>m.frustumCulled=false);holder.add(model);guns[id]={holder,model,moving:model.userData.moving}}
 const cartridge=createCase('cartridge');arm.add(cartridge);
 const fire=new T.MeshBasicMaterial({color:'#ffb14f',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}),core=new T.MeshBasicMaterial({color:'#fff2c4',transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false});
 const flash=group(aim,'muzzle-flash');flash.visible=false;for(let i=0;i<7;i++){const a=i*Math.PI*2/7,c=new T.Mesh(new T.ConeGeometry(.022,.15+(i%3)*.05,5),fire);c.position.set(Math.cos(a)*.055,Math.sin(a)*.055,-.05);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(a),Math.sin(a),-.9).normalize());flash.add(c)}const glow=new T.Sprite(new T.SpriteMaterial({map:softGlow(),color:'#ffb45a',transparent:true,blending:T.AdditiveBlending,depthWrite:false})),heart=new T.Mesh(new T.SphereGeometry(.03,12,8),core);glow.scale.setScalar(.42);glow.position.z=-.03;heart.scale.z=1.8;heart.position.z=-.03;flash.add(glow,heart);
 // Right arm and the leg.
 const right=group(scene,'right-arm'),fist=createFist(1),toolbox={};right.scale.setScalar(.95);right.add(createForearm(1),fist);right.visible=false;
 for(const id of ['chainsaw','drill','rod','circular']){const t=createTool(id);t.visible=false;right.add(t);toolbox[id]=t}
 const leg=createLeg();leg.visible=false;scene.add(leg);
 const cases=[],spare={};let time=0,spin=0,ejected=0,lights=null,ready=false,shown=false,bob=0;
 const q=new T.Quaternion(),v=new T.Vector3();
 function throwCase(type){
  const pool=spare[type]??=[],mesh=pool.pop()||add(new T.Group(),createCase(type));mesh.visible=true;scene.add(mesh);arm.updateWorldMatrix(true,false);mesh.position.set(-.07,.06,-.06).applyMatrix4(arm.matrixWorld);mesh.quaternion.copy(aim.getWorldQuaternion(q));mesh.scale.setScalar(SIZE);
  const slow=type==='cartridge';cases.push({type,mesh,life:1,v:new T.Vector3(slow?-.35:-1.5-Math.random()*.4,slow?.5:1+Math.random()*.35,slow?.05:.15),turn:slow?3:14});
 }
 // The street's own light, turned with the view, colours the armour.
 function borrowLight(view){
  lights??=world?{sky:world.children.find(o=>o.isHemisphereLight),sun:world.children.find(o=>o.isDirectionalLight)}:{};
  if(lights.sky){sky.color.copy(lights.sky.color).lerp(white,.35);sky.groundColor.copy(lights.sky.groundColor)}if(lights.sun&&view){sun.color.copy(lights.sun.color);key.color.copy(lights.sun.color).lerp(white,.55);sun.position.copy(lights.sun.position).normalize().applyQuaternion(view.getWorldQuaternion(q).invert())}
 }
 // Turns a limb so that its length runs along z and its front faces as near as it can to `front`.
 const X=new T.Vector3(),Y=new T.Vector3(),basis=new T.Matrix4(),knee=new T.Vector3(),toe=new T.Vector3(),v3=new T.Vector3();
 function along(part,z,front){X.crossVectors(front,z).normalize();Y.crossVectors(z,X);part.quaternion.setFromRotationMatrix(basis.makeBasis(X,Y,z))}
 const white=new T.Color('#ffffff'),smooth=T.MathUtils.smoothstep;
 function updateLeft(dt,id,moving,rotarySpeed){
  left.visible=finger.raised>.005;if(!left.visible)return;
  left.position.copy(finger.root.position);left.quaternion.copy(finger.root.quaternion);bob+=((moving?1:0)-bob)*(1-Math.exp(-8*dt));left.position.x+=Math.sin(time*5)*.006*bob;left.position.y-=Math.abs(Math.cos(time*5))*.008*bob;
  const g=guns[id]||guns.arm,[length,across,along]=GUNS[id]||GUNS.arm,open=finger.deployment;arm.position.z=(length+MOUNT)*along;
  for(const other of Object.values(guns))other.holder.visible=other===g&&open>.03;
  const wide=.45+.55*smooth(open,0,.7);g.holder.scale.set(wide,wide,Math.max(.04,open));
  const fold=1-smooth(open,0,.6);hand.visible=fold>.02;hand.scale.setScalar(Math.max(.02,.35+.65*fold));hand.position.z=(1-fold)*.12;
  if(g.moving){if(id==='rifle')g.moving.rotation.z=spin;else if(id==='shotgun')g.moving.position.z=finger.pumping?Math.sin(Math.PI*Math.max(0,Math.min(1,(finger.pumpProgress-.15)/.7)))*.2:0;else g.moving.position.z=finger.recoil*2.4}
  // The cartridge slides out of the back of the arm, and a fresh one goes in.
  const p=finger.reloading?finger.reloadProgress*1.35:9,out=p<.24?smooth(p,.08,.24):p<1.02?2:1-smooth(p,1.02,1.28);cartridge.visible=out<2;cartridge.position.set(-.035-out*.09,.068+out*.11,.2-out*.02);cartridge.rotation.set(-.12,0,.35+out*.5);
  const lit=finger.recoil>.1;flash.visible=lit;if(lit){const size={arm:.75,rifle:.45,shotgun:1.25,heavy:1.4}[id]||1;flash.scale.setScalar(size*(.85+Math.random()*.3));flash.rotation.z=Math.random()*6}
  flare.intensity=lit?(id==='rifle'?.5:1.4):0;if(lit)flare.position.set(.02,.07,.12).applyMatrix4(aim.matrixWorld);
 }
 function updateRight(){
  const p=melee.remaining>0?1-melee.remaining/MELEE_DURATION:-1,id=melee.current?.id,kick=id==='kick';right.visible=p>=0&&!kick;leg.visible=p>=0&&kick;if(p<0)return;
  const open=smooth(p,0,.2)*(1-smooth(p,.84,1));
  if(kick){const k=sampleKick(p),{shin,boot,thigh,blade}=leg.userData;toe.fromArray(k.toe);along(shin,knee.fromArray(k.knee).normalize(),toe);shin.position.fromArray(k.ankle);boot.position.copy(shin.position);boot.quaternion.copy(shin.quaternion);thigh.position.copy(shin.position).addScaledVector(knee,SHIN);along(thigh,v.fromArray(k.hip).normalize(),v3.copy(knee).negate().addScaledVector(toe,.35));blade.visible=open>.02;blade.scale.setScalar(Math.max(.02,open));blade.rotation.y=time*35;return}
  const [x,y,z,rx,ry,rz]=sampleBlow(id,p),shake=id==='rod'?0:Math.sin(time*115)*.004;right.position.set(x,y+shake,z);right.rotation.set(rx,ry,rz);
  for(const [name,tool] of Object.entries(toolbox)){tool.visible=name===id;if(name===id){tool.scale.set(.5+.5*open,.5+.5*open,Math.max(.05,open));tool.userData.move?.(time);tool.userData.extend?.(smooth(p,.3,.52)*(1-smooth(p,.58,.8)))}}
  fist.visible=id!=='rod'&&open<.5;fist.scale.setScalar(Math.max(.02,1-open*1.6));
 }
 function updateCases(dt){
  for(let i=cases.length-1;i>=0;i--){const c=cases[i];c.life-=dt;c.v.y-=(c.type==='cartridge'?3.4:5.5)*dt;c.mesh.position.addScaledVector(c.v,dt);c.mesh.rotation.x+=c.turn*dt;c.mesh.rotation.y+=c.turn*.7*dt;if(c.life<=0){scene.remove(c.mesh);spare[c.type].push(c.mesh);cases.splice(i,1)}}
 }
 return{scene,camera,cases,
  get visible(){return shown},
  update(dt,state,id='arm',moving=false,rotarySpeed=0,view=null){
   // The simple stand-ins only carry the timing.
   finger.root.visible=false;melee.root.visible=false;melee.armRoot.visible=false;for(const shell of finger.cartridges)shell.mesh.visible=false;
   shown=state==='playing'||state==='paused';if(!shown){for(const c of cases){scene.remove(c.mesh);spare[c.type].push(c.mesh)}cases.length=0;ejected=finger.ejectionCount;return}
   if(state==='paused')return;
   time+=dt;spin+=dt*(id==='rifle'?25*rotarySpeed:0);borrowLight(view);scene.updateMatrixWorld();updateLeft(dt,id,moving,rotarySpeed);
   if(finger.ejectionCount!==ejected){for(let n=ejected;n<finger.ejectionCount;n++)throwCase(finger.lastEjectionType);ejected=finger.ejectionCount}
   updateRight();updateCases(dt);
  },
  render(renderer){
   if(!ready){ready=true;const hidden=[];scene.traverse(o=>{if(!o.visible){hidden.push(o);o.visible=true}});renderer.compile?.(scene,camera);for(const o of hidden)o.visible=false}
   if(!shown)return;const size=renderer.getSize(v2);camera.aspect=size.x/size.y;camera.updateProjectionMatrix();const clear=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=clear;
  }};
}
const v2=new T.Vector2();