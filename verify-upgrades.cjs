const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const {createUpgrades,renderUpgradeScreen,UPGRADES,EVOLUTIONS,MAX_LEVEL}=await import('./dist/upgrades.js');
 let seed=5;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},near=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} should be ${b}`);
 const fresh=levels=>{const u=createUpgrades({random});u.reset();u.restore({levels:levels||{},pending:0});return u};
 // Without upgrades nothing changes.
 {const u=fresh();for(const s of ['normal','melee','kick','missile'])near(u.damage(s),1);near(u.interval,1);near(u.reloadRate,1);near(u.armor,1);near(u.speed,1);near(u.charge,1);assert.equal(u.mag(18),18);assert.equal(u.drain,0);assert.equal(u.update(99,1),0);assert(!u.reboot());u.hurt();assert(!u.takeCounter());assert.deepEqual(u.offers(),[]);assert.equal(u.choose(0),null)}
 // Offers: three different cards that stay put until one is taken.
 for(let run=0;run<300;run++){const u=fresh();let evolved=0;for(let n=0;n<11;n++){u.grant();const o=u.offers();assert.equal(o.length,3);assert.equal(new Set(o).size,3);assert.deepEqual(u.offers(),o);
   for(const id of o){if(id in EVOLUTIONS)for(const need of EVOLUTIONS[id].needs)assert(u.level(need)>=2);else assert(u.level(id)<MAX_LEVEL)}
   const c=u.choose(Math.floor(random()*3));if(c.evolved)evolved++;assert.equal(u.pending,0)}}
 // Playing toward a combination reaches it well within one run.
 let reached=0;for(let run=0;run<200;run++){const u=fresh();for(let n=0;n<11;n++){u.grant();const o=u.offers(),e=o.findIndex(id=>id in EVOLUTIONS),s=o.findIndex(id=>u.level(id)>0||Object.values(EVOLUTIONS).some(v=>v.needs.includes(id)&&v.needs.some(x=>u.level(x)>0)));u.choose(e>=0?e:Math.max(0,s))}if(Object.keys(EVOLUTIONS).some(u.has))reached++}
 assert(reached>=190,`deliberate builds evolve (${reached}/200)`);
 // A full set runs dry without breaking.
 {const u=fresh();let n=0;for(;n<60;n++){u.grant();if(!u.pending)break;u.choose(0)}assert.equal(n,Object.keys(UPGRADES).length*MAX_LEVEL+Object.keys(EVOLUTIONS).length);assert.equal(u.pending,0)}
 // Stage restarts and checkpoints.
 {const u=fresh({power:1});u.grant();u.markStage();const o=u.offers();u.choose(0);const snap=u.snapshot();u.grant();u.choose(0);u.restore(snap);assert.deepEqual(u.snapshot(),snap);u.restart();assert.equal(u.pending,1);assert.equal(u.level('power'),1);u.reset();u.restart();assert.equal(u.summary(),'')}
 // Effects.
 {const u=fresh({power:3,mag:3,blade:2,warhead:1,rate:1,reload:2,armor:3});near(u.damage('normal'),1.45);near(u.damage('kick'),1.7);near(u.damage('missile'),1.2);assert.equal(u.mag(18),35);assert.equal(u.mag(5),10);near(u.interval,1/1.12);near(u.reloadRate,1.5);near(u.armor,.76)}
 {const u=fresh({rush:1});u.reloaded();near(u.interval,1/1.5);u.update(4.1,100);near(u.interval,1)}
 {const u=fresh({counter:1});u.hurt();assert(u.takeCounter());assert(!u.takeCounter());u.hurt();assert(!u.takeCounter());u.update(5.1,100);u.hurt();assert(u.takeCounter())}
 {const u=fresh({reboot:1});assert(u.reboot());assert(!u.reboot());u.restore(u.snapshot());assert(u.reboot(),'one per sortie');u.markStage();assert(u.reboot(),'and again in the next district')}
 {const u=fresh({repair:2});let hp=20;for(let i=0;i<140;i++)hp+=u.update(.04,hp);assert.equal(hp,20);for(let i=0;i<900;i++)hp+=u.update(.04,hp);near(hp,55);u.hurt();assert.equal(u.update(.04,30),0);assert.equal(u.update(9,0),0,'never revives')}
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['upgradeScreen','upgradeReason','upgradeBuild','upgradeLeft',...[0,1,2].flatMap(i=>['Card','Branch','Name','Level','Text','Hint'].map(k=>'upgrade'+k+i))])assert.equal(html.split(`id="${id}"`).length,2,id);
 {const els={},$=id=>els[id]??={dataset:{}},u=fresh({power:1,mag:2});u.restore({levels:{power:1,mag:2},pending:1,offer:['power','drain']});renderUpgradeScreen(u,$);assert($('upgradeCard2').hidden);assert.equal($('upgradeLevel0').textContent,'Lv 2 / 3');assert($('upgradeHint0').textContent.includes('貫通弾'));assert.equal($('upgradeText0').textContent,'射撃のダメージ +15% → +30%');assert.equal($('upgradeText1').textContent,'近接攻撃で倒したときのHP +3')}
 // Every card tells the truth: the number shown is the effect it has.
 for(const [id,read] of Object.entries({power:u=>u.damage('normal')-1,rate:u=>1/u.interval-1,mag:u=>u.mag(100)/100-1,reload:u=>u.reloadRate-1,blade:u=>u.damage('melee')-1,armor:u=>u.armor-1,legs:u=>u.speed-1,charge:u=>u.charge-1,warhead:u=>u.damage('missile')-1}))for(let n=1;n<=MAX_LEVEL;n++){const u=fresh({[id]:n-1}),shown=u.describe(id).text.match(/([+−])(\d+)%$/);near((shown[1]==='+'?1:-1)*shown[2]/100,+read(fresh({[id]:n})).toFixed(6))}
 // The choice is never optional or hidden behind a key.
 assert(!/upgradePrompt|upgradeLater|KeyF/.test(html+fs.readFileSync(path.join(__dirname,'dist/mission-game.js'),'utf8')))
 console.log('PASS: upgrade offers, evolutions, effects and checkpoints');
})().catch(e=>{console.error(e);process.exit(1)});
