import {STAGE_COUNT,SURVIVORS_PER_STAGE,formatTime} from './campaign.js';

// What stays between visits: which districts are open, the best of each, who was brought home, and the build Rei arrives with.
const KEY='adachi-progress-v1',LAST=STAGE_COUNT-1;
const number=(v,max=1e9)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0;

// People first, then speed and fighting. Every part has a ceiling, so waiting for more enemies never pays.
export function stageScore({rescued=0,kills=0,headshots=0,time=0,retries=0}){
 return Math.round(Math.min(SURVIVORS_PER_STAGE,rescued)*3000+Math.min(100,kills)*30+Math.min(50,headshots)*20+Math.max(0,900-time)*5+Math.max(0,1500-retries*500));
}
// The same idea as the rank of a whole run: rescue without falling.
export function stageRank({rescued=0,retries=0}){return rescued>=3&&!retries?'S':rescued>=2&&retries<=1?'A':rescued>=1?'B':'C'}
const ORDER='SABC';
function defaultStorage(){try{return globalThis.localStorage??null}catch{return null}}

export function createProgress(storage=defaultStorage(),{finishedBefore=false}={}){
 let unlocked=1,normal=[],easy=[],people=[],builds=[];
 const readRecord=r=>r&&ORDER.includes(r.rank)&&r.rank?{score:number(r.score),time:number(r.time),rescued:number(r.rescued,SURVIVORS_PER_STAGE),kills:number(r.kills),rank:r.rank,clears:number(r.clears)}:null;
 const readBuild=b=>{const levels={};for(const [k,v] of Object.entries(b?.levels||{}))if(Number.isInteger(v)&&v>0)levels[k]=Math.min(3,v);return{levels,pending:Math.floor(number(b?.pending,20))}};
 const each=(list,read)=>Array.from({length:STAGE_COUNT},(_,i)=>list?.[i]?read(list[i]):null);
 let saved=null;try{saved=JSON.parse(storage?.getItem(KEY)||'null')}catch{}
 unlocked=Math.max(1,Math.floor(number(saved?.unlocked,STAGE_COUNT)));normal=each(saved?.normal,readRecord);easy=each(saved?.easy,readRecord);people=each(saved?.people,p=>Array.from({length:SURVIVORS_PER_STAGE},(_,i)=>p[i]==='saved'?'saved':'lost'));builds=each(saved?.builds,readBuild);
 // Whoever finished the game before this record existed has already been everywhere.
 if(finishedBefore)unlocked=STAGE_COUNT;
 const save=()=>{try{storage?.setItem(KEY,JSON.stringify({unlocked,normal,easy,people,builds}))}catch{}};
 const count=p=>p?p.filter(x=>x==='saved').length:-1,strength=b=>b?Object.values(b.levels).reduce((n,v)=>n+v,0)+b.pending:-1,list=isEasy=>isEasy?easy:normal;
 return{
  get unlocked(){return unlocked},
  record:(i,isEasy=false)=>list(isEasy)[i]||null,
  // The people brought home on the best visit to each district.
  fates:()=>people.map(p=>p?[...p]:[]),
  // The strongest build this district was ever reached with; without one, the choices a run would have given by then.
  build:i=>i?builds[i]?{levels:{...builds[i].levels},pending:builds[i].pending}:{levels:{},pending:Math.min(12,i*3)}:{levels:{},pending:0},
  totals(isEasy=false){const stages=list(isEasy).slice(),sum=k=>stages.reduce((n,s)=>n+(s?s[k]:0),0);return{stages,score:sum('score'),rescued:sum('rescued'),kills:sum('kills'),time:sum('time'),headshots:0,retries:0,failedTime:0,cleared:stages.filter(Boolean).length}},
  clear(i,result,{easy:isEasy=false,fates=[],build=null}={}){
   const records=list(isEasy),old=records[i],score=stageScore(result),rank=stageRank(result),better={score:!old||score>old.score,time:!old||result.time<old.time,rescued:!old||result.rescued>old.rescued,rank:!old||ORDER.indexOf(rank)<ORDER.indexOf(old.rank)};
   records[i]={score:Math.max(score,old?.score||0),time:old?Math.min(old.time,result.time):result.time,rescued:Math.max(result.rescued,old?.rescued||0),kills:Math.max(result.kills||0,old?.kills||0),rank:better.rank?rank:old.rank,clears:(old?.clears||0)+1};
   const came=Array.from({length:SURVIVORS_PER_STAGE},(_,n)=>fates[n]==='saved'?'saved':'lost');if(count(came)>count(people[i]))people[i]=came;
   const opened=i<LAST&&unlocked<i+2;if(opened)unlocked=i+2;
   if(build&&i<LAST){const b=readBuild(build);if(strength(b)>strength(builds[i+1]))builds[i+1]=b}
   save();return{score,rank,first:!old,better,opened};
  }
 };
}

// Where to go on: the first open district not cleared yet at this difficulty.
export function nextStage(progress,easy){for(let i=0;i<progress.unlocked;i++)if(!progress.record(i,easy))return i;return null}

// Five street plates along one line. `next` is the district to go on to.
export function renderStageSelect($,{stages,progress,easy,next=null,best=null}){
 for(let i=0;i<STAGE_COUNT;i++){
  const card=$('stageCard'+i),r=progress.record(i,easy),open=i<progress.unlocked,[roman,place]=stages[i].name.split(' / ');
  card.disabled=!open;card.dataset.open=open?'yes':'no';card.dataset.next=i===next?'yes':'no';card.dataset.cleared=r?'yes':'no';
  $('stageCardName'+i).textContent=place;$('stageCardRoman'+i).textContent=roman;
  $('stageCardTag'+i).textContent=!open?'封鎖中':i===next?'次の地区':r?'':'未クリア';
  $('stageCardRank'+i).textContent=r?r.rank:'';$('stageCardScore'+i).textContent=r?r.score.toLocaleString('ja-JP'):'—';$('stageCardTime'+i).textContent=r?formatTime(r.time):'—';$('stageCardRescued'+i).textContent=r?`${r.rescued} / ${SURVIVORS_PER_STAGE}`:'—';
  $('stageCardGo'+i).textContent=!open?'前の地区をクリアすると開く':r?'再挑戦する':'出撃する';
  card.ariaLabel=!open?`${place}、封鎖中`:r?`${place}、ランク${r.rank}、スコア${r.score}、再挑戦する`:`${place}、出撃する`;
 }
 const t=progress.totals(easy);$('stageTotal').textContent=t.cleared?`合計スコア ${t.score.toLocaleString('ja-JP')}　救助 ${t.rescued} / ${STAGE_COUNT*SURVIVORS_PER_STAGE}`:'';
 $('stageRun').textContent=best?`通しの最高ランク ${best.rank}　最速 ${formatTime(best.time)}`:'渋谷から足立区まで続けてクリアすると、通しのランクが付きます。';
}