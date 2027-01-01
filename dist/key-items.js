import * as T from './vendor/three.module.js';
import {createModelKit} from './street-models.js';

// The fifteen things that open trucks and gates. Each has an outline of its own, about 1 high, and turns in the air,
// so both sides are finished. `a` is the colour shared with the lock it opens.
const BRASS='#c89a4b',IRON='#7f8a90',OLD='#6f5d4c',DARK='#262d34',IVORY='#e9dfc8',RED='#c23a2c';
const metal={f:'metal'},gloss={f:'gloss'},paint={f:'paint'};
const SIDES=[1,-1],turn=s=>s>0?0:Math.PI;
const both=(k,text,w,h,fg,bg,x,y,z,o={})=>{for(const s of SIDES)k.print(text,w,h,fg,bg,x,y,z*s,{...o,ry:turn(s)})};
function gearShape(r,teeth,hole,windows=0){
 const s=new T.Shape(),n=teeth*4;for(let i=0;i<n;i++){const a=(i+(i%4===1?.15:i%4===2?-.15:0))/n*Math.PI*2,q=i%4===1||i%4===2?r:r*.8;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q)}s.closePath();
 const cut=(x,y,q)=>{const p=new T.Path();p.absarc(x,y,q,0,Math.PI*2,true);s.holes.push(p)};cut(0,0,hole);for(let i=0;i<windows;i++){const a=i/windows*Math.PI*2;cut(Math.cos(a)*r*.5,Math.sin(a)*r*.5,r*.155)}return s;
}
// A key blade pointing down: shaft from `top` to `foot`, teeth on the right.
function blade(k,x,top,foot,color,teeth=[.1,.06,.12],t=.05){
 k.box(t*1.7,top-foot,t,color,x,(top+foot)/2,0,metal).box(t*.5,top-foot-.06,t*1.25,DARK,x-t*.2,(top+foot)/2+.02,0);
 teeth.forEach((w,i)=>k.box(w,.045,t*.9,color,x+t*.8+w/2,foot+.05+i*.085,0,metal));
}
function tag(k,text,x,y,color,fg='#17202a',rz=-.16){ // a hanging label; the writing stays upright
 k.ring(.05,.012,IRON,x,y+.2,0,metal).box(.22,.34,.045,color,x,y,0,{...paint,rz}).tube(.022,.022,.05,DARK,x+.02,y+.13,0,{rx:Math.PI/2,n:10});both(k,text,.16,.08*text.length,fg,color,x,y-.03,.0245,{vertical:true});
}
const FORMS={
 'ヒューズ'(k,a){
  k.tube(.165,.165,.5,IVORY,0,.5,0,{n:24,...gloss});
  for(const y of [.22,.78])k.tube(.195,.195,.15,BRASS,0,y,0,{n:24,...metal}).ring(.197,.014,'#e3bd72',0,y+.05,0,{rx:Math.PI/2,...metal}).ring(.197,.014,'#e3bd72',0,y-.05,0,{rx:Math.PI/2,...metal});
  for(const y of [.07,.93])k.box(.15,.2,.04,BRASS,0,y,0,metal).tube(.026,.026,.05,DARK,0,y+(y<.5?-.03:.03),0,{rx:Math.PI/2,n:12});
  for(const s of SIDES)k.box(.17,.3,.03,DARK,0,.5,s*.157).box(.12,.25,.012,a,0,.5,s*.175,{light:true}).bar([-.03,.39,s*.184],[.03,.5,s*.184],.008,'#fffbe0',{light:true}).bar([.03,.5,s*.184],[-.03,.61,s*.184],.008,'#fffbe0',{light:true});
 },
 '保守キー'(k,a){
  k.ring(.15,.034,IRON,-.08,.8,0,metal).ring(.085,.014,a,-.08,.8,0,paint).tube(.055,.045,.12,IRON,-.08,.6,0,metal).tube(.05,.05,.03,BRASS,-.08,.53,0,metal);blade(k,-.08,.56,.08,IRON,[.13,.07,.13]);
  k.ring(.09,.012,'#aab4b6',.08,.72,0,metal);tag(k,'保守',.2,.45,a);
 },
 'アクセスカード'(k,a){
  k.box(.56,.78,.04,'#f0ece0',0,.45,0,gloss).box(.565,.2,.045,a,0,.74,0,gloss);both(k,'入館証',.34,.113,'#17202a',a,0,.74,.0235);
  for(const s of SIDES){k.box(.2,.25,.012,'#8fa9b4',-.14*s,.46,s*.022).ball(.05,'#3a4650',-.14*s,.5,s*.028,{s:[1,1,.3]}).box(.14,.07,.012,'#3a4650',-.14*s,.38,s*.028);for(let i=0;i<4;i++)k.box(i%2?.14:.19,.022,.006,'#59666b',.12*s,.55-i*.055,s*.022);k.box(.1,.08,.01,BRASS,.14*s,.22,s*.022,metal);for(let i=0;i<9;i++)k.box(i%3?.008:.016,.07,.006,DARK,(-.22+i*.027)*s,.2,s*.022)}
  k.box(.16,.05,.06,DARK,0,.86,0).box(.09,.11,.05,IRON,0,.92,0,metal);for(const x of [-1,1])k.bar([x*.02,.97,0],[x*.17,1.15,-.03],.016,a).bar([x*.17,1.15,-.03],[x*.1,1.3,-.06],.016,a);
 },
 'カードキー'(k,a){
  k.box(.66,.42,.03,'#b8c2c8',.05,.66,-.045,{...gloss,rz:.3}).box(.66,.07,.034,DARK,.03,.73,-.045,{rz:.3});
  k.box(.7,.45,.035,'#1e2f55',-.02,.4,.02,gloss).box(.705,.06,.04,a,-.02,.25,.02,gloss);both(k,'客室',.2,.1,'#f0ece0','#1e2f55',.14,.5,.0385);
  for(const s of SIDES){const z=.02+s*.02;k.box(.13,.1,.008,BRASS,-.22,.45,z,metal).box(.13,.008,.01,'#7d5f2c',-.22,.45,z).box(.008,.1,.01,'#7d5f2c',-.22,.45,z);for(let i=0;i<3;i++)k.ring(.03+i*.03,.006,a,.16,.38,z,{light:true})}
 },
 '制御回路'(k,a){
  k.box(.8,.6,.04,'#23663f',0,.5,0,gloss);
  for(let i=0;i<9;i++)k.box(.045,.09,.046,BRASS,-.28+i*.07,.19,0,metal);
  for(const s of SIDES){const z=s*.045;k.box(.27,.27,.05,'#1c2126',-.1*s,.55,z).box(.17,.17,.02,IRON,-.1*s,.55,s*.075,metal);for(let i=0;i<5;i++)k.box(.33,.018,.014,'#cfd6d6',-.1*s,.45+i*.05,s*.027,metal);
   for(let i=0;i<3;i++)k.tube(.042,.042,.11,i%2?'#33507c':'#40474d',(.2+(i%2)*.1)*s,.68-i*.1,s*.07,{rx:Math.PI/2,n:14,...gloss}).tube(.036,.036,.006,'#c9d0d2',(.2+(i%2)*.1)*s,.68-i*.1,s*.127,{rx:Math.PI/2,n:14,...metal});
   for(let i=0;i<4;i++)k.box(.01,.16+i*.03,.006,'#79c98c',(-.3+i*.05)*s,.31,s*.022).box(.16,.01,.006,'#79c98c',(.2+i*.01)*s,.33+i*.03,s*.022);
   for(let i=0;i<3;i++)k.box(.04,.04,.03,a,(.17+i*.07)*s,.28,s*.03,{light:true})}
  for(const x of [-.36,.36])for(const y of [.24,.76])k.tube(.026,.026,.05,BRASS,x,y,0,{rx:Math.PI/2,n:12,...metal});
 },
 '認証キー'(k,a){
  k.box(.38,.46,.13,'#2b3038',0,.6,0,paint).box(.32,.4,.15,'#3b424c',0,.6,0,paint).tube(.19,.19,.13,'#2b3038',0,.83,0,{rx:Math.PI/2,n:22,...paint}).tube(.06,.06,.14,DARK,0,.89,0,{rx:Math.PI/2,n:16}).ring(.1,.016,IRON,0,.97,0,{ry:Math.PI/2,...metal});
  for(const s of SIDES){k.tube(.125,.125,.02,DARK,0,.6,s*.08,{rx:Math.PI/2,n:22}).ring(.115,.014,a,0,.6,s*.09,{light:true});for(let i=1;i<4;i++)k.ring(.022*i,.005,a,0,.6,s*.092,{light:true})}
  k.box(.3,.07,.1,'#14181d',0,.36,0).box(.22,.28,.07,'#b9c2c6',0,.2,0,metal).box(.15,.24,.074,'#1b2024',0,.19,0);for(const x of [-.05,.05])for(const s of SIDES)k.box(.045,.05,.006,DARK,x,.25,s*.037);
 },
 '歯車'(k,a){
  const gear=(r,teeth,depth,color,x,y,z,w)=>k.extrude(gearShape(r,teeth,r*.16,w),depth,color,x,y,z,metal).tube(r*.27,r*.27,depth+.07,color,x,y,z,{rx:Math.PI/2,n:18,...metal}).tube(r*.15,r*.15,depth+.075,DARK,x,y,z,{rx:Math.PI/2,n:14}).ring(r*.7,.014,'#efd09a',x,y,z+depth/2,metal).ring(r*.7,.014,'#efd09a',x,y,z-depth/2,metal);
  gear(.4,14,.13,BRASS,-.05,.5,0,5);gear(.21,9,.1,IRON,.33,.86,-.01,0);k.tube(.05,.05,.24,a,-.05,.5,0,{rx:Math.PI/2,n:12,...paint});
 },
 '操作ハンドル'(k,a){
  k.ring(.36,.045,a,0,.5,0,paint);for(let i=0;i<5;i++){const t=i/5*Math.PI*2+.3;k.bar([Math.cos(t)*.07,.5+Math.sin(t)*.07,.03],[Math.cos(t)*.35,.5+Math.sin(t)*.35,0],.026,a,paint)}
  for(let i=0;i<10;i++){const t=i/10*Math.PI*2;k.ball(.055,a,Math.cos(t)*.36,.5+Math.sin(t)*.36,0,paint)}
  k.tube(.1,.1,.14,IRON,0,.5,.03,{rx:Math.PI/2,n:18,...metal}).tube(.055,.055,.05,DARK,0,.5,.11,{rx:Math.PI/2,n:6}).tube(.04,.05,.2,IRON,0,.5,-.1,{rx:Math.PI/2,...metal}).tube(.022,.022,.1,IRON,.25,.76,.07,{rx:Math.PI/2,...metal}).tube(.05,.04,.2,'#6b3f27',.25,.76,.2,{rx:Math.PI/2,n:14,f:'wood'}).ball(.05,'#6b3f27',.25,.76,.3,{f:'wood'});
 },
 '封印の鍵'(k,a){
  for(const [x,y] of [[-.13,.86],[.13,.86],[0,1.05]])k.ring(.105,.033,OLD,x,y,0,metal);k.ball(.07,OLD,0,.9,0,metal).ball(.035,a,0,.9,.05,{light:true}).ball(.035,a,0,.9,-.05,{light:true});
  k.tube(.045,.045,.72,OLD,0,.45,0,{n:12,...metal});for(const y of [.76,.7,.3,.08])k.tube(.072,.072,.035,'#8b765f',0,y,0,{n:14,...metal});
  k.box(.25,.07,.06,OLD,.15,.25,0,metal).box(.25,.07,.06,OLD,.15,.11,0,metal).box(.07,.2,.06,OLD,.07,.18,0,metal).box(.055,.1,.06,OLD,.25,.2,0,metal);
  k.box(.2,.32,.1,'#efe4c8',0,.51,0);both(k,'封印',.14,.28,'#b3281f','#efe4c8',0,.51,.052,{vertical:true});for(const y of [.63,.39])k.box(.215,.02,.115,a,0,y,0);
 },
 'バスの鍵'(k,a){
  k.box(.3,.27,.1,'#20262c',-.12,.84,0,{f:'plastic'}).tube(.15,.15,.1,'#20262c',-.12,.96,0,{rx:Math.PI/2,n:20,f:'plastic'}).tube(.045,.045,.11,IRON,-.12,1.01,0,{rx:Math.PI/2,n:14,...metal});for(const s of SIDES)k.tube(.075,.075,.012,a,-.12,.86,s*.053,{rx:Math.PI/2,n:18,...paint});
  k.tube(.06,.07,.06,IRON,-.12,.69,0,metal).box(.1,.55,.045,'#b9c2c6',-.12,.4,0,metal).box(.028,.5,.05,IRON,-.12,.42,0,metal);for(let i=0;i<5;i++)k.box(.03+(i%3)*.018,.05,.04,'#b9c2c6',-.07+(i%3)*.009,.2+i*.085,0,metal);
  k.ring(.07,.011,IRON,.03,.99,0,metal).box(.42,.25,.07,a,.24,.62,0,paint).box(.43,.045,.074,'#f0ece0',.24,.58,0,paint).bar([.06,.94,0],[.2,.75,0],.01,IRON,metal);
  for(const s of SIDES){for(let i=0;i<4;i++)k.box(.075,.075,.008,'#1b2a33',.1+i*.093,.675,s*.036,gloss);for(const x of [.12,.36])k.tube(.045,.045,.02,DARK,x,.5,s*.032,{rx:Math.PI/2,n:14})}
 },
 '駅務室の鍵'(k,a){
  k.box(.28,.74,.075,'#b98a55',.15,.44,0,{f:'wood'}).box(.285,.05,.08,a,.15,.76,0,paint);both(k,'駅務室',.2,.6,'#2a1d14','#b98a55',.15,.42,.0385,{vertical:true});
  k.ring(.1,.014,IRON,0,.93,0,metal).ring(.1,.03,BRASS,-.2,.76,0,metal).tube(.035,.035,.05,BRASS,-.2,.64,0,metal);blade(k,-.2,.63,.16,BRASS,[.1,.06,.1],.042);
 },
 '非常レバー'(k,a){
  k.box(.66,.15,.36,DARK,0,.08,0,paint).box(.56,.36,.27,'#e0b336',0,.32,0,paint);for(const s of SIDES){for(let i=-2;i<=2;i++)k.box(.055,.11,.01,DARK,i*.12,.19,s*.135,{rz:-.5});both(k,'非常',.34,.17,'#b3281f','#e0b336',0,.36,.1365)}
  k.box(.12,.05,.25,DARK,0,.51,0).tube(.075,.075,.19,IRON,0,.55,0,{rx:Math.PI/2,n:16,...metal});for(const z of [-.06,.06])k.bar([0,.55,z],[.25,1.02,z],.02,IRON,metal);k.bar([.25,1.02,-.16],[.25,1.02,.16],.055,RED,gloss).ball(.055,RED,.25,1.02,-.16,gloss).ball(.055,RED,.25,1.02,.16,gloss);
  for(const x of [-.24,.24])k.tube(.03,.03,.04,a,x,.52,0,{light:true});
 },
 '燃料バルブ'(k,a){
  k.tube(.13,.13,.72,'#8d6a48',0,.32,0,{rz:Math.PI/2,n:20,...metal});for(const x of [-.36,.36]){k.tube(.22,.22,.06,IRON,x,.32,0,{rz:Math.PI/2,n:22,...metal}).tube(.1,.1,.065,'#101418',x,.32,0,{rz:Math.PI/2,n:18});for(let i=0;i<6;i++){const t=i*Math.PI/3;k.tube(.024,.024,.09,BRASS,x,.32+Math.sin(t)*.17,Math.cos(t)*.17,{rz:Math.PI/2,n:6,...metal})}}
  k.ball(.19,'#8d6a48',0,.33,0,metal).tube(.085,.12,.22,'#8d6a48',0,.52,0,metal).tube(.12,.12,.05,BRASS,0,.64,0,{n:6,...metal}).tube(.035,.035,.22,IRON,0,.75,0,metal);
  k.ring(.27,.04,RED,0,.86,0,{rx:Math.PI/2,...gloss});for(let i=0;i<4;i++){const t=i*Math.PI/2+.4;k.bar([0,.86,0],[Math.cos(t)*.26,.86,Math.sin(t)*.26],.024,RED,gloss)}k.ball(.055,a,0,.89,0,{light:true});
  for(const s of SIDES)k.tube(.1,.1,.03,'#f0ece0',0,.33,s*.185,{rx:Math.PI/2,n:20}).ring(.1,.014,DARK,0,.33,s*.2).bar([0,.31,s*.205],[.05,.38,s*.205],.008,RED);
 },
 '工場の鍵'(k,a){
  k.extrude(gearShape(.22,10,.1),.09,IRON,-.12,.84,0,metal).ring(.14,.014,a,-.12,.84,.047,paint).ring(.14,.014,a,-.12,.84,-.047,paint).tube(.065,.065,.06,IRON,-.12,.61,0,{n:6,...metal});blade(k,-.12,.6,.06,IRON,[.16,.16,.08,.16],.062);
  k.ring(.09,.012,'#aab4b6',.05,.74,0,metal);tag(k,'工場',.22,.46,a);
 },
 '水門の鍵'(k,a){
  k.tube(.055,.055,.68,IRON,0,1,0,{rz:Math.PI/2,n:16,...metal});for(const x of [-.27,.27])k.tube(.07,.07,.2,a,x,1,0,{rz:Math.PI/2,n:16,f:'rubber'});
  k.ball(.085,IRON,0,1,0,metal).tube(.05,.05,.72,IRON,0,.64,0,{n:14,...metal}).tube(.075,.075,.05,BRASS,0,.84,0,metal).tube(.075,.075,.05,BRASS,0,.36,0,metal).box(.2,.24,.2,IRON,0,.19,0,metal).box(.11,.02,.11,DARK,0,.065,0);for(const s of SIDES)k.tube(.03,.03,.02,DARK,0,.2,s*.1,{rx:Math.PI/2,n:6});
  tag(k,'水門',.2,.57,'#2f6fa8','#ffffff');k.bar([.02,.82,0],[.2,.78,0],.01,IRON,metal);
 }
};
export const KEY_ITEMS=Object.keys(FORMS);
export function createKeyItem(name,accent){
 const k=createModelKit();(FORMS[name]||FORMS['ヒューズ'])(k,accent);const g=k.build('key-item');g.userData.item=name;
 const lit=g.children.find(m=>m.material.isMeshStandardMaterial);if(lit){lit.material.emissive.set('#ffffff');lit.material.emissiveIntensity=.03}return g;
}
// The stand it floats above: a hazard-striped bollard foot with a lit rim in the lock's colour, .64 high.
export function createItemStand(accent){
 const k=createModelKit();k.tube(.5,.54,.12,'#8f9597',0,.06,0,{n:24,f:'stone'}).tube(.36,.44,.36,'#2b333a',0,.3,0,{n:24,f:'paint'}).tube(.47,.4,.1,'#56636b',0,.53,0,{n:24,f:'metal'});
 for(let i=0;i<12;i++){const a=i*Math.PI/6;k.box(.1,.2,.02,'#e0b336',Math.sin(a)*.408,.3,Math.cos(a)*.408,{ry:a,rx:-.21,rz:.5})}
 k.ring(.43,.025,accent,0,.59,0,{rx:Math.PI/2,light:true}).tube(.33,.33,.03,'#151a20',0,.59,0,{n:24}).tube(.14,.14,.02,accent,0,.61,0,{n:20,light:true});return k.build('key-item-stand',{ground:true});
}
