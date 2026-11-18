// BGM has its own switch and gain, leaving combat warnings clear.
export function createMusic(button){
 const tracks=typeof Audio==='undefined'?{}:{stage:new Audio(new URL('./audio/music-night-v2.ogg',import.meta.url).href),boss:new Audio(new URL('./audio/music-boss-v2.ogg',import.meta.url).href),vehicle:new Audio(new URL('./audio/music-vehicle-v1.ogg',import.meta.url).href)};
 for(const track of Object.values(tracks)){track.loop=true;track.preload='none';track.volume=0}
 let enabled=true,current='',lastState='intro',lastStage='search',previewTrack='',volume=.13,defeatTime=0;try{const saved=localStorage.getItem('adachi-bgm-volume');if(saved!==null&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(.4,Number(saved)))}catch{}
 function update(state,stage,dt=0){if(state==='boss_defeat')defeatTime+=Math.max(0,dt);else if(state!=='paused')defeatTime=0;lastState=state;lastStage=stage;let next='';
  if(enabled){
   if(previewTrack&&(state==='intro'||state==='paused'))next=previewTrack;
   else if(state==='vehicle_intro'||state==='vehicle'||state==='vehicle_outro')next='vehicle';
   else if(state==='boss_defeat'||state==='boss_cinematic')next='boss';
   else if(state==='playing')next=(stage==='boss'||stage==='boss_intro')?'boss':'stage';
   else if(state==='travel')next='stage';
  }
  if(next!==current){current=next;if(next&&tracks[next]){const promise=tracks[next].play();promise?.catch(()=>{})}}
  for(const [key,t] of Object.entries(tracks)){if(!next){t.volume=0;t.pause();continue}const fade=state==='boss_defeat'?Math.max(0,1-Math.max(0,defeatTime-3.5)/1.8):1,target=key===next?volume*fade*(key==='vehicle'?.85:1):0,amount=Math.min(1,Math.max(0,dt)*3);t.volume=Math.max(0,Math.min(1,t.volume+(target-t.volume)*amount));if(key!==next&&t.volume<.001){t.pause();t.volume=0}}
 }
 function toggle(){enabled=!enabled;button.textContent=enabled?'BGM ON':'BGM OFF';update(lastState,lastStage)}
 function setVolume(v){volume=Math.max(0,Math.min(.4,Number(v)||0));try{localStorage.setItem('adachi-bgm-volume',String(volume))}catch{}}
 function preview(track){if(!tracks[track])return;enabled=true;button.textContent='BGM ON';previewTrack=track;update(lastState,lastStage,.15)}
 function stopPreview(){previewTrack='';update(lastState,lastStage)}
 return {update,toggle,setVolume,preview,stopPreview,get volume(){return volume}};
}
