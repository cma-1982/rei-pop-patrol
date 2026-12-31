// Player-adjustable look controls, kept in this browser.
export const CONTROL_LIMITS={
 sensitivity:{min:.2,max:3,step:.05,value:1},
 fov:{min:60,max:90,step:1,value:72}
};
const STORAGE_KEY='adachi-controls-v1',YAW_RATE=.0024,PITCH_RATE=.0021;
const radians=degrees=>degrees*Math.PI/180;

function defaultStorage(){try{return globalThis.localStorage??null}catch{return null}}
// Anything missing, damaged or out of range falls back to a playable value.
function clean(key,value){
 const {min,max,step,value:fallback}=CONTROL_LIMITS[key];
 if(typeof value!=='number'||!Number.isFinite(value))return fallback;
 return Number((Math.round(Math.min(max,Math.max(min,value))/step)*step).toFixed(2));
}

export function createControls(storage=defaultStorage()){
 let sensitivity=CONTROL_LIMITS.sensitivity.value,fov=CONTROL_LIMITS.fov.value,invertY=false;
 function assign(next){
  if('sensitivity' in next)sensitivity=clean('sensitivity',next.sensitivity);
  if('fov' in next)fov=clean('fov',next.fov);
  if('invertY' in next)invertY=next.invertY===true;
 }
 try{const saved=JSON.parse(storage?.getItem(STORAGE_KEY)||'null');if(saved&&typeof saved==='object')assign(saved)}catch{}
 function set(next){assign(next);try{storage?.setItem(STORAGE_KEY,JSON.stringify({sensitivity,fov,invertY}))}catch{}}
 return{
  get sensitivity(){return sensitivity},
  get fov(){return fov},
  get invertY(){return invertY},
  // Keeps the arm at the same place on screen whatever the field of view.
  get viewScale(){return Math.tan(radians(fov/2))/Math.tan(radians(CONTROL_LIMITS.fov.value/2))},
  look(dx,dy){return{yaw:-dx*YAW_RATE*sensitivity,pitch:dy*PITCH_RATE*sensitivity*(invertY?-1:1)}},
  set,
  reset(){set({sensitivity:CONTROL_LIMITS.sensitivity.value,fov:CONTROL_LIMITS.fov.value,invertY:false})}
 };
}

export function bindControls(controls,$,onChange=()=>{}){
 const sensitivity=$('lookSensitivity'),fov=$('lookFov'),invert=$('lookInvert');
 for(const [input,key] of [[sensitivity,'sensitivity'],[fov,'fov']]){const {min,max,step}=CONTROL_LIMITS[key];input.min=min;input.max=max;input.step=step}
 function show(){
  sensitivity.value=controls.sensitivity;fov.value=controls.fov;invert.checked=controls.invertY;
  $('lookSensitivityValue').textContent='×'+controls.sensitivity.toFixed(2);
  $('lookFovValue').textContent=controls.fov+'°';
  onChange();
 }
 sensitivity.oninput=()=>{controls.set({sensitivity:Number(sensitivity.value)});show()};
 fov.oninput=()=>{controls.set({fov:Number(fov.value)});show()};
 invert.onchange=()=>{controls.set({invertY:invert.checked});show()};
 $('lookReset').onclick=()=>{controls.reset();show()};
 show();
}
