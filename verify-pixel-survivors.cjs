const assert=require('assert'),fs=require('fs');
(async()=>{
 const pictures=[];global.Image=class{set src(v){this.url=v;pictures.push(this)}};
 const T=await import('./dist/vendor/three.module.js'),{SHEET,FRAMES,hasPixelSurvivor,viewOf}=await import('./dist/pixel-survivors.js'),{createSurvivor,animateSurvivor,LOOKS}=await import('./dist/survivors.js');
 // The sheet on disk has the size the code expects.
 const people=LOOKS.flat().map(l=>l.who);assert.equal(people.length,15);for(const who of people){const png=fs.readFileSync('dist/survivor-'+who+'.png');assert.equal(png.toString('latin1',1,4),'PNG');assert.equal(png.readUInt32BE(16),SHEET.cell[0]*SHEET.cols);assert.equal(png.readUInt32BE(20),SHEET.cell[1]*SHEET.rows)}assert.equal(new Set(people.map(w=>fs.readFileSync('dist/survivor-'+w+'.png','latin1'))).size,15,'fifteen different sheets');assert.equal(FRAMES.back+FRAMES.run,SHEET.cols*SHEET.rows);
 // Before the picture arrives (or if it never does) the modelled figure stands in.
 assert(!hasPixelSurvivor('mina'));assert(createSurvivor(0,0).userData.torso,'fallback figure');
 assert.deepEqual(pictures.map(p=>p.url.match(/survivor-(\w+)\.png$/)[1]),people);const arrive=p=>{p.width=480;p.height=384;p.onload()};arrive(pictures[0]);assert(createSurvivor(0,1).userData.torso,'only the missing ones fall back');
 const g=createSurvivor(0,0),u=g.userData;assert.equal(u.pixel,'mina');
 pictures.slice(1).forEach(arrive);for(let s=0;s<5;s++)for(let i=0;i<3;i++)assert.equal(createSurvivor(s,i).userData.pixel,LOOKS[s][i].who);
 const camera=new T.PerspectiveCamera(),see=(x,z)=>{camera.position.set(x,1.6,z);camera.updateMatrixWorld();g.updateMatrixWorld(true);u.picture.onBeforeRender(null,null,camera);return u.frame},within=(f,a)=>f>=a&&f<a+FRAMES.run;
 const box=new T.Box3().setFromObject(g);assert(box.min.y<=0&&box.min.y>-.2&&box.max.y>1.8&&box.max.y<2.3,'stands on the ground');
 // Always turned to the viewer, wherever they are.
 g.position.set(2,0,3);for(const [x,z] of [[2,9],[9,3],[-4,3],[0,-5]]){animateSurvivor(g,'wait',1);see(x,z);const n=new T.Vector3(0,0,1).transformDirection(u.picture.matrixWorld),d=new T.Vector3(x-2,0,z-3).normalize();assert(n.dot(d)>.999,'faces the viewer')}
 // Running: toward, away, and to either side of a viewer standing at +z.
 g.position.set(0,0,0);const run=h=>{g.rotation.y=h;animateSurvivor(g,'flee',.5);return see(0,8)};
 assert(within(run(Math.PI),FRAMES.front),'toward');assert(within(run(0),FRAMES.back),'away');
 assert(within(run(-Math.PI/2),FRAMES.side)&&!u.flip,'to the right');assert(u.picture.material.map.repeat.x>0);assert(within(run(Math.PI/2),FRAMES.side)&&u.flip,'to the left');assert(u.picture.material.map.repeat.x<0);
 assert.equal(viewOf(Math.PI-.7,0,1,'side').view,'side');assert.equal(viewOf(Math.PI-.7,0,1,'front').view,'front','no flicker on the border');
 const seen=new Set();for(let t=0;t<1;t+=.03){animateSurvivor(g,'flee',t);seen.add(see(0,8))}assert.equal(seen.size,FRAMES.run,'every step is shown');
 const all=mode=>{const f=new Set();for(let t=0;t<8;t+=.04){animateSurvivor(g,mode,t);f.add(see(0,8))}return[...f].sort((a,b)=>a-b)};assert.deepEqual(all('wait'),[0,1,2]);assert.deepEqual(all('saved'),[3,4,5]);assert.deepEqual([...FRAMES.thanks,FRAMES.smile],[3,4,5]);
 // A frame offset stays inside the sheet.
 const m=u.picture.material.map;for(const x of [m.offset.x,m.offset.x+m.repeat.x])assert(x>-1e-9&&x<1+1e-9);assert(m.offset.y>=0&&m.offset.y+m.repeat.y<=1);
 // Fallen: lies still with closed eyes and does not turn after the viewer.
 see(0,8);g.rotation.x=-1.35;see(8,0);assert.equal(u.frame,FRAMES.blink);assert.equal(u.yaw,0);assert(!u.shadow.visible,'no standing shadow');assert(new T.Vector3(0,0,1).transformDirection(u.picture.matrixWorld).y>.9,'lies on the ground');
 // The game must not pose limbs itself: the figures own their movement. The beacon is drawn behind people only.
 const game=fs.readFileSync('dist/mission-game.js','utf8'),line=game.split('\n').find(l=>l.startsWith('function updateSurvivors'));assert(!/userData\.(legs|arms)/.test(line));assert(/const beacons=.*side:T\.BackSide/.test(game));
 console.log('PASS: fifteen pixel survivors, sheets, fallback, facing, running views, frames, fallen pose and beacon');
})().catch(e=>{console.error(e);process.exit(1)});
