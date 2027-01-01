// The six survivors of Machida and Adachi. Loaded by survivor-cast.cjs, whose tools it uses; adds them to CAST.
const {CAST,kit}=require('./survivor-cast.cjs'),{W,INK,SOFT,lay,line,any,both,inPoly,inLimb,quad,torso,hips,skirt,band,strap,dome,domeS,hair,shine,strands,hairShort,SHINE,SHINE_S,FRINGE,FRINGE_S,LINES,LINES_S,LINES_B}=kit;
const WHITE='#ffffff',thin={dx:1,dy:1},GOLD=['#b98a1c','#ffd34f','#fff0a8'];
const braid=(k,x,y,n,dx,tie)=>{for(let i=0;i<n;i++)lay(k.p,k.ell(x+dx*i,y+i*4.3,3.5-i*.25,3),k.C.hair,{ink:SOFT,dx:1,dy:1});lay(k.p,k.ell(x+dx*n,y+n*4.3-.6,1.9,1.5),tie,{ink:SOFT,dx:1,dy:1});lay(k.p,k.c(x+dx*n,y+n*4.3,x+dx*(n+.4),y+n*4.3+2.4,x+dx*(n+1)*1.1,y+n*4.3+5,3.4),k.C.hair,{ink:SOFT,dx:1,dy:1})};

// --- Mei: keeper at the squirrel garden ---------------------------------------------------------------
const STRAW=['#b98a42','#e9c67e','#f9e6b4'],POLO=['#3c6f3c','#6fae5c','#a5d78c'],BIB=['#6a4d30','#9a7448','#c49a68'],SQ=['#7f4522','#c0743a','#e6a468'];
const straw=k=>{const s=k.view==='side',x=s?35:36,d=lay(k.p,both(k.ell(x,23.6,14.8,14),(u,y)=>y<24.4+k.hy),STRAW);d.paint(k.poly(quad(0,19.6,W,23.4)),'#3f8a63');for(const y of [13,16.4])line(k.p,k.at([[26,y+1.4],[36,y],[46,y+1.4]]),STRAW[0],d);
 const b=lay(k.p,any(k.ell(x,25,s?22:22.4,4.2)),STRAW,{dy:1});line(k.p,k.at([[17,25.6],[36,27.6],[55,25.6]]),STRAW[0],b)};
const squirrel=(k,x,y,f=1)=>{lay(k.p,any(k.c(x+3*f,y+3,x+12*f,y+1,x+8*f,y-9,8),k.c(x+8*f,y-4,x+8*f,y-11,x+3.4*f,y-10,5)),SQ,thin);const b=lay(k.p,any(k.ell(x,y,3.9,4.6),k.ell(x-2*f,y-5.4,3.5,3.1),k.poly([[x-1*f,y-7],[x+.6*f,y-11],[x+1.6*f,y-7]])),SQ,thin);b.paint(k.ell(x-2*f,y+1,1.9,3),'#fdebd0');k.p.set(x-3*f,y-6+k.hy,INK);k.p.set(x-3*f,y-5+k.hy,INK);k.p.set(x-5*f,y-4+k.hy,'#5c2c18')};
CAST.mei={tall:1,skin:['#f0b89c','#ffe3d1','#fff0e6'],hair:['#6b4a22','#a67a3c','#cda162','#f2d79c'],brow:'#6b4a22',iris:{D:'#2c4a22',P:'#16280f',I:'#5a9a44',L:'#b4e08a'},
 top:POLO,legs:['#4a5a44','#6f8466','#9ab08e'],legW:[6.8,6.6,6.4],shoe:['#8a5a1c','#d9a03a','#f6cc74'],sole:'#5f4020',sleeve:{cuff:'#fdf6e0',band:.8},
 behind(k){},
 body(k){hips(k);const t=torso(k,66,.4);if(k.view==='side'){t.paint(k.poly([[30,53],[45,53],[45,68],[27,68]]),BIB[1]);line(k.p,k.at([[30,53],[44,53]]),BIB[0],t);strap(k,[[33,47],[33,54]],BIB[1],t);return}
  lay(k.p,k.poly([[28.6,54],[43.4,54],[46,62],[47,74],[45,75.4],[27,75.4],[25,74],[26,62]]),BIB);if(k.view==='front'){const q=lay(k.p,k.poly(quad(31,64,41,70)),BIB);q.paint(k.poly(quad(31,64,41,65.4)),BIB[0]);k.p.set(36,59+k.hy,'#fdf6e0');lay(k.p,k.ell(36,58.6,2.4,1.9),['#8a4f28','#c47a42','#e8aa70'],{ink:BIB[0]});k.p.set(32,55+k.hy,GOLD[1]);k.p.set(40,55+k.hy,GOLD[1])}
  strap(k,[[30,47],[31,55]],BIB[1],t);strap(k,[[41,47],[40,55]],BIB[1],t);if(k.view==='back')line(k.p,k.at([[31,55],[36,50],[41,55]]),BIB[0],t)},
 hairFront(k){hairShort.hairFront(k);shine(k,hair(k,...FRINGE(k)),[[27,29,3],[41,29,3]]);braid(k,23.4,42,3,-.3-k.w*.3,['#c9452f','#ff7a5c','#ffb09c']);braid(k,48.6,42,3,.3+k.w*.3,['#c9452f','#ff7a5c','#ffb09c'])},
 hairSide(k){hairShort.hairSide(k);hair(k,...FRINGE_S(k));braid(k,31,42,3,-1.6+k.f*.3,['#c9452f','#ff7a5c','#ffb09c'])},
 hairBack(k){hairShort.hairBack(k);braid(k,27,44,3,-.4+k.s*.5,['#c9452f','#ff7a5c','#ffb09c']);braid(k,45,44,3,.4+k.s*.5,['#c9452f','#ff7a5c','#ffb09c'])},
 wearFront(k){straw(k);squirrel(k,54,47+k.w*.6)},wearSide(k){straw(k);squirrel(k,25,46+k.f*.5)},wearBack(k){straw(k);squirrel(k,18.6,47+k.s,-1)}};

// --- Daichi: driver of the last bus -----------------------------------------------------------------
const UNIFORM=['#18233f','#30436f','#5069a0'],GLOVE=['#b6bfcd','#f4f7fb',WHITE];
const driverCap=k=>{const {p}=k,s=k.view==='side',x=s?35.4:36;lay(p,both(k.ell(x,20.6,18,9.6),(u,y)=>y<22.4+k.hy),UNIFORM);const b=lay(p,k.poly([[x-15.4,21.6],[x+15.4,21.6],[x+15,26.2],[x-15,26.2]]),['#0f172b','#1b2744','#2c3c62'],{dy:1});line(p,k.at([[18,24.4],[54,24.4]]),GOLD[1],b);
 if(k.view==='front'){lay(p,both(k.ell(36,25.6,14.4,5),(u,y)=>y>25+k.hy),['#0b0f1c','#1c2438','#56658a'],{dy:1});lay(p,k.ell(36,19,2.9,2.7),GOLD,thin);k.p.set(36,19+k.hy,'#2f8f86')}
 if(s)lay(p,k.poly([[44,25],[55,27.4],[55.6,29.6],[44,28]]),['#0b0f1c','#1c2438','#56658a'],{dy:1})};
CAST.daichi={tall:4,broad:1,skin:['#d99a78','#f7cdac','#ffe0c6'],hand:GLOVE,hair:['#1d1b26','#35313f','#4d4859','#7d778d'],brow:'#1d1b26',blush:true,eye:'sharp',iris:{D:'#2a3350',P:'#141a2c',I:'#4f6ea8',L:'#a2c0ee'},
 top:UNIFORM,legs:['#141c33','#263558','#41547f'],legW:[7.2,6.8,6.4],shoe:['#16161c','#2c2c36','#565666'],sole:'#0f0f14',sleeve:{cuff:GOLD[1],band:.9},...hairShort,
 behind(k){},
 body(k){hips(k);const t=torso(k,70,.5);if(k.view==='front'){t.paint(k.poly([[32,46],[40,46],[36,56]]),WHITE);lay(k.p,k.poly([[34.8,48],[37.2,48],[37.6,54],[36,56.4],[34.4,54]]),['#8f2431','#d23f4e','#f07a80'],{ink:null});for(const q of [-1,1])line(k.p,k.at([[36+q*4.6,46],[36,57]]),UNIFORM[0],t);for(const y of [58.5,62.5,66.5])for(const x of [33,39]){k.p.set(x,y+k.hy,GOLD[1]);k.p.set(x+1,y+k.hy,GOLD[0])}t.paint(k.poly(quad(41.6,53,45.6,55)),'#f4f7fb');k.p.set(43,53+k.hy,'#2f8f86')}
  if(k.view==='side'){t.paint(k.poly([[41,46],[44,49],[43,54],[41,52]]),WHITE);for(const y of [57,61,65])k.p.set(42,y+k.hy,GOLD[1]);line(k.p,k.at([[30,64],[43,65]]),UNIFORM[0],t)}
  if(k.view==='back'){line(k.p,k.at([[36,58],[36,70]]),UNIFORM[0],t);line(k.p,k.at([[28,62],[44,62]]),UNIFORM[0],t)}},
 wearFront:driverCap,wearSide:driverCap,wearBack:driverCap};

// --- Rin: second-hand clothes ------------------------------------------------------------------------
const DENIM=['#34457a','#5b76b8','#90abe0'],PLAID=['#7a3f34','#b8654e','#dd9476'],PATCH=['#eaa54e','#d85c76','#f5ead2','#58b090'];
const mint=(k,y)=>{for(const x of [24,48]){k.p.set(x,y+k.hy,GOLD[1]);k.p.set(x,y+1+k.hy,GOLD[0])}};
CAST.rin={tall:3,broad:.2,skin:['#eeb096','#ffe0ce','#fff0e6'],hair:['#1f766a','#45bda8','#86e4d0','#d2fff2'],brow:'#1f766a',eye:'sharp',blush:true,iris:{D:'#6a3a1c',P:'#331a0b',I:'#c47a34',L:'#ffc878'},
 top:DENIM,legs:PLAID,legW:[8,8,8.4],shoe:['#232028','#46414f','#7a7386'],sole:'#f1ece2',sleeve:{w:6.8,cuff:'#f5ead2',band:1.2},
 behind(k){},
 body(k){hips(k,71);const t=torso(k,67,.9);if(k.view==='front'){t.paint(k.poly([[32,46],[40,46],[39.6,68],[32.4,68]]),'#2c2733');line(k.p,k.at([[34,55],[36,57],[38,55]]),'#86e4d0',t);line(k.p,k.at([[32,47],[32,67]]),DENIM[0],t);line(k.p,k.at([[40,47],[40,67]]),DENIM[0],t);t.paint(k.poly(quad(26,57,30,61)),PATCH[0]);t.paint(k.poly(quad(42,54,46,58)),PATCH[1]);t.paint(k.poly(quad(42,62,47,66)),PATCH[3]);t.paint(k.poly(quad(26,63,29,67)),PATCH[2]);for(const [x,y] of [[25,56],[30,58],[41,55],[44,59]])k.p.set(x,y+k.hy,WHITE)}
  if(k.view==='side'){t.paint(k.poly([[42,47],[46,50],[46,68],[43,68]]),'#2c2733');t.paint(k.poly(quad(29,59,34,64)),PATCH[0])}
  if(k.view==='back'){t.paint(k.poly(quad(29,52,36,59)),PATCH[1]);t.paint(k.poly(quad(36,52,43,59)),PATCH[0]);t.paint(k.poly(quad(29,59,36,65)),PATCH[3]);t.paint(k.poly(quad(36,59,43,65)),PATCH[2]);for(let i=0;i<7;i++){k.p.set(30+i*2,58+k.hy,WHITE);k.p.set(36,53+i*2+k.hy,WHITE)}}
  lay(k.p,k.poly(k.view==='side'?[[33,45.4],[42,45.4],[42.6,49],[33,49.6]]:[[30.4,45.4],[41.6,45.4],[42.6,49],[36,51],[29.4,49]]),['#b88f2c','#f0cf5a','#fff0a8'],{dx:1,dy:1})},
 hairFront(k){hair(k,k.c(23.4,27,19.4,37,22-k.w*.4,46,7.6),k.c(48.6,26,53,40,49+k.w*.6,55+k.up*.6,8));const h=hair(k,dome(k),k.c(33,22,27,30,21.4,37,9),k.c(35,22,33,31,27,38,8),k.c(37,21,40,30,35.6,36,8),k.c(40,22,46,29,44.6,37,8),k.c(45,24,50,30,51.6,39,7.4),k.c(24.6,22,20,28,18,34,6),k.c(47.4,21,52.6,26,54.6,33,6));strands(k,h,[[[34,16],[29,22],[24,32]],[[36,17],[33,26],[30,34]],[[38,17],[40,24],[38,32]],[[42,18],[46,25],[47,33]]]);shine(k,h,SHINE);mint(k,43)},
 hairSide(k){const f=k.f,h=hair(k,domeS(k),k.ell(30,33,11,8.4),k.c(27,32,19,40,20,46+f*.5,8),k.c(33,33,30,46,26,52+f*.6,7.6),k.c(25,23,18,28,13.6,33+f*.4,6.6),...FRINGE_S(k));strands(k,h,LINES_S);shine(k,h,SHINE_S);k.p.set(37,42+k.hy,GOLD[1]);k.p.set(37,43+k.hy,GOLD[0])},
 hairBack(k){const g=k.s,h=hair(k,k.ell(36,30,15.6,15.6),k.ell(36,36,14.6,9),k.c(25,34,20,42,22+g,48,8),k.c(32,38,30,45,30+g,49,9),k.c(40,38,41,46,40+g,50,9),k.c(47,34,53,43,51+g,54,8.4));strands(k,h,LINES_B);shine(k,h,SHINE)}};

// --- Kaede: fireworks ----------------------------------------------------------------------------------
const NIGHT=['#231a33','#43335c','#6a558a'],SHELL=['#a87c44','#e0bd7e','#f9e6b8'],TOWEL=['#bfc8d6','#f4f6fa',WHITE],SPARK=['#ff6f7d','#ffd36a','#7fe8dc','#ffa050'];
const shell=(k,x,y,r=7)=>{const q=lay(k.p,k.ell(x,y,r,r),SHELL);line(k.p,k.at([[x-r,y-1],[x,y+1.4],[x+r,y-1]]),'#d8402f',q);line(k.p,k.at([[x-r,y],[x,y+2.4],[x+r,y]]),'#d8402f',q);line(k.p,k.at([[x-1,y-r],[x+1,y],[x-1,y+r]]),SHELL[0],q);line(k.p,k.at([[x,y-r],[x+1,y-r-4],[x+3,y-r-5]]),'#6a4a2c')};
const burst=(k,t,x,y,n,r)=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2,c=SPARK[i%4];for(const d of [r*.5,r*.75,r])t.dots([[Math.round(x+Math.cos(a)*d),Math.round(y+k.hy+Math.sin(a)*d)]],c)}t.dots([[x,y+k.hy],[x-1,y+k.hy]],WHITE)};
CAST.kaede={tall:2,skin:['#e4a584','#ffd8be','#ffeada'],hair:['#55202a','#93404a','#c46a70','#f4b4b0'],brow:'#55202a',iris:{D:'#5a2a1f',P:'#2d1210',I:'#c0562f',L:'#ffb054'},
 top:NIGHT,legs:['#20243a','#3b4264','#5f6990'],legW:[7,6.6,5.8],shoe:['#b5b2bd','#f1eee9',WHITE],sole:'#3a3444',sleeve:{w:6.8,cuff:'#e0483a',band:1.2},
 behind(k){if(k.view==='front')hair(k,k.c(44,18,60+k.w,20,57+k.w,46+k.up,9),k.c(46,20,54,34,61+k.w,40+k.up,7))},
 body(k){hips(k);const t=torso(k,70,1);band(k,t,67,70.4,'#e0483a');if(k.view==='front'){t.paint(k.poly([[33,46],[39,46],[37.6,60],[38.6,72],[33.4,72],[34.4,60]]),'#f8f3e6');for(const s of [-1,1])for(const d of [0,1])line(k.p,k.at([[36+s*(4+d),47],[36+s*(2.4+d),58],[36+s*(3.4+d),70]]),'#e0483a',t);burst(k,t,28,62,8,3);burst(k,t,44,63,8,3);band(k,t,61,62.4,'#e9c67e')}
  if(k.view==='side'){for(const d of [0,1])line(k.p,k.at([[41+d,48],[42+d,58],[42+d,69]]),'#e0483a',t);burst(k,t,32,60,8,4)}
  if(k.view==='back')burst(k,t,36,58,14,7.4);
  lay(k.p,k.poly(k.view==='side'?[[31.6,45],[43,45],[43.6,49],[31,49.6]]:[[29,45],[43,45],[44.4,48.6],[36,51.4],[27.6,48.6]]),TOWEL,{dx:1,dy:1});if(k.view==='front')lay(k.p,k.poly([[31,48.6],[34.4,50],[33.6,57],[30,56]]),TOWEL,{dx:1,dy:1})},
 arms(k,arm,R,L){if(k.pose==='wave'){arm([R,[51.6,58],[47,62.6]]);shell(k,46,58,6.4);return true}arm([R,[50.4,61],[44.6,62.4]]);arm([L,[21.6,61],[27.4,62.4]]);shell(k,36,59+k.w*.4);return true},
 armsSide(k,arm){shell(k,49,57+k.f*.4,6.6);arm([[36,53],[36.6,61],[43.6,61.4+k.f*.4]])},
 hairFront(k){hair(k,k.c(23.4,28,21,38,22.6,46,5),k.c(48.6,28,51,38,49.4,46,5));const h=hair(k,dome(k),k.c(25,21,20.4,25,18.6,31,6),k.c(47,21,51.6,25,53.4,31,6),...FRINGE(k));strands(k,h,LINES);shine(k,h,SHINE);const b=lay(k.p,k.poly([[21.6,22],[50.4,22],[51,25.6],[21,25.6]]),['#a82c20','#e0483a','#ff8a72'],{dx:1,dy:1});for(const x of [27,33,39,45])b.dots([[x,24+k.hy],[x+1,23+k.hy]],WHITE)},
 hairSide(k){const f=k.f;hair(k,k.c(27,17,13,14,7,31+f,10),k.c(26,19,16,24,9,40-f,8));const h=hair(k,both(k.ell(35.6,29.5,14.8,15.2),(x,y)=>y<27+k.hy||x<36-(y-k.hy-27)*.35),k.c(37,29,39.4,38,36,46+f*.3,5),...FRINGE_S(k));strands(k,h,LINES_S);shine(k,h,SHINE_S);lay(k.p,k.poly([[22,22.4],[50,22.4],[50.6,26],[21.6,26]]),['#a82c20','#e0483a','#ff8a72'],{dx:1,dy:1});lay(k.p,k.ell(25.4,18.6,2.6,2.8),TOWEL,thin)},
 hairBack(k){const g=k.s*2.4,h=hair(k,k.ell(36,30,15.2,15.4),k.ell(36,35,13,9.6));strands(k,h,LINES_B);lay(k.p,k.poly([[21.4,22.4],[50.6,22.4],[51,26],[21,26]]),['#a82c20','#e0483a','#ff8a72'],{dx:1,dy:1});const t=hair(k,k.c(36,17,29+g*.4,34,30+g*1.3,51,9),k.c(36,17,43+g*.4,34,41+g*1.3,49,9),k.c(36,17,36+g*.5,36,36+g*1.5,56,9));strands(k,t,[[[35,24],[33+g*.5,42]],[[38,24],[39+g*.5,42]]]);lay(k.p,k.ell(36,17,3.4,2.8),TOWEL,thin)}};

// --- Tetsu: a one-man factory -------------------------------------------------------------------------
const OVERALL=['#3c5862','#64909e','#98c0ca'],BRASS=['#8a5a1c','#d99a3a','#ffd07c'],LENS=['#2c6f86','#6fd0e4','#d6fbff'];
const goggles=k=>{const s=k.view==='side';line(k.p,k.at([[21,24],[51,24]]),'#3a2f2c');line(k.p,k.at([[21,25],[51,25]]),'#5c4a42');if(k.view==='back')return;for(const x of s?[44]:[29.6,42.4]){lay(k.p,k.ell(x,23.6,s?4.2:5.2,4.6),BRASS,thin);const q=lay(k.p,k.ell(x,23.6,s?2.6:3.4,2.9),LENS,{ink:null});q.dots([[x-1,22+k.hy],[x,22+k.hy]],WHITE)}if(!s)lay(k.p,k.poly(quad(35,22.6,37.4,24.8)),BRASS,{ink:null})};
const wrench=(k,x,y)=>{line(k.p,k.at([[x-1,y],[x-1,y+10]]),INK);line(k.p,k.at([[x,y],[x,y+10]]),'#aeb9c4');line(k.p,k.at([[x+1,y],[x+1,y+10]]),'#7e8a98');line(k.p,k.at([[x+2,y],[x+2,y+10]]),INK);lay(k.p,any(k.ell(x+.6,y-1.6,3.2,3)),['#7e8a98','#bcc7d1','#eef4f8'],thin);k.p.set(x,y-4+k.hy,null);k.p.set(x+1,y-4+k.hy,null);k.p.set(x,y-3+k.hy,INK);k.p.set(x+1,y-3+k.hy,INK)};
CAST.tetsu={tall:1,broad:1.6,skin:['#c08058','#e6aa84','#f6caa8'],lip:'#c47660',hair:['#6d7684','#a9b4c0','#dbe3ea',WHITE],brow:'#e0e6ec',browLight:true,eye:'old',blush:true,iris:{D:'#35231a',P:'#1a110d',I:'#6b4a35',L:'#b08a63'},
 top:OVERALL,legs:['#34505a','#56808d','#86b0bb'],legW:[7.8,7.4,7],shoe:['#3d2a1c','#6e4d33','#a47a56'],sole:'#241810',sleeve:{w:6.8,cuff:'#3c5862',band:1.2},
 behind(k){},
 body(k){hips(k);const t=torso(k,67);band(k,t,62,64.6,'#6b4a2c');if(k.view==='front'){line(k.p,k.at([[36,50],[36,62]]),OVERALL[0],t);t.paint(k.poly([[33,46],[39,46],[36,51.4]]),'#f3ead4');lay(k.p,k.poly([[30,45.6],[35,50.6],[31.6,52.6],[28.4,48]]),OVERALL,{ink:OVERALL[0],dy:1});lay(k.p,k.poly([[42,45.6],[37,50.6],[40.4,52.6],[43.6,48]]),OVERALL,{ink:OVERALL[0],dy:1});for(const x of [27,41]){t.paint(k.poly(quad(x,55,x+5,56)),OVERALL[0]);line(k.p,k.at([[x,55],[x,59],[x+4,59],[x+4,55]]),OVERALL[0],t)}line(k.p,k.at([[43,53],[43,56]]),'#e8a04a',t);k.p.set(36,63+k.hy,BRASS[2]);k.p.set(35,63+k.hy,BRASS[1]);t.dots([[29,60+k.hy],[30,60+k.hy],[30,61+k.hy],[40,66+k.hy]],'#33444c');wrench(k,47.6,62)}
  if(k.view==='side'){t.paint(k.poly([[41,46],[44,49],[42,52]]),'#f3ead4');wrench(k,31,61+k.f*.3)}
  if(k.view==='back'){line(k.p,k.at([[28,52],[44,52]]),OVERALL[0],t);for(const [x,y] of [[34,55],[36,55],[38,55],[36,57],[34,59],[36,59],[38,59]])t.dots([[x,y+k.hy]],'#f3ead4');wrench(k,25,62)}},
 hairFront(k){const h=hair(k,dome(k,25,15,15.4),k.c(25,23,21,29,22,38,6),k.c(47,23,51,29,50,38,6),k.c(30,16,26,10.6,21.6,11.6,6),k.c(36,15,35,8.6,31,7.4,6),k.c(42,16,46,10.6,50.4,11.6,6),k.c(38,15,41,9,44,8,5));strands(k,h,[[[30,16],[28,21]],[[36,14],[36,21]],[[42,16],[44,21]]]);shine(k,h,[[27,18,3],[41,18,3]])},
 hairSide(k){const h=hair(k,both(k.ell(35.4,29.5,14.8,15.4),(x,y)=>y<25+k.hy||x<33-(y-k.hy-21)*.2),k.c(25,20,19,16,14,18+k.f*.4,7),k.c(24,27,18,28,13.6,30+k.f*.4,7),k.c(25,35,20,39,17,39,6),k.c(36,16,33,9.6,28,9,6),k.c(41,16,42,10,38.6,7.6,6),k.c(35,28,37,35,35,41,4.8));strands(k,h,[[[30,17],[25,23]],[[32,30],[26,36]]]);shine(k,h,[[30,18,3]])},
 hairBack(k){const h=hair(k,k.ell(36,30,15,15.6),k.ell(36,36,12.8,8.6),k.c(30,16,26,10.6,21.6,11.6,6),k.c(36,15,36,8.6,32,7.4,6),k.c(42,16,46,10.6,50.4,11.6,6),k.c(28,40,26,44,23.6,45,6),k.c(36,41,36,46,34,48,6),k.c(43,40,45,44,47.6,45,6));strands(k,h,LINES_B)},
 faceExtra(k,f){for(let y=42;y<47;y++)for(let x=26;x<52;x++)if((x+y)%2&&(k.view==='side'?x>39:y>43||Math.abs(x-35.5)>7))f.dots([[x,y+k.hy]],'#b0937e')},
 wearFront(k){goggles(k);lay(k.p,any(k.c(36,41,31,40.6,28,43,3.4),k.c(36,41,41,40.6,44,43,3.4)),k.C.hair,{ink:SOFT,dx:1,dy:1});if(k.mouth==='smile')line(k.p,k.at([[34,44],[38,44]]),'#8f2d30')},
 wearSide(k){goggles(k);lay(k.p,k.c(50,41.4,46,40.4,42,43.4,3.4),k.C.hair,{ink:SOFT,dx:1,dy:1})},wearBack:goggles};

// --- Hina: first grader --------------------------------------------------------------------------------
const YELLOW=['#c8921a','#ffd63c','#fff09c'],PACKRED=['#99222a','#e2434a','#ff8a86'],BLOUSE=['#b9c4da','#f6f8ff',WHITE];
const schoolHat=k=>{const s=k.view==='side',x=s?35.4:36,d=lay(k.p,both(k.ell(x,24.4,15.6,14.6),(u,y)=>y<25+k.hy),YELLOW);d.paint(k.poly(quad(0,21.4,W,23.6)),'#3e6cc0');for(const q of [-5,0,5])line(k.p,k.at([[x+q*.4,10],[x+q,21]]),YELLOW[0],d);lay(k.p,k.ell(x,25.4,s?19:19.4,3.8),YELLOW,{dy:1})};
const tail=(k,x,y,d,f=0)=>{hair(k,k.c(x,y,x+d*8,y+2,x+d*(8+f),y+15,7.6),k.c(x,y+1,x+d*3,y+8,x+d*(3+f),y+16,6));lay(k.p,k.ell(x+d*.6,y,2.2,2.4),PACKRED,thin)};
CAST.hina={tall:-7,broad:-1.6,skin:['#f2b79c','#ffe2cf','#fff1e8'],hair:['#2c1f2a','#4f3a48','#76596a','#b394a4'],brow:'#2c1f2a',iris:{D:'#4a2a1c',P:'#26120b',I:'#9a5c34',L:'#f0b070'},stride:6,
 top:BLOUSE,legs:['#f2b79c','#ffe2cf','#fff1e8'],legW:[5.8,5.4,5],hem:WHITE,shoe:['#a82a38','#e8505a','#ff9c98'],sole:WHITE,sleeve:{w:5.6,cuff:'#b9c4da'},
 behind(k){if(k.view==='front'){lay(k.p,k.poly([[24,47],[48,47],[49.6,50],[49.6,62],[47,64],[25,64],[22.4,62],[22.4,50]]),PACKRED)}if(k.view==='side')lay(k.p,k.poly([[16,46.6],[29,46.6],[29,63],[17,63],[15,61]]),PACKRED).paint(k.poly(quad(15,54,24,55.4)),PACKRED[0])},
 body(k){skirt(k,['#2a3766','#45599c','#6f86cc']);const t=torso(k,64);if(k.view==='front'){line(k.p,k.at([[36,50],[36,62]]),BLOUSE[0],t);strap(k,[[29,47],[29,59]],PACKRED[1],t);strap(k,[[42,47],[42,59]],PACKRED[1],t);lay(k.p,k.poly([[30.6,45.6],[36,48.6],[41.4,45.6],[42,49],[36,51.4],[30,49]]),BLOUSE,{ink:BLOUSE[0],dy:1});lay(k.p,any(k.poly([[36,50.4],[32.4,48.8],[32.4,52.6]]),k.poly([[36,50.4],[39.6,48.8],[39.6,52.6]])),PACKRED,{ink:SOFT,dx:1,dy:1});t.paint(k.poly(quad(38,55,41.4,58)),'#ffd63c')}
  if(k.view==='side')strap(k,[[33,48],[34,58]],PACKRED[1],t);
  if(k.view==='back'){const q=lay(k.p,k.poly([[26,46],[46,46],[48,49],[48,63],[46,65],[26,65],[24,63],[24,49]]),PACKRED);line(k.p,k.at([[25,58],[47,58]]),PACKRED[0],q);q.paint(k.poly(quad(34.6,57,37.4,60)),GOLD[1]);line(k.p,k.at([[28,47],[28,57]]),PACKRED[2],q);lay(k.p,k.poly(quad(46.6,58,50.4,63)),YELLOW,thin)}},
 hairFront(k){tail(k,21.6,37,-1,k.w);tail(k,50.4,37,1,k.w);hair(k,dome(k),...FRINGE(k))},
 hairSide(k){const h=hair(k,domeS(k),k.ell(31,33,11,8),...FRINGE_S(k));strands(k,h,LINES_S);tail(k,26,38,-1,k.f)},
 hairBack(k){const h=hair(k,k.ell(36,30,15,15.2),k.ell(36,35,13,9));strands(k,h,LINES_B);tail(k,22.6,38,-1,k.s);tail(k,49.4,38,1,-k.s)},
 wearFront:schoolHat,wearSide:schoolHat,wearBack:schoolHat};
