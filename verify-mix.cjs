// The shared mixer, the danger meter, the ambience and the contact shadows.
const assert=require('assert'),fs=require('fs'),path=require('path');
(async()=>{
 const {DUCKS,sliderGain,airCutoff,createIntensity,createMixer}=await import('./dist/mix.js'),{AMBIENCES,createAmbience}=await import('./dist/ambience.js');
 assert.equal(sliderGain(0),0);assert.equal(sliderGain(1),1);assert(sliderGain(.5)<.5);assert.equal(sliderGain('x'),0);
 assert.equal(airCutoff(1),0,'near sounds stay untouched');assert(airCutoff(.3)<airCutoff(.6));
 // Danger rises fast, falls slowly, and does not flicker around one threshold.
 const danger=createIntensity();assert.equal(danger.update(0,false,1),false);for(let i=0;i<20;i++)danger.update(4,false,.1);assert.equal(danger.update(4,false,.1),true);
 let flips=0,last=true;for(let i=0;i<100;i++){const now=danger.update(i%2?2:1,false,.1);if(now!==last)flips++;last=now}assert(flips<=1,'no flicker');
 for(let i=0;i<100;i++)danger.update(0,false,.1);assert.equal(danger.update(0,false,.1),false);danger.update(0,true,3);assert.equal(danger.update(0,true,.1),true,'a boss always counts as danger');
 // A fake audio context that records what is connected and scheduled.
 const links=[],made=[];let now=0;const param=v=>({value:v,calls:[],setTargetAtTime(...a){this.calls.push(a)},cancelScheduledValues(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=kind=>{const n={kind,gain:param(1),frequency:param(0),Q:param(0),threshold:param(0),ratio:param(0),attack:param(0),release:param(0),knee:param(0),started:0,stopped:0,connect(to){links.push([n,to]);return to},disconnect(){},start(at,from,length){if(length===undefined)n.started++},stop(){n.stopped++}};made.push(n);return n};
 const audio={sampleRate:800,destination:{kind:'speakers'},get currentTime(){return now},createGain:()=>node('gain'),createBiquadFilter:()=>node('filter'),createDynamicsCompressor:()=>node('limiter'),createOscillator:()=>node('osc'),createBufferSource:()=>node('source'),createBuffer:(c,n)=>{const d=new Float32Array(n);return{getChannelData:()=>d}}};
 const mixer=createMixer(audio),toSpeakers=links.filter(l=>l[1]===audio.destination);assert.equal(toSpeakers.length,1,'only the last limiter reaches the speakers');assert.equal(toSpeakers[0][0].kind,'limiter');
 const duck=links.find(l=>l[0]===mixer.music)[1],count=()=>duck.gain.calls.length;
 mixer.cue('footstep');assert.equal(count(),0,'ordinary sounds leave the music alone');mixer.cue('missile_boom');assert(duck.gain.calls[0][0]<.5);assert(duck.gain.calls.at(-1)[1]>now,'the music comes back later');
 const held=count();mixer.cue('hurt');assert.equal(count(),held,'a small cue does not cut a deep dip short');
 for(const [db,,release] of Object.values(DUCKS))assert(db<=-3&&db>=-10&&release>=.5);
 // One bed of weather per district; it starts once, changes with the district and stops with play.
 const {STAGES}=await import('./dist/stages.js');assert.equal(AMBIENCES.length,STAGES.length);
 const from=made.length,bed=createAmbience(audio,mixer.ambience),running=()=>made.slice(from).filter(n=>n.started&&!n.stopped).length;
 for(let i=0;i<AMBIENCES.length;i++){bed.update(i,true,.1);const first=running();assert(first>0);bed.update(i,true,.01);assert.equal(running(),first,'the bed starts once')}
 for(let i=0;i<600;i++){now+=.1;for(let s=0;s<AMBIENCES.length;s++)if(i%120===0||s===Math.floor(i/120))bed.update(Math.floor(i/120),true,.1)}
 bed.update(0,false,.1);assert.equal(running(),0,'silence outside play');
 // Shadows: under what is there, not under hidden ambushers, and never more than the pool.
 const {createContactShadows}=await import('./dist/contact-shadows.js'),T=await import('./dist/vendor/three.module.js'),scene=new T.Scene(),shadows=createContactShadows(scene),at=(x,y,z)=>({visible:true,position:new T.Vector3(x,y,z)});
 shadows.update(new T.Vector3(),[{type:'walker',g:at(0,0,-5)},{type:'walker',ambush:true,g:at(1,0,-5)},{type:'walker',g:at(0,0,-90)},{type:'bird',g:at(0,9,-5)}],[{x:2,y:0,z:-3,w:1,d:1,g:at(2,0,-3)},{x:2,y:1.3,z:-3,w:1,d:1,g:at(2,1.3,-3)}]);assert.equal(shadows.mesh.count,2);
 shadows.update(new T.Vector3(),Array.from({length:300},()=>({type:'heavy',g:at(0,0,-2)})),[]);assert(shadows.mesh.count<=shadows.mesh.instanceMatrix.count);
 // Every element the HUD writes to exists once, and repeated status text stays gone.
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['stagePlace','stageRoman','stageNumber','goalDistance','status','meleeReady','avatarRescue','hptext','missileLabel','weaponName'])assert.equal(html.split(`id="${id}"`).length,2,id);
 assert(!/ALL SYSTEMS READY|FIRST PERSON \/ MIDNIGHT/.test(html));const js=fs.readFileSync(path.join(__dirname,'dist/mission-game.js'),'utf8');for(const id of ['accuracy','avatarHealth'])assert(!js.includes(`$('${id}')`),id+' is no longer written');
 console.log('mix, ambience, shadows and signs: ok');
})().catch(e=>{console.error(e);process.exit(1)});
