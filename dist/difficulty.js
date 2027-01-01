// NORMAL is the original balance. EASY softens damage and gives rescues more time.
export const DIFFICULTIES={
 normal:{id:'normal',label:'NORMAL',damage:1,rescueTime:20,note:'標準の難しさ'},
 easy:{id:'easy',label:'EASY',damage:.5,rescueTime:32,note:'受けるダメージが半分・救助の制限時間が長い'}
};
const STORAGE_KEY='adachi-difficulty-v1';
function defaultStorage(){try{return globalThis.localStorage??null}catch{return null}}

export function createDifficulty(storage=defaultStorage()){
 let current=DIFFICULTIES.normal;
 try{if(storage?.getItem(STORAGE_KEY)==='easy')current=DIFFICULTIES.easy}catch{}
 return{
  get id(){return current.id},get easy(){return current.id==='easy'},get label(){return current.label},get note(){return current.note},
  get damage(){return current.damage},get rescueTime(){return current.rescueTime},
  set(id){current=id==='easy'?DIFFICULTIES.easy:DIFFICULTIES.normal;try{storage?.setItem(STORAGE_KEY,current.id)}catch{}}
 };
}

// Chosen on the title screen; also changeable from PAUSE without losing progress.
export function bindDifficulty(difficulty,$,onChange=()=>{}){
 function show(){
  for(const [id,button] of [['normal',$('modeNormal')],['easy',$('modeEasy')],['normal',$('stageNormal')],['easy',$('stageEasy')]])button.ariaPressed=String(difficulty.id===id);
  $('modeNote').textContent=difficulty.note;$('pauseEasy').checked=difficulty.easy;
 }
 function choose(id){difficulty.set(id);show();onChange(difficulty)}
 $('modeNormal').onclick=$('stageNormal').onclick=()=>choose('normal');$('modeEasy').onclick=$('stageEasy').onclick=()=>choose('easy');
 $('pauseEasy').onchange=()=>choose($('pauseEasy').checked?'easy':'normal');
 show();
}
