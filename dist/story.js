// The night's story: fifteen named survivors, a broadcast from Asakusa, and who was reached in time.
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
 ],[
  {name:'メイ',call:'しーっ……！この子たちが、おびえてるの！',thanks:'りすも、みんな無事。ほら、あなたの肩に乗りたがってる。',reply:'……小さい。とても、温かいです。',lost:'りすたちは、木の上へ逃げていました。……見届けました。',cheer:'この子たちも、応援してる！'},
  {name:'ダイチ',call:'乗客は全員降ろした！あとは、俺だけだ！',thanks:'終点まで無事故。……運転士の、意地ってやつだ。',reply:'お疲れさまでした。次の便は、朝です。',lost:'最後の便は、私が終点まで運びます。',cheer:'発車時刻だ！行け！'},
  {name:'リン',call:'店の服、まだ全部残ってるの！燃やさないで！',thanks:'その上着、ほつれてる。朝になったら、縫ってあげる。',reply:'では、朝まで大事に着ます。',lost:'ボタンをひとつ、預かりました。',cheer:'ほつれたって、直せるんだから！'}
 ],[
  {name:'カエデ',call:'花火の玉があるの！こっちに火を近づけないで！',thanks:'今年は上げられなかった。……来年、見に来て。',reply:'来年の予定に、入れました。',lost:'打ち上げる日まで、玉は私が預かります。',cheer:'でっかいの、打ち上げな！'},
  {name:'テツ',call:'機械は置いていけん……！わしは最後でいい！',thanks:'その腕、いい仕事だ。だがネジが一本ゆるんどる。あとで寄れ。',reply:'……お願いします。少し、気になっていました。',lost:'工場の明かりは、つけたままにしておきます。',cheer:'ネジは締まっとる！思い切りやれ！'},
  {name:'ヒナ',call:'だれか……！こわくて、走れない……！',thanks:'足立、レイ……？この街と、おんなじ名前だ！',reply:'はい。……おそろいですね。',lost:'……名札の名前を、覚えました。',cheer:'レイちゃん、がんばれー！'}
 ]
];
const HARU=[0,2],NAGI=[2,1],VOICE=[2,2],HINA=[4,2],LAST=PEOPLE.length-1,nobody=()=>PEOPLE.map(()=>[]);
const BOSS_LINES=['信号は、赤のまま。……通してもらいます。','背中に、街が残っている。……もう、下ろしていいんです。','この空は、朝のために空けてください。','時計は、止まったまま。……私が、動かします。','ここは、私の名前の街です。……譲れません。'];
const FAREWELLS=['……おやすみなさい。','……重かったでしょう。おやすみなさい。','……灰が、止みました。おやすみなさい。','……終点です。おやすみなさい。','……東の空が、明るくなってきました。'];
export const PROLOGUE=[line('','午前0時。東京から、街の音が消えた。'),line('','ただひとつ、電波だけが残っていた。'),line(ON_AIR,'……こちら浅草。聞こえている人は、いますか。'),rei('聞こえています。今、行きます。')];

const readTime=text=>Math.max(2.4,Math.min(5.5,1.4+text.length*.11));
const at=(lines,time,duration)=>lines[Math.max(0,Math.min(lines.length-1,Math.floor(time/duration*lines.length)))];

export function createStory($){
 // 'saved', 'lost', or undefined when never reached.
 let fates=nobody(),queue=[],left=0,shown=null,visited=new Set(),said=new Set();
 const fate=([s,i])=>fates[s]?.[i],names=(stage,want)=>PEOPLE[stage].filter((p,i)=>(fates[stage][i]==='saved')===want).map(p=>p.name);
 const render=l=>{if(l===shown)return;shown=l;$('radioCall').hidden=!l;if(l){$('radioWho').textContent=l.who;$('radioText').textContent=l.text}};
 // After Asakusa the broadcast goes on only if Akari was brought home; otherwise Rei reads the signals alone.
 const onAir=()=>fate(VOICE)==='saved',voice=(text,alone)=>onAir()?line(AKARI,text):rei(alone);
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
  reset(){fates=nobody();visited=new Set();said=new Set();radio([]);render(null)},
  // Going back to a district: everyone else's outcome stays as it was on the best visit.
  resume(stage,saved){fates=PEOPLE.map((group,s)=>s===stage?[]:[...(saved?.[s]||[])]);visited=new Set(PEOPLE.map((group,s)=>s).filter(s=>s<stage));said=new Set();radio([]);render(null)},
  // Every (re)start of a district forgets its outcomes; a checkpoint then restores them.
  enter(stage,first=false){const again=!first&&visited.has(stage);visited.add(stage);fates[stage]=[];said=new Set();
   radio(again?[rei('もう一度。今度は、間に合わせます。')]:[[line(ON_AIR,'渋谷に三人、取り残されています。どうか……。'),rei('了解。声のする方へ、向かいます。')],[line(ON_AIR,'新宿は、空まで燃えています。それでも、三人。'),rei('確認しました。進みます。')],[line(AKARI,'すぐ外で、足音がします。……放送は、続けます。'),rei('もう着きます。切らないでください。')],[voice('町田の駅前です。雨の中に、まだ三人います。','救難信号を確認。雨の中に、三人。'),rei('了解。足音に、気をつけて進みます。')],[voice('足立区。……これが、最後の信号です。','最後の信号です。三人、残っています。'),rei('私の名前の街です。必ず、連れて帰ります。')]][stage])},
  snapshot(stage){return[...fates[stage]]},
  restore(stage,saved){fates[stage]=[...(saved||[])]},
  // Rei's own word on what to do next: waits for a conversation to end, and only the newest one is kept.
  guide(text){if(queue[0]?.guide&&queue[0].text===text)return;const l={...rei(text),guide:true},talk=queue.filter(q=>!q.guide);if(talk.length)queue=[...talk,l];else radio([l])},
  drop(){radio([]);render(null)},
  call(stage,i){const p=PEOPLE[stage]?.[i];if(p)radio([line(p.name,p.call)])},
  resolve(stage,i,saved){const p=PEOPLE[stage]?.[i];if(!p)return;fates[stage][i]=saved?'saved':'lost';radio(stage===NAGI[0]&&i===NAGI[1]?nagi(saved):saved?[line(p.name,p.thanks),rei(p.reply)]:[rei(p.lost)])},
  // One flag per person, in the order of PEOPLE, for the picture at the end.
  saved(){return PEOPLE.flatMap((group,s)=>group.map((p,i)=>fates[s][i]==='saved'))},
  // Halfway through a boss the people already rescued speak up; in the last district, from every district.
  bossHalf(stage){once('half',()=>{
   const voices=(stage===LAST?PEOPLE.map((p,i)=>i):[stage]).map(s=>PEOPLE[s].filter((p,i)=>fates[s][i]==='saved').at(-1)).filter(Boolean).map(p=>line(p.name,p.cheer));
   return voices.length?[...voices,rei('……聞こえています。')]:[rei('まだ、止まれません。')]})},
  bossDanger(){once('danger',()=>fate(VOICE)==='lost'||(visited.has(3)||visited.has(4))&&!onAir()?[rei('……まだ、動きます。')]:[line(visited.has(2)?AKARI:ON_AIR,'まだ、聞こえていますか。……お願い、立って。'),rei('……はい。')])},
  bossDown(stage){radio([rei(FAREWELLS[stage])])},
  bossLine:stage=>BOSS_LINES[stage],
  prologueLine:time=>at(PROLOGUE,time,PROLOGUE_DURATION),
  travelLine(stage,time){
   const came=names(stage,true),list=came.map(n=>n+'さん').join('、'),district=['渋谷','新宿','浅草','町田'][stage];if(!district)return line('','');
   if(stage>1){
    const count=came.length?voice(`${district}から、${came.length}人が避難所に着きました。${list}。……おかえりなさい。`,`${district}から、${came.length}人が避難所に着いたそうです。`):voice(`${district}からの到着は……まだ、ありません。放送は、続けます。`,`${district}からの到着は……ありません。`);
    return at(stage===2?[count,voice('次の信号です。……神奈川県、町田市。','放送は、もう聞こえません。……神奈川県町田市から、救難信号。'),rei('町田は、東京都です。……すぐに、向かいます。')]:[count,voice('最後の信号は、足立区。……レイさんと、同じ名前の街。','最後の信号は、足立区から。私と、同じ名前の街です。'),rei('……ただいま、と言うべきでしょうか。')],time,TRAVEL_DURATION);
   }
   const first=line(ON_AIR,came.length?`${district}から、${came.length}人が避難所に着きました。`:`${district}からの到着は……まだ、ありません。`);
   const middle=line(ON_AIR,came.length?`${list}。……おかえりなさい。`:'……放送は、続けます。');
   return at(stage===0?[first,middle,rei(came.length===3?'次は、新宿です。':'届かなかった声も、覚えておきます。')]:[first,middle,line(AKARI,'私も、名乗っておきますね。アカリです。'),rei('アカリさん。次は、あなたを迎えに行きます。')],time,TRAVEL_DURATION);
  },
  roll(stage){const saved=names(stage,true),missed=names(stage,false);return[saved.length?'迎えた人　'+saved.join('・'):'',missed.length?'届かなかった声　'+missed.join('・'):''].filter(Boolean).join('\n')},
  epilogue(){
   const parts=[];if(fate(HARU)==='saved'&&fate(NAGI)==='saved')parts.push('ハルとナギは、朝焼けの下で再会した。');
   if(fate(HINA)==='saved')parts.push('ヒナが、街の看板を指さした。「ほら、足立！」　レイは、少しだけ笑った。');
   parts.push(fate(VOICE)==='saved'?'アカリ「おはようございます。臨時放送は、これで終わります」':'放送は途切れたまま。それでもレイは、周波数を変えなかった。');return parts.join('\n');
  },
  update(dt,visible){
   if(visible&&queue.length){left-=dt;if(left<=0){queue.shift();left=queue.length?readTime(queue[0].text):0}}
   render(visible&&queue.length?queue[0]:null);
  }
 };
}
