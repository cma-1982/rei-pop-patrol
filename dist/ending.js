import {SHEET,FRAMES,CAST} from './pixel-survivors.js';
// The final scene follows how many of the fifteen survivors were rescued, and shows exactly those people.
export const ENDINGS=[
 {id:'all',rescued:15,title:'全員で迎える朝',text:()=>'15人全員を救助。足立レイはひとりずつ無事を確かめて、朝日の中でVサインをした。'},
 {id:'lights',rescued:10,title:'灯りの戻る街',text:n=>`${n}人が避難所に着き、街に灯りが戻り始めた。間に合わなかった声も、足立レイは記録に残した。`},
 {id:'promise',rescued:5,title:'夜明けの約束',text:n=>`${n}人が夜明けにたどり着いた。「次は、もっと早く行きます」。足立レイは静かに機体を整えた。`},
 {id:'ember',rescued:1,title:'小さな灯り',text:n=>`助けられたのは${n}人。それでも、その灯りは消えなかった。足立レイは、もう一度街へ歩き出す。`},
 {id:'alone',rescued:0,title:'ひとりの夜明け',text:()=>'大型の敵は倒れ、夜は明けた。けれど、隣に立つ人はいない。足立レイは、まだ残る声を探しに行く。'}
];
const MAX=15;

export function endingFor(count){
 const n=Math.max(0,Math.min(MAX,Math.floor(Number(count)||0))),index=ENDINGS.findIndex(e=>n>=e.rescued),e=ENDINGS[index],better=ENDINGS[index-1];
 return{id:e.id,title:e.title,text:e.text(n),rescued:n,hint:better?`あと${better.rescued-n}人救助すると、別の結末になります。`:''};
}

const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
// Two rows either side of Rei, in the order of PEOPLE: the back row is drawn first.
const PLACES=[[144,126],[256,126],[108,126],[14,112],[50,112],[86,112],[292,126],[314,112],[278,112],[72,126],[36,126],[386,112],[350,112],[364,126],[328,126]];
const SHIRTS=['#e4c393','#88a8af','#c7909a'],HAIR=['#63544c','#3b3f4d','#8a6248'];

export function createEndingScene(canvas){
 const S=2,W=400,H=134;canvas.width=W*S;canvas.height=H*S;const c=canvas.getContext('2d');
 const load=(file,done)=>{if(typeof Image==='undefined')return null;const image=new Image();image.onload=()=>done();image.src=new URL(file,import.meta.url).href;return image},ready=i=>i?.complete&&i.naturalWidth;
 let shown=null,saved=[],rei=null,people=null;
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x*S),Math.round(y*S),Math.round(w*S),Math.round(h*S))};
 function survivor(x,y,i){
  // One dot of the sheet is one dot of this picture, so that the people look as they did in the streets.
  if(ready(people?.[i])){const [w,h]=SHEET.cell,frame=i%3===1?FRAMES.smile:FRAMES.thanks[i%2];rect(x-15,y-1,30,2.5,'#00000038');c.drawImage(people[i],frame%SHEET.cols*w,Math.floor(frame/SHEET.cols)*h,w,h,Math.round(x*S-w/2),Math.round(y*S-SHEET.feet),w,h);return}
  const shirt=SHIRTS[i%3],skin=i%3===1?'#e8c7a8':'#ffe2bd',wave=i%2===0;
  rect(x-6,y,12,1.5,'#00000040');rect(x-3.5,y-9,3,9,'#536577');rect(x+.5,y-9,3,9,'#536577');rect(x-4.5,y-19,9,11,shirt);
  rect(x-4,y-28,8,8,skin);rect(x-4.5,y-29.5,9,3.5,HAIR[i%3]);rect(x-2.5,y-25,1.3,1.8,'#334151');rect(x+1.2,y-25,1.3,1.8,'#334151');
  rect(x+(wave?-6.5:4.5),y-18,2,9,shirt);rect(x+(wave?4.5:-6.5),y-27,2,10,shirt);rect(x+(wave?4.5:-6.5),y-29,2,2.5,skin);
 }
 // An unfilled place keeps a small light instead of a figure.
 function candle(x,y){rect(x-5,y-7,10,8,'#ffb66a1c');rect(x-1,y-4,2,4,'#d8d2c4');rect(x-.7,y-6.5,1.4,2.5,'#ffc46b')}
 function draw(){
  const n=shown;if(n===null)return;const light=n/MAX;c.imageSmoothingEnabled=false;
  for(let i=0;i<22;i++){const t=i/21;rect(0,i*4,W,4,mix(mix('#141a33','#3f6ea6',light),mix('#5b3d55','#ffc98a',light),t*t))}
  if(light<.7)for(let i=0;i<34;i++)rect((i*53)%W,3+(i*17)%38,1,1,mix('#8e98b4','#3f6ea6',light));
  const sun=78-light*32;for(const [r,a] of [[26,'18'],[19,'30'],[13,'ff']])for(let y=-r;y<=r;y++){const w=Math.sqrt(r*r-y*y);if(sun+y<84)rect(W/2-w,sun+y,w*2,1,(a==='ff'?mix('#d98a6a','#fff0c4',light):'#ffdf9e')+(a==='ff'?'':a))}
  let window=0;for(let i=0;i<21;i++){const h=20+(i*37)%31,x=i*20-8;rect(x,84-h,18,h+4,mix('#1a2036','#4d5a7c',light));for(let k=0;k<4;k++){const lit=(window++*7)%MAX<n;rect(x+4+(k%2)*7,84-h+5+(k>>1)*8,3,4,lit?'#ffd58a':mix('#232b45','#3f4b6b',light))}}
  rect(0,84,W,H-84,mix('#2a3047','#7b7486',light));rect(0,84,W,2,mix('#454d68','#d9b39a',light));for(let i=0;i<13;i++)rect(i*32-6,116,18,2,mix('#3a4159','#948b9a',light));
  PLACES.map(([x,y],i)=>({x,y,i})).sort((a,b)=>a.y-b.y||a.x-b.x).forEach(({x,y,i})=>saved[i]?survivor(x,y,i):candle(x,y));
  if(ready(rei))c.drawImage(rei,0,0,rei.naturalWidth/4,rei.naturalHeight/4,(W/2-34)*S,(H-68)*S,68*S,68*S);
 }
 rei=load('./rei-bust-actions.webp',draw);people=CAST.map(who=>load('./survivor-'+who+'.png',draw));
 // Without a list of who was saved (or with one that disagrees with the count), the first `count` people stand there.
 return{show(count,who=null){shown=endingFor(count).rescued;saved=who&&who.filter(Boolean).length===shown?who:PLACES.map((p,i)=>i<shown);draw()}};
}
