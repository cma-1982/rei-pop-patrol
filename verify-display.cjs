const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const {createDisplay}=await import('./dist/display.js');
 const setup=(raw,ratio=1)=>{const m=new Map(raw===undefined?[]:[['adachi-display-v1',raw]]),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},els={},$=id=>els[id]??={},log={ratio:0,slow:0};
  return{m,$,log,d:createDisplay({setPixelRatio(v){log.ratio=v}},$,{storage,ratio:()=>ratio,onSlow:()=>log.slow++})}};
 assert.equal(setup().log.ratio,1,'full resolution by default');assert.equal(setup(undefined,3).log.ratio,2,'capped as before');
 const a=setup(undefined,2);a.$('resolution').value='0.7';a.$('resolution').oninput();assert(Math.abs(a.log.ratio-1.4)<1e-9);assert.equal(a.$('resolutionValue').textContent,'70%');assert.equal(setup(a.m.get('adachi-display-v1')).d.resolution,.7,'kept for the next visit');
 for(const raw of ['{x','null','7','{"resolution":"a"}'])assert.equal(setup(raw).d.resolution,1);assert.equal(setup('{"resolution":0}').d.resolution,.5);assert.equal(setup('{"resolution":4}').d.resolution,1);
 const run=(d,fps,seconds,playing=true)=>{for(let i=0;i<fps*seconds;i++)d.watch(1/fps,playing)};
 {const s=setup();run(s.d,60,30);assert.equal(s.log.slow,0);run(s.d,25,3);assert.equal(s.log.slow,0,'a short dip is ignored');run(s.d,25,13);assert.equal(s.log.slow,1);run(s.d,25,60);assert.equal(s.log.slow,1,'said once')}
 {const s=setup();run(s.d,20,60,false);for(let i=0;i<50;i++)s.d.watch(2,true);assert.equal(s.log.slow,0,'paused or hidden time does not count')}
 {const s=setup('{"resolution":0.5}');run(s.d,20,60);assert.equal(s.log.slow,0,'nothing left to lower')}
 createDisplay({},()=>({}),{storage:{getItem(){throw Error()},setItem(){throw Error()}}});
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['resolution','resolutionValue'])assert.equal(html.split(`id="${id}"`).length,2,id);
 console.log('PASS: render resolution setting and one-time slow hint');
})().catch(e=>{console.error(e);process.exit(1)});
