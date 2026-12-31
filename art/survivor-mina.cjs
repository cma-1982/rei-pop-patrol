// Draws Mina as pixel art and writes dist/survivor-mina.png. usage: node art/survivor-mina.cjs
// Shapes on a small grid, one-dot ink lines, stepped shading. Frame order and cell size: dist/pixel-survivors.js.
const fs=require('fs'),zlib=require('zlib');
const W=72,H=92,INK='#1c1218';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
class Pic{
 constructor(){this.p=new Array(W*H).fill(null)}
 set(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<W&&y<H)this.p[y*W+x]=c}
 get(x,y){return x>=0&&y>=0&&x<W&&y<H?this.p[y*W+x]:null}
}
// masks
const mask=f=>{const m=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(f(x+.5,y+.5))m[y*W+x]=1;return m};
const inPoly=(pts)=>(x,y)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[d,e]=pts[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const inEllipse=(cx,cy,rx,ry)=>(x,y)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1;
const inLimb=(pts,ws)=>(x,y)=>{for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c,d]=pts[i+1],l=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/l)),w=ws[i]+(ws[i+1]-ws[i])*t;if((x-a-(c-a)*t)**2+(y-b-(d-b)*t)**2<=w*w/4)return true}return false};
const any=(...f)=>(x,y)=>f.some(g=>g(x,y)),both=(...f)=>(x,y)=>f.every(g=>g(x,y)),not=f=>(x,y)=>!f(x,y);
// A material: [dark, base, light, highlight]. Light comes from the upper left.
function lay(pic,f,mat,{ink=INK,dx=2,dy=2,lx=1,ly=1,flat=false}={}){
 const m=mask(f),has=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&m[y*W+x];
 if(ink)for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!has(x,y)&&(has(x-1,y)||has(x+1,y)||has(x,y-1)||has(x,y+1)))pic.set(x,y,ink);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(has(x,y)){let c=mat[1];if(!flat){if(!has(x+dx,y)||!has(x,y+dy))c=mat[0];else if(!has(x-lx,y)||!has(x,y-ly))c=mat[2]}pic.set(x,y,c)}
 return{m,has,paint(g,c){const q=mask(g);for(let i=0;i<q.length;i++)if(q[i]&&m[i])pic.p[i]=c},dots(list,c){for(const [x,y] of list)if(has(x,y))pic.set(x,y,c)}};
}
const line=(pic,pts,c,only)=>{for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[d,e]=pts[i+1],n=Math.max(1,Math.ceil(Math.max(Math.abs(d-a),Math.abs(e-b))));for(let k=0;k<=n;k++){const x=Math.round(a+(d-a)*k/n),y=Math.round(b+(e-b)*k/n);if(!only||only.has(x,y))pic.set(x,y,c)}}};
const stamp=(pic,x0,y0,rows,key,flip=false)=>rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(key[ch])pic.set(x0+(flip?r.length-1-x:x),y0+y,key[ch])}));

const HAIR=['#5d3226','#8c5038','#b87650','#e2a878'],SKIN=['#f0b79c','#ffe3d1','#ffeee2'],PINK=['#c4688a','#f097b3','#ffc0cf'],PALE=['#a94f73','#dd7e9f','#f3a3bb'],NAVY=['#2a3364','#42528f','#6275b8'],TIGHT=['#2c2538','#463c56','#66597a'],SHOE=['#a9a2b4','#f1ece8','#ffffff'],CYAN=['#23819c','#47c6de','#a5eef5'],DARK=['#262436','#454258','#6a6680'];
const EYE={open:['..KKKKK.','.KKKKKKK','KKvDDDvK','.KvDPDv.','..WDPIw.','..wIPIw.','..wILIw.','...LLL..'],shut:['........','........','........','........','K......K','.KKKKKK.','...KK...','........'],happy:['........','........','...KK...','.KKKKKK.','KK....KK','K......K','........','........']};
const EYES={K:INK,v:'#d9b7b6',w:'#fff8f2',W:'#ffffff',D:'#5a2a1f',P:'#2d1210',I:'#a9552f',L:'#eb9a54'};

const SOFT='#43211a',BACK=['#4f2a20','#6b3a2b','#7f4735','#8f5440'];
const add=(pts,dx=0,dy=0)=>pts.map(([x,y])=>[x+dx,y+dy]);
// A lock of hair: a curved, tapering stroke that ends in a point.
const curl=(a,b,c,w,n=10)=>{const pts=[],ws=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;pts.push([u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]]);ws.push(Math.max(.9,w*(1-Math.pow(t,1.9))))}return inLimb(pts,ws)};
const hairOpt={ink:SOFT,dx:1,dy:1};
// Soft inner lines become black where they meet the outside.
const outline=p=>{const q=p.p.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(q[y*W+x]===SOFT&&(!p.get(x-1,y)||!p.get(x+1,y)||!p.get(x,y-1)||!p.get(x,y+1)))q[y*W+x]=INK;p.p=q;return p};
// One unbroken sleeve from shoulder to wrist: no elbow ball, no separate cuff, no line where it leaves the body.
const sleeve=(p,[a,e,b],hand=true)=>{const m=[e[0]*1.6-(a[0]+b[0])*.3,e[1]*1.6-(a[1]+b[1])*.3],pts=[],ws=[];for(let i=0;i<=12;i++){const t=i/12,u=1-t;pts.push([u*u*a[0]+2*u*t*m[0]+t*t*b[0],u*u*a[1]+2*u*t*m[1]+t*t*b[1]]);ws.push(6.2+Math.sin(t*2.6)*.7)}
 const l=Math.hypot(b[0]-m[0],b[1]-m[1]),d=[(b[0]-m[0])/l,(b[1]-m[1])/l];if(hand)lay(p,inEllipse(b[0]+d[0]*3.6,b[1]+d[1]*3.6,2.6,2.6),SKIN,{dx:1,dy:1});
 const was=p.p.slice(),cloth=new Set([...PINK,...PALE]),s=lay(p,inLimb(pts,ws),PINK,{dx:1,dy:1});
 s.paint((x,y)=>{const k=(x-b[0])*d[0]+(y-b[1])*d[1];return k>.4&&k<1.5},PINK[0]);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if((x-a[0])**2+(y-a[1])**2<23&&cloth.has(was[y*W+x])&&(p.p[y*W+x]===INK||s.has(x,y)))p.p[y*W+x]=PINK[1]};
const pins=(p,x,y)=>{for(const k of [0,3.4])lay(p,inPoly(add([[0,1.6],[5,-.8],[5.6,.9],[.6,3.2]],x,y+k)),['#c98a1f','#ffd34f','#fff0a8'],{ink:SOFT,dx:1,dy:1})};
const shine=(p,hair,list)=>{for(const [x,y,n] of list){hair.dots(Array.from({length:n},(_,k)=>[x+k,y]),HAIR[3]);hair.dots(Array.from({length:Math.max(1,n-1)},(_,k)=>[x+k,y+1]),HAIR[2])}};
const ahoge=(p,x,y,k=0)=>{const a=lay(p,any(curl([x,y+2],[x-7,y-6],[x+5+k,y-7],5.2)),HAIR,hairOpt);p.set(x-1,y+2,HAIR[1]);p.set(x,y+2,HAIR[1])};

function front({pose='wait',eyes='open',mouth='worried',step=0,bob=0,wind=0}){
 const p=new Pic(),cx=36,run=pose==='run',a=run?step*Math.PI/3:0,hy=run?-Math.round(Math.abs(Math.sin(a))*2):bob,at=(pts,dx=0)=>add(pts,dx,hy),P=(x,y)=>[x,y+hy],w=wind,up=run?-3-Math.round(Math.sin(a*2)*1.5):0;
 // Long hair behind the body: separate locks with flicked ends.
 for(const l of [curl(P(24.6,34),P(21,56),P(15-w,62+up),10),curl(P(47.4,34),P(51,56),P(57+w,61+up),10),curl(P(28,38),P(25,60),P(20.4-w,69+up),10),curl(P(44,38),P(47,60),P(52+w,69+up),10)])lay(p,l,BACK,hairOpt);
 lay(p,inPoly(at([[25,34],[47,34],[46,62],[41,67],[38,62],[34,67],[31,62],[26,63]])),[BACK[0],BACK[0],BACK[1]],hairOpt);
 // Legs. Running at the viewer: one knee comes up while the other leg pushes off.
 const leg=(x,ph)=>{const k=run?Math.sin(a+ph):0,lift=run?Math.max(0,k)*10:0,side=x<cx?-1:1,fx=x+side*(run?Math.max(0,k)*1.6:0),fy=84-lift;
  lay(p,inLimb([[x,68+hy],[x+side*(lift*.12),76-lift*.35],[fx,fy]],[6.4,6+lift*.08,5]),TIGHT);
  const sh=lay(p,inPoly(add([[-3.4,-4],[3.4,-4],[4.2,.6],[4.2,3.6],[-4.2,3.6],[-4.2,.6]],fx,fy)),SHOE,{dy:1});sh.paint(inPoly(add([[-5,2.4],[5,2.4],[5,5],[-5,5]],fx,fy)),lift>3?PINK[0]:SHOE[0]);sh.dots([[Math.floor(fx)-1,Math.floor(fy)-2],[Math.floor(fx),Math.floor(fy)-2],[Math.floor(fx)-1,Math.floor(fy)],[Math.floor(fx),Math.floor(fy)]],PINK[1])};
 const order=run&&Math.sin(a)>0?[[40.6,Math.PI],[31.4,0]]:[[31.4,0],[40.6,Math.PI]];for(const o of order)leg(...o);
 const flare=run?1.5:0,skirt=lay(p,inPoly(at([[27.5,61],[44.5,61],[49+flare,71],[46.6,73],[25.4,73],[23-flare,71]])),NAVY);
 for(const [u,v] of [[30,27],[34,33],[38,39],[42,45]])line(p,[P(u,63),P(v,72)],NAVY[0],skirt);skirt.paint(inPoly(at([[20,70],[52,70],[52,71],[20,71]])),'#dfe4f7');
 const top=lay(p,inPoly(at([[28,47],[44,47],[46.5,51],[47.2,64],[45.8,65.6],[26.2,65.6],[24.8,64],[25.5,51]])),PINK);
 top.paint(inPoly(at([[20,63.5],[52,63.5],[52,66],[20,66]])),PALE[1]);line(p,[P(25,63),P(47,63)],PALE[0],top);line(p,[P(30,62),P(30,60),P(32,57),P(40,57),P(42,60),P(42,62)],PALE[0],top);
 const hood=lay(p,both(inEllipse(cx,49+hy,12,5),not(inEllipse(cx,46+hy,6,4))),PINK);line(p,[P(28,51),P(31,53),P(41,53),P(44,51)],PALE[1],hood);
 lay(p,inPoly(at([[33,44],[39,44],[39,48.6],[36,50],[33,48.6]])),[SKIN[0],SKIN[0],SKIN[0]],{ink:null});
 for(const x of [33,39]){line(p,[P(x,52),P(x,57)],'#ffffff');p.set(x,58+hy,PALE[0])}
 for(const x of [28.4,43.6]){lay(p,inEllipse(x,49.5+hy,3.2,3.6),DARK);lay(p,inEllipse(x,49.5+hy,2,2.4),CYAN,{ink:null});p.set(Math.floor(x)-1,48+hy,CYAN[2])}
 if(pose==='wave')sleeve(p,at([[46,52],[50,58],[48.6,64]]));
 if(run){const s=Math.sin(a);sleeve(p,at([[45.6,53],[50.4,59.5],[46.5-s,58.6-s*2.6]]));sleeve(p,at([[26.4,53],[21.6,59.5],[25.5-s,58.6+s*2.6]]))}
 if(pose==='wait'){sleeve(p,at([[46,52.5],[48.4,60],[41,59.6]]));sleeve(p,at([[26,52.5],[23.6,60],[31,59.6]]));const h=lay(p,inEllipse(36,58.6+hy,3.8,3.4),SKIN,{dx:1,dy:1});line(p,[P(36,56),P(36,60)],SKIN[0],h);p.set(34,58+hy,SKIN[0]);p.set(38,58+hy,SKIN[0])}
 // Head.
 const face=lay(p,any(inEllipse(cx,34+hy,12.6,11.4),inPoly(at([[24,36],[48,36],[45,42.5],[40,46],[36,46.8],[32,46],[27,42.5]]))),SKIN,{dx:1,dy:1,lx:0,ly:0});
 face.paint(inPoly(at([[22,24],[50,24],[50,33],[22,33]])),SKIN[0]);
 // Side locks in front of the ears, each ending in an outward flick.
 for(const l of [curl(P(22.8,28),P(20.4,45),P(17-w,53+up),7),curl(P(49.2,28),P(51.6,45),P(55+w,52+up),7),curl(P(25,29),P(25.6,42),P(21-w*.5,55+up),5.4),curl(P(47,29),P(46.4,42),P(51+w*.5,55+up),5.4)])lay(p,l,HAIR,hairOpt);
 // Crown and flicks that break the round outline.
 const hair=lay(p,any(both(inEllipse(cx,29.5+hy,15.4,15.4),(x,y)=>y<28+hy),
  curl(P(24.6,21),P(20.4,24),P(17.6,23.6),5),curl(P(23.6,25),P(19.4,33),P(15.4,35),7),curl(P(47.4,21),P(51.6,24),P(54.4,23.4),5),curl(P(48.4,25),P(52.6,33),P(56.6,34.6),7),
  curl(P(26,25),P(26,33),P(22.4,38),7.6),curl(P(31,24),P(31,32),P(26.8,36.6),8),curl(P(35.4,24),P(37,32),P(32.6,38),8.4),curl(P(41,24),P(42.6,31),P(39.6,35.8),7.6),curl(P(46,25),P(46.6,32),P(49.6,38),7.6)),HAIR,hairOpt);
 for(const pts of [[[35,16],[31,20],[29,29]],[[36,17],[34.6,23],[34,30]],[[38,18],[39.6,24],[39,31]],[[43,20],[44.6,25],[44.4,30]],[[24,23],[20,27]],[[49,23],[52,27]]])line(p,at(pts),HAIR[0],hair);
 shine(p,hair,[[23,22+hy,2],[26,21+hy,3],[30,20+hy,2],[34,20+hy,3],[41,21+hy,2],[45,22+hy,2]]);hair.dots([[27,17+hy],[28,16+hy],[29,16+hy],[30,15+hy],[31,15+hy]],HAIR[2]);
 ahoge(p,36,13+hy,w);pins(p,43,24+hy);
 stamp(p,26,33+hy,EYE[eyes],EYES);stamp(p,38,33+hy,EYE[eyes],eyes==='open'?{...EYES,W:EYES.w,w:EYES.W}:EYES,true);
 if(eyes!=='happy'){line(p,[P(28,31),P(31,30)],'#3a1c18');line(p,[P(41,30),P(44,31)],'#3a1c18')}
 for(const x of [25,45]){p.set(x,41+hy,'#ff9d8c');p.set(x+1,41+hy,'#ffb5a2');p.set(x+(x<36?2:-1),41+hy,'#ff9d8c')}
 if(mouth==='worried')for(const [x,y,c] of [[35,43,'#b5453f'],[36,43,'#b5453f'],[35,44,'#e98a78'],[36,44,'#e98a78']])p.set(x,y+hy,c);
 if(mouth==='smile')stamp(p,33,42+hy,['MMMMMM','MwwwwM','.MTTM.','..MM..'],{M:'#8f2d30',w:'#ffffff',T:'#ee7d76'});
 if(pose==='wave'){const k=step%2?2:-2,hx=13.5+k,hh=33+hy,t=k>0?.8:-.8;sleeve(p,at([[26,52.5],[18.6,48],[hx+.6,40]]),false);
  lay(p,any(inEllipse(hx,hh,3.2,3.2),inLimb([[hx,hh],[hx+.4,hh+3.4]],[4,4]),...[[-2.4,-4.6],[-.2,-5.8],[2,-5.2]].map(([u,v])=>inLimb([[hx+u*.8,hh-1],[hx+u+t,hh+v]],[1.9,1.8])),inLimb([[hx+2,hh],[hx+4.8,hh-1.8]],[2,1.8])),SKIN,{dx:1,dy:1,lx:0,ly:0})}
 return outline(p);
}

// Running, seen from the side (facing right; mirrored in the game for the other way).
function side({step=0}){
 const p=new Pic(),a=step*Math.PI/3,hipX=33;
 const legOf=ph=>{const t=a+ph,th=.18+.85*Math.sin(t),kn=.3+1.45*Math.max(0,Math.cos(t-.25)),kx=hipX+Math.sin(th)*8.6,ky=68+Math.cos(th)*8.6,sh=th-kn;return{pts:[[hipX,68],[kx,ky],[kx+Math.sin(sh)*8.4,ky+Math.cos(sh)*8.4]],r:-sh*.75-(Math.sin(t)>.7?.25:0)}};
 const L=[legOf(0),legOf(Math.PI)],low=Math.max(...L.map(l=>l.pts[2][1])),hy=Math.round(Math.max(-3,Math.min(3,84-low))),at=pts=>add(pts,0,hy),P=(x,y)=>[x,y+hy],f=Math.sin(a*2)*1.6;
 const leg=(l,far)=>{const pts=at(l.pts),m=far?[TIGHT[0],'#352b43',TIGHT[1]]:TIGHT,[fx,fy]=pts[2],c=Math.cos(l.r),s=Math.sin(l.r),rot=q=>q.map(([x,y])=>[fx+x*c-y*s,fy+x*s+y*c]);
  lay(p,inLimb(pts,[7,6,5]),m);const sh=lay(p,inPoly(rot([[-3,-4],[2.4,-4],[3,-1.4],[7,.4],[7.2,3.6],[-3.6,3.6],[-3.8,-.6]])),far?['#8d879a','#c9c3cd','#dcd6de']:SHOE,{dy:1});sh.paint(inPoly(rot([[-5,2.2],[8,2.2],[8,5],[-5,5]])),SHOE[0]);sh.paint(inPoly(rot([[-4,-1.4],[-1.4,-1.4],[-1.4,2],[-4,2]])),PINK[1])};
 const arm=(ph,far)=>{const t=.95*Math.sin(a+ph),sx=36,sy=53,ex=sx+Math.sin(t-.15)*7,ey=sy+Math.cos(t-.15)*7,b=t+1.25;const q=[PINK.slice(),PALE.slice()];if(far){PINK.splice(0,3,'#9c4a6b','#cc7391','#dd8ba5')}sleeve(p,at([[sx,sy],[ex,ey],[ex+Math.sin(b)*6,ey+Math.cos(b)*6]]));PINK.splice(0,3,...q[0])};
 // Long hair streaming behind.
 for(const l of [curl(P(30,32),P(16,44),P(3,40+f),12),curl(P(30,38),P(18,53),P(4,51-f),11),curl(P(31,42),P(22,59),P(10,61+f),10)])lay(p,l,BACK,hairOpt);
 arm(0,true);leg(L[1],true);leg(L[0],false);
 const skirt=lay(p,inPoly(at([[27.4,60],[40,60.6],[43.6,71],[41,73],[25,72],[20.6,68.6+f*.6]])),NAVY);for(const [u,v] of [[30,26],[33.4,32],[37,38]])line(p,[P(u,62),P(v,71)],NAVY[0],skirt);skirt.paint(inPoly(at([[18,66.8],[26,69],[46,69.8],[46,70.8],[26,70.2],[18,68]])),'#dfe4f7');
 const top=lay(p,inPoly(at([[31,47],[41,47],[43.6,52],[42.4,64],[41,65.4],[27.6,64.4],[26.4,62.6],[28,52]])),PINK);top.paint(inPoly(at([[24,62],[44,63.2],[44,66],[24,65]])),PALE[1]);line(p,[P(27,62),P(42,63)],PALE[0],top);line(p,[P(40,52),P(38,57)],'#ffffff',top);
 const hood=lay(p,any(inEllipse(29.4,50+hy,5.6,4.2),inEllipse(36,48.6+hy,6,3)),PINK);line(p,[P(25,51),P(29,53),P(34,51)],PALE[1],hood);
 lay(p,inEllipse(37.6,49+hy,3.2,3.5),DARK);lay(p,inEllipse(37.6,49+hy,2,2.3),CYAN,{ink:null});p.set(36,48+hy,CYAN[2]);
 // Head in profile.
 const face=lay(p,any(inEllipse(39,34+hy,11,11.2),inPoly(at([[36,34],[50,34],[51.4,38.6],[49.6,40],[49.8,41.6],[47.6,45.4],[43,46.6],[37,45]]))),SKIN,{dx:1,dy:1,lx:0,ly:0});face.paint(inPoly(at([[36,24],[52,24],[52,32],[36,32]])),SKIN[0]);
 stamp(p,43,33+hy,['.KKKKK','KKKKKK','KvDDDK','.wPDv.','.wPIw.','.wIIw.','.wILw.','..LL..'],EYES);line(p,[P(44,30),P(48,31)],'#3a1c18');
 p.set(41,41+hy,'#ff9d8c');p.set(42,41+hy,'#ffb5a2');p.set(43,41+hy,'#ff9d8c');p.set(48,43+hy,'#b5453f');p.set(47,43+hy,'#b5453f');p.set(47,44+hy,'#e98a78');
 const hair=lay(p,any(both(inEllipse(36,29.5+hy,15,15.4),(x,y)=>y<28+hy||x<37-(y-hy-28)*.25),
  curl(P(26,20),P(19,21),P(14,17+f*.5),7),curl(P(24,26),P(16,29),P(9,26+f*.6),8),curl(P(25,33),P(17,39),P(9,36-f*.5),9),curl(P(30,38),P(25,47),P(17,49+f*.5),8),
  curl(P(48,23),P(52,29),P(49.6,35),6),curl(P(44,23),P(46.6,31),P(42.4,36.6),7.4),curl(P(39,25),P(41,33),P(36.6,39),7.6),curl(P(36,30),P(38.6,42),P(32,51+f*.5),6.6)),HAIR,hairOpt);
 for(const pts of [[[39,16],[42,21],[42,30]],[[37,17],[37,24],[38,31]],[[33,18],[30,26],[33,37]],[[27,22],[21,25]],[[27,31],[19,34]]])line(p,at(pts),HAIR[0],hair);
 shine(p,hair,[[25,22+hy,3],[29,21+hy,3],[34,20+hy,3],[39,20+hy,2],[43,21+hy,3]]);ahoge(p,36,13+hy,-2);pins(p,38,25+hy);
 arm(Math.PI,false);
 return outline(p);
}

// Running away from the viewer.
function back({step=0}){
 const p=new Pic(),a=step*Math.PI/3,s=Math.sin(a),hy=-Math.round(Math.abs(s)*2),at=pts=>add(pts,0,hy),P=(x,y)=>[x,y+hy],f=Math.sin(a)*2.4,u=Math.round(Math.abs(Math.cos(a))*2);
 const leg=(x,ph)=>{const k=Math.max(0,Math.sin(a+ph)),lift=k*10,sd=x<36?-1:1,fx=x+sd*k,fy=84-lift;lay(p,inLimb([[x,68+hy],[x+sd*k,77-lift*.2],[fx,fy]],[6.4,6,5]),TIGHT);
  if(lift>4){const sh=lay(p,inPoly(add([[-3.4,-3.6],[3.4,-3.6],[3.8,4.6],[2.6,6],[-2.6,6],[-3.8,4.6]],fx,fy-1)),['#a94f73','#dd7e9f','#f3a3bb'],{dx:1,dy:1});for(const y of [0,2,4])line(p,[[fx-2,fy+y-1],[fx+1,fy+y-1]],'#a94f73',sh)}
  else{const sh=lay(p,inPoly(add([[-3.4,-4],[3.4,-4],[4,3.6],[-4,3.6]],fx,fy)),SHOE,{dy:1});sh.paint(inPoly(add([[-5,2.4],[5,2.4],[5,5],[-5,5]],fx,fy)),SHOE[0]);sh.paint(inPoly(add([[-1.6,-2],[1.6,-2],[1.6,2],[-1.6,2]],fx,fy)),PINK[1])}};
 leg(31.4,0);leg(40.6,Math.PI);
 sleeve(p,at([[45.6,53],[51,58.6],[47.6+s*1.4,62-s*5]]),s<.3);sleeve(p,at([[26.4,53],[21,58.6],[24.4+s*1.4,62+s*5]]),s>-.3);
 const skirt=lay(p,inPoly(at([[27.5,61],[44.5,61],[50,70.4],[47,73],[25,73],[22,70.4]])),NAVY);for(const [m,n] of [[30,27],[34,33],[38,39],[42,45]])line(p,[P(m,63),P(n,72)],NAVY[0],skirt);skirt.paint(inPoly(at([[20,70],[52,70],[52,71],[20,71]])),'#dfe4f7');
 const top=lay(p,inPoly(at([[28,47],[44,47],[46.5,51],[47.2,64],[45.8,65.6],[26.2,65.6],[24.8,64],[25.5,51]])),PINK);top.paint(inPoly(at([[20,63.5],[52,63.5],[52,66],[20,66]])),PALE[1]);line(p,[P(25,63),P(47,63)],PALE[0],top);
 // Hair covers the back and swings from side to side.
 for(const l of [curl(P(24,32),P(19.6,48),P(14+f,58-u),10),curl(P(48,32),P(52.4,48),P(58+f,58-u),10),curl(P(28,36),P(24,56),P(20+f*1.3,66-u),11),curl(P(44,36),P(48,56),P(52+f*1.3,66-u),11),curl(P(33,38),P(32,56),P(27+f*1.5,69-u),12),curl(P(39,38),P(40,56),P(45+f*1.5,68-u),12),curl(P(36,38),P(36,56),P(36+f*1.6,66-u),9)])lay(p,l,HAIR,hairOpt);
 const hair=lay(p,any(inEllipse(36,30+hy,15.4,15.6),inEllipse(36,38+hy,14,11),curl(P(24.6,21),P(20.4,24),P(17.6,23.6),5),curl(P(23.6,25),P(19.4,33),P(15.4,35),7),curl(P(47.4,21),P(51.6,24),P(54.4,23.4),5),curl(P(48.4,25),P(52.6,33),P(56.6,34.6),7)),HAIR,{...hairOpt,ink:null,dy:0});
 for(const pts of [[[35,15],[29,24],[27,46]],[[36,15],[33,28],[33,49]],[[37,15],[40,28],[39,49]],[[38,15],[44,24],[45,46]],[[24,25],[20,29]],[[49,25],[52,29]]])line(p,at(pts),HAIR[0],hair);
 shine(p,hair,[[23,24+hy,2],[26,23+hy,2],[30,22+hy,3],[35,22+hy,3],[41,22+hy,2],[45,23+hy,3]]);ahoge(p,36,13+hy,1);
 return outline(p);
}
const FR=[front({}),front({bob:1,wind:1}),front({eyes:'shut'}),front({pose:'wave',eyes:'happy',mouth:'smile',step:0}),front({pose:'wave',eyes:'happy',mouth:'smile',step:1,wind:1}),front({pose:'wave',mouth:'smile',step:0}),...[0,1,2,3,4,5].map(step=>front({pose:'run',step,wind:1})),...[0,1,2,3,4,5].map(step=>side({step})),...[0,1,2,3,4,5].map(step=>back({step}))];
module.exports={FR,W,H,rgb,INK,SOFT,EYE,EYES,Pic,inPoly,inEllipse,inLimb,any,both,not,lay,line,stamp,add,curl,outline,sheet,png};
if(require.main===module){fs.writeFileSync(require('path').join(__dirname,'../dist/survivor-mina.png'),png(sheet(FR)));console.log('frames',FR.length,W,H,'colours',new Set(FR.flatMap(f=>f.p)).size-1)}
function sheet(frames,cols=6,CW=80,CH=96){const w=CW*cols,h=CH*Math.ceil(frames.length/cols),d=Buffer.alloc(w*h*4);frames.forEach((f,i)=>{const ox=i%cols*CW+(CW-W)/2,oy=Math.floor(i/cols)*CH+2;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=f.p[y*W+x];if(!c)continue;const [r,g,b]=rgb(c),o=((oy+y)*w+ox+x)*4;d[o]=r;d[o+1]=g;d[o+2]=b;d[o+3]=255}});return{w,h,d}}
function png({w,h,d}){const crc=b=>{let c=~0;for(const v of b){c^=v;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return~c>>>0},chunk=(t,b)=>{const q=Buffer.concat([Buffer.from(t),b]),o=Buffer.alloc(8+b.length+4);o.writeUInt32BE(b.length);q.copy(o,4);o.writeUInt32BE(crc(q),8+b.length);return o},raw=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)d.copy(raw,y*(w*4+1)+1,y*w*4,(y+1)*w*4);const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
