const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const {createDifficulty,bindDifficulty,DIFFICULTIES}=await import('./dist/difficulty.js'),{createCampaign}=await import('./dist/campaign.js'),{createVehicleBattle}=await import('./dist/vehicle-event.js');
 const memory=(entries=[])=>{const m=new Map(entries);return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
 // NORMAL keeps the original numbers.
 assert.equal(DIFFICULTIES.normal.damage,1);assert.equal(DIFFICULTIES.normal.rescueTime,20);assert(DIFFICULTIES.easy.damage<1&&DIFFICULTIES.easy.rescueTime>20);
 {const store=memory(),d=createDifficulty(store);assert.equal(d.id,'normal');d.set('easy');assert.equal(createDifficulty(store).id,'easy');d.set('nonsense');assert.equal(d.id,'normal')}
 for(const s of [null,{getItem(){throw Error()},setItem(){throw Error()}}]){const d=createDifficulty(s);d.set('easy');assert(d.easy)}
 // Title buttons and the PAUSE checkbox always agree.
 {const els={},$=id=>els[id]??={},d=createDifficulty(memory());let changed=0;bindDifficulty(d,$,()=>changed++);assert.equal($('modeNormal').ariaPressed,'true');$('modeEasy').onclick();assert($('pauseEasy').checked);assert.equal($('modeNormal').ariaPressed,'false');$('pauseEasy').checked=false;$('pauseEasy').onchange();assert.equal(d.id,'normal');assert.equal($('modeEasy').ariaPressed,'false');assert.equal(changed,2)}
 // EASY records never mix with NORMAL ones, even if EASY was used only briefly.
 {const store=memory(),run=(easy,switched)=>{const c=createCampaign(store);c.reset(easy);if(switched)c.useEasy();for(let i=0;i<5;i++)c.recordClear(i,{rescued:3,time:easy||switched?50:100});return c.complete()};
  assert.equal(run(false).easy,false);const e=run(false,true);assert.equal(e.easy,true);assert.equal(e.best.time,250);assert.equal(e.best.runs,1);const n=run(false);assert.equal(n.best.time,500);assert.equal(n.best.runs,2);assert.equal(run(true).best.runs,2)}
 // The gun truck takes scaled damage too.
 for(const scale of [1,.5]){let health=100,time=0;const canvas={addEventListener(){}},view=new Proxy({},{get:(_,k)=>k==='hit'?()=>null:()=>{}}),b=createVehicleBattle(canvas,{viewFactory:()=>view,onDamage:(n,h)=>health=h,getDamageScale:()=>scale});b.start();while(health===100&&time<12){b.update(.04);time+=.04}assert(Math.abs(health-(100-8*scale))<1e-9,`vehicle damage at ${scale}`)}
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['modeNormal','modeEasy','modeNote','pauseEasy'])assert.equal(html.split(`id="${id}"`).length,2,id);
 const game=fs.readFileSync(path.join(__dirname,'dist/mission-game.js'),'utf8');assert(game.includes('hp-amount*difficulty.damage'));assert(game.includes('encounterTime=difficulty.rescueTime'));
 console.log('PASS: difficulty choice, persistence, separate records and vehicle damage');
})().catch(e=>{console.error(e);process.exit(1)});
