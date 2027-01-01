// Rei's V sign after a boss falls: the open-hand picture of rei-bust-actions.png with the hand redrawn.
// usage: node art/rei-victory.cjs   writes dist/rei-victory-v1.png, four frames (the sparkle twinkles)
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{png}=require('./survivor-mina.cjs');
function read(file){ // 8-bit RGB or RGBA, not interlaced
 const b=fs.readFileSync(file),parts=[];let w,h,n;for(let o=8;o<b.length;){const l=b.readUInt32BE(o),t=b.toString('latin1',o+4,o+8),q=b.subarray(o+8,o+8+l);if(t==='IHDR'){w=q.readUInt32BE(0);h=q.readUInt32BE(4);n={2:3,6:4}[q[9]];if(q[8]!==8||!n||q[12])throw Error('unsupported PNG')}if(t==='IDAT')parts.push(q);o+=12+l}
 const raw=zlib.inflateSync(Buffer.concat(parts)),s=w*n,d=Buffer.alloc(s*h);
 for(let y=0;y<h;y++){const f=raw[y*(s+1)];for(let x=0;x<s;x++){const a=x>=n?d[y*s+x-n]:0,u=y?d[(y-1)*s+x]:0,c=x>=n&&y?d[(y-1)*s+x-n]:0,p=a+u-c,A=Math.abs(p-a),U=Math.abs(p-u),C=Math.abs(p-c);d[y*s+x]=raw[y*(s+1)+1+x]+[0,a,u,(a+u)>>1,A<=U&&A<=C?a:U<=C?u:c][f]}}
 return{w,h,at:(x,y)=>{const o=(y*w+x)*n;return[d[o],d[o+1],d[o+2],n===4?d[o+3]:255]}};
}
const src=read(path.join(__dirname,'rei-bust-actions.png')),S=313,DOT=2,INK=[13,10,13],LIGHT=[224,219,224],MID=[190,179,194],DEEP=[132,118,136],GLOVE=[59,48,54];
const near=(pts,x,y)=>{let m=1e9;for(let i=0;i<pts.length-1||i===0;i++){const [ax,ay]=pts[i],[bx,by]=pts[i+1]||pts[i],l=(bx-ax)**2+(by-ay)**2,t=l?Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/l)):0;m=Math.min(m,Math.hypot(x-ax-t*(bx-ax),y-ay-t*(by-ay)))}return m};
const out=Buffer.alloc(S*4*S*4);
for(let f=0;f<4;f++){
 const top=S+1,img=Array.from({length:S*S},(_,i)=>src.at(i%S,top+Math.floor(i/S))),put=(x,y,c)=>{if(x>=0&&x<S&&y>=0&&y<S)img[y*S+x]=[...c,255]};
 // Where the open hand was: the pony tail of the fist picture (fourth in the row) shows what is behind it.
 for(let y=505;y<584;y++)for(let x=221;x<290;x++){const wrist=near([[226,566],[246,580]],x,y)<12&&y>562||y>574;if(wrist)continue;img[(y-top)*S+x]=y<556||y<572&&x>=241?src.at(Math.min(src.w-1,x+940),y):[0,0,0,0]}
 const shape=(pts,r,colour,ink=3)=>{for(let y=490;y<600;y+=DOT)for(let x=200;x<300;x+=DOT){const d=near(pts,x+1,y+1);if(d>r+ink)continue;const c=d>r?INK:colour(x,y,d/r);for(let v=0;v<DOT;v++)for(let u=0;u<DOT;u++)put(x+u,y+v-top,c)}};
 const shade=(ox,oy,r)=>(x,y,k)=>{const s=(x-ox)/r+(y-oy)/r;return k>.6&&s>.5?DEEP:s>.75?MID:LIGHT};
 const finger=(a,b)=>shape([a,b],5,(x,y,k)=>{const t=((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2),side=(x-a[0]-t*(b[0]-a[0]));return side>2?MID:LIGHT});
 finger([248,550],[267,514]);finger([236,550],[227,509]);
 shape([[237,558],[246,562]],13,shade(238,556,12));                    // palm
 for(const [x,y] of [[255,553],[257,563]])shape([[x-3,y],[x+1,y+1]],4,shade(x-2,y-1,4)); // two folded fingers
 shape([[231,566],[246,557]],4.4,shade(238,560,6));                     // the thumb holds them
 for(const [x,y] of [[241,547],[242,549]])for(let v=0;v<2;v++)for(let u=0;u<2;u++)put(x+u,y+v-top,GLOVE);
 // A twinkle beside the finger tips.
 const star=(cx,cy,n)=>{const on=(x,y)=>Math.abs(x)+Math.abs(y)<=n&&(!x||!y||Math.abs(x)+Math.abs(y)<=Math.floor(n/2));for(let v=-n-1;v<=n+1;v++)for(let u=-n-1;u<=n+1;u++){const c=on(u,v)?(Math.abs(u)+Math.abs(v)<=n/2?[255,255,246]:[255,212,92]):[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>on(u+a,v+b))?[90,46,18]:null;if(c)for(let p=0;p<3;p++)for(let q=0;q<3;q++)put(cx+u*3+q,cy+v*3+p-top,c)}};
 if(f)star(292,518,f===2?4:2);
 img.forEach((c,i)=>{const o=(Math.floor(i/S)*S*4+f*S+i%S)*4;for(let k=0;k<4;k++)out[o+k]=c[k]});
}
const file=path.join(__dirname,'../dist/rei-victory-v1.png');fs.writeFileSync(file,png({w:S*4,h:S,d:out}));console.log(fs.statSync(file).size);
