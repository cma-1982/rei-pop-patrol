// A quiet bed of weather for each district, made of filtered noise and a few rare details. It sits far below the effects.
// bed: [filter type, frequency, Q, gain, slow swell 0-1]. detail: [seconds between, random extra, what].
export const AMBIENCES=[
 {name:'渋谷 / 夜風とネオン',bed:[['lowpass',380,.6,.2,.6]],hum:.004,detail:null},
 {name:'新宿 / 遠い火事',bed:[['lowpass',210,.8,.32,.5],['bandpass',950,.5,.03,.4]],hum:0,detail:[.16,.7,'crackle']},
 {name:'浅草 / 風と遠い鐘',bed:[['bandpass',420,.9,.2,.8]],hum:0,detail:[19,16,'bell']},
 {name:'町田 / 雨',bed:[['highpass',2200,.3,.085,.15],['bandpass',700,.5,.12,.2]],hum:0,detail:[.35,1.1,'drip']},
 {name:'足立 / 夜明け前',bed:[['lowpass',300,.6,.2,.7]],hum:0,detail:[5,8,'bird']}
];
export function createAmbience(audio,out){
 const length=Math.floor(audio.sampleRate*7),buffer=audio.createBuffer(1,length,audio.sampleRate),data=buffer.getChannelData(0);
 // Softened noise, with its end blended into its start so the loop has no seam.
 let last=0;for(let i=0;i<length;i++){last=last*.72+(Math.random()*2-1)*.28;data[i]=last*1.9}
 const seam=Math.floor(audio.sampleRate*.4);for(let i=0;i<seam;i++){const k=i/seam;data[length-seam+i]=data[length-seam+i]*Math.sqrt(1-k)+data[i]*Math.sqrt(k)}
 let scene=null,current=-1,wait=0;
 function start(index){
  const a=AMBIENCES[index],gain=audio.createGain(),sources=[],now=audio.currentTime;gain.gain.value=0;gain.connect(out);
  for(const [type,frequency,q,level,swell] of a.bed){const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),lfo=audio.createOscillator(),depth=audio.createGain();s.buffer=buffer;s.loop=true;s.loopStart=seam/audio.sampleRate;f.type=type;f.frequency.value=frequency;f.Q.value=q;g.gain.value=level*.04;lfo.frequency.value=.05+Math.random()*.05;depth.gain.value=level*.04*swell*.6;lfo.connect(depth);depth.connect(g.gain);s.connect(f);f.connect(g);g.connect(gain);s.start(now,seam/audio.sampleRate);lfo.start();sources.push(s,lfo)}
  if(a.hum)for(const [f,l] of [[100,1],[200,.5],[300,.22]]){const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.value=a.hum*l*.3;o.connect(g);g.connect(gain);o.start();sources.push(o)}
  gain.gain.setTargetAtTime(1,now,.8);scene={gain,sources};current=index;wait=a.detail?a.detail[0]:0;
 }
 function stop(){if(!scene)return;const now=audio.currentTime,old=scene;old.gain.gain.cancelScheduledValues(now);old.gain.gain.setTargetAtTime(0,now,.25);for(const s of old.sources)s.stop(now+1.5);old.sources[0].onended=()=>old.gain.disconnect();scene=null;current=-1}
 function tone(f,to,d,level,delay=0,attack=.006){const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(level,t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+d);o.connect(g);g.connect(scene.gain);o.start(t);o.stop(t+d+.02)}
 function pop(f,d,level){const s=audio.createBufferSource(),b=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime;s.buffer=buffer;b.type='bandpass';b.frequency.value=f;b.Q.value=2.5;g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.00001,t+d);s.connect(b);b.connect(g);g.connect(scene.gain);s.start(t,Math.random()*6,d+.02)}
 const r=(a,b)=>a+Math.random()*(b-a);
 const details={
  crackle(){pop(r(1400,3600),r(.012,.05),r(.01,.04))},
  drip(){const f=r(900,1700);tone(f,f*1.35,.07,r(.0012,.003))},
  bell(){const f=r(128,134);for(const [k,l,d] of [[1,.011,5.5],[2.02,.005,3.6],[2.74,.0035,2.4],[4.1,.0015,1.3]])tone(f*k,f*k*.998,d,l,0,.02)},
  bird(){const f=r(2700,3700),n=2+Math.floor(Math.random()*4);for(let i=0;i<n;i++)tone(f*r(.94,1.08),f*r(1.08,1.3),r(.05,.11),r(.0014,.003),i*r(.11,.17),.014)}
 };
 return{
  update(index,playing,dt){
   if(!playing||!AMBIENCES[index]){stop();return}
   if(index!==current){stop();start(index)}
   const d=AMBIENCES[index].detail;if(d&&(wait-=dt)<=0){wait=d[0]+Math.random()*d[1];details[d[2]]()}
  },stop
 };
}
