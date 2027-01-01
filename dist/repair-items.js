import * as T from './vendor/three.module.js';
import {createModelKit} from './street-models.js';

export const REPAIR_ITEMS=[{id:'battery',label:'電池'},{id:'screw',label:'ネジ'},{id:'gear',label:'ギア'}];
const MINT='#7fe3c2',STEEL='#a9b4b8',BRASS='#c89a4b',DARK='#1f2a30',metal={f:'metal'},X=Math.PI/2;
const MODELS={
 // A cell for Rei's own body: steel ends, a mint jacket and a charge gauge on either side.
 battery(k){
  k.tube(.19,.19,.5,'#35a486',0,0,0,{n:26,f:'gloss'});for(const s of [-1,1])k.tube(.205,.205,.09,STEEL,0,s*.28,0,{n:26,...metal}).ring(.2,.016,'#dfe6e6',0,s*.225,0,{rx:X,...metal});
  k.tube(.085,.1,.07,BRASS,0,.355,0,{n:18,...metal}).tube(.13,.13,.02,DARK,0,.33,0,{n:20});
  for(const s of [1,-1]){const z=s*.178;k.box(.17,.34,.05,DARK,0,0,z,{f:'paint'});for(let i=0;i<4;i++)k.box(.115,.052,.02,i===3?'#dffff2':MINT,0,-.115+i*.077,z+s*.02,{light:true})}
  for(const s of [-1,1])k.box(.03,.13,.13,'#f2f4ee',s*.187,.05,0).box(.04,.1,.03,'#c23a2c',s*.19,.05,0).box(.04,.03,.1,'#c23a2c',s*.19,.05,0);
 },
 screw(k){
  k.tube(.075,.06,.52,STEEL,0,-.08,0,{n:16,...metal}).tube(.0,.06,.09,STEEL,0,-.38,0,{n:16,rx:Math.PI,...metal});for(let i=0;i<8;i++)k.ring(.082,.018,'#cfd8da',0,-.3+i*.055,0,{rx:X+.12,...metal});
  k.tube(.21,.17,.07,STEEL,0,.2,0,{n:22,...metal}).tube(.17,.215,.07,'#cfd8da',0,.265,0,{n:22,...metal}).box(.26,.03,.05,DARK,0,.293,0).box(.05,.03,.26,DARK,0,.293,0).ring(.2,.012,MINT,0,.232,0,{rx:X,light:true});
 },
 gear(k){
  const s=new T.Shape();for(let i=0;i<40;i++){const a=i/40*Math.PI*2,r=i%4===1||i%4===2?.36:.28;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(r,0)}s.closePath();const h=new T.Path();h.absarc(0,0,.07,0,Math.PI*2,true);s.holes.push(h);
  k.extrude(s,.11,BRASS,0,0,0,metal).tube(.12,.12,.18,STEEL,0,0,0,{rx:X,n:18,...metal}).tube(.06,.06,.19,DARK,0,0,0,{rx:X,n:14});for(const z of [-.06,.06])k.ring(.23,.014,MINT,0,0,z,{light:true});
 }
};
export function createRepairItem(kind){
 const root=new T.Group(),k=createModelKit();MODELS[kind.id](k);const model=k.build('repair-'+kind.id);root.add(model);root.userData.kind=kind.id;root.userData.label=kind.label;root.userData.model=model;
 for(const m of model.children){m.userData.ownMaterial=true;if(m.material.isMeshStandardMaterial){m.material.emissive.set(MINT);m.material.emissiveIntensity=.06}}
 if(kind.id==='screw')model.rotation.set(.4,0,-.3);
 const halo=new T.Mesh(new T.RingGeometry(.38,.42,32),new T.MeshBasicMaterial({color:'#9ff4d7',side:T.DoubleSide,transparent:true,opacity:.65,depthWrite:false}));halo.rotation.x=-Math.PI/2;halo.position.y=.05;halo.userData.ownMaterial=true;root.add(halo);
 model.position.y=.8;return root;
}
