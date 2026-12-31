const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const {createControls,bindControls,CONTROL_LIMITS}=await import('./dist/controls.js'),KEY='adachi-controls-v1';
 const memory=(raw)=>{const m=new Map(raw===undefined?[]:[[KEY,raw]]);return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
 // Defaults reproduce the previous fixed values.
 {const c=createControls(memory()),l=c.look(10,10);assert.equal(c.fov,72);assert.equal(c.viewScale,1);assert(Math.abs(l.yaw+.024)<1e-12&&Math.abs(l.pitch-.021)<1e-12)}
 // Sensitivity scales both axes; inversion flips only the vertical one. All are saved.
 {const store=memory(),c=createControls(store);c.set({sensitivity:2,invertY:true,fov:90});const l=c.look(10,10);assert(Math.abs(l.yaw+.048)<1e-12&&Math.abs(l.pitch+.042)<1e-12);
  const again=createControls(store);assert.deepEqual([again.sensitivity,again.invertY,again.fov],[2,true,90]);again.reset();const last=createControls(store);assert.deepEqual([last.sensitivity,last.invertY,last.fov],[1,false,72])}
 // Damaged or extreme saved data never leaves the game unplayable.
 for(const raw of ['{bad','null','5','[]','{"sensitivity":null,"fov":"90","invertY":"yes"}']){const c=createControls(memory(raw));assert.deepEqual([c.sensitivity,c.fov,c.invertY],[1,72,false],raw)}
 {const c=createControls(memory('{"sensitivity":0,"fov":999}'));assert.deepEqual([c.sensitivity,c.fov],[.2,90])}
 for(const store of [null,{getItem(){throw Error('blocked')},setItem(){throw Error('full')}}]){const c=createControls(store);c.set({fov:80});assert.equal(c.fov,80)}
 // The pause panel shows saved values, applies changes at once, and can be reset.
 {const els={},$=id=>els[id]??={},store=memory('{"sensitivity":1.5,"fov":80,"invertY":true}'),c=createControls(store);let changes=0;bindControls(c,$,()=>changes++);
  assert.equal($('lookSensitivity').value,1.5);assert.equal($('lookFovValue').textContent,'80°');assert.equal($('lookInvert').checked,true);assert.equal(+$('lookFov').max,CONTROL_LIMITS.fov.max);
  $('lookFov').value='85';$('lookFov').oninput();$('lookSensitivity').value='0.75';$('lookSensitivity').oninput();$('lookInvert').checked=false;$('lookInvert').onchange();
  assert.equal(changes,4);assert.deepEqual(JSON.parse(store.getItem(KEY)),{sensitivity:.75,fov:85,invertY:false});assert.equal($('lookSensitivityValue').textContent,'×0.75');
  $('lookReset').onclick();assert.equal($('lookFov').value,72)}
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');for(const id of ['controlSettings','lookSensitivity','lookSensitivityValue','lookFov','lookFovValue','lookInvert','lookReset'])assert.equal(html.split(`id="${id}"`).length,2,id);
 console.log('PASS: look controls apply, persist, reset and survive bad data');
})().catch(e=>{console.error(e);process.exit(1)});
