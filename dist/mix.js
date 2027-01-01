// How the sounds share the room: music steps back for important cues and answers the danger nearby.
// Ideas taken from the public "audio-design" skill (see docs/design-guide.md).
const toGain=db=>10**(db/20);
// Cue: [music level in dB, hold s, release s]. Slow releases keep the music from audibly pumping.
export const DUCKS={missile_boom:[-8,.25,.7],boss_roar:[-6,.5,.8],warning:[-5,.45,.6],enemy_windup:[-3,.3,.5],survivor_hurt:[-3,.2,.5],hurt:[-3,.15,.5],win:[-10,2.4,1.2],lose:[-10,1.6,1.2]};
// A slider position squared spreads the audible change over its whole travel.
export const sliderGain=v=>{const x=Math.max(0,Math.min(1,Number(v)||0));return x*x};
// Distant sounds lose their highs as well as their level. Near ones stay untouched.
export const airCutoff=gain=>gain>=.75?0:900+14000*gain*gain;

// 0 calm, 1 fighting. Different thresholds up and down, so the music never flickers between the two.
export function createIntensity(){
 let value=0,fighting=false;
 return{
  update(near,boss,dt){const raw=boss?1:Math.min(1,near/4);value+=(raw-value)*(1-Math.exp(-(raw>value?2.2:.45)*Math.max(0,dt)));if(!fighting&&value>.45)fighting=true;else if(fighting&&value<.2)fighting=false;return fighting},
  get value(){return value},reset(){value=0;fighting=false}
 };
}

// Buses: effects, music and ambience meet in one last limiter, which only catches rare peaks.
export function createMixer(audio){
 const out=audio.createGain(),safety=audio.createDynamicsCompressor(),tone=audio.createBiquadFilter?.(),duck=audio.createGain(),ambience=audio.createGain();
 safety.threshold.value=-2;safety.ratio.value=20;safety.attack.value=.002;safety.release.value=.12;safety.knee.value=0;
 // The browser adds about 1 dB of make-up gain to this limiter; take it back off.
 out.gain.value=.88;out.connect(safety);safety.connect(audio.destination);
 if(tone){tone.type='lowpass';tone.frequency.value=5200;tone.Q.value=.5;tone.connect(duck)}
 duck.connect(out);ambience.connect(out);
 let base=1,level=1,until=0,fighting=null,menu=false;
 const settle=(at,time)=>duck.gain.setTargetAtTime(base,at,time/3);
 return{
  out,ambience,music:tone||duck,
  cue(kind){
   const d=DUCKS[kind];if(!d)return;const now=audio.currentTime,target=base*toGain(d[0]);
   if(now<until&&target>level)return; // a deeper dip is still holding
   level=target;until=now+d[1];duck.gain.cancelScheduledValues(now);duck.gain.setTargetAtTime(target,now,.012);settle(until,d[2]);
  },
  scene(isFighting,isMenu){
   if(isFighting===fighting&&isMenu===menu)return;const now=audio.currentTime;
   if(isFighting!==fighting)tone?.frequency.setTargetAtTime(isFighting?18000:5200,now,isFighting?.35:1.4);
   fighting=isFighting;menu=isMenu;base=(isFighting?1:.92)*(isMenu?toGain(-5):1);
   if(now>=until){duck.gain.cancelScheduledValues(now);settle(now,1)}else settle(until,1);
  }
 };
}
