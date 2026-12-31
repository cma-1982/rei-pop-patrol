const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const {createPreferences,bindPreferences,showsSoundLab}=await import('./dist/preferences.js'),{createAudio}=await import('./dist/audio.js');
 const KEY='adachi-preferences-v1',memory=raw=>{const m=new Map(raw===undefined?[]:[[KEY,raw]]);return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
 const state=p=>[p.sound,p.music,p.motion,p.volume];
 assert.deepEqual(state(createPreferences(memory(),false)),[true,true,true,1]);assert.equal(createPreferences(memory(),true).motion,false,'follows the system motion setting');assert.equal(createPreferences(memory('{"motion":true}'),true).motion,true,'a saved choice wins');
 for(const raw of ['{x','null','7','{"sound":"no","volume":null}'])assert.deepEqual(state(createPreferences(memory(raw),false)),[true,true,true,1]);
 assert.equal(createPreferences(memory('{"volume":9}'),false).volume,1);createPreferences({getItem(){throw Error()},setItem(){throw Error()}},false).toggle('sound');
 // Clicking the buttons saves the choice, and the next visit starts the same way.
 const setup=store=>{const els={},$=id=>els[id]??={},log={sound:true,music:true,motion:null,volume:null},music={volume:.13,toggle(){log.music=!log.music},setVolume(v){music.volume=v}};
  bindPreferences(createPreferences(store,false),$,{audio:{toggle(){log.sound=!log.sound},setVolume(v){log.volume=v}},music,setMotion(v){log.motion=v}});return{$,log,music}};
 const store=memory(),first=setup(store);assert.deepEqual(first.log,{sound:true,music:true,motion:true,volume:1});
 first.$('sound').onclick();first.$('music').onclick();first.$('motion').onclick();first.$('sfxVolume').value='0.4';first.$('sfxVolume').oninput();first.$('bgmVolume').value='0.5';first.$('bgmVolume').oninput();
 assert(Math.abs(first.music.volume-.2)<1e-9);assert.equal(first.$('bgmVolumeValue').textContent,'50%');assert.equal(first.$('motion').textContent,'揺れ OFF');
 assert.deepEqual(setup(store).log,{sound:false,music:false,motion:false,volume:.4});
 // Volume scales the master output and applies even if set before audio starts.
 {const gains=[],param=()=>({value:0,setTargetAtTime(v){this.value=v}}),node=()=>({connect(n){return n},gain:param(),threshold:{},ratio:{},attack:{},release:{},knee:{}});global.AudioContext=class{constructor(){this.sampleRate=100;this.currentTime=0;this.destination={}}resume(){}createGain(){const n=node();gains.push(n);return n}createDynamicsCompressor(){return node()}createBuffer(c,n){return{getChannelData(){return new Float32Array(n)}}}};
  const a=createAudio({});a.setVolume(.5);a.unlock();assert(Math.abs(gains[0].gain.value-.14)<1e-9);a.setVolume(1);assert(Math.abs(gains[0].gain.value-.28)<1e-9)}
 for(const [hostname,search,want] of [['127.0.0.1','',true],['localhost','',true],['cma-1982.github.io','',false],['cma-1982.github.io','?lab',true]])assert.equal(showsSoundLab({hostname,search}),want,hostname+search);assert.equal(showsSoundLab(null),false);
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['sfxVolume','sfxVolumeValue','bgmVolume','bgmVolumeValue'])assert.equal(html.split(`id="${id}"`).length,2,id);assert(!html.includes('interactPrompt'),'old rescue prompt is gone');
 console.log('PASS: sound, music, motion and volume choices persist; SOUND LAB stays local');
})().catch(e=>{console.error(e);process.exit(1)});
