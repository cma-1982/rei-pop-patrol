// Sound, music and motion choices, kept in this browser between visits.
const STORAGE_KEY='adachi-preferences-v1',MUSIC_MAX=.4;
function defaultStorage(){try{return globalThis.localStorage??null}catch{return null}}
function systemReducesMotion(){try{return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true}catch{return false}}

export function createPreferences(storage=defaultStorage(),reduceMotion=systemReducesMotion()){
 const state={sound:true,music:true,motion:!reduceMotion,volume:1};
 try{const saved=JSON.parse(storage?.getItem(STORAGE_KEY)||'null');if(saved&&typeof saved==='object'){for(const k of ['sound','music','motion'])if(typeof saved[k]==='boolean')state[k]=saved[k];if(Number.isFinite(saved.volume))state.volume=Math.max(0,Math.min(1,saved.volume))}}catch{}
 const save=()=>{try{storage?.setItem(STORAGE_KEY,JSON.stringify(state))}catch{}};
 return{
  get sound(){return state.sound},get music(){return state.music},get motion(){return state.motion},get volume(){return state.volume},
  toggle(key){state[key]=!state[key];save();return state[key]},
  setVolume(v){state.volume=Math.max(0,Math.min(1,Number(v)||0));save()}
 };
}

// SOUND LAB is a tuning tool: shown on a local server, or anywhere with ?lab.
export function showsSoundLab(place=globalThis.location){
 if(!place)return false;
 return ['localhost','127.0.0.1','[::1]'].includes(place.hostname)||new URLSearchParams(place.search||'').has('lab');
}

export function bindPreferences(prefs,$,{audio,music,setMotion}){
 const motion=()=>{setMotion(prefs.motion);$('motion').textContent=prefs.motion?'揺れ 小':'揺れ OFF'};
 $('sound').onclick=()=>{audio.toggle();prefs.toggle('sound')};
 $('music').onclick=()=>{music.toggle();prefs.toggle('music')};
 $('motion').onclick=()=>{prefs.toggle('motion');motion()};
 if(!prefs.sound)audio.toggle();if(!prefs.music)music.toggle();motion();
 audio.setVolume?.(prefs.volume);
 const show=()=>{const m=music.volume??.13;$('sfxVolume').value=prefs.volume;$('sfxVolumeValue').textContent=Math.round(prefs.volume*100)+'%';$('bgmVolume').value=m/MUSIC_MAX;$('bgmVolumeValue').textContent=Math.round(m/MUSIC_MAX*100)+'%'};
 $('sfxVolume').oninput=()=>{prefs.setVolume($('sfxVolume').value);audio.setVolume?.(prefs.volume);show()};
 $('bgmVolume').oninput=()=>{music.setVolume(Number($('bgmVolume').value)*MUSIC_MAX);show()};
 show();return{show};
}
