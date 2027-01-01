// Rei's upgrades: one choice of three per rescue and per cleared district. The game stops for each choice.
// Raising two particular upgrades to level 2 unlocks an evolution that changes how she fights.
export const MAX_LEVEL=3,NEED=2;
export const UPGRADES={
 power:{branch:'射撃',label:'徹甲弾',text:'射撃のダメージ',step:15,unit:'%'},
 rate:{branch:'射撃',label:'高速薬室',text:'連射の速さ',step:12,unit:'%'},
 mag:{branch:'射撃',label:'拡張弾倉',text:'装弾数',step:30,unit:'%'},
 reload:{branch:'射撃',label:'急速装填',text:'装填の速さ',step:25,unit:'%'},
 blade:{branch:'近接',label:'近接出力',text:'近接攻撃のダメージ',step:35,unit:'%'},
 drain:{branch:'近接',label:'熱回収',text:'近接攻撃で倒したときのHP',step:3,unit:''},
 armor:{branch:'機体',label:'複合装甲',text:'受けるダメージ',step:-8,unit:'%'},
 legs:{branch:'機体',label:'脚部モーター',text:'移動の速さ',step:6,unit:'%'},
 repair:{branch:'機体',label:'自己修復',text:'6秒間ダメージがなければ、HPを徐々に回復',levels:['HP40まで','HP55まで','HP70まで']},
 charge:{branch:'ミサイル',label:'充填回路',text:'ミサイルの充填',step:20,unit:'%'},
 warhead:{branch:'ミサイル',label:'強化弾頭',text:'ミサイルのダメージ',step:20,unit:'%'}
};
export const EVOLUTIONS={
 pierce:{branch:'進化',label:'貫通弾',needs:['power','mag'],text:'弾が敵を1体貫通し、後ろの敵にも当たる（大型ボスは除く）'},
 chain:{branch:'進化',label:'放電弾',needs:['rate','charge'],text:'命中すると、近くの敵1体に半分のダメージが走る'},
 rush:{branch:'進化',label:'加速装填',needs:['reload','legs'],text:'装填の完了から4秒間、連射が1.5倍になる'},
 counter:{branch:'進化',label:'反撃装甲',needs:['armor','blade'],text:'攻撃を受けると、まわりの敵を弾き飛ばす（5秒に1回）'},
 reboot:{branch:'進化',label:'再起動',needs:['repair','drain'],text:'HPが0になっても、1回だけHP50で立ち上がる（出撃ごと）'}
};
const amount=(u,level)=>(u.step<0?'−':'+')+Math.abs(u.step*level)+u.unit;
const ALL={...UPGRADES,...EVOLUTIONS},SHOT=new Set(['normal']),MELEE=new Set(['melee','kick']);

export function createUpgrades({random=Math.random}={}){
 let levels={},pending=0,offer=null,base=null,rushLeft=0,counterWait=0,counterDue=false,calm=0,rebooted=false;
 const lv=id=>levels[id]||0,has=id=>lv(id)>0;
 const ready=id=>!has(id)&&EVOLUTIONS[id].needs.every(n=>lv(n)>=NEED);
 const pick=list=>list.splice(Math.floor(random()*list.length),1)[0];
 function makeOffer(){
  const evolved=Object.keys(EVOLUTIONS).filter(ready),open=Object.keys(UPGRADES).filter(id=>lv(id)<MAX_LEVEL),out=[];
  if(evolved.length)out.push(pick(evolved));
  // One card continues something already started, so a combination can be built on purpose.
  const started=open.filter(id=>has(id)&&Object.values(EVOLUTIONS).some(e=>e.needs.includes(id))).flatMap(id=>Object.entries(EVOLUTIONS).filter(([k,e])=>!has(k)&&e.needs.includes(id)).flatMap(([,e])=>e.needs)).filter(id=>lv(id)<NEED&&open.includes(id));
  if(started.length){const id=pick([...new Set(started)]);out.push(id);open.splice(open.indexOf(id),1)}
  while(out.length<3&&open.length){const fresh=open.filter(id=>!out.some(o=>ALL[o].branch===UPGRADES[id].branch)),id=pick(fresh.length?[...fresh]:[...open]);out.push(id);open.splice(open.indexOf(id),1)}
  return out;
 }
 const copy=()=>({levels:{...levels},pending,offer:offer&&[...offer]});
 function load(s){levels={...(s?.levels||{})};pending=s?.pending||0;offer=s?.offer?[...s.offer]:null;rushLeft=0;counterWait=0;counterDue=false;calm=0;rebooted=false}
 return{
  level:lv,has,get pending(){return pending},
  reset(){load(null);base=copy()},
  grant(){if(Object.keys(UPGRADES).some(id=>lv(id)<MAX_LEVEL)||Object.keys(EVOLUTIONS).some(ready))pending++},
  // A district's restart returns to the build it began with; checkpoints keep their own copy.
  markStage(){base=copy();rebooted=false},restart(){load(base)},snapshot:copy,restore:load,
  offers(){if(!pending)return[];offer??=makeOffer();if(!offer.length)pending=0;return[...offer]},
  choose(i){const id=this.offers()[i];if(!id)return null;levels[id]=lv(id)+1;pending--;offer=null;return{id,...ALL[id],level:lv(id),evolved:id in EVOLUTIONS}},
  describe(id){const u=ALL[id],next=lv(id)+1,evolution=id in EVOLUTIONS;
   return{id,branch:u.branch,label:u.label,text:u.step?`${u.text} ${next>1?amount(u,next-1)+' → ':''}${amount(u,next)}`:u.text+(u.levels?`（${u.levels[next-1]}）`:''),evolution,level:evolution?'EVOLUTION':`Lv ${next} / ${MAX_LEVEL}`,
    hint:evolution?'':Object.entries(EVOLUTIONS).filter(([k,e])=>!has(k)&&e.needs.includes(id)).map(([,e])=>`${e.needs.map(n=>`${UPGRADES[n].label} ${Math.min(NEED,lv(n)+(n===id?1:0))}/${NEED}`).join(' ＋ ')} → ${e.label}`)[0]||''}},
  summary(){return Object.keys(ALL).filter(has).map(id=>id in EVOLUTIONS?`【${ALL[id].label}】`:`${ALL[id].label} ${lv(id)}`).join('・')},
  damage(source){return SHOT.has(source)?1+.15*lv('power'):MELEE.has(source)?1+.35*lv('blade'):source==='missile'?1+.2*lv('warhead'):1},
  mag:base=>Math.ceil(base*(1+.3*lv('mag'))-1e-9),
  get interval(){return 1/((1+.12*lv('rate'))*(rushLeft>0?1.5:1))},
  get reloadRate(){return 1+.25*lv('reload')},get armor(){return 1-.08*lv('armor')},get speed(){return 1+.06*lv('legs')},get charge(){return 1+.2*lv('charge')},get drain(){return 3*lv('drain')},
  reloaded(){if(has('rush'))rushLeft=4},
  hurt(){calm=0;if(has('counter')&&counterWait<=0){counterWait=5;counterDue=true}},
  takeCounter(){const due=counterDue;counterDue=false;return due},
  reboot(){if(!has('reboot')||rebooted)return false;rebooted=true;return true},
  // Returns the HP regained this frame.
  update(dt,hp){rushLeft=Math.max(0,rushLeft-dt);counterWait=Math.max(0,counterWait-dt);calm+=dt;const cap=[0,40,55,70][lv('repair')];return cap&&calm>=6&&hp>0&&hp<cap?Math.min(cap-hp,dt*3):0}
 };
}

export function renderUpgradeScreen(upgrades,$){
 const cards=upgrades.offers();
 for(let i=0;i<3;i++){const el=$('upgradeCard'+i),id=cards[i];el.hidden=!id;if(!id)continue;const d=upgrades.describe(id);
  el.dataset.evolution=d.evolution?'yes':'no';$('upgradeBranch'+i).textContent=d.branch;$('upgradeName'+i).textContent=d.label;$('upgradeLevel'+i).textContent=d.level;$('upgradeText'+i).textContent=d.text;$('upgradeHint'+i).textContent=d.hint}
 $('upgradeBuild').textContent=upgrades.summary()?'現在の強化：'+upgrades.summary():'まだ強化はありません。';$('upgradeLeft').textContent=upgrades.pending>1?`残り ${upgrades.pending} 回`:'';
}
