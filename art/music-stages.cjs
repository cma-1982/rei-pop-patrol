// Stage music for Shinjuku, Asakusa, Machida and Adachi, composed and synthesised here from nothing but arithmetic.
// node art/music-stages.cjs <folder> writes one WAV per track; the game uses Ogg Opus (96 kbps) made from them.
// Every note wraps round the end of the loop, so the tracks repeat without a seam.
function renderTrack(name,SR=48000){
 const SONGS={shinjuku:{bpm:120,bars:24},asakusa:{bpm:84,bars:16},machida:{bpm:92,bars:16},adachi:{bpm:104,bars:24}},song=SONGS[name],beat=60/song.bpm,N=Math.round(song.bars*4*beat*SR);
 const L=new Float32Array(N),R=new Float32Array(N),wet=new Float32Array(N),TAU=Math.PI*2;let seed=9173;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
 const hz=m=>440*2**((m-69)/12),at=(bar,b=0)=>(bar*4+b)*beat;
 // One note: fn(t) gives the sample, the envelope shapes it, pan goes from -1 to 1, send feeds the room.
 function note(start,length,gain,pan,send,fn){
  const i0=Math.round(start*SR),n=Math.round(length*SR),l=gain*Math.cos((pan+1)*Math.PI/4),r=gain*Math.sin((pan+1)*Math.PI/4);
  for(let i=0;i<n;i++){const v=fn(i/SR,i),k=(i0+i)%N;L[k]+=v*l;R[k]+=v*r;wet[k]+=v*gain*send}
 }
 const fade=(t,len,a,r)=>Math.min(1,t/a)*Math.min(1,Math.max(0,(len-t)/r));
 const pole=()=>{let y=0;return(x,c)=>y+=(x-y)*(1-Math.exp(-TAU*c/SR))};
 const saw=(f,ph=0)=>{let p=ph;return()=>{p+=f/SR;if(p>1)p-=1;return 2*p-1}};
 const pad=(bar,bars,notes,gain,cut=900,a=1.2)=>{const len=bars*4*beat+.8;notes.forEach((m,i)=>{const f=hz(m),s=[saw(f*.996,.1),saw(f*1.004,.6),saw(f,.3)],p1=pole(),p2=pole();note(at(bar),len,gain,(i/(notes.length-1||1)-.5)*1.2,.35,t=>{const x=s[0]()+s[1]()+s[2]();return p2(p1(x,cut*(.7+.3*Math.sin(t*.9+i))),cut*1.4)*.33*fade(t,len,a,1.2)})})};
 const bass=(start,len,m,gain,bright=500)=>{const f=hz(m),s=saw(f),p=pole();let ph=0;note(start,len,gain,0,.03,t=>{ph+=TAU*f/SR;return(Math.sin(ph)*.8+p(s(),90+bright*Math.exp(-t*9))*.7)*fade(t,len,.006,.05)})};
 const kick=(start,gain)=>{let ph=0;note(start,.32,gain,0,.03,t=>{ph+=TAU*(46+120*Math.exp(-t*34))/SR;return Math.sin(ph)*Math.exp(-t*11)})};
 const snare=(start,gain)=>{const p=pole();let ph=0;note(start,.28,gain,.08,.3,t=>{const n=rnd();ph+=TAU*185/SR;return(n-p(n,900))*.6*Math.exp(-t*17)+Math.sin(ph)*.45*Math.exp(-t*24)})};
 const hat=(start,gain,pan=.3,d=60)=>{const p=pole();note(start,.14,gain,pan,.05,t=>{const n=rnd();return(n-p(n,6500))*Math.exp(-t*d)})};
 const taiko=(start,gain,f=62,pan=0)=>{const p=pole();let ph=0;note(start,1.1,gain,pan,.4,t=>{ph+=TAU*f*(1+.9*Math.exp(-t*26))/SR;return Math.sin(ph)*Math.exp(-t*4.6)+p(rnd(),700)*1.5*Math.exp(-t*30)})};
 const metal=(start,gain,f=310,pan=0)=>{const q=[1,1.51,2.34,3.17,4.43].map(k=>k*f);note(start,1,gain,pan,.5,t=>q.reduce((s,h,i)=>s+Math.sin(TAU*h*t+i)*Math.exp(-t*(5+i*3)),0)*.28+rnd()*.35*Math.exp(-t*90))};
 const pluck=(start,m,gain,pan=0,damp=.996)=>{const P=Math.max(2,Math.round(SR/hz(m))),d=new Float32Array(P);let prev=0;for(let i=0;i<P;i++){prev=prev*.35+rnd()*.65;d[i]=prev}let j=0;const soft=pole();note(start,2.4,gain,pan,.35,t=>{const k=(j+1)%P,v=d[j];d[j]=(v+d[k])*.5*damp;j=k;return soft(v,5200)*Math.min(1,(2.4-t)/.3)})};
 const bell=(start,m,gain,pan=0,len=2.6)=>{const f=hz(m);note(start,len,gain,pan,.5,t=>Math.sin(TAU*f*t+1.6*Math.exp(-t*5)*Math.sin(TAU*f*3.01*t))*Math.exp(-t*2.4)*Math.min(1,t/.003))};
 const keys=(start,len,m,gain,pan=0)=>{const f=hz(m);note(start,len+.5,gain,pan,.3,t=>Math.sin(TAU*f*t+.9*Math.exp(-t*3)*Math.sin(TAU*f*2*t))*(1+.12*Math.sin(t*29))*Math.exp(-t*1.1)*fade(t,len+.5,.005,.45))};
 const flute=(start,len,m,gain,pan=0,bend=0)=>{const p=pole(),p2=pole();let ph=0;note(start,len+.25,gain,pan,.55,t=>{const f=hz(m+bend*Math.exp(-t*7))*(1+.007*Math.sin(t*31)*Math.min(1,t/.5));ph+=TAU*f/SR;const n=rnd();return(Math.sin(ph)+.22*Math.sin(ph*2)+.07*Math.sin(ph*3)+(p(n,2600)-p2(n,900))*.35)*fade(t,len+.25,.07,.25)})};
 const lead=(start,len,m,gain,pan=0)=>{const f=hz(m),s=[saw(f*.997),saw(f*1.003,.5)],p1=pole(),p2=pole();note(start,len+.2,gain,pan,.35,t=>p2(p1(s[0]()+s[1](),700+1500*Math.exp(-t*2.5)),2600)*.6*fade(t,len+.2,.03,.2))};
 const beats=(text,fn)=>[...text].forEach((ch,i)=>{if(ch!=='.')fn(i/4*beat,ch==='X'?1:.6)});
 if(name==='shinjuku'){ // burning towers: a machine that never stops, D phrygian
  const roots=[38,38,39,38,38,38,36,39];
  for(let bar=0;bar<24;bar++){const full=bar>=4,last=bar>=16,root=roots[bar%8]-12;
   beats(['X.xX.xX.x.X.xXx.','X.xX.xX.xX.xX.xx'][bar%2],(t,v)=>bass(at(bar)+t,beat*.23,root+(v<1&&bar%4===3?12:0),.36*v,260+(last?500:240)+bar%8*40));
   if(full){beats(bar%8===7?'X...X...X.X.X.XX':'X...X...X...X...',(t,v)=>kick(at(bar)+t,.62*v));beats('....X.......X...',(t,v)=>snare(at(bar)+t,.24*v));beats(last?'x.Xxx.Xxx.Xxx.Xx':'..X...X...X...X.',(t,v)=>hat(at(bar)+t,.11*v,bar%2?.35:-.35))}
   if(bar%2===1)metal(at(bar,2.5),.15,[290,350][bar>>1&1],bar%4===1?-.6:.6);if(bar%8===0)metal(at(bar),.24,150,0);
  }
  for(let i=0;i<6;i++){pad(i*4,2,[50,57,62],.11,i<1?500:850);pad(i*4+2,1,[51,58,63],.12,950);pad(i*4+3,1,i%2?[48,55,60]:[50,56,62],.12,800)}
  for(const [b,len,m] of [[8,3,74],[8.75,1,75],[9,4,70],[10,3,74],[10.75,1,77],[11,4,75],[16,3,74],[16.75,1,75],[17,2,77],[17.5,2,74],[18,3,72],[18.75,1,70],[19,4,74],[20,2,77],[20.5,2,79],[21,4,75],[22,2,74],[22.5,2,72],[23,3,74]])lead(at(b),len*beat*.95,m-(b<16?12:0),.085,b%2?.2:-.2);
 }else if(name==='asakusa'){ // miyako-bushi scale on D: koto, drums from far away, a bamboo flute
  for(let bar=0;bar<16;bar++){const grow=bar>=8;taiko(at(bar),.5,58);if(bar%2)taiko(at(bar,2.5),.3,58);if(grow){taiko(at(bar,1.5),.28,74,-.3);taiko(at(bar,3),.34,66,.3);beats('....x...x.x.....',(t,v)=>metal(at(bar)+t,.03*v,980,.4))}if(bar%8===7)beats('........x.xxxXXX',(t,v)=>taiko(at(bar)+t,.3*v,82,.2));bass(at(bar),beat*3.8,bar%4===2?31:bar%4===3?33:26,.2,60)}
  for(let i=0;i<4;i++){pad(i*4,2,[38,45,50],.075,420,1.8);pad(i*4+2,1,[43,50,55],.075,450);pad(i*4+3,1,[45,50,57],.075,450)}
  const phrase=[[0,62],[.5,69],[1,70],[1.5,69],[2,67],[3,69],[4,62],[4.5,63],[5,67],[5.5,63],[6,62],[7.5,57],[8,55],[8.5,62],[9,63],[10,67],[10.5,69],[11,70],[12,69],[12.5,67],[13,63],[13.5,62],[14,57],[15,58],[15.5,57]];
  for(let r=0;r<4;r++)for(const [b,m] of phrase){if(r===3&&b>13)continue;pluck(at(r*4,b),m+(r===2?12:0),.3,-.35+(b%2)*.3);if(b%4===0)pluck(at(r*4,b+.06),m-12,.24,-.2)}
  for(const r of [2,3])for(let i=0;i<16;i++)pluck(at(r*4+(i>>2),(i%4)+.5),[74,75,79,81][(i*3)%4],.1,.55,.992);
  for(const [b,len,m,bend] of [[4,3,81,-1],[4.75,1,82,0],[5,3.5,79,1],[6,2,75,-1],[6.5,1.5,74,0],[7,3,69,-2],[12,2,86,-2],[12.5,2,87,0],[13,3,82,1],[13.75,1,81,0],[14,2,79,-1],[14.5,2,75,0],[15,2.5,74,-1]])flute(at(b),len*beat*.95,m,.1,.25,bend);
 }else if(name==='machida'){ // rain on a closed station: a stopped clock, electric piano, F minor
  const chords=[[53,60,63,67,68],[49,56,60,65,68],[56,60,63,67,70],[51,58,62,65,67]],tune=[[0,80],[1.5,79],[2,75],[4,77],[5.5,75],[6,72],[8,75],[9,79],[10,82],[12,79],[13.5,77],[14,74]];
  {const a=pole(),b=pole();note(0,N/SR,.035,0,.1,()=>{const n=rnd();return a(n,5200)-b(n,500)})}
  for(let bar=0;bar<16;bar++){const c=chords[bar%4],grow=bar>=8;for(let q=0;q<4;q++)hat(at(bar,q),q%2?.1:.16,q%2?.5:-.5,140);
   [0,1.5,2.5,3].forEach((b,i)=>keys(at(bar,b),beat*1.4,c[[1,3,2,4][i]],.15,(i-1.5)*.3));keys(at(bar),beat*3,c[0],.15,0);bass(at(bar),beat*2.6,c[0]-24+(c[0]<50?12:0),.3,80);bass(at(bar,2.75),beat*1.1,c[0]-24+(c[0]<50?12:0),.24,80);
   if(grow){beats('X.....x...X.....',(t,v)=>kick(at(bar)+t,.45*v));beats('........X.......',(t,v)=>snare(at(bar)+t,.15*v));beats('..x...x...x...xx',(t,v)=>hat(at(bar)+t,.07*v,.1,45))}if(bar%4===3)taiko(at(bar,3),.22,52,.3)}
  for(let i=0;i<4;i++)chords.forEach((c,k)=>pad(i*4+k,1,[c[1],c[2],c[4]],.05+i*.01,600+i*120,.7));
  for(const r of [1,2,3])for(const [b,m] of tune){bell(at(r*4,b),m,.09,.3-(b%3)*.25);if(r===3)bell(at(r*4,b+.75),m-12,.045,-.6)}
  bell(at(0,0),92,.05,.6);bell(at(2,0),91,.05,-.6);
 }else{ // the last street before sunrise: A minor that keeps reaching for C major
  const chords=[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62],[45,57,60,64],[41,57,60,65],[50,57,62,65],[43,59,62,67]];
  for(let bar=0;bar<24;bar++){const c=chords[bar%8],part=bar>>3,lift=part===2;
   [0,.5,1,1.5,2,2.5,3,3.5].forEach((b,i)=>bell(at(bar,b),c[1+[0,1,2,1,2,1,0,1][i]]+12+(i===4?12:0),.055+(i%4===0?.02:0),(i%2?1:-1)*.4,1.5));
   if(part){beats(lift?'X..xX...X..xX.x.':'X.......X..x....',(t,v)=>kick(at(bar)+t,.55*v));beats(bar%8===7?'....X.....X.XxXX':'....X.......X...',(t,v)=>snare(at(bar)+t,.22*v));beats(lift?'x.X.x.X.x.X.x.Xx':'..X...X...X...X.',(t,v)=>hat(at(bar)+t,.09*v,.3));for(let i=0;i<8;i++)bass(at(bar,i/2),beat*.44,c[0]-12+(i===7?7:0),.27*(i%2?.75:1),240+part*140)}else bass(at(bar),beat*3.6,c[0]-12,.26,60);
   if(bar%8===0)taiko(at(bar),.4,54);pad(bar,1,c.slice(1),.085+part*.02,700+part*420,.5)}
  for(const r of [8,16])for(const [b,len,m] of [[0,1.5,76],[1.5,.5,74],[2,2,72],[4,1.5,72],[5.5,.5,74],[6,2,77],[8,3,79],[11,1,76],[12,2,74],[14,2,71],[16,1.5,76],[17.5,.5,79],[18,2,84],[20,1.5,81],[21.5,.5,79],[22,2,77],[24,2,74],[26,2,77],[28,3,79]]){lead(at(r,b),len*beat*.93,m-(r===8?12:0),r===8?.085:.1,-.15);if(r===16)lead(at(r,b),len*beat*.93,m-12,.05,.3)}
 }
 // A small room: four combs and two all-pass filters, run twice so that the tail meets the start.
 for(const [out,off] of [[L,0],[R,37]]){const combs=[1687,1913,2203,2467].map(n=>({d:new Float32Array(n+off),i:0,low:0})),passes=[556,341].map(n=>({d:new Float32Array(n+off),i:0}));
  for(let pass=0;pass<2;pass++)for(let i=0;i<N;i++){let s=0;for(const c of combs){const v=c.d[c.i];c.low+=(v-c.low)*.45;c.d[c.i]=wet[i]+c.low*.83;c.i=(c.i+1)%c.d.length;s+=v}s*.25;for(const a of passes){const v=a.d[a.i],y=v-s*.5;a.d[a.i]=s+v*.5;a.i=(a.i+1)%a.d.length;s=y}if(pass)out[i]+=s*.12}}
 // Steady level, soft peaks. Shibuya's night theme measures 0.048 by the same sum and the drive 0.162; these sit between.
 let sum=0,dcL=0,dcR=0;for(let i=0;i<N;i++){dcL+=L[i]/N;dcR+=R[i]/N}for(let i=0;i<N;i++){L[i]-=dcL;R[i]-=dcR;sum+=(L[i]**2+R[i]**2)/2}const g=renderTrack.level/Math.sqrt(sum/N);let peak=0;
 for(const c of [L,R])for(let i=0;i<N;i++){const v=c[i]*g,a=Math.abs(v);c[i]=a<.6?v:Math.sign(v)*(.6+.36*Math.tanh((a-.6)/.36));peak=Math.max(peak,Math.abs(c[i]))}
 return{left:L,right:R,rate:SR,seconds:N/SR,peak};
}
renderTrack.level=.07;
if(typeof module!=='undefined'){
 module.exports={renderTrack,TRACKS:['shinjuku','asakusa','machida','adachi']};
 if(require.main===module){const fs=require('fs'),path=require('path'),dir=process.argv[2];if(!dir)throw Error('usage: node art/music-stages.cjs <folder>');
  for(const name of module.exports.TRACKS){const t=renderTrack(name),n=t.left.length,b=Buffer.alloc(44+n*4);b.write('RIFF',0);b.writeUInt32LE(36+n*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(t.rate,24);b.writeUInt32LE(t.rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40);for(let i=0;i<n;i++){b.writeInt16LE(Math.round(t.left[i]*32000),44+i*4);b.writeInt16LE(Math.round(t.right[i]*32000),46+i*4)}fs.writeFileSync(path.join(dir,'music-'+name+'.wav'),b);console.log(name,t.seconds.toFixed(1)+'s','peak',t.peak.toFixed(2))}}
}
