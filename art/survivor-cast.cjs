// Draws the other fourteen survivors with the tools of survivor-mina.cjs and writes dist/survivor-<name>.png.
// The six of Machida and Adachi are in survivor-suburbs.cjs.
// usage: node art/survivor-cast.cjs            all fourteen sheets
//        node art/survivor-cast.cjs out.png a,b  enlarged preview of some of them
const fs=require('fs'),path=require('path'),{W,H,INK,SOFT,EYE,EYES,Pic,inPoly,inEllipse,inLimb,any,both,not,lay,line,stamp,add,curl,outline,sheet,png}=require('./survivor-mina.cjs');
const TAU=Math.PI*2,soft={ink:SOFT,dx:1,dy:1},WHITE='#ffffff';
Object.assign(EYE,{sharp:['........','.KKKKKK.','KKvDDvKK','..WDPw..','..wPIw..','..wILw..','...LL...','........'],old:['........','..KKKK..','.KKDDKK.','..wDPw..','..wIIw..','........','........','........']});
const quad=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];

// An unbroken sleeve, as Mina's. `S`: m cloth, cuff colour, hand skin, body colours it melts into at the shoulder.
function sleeve(k,[a,e,b],hand=true,m=k.C.top){
 const {p,C}=k,S=C.sleeve||{},q=[e[0]*1.6-(a[0]+b[0])*.3,e[1]*1.6-(a[1]+b[1])*.3],pts=[],ws=[];
 for(let i=0;i<=12;i++){const t=i/12,u=1-t;pts.push([u*u*a[0]+2*u*t*q[0]+t*t*b[0],u*u*a[1]+2*u*t*q[1]+t*t*b[1]]);ws.push((S.w||6.2)+Math.sin(t*2.6)*.7)}
 const l=Math.hypot(b[0]-q[0],b[1]-q[1]),d=[(b[0]-q[0])/l,(b[1]-q[1])/l];
 if(S.hang)lay(p,inPoly([[b[0]-3.4,b[1]-3],[b[0]+3.4,b[1]-3],[b[0]+3.8-d[0]*2,b[1]+8],[b[0]-3.8-d[0]*2,b[1]+8]]),m,{dx:1,dy:1}).paint(inPoly(quad(0,b[1]+6,W,b[1]+9)),S.cuff);
 if(hand)lay(p,inEllipse(b[0]+d[0]*3.6,b[1]+d[1]*3.6,2.6,2.6),C.hand||C.skin,{dx:1,dy:1});
 if(S.short)lay(p,inLimb(pts,ws.map(w=>w-1.4)),C.skin,{dx:1,dy:1});
 const n=S.short?7:13,was=p.p.slice(),cloth=new Set(C.top),s=lay(p,inLimb(pts.slice(0,n),ws.slice(0,n).map(w=>w+(S.short?.8:0))),m,{dx:1,dy:1});
 const end=pts[n-1];if(S.cuff&&!S.hang)s.paint((x,y)=>{const v=(x-end[0])*d[0]+(y-end[1])*d[1];return v>(S.short?-.6:1-(S.band||1.2))&&v<(S.short?4:1.6+(S.band||0))},S.cuff);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if((x-a[0])**2+(y-a[1])**2<23&&cloth.has(was[y*W+x])&&(p.p[y*W+x]===INK||s.has(x,y)))p.p[y*W+x]=m[1];
}
const shoeFront=(k,fx,fy,lift)=>{const {p,C}=k,sh=lay(p,inPoly(add([[-3.4,-4],[3.4,-4],[4.2,.6],[4.2,3.6],[-4.2,3.6],[-4.2,.6]],fx,fy)),C.shoe,{dy:1});if(C.toe)sh.paint(inPoly(add(quad(-5,.4,5,3),fx,fy)),C.toe);sh.paint(inPoly(add(quad(-5,2.4,5,5),fx,fy)),C.sole);return sh};

function makeView(C,view,o){
 const {pose='wait',eyes='open',mouth='worried',step=0,bob=0,wind=0}=o,p=new Pic(),run=view!=='front'||pose==='run',a=run?step*Math.PI/3:0,k={p,C,view,pose,run,a,s:Math.sin(a),w:wind,step,eyes,mouth,b:C.broad||0,f:Math.sin(a*2)*1.6,up:run&&view==='front'?-3-Math.round(Math.sin(a*2)*1.5):0};
 k.hy=-C.tall+(run?-Math.round(Math.abs(k.s)*2):bob);k.at=(pts,dx=0)=>add(pts,dx,k.hy);k.P=(x,y)=>[x,y+k.hy];k.poly=pts=>inPoly(k.at(pts));k.ell=(x,y,rx,ry)=>inEllipse(x,y+k.hy,rx,ry);k.c=(x0,y0,x1,y1,x2,y2,w)=>curl(k.P(x0,y0),k.P(x1,y1),k.P(x2,y2),w);
 return k;
}
const headFront=k=>{const {p,C,at,ell}=k,face=lay(p,any(ell(36,34,12.6,11.4),k.poly(C.jaw||[[24,36],[48,36],[45,42.5],[40,46],[36,46.8],[32,46],[27,42.5]])),C.skin,{dx:1,dy:1,lx:0,ly:0});face.paint(k.poly(quad(22,20,50,33)),C.skin[0]);if(C.browLight)face.paint(k.poly(quad(26,20,46,33)),C.skin[1]);return face};
const features=k=>{const {p,C,P,hy,eyes,mouth}=k,E={...EYES,...C.iris},open=eyes==='open'?C.eye||'open':eyes;
 stamp(p,26,33+hy,EYE[open],E);stamp(p,38,33+hy,EYE[open],eyes==='open'?{...E,W:E.w,w:E.W}:E,true);
 const brow=C.brow;if(eyes!=='happy'||C.eye){const l=C.eye?1:0;line(p,[P(27,31+l),P(31,30)],brow);line(p,[P(41,30),P(45,31+l)],brow);if(C.eye==='sharp'){line(p,[P(28,30),P(31,29)],brow);line(p,[P(41,29),P(44,30)],brow)}}
 if(!C.eye||C.blush)for(const x of [25,45]){p.set(x,41+hy,'#ff9d8c');p.set(x+1,41+hy,'#ffb5a2');p.set(x+(x<36?2:-1),41+hy,'#ff9d8c')}
 if(mouth==='worried')for(const [x,y,c] of [[35,43,'#a8433c'],[36,43,'#a8433c'],[35,44,C.lip||'#e98a78'],[36,44,C.lip||'#e98a78']])p.set(x,y+hy,c);
 if(mouth==='smile')stamp(p,33,42+hy,['MMMMMM','MwwwwM','.MTTM.','..MM..'],{M:'#8f2d30',w:WHITE,T:'#ee7d76'});
};

function front(C,o){
 const k=makeView(C,'front',o),{p,P,at,hy,run,a,b}=k;C.behind?.(k);
 const leg=(x,ph)=>{const s=run?Math.sin(a+ph):0,lift=run?Math.max(0,s)*(C.stride??10):0,side=x<36?-1:1,fx=x+side*(run?Math.max(0,s)*1.6:0),fy=84-lift,w=C.legW||[6.4,6,5],y0=68+hy;
  const l=lay(p,inLimb([[x,y0],[x+side*lift*.12,(y0+fy)/2-lift*.15],[fx,fy]],[w[0],w[1]+lift*.08,w[2]]),C.legs);if(C.hem)l.paint(inPoly(quad(0,fy-6,W,fy-3.4)),C.hem);shoeFront(k,fx,fy,lift)};
 for(const l of run&&Math.sin(a)>0?[[40.8,Math.PI],[31.2,0]]:[[31.2,0],[40.8,Math.PI]])leg(l[0]+Math.sign(l[0]-36)*b*.3,l[1]);
 lay(p,k.poly([[33,43],[39,43],[39.6,49],[36,51],[32.4,49]]),[C.skin[0],C.skin[0],C.skin[0]],{ink:null});
 C.body(k);
 const R=[46+b,52.5],L=[26-b,52.5],arm=(q,h)=>sleeve(k,at(q),h);
 if(C.arms?.(k,arm,R,L));else if(run){const s=k.s;arm([R,[50.4+b,59.5],[46.5+b-s,58.6-s*2.6]]);arm([L,[21.6-b,59.5],[25.5-b-s,58.6+s*2.6]])}
 else if(o.pose==='wave')arm([R,[50+b,58],[48.6+b,64]]);
 else{arm([R,[48.4+b,60],[41,59.6]]);arm([L,[23.6-b,60],[31,59.6]]);const h=lay(p,k.ell(36,58.6,3.8,3.4),C.hand||C.skin,{dx:1,dy:1});line(p,[P(36,56),P(36,60)],(C.hand||C.skin)[0],h);p.set(34,58+hy,(C.hand||C.skin)[0]);p.set(38,58+hy,(C.hand||C.skin)[0])}
 const face=headFront(k);C.faceExtra?.(k,face);C.hairFront(k);features(k);C.wearFront?.(k);
 if(o.pose==='wave'){const d=o.step%2?2:-2,hx=13.5+d-b*.4,hh=33+hy,t=d>0?.8:-.8,m=C.hand||C.skin;sleeve(k,[P(...L),P(18.6-b,48),[hx+.6,40+hy]],false);
  lay(p,any(inEllipse(hx,hh,3.2,3.2),inLimb([[hx,hh],[hx+.4,hh+3.4]],[4,4]),...[[-2.4,-4.6],[-.2,-5.8],[2,-5.2]].map(([u,v])=>inLimb([[hx+u*.8,hh-1],[hx+u+t,hh+v]],[1.9,1.8])),inLimb([[hx+2,hh],[hx+4.8,hh-1.8]],[2,1.8])),m,{dx:1,dy:1,lx:0,ly:0})}
 return outline(p);
}

function side(C,o){
 const k=makeView(C,'side',o),{p,a}=k,len=8.6+C.tall/2,stride=(C.stride??10)/10;
 const legOf=ph=>{const t=a+ph,th=(.18+.85*Math.sin(t))*stride,kn=(.3+1.45*Math.max(0,Math.cos(t-.25)))*stride,kx=33+Math.sin(th)*len,ky=68+Math.cos(th)*len,sh=th-kn;return{pts:[[33,68],[kx,ky],[kx+Math.sin(sh)*(len-.2),ky+Math.cos(sh)*(len-.2)]],r:-sh*.75-(Math.sin(t)>.7?.25:0)}};
 const L=[legOf(0),legOf(Math.PI)],low=Math.max(...L.map(l=>l.pts[2][1]));k.hy=Math.round(Math.max(-3-C.tall,Math.min(3-Math.min(0,C.tall),84-low)));const {at,P}=k,w=C.legW||[6.4,6,5];
 const leg=(l,far)=>{const pts=at(l.pts),[fx,fy]=pts[2],c=Math.cos(l.r),s=Math.sin(l.r),rot=q=>q.map(([x,y])=>[fx+x*c-y*s,fy+x*s+y*c]),q=lay(p,inLimb(pts,[w[0]+.6,w[1],w[2]]),far?[C.legs[0],C.legs[0],C.legs[1]]:C.legs);if(C.hem)q.paint((x,y)=>(x-fx)**2+(y-fy)**2<30,C.hem);
  const sh=lay(p,inPoly(rot([[-3,-4],[2.4,-4],[3,-1.4],[7,.4],[7.2,3.6],[-3.6,3.6],[-3.8,-.6]])),far?[C.shoe[0],C.shoe[0],C.shoe[1]]:C.shoe,{dy:1});if(C.toe)sh.paint(inPoly(rot(quad(4,-2,9,5))),C.toe);sh.paint(inPoly(rot(quad(-5,2.2,8,5))),C.sole)};
 const arm=(ph,far)=>{const t=.95*Math.sin(a+ph),ex=36+Math.sin(t-.15)*7,ey=53+Math.cos(t-.15)*7,q=t+1.25;sleeve(k,at([[36,53],[ex,ey],[ex+Math.sin(q)*6,ey+Math.cos(q)*6]]),true,far?[C.top[0],C.top[0],C.top[1]]:C.top)};
 C.behind?.(k);if(!C.armsSide)arm(0,true);leg(L[1],true);leg(L[0],false);C.body(k);
 const face=lay(p,any(k.ell(39,34,11,11.2),k.poly([[36,34],[50,34],[51.4,38.6],[49.6,40],[49.8,41.6],[47.6,45.4],[43,46.6],[37,45]])),C.skin,{dx:1,dy:1,lx:0,ly:0});face.paint(k.poly(quad(36,20,52,32)),C.browLight?C.skin[1]:C.skin[0]);C.faceExtra?.(k,face);
 stamp(p,43,33+k.hy,C.eye?['......','.KKKKK','KKvDDK','..wPD.','..wIw.','..wLw.','......']:['.KKKKK','KKKKKK','KvDDDK','.wPDv.','.wPIw.','.wIIw.','.wILw.','..LL..'],{...EYES,...C.iris});line(p,[P(44,30),P(48,31)],C.brow);if(C.eye==='sharp')line(p,[P(44,29),P(48,30)],C.brow);
 if(!C.eye||C.blush){p.set(41,41+k.hy,'#ff9d8c');p.set(42,41+k.hy,'#ffb5a2');p.set(43,41+k.hy,'#ff9d8c')}p.set(48,43+k.hy,'#a8433c');p.set(47,43+k.hy,'#a8433c');
 C.hairSide(k);C.wearSide?.(k);if(C.armsSide)C.armsSide(k,q=>sleeve(k,at(q)));else arm(Math.PI,false);C.over?.(k);return outline(p);
}

function back(C,o){
 const k=makeView(C,'back',o),{p,at,hy,s,a,b}=k;
 const leg=(x,ph)=>{const q=Math.max(0,Math.sin(a+ph)),lift=q*(C.stride??10),sd=x<36?-1:1,fx=x+sd*q,fy=84-lift,w=C.legW||[6.4,6,5],y0=68+hy,l=lay(p,inLimb([[x,y0],[x+sd*q,(y0+fy)/2+1],[fx,fy]],w),C.legs);if(C.hem)l.paint(inPoly(quad(0,fy-6,W,fy-3.4)),C.hem);
  if(lift>4){const sh=lay(p,inPoly(add([[-3.4,-3.6],[3.4,-3.6],[3.8,4.6],[2.6,6],[-2.6,6],[-3.8,4.6]],fx,fy-1)),C.under||[C.shoe[0],C.sole,C.sole],{dx:1,dy:1});for(const y of [0,2,4])line(p,[[fx-2,fy+y-1],[fx+1,fy+y-1]],(C.under||C.shoe)[0],sh)}
  else{const sh=lay(p,inPoly(add([[-3.4,-4],[3.4,-4],[4,3.6],[-4,3.6]],fx,fy)),C.shoe,{dy:1});sh.paint(inPoly(add(quad(-5,2.4,5,5),fx,fy)),C.sole)}};
 leg(31.2-b*.3,0);leg(40.8+b*.3,Math.PI);
 if(!C.armsBack){sleeve(k,at([[45.8+b,53],[51+b,58.6],[47.6+b+s*1.4,62-s*5]]),s<.3);sleeve(k,at([[26.2-b,53],[21-b,58.6],[24.4-b+s*1.4,62+s*5]]),s>-.3)}else C.armsBack(k,(q,h)=>sleeve(k,at(q),h));
 C.body(k);lay(p,k.ell(36,34,12.4,11.6),[C.skin[0],C.skin[0],C.skin[0]]);C.hairBack(k);C.wearBack?.(k);C.over?.(k);return outline(p);
}

// Cloth. One torso for the three views; `y` is the hem, `fl` how much it flares.
const torso=(k,y=65.6,fl=0,m=k.C.top)=>{const {b}=k,g=k.run?fl+.8*Math.sign(fl):fl;return lay(k.p,k.poly(k.view==='side'?[[31-b*.6,47],[41+b*.4,47],[43.6+b*.7,52],[42.4+b*.7+g*.5,y-1.4],[41+b*.6+g*.5,y],[27.6-b*.6-g*1.5,y-1],[26.4-b*.6-g*1.5,y-2.8],[28-b*.6,52]]:[[28-b,47],[44+b,47],[46.5+b,51],[47.2+b+g,y-1.6],[45.8+b+g,y],[26.2-b-g,y],[24.8-b-g,y-1.6],[25.5-b,51]]),m)};
const hips=(k,y=70)=>lay(k.p,k.poly(k.view==='side'?quad(28,61,42,y):quad(27-k.b,61,45+k.b,y)),k.C.legs);
const skirt=(k,m,trim)=>{const s=k.view==='side',g=k.run?1.5:0,q=lay(k.p,k.poly(s?[[27.4,60],[40,60.6],[43.6,71],[41,73],[25,72],[20.6,68.6+k.f*.6]]:[[27.5,61],[44.5,61],[49+g,71],[46.6,73],[25.4,73],[23-g,71]]),m);for(const [u,v] of s?[[30,26],[33.4,32],[37,38]]:[[30,27],[34,33],[38,39],[42,45]])line(k.p,[k.P(u,63),k.P(v,72)],m[0],q);return q};
const band=(k,t,y0,y1,c)=>t.paint(k.poly(quad(0,y0,W,y1)),c);
const strap=(k,pts,c,t)=>{for(const d of [0,1])line(k.p,k.at(pts,d),c,t)};

// Hair. Crown shared by most of them, and the three ways of seeing it.
const dome=(k,y=28,rx=15.4,ry=15.4)=>both(k.ell(36,29.5,rx,ry),(x,v)=>v<y+k.hy),hair=(k,...f)=>lay(k.p,any(...f),k.C.hair,soft);
const shine=(k,h,list)=>{for(const [x,y,n] of list){h.dots(Array.from({length:n},(_,i)=>[x+i,y+k.hy]),k.C.hair[3]);h.dots(Array.from({length:Math.max(1,n-1)},(_,i)=>[x+i,y+1+k.hy]),k.C.hair[2])}};
const strands=(k,h,list)=>{for(const l of list)line(k.p,k.at(l),k.C.hair[0],h)};
const SHINE=[[23,22,2],[26,21,3],[30,20,2],[34,20,3],[41,21,2],[45,22,2]],SHINE_S=[[25,22,3],[29,21,3],[34,20,3],[39,20,2],[43,21,3]];
const FRINGE=k=>[k.c(26,25,26,33,22.4,38,7.6),k.c(31,24,31,32,26.8,36.6,8),k.c(35.4,24,37,32,32.6,38,8.4),k.c(41,24,42.6,31,39.6,35.8,7.6),k.c(46,25,46.6,32,49.6,38,7.6)];
const FRINGE_S=k=>[k.c(48,23,52,29,49.6,35,6),k.c(44,23,46.6,31,42.4,36.6,7.4),k.c(39,25,41,33,36.6,39,7.6)];
const domeS=k=>both(k.ell(36,29.5,15,15.4),(x,y)=>y<28+k.hy||x<37-(y-k.hy-28)*.25);
const LINES=[[[35,16],[31,20],[29,29]],[[36,17],[34.6,23],[34,30]],[[38,18],[39.6,24],[39,31]],[[43,20],[44.6,25],[44.4,30]]],LINES_S=[[[39,16],[42,21],[42,30]],[[37,17],[37,24],[38,31]],[[33,18],[30,26],[31,36]]],LINES_B=[[[34,16],[29,25],[28,38]],[[36,16],[35,26],[35,40]],[[38,16],[42,25],[43,38]]];

const hairShort={ // under a cap or helmet
 hairFront(k){hair(k,k.c(25,26,24,31,21.6,33,6),k.c(30,26,30,31,26.8,33.4,6),k.c(35,26,36,31,32.6,33.6,6),k.c(41,26,42,31,39,33,6),k.c(46,26,47,31,49,33.4,6),k.c(24,28,22.6,35,24,40,4.4),k.c(48,28,49.4,35,48,40,4.4))},
 hairSide(k){hair(k,both(k.ell(34,33,13,11.4),(x,y)=>x<38-(y-k.hy-30)*.3),k.c(46,25,49,29,48,33,5),k.c(41,25,43,30,40,34,6),k.c(37,30,38.6,36,37,41,4.6),k.c(26,38,22,42,19.4,42+k.f*.4,5))},
 hairBack(k){const h=hair(k,k.ell(36,33,13.6,12.4),k.c(28,38,26.6,42,24.6,43.4,6),k.c(33,39,33,43,31.4,45.4,6),k.c(39,39,39,43,40.6,45.4,6),k.c(44,38,45.4,42,47.4,43.4,6));strands(k,h,[[[31,34],[30,44]],[[36,34],[36,45]],[[41,34],[42,44]]])}
};
const CAST={};

// --- Takumi: courier ----------------------------------------------------------------------------
const TEAL=['#14604f','#23907a','#4fbda2'],KIT=['#232a38','#3a4152','#5a6379'],ORANGE=['#b35418','#ef7f33','#ffa968'],CARD=['#a87c48','#d0a56a','#ecd0a0'];
const parcel=(k,x,y,w=16,h=11)=>{const q=lay(k.p,k.poly(quad(x,y,x+w,y+h)),CARD);q.paint(k.poly(quad(x+w/2-1,y,x+w/2+1.6,y+h)),'#f3e6c8')};
const cap=(k)=>{const {p}=k,s=k.view==='side',d=lay(p,both(k.ell(s?35.4:36,26.4,s?16.2:15.8,14.6),(x,y)=>y<27+k.hy),TEAL);
 if(k.view==='front'){lay(p,both(k.ell(36,26.2,14.6,5.4),(x,y)=>y>24.6+k.hy),TEAL,{dy:1});lay(p,k.poly(quad(32,15,40,21)),['#cfd8d2','#f7fbe8',WHITE],{ink:TEAL[0],dx:1,dy:1}).paint(k.poly(quad(34,17,38,19)),ORANGE[1])}
 if(s){lay(p,k.poly([[43,24],[56,26],[57,28.6],[43,28.6]]),TEAL,{dy:1});d.paint(k.poly(quad(44,16,49,21)),'#f7fbe8')}
 if(k.view==='back')lay(p,k.poly(quad(31,24.6,41,27.4)),[KIT[0],KIT[1],KIT[1]],{ink:TEAL[0]})
 line(p,k.at([[36,12],[36,23]]),TEAL[0],d);line(p,k.at([[33,11],[39,11]]),TEAL[2])};
CAST.takumi={tall:4,broad:1.2,skin:['#d99a78','#f6c8a6','#ffdcc0'],hair:['#1d1b26','#35313f','#4d4859','#7d778d'],brow:'#1d1b26',eye:'sharp',iris:{D:'#24382b',P:'#141c18',I:'#4b7d5b',L:'#8fce9b'},
 top:TEAL,legs:['#2c3140','#474d5e','#666e82'],legW:[7.2,6.8,6.4],shoe:['#8f431c','#d8763a','#f09a60'],sole:'#f4f1ea',sleeve:{cuff:'#e9f27a',band:1},...hairShort,
 behind(k){if(k.view==='front')lay(k.p,k.poly([[21,47],[51,47],[52,62],[50,64],[22,64],[20,62]]),ORANGE)},
 body(k){hips(k);if(k.view==='side')lay(k.p,k.poly([[15,46],[29,46],[30,64],[16,64],[14,61]]),ORANGE).paint(k.poly(quad(14,55,30,57)),'#f7fbe8');const t=torso(k);band(k,t,58,60.4,'#e9f27a');band(k,t,63.6,66,TEAL[0]);
  if(k.view==='front'){line(k.p,k.at([[36,50],[36,63]]),TEAL[0],t);strap(k,[[29,47],[29,58]],KIT[1],t);strap(k,[[42,47],[42,58]],KIT[1],t);lay(k.p,k.poly([[31,46],[36,50],[41,46],[42,49.4],[36,53],[30,49.4]]),TEAL)}
  if(k.view==='side')strap(k,[[33,48],[35,56]],KIT[1],t);
  if(k.view==='back'){const q=lay(k.p,k.poly([[23,46],[49,46],[50.4,49],[50.4,64],[48,66.4],[24,66.4],[21.6,64],[21.6,49]]),ORANGE);q.paint(k.poly(quad(20,57,52,59.4)),'#f7fbe8');q.paint(k.poly(quad(29,49.6,43,54.6)),KIT[1]);line(k.p,k.at([[23,48],[49,48]]),ORANGE[0],q)}},
 arms(k,arm,R,L){if(k.pose==='wave'){parcel(k,43,56,14,11);arm([R,[51.6,58],[48,63.4]]);return true}parcel(k,28,55.4);arm([R,[50.4,61],[46.4,61.6]]);arm([L,[21.6,61],[25.6,61.6]]);return true},
 armsSide(k,arm){parcel(k,42,52+k.f*.4,14,11);arm([[36,53],[36.6,61],[44,61.6+k.f*.4]])},
 wearFront:cap,wearSide:cap,wearBack:cap};

// --- Haru: schoolboy ------------------------------------------------------------------------------
const GAKU=['#1c2344','#324070','#5264a0'],LEATHER=['#5e3720','#9a6038','#c48a58'];
CAST.haru={tall:0,skin:['#eeb49a','#ffdfcc','#ffeee2'],hair:['#262a4d','#424a80','#6470b0','#a3afe6'],brow:'#262a4d',iris:{D:'#262c5c',P:'#14183a',I:'#4f62b8',L:'#94aef2'},
 top:GAKU,legs:['#161b33','#28315a','#414d80'],legW:[7,6.4,6],shoe:['#3d2418','#6f4630','#96684a'],sole:'#2a1a14',sleeve:{cuff:'#1c2344'},
 behind(k){},
 body(k){hips(k);const t=torso(k);if(k.view==='front'){line(k.p,k.at([[36,49],[36,64]]),GAKU[0],t);for(const y of [51,55,59,63]){k.p.set(36,y+k.hy,'#ffd95c');k.p.set(37,y+k.hy,'#c98a1f')}lay(k.p,k.poly([[31.4,45.6],[40.6,45.6],[41,49],[36,50.4],[31,49]]),GAKU,{dy:1});line(k.p,k.at([[33,46],[39,46]]),WHITE);strap(k,[[28,48],[45,62]],LEATHER[1],t)}
  if(k.view==='side'){lay(k.p,k.poly([[33,45.6],[42,45.6],[42,49],[33,49]]),GAKU,{dy:1});strap(k,[[38,48],[30,60]],LEATHER[1],t)}
  if(k.view==='back')strap(k,[[43,48],[27,62]],LEATHER[1],t);
  const [x,y]=k.view==='front'?[44,60]:k.view==='side'?[22,59+k.f*.5]:[20,60],q=lay(k.p,k.poly(quad(x,y,x+9,y+10)),LEATHER);q.paint(k.poly(quad(x,y,x+9,y+4)),LEATHER[0]);k.p.set(x+4,y+4+Math.round(k.hy),'#ffd95c')},
 hairFront(k){hair(k,k.c(23.4,28,21.6,37,18.6,41,6),k.c(48.6,28,50.4,37,53.4,41,6));const h=hair(k,dome(k),k.c(25,21,20.4,23,17.6,21.4,5.4),k.c(24,25,19.4,32,16.4,33,7),k.c(47,21,51.6,23,54.4,21.4,5.4),k.c(48,25,52.6,32,55.6,33,7),k.c(35,16,31,11,25.6,11.6,5),k.c(37,16,40,9.6,46,10.4,5.4),...FRINGE(k));strands(k,h,LINES);shine(k,h,SHINE)},
 hairSide(k){const f=k.f;const h=hair(k,domeS(k),k.c(26,21,20.6,21,17,18+f*.5,6.4),k.c(24,26,18,28.6,14.4,27+f*.5,7.4),k.c(25,33,19.6,37,16,36.6-f*.4,7.4),k.c(28,38,24.4,43,20.4,44+f*.4,7),k.c(37,16,32,10.6,26.6,11.4,5.4),k.c(36,30,38.4,37,35,42,5),...FRINGE_S(k));strands(k,h,LINES_S);shine(k,h,SHINE_S)},
 hairBack(k){const h=hair(k,k.ell(36,30,15.4,15.6),k.ell(36,36,13.6,10),k.c(25,21,20.4,23,17.6,21.4,5.4),k.c(24,26,19.4,33,16.4,34,7),k.c(47,21,51.6,23,54.4,21.4,5.4),k.c(48,26,52.6,33,55.6,34,7),k.c(37,16,41,11,46.4,11.6,5),k.c(35,16,32,9.6,26,10.4,5.4),k.c(26,37,22,42,18.6,43,7),k.c(46,37,50,42,53.4,43,7),k.c(31,41,30,47,26.6,49.4,7),k.c(37,42,37,48,35,51,7),k.c(42,41,43,46,46.4,49,7));strands(k,h,LINES_B);shine(k,h,SHINE)}};

// --- Yuji: firefighter ----------------------------------------------------------------------------
const COAT=['#96652a','#cf9638','#efc468'],HELM=['#bdb8ae','#f1eee6',WHITE],LIME='#eef27c';
const helmet=k=>{const {p}=k,s=k.view==='side',x=s?35.4:36;const d=lay(p,both(k.ell(x,25.4,17,15),(u,y)=>y<27+k.hy),HELM);d.paint(k.poly(quad(0,21.6,W,23.6)),'#d9422e');lay(p,both(k.ell(x,26.6,s?21:20.4,4),(u,y)=>y>24.4+k.hy),HELM,{dy:1});
 if(s)lay(p,k.poly([[27,10.4],[31,8.6],[40,8.6],[44,10.4],[44,12.6],[27,12.6]]),['#99281c','#d9422e','#f0705c'],{dx:1,dy:1});else lay(p,k.poly(quad(34.4,8.6,37.6,k.view==='back'?20:14)),['#99281c','#d9422e','#f0705c'],{dx:1,dy:1});
 if(k.view==='front')lay(p,k.poly([[32.4,15.6],[39.6,15.6],[39.6,20],[36,23.4],[32.4,20]]),['#b98a1c','#ffd34f','#fff0a8'],{dx:1,dy:1});if(s)lay(p,k.poly([[48,16],[51,18],[51.4,22.6],[48.6,22]]),['#b98a1c','#ffd34f','#fff0a8'],{dx:1,dy:1})};
CAST.yuji={tall:5,broad:2.2,skin:['#b3754e','#dba076','#edbd96'],lip:'#c47660',hand:['#22222a','#454550','#62626e'],hair:['#17151c','#2e2a34','#454050','#6d6679'],brow:'#17151c',eye:'sharp',jaw:[[24,36],[48,36],[46.4,43.4],[41,46.8],[36,47.4],[31,46.8],[25.6,43.4]],iris:{D:'#35231a',P:'#1a110d',I:'#6b4a35',L:'#b08a63'},
 top:COAT,legs:['#79521f','#ab762c','#cc9a4c'],legW:[8,7.6,7],hem:LIME,shoe:['#1b1b21','#363640','#565664'],sole:'#15151a',sleeve:{w:7,cuff:LIME,band:1.2},...hairShort,
 behind(k){},
 body(k){hips(k);const t=torso(k,72.4,1.2);for(const y of [56.4,67.6]){band(k,t,y,y+3,LIME);band(k,t,y+1,y+2,'#fdfdf0')}band(k,t,62,64.2,'#33333c');
  if(k.view==='front'){line(k.p,k.at([[36,49],[36,71]]),COAT[0],t);k.p.set(36,63+k.hy,'#cfd3d8');k.p.set(35,63+k.hy,'#cfd3d8');for(const y of [52,59,66])line(k.p,k.at([[35,y],[37,y]]),'#33333c',t);lay(k.p,k.poly([[29.6,45.4],[42.4,45.4],[43.4,49.6],[36,51.6],[28.6,49.6]]),COAT,{dy:1});strap(k,[[43,49],[44,61]],'#33333c',t)}
  if(k.view==='side'){lay(k.p,k.poly([[32,45.4],[43,45.4],[43,50],[32,50]]),COAT,{dy:1});lay(k.p,k.poly([[20,46],[27.4,46],[28,62],[20.6,62]]),['#99281c','#d9422e','#f0705c']).paint(k.poly(quad(19,46,29,48.4)),'#cfd3d8')}
  if(k.view==='back')lay(k.p,k.poly([[31,46],[41,46],[42,49],[42,62],[40.4,64],[31.6,64],[30,62],[30,49]]),['#99281c','#d9422e','#f0705c']).paint(k.poly(quad(29,45,43,48.4)),'#cfd3d8')},
 faceExtra(k,f){const c='#a9714f';for(let y=41;y<47;y++)for(let x=26;x<52;x++)if((x+y)%2&&(k.view==='side'?x>38&&y>42:Math.abs(x-35.5)+(y-41)*-1>(y<44?4:0)&&(y>43||Math.abs(x-35.5)>7)))f.dots([[x,y+k.hy]],c)},
 wearFront:helmet,wearSide:helmet,wearBack:helmet};

// --- Sachi: doctor --------------------------------------------------------------------------------
const GOWN=['#a9b8c6','#eaf0f5',WHITE],SCRUB=['#2f8485','#52b3b4','#8ad6d4'],RED=['#9c2a22','#e8574a','#ff8a78'];
const bag=(k,x,y)=>{const q=lay(k.p,k.poly(quad(x,y,x+10,y+9)),RED);q.paint(k.poly(quad(x+4,y+2,x+6,y+7)),WHITE);q.paint(k.poly(quad(x+2.4,y+3.6,x+7.6,y+5.4)),WHITE)};
CAST.sachi={tall:2,skin:['#eeb79d','#ffe2d0','#fff0e6'],hair:['#33221f','#5a3d35','#805a4c','#bd9282'],brow:'#33221f',browLight:true,iris:{D:'#1f4a52',P:'#12292e',I:'#3f93a0',L:'#93dde0'},
 top:GOWN,legs:SCRUB,legW:[7,6.6,6.2],shoe:['#a9a2b4','#f1ece8',WHITE],sole:'#8fa3ad',sleeve:{cuff:'#b9c8d4'},
 behind(k){},
 body(k){hips(k);if(k.view==='back')bag(k,18,61);const t=torso(k,73.4,1.6);
  if(k.view==='front'){t.paint(k.poly([[31,46],[41,46],[38.6,60],[40,75],[32,75],[33.4,60]]),SCRUB[1]);t.paint(k.poly([[33,46],[39,46],[36,52]]),k.C.skin[0]);line(k.p,k.at([[31,47],[33,60],[31,73]]),GOWN[0],t);line(k.p,k.at([[41,47],[39,60],[41,73]]),GOWN[0],t);line(k.p,k.at([[30,48],[31,54],[35,58]]),'#39455c',t);line(k.p,k.at([[42,48],[41,54],[36,58]]),'#39455c',t);line(k.p,k.at([[36,58],[36,61]]),'#39455c',t);lay(k.p,k.ell(36,62.6,1.6,1.6),['#8fa3ad','#cfd8dd',WHITE],{ink:'#39455c'});t.paint(k.poly(quad(42,56,46,59)),'#4a7ad0');bag(k,44,62)}
  if(k.view==='side'){t.paint(k.poly([[40,47],[45,50],[45,60],[41,60]]),SCRUB[1]);line(k.p,k.at([[37,48],[40,55]]),'#39455c',t);bag(k,21,60+k.f*.4)}
  if(k.view==='back'){line(k.p,k.at([[36,63],[36,73]]),GOWN[0],t);line(k.p,k.at([[28,60],[44,60]]),GOWN[0],t);line(k.p,k.at([[44,48],[26,62]]),'#3f5a66',t)}},
 hairFront(k){lay(k.p,k.ell(36,12.6,6.4,5.8),k.C.hair,soft);line(k.p,k.at([[31,16.6],[41,16.6]]),SCRUB[1]);hair(k,k.c(23,28,21,38,22.6,46,4),k.c(49,28,51,38,49.4,46,4));const h=hair(k,dome(k,22,14.8,14),k.c(35,18,26,21,22.4,33,9),k.c(37,18,46,21,49.6,33,9),k.c(34.6,17,29,22,25,28,7),k.c(37.4,17,43,22,47,28,7));strands(k,h,[[[36,16],[30,19],[25,26]],[[36,16],[42,19],[47,26]],[[34,16],[27,18],[23,24]],[[38,16],[45,18],[49,24]]]);shine(k,h,[[27,19,3],[31,18,2],[40,18,3],[44,19,2]])},
 hairSide(k){lay(k.p,k.ell(24,16.4,6.2,6),k.C.hair,soft);line(k.p,k.at([[26,21],[30,17]]),SCRUB[1]);const h=hair(k,both(k.ell(35.6,29.5,14.4,14.4),(x,y)=>y<24+k.hy||x<38.6-(y-k.hy-24)*.3),k.c(43,18,49,22,49,30,6),k.c(38,30,39,37,37,44,3),k.c(27,38,23,43,20,43+k.f*.4,4));strands(k,h,[[[42,17],[33,21],[27,20]],[[44,20],[36,25],[29,22]],[[36,35],[30,33],[25,24]]]);shine(k,h,[[29,21,2],[34,18,3],[39,18,3]])},
 hairBack(k){const h=hair(k,k.ell(36,30,14.6,14.6),k.ell(36,35,12.6,9.4));strands(k,h,[[[25,28],[30,22],[34,17]],[[47,28],[42,22],[38,17]],[[27,40],[32,30],[35,18]],[[45,40],[40,30],[37,18]],[[36,43],[36,20]]]);shine(k,h,[[27,23,3],[42,23,3]]);const q=lay(k.p,k.ell(36,16,7,6.4),k.C.hair,soft);line(k.p,k.at([[32,18],[35,13],[39,14],[40,18]]),k.C.hair[0],q);line(k.p,k.at([[31,21],[41,21]]),SCRUB[1])},
 wearFront(k){const c='#4a3f6a';for(const x of [30,42])for(let i=0;i<40;i++){const t=i/40*TAU;k.p.set(x-.5+Math.cos(t)*5,37+k.hy+Math.sin(t)*4.6,c)}line(k.p,k.at([[35,36],[36,36]]),c)},
 wearSide(k){const c='#4a3f6a';for(let i=0;i<40;i++){const t=i/40*TAU;k.p.set(46+Math.cos(t)*3.6,37+k.hy+Math.sin(t)*4.4,c)}line(k.p,k.at([[36,35],[42,36]]),c)}};

// --- Ren: guitarist -------------------------------------------------------------------------------
const LEATHERJ=['#1c1825','#3a3448','#625a74'],JEANS=['#2c4166','#4c6a9c','#7896c8'],WOOD=['#7c3319','#c05e2e','#e28c55'],NECKW=['#33201a','#5e3c28','#84583c'];
const guitar=(k,x,y,lean)=>{const n=(u,v)=>k.P(x+u*lean,y+v);lay(k.p,inLimb([n(0,0),n(9,-24)],[3.2,2.8]),NECKW,{dx:1});lay(k.p,inLimb([n(9,-24),n(11,-30)],[4.8,4]),NECKW,{dx:1});for(const q of [0,3]){k.p.set(...n(12.4,-25-q),'#e8edf4');k.p.set(...n(7.4,-27-q),'#e8edf4')}
 const b=lay(k.p,any(k.ell(x-lean*2.4,y+8,8.4,7),k.ell(x+lean*.6,y-.6,6.2,5.4)),WOOD);b.paint(k.ell(x-lean*.6,y+3.4,2.4,2.4),'#33201a');line(k.p,k.at([[x-lean*3.4,y+10],[x+lean*2.6,y-5]]),'#f0d8a8',b)};
CAST.ren={tall:2,broad:.6,skin:['#eeb096','#ffddc9','#ffece0'],hair:['#8a231d','#d63f2f','#f26d52','#ffab8c'],brow:'#8a231d',iris:{D:'#5c4a10',P:'#2e2508',I:'#a88a20',L:'#e8d060'},
 top:LEATHERJ,legs:JEANS,legW:[6.8,6.4,6],hem:'#9fb8de',shoe:['#8f1f1b','#cf3e33','#ee6a5a'],toe:'#f4f1ea',sole:'#f4f1ea',sleeve:{cuff:'#1c1825'},
 behind(k){if(k.view==='front')guitar(k,49,58,1);if(k.view==='side')guitar(k,25,55+k.f*.3,-1)},
 body(k){hips(k);const t=torso(k);if(k.view==='front'){t.paint(k.poly([[32,46],[40,46],[39.4,64],[41,67],[31,67],[32.6,64]]),'#f3ead4');t.paint(k.poly(quad(31,63.4,41,65.4)),'#33283a');k.p.set(36,64+k.hy,'#ffd95c');k.p.set(35,64+k.hy,'#ffd95c');line(k.p,k.at([[34,55],[37,57],[35,58],[38,60]]),'#d4452f',t);line(k.p,k.at([[31,47],[32,64]]),LEATHERJ[0],t);line(k.p,k.at([[41,47],[40,64]]),LEATHERJ[0],t);line(k.p,k.at([[29,48],[31,53]]),LEATHERJ[2],t);line(k.p,k.at([[43,48],[41,53]]),LEATHERJ[2],t);strap(k,[[28,49],[44,63]],'#e2a93c',t);k.p.set(28,56+k.hy,'#ffd95c');k.p.set(43,55+k.hy,'#4fcbdc')}
  if(k.view==='side'){t.paint(k.poly([[41,47],[46,50],[45,64],[42,64]]),'#f3ead4');strap(k,[[38,48],[32,63]],'#e2a93c',t)}
  if(k.view==='back'){band(k,t,62.6,66,LEATHERJ[0])}},
 over(k){},
 hairFront(k){hair(k,k.c(23.4,28,21.6,37,18.4,41,6),k.c(48.6,28,50.4,37,53.6,41,6));const h=hair(k,dome(k),k.c(28,19,22,12,15.6,10,8),k.c(33,17,30,9,26,5,8.4),k.c(39,17,41,9,45.4,5,8.4),k.c(44,19,50,12,56.6,10,8),k.c(25,23,17,23,11.4,19.6,7.4),k.c(47,23,55,23,60.6,19.6,7.4),k.c(24,27,17,31,12.6,31,7),k.c(48,27,55,31,59.4,31,7),...FRINGE(k));strands(k,h,[...LINES,[[31,14],[29,9]],[[41,14],[43,9]]]);shine(k,h,SHINE)},
 hairSide(k){const f=k.f;const h=hair(k,domeS(k),k.c(42,18,44,10,41,5.6,8),k.c(36,17,33,9,27.4,5.4,8.6),k.c(30,19,24,12,17,10+f*.4,8.6),k.c(26,24,18,21,11,18+f*.5,8.6),k.c(25,30,17,31,10.6,28-f*.4,8.4),k.c(26,36,19,40,13.6,38+f*.4,8),k.c(29,39,25,45,20,46,6),k.c(36,30,38.4,37,35,42,5),...FRINGE_S(k));strands(k,h,LINES_S);shine(k,h,SHINE_S)},
 hairBack(k){const h=hair(k,k.ell(36,30,15.4,15.6),k.ell(36,36,13.6,10),k.c(28,19,22,12,15.6,10,8),k.c(33,17,30,9,26,5,8.4),k.c(39,17,41,9,45.4,5,8.4),k.c(44,19,50,12,56.6,10,8),k.c(25,23,17,23,11.4,19.6,7.4),k.c(47,23,55,23,60.6,19.6,7.4),k.c(24,29,17,33,12.6,33,7.4),k.c(48,29,55,33,59.4,33,7.4),k.c(27,38,23,43,19,44,7),k.c(45,38,49,43,53,44,7),k.c(32,41,31,47,28,50,7),k.c(40,41,41,47,44,50,7));strands(k,h,LINES_B);shine(k,h,SHINE)},
 wearBack(k){guitar(k,34,58,1);strap(k,[[28,49],[31,53]],'#e2a93c')}};

// --- Gen: festival elder --------------------------------------------------------------------------
const HAPPI=['#1c3a7c','#2f60b8','#5f90e0'],LANTERN=['#c4602a','#ff9a4a','#ffd08a'];
const lantern=(k,x,y)=>{line(k.p,k.at([[x,y-9],[x,y-5]]),INK);const q=lay(k.p,k.ell(x,y,5.4,5.6),LANTERN);for(const v of [-3,0,3])line(k.p,k.at([[x-5,y+v],[x+5,y+v]]),'#e27a34',q);q.paint(k.poly(quad(x-1.6,y-2,x+1.4,y+2)),'#8a2c22');for(const v of [-5.6,5])lay(k.p,k.poly(quad(x-2.6,y+v,x+2.6,y+v+1.4)),[INK,INK,INK],{ink:null})};
const band3=(k)=>{const d=lay(k.p,k.poly(k.view==='side'?[[21.6,23.4],[50,23.4],[50.6,27.6],[21.4,27.6]]:[[21.4,23.4],[50.6,23.4],[51,27.6],[21,27.6]]),['#c8ced8','#f8f6f0',WHITE],{dx:1,dy:1});for(const y of [25])line(k.p,k.at([[21,y],[51,y]]),'#d8402f',d);
 if(k.view!=='front'){const x=k.view==='side'?21:36;for(const l of k.view==='side'?[k.c(x,25,x-6,24,x-10,28+k.f,3.6),k.c(x,26,x-4,30,x-8,34+k.f,3.6)]:[k.c(x,25,x-5,27,x-6,34,3.6),k.c(x,25,x+5,27,x+7,33,3.6)])lay(k.p,l,['#c8ced8','#f8f6f0',WHITE],{dx:1,dy:1})}};
CAST.gen={tall:0,skin:['#c98a66','#ecb890','#fad3b2'],lip:'#c98a72',hair:['#93a5b8','#d5e0ea','#f2f7fb',WHITE],brow:'#e8eef4',browLight:true,eye:'old',blush:true,iris:{D:'#35231a',P:'#1a110d',I:'#6b4a35',L:'#b08a63'},
 top:HAPPI,legs:['#b5a98e','#e9e0cc','#fbf6ea'],legW:[7.2,6.6,6],shoe:['#241f2a','#453d4d','#665c70'],sole:'#cbb98f',sleeve:{short:true,cuff:'#f8f6f0'},
 behind(k){},
 body(k){hips(k);const t=torso(k,70,1);band(k,t,66.6,68,'#f8f6f0');
  if(k.view==='front'){t.paint(k.poly([[32.6,46],[39.4,46],[38,58],[39,72],[33,72],[34,58]]),'#f8f3e6');t.paint(k.poly([[34,46],[38,46],[36,51]]),k.C.skin[0]);for(const s of [-1,1])for(const d of [0,1])line(k.p,k.at([[36+s*(4.4+d),47],[36+s*(2.6+d),58],[36+s*(3.6+d),69]]),'#d8402f',t)}
  if(k.view==='side')for(const d of [0,1])line(k.p,k.at([[41+d,48],[42+d,58],[42+d,69]]),'#d8402f',t);
  if(k.view==='back'){lay(k.p,k.ell(36,57,6,6),['#c8ced8','#f8f6f0',WHITE],{ink:HAPPI[0],flat:true});lay(k.p,k.ell(36,57,3.2,3.2),['#a82c20','#d8402f','#d8402f'],{ink:null})}},
 armsSide(k,arm){const f=k.f*.4;arm([[36,53],[40,60],[46,58.6+f]]);lantern(k,50,70+f)},
 armsBack(k,arm){arm([[45.8,53],[51,58.6],[47.6+k.s*1.4,62-k.s*5]],k.s<.3);arm([[26.2,53],[21,57],[18.4,57]]);lantern(k,14.6,69+k.s)},
 arms(k,arm,R,L){if(k.pose==='run'){arm([R,[51,57],[53.6,57]]);lantern(k,57,69+k.s);arm([L,[21.6,59.5],[25.5-k.s,58.6+k.s*2.6]]);return true}const y=k.pose==='wave'?0:-1;arm([R,[51,57],[53.6,57+y]]);lantern(k,57,69+y+k.w);if(k.pose==='wait')arm([L,[22,59],[25,64]]);return true},
 over(k){if(k.view==='side')return},
 hairFront(k){const h=hair(k,dome(k,24,15,16.4),k.c(25,22,20.4,28,21.4,39,6.4),k.c(47,22,51.6,28,50.6,39,6.4),k.c(33,16,30,11.6,25.6,12.4,4.4));strands(k,h,[[[30,18],[28,22]],[[36,15],[36,22]],[[42,18],[44,22]]]);shine(k,h,[[27,18,3],[41,18,3]]);band3(k)},
 hairSide(k){const h=hair(k,both(k.ell(35.6,29.5,14.8,16.4),(x,y)=>y<24+k.hy||x<33-(y-k.hy-21)*.2),k.c(26,20,20,19,16,22+k.f*.4,6),k.c(25,34,20,38,16.6,38+k.f*.4,6),k.c(29,40,25,44,21.6,45,5),k.c(35,28,37,34,35,40,4.6));strands(k,h,[[[30,18],[25,24]],[[32,30],[26,36]]]);band3(k)},
 hairBack(k){const h=hair(k,k.ell(36,30,15,16.6),k.ell(36,36,12.8,9.4),k.c(28,40,26,45,23.6,46,6),k.c(35,42,35,47,33,49,6),k.c(43,40,45,45,47.6,46,6));strands(k,h,LINES_B);band3(k)},
 wearFront(k){const m=k.C.hair,q=lay(k.p,any(k.c(31,45,32,50,36,54,8),k.c(41,45,40,50,36,54,8),k.c(36,45,36,50,36,55,7)),m,soft);strands(k,q,[[[34,47],[35,52]],[[38,47],[37,52]]]);lay(k.p,any(k.c(36,41,31,40.4,27,43.6,3.4),k.c(36,41,41,40.4,45,43.6,3.4)),m,soft);if(k.mouth==='smile')line(k.p,k.at([[35,44],[37,44]]),'#8f2d30');for(const s of [0,1])line(k.p,k.at([[s?47:25,38],[s?46:26,39]]),k.C.skin[0])},
 wearSide(k){const m=k.C.hair;lay(k.p,any(k.c(44,45,45,49,49,53+k.f*.3,7),k.c(47,44,48,48,51,50+k.f*.3,5)),m,soft);lay(k.p,k.c(50,41.4,46,40.4,42,43.4,3.4),m,soft)}};

// --- Nagi: teahouse ------------------------------------------------------------------------------
const KIMONO=['#8c3350','#c6546e','#e68a99'],CREAM=['#d8c4a0','#fff4e2',WHITE],OBI=['#b8862c','#f0c469','#ffe3a0'];
const flower=(k,x,y)=>{for(let q=0;q<5;q++)lay(k.p,k.ell(x+Math.cos(q*1.257)*2.4,y+Math.sin(q*1.257)*2.4,1.6,1.6),['#d85c50','#ff8a76','#ffb3a4'],{ink:q<1?SOFT:null,flat:true});k.p.set(x-.4,y+k.hy-.4,'#ffd95c');k.p.set(x+.6,y+k.hy-.4,'#ffd95c')};
CAST.nagi={tall:1,skin:['#f0b9a2','#ffe5d6','#fff2e9'],hair:['#20244a','#3b4380','#5d69b4','#a3b0ee'],brow:'#20244a',iris:{D:'#262c5c',P:'#14183a',I:'#4f62b8',L:'#94aef2'},stride:3,
 top:KIMONO,legs:CREAM,legW:[5,5,4.6],shoe:CREAM,sole:'#d98a4a',under:['#a4602c','#d98a4a','#eeb27c'],sleeve:{hang:true,cuff:'#f3a8b2'},
 behind(k){const f=k.f;if(k.view==='front')hair(k,k.c(46,22,60+k.w,30,55+k.w,60+k.up,10),k.c(47,24,55,40,51+k.w,54+k.up,8));if(k.view==='side')hair(k,k.c(26,20,12,22,5,42+f,10),k.c(25,22,16,30,11,50-f,9))},
 body(k){const {p}=k,s=k.view==='side',g=k.run?1.4+Math.abs(k.s):0,low=lay(p,k.poly(s?[[28.4,60],[41.4,60],[43.6+k.s*1.4,81],[27-k.s*1.4,81]]:[[27.4,60],[44.6,60],[45.6+g*.5,80.4],[44.6+g*.5,81.6],[27.4-g*.5,81.6],[26.4-g*.5,80.4]]),KIMONO);
  for(const [x,y] of [[29,76],[43,78],[42,71],[28,69],[36,79]]){low.dots([[x,y+k.hy],[x+1,y+k.hy],[x,y+1+k.hy],[x+1,y+1+k.hy]],'#ffd9df');low.dots([[x,y+k.hy]],WHITE)}
  if(k.view!=='back'){const ap=lay(p,k.poly(s?[[36,60],[42.4,60],[44+k.s,75],[36.4+k.s,75]]:[[29.6,60],[42.4,60],[43.4,74],[42,75.4],[30,75.4],[28.6,74]]),CREAM,{dx:1,dy:1});if(!s)ap.paint(k.poly(quad(32,66,40,66.8)),CREAM[0])}
  const t=torso(k,63);if(k.view==='front'){t.paint(k.poly([[33,46],[39,46],[36,52]]),k.C.skin[0]);for(const q of [-1,1]){line(p,k.at([[36+q*4,47],[36,54]]),WHITE,t);line(p,k.at([[36+q*5,47],[36+q,55]]),KIMONO[0],t)}}
  if(s)line(p,k.at([[40,47],[43,52]]),WHITE,t);if(k.view==='back')lay(p,k.poly([[31,46],[41,46],[39,49],[33,49]]),[k.C.skin[0],k.C.skin[0],k.C.skin[0]],{ink:null});
  const o=lay(p,k.poly(s?[[27,57],[43.6,57],[43.4,62.6],[27,62.6]]:[[25.4,57],[46.6,57],[46.6,62.6],[25.4,62.6]]),OBI,{dx:1,dy:1});line(p,k.at([[25,60],[47,60]]),'#4f9a94',o);if(s)lay(p,k.poly([[22,55],[28,55],[28,64],[21,64]]),OBI);if(k.view==='back')lay(p,k.poly([[29,54],[43,54],[44,64],[36,62.6],[28,64]]),OBI)},
 hairFront(k){hair(k,k.c(23.4,28,20.6,42,22+k.w*-.5,54+k.up,5.4),k.c(48.6,28,51.4,42,50+k.w*.5,54+k.up,5.4));const h=hair(k,dome(k),k.c(26,24,25,32,23.4,36.4,7.4),k.c(30.4,24,30,32,27.6,36,7.4),k.c(35.4,24,36,32,33.4,36.4,7.8),k.c(41,24,42,32,39.6,36,7.4),k.c(46,24,47,32,48.6,36.4,7.4),k.c(25,21,20.4,26,19,33,6),k.c(47,21,51.6,26,53,33,6));strands(k,h,LINES);shine(k,h,SHINE);flower(k,24,23)},
 hairSide(k){const h=hair(k,both(k.ell(35.6,29.5,14.6,15),(x,y)=>y<27+k.hy||x<36-(y-k.hy-27)*.35),k.c(37,29,39,41,35,52+k.f*.4,5),...FRINGE_S(k),k.c(26,38,23,43,20,45,4));strands(k,h,[...LINES_S.slice(0,2),[[36,33],[30,29],[25,22]]]);shine(k,h,SHINE_S);lay(k.p,k.ell(24.4,20.6,2.8,3.2),OBI,{dx:1,dy:1});flower(k,31,23)},
 hairBack(k){const g=k.s*2.4,h=hair(k,k.ell(36,30,15,15.2),k.ell(36,35,13,9.6));strands(k,h,[[[25,34],[30,26],[35,21]],[[47,34],[42,26],[37,21]],[[29,41],[33,31],[36,22]],[[43,41],[39,31],[36,22]]]);shine(k,h,[[27,24,3],[42,24,3]]);const t=hair(k,k.c(36,21,29+g*.4,38,31+g*1.4,58,8),k.c(36,21,43+g*.4,38,40+g*1.4,56,8),k.c(36,21,36+g*.5,40,36+g*1.6,63,9));strands(k,t,[[[35,28],[33+g*.5,46]],[[38,28],[39+g*.5,46]]]);lay(k.p,k.ell(36,20.6,3.4,2.8),OBI,{dx:1,dy:1});flower(k,47,24)}};

// --- Akari: radio host ------------------------------------------------------------------------------
const KNIT=['#b5741a','#f0ae3a','#ffd478'],PACK=['#34493c','#55705f','#7d9a88'],STEEL=['#2f3448','#4a5068','#7078 95'.replace(' ','')];
const headset=k=>{const {p}=k,s=k.view==='side',pad=(x,r)=>{lay(p,k.ell(x,34,r,5),STEEL,{dx:1,dy:1});lay(p,k.ell(x,34,Math.max(1,r-1.4),3.2),ORANGE,{ink:null,dx:1,dy:1})};
 if(s){for(const d of [0,1])line(p,k.at([[31+d,31],[31.6+d,22],[34+d,14.6]]),STEEL[1]);pad(32,4.4);line(p,k.at([[34,39],[39,43],[46,44]]),STEEL[1]);lay(p,k.ell(48.4,44.4,1.7,1.7),RED,{dx:1,dy:1});return}
 for(let i=0;i<=90;i++){const t=Math.PI*(1+i/90);p.set(36+Math.cos(t)*18.4-.5,31+k.hy+Math.sin(t)*18.4,INK)}for(let i=0;i<=60;i++){const t=Math.PI*(1+i/60);for(const r of [16.4,17.4])p.set(36+Math.cos(t)*r-.5,31+k.hy+Math.sin(t)*r,i>18&&i<30?STEEL[2]:STEEL[1])}pad(19.6,3.4);pad(52.4,3.4);if(k.view==='front'){line(p,k.at([[21,39],[25,43],[31,44.6]]),STEEL[1]);lay(p,k.ell(32.4,45,1.6,1.6),RED,{dx:1,dy:1})}};
const aerial=(k,x,y)=>{line(k.p,k.at([[x,y],[x+1,9]]),'#e4eaf0');line(k.p,k.at([[x+1,y],[x+2,9]]),'#8fa0ae');lay(k.p,k.ell(x+1.6,8,1.7,1.7),['#c03a26','#ff6a4a','#ffb09c'],{dx:1,dy:1})};
CAST.akari={tall:1,skin:['#f0b89c','#ffe3d1','#fff0e6'],hair:['#6a401e','#a56c34','#cf9650','#f4cf94'],brow:'#6a401e',iris:{D:'#1f4a35',P:'#10281c',I:'#3f9466',L:'#93dfa8'},
 top:KNIT,legs:['#352a33','#5a4a55','#7d6b77'],shoe:['#55301f','#8a4f3a','#b37658'],sole:'#3a2620',sleeve:{cuff:'#c98a26',band:.8},
 behind(k){if(k.view==='front'){aerial(k,50,50);lay(k.p,k.poly([[22,47],[50,47],[51.4,50],[51.4,61],[49,63],[23,63],[20.6,61],[20.6,50]]),PACK);hair(k,k.ell(36,38,16,10.6));return}if(k.view==='side'){aerial(k,17,48);lay(k.p,k.poly([[15,47],[29,47],[29,63],[16,63],[14.6,61]]),PACK)}},
 body(k){skirt(k,['#2a3f5a','#456488','#6b8cb4']);const t=torso(k,65,.4);if(k.view==='front'){t.paint(k.poly([[32,46],[40,46],[38.6,66],[33.4,66]]),'#fffaf0');line(k.p,k.at([[32,47],[33,65]]),KNIT[0],t);line(k.p,k.at([[40,47],[39,65]]),KNIT[0],t);strap(k,[[28,47],[28,58]],PACK[1],t);strap(k,[[43,47],[43,58]],PACK[1],t);lay(k.p,k.poly([[30.4,46],[36,49.6],[41.6,46],[42.6,49.4],[36,52],[29.4,49.4]]),['#d5cfc4','#fffaf0',WHITE],{ink:SOFT,dy:1});lay(k.p,any(k.poly([[36,51],[31.4,48.8],[31.4,53.6]]),k.poly([[36,51],[40.6,48.8],[40.6,53.6]]),k.poly([[34.6,51],[37.4,51],[38.4,57],[36,55],[33.6,57]])),RED,{ink:SOFT,dx:1,dy:1})}
  if(k.view==='side'){t.paint(k.poly([[41,47],[46,50],[45,65],[42,65]]),'#fffaf0');strap(k,[[33,48],[34,57]],PACK[1],t);lay(k.p,k.poly([[39,48],[44,50],[43,55],[40,53]]),RED,{ink:SOFT,dx:1,dy:1})}
  if(k.view==='back'){aerial(k,46,48);const q=lay(k.p,k.poly([[26,48],[46,48],[47,50],[47,63],[45,65],[27,65],[25,63],[25,50]]),PACK);q.paint(k.poly(quad(28,53,39,56.4)),'#1f2c28');for(const y of [59,61])line(k.p,k.at([[29,y],[39,y]]),PACK[0],q);q.paint(k.poly(quad(41.4,53,43.6,55.4)),'#ff6a4a')}},
 hairFront(k){hair(k,k.c(23,26,16.6,40,24-k.w*.6,50.4,8.6),k.c(49,26,55.4,40,48+k.w*.6,50.4,8.6));const h=hair(k,dome(k,28,15.8,15.6),...FRINGE(k),k.c(24.6,22,19,29,18.6,37,7.4),k.c(47.4,22,53,29,53.4,37,7.4));strands(k,h,LINES);shine(k,h,SHINE)},
 hairSide(k){const f=k.f,h=hair(k,domeS(k),k.ell(30,34,11,9),k.c(26,30,17,38,19,48+f*.5,10),k.c(30,34,25,44,27,50+f*.4,8),k.c(36,30,38.6,42,34,49+f*.3,6.6),k.c(25,24,18,29,14.6,36+f*.4,7),...FRINGE_S(k));strands(k,h,[...LINES_S,[[26,30],[22,42]]]);shine(k,h,SHINE_S)},
 hairBack(k){const g=k.s,h=hair(k,k.ell(36,30,15.8,15.8),k.ell(36,38,16,9.4),k.c(24,34,19,42,23+g,50,9),k.c(30,38,28,46,30+g,51,9),k.c(36,38,36,46,36+g,52,9),k.c(42,38,44,46,42+g,51,9),k.c(48,34,53,42,49+g,50,9));strands(k,h,[...LINES_B,[[25,30],[22,44]],[[47,30],[50,44]]]);shine(k,h,SHINE)},
 wearFront:headset,wearSide:headset,wearBack:headset};

const frames=C=>[front(C,{}),front(C,{bob:1,wind:1}),front(C,{eyes:'shut'}),front(C,{pose:'wave',eyes:'happy',mouth:'smile',step:0}),front(C,{pose:'wave',eyes:'happy',mouth:'smile',step:1,wind:1}),front(C,{pose:'wave',mouth:'smile',step:0}),...[0,1,2,3,4,5].map(step=>front(C,{pose:'run',step,wind:1})),...[0,1,2,3,4,5].map(step=>side(C,{step})),...[0,1,2,3,4,5].map(step=>back(C,{step}))];
module.exports={CAST,frames,kit:{W,INK,SOFT,lay,line,any,both,inPoly,inLimb,quad,torso,hips,skirt,band,strap,dome,domeS,hair,shine,strands,hairShort,SHINE,SHINE_S,FRINGE,FRINGE_S,LINES,LINES_S,LINES_B}};
if(require.main===module){
 require('./survivor-suburbs.cjs');
 const [out,names]=process.argv.slice(2);
 if(!out)for(const who of Object.keys(CAST)){const file=path.join(__dirname,'../dist/survivor-'+who+'.png');fs.writeFileSync(file,png(sheet(frames(CAST[who]))));console.log(who,fs.statSync(file).size)}
 else{const Z=3,pick=[0,3,7,13,14,19],list=names.split(','),w=W*Z*pick.length,h=H*Z*list.length,d=Buffer.alloc(w*h*4,Buffer.from([74,69,96,255])),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  list.forEach((who,r)=>{const f=who==='mina'?require('./survivor-mina.cjs').FR:frames(CAST[who]);pick.forEach((n,c)=>{for(let y=0;y<H*Z;y++)for(let x=0;x<W*Z;x++){const q=f[n].p[Math.floor(y/Z)*W+Math.floor(x/Z)];if(q)d.set(hex(q),((r*H*Z+y)*w+c*W*Z+x)*4)}})});fs.writeFileSync(out,png({w,h,d}));console.log(w,h)}
}
