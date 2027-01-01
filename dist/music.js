// Shibuya keeps the original night theme; every later district has music of its own (art/music-stages.cjs).
export const DISTRICT_TRACKS=['stage','shinjuku','asakusa','machida','adachi'];
// The stored setting keeps its old 0-0.4 range; this lifts what is heard by about 7 dB.
export const MUSIC_LIFT=2.2;
// The recordings differ in loudness: the boss theme is about 16 dB louder than the streets, the drive about 8.
// Trimmed, the boss theme ends up about 4 dB above the streets.
export const TRACK_TRIM={boss:.25,vehicle:.85};
// BGM has its own switch and gain, leaving combat warnings clear.
export function createMusic(button){
 const tracks=typeof Audio==='undefined'?{}:{stage:new Audio(new URL('./audio/music-night-v2.ogg',import.meta.url).href),boss:new Audio(new URL('./audio/music-boss-v2.ogg',import.meta.url).href),vehicle:new Audio(new URL('./audio/music-vehicle-v1.ogg',import.meta.url).href),
  shinjuku:new Audio(new URL('./audio/music-shinjuku-v1.ogg',import.meta.url).href),asakusa:new Audio(new URL('./audio/music-asakusa-v1.ogg',import.meta.url).href),machida:new Audio(new URL('./audio/music-machida-v1.ogg',import.meta.url).href),adachi:new Audio(new URL('./audio/music-adachi-v1.ogg',import.meta.url).href)};
 let district=0;const streetTrack=()=>DISTRICT_TRACKS[district]||'stage';
 for(const track of Object.values(tracks)){track.loop=true;track.preload='none';track.volume=0}
 let enabled=true,current='',lastState='intro',lastStage='search',previewTrack='',volume=.13,defeatTime=0;try{const saved=localStorage.getItem('adachi-bgm-volume');if(saved!==null&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(.4,Number(saved)))}catch{}
 function update(state,stage,dt=0){if(state==='boss_defeat')defeatTime+=Math.max(0,dt);else if(state!=='paused')defeatTime=0;lastState=state;lastStage=stage;let next='';
  if(enabled){
   if(previewTrack&&(state==='intro'||state==='paused'))next=previewTrack;
   else if(state==='vehicle_intro'||state==='vehicle'||state==='vehicle_outro')next='vehicle';
   else if(state==='boss_defeat'||state==='boss_cinematic')next='boss';
   else if(state==='playing')next=(stage==='boss'||stage==='boss_intro')?'boss':streetTrack();
   else if(state==='travel')next=streetTrack();
  }
  if(next!==current){current=next;if(next&&tracks[next]){const promise=tracks[next].play();promise?.catch(()=>{})}}
  for(const [key,t] of Object.entries(tracks)){if(!next){t.volume=0;t.pause();continue}const fade=state==='boss_defeat'?Math.max(0,1-Math.max(0,defeatTime-3.5)/1.8):1,target=key===next?volume*MUSIC_LIFT*fade*(TRACK_TRIM[key]??1):0,amount=Math.min(1,Math.max(0,dt)*3);t.volume=Math.max(0,Math.min(1,t.volume+(target-t.volume)*amount));if(key!==next&&t.volume<.001){t.pause();t.volume=0}}
 }
 // Once sound is running, the tracks play through the shared mixer. Until then they play directly.
 let routed=false;function route(input){if(routed||!input)return;routed=true;for(const track of Object.values(tracks))input.context.createMediaElementSource(track).connect(input)}
 function toggle(){enabled=!enabled;button.textContent=enabled?'BGM ON':'BGM OFF';update(lastState,lastStage)}
 function setVolume(v){volume=Math.max(0,Math.min(.4,Number(v)||0));try{localStorage.setItem('adachi-bgm-volume',String(volume))}catch{}}
 function preview(track){if(!tracks[track])return;enabled=true;button.textContent='BGM ON';previewTrack=track;update(lastState,lastStage,.15)}
 function stopPreview(){previewTrack='';update(lastState,lastStage)}
 return {route,setDistrict(i){district=i},update,toggle,setVolume,preview,stopPreview,get volume(){return volume}};
}
