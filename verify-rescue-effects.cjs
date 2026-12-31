const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const T=await import('./dist/vendor/three.module.js'),{createNavigator}=await import('./dist/navigation.js'),{createBossSupply,SUPPLY_SCHEDULE}=await import('./dist/boss-supply.js'),{ENDINGS,endingFor,createEndingScene}=await import('./dist/ending.js');
 // More rescues never slow the drone, and no rescue keeps the original timing.
 assert.deepEqual(SUPPLY_SCHEDULE[0],{first:18,interval:38});assert.equal(SUPPLY_SCHEDULE.length,4);
 for(let i=1;i<4;i++)assert(SUPPLY_SCHEDULE[i].first<SUPPLY_SCHEDULE[i-1].first&&SUPPLY_SCHEDULE[i].interval<SUPPLY_SCHEDULE[i-1].interval);
 const nav=createNavigator([],40),player=new T.Vector3();
 function run(count,seconds){let rescued=0,time=0;const at=[],supply=createBossSupply(new T.Scene(),nav,()=>{},()=>at.push(time),()=>rescued);supply.reset();rescued=count;for(let i=0;i<20;i++)supply.update(.1,player,false);for(let i=0;i<seconds*10;i++){time=i/10;supply.update(.1,player,true)}return at}
 // The count is read when the fight starts, so a boss retry that restores it afterwards still counts.
 for(let n=0;n<4;n++){const {first,interval}=SUPPLY_SCHEDULE[n],at=run(n,120);assert(Math.abs(at[0]-first)<.3,`first drone with ${n} rescued`);assert(Math.abs(at[1]-at[0]-interval-4)<.4,`drone interval with ${n} rescued`)}
 assert(run(3,120).length>run(0,120).length);assert(Math.abs(run(99,30)[0]-SUPPLY_SCHEDULE[3].first)<.3);
 // Every rescue total has one ending; the hint leads exactly to the next one.
 const ids=[];for(let n=0;n<=9;n++){const e=endingFor(n);ids.push(e.id);assert(e.title&&e.text);if(e.id==='all')assert.equal(e.hint,'');else{const need=+e.hint.match(/\d+/)[0];assert.notEqual(endingFor(n+need).id,e.id);assert.equal(endingFor(n+need-1).id,e.id)}if(n>0&&n<9)assert(e.text.includes(n+'人'))}
 assert.deepEqual(ids,['alone','ember','ember','promise','promise','promise','lights','lights','lights','all']);assert.equal(new Set(ids).size,ENDINGS.length);assert.equal(endingFor(undefined).id,'alone');assert.equal(endingFor(40).id,'all');
 // The scene draws exactly one figure per survivor (each has two eyes).
 for(const n of [0,1,5,9]){let eyes=0,color='';const ctx={set fillStyle(v){color=v;assert(/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(v),v)},fillRect(...a){assert(a.every(Number.isFinite));if(color==='#334151')eyes++},drawImage(){}},scene=createEndingScene({getContext:()=>ctx});scene.show(n);assert.equal(eyes,n*2)}
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['ending','endingScene','endingTitle','endingText','endingHint'])assert.equal(html.split(`id="${id}"`).length,2,id);
 console.log('PASS: rescues speed up supply drones and choose the ending');
})().catch(e=>{console.error(e);process.exit(1)});
