// Choosing a district: what is kept between visits, which districts open, and how each choice begins.
// The game is loaded by the same sandbox as verify-checkpoint.cjs.
const fs=require('fs'),path=require('path'),assert=require('assert'),AsyncFunction=(async()=>{}).constructor;
const head=fs.readFileSync(path.join(__dirname,'verify-checkpoint.cjs'),'utf8').replace(/\r\n/g,'\n').split('\n const t=context.test')[0].split('(async()=>{\n')[1].replace(/import\('\.\//g,"load('./");
const body=`
const t=context.test,run=s=>vm.runInContext(s,context),node=id=>run("$('"+id+"')"),state=()=>t.get().state;
const win=(saved,time=300)=>run("for(let i=0;i<3;i++)story.resolve(stageIndex,i,i<"+saved+");rescued="+saved+";kills=40;headshots=5;missionTime="+time+";state='playing';finish(true)");
// A first START goes straight into the story; only the first district is open.
node('start').onclick();assert.equal(state(),'prologue');assert.equal(run('progress.unlocked'),1);run('endPrologue()');
win(3);assert.equal(run('progress.unlocked'),2);assert(node('endtext').textContent.includes('スコア'));assert.equal(node('restart').textContent,'次の地区を選ぶ');
node('restart').onclick();assert.equal(state(),'select');assert(!node('stageSelect').hidden&&node('end').hidden);assert.equal(node('stageCard1').dataset.next,'yes');assert(node('stageCard2').disabled);assert.equal(node('stageCardRank0').textContent,'S');
run('launchStage(2)');assert.equal(state(),'select','a closed district stays closed');
// The next one continues the run, with its journey and its upgrade.
run("upgrades.restore({levels:{power:2},pending:0})");node('stageCard1').onclick();assert.equal(state(),'travel');run('travelTime=99');t.step(.04);assert.equal(state(),'playing');assert.equal(t.get().stageIndex,1);assert.equal(run('upgrades.level("power")'),2);assert.equal(run('upgrades.pending'),1);assert.equal(run('campaign.totals().cleared'),1);
// Falling counts against the district, and its clear time includes the lost attempt.
run("missionTime=70;finish(false,'x')");assert(!node('endSelect').hidden);node('restart').onclick();run("upgrades.restore({levels:{power:2,mag:1},pending:0})");win(3,200);assert.equal(run('progress.record(1).rank'),'A');assert.equal(run('progress.record(1).time'),270);
// Playing the first again is a run of its own, without the opening.
node('restart').onclick();node('stageCard0').onclick();assert.equal(state(),'playing');assert.equal(t.get().stageIndex,0);assert.equal(run('campaign.totals().cleared'),0);assert.equal(run('upgrades.level("power")'),0);
win(1,500);assert.equal(run('progress.record(0).rescued'),3,'a worse visit changes nothing');assert.equal(run('progress.record(0).rank'),'S');assert.equal(run('progress.record(0).time'),300);assert.equal(run('progress.record(0).clears'),2);assert.equal(run('progress.fates()[0].join()'),'saved,saved,saved');
// The third begins with the build and the people of the best visits.
node('restart').onclick();node('stageCard2').onclick();assert.equal(state(),'playing');assert.equal(t.get().stageIndex,2);assert.equal(run('upgrades.level("power")'),2);assert.equal(run('upgrades.level("mag")'),1);assert.equal(run('upgrades.pending'),1);assert.equal(run('story.saved().filter(Boolean).length'),6);
// PAUSE asks twice before it drops a visit.
t.pause();node('toSelect').onclick();assert.equal(state(),'paused');node('toSelect').onclick();assert.equal(state(),'select');
// EASY keeps its own records, and looking at them does not mark anything.
node('stageEasy').onclick();assert.equal(node('stageCardRank0').textContent,'');node('stageNormal').onclick();assert.equal(node('stageCardRank0').textContent,'S');assert.equal(run('campaign.attempt.easy'),false);
node('stageBack').onclick();assert.equal(state(),'intro');node('start').onclick();assert.equal(state(),'select','START offers the choice once something is open');
// The ending after separate visits counts everyone brought home, without a rank for a whole run.
for(const i of [2,3,4]){run("if(state==='won')openSelect()");run('launchStage('+i+')');if(state()==='travel'){run('travelTime=99');t.step(.04)}assert.equal(t.get().stageIndex,i);run("state='playing'");win(2)}
assert.equal(run('progress.unlocked'),5);assert(!node('ending').hidden);assert(node('shareResult').hidden);assert(node('endSummary').innerHTML.includes('12 / 15'));assert(node('endtitle').textContent.includes('突破'));assert.equal(run('campaign.best()'),null);
// Without a break from the first to the last it is a whole run.
run('openSelect();launchStage(0)');for(let i=0;i<5;i++){run("state='playing'");win(3);if(i<4){run('openSelect();launchStage('+(i+1)+');travelTime=99');t.step(.04)}}assert(!node('shareResult').hidden);assert(node('endtitle').textContent.includes('ランク S'));
// TEST MODE never touches the records.
const before=run('JSON.stringify(progress.totals())');run("returnToTitle();warpToTestLocation(0,'start')");win(3,1);assert.equal(run('JSON.stringify(progress.totals())'),before);assert.equal(node('restart').textContent,'次の地区へ');
`;
(async()=>{
 const {createProgress,stageScore,stageRank,nextStage}=await import('./dist/stage-select.js');const memory=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),raw:m}};
 // Rescues weigh most; waiting around never raises a score.
 assert(stageScore({rescued:3,time:800})>stageScore({rescued:1,time:300,kills:60}));assert(stageScore({rescued:3,kills:900,headshots:900,time:5000})<=stageScore({rescued:3,kills:100,headshots:50,time:900}));assert(stageScore({time:300})>stageScore({time:301}));assert(stageScore({retries:9})>=0);
 assert.deepEqual([[3,0],[3,1],[2,0],[2,2],[1,0],[0,0]].map(([rescued,retries])=>stageRank({rescued,retries})),['S','A','A','B','B','C']);
 // Everything survives a reload; the two difficulties stay apart; the strongest build is kept.
 {const store=memory(),p=createProgress(store);p.clear(0,{rescued:2,kills:30,time:400},{fates:['saved','lost','saved'],build:{levels:{power:2},pending:1}});p.clear(0,{rescued:1,kills:50,time:350},{fates:['lost','saved','lost'],build:{levels:{mag:1},pending:0}});p.clear(0,{rescued:3,kills:1,time:900},{easy:true,fates:['saved','saved','saved']});
  const q=createProgress(store);assert.equal(q.unlocked,2);const r=q.record(0);assert.deepEqual([r.rescued,r.kills,r.time,r.clears],[2,50,350,2]);assert.equal(q.record(0,true).rescued,3);assert.deepEqual(q.fates()[0],['saved','saved','saved']);assert.deepEqual(q.build(1),{levels:{power:2},pending:1});assert.equal(nextStage(q,false),1);assert.equal(nextStage(q,true),1);assert.deepEqual(q.build(0),{levels:{},pending:0})}
 // Players who finished an earlier version find everything open, with upgrades to choose.
 {const p=createProgress(memory(),{finishedBefore:true});assert.equal(p.unlocked,5);assert(p.build(4).pending>0);assert.equal(p.record(0),null)}
 // Broken or refused storage is not a problem.
 for(const raw of ['{bad','null','{"unlocked":99,"normal":[{"rank":"Z"}],"builds":[null,{"levels":{"power":99,"x":-1},"pending":1e9}],"people":5}']){const store=memory();store.setItem('adachi-progress-v1',raw);const p=createProgress(store);assert(p.unlocked>=1&&p.unlocked<=5);assert.equal(p.record(0),null);assert((p.build(1).levels.power||0)<=3&&p.build(1).pending<=20)}
 {const p=createProgress({getItem(){throw Error()},setItem(){throw Error()}});p.clear(0,{rescued:1,time:1});assert.equal(p.unlocked,2)}
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const n of ['shibuya','shinjuku','asakusa','machida','adachi']){assert(html.includes('stage-'+n+'.webp'));assert(fs.statSync(path.join(__dirname,'dist/stage-'+n+'.webp')).size<60000)}for(let i=0;i<5;i++)for(const k of ['','Name','Roman','Tag','Rank','Score','Time','Rescued','Go'])assert.equal(html.split('id="stageCard'+k+i+'"').length,2);
 const load=p=>import(p);await new AsyncFunction('require','__dirname','load','process',"const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');\n"+head+body)(require,__dirname,load,{...process,argv:[process.argv[0],'x'],env:process.env});
 console.log('PASS: stage scores, records, opening districts, continuing, replaying, endings and TEST MODE');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});