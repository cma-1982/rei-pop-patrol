export function createTravelScreen(canvas){canvas.width=640;canvas.height=360;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;const vehicle=typeof Image==='undefined'?null:new Image();if(vehicle)vehicle.src=new URL('./rei-travel-vehicle-v1.png',import.meta.url).href;
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
 function zombie(x,y,t){rect(x-4,y-24,8,8,'#a4b58d');rect(x-5,y-15,10,10,'#73596f');rect(x-6,y-13,3,8,'#a4b58d');rect(x+4,y-13,3,8,'#a4b58d');rect(x-3,y-5,3,5+Math.round(Math.sin(t*12)*2),'#39475a');rect(x+1,y-5,3,5-Math.round(Math.sin(t*12)*2),'#39475a');rect(x-2,y-22,1,2,'#263446');rect(x+2,y-22,1,2,'#263446')}
 return{update(t){c.setTransform(2,0,0,2,0,0);rect(0,0,320,180,'#151d32');rect(0,106,320,74,'#2d3445');rect(0,135,320,45,'#3e4553');for(let i=0;i<18;i++){const x=((i*29-t*7)%340+340)%340;rect(x,9+(i*13%70),1,1,'#79849a')}rect(274,18,13,13,'#d2c4ad');for(let i=0;i<10;i++){const x=((i*44-t*13)%440+440)%440-50,h=34+i%4*12;rect(x,117-h,32,h,'#202c40');rect(x+4,120-h,5,3,'#a67760');rect(x+20,131-h,5,3,'#57687c');rect(x+8,117-h-4,12,4,'#2b3649')}
 for(let i=0;i<8;i++){const x=((i*60-t*95)%480+480)%480-50;rect(x,169,27,2,'#92918b');rect(x,132,36,2,'#72767f')}
 const phase=(t%1.1)/1.1,x=306-phase*38;if(phase<.73)zombie(x,154,t);else{for(let i=0;i<8;i++)rect(x+Math.cos(i)*phase*13,141+Math.sin(i)*phase*14,3,3,i%2?'#ecad66':'#afa283')}
 const bob=Math.round(Math.sin(t*24));c.save();c.translate(0,bob);if(vehicle?.complete&&vehicle.naturalWidth){c.drawImage(vehicle,62,31,195,130)}else{rect(96,125,128,35,'#738594');rect(103,151,20,13,'#172332');rect(194,151,20,13,'#172332')}
 if(phase>.35&&phase<.55){const sx=202,sy=76;c.strokeStyle='#ffd583';c.lineWidth=1;c.beginPath();c.moveTo(sx,sy);c.lineTo(x,134);c.stroke();rect(sx-3,sy-4,6,8,'#f5b754');rect(sx-5,sy-1,10,2,'#fff2bf')}
 c.restore();rect(0,177,320,3,'#162135');}
 };
}
