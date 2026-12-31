const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const {createGuide,GUIDE_STEPS,needsKeyboardNote}=await import('./dist/guide.js');
 const memory=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}},page=()=>{const els={};return id=>els[id]??={dataset:{},hidden:true}};
 const run=(g,seconds,signals)=>{for(let i=0;i<Math.round(seconds/.04);i++)g.update(.04,signals)};
 const store=memory(),$=page(),g=createGuide($,store);run(g,.04,{});assert.equal($('guide').hidden,false);assert.equal(g.step,'move');
 run(g,3,{shoot:true});assert.equal(g.step,'move','steps come in order');run(g,.4,{move:true});assert.equal(g.step,'move','a tap is not enough');
 for(const s of GUIDE_STEPS){assert.equal(g.step,s.id);assert.equal($('guideKey').textContent,s.key);run(g,.85,{[s.id]:true});assert.equal($('guide').dataset.ok,'yes');run(g,1,{})}
 assert(g.done);assert($('guide').hidden);assert(createGuide(page(),store).done,'shown only once');
 // It steps aside during pauses, vehicles and while the map is open, and never lingers.
 {const $=page(),g=createGuide($,memory());run(g,1,{});run(g,.04,null);assert($('guide').hidden);run(g,300,null);assert(!g.done,'time only counts while playing');run(g,.04,{covered:true});assert($('guide').hidden);run(g,101,{});assert(g.done)}
 createGuide(page(),null).update(.04,{});createGuide(page(),{getItem(){throw Error()},setItem(){throw Error()}}).update(.04,{});
 const media=(coarse,fine)=>q=>({matches:q.includes('coarse')?coarse:fine});assert.equal(needsKeyboardNote(media(true,false)),true);assert.equal(needsKeyboardNote(media(true,true)),false);assert.equal(needsKeyboardNote(media(false,true)),false);assert.equal(needsKeyboardNote(undefined),false);
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['guide','guideKey','guideText','guideCount','keyboardNote'])assert.equal(html.split(`id="${id}"`).length,2,id);
 console.log('PASS: first-run guide order, one-time display, timeout and keyboard note');
})().catch(e=>{console.error(e);process.exit(1)});
