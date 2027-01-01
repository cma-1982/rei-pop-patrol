import * as T from './vendor/three.module.js';
import {createModelKit,streetModel} from './street-models.js';
// Things enemies ride or carry. Floor at y=0, facing -z; each part is one mesh so that it can fly off whole.
export const MID_BOSSES=[{type:'warden',name:'GATE WARDEN / 門番'},{type:'ringleader',name:'DEADLINE RIDER / 配達頭'},{type:'warden',name:'GATE WARDEN / 門番'},{type:'ringleader',name:'DEADLINE RIDER / 配達頭'},{type:'warden',name:'GATE WARDEN / 門番'}];
const own=g=>{g.traverse(m=>{if(m.isMesh){m.userData.ownMaterial=true;m.castShadow=true}});return g};
let bike=null;
export function bicycle(cargo=false){
 if(!bike)bike=streetModel('bike');
 const g=new T.Group();g.name='ridden-bike';for(const part of bike.children){const m=new T.Mesh(part.geometry.clone(),part.material.clone());m.rotation.y=Math.PI/2;g.add(m)}
 if(cargo){const k=createModelKit();k.box(.86,.74,.7,'#c8442f',0,1.02,.92).box(.9,.07,.74,'#7d2a20',0,1.41,.92).box(.9,.1,.72,'#f2ead2',0,1.06,.92).box(.3,.1,.04,'#ffe08a',0,1.3,1.29,{light:true}).print('至急',.42,.22,'#c8442f','#f2ead2',0,1.06,1.285);
  for(const s of [-1,1])k.bar([s*.3,.66,.62],[s*.1,.36,.5],.025,'#6d7c86').box(.05,.05,.3,'#ffd05a',s*.46,1.2,.92,{light:true});for(const [x,y,c] of [[-.2,1.58,'#b98a55'],[.22,1.54,'#a5784a']])k.box(.36,.28,.4,c,x,y,.9).box(.37,.05,.41,'#e6d9b8',x,y,.9);g.add(...k.build('cargo').children)}
 return own(g);
}
// A steel gate leaf torn off its rail: 1.05 wide, 1.45 high, held before the body.
export function gateShield(){
 const k=createModelKit();k.box(1.02,1.42,.07,'#59656e',0,0,0).box(1.08,.1,.12,'#323c44',0,.7,0).box(1.08,.1,.12,'#323c44',0,-.7,0);
 for(const s of [-1,1])k.box(.1,1.46,.12,'#323c44',s*.5,0,0);for(let x=-.36;x<.4;x+=.18)k.box(.07,1.28,.03,'#6d7a83',x,0,-.045);
 for(let i=-3;i<=3;i++)k.box(.1,.2,.02,i%2?'#e3b93a':'#22272b',i*.135,-.46,-.066,{rz:-.5});k.print('関係者以外立入禁止',.78,.1,'#ffffff','#b8342c',0,.42,-.072,{ry:Math.PI});
 for(const [x,y,a] of [[.2,.12,.6],[-.24,-.14,-.4]])k.box(.34,.05,.03,'#7a4a35',x,y,-.066,{rz:a});for(const y of [-.2,.2])k.box(.34,.06,.08,'#22272b',0,y,.08);return own(k.build('gate-shield'));
}
// The bulldozer that the Machida boss drives: body, blade and two tracks.
export function bulldozer(){
 const root=new T.Group();root.name='bulldozer';const yellow='#dda42e',dark='#2b2e31',worn='#a87a24';
 {const k=createModelKit();k.box(1.12,.5,1.55,yellow,0,.72,.2).box(.9,.46,.85,'#e7b23c',0,1.12,-.42).box(.94,.06,.9,worn,0,1.37,-.42).box(.7,.34,.05,dark,0,1.1,-.86);for(let i=-2;i<=2;i++)k.box(.05,.3,.03,'#6d7479',i*.12,1.1,-.89);
  for(const s of [-1,1])k.box(.17,.13,.05,'#fff0b8',s*.32,1.32,-.87,{light:true}).box(.16,.16,1.3,worn,s*.5,.98,.25).bar([s*.48,.95,.9],[s*.48,2.5,.95],.04,dark);k.bar([-.48,2.5,.95],[.48,2.5,.95],.04,dark).tube(.1,.12,.16,'#ff8a2a',.3,2.6,.95,{light:true}).tube(.1,.12,.16,'#ff8a2a',-.3,2.6,.95,{light:true});
  k.tube(.06,.07,.62,'#4a4f53',.28,1.66,-.5).tube(.08,.08,.08,dark,.28,1.98,-.5).box(.82,.66,.13,dark,0,1.3,.9).box(.7,.12,.6,dark,0,1,.55);for(let i=-3;i<=3;i++)k.box(.1,.18,.02,i%2?dark:'#f0c04a',i*.15,.58,.985,{rz:.5});
  k.print('再開発',.5,.17,'#22272b','#e7b23c',0,.78,.983).box(.5,.04,.5,'#4d3a2c',.1,1.42,-.3,{ry:.4});root.add(k.build('dozer-body'))}
 {const k=createModelKit();k.box(2.15,.66,.1,'#9aa3a8',0,.52,-1.34,{rx:-.1}).box(2.15,.2,.12,'#7c868c',0,.17,-1.42,{rx:.45}).box(2.15,.16,.12,'#b9c1c4',0,.9,-1.28,{rx:-.5});for(const s of [-1,1])k.box(.09,.9,.34,'#6d767b',s*1.08,.5,-1.3).box(.12,.14,1.05,worn,s*.84,.42,-.82);
  for(let i=-5;i<=5;i++)k.box(.1,.13,.03,i%2?dark:'#e3b93a',i*.19,.84,-1.37,{rz:-.5,rx:-.1});for(const [x,y,w] of [[-.5,.4,.5],[.35,.6,.4],[.7,.32,.35]])k.box(w,.05,.03,'#8a5a3a',x,y,-1.405,{rz:x});k.ball(.2,'#6b5a48',-.3,.14,-1.55,{s:[1.5,.6,.8]}).ball(.16,'#5b5d60',.45,.12,-1.55,{s:[1.3,.7,.8]});root.add(k.build('dozer-blade'))}
 for(const s of [-1,1]){const k=createModelKit();k.box(.34,.4,1.7,dark,s*.72,.32,.08).box(.3,.6,1.35,'#1c1f22',s*.72,.32,.08);for(const z of [-.72,.88])k.tube(.27,.27,.35,worn,s*.72,.33,z,{rz:Math.PI/2,n:12});for(const z of [-.3,.08,.46])k.tube(.14,.14,.37,worn,s*.72,.2,z,{rz:Math.PI/2,n:10});for(let i=0;i<9;i++)for(const y of [.03,.64])k.box(.38,.05,.09,'#5a6064',s*.72,y,-.66+i*.185);root.add(k.build(s<0?'dozer-track-left':'dozer-track-right'))}
 return own(root);
}
