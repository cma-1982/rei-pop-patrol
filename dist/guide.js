// First-run guide: one short instruction at a time, ticked off by doing it.
export const GUIDE_STEPS=[
 {id:'move',key:'WASD',text:'移動。マウスで見回す',hold:.8},
 {id:'shoot',key:'左クリック',text:'射撃。頭を狙うと効果的'},
 {id:'melee',key:'E / 右クリック',text:'近接攻撃。つかまれたときも'},
 {id:'dash',key:'SHIFT',text:'押しながら移動で走る',hold:.5},
 {id:'map',key:'M',text:'地図。◇のマークが目的地'}
];
const STORAGE_KEY='adachi-guide-done-v1',LIMIT=100,PRAISE=.9;
function defaultStorage(){try{return globalThis.localStorage??null}catch{return null}}

export function createGuide($,storage=defaultStorage()){
 let index=0,held=0,praise=0,time=0,done=false,shown='';
 try{done=storage?.getItem(STORAGE_KEY)==='yes'}catch{}
 function finish(){done=true;try{storage?.setItem(STORAGE_KEY,'yes')}catch{}}
 function render(visible){
  const step=GUIDE_STEPS[index],state=visible&&step?step.id+(praise>0?'!':''):'';if(state===shown)return;shown=state;
  $('guide').hidden=!state;if(!state)return;
  $('guideKey').textContent=step.key;$('guideText').textContent=step.text;$('guideCount').textContent=praise>0?'OK':`${index+1} / ${GUIDE_STEPS.length}`;$('guide').dataset.ok=praise>0?'yes':'no';
 }
 return{
  get done(){return done},get step(){return done?null:GUIDE_STEPS[index].id},
  // signals is null whenever the player is not free to act.
  update(dt,signals){
   if(done||!signals){render(false);return}
   time+=dt;
   if(praise>0){praise-=dt;if(praise<=0){index++;held=0;if(index>=GUIDE_STEPS.length)finish()}}
   else{const step=GUIDE_STEPS[index];held=signals[step.id]?held+dt:step.hold?held:0;if(signals[step.id]&&held>=(step.hold||0))praise=PRAISE;else if(time>=LIMIT)finish()}
   render(!done&&!signals.covered);
  }
 };
}

// The game needs a keyboard and mouse; say so on phones and tablets.
export function needsKeyboardNote(match=globalThis.matchMedia){try{return !!match&&match.call(globalThis,'(pointer: coarse)').matches&&!match.call(globalThis,'(any-pointer: fine)').matches}catch{return false}}
