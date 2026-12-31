// Render resolution: a slider for slower machines, plus one hint when play is choppy.
const STORAGE_KEY='adachi-display-v1',MIN=.5,SPAN=6,SLOW_FPS=40;
const clamp=v=>Math.max(MIN,Math.min(1,v));
function defaultStorage(){try{return globalThis.localStorage??null}catch{return null}}

export function createDisplay(renderer,$,{storage=defaultStorage(),ratio=()=>globalThis.devicePixelRatio||1,onSlow=()=>{}}={}){
 let resolution=1,time=0,frames=0,hinted=false;
 try{const saved=JSON.parse(storage?.getItem(STORAGE_KEY)||'null');if(Number.isFinite(saved?.resolution))resolution=clamp(saved.resolution)}catch{}
 const apply=()=>renderer.setPixelRatio?.(Math.min(ratio(),2)*resolution);
 const show=()=>{$('resolution').value=resolution;$('resolutionValue').textContent=Math.round(resolution*100)+'%'};
 $('resolution').oninput=()=>{const v=Number($('resolution').value);resolution=clamp(Number.isFinite(v)?v:1);try{storage?.setItem(STORAGE_KEY,JSON.stringify({resolution}))}catch{}apply();show()};
 apply();show();
 return{
  get resolution(){return resolution},apply,
  // Real seconds since the last frame, counted only while playing.
  watch(seconds,playing){
   if(hinted||!playing||seconds>.5){time=0;frames=0;return}
   time+=seconds;frames++;if(time<SPAN)return;
   if(frames/time<SLOW_FPS&&resolution>MIN+.01){hinted=true;onSlow()}time=0;frames=0;
  }
 };
}
