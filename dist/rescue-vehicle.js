import {createModelKit} from './street-models.js';
// Armoured rescue vehicle, matching the grey body, orange trim and medical cross in the travel illustration.
export function createRescueVehicle(){
 const k=createModelKit().as('paint'),metal={f:'metal'},box=(w,h,d,color,x,y,z,light=false)=>k.box(w,h,d,color,x,y,z,{light});
 function wheel(x,z){
  const s=Math.sign(z),X=Math.PI/2;k.tube(.55,.55,.35,'#22272d',x,.55,z,{rx:X,n:28,f:'rubber'}).tube(.33,.33,.37,'#d58236',x,.55,z,{rx:X,n:22}).tube(.2,.2,.39,'#606870',x,.55,z,{rx:X,n:18,f:'metal'}).tube(.08,.08,.42,'#2b3238',x,.55,z,{rx:X,n:10});
  for(let i=0;i<18;i++){const a=i*Math.PI/9;k.box(.1,.05,.36,'#191d22',x+Math.cos(a)*.55,.55+Math.sin(a)*.55,z,{rz:a+X,f:'rubber'})}for(let i=0;i<6;i++){const a=i*Math.PI/3;k.tube(.025,.025,.02,'#c9d0d2',x+Math.cos(a)*.26,.55+Math.sin(a)*.26,z+s*.19,{rx:X,n:6,f:'metal'})}
  k.box(1.3,.08,.12,'#343b44',x,1.16,z+s*.04).box(.08,.3,.12,'#343b44',x-.66,1.03,z+s*.04,{rz:-.35}).box(.08,.3,.12,'#343b44',x+.66,1.03,z+s*.04,{rz:.35});
 }
 box(5.8,.75,1.9,'#545d63',0,.85,0);box(3.25,.95,1.75,'#777a78',-1.05,1.65,0);box(1.75,.8,1.68,'#686e72',1.55,1.55,0);box(1.3,.33,1.85,'#4b5156',2.3,1.15,0);
 for(const z of [-.96,.96]){box(5.5,.11,.04,'#e88b35',0,1.05,z);box(1.25,.62,.06,'#343e48',1.3,1.76,z);box(.09,.65,.075,'#bbc5c4',1.32,1.76,z);box(.86,.7,.06,'#d77b2e',-.95,1.65,z);box(.58,.15,.08,'#e8e8d9',-.95,1.65,z);box(.15,.51,.08,'#e8e8d9',-.95,1.65,z);box(1.08,.32,.1,'#d98029',-2.05,1.88,z);box(.16,.38,.12,'#353a40',-2.4,1.88,z);box(.16,.38,.12,'#353a40',-1.7,1.88,z);for(const x of [-1.8,1.8])wheel(x,z)}
 box(2.1,.14,1.8,'#343b44',-.8,2.23,0);k.tube(.68,.74,.18,'#414952',-.8,2.38,0,{n:28,...metal}).ring(.68,.035,'#6d7479',-.8,2.47,0,{rx:Math.PI/2,...metal}).tube(.5,.5,.03,'#20262c',-.8,2.47,0,{n:24});box(.65,.13,.32,'#ef9838',-2.2,2.35,0,true);for(const z of [-.58,.58]){box(.14,.28,.35,'#ffcb75',2.92,.99,z,true);k.ring(.19,.025,'#2b3238',2.99,.99,z,{ry:Math.PI/2,...metal})}box(.18,.36,1.8,'#313943',3.02,.7,0);box(.12,.65,1.65,'#30383e',-2.95,1.2,0);
 // Windscreen, grille, bull bar, winch, rails, mirrors, aerial, steps and the spare on the back.
 k.box(.06,.56,1.4,'#1b2a33',2.42,1.66,0,{rz:.16,f:'gloss'}).box(.08,.6,.07,'#545d63',2.43,1.66,0,{rz:.16});for(let i=-3;i<=3;i++)k.box(.05,.3,.05,'#20262c',2.96,1.12,i*.1);
 for(const z of [-.5,.5])k.bar([3.12,.55,z],[3.12,1.22,z],.045,'#8a9499',metal);k.bar([3.12,1.22,-.5],[3.12,1.22,.5],.045,'#8a9499',metal).bar([3.12,.92,-.78],[3.12,.92,.78],.04,'#8a9499',metal).tube(.1,.1,.4,'#59646a',3.12,.66,0,{rx:Math.PI/2,...metal});
 for(const s of [-1,1]){k.bar([-2.6,2.3,s*.82],[.5,2.3,s*.82],.03,'#8a9499',metal);for(const x of [-2.5,-1.5,-.4,.45])k.bar([x,2.12,s*.82],[x,2.3,s*.82],.022,'#8a9499',metal);k.bar([2.1,1.6,s*.84],[2.15,1.72,s*1.06],.02,'#2b3238').box(.06,.24,.17,'#2b3238',2.15,1.75,s*1.1).box(1.5,.07,.2,'#343b44',0,.52,s*1,metal);for(let i=0;i<7;i++)k.tube(.02,.02,.02,'#a9b1b4',-2.5+i*.45,1.27,s*.886,{rx:Math.PI/2,n:6,...metal})}
 k.bar([-2.7,2.1,.7],[-2.85,3.3,.72],.012,'#20262c').tube(.4,.4,.2,'#22272d',-3.06,1.35,-.3,{rz:Math.PI/2,n:22,f:'rubber'}).tube(.22,.22,.22,'#d58236',-3.06,1.35,-.3,{rz:Math.PI/2,n:16}).box(.16,.42,.28,'#b3402c',-3.03,1.35,.45);
 for(let n=0;n<6;n++)k.box(.3,.018,.08,'#505151',-2.2+n*.82,1.24,n%2?.48:-.48,{ry:.3});
 return k.build('rescue-vehicle',{ground:true})
}
