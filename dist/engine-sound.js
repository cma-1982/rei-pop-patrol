// The armoured truck's diesel, made of oscillators and noise. Nothing plays until a speed above zero is given.
// speed: 0 stopped, about .2 idling, 1 flat out.
export function engineNote(speed){
 const v=Math.max(0,Math.min(1,speed));
 // Three gears: the revs climb inside each one and drop when the next takes over.
 const [low,high,from]=v<.4?[0,.4,.18]:v<.8?[.4,.8,.45]:[.8,1,.58],revs=from+(v-low)/(high-low)*(v<.8?.5:.3);
 return{revs,pitch:34+revs*46,cut:260+revs*620,level:v<=0?0:.5+.5*revs,road:v*v*.5};
}
export function createEngineVoice(audio,out,noise){
 const gain=audio.createGain(),low=audio.createBiquadFilter(),body=audio.createGain(),throb=audio.createGain(),lfo=audio.createOscillator(),depth=audio.createGain(),shape=audio.createWaveShaper(),parts=[];
 gain.gain.value=0;low.type='lowpass';low.Q.value=1.1;body.gain.value=.34;throb.gain.value=.78;depth.gain.value=.22;
 const curve=new Float32Array(257);for(let i=0;i<257;i++)curve[i]=Math.tanh((i/128-1)*2.2);shape.curve=curve;
 for(const [type,ratio,level] of [['sawtooth',1,.5],['square',.5,.38],['sawtooth',1.507,.2]]){const o=audio.createOscillator(),g=audio.createGain();o.type=type;g.gain.value=level;o.connect(g);g.connect(shape);o.start();parts.push({o,ratio})}
 const loop=(type,frequency,q)=>{const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=frequency;f.Q.value=q;g.gain.value=0;s.connect(f);f.connect(g);s.start();return{s,g}};
 const rattle=loop('bandpass',210,1.4),road=loop('lowpass',620,.4);
 shape.connect(throb);rattle.g.connect(throb);throb.connect(low);low.connect(body);body.connect(gain);road.g.connect(gain);gain.connect(out);lfo.type='triangle';lfo.connect(depth);depth.connect(throb.gain);lfo.start();
 return{
  set(speed,volume=1){const n=engineNote(speed),now=audio.currentTime;for(const p of parts)p.o.frequency.setTargetAtTime(n.pitch*p.ratio,now,.11);lfo.frequency.setTargetAtTime(n.pitch/4,now,.11);low.frequency.setTargetAtTime(n.cut,now,.12);rattle.g.gain.setTargetAtTime(.55*n.level,now,.1);road.g.gain.setTargetAtTime(n.road*.42,now,.2);gain.gain.setTargetAtTime(.5*n.level*volume,now,.15)},
  stop(){const now=audio.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.08);for(const s of [lfo,rattle.s,road.s,...parts.map(p=>p.o)])s.stop(now+.5);parts[0].o.onended=()=>gain.disconnect()}
 };
}
