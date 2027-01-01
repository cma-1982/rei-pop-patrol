const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const {createStory,PEOPLE,PROLOGUE,PROLOGUE_DURATION,TRAVEL_DURATION}=await import('./dist/story.js');
 const setup=()=>{const els={},$=id=>els[id]??={hidden:true};const s=createStory($);
  const hear=(seconds=40)=>{const heard=[];let last='';for(let i=0;i<seconds/.1;i++){s.update(.1,true);const t=$('radioCall').hidden?'':$('radioWho').textContent+'：'+$('radioText').textContent;if(t&&t!==last)heard.push(t);last=t}return heard.join('\n')};
  return{s,$,hear}};
 assert.deepEqual(PEOPLE.map(p=>p.length),[3,3,3,3,3]);assert.equal(new Set(PEOPLE.flat().map(p=>p.name)).size,15);
 const {s,$,hear}=setup();s.reset();s.enter(0);assert(hear().includes('臨時放送：渋谷'));assert($('radioCall').hidden,'the line leaves by itself');
 for(let i=0;i<3;i++){s.call(0,i);assert(hear().includes(PEOPLE[0][i].call));s.resolve(0,i,i!==1);const h=hear();assert(h.includes(i===1?PEOPLE[0][1].lost:PEOPLE[0][i].thanks))}
 assert.deepEqual(s.names(0,true),['ミナ','ハル']);assert.equal(s.roll(0),'迎えた人　ミナ・ハル\n届かなかった声　タクミ');
 // A new event replaces the old talk; hidden time does not use lines up.
 s.call(0,0);s.resolve(0,0,true);s.update(.1,false);assert($('radioCall').hidden);for(let i=0;i<500;i++)s.update(.1,false);assert(hear().startsWith('ミナ：'+PEOPLE[0][0].thanks));
 // Checkpoints bring outcomes back; a full restart forgets them.
 const snap=s.snapshot(0);s.enter(0);assert.deepEqual(s.names(0,true),[]);assert(hear().includes('もう一度'));s.restore(0,snap);s.resolve(0,1,true);assert.deepEqual(snap[1],'lost','the snapshot is a copy');s.restore(0,snap);assert.deepEqual(s.names(0,true),['ミナ','ハル']);
 // Travel reads out the names, then Akari introduces herself.
 const travel=(st,stage)=>{const out=[];for(let t=0;t<=TRAVEL_DURATION;t+=.1){const l=st.travelLine(stage,t);if(out.at(-1)!==l.text)out.push(l.text)}return out.join('\n')};
 assert(travel(s,0).includes('ミナさん、ハルさん'));assert(travel(s,0).includes('2人が'));assert(travel(s,0).includes('届かなかった声'));assert(travel(s,1).includes('アカリです')&&travel(s,1).includes('まだ、ありません'));
 // Nagi's scene follows what happened to Haru.
 for(const [haru,want] of [['saved','待っています'],['lost','最後まで'],[undefined,'探します']]){const {s,hear}=setup();s.reset();if(haru)s.resolve(0,2,haru==='saved');s.enter(2);s.resolve(2,1,true);assert(hear().includes(want),String(haru))}
 {const {s,hear}=setup();s.reset();s.resolve(0,2,true);s.enter(2);s.resolve(2,1,false);assert(hear().includes('約束'))}
 // Rei's guidance waits for the talk to end, keeps only the newest step, and never repeats itself.
 {const {s,hear}=setup();s.reset();s.enter(0);s.guide('古い案内');s.guide('次の案内');const h=hear();assert(h.startsWith('臨時放送：')&&h.endsWith('足立レイ：次の案内')&&!h.includes('古い'));s.guide('A');s.guide('B');assert.equal(hear(),'足立レイ：B');s.call(0,0);s.guide('助けます');s.resolve(0,0,true);assert(!hear().includes('助けます'),'an outcome replaces the call')}
 // Boss: rescued people speak once; alone, Rei does. Danger is answered once.
 {const {s,hear}=setup();s.reset();s.enter(0);s.bossHalf(0);assert(hear().includes('止まれません'));s.bossHalf(0);assert.equal(hear(),'');s.bossDanger();assert(hear().includes('立って'));s.bossDanger();assert.equal(hear(),'')}
 {const {s,hear}=setup();s.reset();s.resolve(0,0,true);s.resolve(1,2,true);s.enter(2);s.resolve(2,2,false);s.enter(3);s.enter(4);hear();s.bossHalf(4);const h=hear();assert(h.includes('ミナ：')&&h.includes('レン：')&&!h.includes('アカリ：'));s.bossDanger();assert(!hear().includes('アカリ'),'a silent broadcast stays silent')}
 {const {s}=setup();s.reset();assert(s.epilogue().includes('周波数'));s.resolve(2,2,true);assert(s.epilogue().includes('おはようございます'));s.resolve(0,2,true);assert(!s.epilogue().includes('再会'));s.resolve(2,1,true);assert(s.epilogue().includes('再会'));s.reset();assert(s.epilogue().includes('周波数'))}
 assert.equal(s.prologueLine(0),PROLOGUE[0]);assert.equal(s.prologueLine(PROLOGUE_DURATION),PROLOGUE.at(-1));for(const i of [0,1,2,3,4])assert(s.bossLine(i));assert.equal(new Set([0,1,2,3,4].map(i=>s.bossLine(i))).size,5);
 // After Asakusa: with Akari saved she keeps broadcasting; without her Rei goes on alone, and nobody speaks for her.
 for(const alive of [true,false]){const {s,hear}=setup();s.reset();s.enter(2);s.resolve(2,2,alive);hear();for(const stage of [2,3]){const words=travel(s,stage);assert(words.includes(stage===2?'町田は、東京都です':'ただいま'));assert(!/undefined|null/.test(words));const who=new Set();for(let t=0;t<=TRAVEL_DURATION;t+=.1)who.add(s.travelLine(stage,t).who);assert.equal([...who].includes('アカリ'),alive,'who speaks on the way after '+stage);s.enter(stage+1);assert.equal(hear().includes('アカリ：'),alive,'who speaks in '+(stage+1));s.bossDanger();assert.equal(hear().includes('アカリ：'),alive)}}
 {const {s}=setup();s.reset();assert(!s.epilogue().includes('ヒナ'));s.resolve(4,2,true);assert(s.epilogue().includes('ヒナ'));assert.deepEqual(s.saved().map((v,i)=>v?i:-1).filter(i=>i>=0),[14]);assert.equal(s.saved().length,15)}
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['radioCall','radioWho','radioText','prologue','prologueWho','prologueText','bossCinematicLine','travelWho','travelText','endingEcho'])assert.equal(html.split(`id="${id}"`).length,2,id);
 console.log('PASS: story lines, survivor outcomes, checkpoints and epilogues');
})().catch(e=>{console.error(e);process.exit(1)});
