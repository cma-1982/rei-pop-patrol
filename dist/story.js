// The night's story: nine named survivors, a broadcast from Asakusa, and who was reached in time.
// Lines are text only and never take control away during play.
export const TRAVEL_DURATION=9,PROLOGUE_DURATION=11;
const REI='足立レイ',ON_AIR='臨時放送',AKARI='アカリ';
const line=(who,text)=>({who,text}),rei=text=>line(REI,text);

export const PEOPLE=[
 [
  {name:'ミナ',call:'ここです……！ここに、います！',thanks:'本当に、来てくれた……',reply:'聞こえていましたから。',lost:'……声は、覚えています。',cheer:'負けないで！'},
  {name:'タクミ',call:'くそっ、配達どころじゃない！',thanks:'最後の荷物だ。あんたが持っていけ。',reply:'受け取りました。',lost:'届けるはずだった荷物は、私が運びます。',cheer:'まだいける！立て！'},
  {name:'ハル',call:'来るな……！姉ちゃん……！',thanks:'浅草に姉がいるんです。ナギっていいます。',reply:'探します。約束します。',lost:'最後に、お姉さんを呼んでいました。……伝えます。',cheer:'約束、したじゃないですか！'}
 ],[
  {name:'ユウジ',call:'誰か！まだ一人、残ってる！',thanks:'全部燃えたと思ってた。……まだ、人が来るんだな。',reply:'来ます。何度でも。',lost:'火は消えます。名前は、消しません。',cheer:'燃え尽きるなよ！'},
  {name:'サチ',call:'この鞄は渡せない……薬が入ってるの！',thanks:'手を見せて。……機械なのね。それでも、お大事に。',reply:'はい。大事にします。',lost:'薬の鞄は、避難所へ届けます。',cheer:'無茶しないで。でも、勝って！'},
  {name:'レン',call:'ギターじゃ、戦えねえよ……！',thanks:'朝になったら一曲弾くよ。聴きに来て。',reply:'必ず行きます。',lost:'曲は、聴けませんでした。',cheer:'一曲、まだ弾いてないぞ！'}
 ],[
  {name:'ゲン',call:'この提灯だけは、消させん！',thanks:'灯りがあれば、人は帰ってこられる。',reply:'では、消えないように守ります。',lost:'灯りは、まだ消えていません。',cheer:'灯りはここだ！'},
  {name:'ナギ',call:'まだ、ハルに会えてないのに……！',cheer:'あの子の分まで、お願い！'},
  {name:AKARI,call:'こちら浅草、臨時放送——もう、すぐそこまで……！',thanks:'放送、聞いてくれてたんだ。',reply:'はい。最初の一言から。',lost:'放送が、止まりました。……最後まで、聞こえていました。',cheer:'聞こえていますか。みんな、ここにいます！'}
 ]
];
const HARU=[0,2],NAGI=[2,1],VOICE=[2,2];
const BOSS_LINES=['信号は、赤のまま。……通してもらいます。','背中に、街が残っている。……もう、下ろしていいんです。','この空は、朝のために空けてください。'];
const FAREWELLS=['……おやすみなさい。','……重かったでしょう。おやすみなさい。','……東の空が、明るくなってきました。'];
export const PROLOGUE=[line('','午前0時。東京から、街の音が消えた。'),line('','ただひとつ、電波だけが残っていた。'),line(ON_AIR,'……こちら浅草。聞こえている人は、いますか。'),rei('聞こえています。今、行きます。')];

const readTime=text=>Math.max(2.4,Math.min(5.5,1.4+text.length*.11));
const at=(lines,time,duration)=>lines[Math.max(0,Math.min(lines.length-1,Math.floor(time/duration*lines.length)))];

export function createStory($){
 // 'saved', 'lost', or undefined when never reached.
 let fates=[[],[],[]],queue=[],left=0,shown=null,visited=new Set(),said=new Set();
 const fate=([s,i])=>fates[s]?.[i],names=(stage,want)=>PEOPLE[stage].filter((p,i)=>(fates[stage][i]==='saved')===want).map(p=>p.name);
 const render=l=>{if(l===shown)return;shown=l;$('radioCall').hidden=!l;if(l){$('radioWho').textContent=l.who;$('radioText').textContent=l.text}};
 const radio=lines=>{queue=[...lines];left=queue.length?readTime(queue[0].text):0};
 const once=(key,lines)=>{if(said.has(key))return;said.add(key);radio(lines())};
 const nagi=saved=>{
  const haru=fate(HARU);
  if(!saved)return[rei(haru==='saved'?'ハルさん。……約束を、守れませんでした。':'……間に合いませんでした。')];
  if(haru==='saved')return[rei('ハルさんは無事です。あなたを待っています。'),line('ナギ','……よかった。ほんとうに、よかった。')];
  if(haru==='lost')return[rei('ハルさんは、最後まであなたを呼んでいました。'),line('ナギ','……そう。伝えに来てくれて、ありがとう。')];
  return[line('ナギ','弟を……ハルを、見ませんでしたか。'),rei('まだ会えていません。必ず、探します。')];
 };
 return{
  radio,names,
  reset(){fates=[[],[],[]];visited=new Set();said=new Set();radio([]);render(null)},
  // Every (re)start of a district forgets its outcomes; a checkpoint then restores them.
  enter(stage,first=false){const again=!first&&visited.has(stage);visited.add(stage);fates[stage]=[];said=new Set();
   radio(again?[rei('もう一度。今度は、間に合わせます。')]:[[line(ON_AIR,'渋谷に三人、取り残されています。どうか……。'),rei('了解。声のする方へ、向かいます。')],[line(ON_AIR,'新宿は、空まで燃えています。それでも、三人。'),rei('確認しました。進みます。')],[line(AKARI,'すぐ外で、足音がします。……放送は、続けます。'),rei('もう着きます。切らないでください。')]][stage])},
  snapshot(stage){return[...fates[stage]]},
  restore(stage,saved){fates[stage]=[...(saved||[])]},
  // Rei's own word on what to do next: waits for a conversation to end, and only the newest one is kept.
  guide(text){if(queue[0]?.guide&&queue[0].text===text)return;const l={...rei(text),guide:true},talk=queue.filter(q=>!q.guide);if(talk.length)queue=[...talk,l];else radio([l])},
  drop(){radio([]);render(null)},
  call(stage,i){const p=PEOPLE[stage]?.[i];if(p)radio([line(p.name,p.call)])},
  resolve(stage,i,saved){const p=PEOPLE[stage]?.[i];if(!p)return;fates[stage][i]=saved?'saved':'lost';radio(stage===NAGI[0]&&i===NAGI[1]?nagi(saved):saved?[line(p.name,p.thanks),rei(p.reply)]:[rei(p.lost)])},
  // Halfway through a boss the people already rescued speak up; in Asakusa, from every district.
  bossHalf(stage){once('half',()=>{
   const voices=(stage===2?[0,1,2]:[stage]).map(s=>PEOPLE[s].filter((p,i)=>fates[s][i]==='saved').at(-1)).filter(Boolean).map(p=>line(p.name,p.cheer));
   return voices.length?[...voices,rei('……聞こえています。')]:[rei('まだ、止まれません。')]})},
  bossDanger(){once('danger',()=>fate(VOICE)==='lost'?[rei('……まだ、動きます。')]:[line(visited.has(2)?AKARI:ON_AIR,'まだ、聞こえていますか。……お願い、立って。'),rei('……はい。')])},
  bossDown(stage){radio([rei(FAREWELLS[stage])])},
  bossLine:stage=>BOSS_LINES[stage],
  prologueLine:time=>at(PROLOGUE,time,PROLOGUE_DURATION),
  travelLine(stage,time){
   const came=names(stage,true),list=came.map(n=>n+'さん').join('、'),district=['渋谷','新宿'][stage];if(!district)return line('','');
   const first=line(ON_AIR,came.length?`${district}から、${came.length}人が避難所に着きました。`:`${district}からの到着は……まだ、ありません。`);
   const middle=line(ON_AIR,came.length?`${list}。……おかえりなさい。`:'……放送は、続けます。');
   return at(stage===0?[first,middle,rei(came.length===3?'次は、新宿です。':'届かなかった声も、覚えておきます。')]:[first,middle,line(AKARI,'私も、名乗っておきますね。アカリです。'),rei('アカリさん。次は、あなたを迎えに行きます。')],time,TRAVEL_DURATION);
  },
  roll(stage){const saved=names(stage,true),missed=names(stage,false);return[saved.length?'迎えた人　'+saved.join('・'):'',missed.length?'届かなかった声　'+missed.join('・'):''].filter(Boolean).join('\n')},
  epilogue(){
   const parts=[];if(fate(HARU)==='saved'&&fate(NAGI)==='saved')parts.push('ハルとナギは、朝焼けの下で再会した。');
   parts.push(fate(VOICE)==='saved'?'アカリ「おはようございます。臨時放送は、これで終わります」':'放送は途切れたまま。それでもレイは、周波数を変えなかった。');return parts.join('\n');
  },
  update(dt,visible){
   if(visible&&queue.length){left-=dt;if(left<=0){queue.shift();left=queue.length?readTime(queue[0].text):0}}
   render(visible&&queue.length?queue[0]:null);
  }
 };
}
