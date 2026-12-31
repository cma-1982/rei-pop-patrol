export const VEHICLE_INTRO_DURATION=3.3,VEHICLE_OUTRO_DURATION=2.6;
export function createVehicleCinematic(canvas){
 canvas.width=640;canvas.height=360;const c=canvas.getContext('2d'),img=typeof Image==='undefined'?null:new Image();if(img)img.src=new URL('./rei-travel-vehicle-worn.webp',import.meta.url).href;
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 function wheel(cx,cy,t,x,y){if(!img?.complete||!img.naturalWidth)return;const iw=img.naturalWidth,ih=img.naturalHeight,r=iw*.064,dr=195*.064;c.save();c.translate(x+cx*195,y+cy*130);c.beginPath();c.arc(0,0,dr,0,Math.PI*2);c.clip();c.rotate(t);c.drawImage(img,cx*iw-r,cy*ih-r,2*r,2*r,-dr,-dr,2*dr,2*dr);c.restore()}
 function vehicle(x,y,spin){if(img?.complete&&img.naturalWidth){c.imageSmoothingEnabled=false;c.drawImage(img,x,y,195,130);wheel(.301,.887,spin,x,y);wheel(.635,.887,spin,x,y)}else{rect(x+30,y+80,135,38,'#66717a');rect(x+40,y+110,24,14,'#222a34');rect(x+135,y+110,24,14,'#222a34')}}
 function draw(mode,t){const breaking=mode==='break',impact=1.15,progress=Math.min(1,t/VEHICLE_OUTRO_DURATION),travel=breaking?t*95:(t-t*t/(2*VEHICLE_OUTRO_DURATION))*90; c.setTransform(2,0,0,2,0,0);rect(0,0,320,180,'#151d32');rect(0,104,320,76,'#303744');for(let i=0;i<12;i++){const x=((i*48-travel*.5)%480+480)%480-50,h=36+i%4*13;rect(x,110-h,33,h,'#253044');rect(x+5,120-h,5,4,'#9a6a53');rect(x+22,130-h,5,4,'#596d7a')}rect(0,143,320,37,'#505660');for(let i=0;i<8;i++){const x=((i*57-travel)%456+456)%456-50;rect(x,166,26,2,'#9a9b90')}
 const x=breaking?Math.min(75,-58+t*115):72-54*(1-progress)*(1-progress),d=Math.max(0,t-impact),climb=breaking&&d>.18&&d<1.8?Math.sin(Math.PI*(d-.18)/1.62):0,y=31-climb*11+(breaking?0:Math.sin(t*18)*(1-progress)),pitch=breaking&&climb>0?-.09*Math.sin(Math.PI*(d-.18)/1.62):0;
 if(!breaking){const gx=267+65*(1-progress)*(1-progress);rect(gx,64,12,80,'#555f66');rect(gx-5,61,27,8,'#a8997f');rect(gx-3,91,17,7,'#de9a50');rect(gx-3,105,17,7,'#323c45');rect(gx-3,119,17,7,'#de9a50')}
 if(breaking&&d>.12){for(let i=0;i<5;i++){const debrisX=245-d*75+i*15;rect(debrisX,151+(i%2)*3,18,5,i%2?'#dc9854':'#77736c')}}
 if(breaking&&t<impact){rect(226,128,26,20,'#8f9597');rect(222,142,34,6,'#73797b');rect(234,129,10,9,'#c7612f');rect(228,88,3,42,'#544a40');rect(247,84,3,46,'#544a40');for(let i=0;i<3;i++){const y=90+i*13;rect(221,y,35,7,'#d6cfbd');for(let k=0;k<3;k++)rect(224+k*12,y,6,7,'#c8492f')}rect(238,112,14,17,'#d8402f');rect(238,118,14,3,'#ffd27a');rect(227,83,5,5,'#ffb03a')}
 c.save();c.translate(x+115,y+110);c.rotate(pitch);vehicle(-115,-110,breaking?t*9:(t-t*t/(2*VEHICLE_OUTRO_DURATION))*9);c.restore();
 if(breaking&&t>=impact){const d=t-impact;for(let i=0;i<24;i++){const px=226+(i%5)*5+(i%7-2.4)*d*62,py=96+(i%4)*13+(i%5-3)*d*52+d*d*62;c.save();c.translate(px,py);c.rotate(d*(i%2?4:-5));rect(-7+i%3,-3,14-i%4*2,6,['#d6cfbd','#c8492f','#8f9597','#544a40'][i%4]);c.restore()}if(d<.22){c.globalAlpha=1-d/.22;rect(0,0,320,180,'#ffdb9a');c.globalAlpha=1}}
 if(!breaking&&t>1.25){for(let i=0;i<4;i++){const a=Math.max(0,1-(t-1.25)*.6);c.globalAlpha=a;rect(45-i*12,148-i*3,18,6,'#a3a6a0')}c.globalAlpha=1}rect(0,0,320,8,'#080b11');rect(0,172,320,8,'#080b11')}
 return{draw};
}
