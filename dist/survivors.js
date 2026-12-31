import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// The nine people of the story (same order as PEOPLE in story.js), each dressed for who they are.
// Soft rounded shapes and clean colours keep them apart from the boxy, dirty zombies.
// Every limb is merged into one mesh; the skeleton (legs, arms, head) matches the zombies'.
const INK='#2b2630',WHITE='#f4f1ea';
export const LOOKS=[
 [
  {skin:'#ffdcc0',hair:'#6b4636',style:'long',eyes:'#5a3b2e',top:'#f2b8c6',sleeve:'#f2b8c6',inner:'#fff6ee',legs:'#46506e',shoes:'#f4f1ea',scale:.95,wear:['hood','headphones']},
  {skin:'#e9bd97',hair:'#2c2a31',style:'short',eyes:'#33281f',top:'#2f7f6b',sleeve:'#2f7f6b',inner:'#e9e4d8',legs:'#3a3f4a',shoes:'#c9713a',scale:1.05,wear:['cap','vest','deliverybag','parcel']},
  {skin:'#ffd9b8',hair:'#3a3550',style:'messy',eyes:'#4a4470',top:'#262d45',sleeve:'#262d45',inner:'#f4f1ea',legs:'#262d45',shoes:'#5a3c2c',scale:.93,wear:['gakuran','satchel']}
 ],[
  {skin:'#dcae86',hair:'#28262b',style:'short',eyes:'#2e241d',top:'#c98a2e',sleeve:'#c98a2e',inner:'#3a3a40',legs:'#8d6226',shoes:'#26262b',scale:1.09,wear:['fire','helmet','stubble']},
  {skin:'#f6cfae',hair:'#54352a',style:'bun',eyes:'#4c3020',top:'#f1f4f4',sleeve:'#f1f4f4',inner:'#7fb9c4',legs:'#7fb9c4',shoes:'#f4f1ea',scale:.98,wear:['coat','medbag','glasses']},
  {skin:'#ffd8bc',hair:'#d9563f',style:'spiky',eyes:'#3d5a5c',top:'#2a2730',sleeve:'#2a2730',inner:'#e8d9a8',legs:'#33425c',shoes:'#a3392f',scale:1.03,wear:['jacket','guitar']}
 ],[
  {skin:'#e4b48c',hair:'#dcdad4',style:'elder',eyes:'#3a2d24',top:'#2d4a7c',sleeve:'#2d4a7c',inner:'#f4efe2',legs:'#e9e2d0',shoes:'#6d5138',scale:.97,wear:['happi','headband','beard','lantern']},
  {skin:'#ffdcc0',hair:'#3a3550',style:'pony',eyes:'#4a4470',top:'#b5566b',sleeve:'#b5566b',inner:'#f6e7d2',legs:'#5d3550',shoes:'#e8dcc8',scale:.98,wear:['kimono','apron','hairpin']},
  {skin:'#ffe0c8',hair:'#8a5a34',style:'bob',eyes:'#7a4a22',top:'#e8a23c',sleeve:'#e8a23c',inner:'#fff8ea',legs:'#3e4a5c',shoes:'#7b4a35',scale:.96,wear:['cardigan','headset','transmitter']}
 ]
];

// A box with rounded edges: corners of the subdivided box are pushed out from an inner core.
function rounded(w,h,d,r=.06,seg=4){
 r=Math.min(r,w/2,h/2,d/2);const g=new T.BoxGeometry(w,h,d,seg,seg,seg),p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),core=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);core.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),Math.max(-h/2+r,Math.min(h/2-r,v.y)),Math.max(-d/2+r,Math.min(d/2-r,v.z)));v.sub(core);if(v.lengthSq()>1e-9)v.normalize();else v.fromBufferAttribute(n,i);n.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,core.x+v.x*r,core.y+v.y*r,core.z+v.z*r)}
 return g;
}
let cloth=null,glow=null;
const shade=(hex,k)=>{const c=new T.Color(hex);return k<0?c.multiplyScalar(1+k):c.lerp(new T.Color('#ffffff'),k)};

export function createSurvivor(stage,index){
 const look=LOOKS[stage]?.[index]||LOOKS[0][0],has=k=>look.wear.includes(k);
 cloth??=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});glow??=new T.MeshBasicMaterial({vertexColors:true});
 const root=new T.Group();root.name='survivor-'+stage+'-'+index;root.rotation.order='YXZ';
 const bone=(parent,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);g.userData.parts=[[],[]];return g};
 const torso=bone(root,0,0,0),head=bone(root,0,1.78,0),legs=[-1,1].map(s=>bone(root,s*.14,.8,0)),arms=[-1,1].map(s=>bone(root,s*.335,1.4,0)),bones=[torso,head,...legs,...arms];
 const put=(b,g,color,x=0,y=0,z=0,{rx=0,ry=0,rz=0,light=false}={})=>{const c=color.isColor?color:new T.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z));b.userData.parts[light?1:0].push(g)};
 const soft=(b,w,h,d,r,c,x,y,z,o)=>put(b,rounded(w,h,d,r),c,x,y,z,o),bit=(b,w,h,d,c,x,y,z,o)=>put(b,rounded(w,h,d,Math.min(w,h,d)*.3,2),c,x,y,z,o);
 const orb=(b,r,c,x,y,z,sx=1,sy=1,sz=1,o)=>{const g=new T.SphereGeometry(r,12,9);g.scale(sx,sy,sz);put(b,g,c,x,y,z,o)};
 const tube=(b,r1,r2,h,c,x,y,z,o)=>put(b,new T.CylinderGeometry(r1,r2,h,14),c,x,y,z,o),hoop=(b,r,t,c,x,y,z,o,arc=Math.PI*2)=>put(b,new T.TorusGeometry(r,t,7,20,arc),c,x,y,z,o);

 // Body: hips, chest and a visible shirt under whatever is worn on top.
 const long=has('coat')||has('happi')||has('fire');
 soft(torso,.46,.24,.29,.1,look.legs,0,.84,0);soft(torso,.53,.6,.32,.13,look.top,0,1.17,0);tube(torso,.075,.09,.16,look.skin,0,1.5,0);
 if(has('kimono')){soft(torso,.55,.62,.35,.12,look.legs,0,.62,0);bit(torso,.56,.2,.36,'#e6b757',0,.98,0);bit(torso,.24,.22,.12,'#d49a3c',0,1.0,.2);for(const s of [-1,1])bit(torso,.09,.42,.03,look.inner,s*.075,1.31,-.155,{rz:s*.42})}
 else if(!has('gakuran')&&!has('fire')){soft(torso,.2,.5,.04,.02,look.inner,0,1.19,-.15);for(const s of [-1,1])bit(torso,.05,.52,.05,shade(look.top,-.22),s*.115,1.18,-.158)}
 if(long){soft(torso,.55,.34,.35,.1,look.top,0,.8,.02);bit(torso,.12,.32,.04,look.legs,0,.78,-.16)}
 // Legs and shoes.
 legs.forEach((l,i)=>{if(!has('kimono'))soft(l,.2,.62,.22,.08,look.legs,0,-.33,0);else{tube(l,.06,.055,.3,WHITE,0,-.56,0)}soft(l,.2,.13,.34,.06,look.shoes,0,-.71,-.05);bit(l,.21,.04,.35,shade(look.shoes,-.45),0,-.775,-.05);if(!has('kimono')&&!has('fire'))bit(l,.205,.05,.225,shade(look.legs,-.25),0,-.6,0);if(i&&index===0)bit(l,.09,.09,.02,look.skin,0,-.36,-.108)});
 // Arms: sleeve, cuff, forearm and a hand with a thumb.
 arms.forEach((a,i)=>{const s=i?1:-1;orb(a,.105,look.sleeve,0,-.03,0);soft(a,.165,.42,.18,.075,look.sleeve,0,-.2,0);
  if(has('kimono')){soft(a,.17,.42,.34,.06,look.sleeve,0,-.36,.07);bit(a,.175,.04,.35,look.inner,0,-.56,.07)}else if(has('vest')||has('coat')){soft(a,.13,.26,.14,.06,look.skin,0,-.46,0);bit(a,.175,.05,.19,shade(look.sleeve,-.2),0,-.38,0)}else{soft(a,.15,.24,.165,.06,look.sleeve,0,-.44,0);bit(a,.16,.05,.175,has('fire')?'#e8e36a':shade(look.sleeve,-.25),0,-.54,0)}
  const fist=new T.Object3D();fist.position.set(0,-.63,0);a.add(fist);a.userData.fist=fist;orb(a,.075,has('fire')?'#3a3a40':look.skin,0,-.62,0,.9,1.15,1);orb(a,.03,has('fire')?'#3a3a40':look.skin,-s*.055,-.6,-.045,1,1.4,1)});

 // Face: a rounded head with real eyes, brows and a worried mouth.
 const hair=look.hair,dark=shade(hair,-.25),lightHair=shade(hair,.16);
 soft(head,.46,.47,.43,.19,look.skin,0,0,0);soft(head,.34,.14,.33,.07,look.skin,0,-.185,-.015);
 for(const s of [-1,1]){orb(head,.055,look.skin,s*.235,-.02,.01,.55,1,.8);orb(head,.05,WHITE,s*.1,-.012,-.199,.95,1.0,.34);orb(head,.04,look.eyes,s*.097,-.014,-.211,.88,1.12,.24);orb(head,.024,INK,s*.097,-.016,-.2185,.85,1.15,.2);orb(head,.011,'#ffffff',s*.097-.012,.008,-.2235,1,1,.4);bit(head,.105,.02,.02,INK,s*.102,.038,-.208,{rz:s*-.1});bit(head,.09,.018,.02,dark,s*.104,.088,-.208,{rz:s*-.2})}
 orb(head,.016,shade(look.skin,-.14),0,-.068,-.222,.8,.8,.6);bit(head,.06,.016,.012,'#a04b45',0,-.135,-.213);
 bit(head,.06,.02,.01,'#8c7568',-.16,-.15,-.19,{rz:.5});if(index===1)bit(head,.09,.035,.012,'#f0d9b5',.15,.15,-.21,{rz:.5}); // a night's worth of dirt, a plaster

 // Hair.
 const cap=(h=.27,y=.135)=>soft(head,.51,h,.49,.13,hair,0,y,.03),fringe=(list)=>{for(const [x,w,h,rz] of list)bit(head,w,h,.055,Math.abs(x)<.05?lightHair:hair,x,.185-h*.18,-.215,{rz,rx:.12})},sides=(len)=>{for(const s of [-1,1])soft(head,.075,len,.2,.035,hair,s*.235,.11-len/2,-.02)},back=(w,h,y,z=.2)=>soft(head,w,h,.12,.055,dark,0,y,z);
 if(look.style==='long'){cap();fringe([[-.16,.13,.17,.2],[-.04,.14,.15,.05],[.1,.16,.17,-.15],[.2,.08,.2,-.25]]);sides(.42);back(.46,.72,-.2);bit(head,.09,.035,.03,'#ffd34f',.2,.13,-.2,{rz:-.5})}
 else if(look.style==='short'){cap(.22,.16);fringe([[-.13,.17,.09,.12],[.04,.18,.1,-.05],[.18,.1,.1,-.2]]);sides(.15);back(.44,.24,.02)}
 else if(look.style==='messy'){cap(.27,.15);fringe([[-.19,.1,.17,.35],[-.08,.12,.2,.12],[.05,.12,.17,-.18],[.17,.11,.2,-.35]]);sides(.2);back(.45,.3,0);for(const [x,z,r] of [[-.12,.05,.5],[.08,.1,-.3],[.17,-.05,-.7]])put(head,new T.ConeGeometry(.07,.17,6),hair,x,.33,z,{rz:r})}
 else if(look.style==='bun'){cap();fringe([[-.12,.2,.13,.35],[.11,.22,.14,-.35]]);sides(.24);back(.42,.26,.02);orb(head,.14,hair,0,.24,.22);hoop(head,.085,.022,'#7fb9c4',0,.19,.165,{rx:-.6})}
 else if(look.style==='spiky'){cap(.24,.15);sides(.16);back(.43,.26,.02);for(const [x,y,z,rx,rz] of [[-.17,.3,-.08,-.5,.6],[-.06,.36,-.1,-.6,.15],[.08,.36,-.09,-.55,-.25],[.18,.29,-.05,-.4,-.75],[-.1,.36,.1,.3,.35],[.1,.36,.1,.35,-.35],[0,.3,.22,1,0]])put(head,new T.ConeGeometry(.085,.26,7),z<0?lightHair:hair,x,y,z,{rx,rz});fringe([[-.12,.1,.14,.4],[.02,.1,.17,-.15],[.14,.09,.13,-.4]])}
 else if(look.style==='elder'){for(const s of [-1,1])soft(head,.08,.2,.3,.04,hair,s*.225,.03,.05);back(.42,.22,.02);for(const s of [-1,1])bit(head,.11,.035,.03,hair,s*.108,.115,-.222,{rz:s*-.2})}
 else if(look.style==='pony'){cap();fringe([[-.15,.16,.15,.25],[0,.15,.13,0],[.15,.16,.16,-.25]]);sides(.3);back(.43,.26,.02);orb(head,.09,hair,0,.2,.29);soft(head,.15,.5,.13,.06,hair,0,-.05,.36,{rx:-.22});hoop(head,.06,.02,'#e6b757',0,.2,.24)}
 else if(look.style==='bob'){cap();fringe([[-.17,.12,.17,.08],[-.05,.14,.16,.02],[.09,.15,.16,-.04],[.2,.08,.18,-.1]]);for(const s of [-1,1])soft(head,.1,.36,.34,.05,hair,s*.235,-.03,.04);back(.48,.42,-.04)}

 // What each of them carries through the night.
 if(has('hood')){soft(torso,.44,.2,.2,.09,shade(look.top,-.12),0,1.47,.13);for(const s of [-1,1])bit(torso,.018,.2,.018,WHITE,s*.05,1.31,-.18);soft(torso,.32,.14,.05,.03,shade(look.top,-.12),0,1.0,-.155)}
 if(has('headphones')){hoop(torso,.15,.022,'#4a4658',0,1.5,-.02,{rx:1.45});for(const s of [-1,1]){tube(torso,.07,.07,.06,'#4fc6d8',s*.13,1.47,-.12,{rz:Math.PI/2,ry:.5})}}
 if(has('cap')){soft(head,.52,.17,.5,.085,look.top,0,.235,.02);soft(head,.34,.035,.22,.017,shade(look.top,-.25),0,.17,-.31,{rx:.14});bit(head,.14,.08,.02,WHITE,0,.24,-.238)}
 if(has('vest')){for(const s of [-1,1])bit(torso,.06,.56,.02,'#e8e36a',s*.185,1.17,-.17);bit(torso,.54,.05,.335,'#e8e36a',0,1.0,0)}
 if(has('deliverybag')){soft(torso,.56,.56,.36,.05,'#e07a35',0,1.22,.36);bit(torso,.5,.05,.02,WHITE,0,1.3,.55);bit(torso,.3,.16,.02,'#2f3844',0,1.14,.55);for(const s of [-1,1])bit(torso,.05,.44,.04,'#2f3844',s*.17,1.28,-.175)}
 if(has('parcel')){soft(arms[1],.26,.2,.24,.02,'#c39a68',-.06,-.66,-.13);bit(arms[1],.05,.205,.245,'#e9dcc0',-.06,-.66,-.13)}
 if(has('gakuran')){bit(torso,.3,.07,.25,look.top,0,1.46,0);bit(torso,.22,.02,.255,WHITE,0,1.5,0);for(let i=0;i<4;i++)orb(torso,.02,'#e6c25a',0,1.36-i*.13,-.168);bit(torso,.018,.56,.01,shade(look.top,-.4),.03,1.17,-.163)}
 if(has('satchel')){bit(torso,.05,.86,.03,'#7a4f34',0,1.17,-.17,{rz:.62});soft(torso,.12,.26,.36,.04,'#8a5a3a',-.33,.82,.04);bit(torso,.03,.12,.34,'#6d442c',-.39,.88,.04)}
 if(has('fire')){for(const [y,w] of [[1.0,.555],[.72,.57]])bit(torso,w,.055,.36,'#e8e36a',0,y,.01);bit(torso,.56,.05,.35,'#3a3a40',0,.93,.01);bit(torso,.035,.6,.02,'#3a3a40',0,1.15,-.17);bit(torso,.32,.1,.27,'#3a3a40',0,1.45,0);for(const l of legs)bit(l,.215,.05,.235,'#e8e36a',0,-.5,0);tube(torso,.05,.05,.24,'#c8422f',.24,1.2,-.2)}
 if(has('helmet')){soft(head,.54,.22,.52,.11,'#d8d8d2',0,.225,.02);tube(head,.33,.35,.03,'#c4c4bd',0,.13,.02);bit(head,.05,.05,.5,'#c8422f',0,.335,.02);bit(head,.13,.09,.03,'#e6b757',0,.23,-.25)}
 if(has('stubble'))soft(head,.32,.09,.34,.045,shade(look.skin,-.28),0,-.215,-.022);
 if(has('coat')){for(const s of [-1,1])bit(torso,.1,.24,.03,'#dfe6e6',s*.1,1.36,-.166,{rz:s*.3});bit(torso,.11,.12,.02,'#d5dcdc',.17,1.0,-.168);bit(torso,.02,.08,.02,'#4a7ad0',.15,1.23,-.172);bit(torso,.09,.06,.015,'#ffffff',-.16,1.24,-.17)}
 if(has('medbag')){bit(torso,.05,.9,.03,'#3d5a5c',0,1.16,-.18,{rz:-.62});soft(torso,.15,.28,.38,.05,'#3f8f7a',.36,.84,.02);bit(torso,.02,.15,.05,WHITE,.44,.85,.02);bit(torso,.02,.05,.15,WHITE,.44,.85,.02)}
 if(has('glasses')){for(const s of [-1,1])hoop(head,.066,.009,'#3b3f4d',s*.105,0,-.236);bit(head,.05,.012,.012,'#3b3f4d',0,.005,-.24)}
 if(has('jacket')){for(const s of [-1,1]){bit(torso,.09,.2,.035,'#3d3945',s*.12,1.38,-.168,{rz:s*.4});bit(torso,.012,.4,.02,'#c9ccd2',s*.092,1.12,-.178)}orb(torso,.022,'#e6b757',-.18,1.26,-.17);bit(torso,.54,.05,.33,'#4a3c30',0,.9,0)}
 if(has('guitar')){soft(torso,.36,.44,.13,.06,'#8a4a2a',.06,1.0,.27,{rz:.45});soft(torso,.27,.26,.125,.06,'#a35a30',-.08,1.28,.27,{rz:.45});bit(torso,.07,.62,.05,'#4d3021',-.27,1.67,.28,{rz:.45});bit(torso,.12,.18,.05,'#33241c',-.45,2.03,.28,{rz:.45});tube(torso,.055,.055,.02,INK,.02,1.1,.34,{rx:Math.PI/2});bit(torso,.045,.86,.03,'#c9a13f',.02,1.18,-.18,{rz:.6})}
 if(has('happi')){for(const s of [-1,1])bit(torso,.07,.86,.03,'#b5342c',s*.12,1.03,-.172,{rz:s*.05});bit(torso,.56,.09,.355,'#f4efe2',0,.95,.01);tube(torso,.13,.13,.015,'#f4efe2',0,1.22,.17,{rx:Math.PI/2});tube(torso,.075,.075,.02,'#b5342c',0,1.22,.172,{rx:Math.PI/2})}
 if(has('headband')){tube(head,.247,.247,.055,WHITE,0,.155,.005);orb(head,.04,WHITE,.2,.17,-.15);bit(head,.03,.1,.02,WHITE,.23,.23,-.15,{rz:-.5});bit(head,.03,.1,.02,WHITE,.26,.17,-.15,{rz:-1.3});orb(head,.12,look.skin,0,.17,.02,1.75,.75,1.6)}
 if(has('beard')){soft(head,.24,.13,.08,.04,look.hair,0,-.225,-.17);for(const s of [-1,1])bit(head,.1,.03,.03,look.hair,s*.05,-.1,-.226,{rz:s*-.25})}
 if(has('lantern')){bit(arms[1],.02,.02,.34,'#5a4030',0,-.63,-.17);tube(arms[1],.004,.004,.1,INK,0,-.68,-.33);orb(arms[1],.12,'#ff9a4a',0,-.86,-.33,1,1.3,1,{light:true});for(const y of [-.72,-1.0])tube(arms[1],.06,.06,.03,INK,0,y,-.33);for(const y of [-.79,-.86,-.93])hoop(arms[1],y===-.86?.121:.107,.005,'#d9702c',0,y,-.33,{rx:Math.PI/2})}
 if(has('apron')){soft(torso,.4,.62,.03,.015,look.inner,0,.7,-.185);bit(torso,.42,.03,.035,'#d9bf9c',0,.98,-.188)}
 if(has('hairpin')){orb(head,.045,'#e8553f',.2,.2,-.17);orb(head,.03,'#ffd34f',.2,.2,-.2);bit(head,.015,.12,.015,'#e6b757',.23,.12,-.17,{rz:.2})}
 if(has('cardigan')){for(let i=0;i<4;i++)orb(torso,.018,'#8a5a34',.115,1.34-i*.13,-.19);bit(torso,.54,.06,.33,shade(look.top,-.2),0,.9,0);bit(torso,.12,.05,.02,'#c8422f',0,1.42,-.17)}
 if(has('headset')){hoop(head,.262,.02,'#3a3f4d',0,.03,.02,{},Math.PI);for(const s of [-1,1])tube(head,.085,.085,.07,'#3a3f4d',s*.265,-.01,.02,{rz:Math.PI/2});bit(head,.018,.018,.22,'#3a3f4d',-.24,-.1,-.11,{rx:.25,ry:-.35});orb(head,.03,'#c8422f',-.17,-.135,-.22)}
 if(has('transmitter')){soft(torso,.34,.4,.16,.03,'#4a5a52',0,1.2,.24);bit(torso,.2,.1,.02,'#1d2622',-.03,1.29,.325);bit(torso,.05,.05,.02,'#ff6a4a',.11,1.29,.325,{light:true});tube(torso,.008,.012,.85,'#aab4b0',.14,1.8,.24,{rz:-.06});orb(torso,.022,'#ff6a4a',.165,2.23,.24,1,1,1,{light:true});for(const s of [-1,1])bit(torso,.045,.4,.03,'#38463f',s*.17,1.3,-.172)}

 for(const b of bones){b.userData.parts.forEach((parts,i)=>{if(!parts.length)return;const m=new T.Mesh(mergeGeometries(parts),i?glow:cloth);m.castShadow=!i;m.receiveShadow=!i;b.add(m);for(const g of parts)g.dispose()});delete b.userData.parts}
 root.scale.setScalar(look.scale);root.userData={legs,arms,head,torso,look,seed:stage*3+index};return root;
}

// Body language while waiting for help, and after it arrived. `towards` is where they look.
export function animateSurvivor(g,mode,time,towards=null){
 const {legs,arms,head,torso,seed=0}=g.userData;if(!torso)return;const t=time+seed*1.7;
 if(towards){const want=Math.atan2(-(towards.x-g.position.x),-(towards.z-g.position.z)),d=Math.atan2(Math.sin(want-g.rotation.y),Math.cos(want-g.rotation.y));g.rotation.y+=d*.12}
 if(mode==='flee'){head.rotation.set(-.08,Math.sin(t*5)*.35,0);torso.rotation.x=-.1;arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*.12);return}
 legs.forEach(l=>l.rotation.x=0);
 if(mode==='saved'){torso.rotation.x=0;head.rotation.set(.04+Math.sin(t*3)*.05,0,Math.sin(t*2.2)*.09);arms[0].rotation.set(2.75,0,-.25+Math.sin(t*8)*.32);arms[1].rotation.set(.5,0,-.25);return}
 // Hands clasped in front, shivering, looking from side to side.
 torso.rotation.x=-.06+Math.sin(t*1.8)*.015;head.rotation.set(-.05,Math.sin(t*.9)*.45,Math.sin(t*17)*.012);arms.forEach((a,i)=>a.rotation.set((i&&seed===6?.25:.62)+Math.sin(t*1.8)*.03+Math.sin(t*19+i)*.012,0,(i?-1:1)*(i&&seed===6?-.12:.5)));
}
