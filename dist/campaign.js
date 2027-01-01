// Run-wide results across the five districts: totals, rank and best records.
export const STAGE_COUNT=5,SURVIVORS_PER_STAGE=3,MAX_RESCUED=STAGE_COUNT*SURVIVORS_PER_STAGE;
// Rank rewards the mission's purpose: rescuing survivors without falling.
export const RANKS=[{rank:'S',rescued:15,retries:0},{rank:'A',rescued:12,retries:1},{rank:'B',rescued:8,retries:3}];
// v1 held records of the three-district version; they can't be compared, so they stay where they are, unread.
const RANK_ORDER='SABC',STORAGE_KEY='adachi-campaign-best-v2',EASY_KEY='adachi-campaign-best-easy-v2';

export function rankFor({rescued,retries}){for(const r of RANKS)if(rescued>=r.rescued&&retries<=r.retries)return r.rank;return 'C'}
export function formatTime(seconds){const s=Math.max(0,Math.floor(seconds));return `${Math.floor(s/60)}分${String(s%60).padStart(2,'0')}秒`}

// Plain text for posting a finished run.
export function shareText({rank,easy,totals},ending){return `ADACHI OF THE DEAD をクリア！\nRANK ${rank}${easy?'（EASY）':''}・救助 ${totals.rescued}/${MAX_RESCUED}・討伐 ${totals.kills}・${formatTime(totals.time)}\n結末「${ending}」\nhttps://cma-1982.github.io/rei-pop-patrol/`}

function defaultStorage(){try{return globalThis.localStorage??null}catch{return null}}

export function createCampaign(storage=defaultStorage()){
 let stages=[],retries=0,failedTime=0,valid=true,easy=false,attempt={retries:0,failedTime:0,easy:false};const key=()=>easy?EASY_KEY:STORAGE_KEY;
 function reset(startEasy=false){stages=[];retries=0;failedTime=0;valid=true;easy=startEasy;attempt={retries:0,failedTime:0,easy:startEasy}}
 function loadBest(which=key()){try{const raw=storage?.getItem(which);if(!raw)return null;const b=JSON.parse(raw);return b&&RANK_ORDER.includes(b.rank)?b:null}catch{return null}}
 function saveBest(best){try{storage?.setItem(key(),JSON.stringify(best));return true}catch{return false}}
 function totals(){
  const cleared=stages.filter(Boolean);
  const sum=key=>cleared.reduce((n,s)=>n+s[key],0);
  return {stages:stages.slice(),kills:sum('kills'),headshots:sum('headshots'),rescued:sum('rescued'),stageTime:sum('time'),failedTime,time:sum('time')+failedTime,retries,cleared:cleared.length};
 }
 return {
  reset,
  // Warps and test runs never count toward records.
  invalidate(){valid=false},
  // Any use of EASY moves the whole run to the EASY records.
  useEasy(){easy=true;attempt.easy=true},
  // One visit to one district, for its own record.
  enterStage(startEasy=false){attempt={retries:0,failedTime:0,easy:startEasy};if(startEasy)easy=true},
  get attempt(){return{...attempt}},
  get valid(){return valid},
  recordFailure(){retries++;attempt.retries++},
  addFailedTime(seconds){if(Number.isFinite(seconds)&&seconds>0){failedTime+=seconds;attempt.failedTime+=seconds}},
  recordClear(index,{kills=0,headshots=0,rescued=0,time=0}={}){stages[index]={kills,headshots,rescued:Math.min(SURVIVORS_PER_STAGE,rescued),time}},
  totals,
  best:(wantEasy=easy)=>loadBest(wantEasy?EASY_KEY:STORAGE_KEY),
  finishedBefore:()=>!!(loadBest(STORAGE_KEY)||loadBest(EASY_KEY)),
  // Called on the final clear. Saves bests only for a complete, untouched run.
  complete(){
   const t=totals(),full=t.cleared===STAGE_COUNT&&stages.length===STAGE_COUNT;
   if(!valid||!full)return {recorded:false,easy,totals:t,best:loadBest()};
   const rank=rankFor(t),prev=loadBest(),best={...(prev||{})},newRecords={rank:false,time:false,rescued:false};
   if(!prev||RANK_ORDER.indexOf(rank)<RANK_ORDER.indexOf(prev.rank)){best.rank=rank;newRecords.rank=true}
   if(!prev||!(t.time>=prev.time)){best.time=t.time;newRecords.time=true}
   if(!prev||t.rescued>(prev.rescued??-1)){best.rescued=t.rescued;newRecords.rescued=true}
   best.runs=(prev?.runs||0)+1;
   saveBest(best);
   return {recorded:true,easy,rank,totals:t,best,newRecords};
  }
 };
}
