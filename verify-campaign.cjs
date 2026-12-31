const assert=require('assert');
(async()=>{
 const {createCampaign,rankFor,formatTime,shareText,MAX_RESCUED}=await import('./dist/campaign.js');
 const memory=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),raw:m}};
 assert.equal(MAX_RESCUED,9);
 assert.equal(rankFor({rescued:9,retries:0}),'S');
 assert.equal(rankFor({rescued:9,retries:1}),'A','a single retry drops S to A');
 assert.equal(rankFor({rescued:7,retries:1}),'A');
 assert.equal(rankFor({rescued:6,retries:0}),'B');
 assert.equal(rankFor({rescued:5,retries:3}),'B');
 assert.equal(rankFor({rescued:9,retries:4}),'C');
 assert.equal(rankFor({rescued:4,retries:0}),'C');
 assert.equal(formatTime(65.9),'1分05秒');
 {const totals={rescued:7,kills:120,time:605},s=shareText({rank:'A',easy:false,totals},'結末名');for(const part of ['RANK A・','救助 7/9','討伐 120','10分05秒','「結末名」','https://cma-1982.github.io/rei-pop-patrol/'])assert(s.includes(part),part);assert(!s.includes('EASY'));assert(shareText({rank:'S',easy:true,totals},'x').includes('RANK S（EASY）'))}

 // Totals add every district plus the time lost on failed attempts.
 const store=memory(),c=createCampaign(store);
 c.recordClear(0,{kills:20,headshots:5,rescued:3,time:300});
 c.recordFailure();c.addFailedTime(90);
 c.recordClear(1,{kills:25,headshots:8,rescued:2,time:400});
 c.recordClear(2,{kills:30,headshots:9,rescued:3,time:500});
 let t=c.totals();
 assert.deepEqual([t.kills,t.headshots,t.rescued,t.retries,t.cleared],[75,22,8,1,3]);
 assert.equal(t.time,1290,'stage time plus failed time');
 let r=c.complete();
 assert(r.recorded);assert.equal(r.rank,'A');
 assert.deepEqual(r.newRecords,{rank:true,time:true,rescued:true},'first run sets every record');
 assert.equal(JSON.parse(store.raw.get('adachi-campaign-best-v1')).runs,1);

 // A slower run with a better rank keeps the old best time.
 c.reset();for(let i=0;i<3;i++)c.recordClear(i,{kills:10,rescued:3,time:600});
 r=c.complete();assert.equal(r.rank,'S');
 assert.deepEqual(r.newRecords,{rank:true,time:false,rescued:true});
 assert.equal(r.best.time,1290);assert.equal(r.best.rescued,9);assert.equal(r.best.runs,2);

 // A worse, faster run only updates the time.
 c.reset();for(let i=0;i<3;i++)c.recordClear(i,{kills:5,rescued:1,time:100});
 r=c.complete();assert.equal(r.rank,'C');
 assert.deepEqual(r.newRecords,{rank:false,time:true,rescued:false});
 assert.equal(r.best.rank,'S');assert.equal(r.best.time,300);

 // Test-mode runs and partial runs never save.
 const before=store.raw.get('adachi-campaign-best-v1');
 c.reset();c.invalidate();for(let i=0;i<3;i++)c.recordClear(i,{rescued:3,time:1});
 assert.equal(c.complete().recorded,false);
 c.reset();c.recordClear(2,{rescued:3,time:1});
 assert.equal(c.complete().recorded,false,'warping to the last district is not a full run');
 assert.equal(store.raw.get('adachi-campaign-best-v1'),before);

 // Rescues per district are capped and broken storage is tolerated.
 const broken={getItem(){throw new Error('denied')},setItem(){throw new Error('denied')}};
 const d=createCampaign(broken);for(let i=0;i<3;i++)d.recordClear(i,{rescued:5,time:10});
 r=d.complete();assert.equal(r.totals.rescued,9);assert.equal(r.rank,'S');
 assert.equal(createCampaign(null).complete().recorded,false);
 const junk=memory();junk.setItem('adachi-campaign-best-v1','{not json');assert.equal(createCampaign(junk).best(),null);
 console.log('campaign results ok');
})().catch(e=>{console.error(e);process.exit(1)});
