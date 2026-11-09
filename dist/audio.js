export function createAudio(button){let sound=true,audio,master,noiseBuffer;
function initAudio(){if(!sound)return false;try{if(!audio){audio=new AudioContext();master=audio.createGain();master.gain.value=.28;const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.18;limiter.knee.value=8;master.connect(limiter);limiter.connect(audio.destination);noiseBuffer=audio.createBuffer(1,audio.sampleRate*.6,audio.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}audio.resume();return true}catch{sound=false;button.textContent='音 OFF';return false}}
function osc(f,to,d,type='sine',gain=.3,delay=0){const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(gain,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.01)}
function noise(d,f,gain=.3,delay=0){const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime+delay;n.buffer=noiseBuffer;filter.type='bandpass';filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(Math.max(100,f*.3),t+d);filter.Q.value=.7;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(filter).connect(g).connect(master);n.start(t);n.stop(t+d)}
function crack(d,f,gain=.3,delay=0,type='bandpass'){const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime+delay;n.buffer=noiseBuffer;filter.type=type;filter.frequency.setValueAtTime(f,t);filter.Q.value=.7;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(filter).connect(g).connect(master);n.start(t);n.stop(t+d)}
// Inharmonic damped modes give steel a resonant body instead of an electronic beep.
function steel(base=190,weight=.5,decay=.35,delay=0){
 const variation=.97+Math.random()*.06;
 for(const [ratio,level,life] of [[1,.38,1],[1.47,.24,.88],[2.09,.17,.69],[2.73,.1,.56],[4.13,.055,.35]])osc(base*ratio*variation,base*ratio*variation*.985,decay*life,'sine',weight*level,delay);
 crack(.025,3600,weight*.32,delay,'highpass');crack(.08,750,weight*.28,delay);osc(82,31,.17,'sine',weight*.55,delay);
}
function combatMetal(kind){
 switch(kind){
 case 'shot':steel(225,.53,.24);crack(.035,2900,.48,0,'highpass');osc(110,28,.16,'triangle',.3);steel(490,.11,.13,.045);return true;
 case 'hit':steel(165,.44,.23);return true;
 case 'head':steel(310,.53,.29);steel(620,.14,.17,.025);return true;
 case 'kill':steel(125,.3,.36);return true;
 case 'hurt':steel(115,.65,.48);steel(340,.22,.27,.04);crack(.18,350,.25);return true;
 case 'hammer_impact':steel(85,.8,.58);steel(240,.36,.42,.025);crack(.14,500,.4);return true;
 case 'metal_hit':steel(270,.5,.48);return true;
 case 'metal_break':steel(130,.55,.55);steel(440,.32,.36,.065);steel(730,.18,.25,.14);return true;
 case 'transform_gun':steel(360,.2,.13);osc(95,170,.17,'sawtooth',.075,.03);steel(180,.42,.23,.14);return true;
 case 'transform_melee':steel(250,.27,.15);osc(80,145,.2,'sawtooth',.1,.02);steel(125,.48,.3,.17);return true;
 case 'cartridge_eject':steel(580,.26,.18);steel(860,.09,.12,.04);return true;
 case 'cartridge_land':steel(710,.21,.28);steel(920,.09,.14,.055);return true;
 case 'reload':steel(320,.24,.13);steel(250,.25,.15,.32);steel(145,.4,.25,.82);steel(370,.22,.17,1.05);return true;
 case 'missile_boom':osc(75,22,.58,'sine',.65);crack(.58,500,.6);steel(95,.65,.58);steel(310,.28,.35,.1);crack(.25,1900,.23,.06);return true;
 }
 return false;
}
function sfx(kind){if(!initAudio())return;if(combatMetal(kind))return;if(kind.startsWith('melee_'))steel(kind==='melee_hammer'?140:210,.24,.3);if(kind==='missile_launch'||kind==='missile_ignite')steel(120,.35,.32);if(kind==='transform_gun'){crack(.04,3500,.2);osc(260,520,.16,'sawtooth',.08);crack(.035,2400,.2,.12)}else if(kind==='transform_melee'){crack(.06,1800,.3);osc(150,430,.2,'sawtooth',.1);crack(.045,3200,.28,.17)}else if(kind==='cartridge_eject'){crack(.035,4800,.25);osc(1800,1400,.12,'sine',.08)}else if(kind==='cartridge_land'){crack(.025,5200,.16);osc(2100,1750,.1,'sine',.055)}else if(kind==='missile_launch'){crack(.55,950,.48);osc(100,38,.55,'sawtooth',.2);crack(.3,2800,.25,.02)}else if(kind==='missile_ignite'){crack(.22,1700,.25);osc(180,75,.2,'sawtooth',.1)}else if(kind==='missile_boom'){crack(.58,650,.65);osc(92,22,.56,'sine',.55);crack(.32,2100,.3,.06);crack(.1,4200,.2,.18);crack(.1,2800,.15,.31)}else if(kind==='hammer_impact'){osc(135,30,.3,'sine',.55);crack(.22,650,.5);osc(920,520,.35,'triangle',.12);crack(.06,3500,.2,.04)}else if(kind==='wood_hit'){crack(.07,1200,.36);osc(150,65,.08,'triangle',.2)}else if(kind==='wood_break'){crack(.24,2100,.42);crack(.12,500,.27,.03);crack(.1,3400,.2,.08)}else if(kind==='metal_hit'){crack(.04,3300,.3);osc(1800,1650,.2,'sine',.12)}else if(kind==='metal_break'){crack(.2,2800,.35);osc(750,620,.35,'triangle',.15);osc(1500,1250,.25,'sine',.09,.04)}else if(kind==='spit'){crack(.18,480,.25);osc(190,70,.12,'triangle',.14)}else if(kind==='melee_chainsaw'){osc(95,72,.53,'sawtooth',.25);osc(190,145,.5,'square',.07);for(let i=0;i<7;i++)noise(.07,750+i%2*450,.2,i*.065)}else if(kind==='melee_drill'){osc(430,1150,.24,'sawtooth',.13);osc(1150,550,.26,'sawtooth',.13,.24);osc(1700,2300,.4,'sine',.06);noise(.45,2600,.17)}else if(kind==='melee_hammer'){crack(.24,1100,.25)}else if(kind==='melee_circular'){osc(1700,1100,.52,'sawtooth',.09);osc(2800,1700,.4,'sine',.07);for(let i=0;i<8;i++)noise(.045,4800,.15,i*.055)}else if(kind==='warning'){osc(300,370,.12,'sine',.12);osc(370,300,.12,'sine',.1,.16)}else if(kind==='shot'){crack(.045,2600,.75,0,'highpass');osc(130,38,.12,'triangle',.4);crack(.028,5800,.2,.04,'highpass');crack(.09,1400,.12,.045);crack(.07,1000,.045,.12)}else if(kind==='hit'){crack(.085,750,.38);osc(105,48,.09,'triangle',.22)}else if(kind==='head'){crack(.06,1900,.42);osc(150,52,.11,'triangle',.27)}else if(kind==='kill'){crack(.13,500,.22);osc(82,36,.15,'triangle',.2)}else if(kind==='melee'){noise(.24,4200,.5);osc(420,65,.22,'sawtooth',.16)}else if(kind==='reload'){crack(.07,1500,.3);crack(.04,3500,.26,.32);crack(.055,2200,.3,.82);crack(.035,5800,.16,1.05)}else if(kind==='ready'){[660,880,1320].forEach((f,i)=>osc(f,f,.14,'sine',.18,i*.075))}else if(kind==='win'){[523,659,784,1047,1318].forEach((f,i)=>osc(f,f,.4,'triangle',.22,i*.12))}else if(kind==='hurt'){osc(150,35,.3,'sawtooth',.26);noise(.2,500,.25)}else if(kind==='lose'){[330,260,196].forEach((f,i)=>osc(f,f*.8,.3,'triangle',.2,i*.17))}}


return {play:sfx,unlock:initAudio,toggle(){sound=!sound;button.textContent=sound?'音 ON':'音 OFF';if(sound)sfx('ready')}};
}
