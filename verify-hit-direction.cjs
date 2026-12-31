const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const {createHitDirection,hitAngle}=await import('./dist/hit-direction.js');const T=await import('./dist/vendor/three.module.js');
 const at=(x,z)=>({x,z}),near=(a,b)=>assert(Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<1e-6,`${a} should be ${b}`),me=at(4,-7);
 near(hitAngle(at(4,-12),me,0),0);near(hitAngle(at(9,-7),me,0),Math.PI/2);near(hitAngle(at(-1,-7),me,0),-Math.PI/2);near(hitAngle(at(4,0),me,0),Math.PI);
 assert.equal(hitAngle(at(4.1,-7),me,0),null,'a hit from underfoot has no direction');
 // Agrees with the camera: whatever the yaw, right of the view is a positive angle.
 for(let yaw=-3;yaw<3.1;yaw+=.37)for(const [fwd,side] of [[5,0],[0,5],[3,-4],[-2,1]]){const p=new T.Vector3(side,0,-fwd).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(new T.Vector3(me.x,0,me.z));near(hitAngle(p,me,yaw),Math.atan2(side,fwd))}
 const els={},$=id=>els[id]??={hidden:true,style:{}},h=createHitDirection($),el=$('hitDirection');
 h.update(.04,me,0,true);assert(el.hidden);h.show(null);h.update(.04,me,0,true);assert(el.hidden);
 const moving={x:9,z:-7};h.show(moving);moving.x=-1;h.update(.04,me,0,true);assert(!el.hidden);assert.equal(el.style.transform,'rotate(1.571rad)','keeps the place of the attack');
 h.update(.04,me,-Math.PI/2,true);assert.equal(parseFloat(el.style.transform.slice(7)),0,'turning toward it brings the arc to the top');
 h.update(.04,me,0,false);assert(el.hidden,'hidden outside play');for(let i=0;i<40;i++)h.update(.04,me,0,true);assert(el.hidden,'fades out');
 // The title button waits for the game and has somewhere to report a failure.
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');assert(/<button id="start"[^>]*\bdisabled\b/.test(html));for(const id of ['startLabel','startError','hitDirection'])assert.equal(html.split(`id="${id}"`).length,2,id);
 console.log('PASS: hit direction angles, lifetime and guarded start button');
})().catch(e=>{console.error(e);process.exit(1)});
