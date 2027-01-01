import {createModelKit} from './street-models.js';

// The arm attachments as they lie in the street, after the drawings of Rei's arm (rei-guns-rear-v1.webp):
// dark ribbed sleeve, pale armour plates, orange bands and lit orange windows. The muzzle points toward -z.
const SLEEVE='#3a3338',PLATE='#d6ccd1',SHADE='#a89ea6',ORANGE='#f5861f',GLOW='#ffae3d',GUN='#5d5960',BORE='#0e1013';
const metal={f:'metal'},paint={f:'paint'},X=-Math.PI/2;
export function createWeaponModel(id,accent,{moving=false}={}){
 const fixed=createModelKit(),loose=moving?createModelKit():fixed;let k=fixed;
 const tube=(r,length,c,x,y,z,o={},r2=r)=>k.tube(r,r2,length,c,x,y,z,{rx:X,n:20,...o}),hoop=(r,t,c,z,o,x=0,y=0)=>k.ring(r,t,c,x,y,z,o);
 // A lit window in a pale frame, set around the barrel at angle `a`.
 const pane=(a,r,z,w=.07,l=.1)=>{const x=Math.sin(a)*r,y=Math.cos(a)*r;k.box(w+.035,.03,l+.035,PLATE,x,y,z,{rz:-a,...paint}).box(w,.034,l,GLOW,x+Math.sin(a)*.004,y+Math.cos(a)*.004,z,{rz:-a,light:true})};
 const plate=(a,r,z,w,l,t=.045,tip=0)=>k.box(w,t,l,PLATE,Math.sin(a)*r,Math.cos(a)*r,z,{rz:-a,rx:0,...paint}).box(w*.55,t+.008,l*.16,ORANGE,Math.sin(a)*r,Math.cos(a)*r,z+l*.27+tip,{rz:-a,...paint});
 // Shared mount: the sleeve that locks onto Rei's arm.
 tube(.17,.42,SLEEVE,0,0,.3,{f:'rubber'},.2);for(let i=0;i<5;i++)hoop(.178+i*.006,.014,'#4a4248',.14+i*.075,{f:'rubber'});
 tube(.225,.1,PLATE,0,0,.47,paint);tube(.232,.045,ORANGE,0,0,.47,paint);tube(.15,.03,BORE,0,0,.52);hoop(.185,.02,accent,.525,{light:true});for(let i=0;i<4;i++)pane(i*Math.PI/2+.78,.205,.33,.06,.07);
 tube(.215,.09,PLATE,0,0,.06,paint);hoop(.215,.016,SHADE,.06,paint);
 if(id==='rifle'){
  tube(.19,.2,SLEEVE,0,0,-.08,paint);for(let i=0;i<6;i++)pane(i*Math.PI/3,.195,-.07,.07,.1);
  k=loose;for(let i=0;i<6;i++){const a=i*Math.PI/3+.52,x=Math.cos(a)*.115,y=Math.sin(a)*.115;tube(.042,.9,GUN,x,y,-.62,{n:12,...metal});tube(.05,.1,ORANGE,x,y,-1.05,{n:12,...paint});tube(.03,.012,BORE,x,y,-1.102,{n:12})}
  tube(.045,.84,BORE,0,0,-.6);for(const z of [-.3,-.66]){tube(.185,.07,PLATE,0,0,z,paint);hoop(.187,.014,SHADE,z,paint);for(let i=0;i<6;i++)k.box(.05,.02,.045,ORANGE,Math.sin(i*1.047)*.184,Math.cos(i*1.047)*.184,z,{rz:-i*1.047,...paint})}
  k=fixed;tube(.17,.3,SLEEVE,.3,-.1,.05,paint);tube(.178,.05,ORANGE,.3,-.1,.05,paint);hoop(.11,.014,accent,-.105,{light:true},.3,-.1);k.box(.16,.1,.16,GUN,.17,-.04,.02,metal);
 }else if(id==='shotgun'){
  tube(.13,.3,SLEEVE,0,.02,-.12,paint);tube(.085,1,GUN,0,.04,-.58,metal);tube(.1,.1,PLATE,0,.04,-1.02,paint);tube(.104,.03,ORANGE,0,.04,-1.02,paint);tube(.062,.012,BORE,0,.04,-1.082);
  k=loose;for(let i=0;i<7;i++)tube(.128,.042,i%2?'#c9641a':ORANGE,0,.03,-.3-i*.052,paint);k=fixed;tube(.055,.62,GUN,0,-.1,-.5,metal);tube(.062,.04,PLATE,0,-.1,-.82,paint);
  for(const s of [-1,1]){k.box(.05,.19,.74,PLATE,s*.17,.01,-.42,{rz:s*-.14,ry:s*.05,...paint}).box(.045,.1,.3,PLATE,s*.135,.03,-.86,{ry:s*.13,...paint});for(let i=0;i<4;i++)k.box(.056,.11,.028,ORANGE,s*.171,.01,-.56+i*.06,{rx:.35,rz:s*-.14,ry:s*.05,light:true})}
  for(let i=0;i<5;i++){const z=.12-i*.115;tube(.046,.13,'#6b3326',-.19,.2,z,{rx:0,n:14,f:'plastic'});k.tube(.05,.05,.04,GLOW,-.19,.285,z,{n:14,...metal}).tube(.018,.018,.01,'#7d4a16',-.19,.308,z,{n:10})}k.box(.12,.05,.6,SLEEVE,-.19,.13,-.1,paint);
 }else{
  k.box(.24,.24,.5,SLEEVE,0,0,-.16,paint).box(.2,.03,.22,BORE,0,.135,-.12).box(.15,.034,.17,GLOW,0,.138,-.12,{light:true});
  for(const s of [-1,1])k.box(.06,.3,.58,PLATE,s*.2,.07,-.1,{rz:s*.3,ry:s*-.06,...paint}).box(.19,.05,.42,PLATE,s*.11,.24,.02,{rz:s*-.5,...paint}).box(.066,.07,.18,ORANGE,s*.203,.05,-.05,{rz:s*.3,ry:s*-.06,light:true});
  tube(.12,.18,PLATE,0,.02,-.5,paint,.15);tube(.085,.52,SLEEVE,0,.02,-.8,paint,.1);for(let i=0;i<4;i++){const a=i*Math.PI/2;k.box(.04,.02,.34,GLOW,Math.sin(a)*.09,.02+Math.cos(a)*.09,-.78,{rz:-a,light:true})}
  for(let i=0;i<4;i++)hoop(.1-i*.004,.014,PLATE,-.6-i*.12,paint,0,.02);k=loose;tube(.05,.66,GUN,0,.02,-1.32,metal);tube(.066,.04,ORANGE,0,.02,-1.2,paint);
  tube(.085,.05,PLATE,0,.02,-1.58,paint);tube(.085,.04,PLATE,0,.02,-1.8,paint);tube(.05,.24,BORE,0,.02,-1.69);for(let i=0;i<6;i++){const a=i*Math.PI/3;k.box(.035,.022,.2,PLATE,Math.sin(a)*.075,.02+Math.cos(a)*.075,-1.69,{rz:-a,...paint})}
  hoop(.06,.012,accent,-1.825,{light:true},0,.02);k=fixed;for(let i=0;i<5;i++)tube(.03,.15,i%2?ORANGE:BRONZE,.14,-.1,-.42-i*.075,{rx:0,rz:.9,n:10,...metal});
 }
 const finish=g=>{for(const m of g.children){m.userData.ownMaterial=true;if(m.material.isMeshStandardMaterial){m.material.emissive.set('#ffffff');m.material.emissiveIntensity=.035}}return g};
 const g=finish(fixed.build('weapon-'+id));if(moving){const part=finish(loose.build('weapon-moving'));g.add(part);g.userData.moving=part}return g;
}
const BRONZE='#b9853c';
