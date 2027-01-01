import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// Things that stand in Japanese streets. Each is one lit mesh, sometimes one glowing mesh, and a few printed labels.
// Floor at y=0, the back against a wall, the front toward +z.
const labels=new Map();
function label(text,fg,bg,vertical=false){
 const key=[text,fg,bg,vertical].join('|');if(labels.has(key))return labels.get(key);let map=null;
 try{if(typeof document!=='undefined'){const canvas=document.createElement('canvas'),chars=[...text],long=128*Math.max(1,chars.length);canvas.width=vertical?128:long;canvas.height=vertical?long:128;const c=canvas.getContext('2d');if(c?.fillText){c.fillStyle=bg;c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle=fg;c.font='bold 104px sans-serif';c.textAlign='center';c.textBaseline='middle';chars.forEach((ch,i)=>vertical?c.fillText(ch,64,i*128+68):c.fillText(ch,i*128+64,68));map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.shared=true}}}catch{map=null}
 labels.set(key,map);return map;
}
export function createModelKit(){
 const lit=[],glow=[],prints=[],M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),one=new T.Vector3(1,1,1),c=new T.Color();
 const kit={
  put(g,color,x,y,z,{rx=0,ry=0,rz=0,light=false}={}){g.applyMatrix4(M.compose(new T.Vector3(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),one));c.set(color);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));(light?glow:lit).push(g);return kit},
  box(w,h,d,color,x,y,z,o){return kit.put(new T.BoxGeometry(w,h,d),color,x,y,z,o)},
  tube(r,R,h,color,x,y,z,o={}){return kit.put(new T.CylinderGeometry(r,R,h,o.n||12),color,x,y,z,o)},
  ball(r,color,x,y,z,o={}){const g=new T.SphereGeometry(r,10,7);if(o.s)g.scale(...o.s);return kit.put(g,color,x,y,z,o)},
  ring(r,t,color,x,y,z,o){return kit.put(new T.TorusGeometry(r,t,6,16),color,x,y,z,o)},
  // A straight bar between two points.
  bar(a,b,r,color,o){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r,r,d.length(),7);g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())));const m=A.add(B).multiplyScalar(.5);return kit.put(g,color,m.x,m.y,m.z,o)},
  print(text,w,h,fg,bg,x,y,z,{ry=0,rx=0,vertical=false,light=false}={}){const map=label(text,fg,bg,vertical),m=new T.Mesh(new T.PlaneGeometry(w,h),light?new T.MeshBasicMaterial({map,color:map?'#ffffff':bg}):new T.MeshStandardMaterial({map,color:map?'#ffffff':bg,roughness:.8}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);prints.push(m);return kit},
  build(name){const g=new T.Group();g.name=name;for(const [list,make] of [[lit,()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.85})],[glow,()=>new T.MeshBasicMaterial({vertexColors:true})]])if(list.length){const m=new T.Mesh(mergeGeometries(list),make());m.receiveShadow=list===lit;g.add(m);for(const q of list)q.dispose()}if(prints.length)g.add(...prints);return g}
 };return kit;
}
// Models that are placed many times are assembled once; every copy gets geometry and material of its own.
const assembled=new Map();
export function copies(key,make){if(!assembled.has(key))assembled.set(key,make());return[...assembled.get(key).children].map(m=>{const c=new T.Mesh(m.geometry.clone(),m.material.clone());c.position.copy(m.position);c.quaternion.copy(m.quaternion);c.receiveShadow=m.receiveShadow;return c})}
const STEEL='#6d7c86',DARK='#262d34',PALE='#c9cfcd';

const MODELS={
 lamp(k){k.tube(.13,.16,.5,'#3b4a54',0,.25,0).tube(.06,.08,3.1,'#4d5f6b',0,2,0).ring(.1,.025,'#7c8e98',0,.52,0,{rx:Math.PI/2}).bar([0,3.5,0],[0,3.62,.62],.045,'#4d5f6b').box(.3,.1,.62,'#39464f',0,3.64,.66).box(.22,.04,.5,'#ffe9b4',0,3.575,.68,{light:true}).box(.24,.34,.1,'#56656f',0,1.3,.08).print('12',.16,.12,'#26343c','#dfe6e2',0,1.34,.135)},
 pole(k){k.tube(.1,.15,3.75,'#8b8984',0,1.88,-.05);for(let y=.35,i=0;y<1.5;y+=.19,i++)k.tube(.152,.154,.1,i%2?'#26292c':'#e3b93a',0,y,-.05);for(let y=1.75,i=0;y<3.3;y+=.3,i++)k.bar([0,y,-.05],[i%2?.24:-.24,y,-.05],.014,STEEL);
  k.box(1.25,.07,.09,STEEL,0,3.5,-.05).tube(.17,.17,.5,'#9aa4a6',.33,3.05,.1).tube(.19,.19,.05,'#7b868a',.33,3.32,.1);for(const x of [-.5,-.2,.2,.5])k.tube(.03,.045,.12,'#e9ece6',x,3.6,-.05);k.print('迷い猫',.34,.13,'#9c2f2a','#f2ead2',0,1.66,.12).print('歯科',.24,.5,'#ffffff','#2d6fa8',0,2.25,.115,{vertical:true})},
 stop(k){k.tube(.035,.035,2.3,'#cfd5d3',0,1.15,0);const s=new T.Shape();s.moveTo(-.44,.38);s.lineTo(.44,.38);s.lineTo(0,-.4);s.closePath();const t=r=>{const g=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false});g.scale(r,r,1);return g};for(const [r,c,z] of [[1,'#f4f4ee',.035],[.9,'#c8302c',.042]])k.put(flat(t(r)),c,0,2.02+(1-r)*.13,z);k.print('止まれ',.46,.155,'#ffffff','#c8302c',0,2.17,.068).box(.3,.3,.02,'#8b979c',0,1.45,.04)},
 cone(k){for(const [x,z,f] of [[-.45,.02,0],[.02,.1,0],[.5,0,1]]){if(f){k.tube(.035,.17,.62,'#d8512c',x,.18,z,{rz:1.35}).box(.4,.05,.4,'#a93e22',x+.3,.2,z,{rz:1.35});continue}k.box(.4,.05,.4,'#a93e22',x,.025,z).tube(.035,.17,.62,'#e0592f',x,.36,z).tube(.098,.125,.13,'#f2f0e6',x,.34,z).tube(.06,.082,.09,'#f2f0e6',x,.5,z)}k.bar([-.45,.62,.02],[.02,.62,.1],.02,'#e6c33c')},
 barrier(k){for(const x of [-.58,.58])for(const s of [-1,1])k.bar([x,1.02,0],[x,0,s*.27],.025,'#d8b13a');for(const y of [.88,.55]){k.box(1.34,.2,.04,'#e6c33c',0,y,.1);for(let i=-3;i<=3;i++)k.box(.08,.215,.045,DARK,i*.19,y,.1,{rz:-.5})}k.print('通行止',.6,.2,'#c8302c','#f4f1e4',0,.72,.14);for(const x of [-.58,.58])k.tube(.05,.05,.09,'#ff6b3a',x,1.08,0,{light:true});k.ball(.16,'#8e8468',-.58,.1,.25,{s:[1.4,.6,1]}).ball(.16,'#7f765d',.58,.1,.25,{s:[1.4,.6,1]})},
 trash(k){k.box(1.5,.07,.62,'#55626a',0,.04,0);for(const [x,y,z,r,c] of [[-.5,.28,.02,.3,'#3b4046'],[.02,.3,.05,.34,'#c7d2d4'],[.52,.26,0,.28,'#34393f'],[-.2,.62,0,.27,'#aebcc0'],[.3,.58,.02,.25,'#454b52']])k.ball(r,c,x,y,z,{s:[1,.85,.85]}).tube(.02,.06,.1,c,x,y+r*.87,z,{n:6});for(let i=0;i<7;i++)k.bar([-.75+i*.25,.08,.34],[-.68+i*.22,.75,.16],.008,'#3f9e86');for(let i=0;i<4;i++)k.bar([-.75+i*.03,.12+i*.2,.34-i*.05],[.75-i*.03,.12+i*.2,.34-i*.05],.008,'#3f9e86');k.box(.3,.02,.22,'#b58c56',.62,.09,.28,{ry:.4})},
 bike(k){const wheel=x=>{k.ring(.3,.024,'#1d2226',x,.32,0).ring(.27,.01,'#aab4b6',x,.32,0);for(let i=0;i<4;i++)k.bar([x-Math.cos(i*.785)*.28,.32-Math.sin(i*.785)*.28,0],[x+Math.cos(i*.785)*.28,.32+Math.sin(i*.785)*.28,0],.005,'#9aa4a6')};wheel(-.5);wheel(.52);const c='#4a8f86';
  k.bar([-.5,.32,0],[-.1,.34,0],.018,c).bar([-.1,.34,0],[-.2,.82,0],.02,c).bar([-.5,.32,0],[-.18,.72,0],.014,c).bar([-.1,.34,0],[.34,.6,0],.022,c).bar([.52,.32,0],[.36,.95,0],.02,c).bar([.36,.95,0],[.28,1,-.24],.014,STEEL).bar([.36,.95,0],[.28,1,.24],.014,STEEL).box(.26,.07,.15,'#26292c',-.21,.87,0).box(.32,.24,.34,'#9aa4a6',.66,.84,0).box(.28,.2,.3,'#3c464c',.66,.87,0).box(.36,.025,.16,'#8b979c',-.52,.68,0).tube(.045,.045,.05,'#f4e7b0',.57,.64,0,{rz:Math.PI/2}).box(.02,.2,.13,'#26292c',-.1,.24,.06,{rz:.6}).bar([-.3,.3,.03],[-.42,0,.16],.012,STEEL)},
 postbox(k){k.tube(.28,.3,.12,'#5b2320',0,.06,0).tube(.24,.25,.95,'#c23a2c',0,.6,0,{n:16}).tube(.27,.27,.07,'#a52d22',0,1.1,0,{n:16}).ball(.25,'#c23a2c',0,1.13,0,{s:[1,.5,1]}).box(.28,.045,.04,DARK,0,.92,.235).box(.32,.03,.07,'#a52d22',0,.965,.25).print('〒',.2,.2,'#ffffff','#c23a2c',0,.62,.252).box(.2,.1,.02,'#f2ead2',0,.42,.245)},
 aboard(k){for(const s of [-1,1])k.box(.66,1.08,.04,'#6b4a34',0,.55,s*.17,{rx:-s*.17});k.box(.56,.9,.02,'#1f3a36',0,.56,.2,{rx:-.17}).print('本日休業',.5,.15,'#f2ead2','#1f3a36',0,.82,.178,{rx:-.17}).print('また明日',.42,.11,'#ffd36a','#1f3a36',0,.5,.232,{rx:-.17});for(let i=0;i<3;i++)k.box(.3-i*.05,.015,.01,'#d5c9ad',-.03,.37-i*.05,.25+i*.008,{rx:-.17})},
 crates(k){for(const [x,y,c] of [[-.36,0,'#d9a431'],[-.34,.32,'#c23a2c'],[-.37,.64,'#d9a431'],[.3,0,'#3d6f9c'],[.33,.32,'#d9a431']]){k.box(.56,.3,.42,c,x,y+.155,0);k.box(.5,.03,.36,DARK,x,y+.3,0);for(const a of [-.17,0,.17])k.box(.09,.14,.02,'#3a2c22',x+a,y+.17,.212);for(let a=-2;a<3;a++)for(const z of [-.1,.1])k.tube(.022,.035,.13,(a+z*10)%2?'#5f3d24':'#2f5a3c',x+a*.095,y+.33,z,{n:7})}k.tube(.035,.035,.24,'#5f3d24',.72,.035,.18,{rz:Math.PI/2,ry:.5})},
 plants(k){k.box(1.5,.04,.4,'#6b4a34',0,.42,-.12).box(1.44,.4,.03,'#54392a',0,.2,-.3);for(const x of [-.72,.72])k.box(.05,.42,.36,'#54392a',x,.21,-.12);for(const [x,y,z,r,c] of [[-.55,.44,-.12,.13,'#4f8a52'],[-.15,.44,-.12,.15,'#3f7347'],[.24,.44,-.12,.12,'#6a9c4e'],[.57,.44,-.12,.14,'#4f8a52'],[-.45,0,.17,.17,'#3f7347'],[.05,0,.2,.15,'#5b9350'],[.5,0,.16,.18,'#47804c']]){k.tube(r,r*.72,r*1.5,r>.14?'#a85d3e':'#3c6d82',x,y+r*.75,z,{n:10});k.ball(r*1.25,c,x,y+r*2.1,z,{s:[1,.9,.9]});for(let i=0;i<4;i++)k.ball(.035,['#f2a0b0','#ffd36a','#f7f2ea'][Math.round(x*10+20)%3],x+Math.cos(i*1.7)*r,y+r*2.5,z+Math.sin(i*1.7)*r*.7)}k.tube(.08,.1,.16,'#3f9e86',.78,.1,.26).bar([.84,.12,.26],[.95,.2,.26],.014,'#3f9e86')},
 gas(k){k.box(1.05,.07,.5,'#8f8b84',0,.035,-.08);for(const x of [-.25,.25])k.tube(.19,.19,.95,'#a9b0ad',x,.56,-.08,{n:14}).ball(.19,'#a9b0ad',x,1.03,-.08,{s:[1,.5,1]}).tube(.07,.07,.13,'#7d8684',x,1.16,-.08).tube(.195,.195,.05,'#8a9391',x,.3,-.08,{n:14}).print('LPガス',.24,.08,'#c8302c','#eceee6',x,.72,.118);k.bar([-.25,1.22,-.08],[.25,1.22,-.08],.014,'#b85c34').bar([.25,1.22,-.08],[.5,1.5,-.3],.014,'#b85c34').box(.3,.34,.16,'#c9cfcd',.02,1.52,-.24).box(.17,.1,.02,DARK,.02,1.57,-.15);k.bar([-.5,.66,.13],[.5,.66,.13],.01,'#6d7c86')},
 bench(k){for(const y of [.44])for(const z of [-.14,.0,.14])k.box(1.4,.045,.115,'#8f6a48',0,y,z);for(const y of [.68,.84])k.box(1.4,.11,.04,'#8f6a48',0,y,-.24,{rx:-.12});for(const x of [-.55,.55])k.box(.07,.44,.36,STEEL,x,.22,0).bar([x,.44,-.18],[x,.92,-.27],.025,STEEL);k.print('町田バスセンター',.9,.1,'#ffffff','#2f8f86',0,.76,-.208,{rx:-.12}).bar([.3,.47,.02],[.5,.5,.1],.02,'#e8f0f0').put(new T.ConeGeometry(.07,.55,8),'#7fb7c4',.05,.5,.08,{rz:1.5}).box(.24,.02,.3,'#e9e2cf',-.4,.48,.02,{ry:.4})},
 busstop(k){k.tube(.24,.27,.12,'#8f9597',0,.06,0).tube(.035,.035,2.2,PALE,0,1.2,0).tube(.3,.3,.05,'#f2f0e6',0,2.3,0,{rx:Math.PI/2,n:20}).tube(.25,.25,.06,'#c8512f',0,2.3,0,{rx:Math.PI/2,n:20}).print('バス',.32,.16,'#ffffff','#c8512f',0,2.3,.034).box(.44,.7,.05,'#2f8f86',0,1.5,0).box(.38,.5,.06,'#f2f0e6',0,1.43,0).print('町田駅前',.38,.095,'#ffffff','#2f8f86',0,1.78,.03);for(let i=0;i<5;i++)k.box(.3,.014,.064,'#59666b',0,1.6-i*.085,0)},
 lantern(k){for(const x of [-.42,.42])k.bar([x,0,0],[x,1.95,0],.035,'#5b2f28');k.bar([-.6,1.9,0],[.6,1.9,0],.035,'#5b2f28').box(1.4,.05,.28,'#7c3028',0,2.02,0);for(const [x,t] of [[-.27,'御'],[.27,'祭']]){k.ball(.22,'#ffb36b',x,1.42,0,{s:[1,1.25,1],light:true});for(const y of [1.17,1.67])k.tube(.1,.1,.06,'#2a2024',x,y,0);k.print(t,.2,.2,'#8f2420','#ffc27f',x,1.42,.225,{light:true})}k.box(1,.05,.3,'#5b2f28',0,.3,0)},
 barrels(k){for(const [x,y] of [[-.45,0],[.05,0],[.55,0],[-.2,.5],[.3,.5],[.05,1]]){k.tube(.23,.23,.46,'#e3d3ab',x,y+.24,-.03,{n:14}).tube(.24,.24,.05,'#a98b52',x,y+.06,-.03,{n:14}).tube(.24,.24,.05,'#a98b52',x,y+.43,-.03,{n:14}).print(['寿','福','祝'][Math.round(x*10+y*4+9)%3],.25,.25,'#a82c20','#efe3c2',x,y+.245,.206)}},
 rickshaw(k){for(const z of [-.2,.2]){k.ring(.42,.025,'#22262a',0,.45,z);for(let i=0;i<5;i++)k.bar([-Math.cos(i*.63)*.4,.45-Math.sin(i*.63)*.4,z],[Math.cos(i*.63)*.4,.45+Math.sin(i*.63)*.4,z],.007,'#c9a24a')}k.box(.6,.12,.34,'#1f1c20',-.02,.62,0).box(.5,.12,.32,'#b32d2a',-.04,.74,0).box(.1,.5,.34,'#b32d2a',-.3,.98,0,{rz:.14}).box(.4,.06,.34,'#1f1c20',.34,.5,0);for(const z of [-.17,.17])k.bar([.25,.55,z],[1.05,.28,z],.02,'#1f1c20');k.bar([1.05,.28,-.17],[1.05,.28,.17],.02,'#c9a24a');for(let i=0;i<4;i++)k.box(.06,.34,.4,'#1f1c20',-.42+i*.09,1.18+i*.11,0,{rz:-.6+i*.25})}
};
// Extruded shapes have no index while the other parts do.
function flat(g){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()]);return g}
export const STREET_SETS=[
 ['lamp','bike','pole','trash','aboard','stop','postbox','barrier'],
 ['crates','lamp','trash','aboard','pole','barrier','cone','bike'],
 ['lantern','pole','barrels','plants','rickshaw','stop','trash','lantern'],
 ['lamp','bench','bike','busstop','trash','cone','pole','postbox'],
 ['pole','plants','bike','gas','crates','lamp','postbox','plants']
];
export const streetModel=name=>{const k=createModelKit();MODELS[name](k);return k.build('street-'+name)};

// Drinks machine, 1.15 wide, 2 high, .55 deep. Some still glow.
export function vendingModel(n=0){const k=createModelKit(),on=n%3!==2,[body,dark]=[['#c8382f','#8d2420'],['#e9ece8','#9aa4a6'],['#2f6fa8','#1f4a73']][n%3===2?1:n%2?2:0],cans=['#d9483b','#e6b83c','#4f9a5e','#3f7fb8','#efeee6','#8a4f34'];
 k.box(1.1,1.92,.5,body,0,1,-.02).box(1.14,.08,.54,dark,0,1.97,-.01).box(1.06,.08,.46,DARK,0,.04,-.02).box(1,.98,.03,on?'#e8f6f2':'#3a464c',0,1.36,.24,{light:on});
 for(let r=0;r<3;r++){k.box(.98,.03,.07,'#cdd5d3',0,.92+r*.31,.27);for(let i=0;i<7;i++){if(!on&&(i+r)%3)continue;k.tube(.042,.042,.17,cans[(i*2+r+n)%6],-.42+i*.14,1.025+r*.31,.275,{n:9}).box(.07,.022,.02,on?'#ff8d5c':'#39444a',-.42+i*.14,.915+r*.31,.31,{light:on})}}
 k.box(.72,.2,.03,DARK,-.1,.36,.24).box(.68,.03,.05,'#8b979c',-.1,.47,.25).box(.2,.34,.03,'#39444a',.38,.66,.245).box(.12,.02,.02,'#cdd5d3',.38,.76,.265).box(.1,.06,.02,on?'#7ff0c0':'#1b2226',.38,.66,.265,{light:on}).print(on?'つめた〜い':'売切',.5,.1,on?'#ffffff':'#c8302c',on?'#2f6fa8':'#d5d9d4',-.2,.72,.236);
 if(!on)k.bar([-.45,1.7,.262],[.1,1.05,.262],.008,'#dfe8e6').bar([.1,1.05,.262],[.42,1.5,.262],.008,'#dfe8e6').bar([.1,1.05,.262],[-.2,.95,.262],.008,'#dfe8e6');
 return k.build('vending');
}
// A wreck, 1.8 x 2.8, its nose toward -z. A taxi, a small van or a police car by turns.
export function wreckModel(n=0){
 const k=createModelKit(),type=n%3,main=['#31584f','#b9b6ab','#d8dad6'][type],second=['#d99a35','#8f8c83','#23272d'][type],glass='#1a242b',soot='#2a2729';
 for(const x of [-.78,.78])for(const z of [-.86,.86]){const gone=x>0&&z>0;if(!gone)k.tube(.3,.3,.2,'#15191d',x,.3,z,{rz:Math.PI/2,n:14}).tube(.16,.16,.22,'#8b979c',x,.3,z,{rz:Math.PI/2,n:10});else k.tube(.15,.15,.2,'#5b4a40',x,.3,z,{rz:Math.PI/2,n:10})}
 k.box(1.66,.34,2.72,main,0,.5,0).box(1.7,.12,2.4,second,0,.42,0).box(1.6,.06,2.6,DARK,0,.29,0);
 if(type===1){k.box(1.6,.92,2.05,main,0,1.08,.3).box(1.52,.05,2,'#9c998f',0,1.56,.3,{rz:.02}).box(1.44,.5,.05,glass,0,1.2,-.75,{rx:-.16}).box(1.5,.2,.6,main,0,.74,-1);for(const s of [-1,1])k.box(.03,.42,.62,glass,s*.805,1.24,-.3).box(.03,.42,.86,glass,s*.805,1.24,.62).box(.04,.1,1.7,second,s*.805,.86,.35)}
 else{k.box(1.52,.16,.86,main,0,.74,-.92,{rx:.07}).box(1.5,.14,.56,main,0,.73,1.06).box(1.4,.5,1.3,glass,0,.98,.08).box(1.34,.06,1.06,main,0,1.25,.1,{rz:.03});for(const s of [-1,1])for(const [z,r] of [[-.62,-.62],[.1,0],[.74,.5]])k.box(.06,.56,.07,main,s*.69,.98,z,{rx:-r});k.box(1.3,.03,.42,'#8fa6ac',0,1,-.63,{rx:-.95});
  if(type===0)k.box(.42,.16,.2,'#f2ead2',0,1.37,.05).print('TAXI',.38,.12,'#26343c','#f2ead2',0,1.37,-.056,{ry:Math.PI});else k.box(1,.08,.2,DARK,0,1.31,.05).box(.4,.13,.22,'#c8302c',-.28,1.38,.05).box(.4,.13,.22,'#c8302c',.28,1.38,.05)}
 for(const s of [-1,1])k.box(.3,.16,.04,s<0?'#ffd89a':'#4a4f52',s*.6,.56,-1.375,{light:s<0}).box(.28,.14,.04,'#8f2a24',s*.62,.56,1.375).box(.02,.2,.5,'#a3a8a5',s*.852,.55,-.25).box(.16,.1,.1,main,s*.84,.94,-.55);
 k.box(1.74,.14,.12,'#6d7c86',.03,.36,-1.4,{rz:.05}).box(1.7,.14,.1,'#6d7c86',0,.38,1.4).box(.7,.12,.03,DARK,0,.56,-1.37).print('足立 50 レ 01',.42,.1,'#2c5d3c','#eef0ea',0,.4,-1.466,{ry:Math.PI});
 k.box(.9,.05,.5,soot,.05,.845,-.95,{ry:.3}).box(.5,.05,.4,soot,-.3,1.3,.2,{ry:.5}).box(.04,.28,.7,'#7a4a35',.853,.52,.5).box(.55,.035,.4,'#39363a',.3,.02,-1.7,{ry:.5}).box(.2,.03,.3,'#9fb3b8',-.5,.02,-1.6,{ry:1});
 return k.build('wreck');
}
// Opening cover: a shipping container that has been dropped across the square. Dresses a block 6 wide, 2.6 high, 1.3 deep.
export function containerDetail(main,name){const k=createModelKit(),dark='#'+new T.Color(main).multiplyScalar(.6).getHexString(),pale='#'+new T.Color(main).lerp(new T.Color('#ffffff'),.22).getHexString();
 for(const s of [-1,1]){for(let x=-2.78;x<2.8;x+=.235)k.box(.12,2.26,.05,main,x,1.3,s*.66);k.box(6.04,.16,.1,dark,0,2.53,s*.65).box(6.04,.16,.1,dark,0,.09,s*.65);for(const x of [-2.94,2.94])k.box(.16,2.6,.12,dark,x,1.3,s*.65);k.box(2.5,.86,.02,pale,-.9,1.6,s*.69);k.print(name,2.3,.62,'#f4f1e6',pale,-.9,1.62,s*.703,{ry:s>0?0:Math.PI}).print('仮設避難路',1.1,.22,'#ffd36a',pale,1.7,2.05,s*.7,{ry:s>0?0:Math.PI});
  for(const [x,y,w,h] of [[1.2,.7,.5,.34],[-2.3,.5,.4,.5],[2.3,1.2,.3,.6]])k.box(w,h,.02,'#7a4a35',x,y,s*.69);for(let i=0;i<5;i++)k.ball(.24,i%2?'#8e8468':'#7f765d',.7+i*.42,.13,s*.84,{s:[1,.52,.7]});for(let i=0;i<4;i++)k.ball(.24,i%2?'#8a8063':'#948a6d',.9+i*.42,.36,s*.82,{s:[1,.5,.65]})}
 for(const s of [-1,1]){k.box(.05,2.3,1.16,main,s*3.02,1.3,0);for(const z of [-.3,.3])k.bar([s*3.07,.2,z],[s*3.07,2.4,z],.025,PALE)}
 k.box(6.04,.08,1.34,dark,0,2.62,0);for(let x=-2.7;x<2.8;x+=.45)k.box(.2,.04,1.2,main,x,2.67,0);return k.build('container')}
