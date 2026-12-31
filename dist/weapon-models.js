import * as T from './vendor/three.module.js';

// The arm attachments as they lie in the street. Every mesh owns its material: disposeObject() frees it.
export function createWeaponModel(id,accent){
 const g=new T.Group();g.name='weapon-'+id;
 const put=(geometry,color,x,y,z,glow=0)=>{const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.6,emissive:color,emissiveIntensity:glow||.06}));m.position.set(x,y,z);m.userData.ownMaterial=true;g.add(m);return m};
 const box=(w,h,d,c,x,y,z,glow)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,glow);
 const tube=(r,length,c,x,y,z,glow,r2=r)=>{const m=put(new T.CylinderGeometry(r,r2,length,12),c,x,y,z,glow);m.rotation.x=-Math.PI/2;return m};
 const ring=(r,thick,c,x,y,z,glow)=>put(new T.TorusGeometry(r,thick,6,16),c,x,y,z,glow);
 const DARK='#2c333d',STEEL='#5b6874',WHITE='#dfe4e6',ORANGE='#f08a35';
 // Shared mount: the collar that locks onto Rei's arm.
 tube(.2,.2,DARK,0,0,.42);ring(.2,.03,ORANGE,0,0,.52);ring(.13,.025,accent,0,0,.53,.9);
 if(id==='rifle'){
  box(.34,.3,.5,STEEL,0,0,.1);box(.36,.07,.42,WHITE,0,.17,.1);box(.37,.05,.2,ORANGE,0,-.02,.16);tube(.2,.12,DARK,0,0,-.2);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;tube(.034,.72,'#77838f',Math.cos(a)*.115,Math.sin(a)*.115,-.58)}tube(.03,.7,DARK,0,0,-.56);
  tube(.17,.06,DARK,0,0,-.46);tube(.17,.07,ORANGE,0,0,-.86);tube(.21,.24,'#4a3f34',.24,-.1,.08);ring(.2,.018,accent,.24,-.1,-.05,.8);
 }else if(id==='shotgun'){
  box(.3,.26,.56,STEEL,0,.02,.08);box(.32,.06,.4,WHITE,0,.17,.06);for(const x of [-.085,.085]){tube(.075,.86,'#6d7884',x,.05,-.58);ring(.075,.018,accent,x,.05,-1.01,.8);tube(.055,.02,'#11151b',x,.05,-1.012)}
  box(.3,.17,.34,'#7a5136',0,-.1,-.44);for(let i=0;i<4;i++)box(.31,.03,.03,'#4d3223',0,-.12,-.32-i*.08);box(.24,.04,.5,DARK,0,.15,-.5);
  for(let i=0;i<4;i++){const s=put(new T.CylinderGeometry(.034,.034,.15,8),'#c8452f',.18,.04,.24-i*.09);const c=put(new T.CylinderGeometry(.036,.036,.04,8),'#e0b45c',.18,-.045,.24-i*.09);s.name=c.name='shell'}
 }else{
  box(.3,.3,.66,STEEL,0,0,.04);box(.32,.07,.5,WHITE,0,.18,.04);box(.33,.06,.18,ORANGE,0,0,.2);tube(.09,.5,DARK,0,.02,-.5,0,.12);tube(.055,1,'#6d7884',0,.02,-1);
  for(let i=0;i<4;i++)ring(.085,.018,accent,0,.02,-.34-i*.12,.9);box(.24,.16,.24,DARK,0,.02,-1.52);for(const z of [-1.46,-1.56])box(.26,.05,.04,'#0f1319',0,.02,z);
  tube(.065,.42,DARK,0,.34,-.02);tube(.075,.05,ORANGE,0,.34,-.24);tube(.05,.02,accent,0,.34,.2,1);box(.06,.1,.08,DARK,0,.25,-.02);box(.18,.26,.22,'#3d4652',0,-.26,.05);
  for(const x of [-1,1]){const leg=box(.035,.5,.035,DARK,x*.16,-.24,-.85);leg.rotation.z=x*.5}
 }
 return g;
}
