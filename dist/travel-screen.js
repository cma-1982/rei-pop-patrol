export function createTravelScreen(canvas){canvas.width=640;canvas.height=360;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;const rei=typeof Image==='undefined'?null:new Image();if(rei)rei.src=new URL('./rei-bust-actions.png',import.meta.url).href;
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
 function zombie(x,y,t){rect(x-4,y-24,8,8,'#a4b58d');rect(x-5,y-15,10,10,'#73596f');rect(x-6,y-13,3,8,'#a4b58d');rect(x+4,y-13,3,8,'#a4b58d');rect(x-3,y-5,3,5+Math.round(Math.sin(t*12)*2),'#39475a');rect(x+1,y-5,3,5-Math.round(Math.sin(t*12)*2),'#39475a');rect(x-2,y-22,1,2,'#263446');rect(x+2,y-22,1,2,'#263446')}
 return{update(t){c.setTransform(2,0,0,2,0,0);rect(0,0,320,180,'#151d32');rect(0,106,320,74,'#2d3445');rect(0,135,320,45,'#3e4553');for(let i=0;i<18;i++){const x=((i*29-t*7)%340+340)%340;rect(x,9+(i*13%70),1,1,'#79849a')}rect(274,18,13,13,'#d2c4ad');for(let i=0;i<10;i++){const x=((i*44-t*13)%440+440)%440-50,h=34+i%4*12;rect(x,117-h,32,h,'#202c40');rect(x+4,120-h,5,3,'#a67760');rect(x+20,131-h,5,3,'#57687c');rect(x+8,117-h-4,12,4,'#2b3649')}
 for(let i=0;i<8;i++){const x=((i*60-t*95)%480+480)%480-50;rect(x,169,27,2,'#92918b');rect(x,132,36,2,'#72767f')}
 const phase=(t%1.1)/1.1,targetLeft=Math.floor(t/1.1)%2===0,x=targetLeft?15+phase*42:306-phase*42;if(phase<.73)zombie(x,154,t);else{for(let i=0;i<8;i++)rect(x+Math.cos(i)*phase*13,141+Math.sin(i)*phase*14,3,3,i%2?'#ecad66':'#afa283')}
 const bob=Math.round(Math.sin(t*24));c.save();c.translate(0,bob);rect(102,134,121,20,'#182334');rect(107,130,105,22,'#738594');rect(112,133,62,16,'#8a9aa0');rect(180,119,29,28,'#647986');rect(183,122,20,10,'#1d3348');rect(184,122,18,2,'#b0cbd0');rect(104,146,111,6,'#3b4e60');rect(107,145,70,3,'#e39749');rect(100,140,8,9,'#d2b074');rect(211,136,13,9,'#2d3b4d');rect(221,136,5,4,'#fff1bf');rect(109,127,65,5,'#a1a9a5');for(let i=0;i<3;i++)rect(117+i*17,135,12,6,'#596d7d');rect(135,137,8,2,'#e5b565');for(const wx of [126,197]){rect(wx-9,150,18,14,'#172332');rect(wx-6,151,12,12,'#435369');rect(wx-3,154,6,6,'#98a5ac');rect(wx-1+Math.round(Math.sin(t*25)*4),154,2,6,'#263448')}
 // Rei stands on the roof, alternating fire toward enemies on each side.
 rect(153,117,5,11,'#253145');rect(164,117,5,11,'#253145');rect(151,126,9,3,'#e49b49');rect(163,126,9,3,'#e49b49');if(rei?.complete&&rei.naturalWidth){const w=rei.naturalWidth/4,h=rei.naturalHeight/4,col=1+(Math.floor(t*8)%2);c.save();c.translate(160,98);if(targetLeft)c.scale(-1,1);c.drawImage(rei,col*w,h,w,h,-24,-24,48,48);
 // The portrait looks left while its cannon points right: turn the head
 // toward the cannon before mirroring the entire pose for left fire.
 c.save();c.beginPath();c.rect(-24,-24,48,31);c.clip();c.scale(-1,1);c.drawImage(rei,col*w,h,w,h,-24,-24,48,48);c.restore();c.restore()}
 if(phase>.35&&phase<.55){const sx=targetLeft?137:183,sy=114;c.strokeStyle='#ffd583';c.lineWidth=1;c.beginPath();c.moveTo(sx,sy);c.lineTo(x,134);c.stroke();rect(sx-3,sy-4,6,8,'#f5b754');rect(sx-5,sy-1,10,2,'#fff2bf')}
 rect(99,152,5,3,'#a3684a');c.restore();rect(0,177,320,3,'#162135');}
 };
}
