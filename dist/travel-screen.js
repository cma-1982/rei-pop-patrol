export function createTravelScreen(canvas){canvas.width=640;canvas.height=360;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;const vehicle=typeof Image==='undefined'?null:new Image();if(vehicle)vehicle.src=new URL('./rei-travel-vehicle-worn.webp',import.meta.url).href;
 // Reuse the illustrated tire texture, rotating only the circular wheel interior.
 function wheel(cx,cy,t){const iw=vehicle.naturalWidth,ih=vehicle.naturalHeight,sx=cx*iw,sy=cy*ih,r=iw*.064,x=62+cx*195,y=31+cy*130,dr=195*.064;c.save();c.translate(x,y);c.beginPath();c.arc(0,0,dr,0,Math.PI*2);c.clip();c.rotate(t*7.6);c.drawImage(vehicle,sx-r,sy-r,2*r,2*r,-dr,-dr,2*dr,2*dr);c.restore()}
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
 function zombie(x,y,t){rect(x-4,y-24,8,8,'#a4b58d');rect(x-5,y-15,10,10,'#73596f');rect(x-6,y-13,3,8,'#a4b58d');rect(x+4,y-13,3,8,'#a4b58d');rect(x-3,y-5,3,5+Math.round(Math.sin(t*12)*2),'#39475a');rect(x+1,y-5,3,5-Math.round(Math.sin(t*12)*2),'#39475a');rect(x-2,y-22,1,2,'#263446');rect(x+2,y-22,1,2,'#263446')}
 return{update(t){c.setTransform(2,0,0,2,0,0);rect(0,0,320,180,'#151d32');rect(0,106,320,74,'#2d3445');rect(0,135,320,45,'#3e4553');for(let i=0;i<18;i++){const x=((i*29-t*7)%340+340)%340;rect(x,9+(i*13%70),1,1,'#79849a')}rect(274,18,13,13,'#d2c4ad');for(let i=0;i<10;i++){const x=((i*44-t*13)%440+440)%440-50,h=34+i%4*12;rect(x,117-h,32,h,'#202c40');rect(x+4,120-h,5,3,'#a67760');rect(x+20,131-h,5,3,'#57687c');rect(x+8,117-h-4,12,4,'#2b3649')}
 for(let i=0;i<8;i++){const x=((i*60-t*95)%480+480)%480-50;rect(x,169,27,2,'#92918b');rect(x,132,36,2,'#72767f')}
 const bob=Math.round(Math.sin(t*24));c.save();c.translate(0,bob);if(vehicle?.complete&&vehicle.naturalWidth){c.drawImage(vehicle,62,31,195,130);wheel(.301,.887,t);wheel(.635,.887,t)}else{rect(96,125,128,35,'#738594');rect(103,151,20,13,'#172332');rect(194,151,20,13,'#172332')}
 c.restore();rect(0,177,320,3,'#162135');}
 };
}
