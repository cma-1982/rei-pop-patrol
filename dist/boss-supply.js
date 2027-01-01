import * as T from './vendor/three.module.js';
import {createModelKit} from './street-models.js';
// Rescue vehicle's autonomous supply drone. One delivery per flight.
// Rescued survivors help send supplies: seconds to the first drone, then between drones.
export const SUPPLY_SCHEDULE=[{first:18,interval:38},{first:15,interval:32},{first:12,interval:27},{first:9,interval:22}];
export function createBossSupply(scene,nav,onDrop,onApproach=()=>{},getRescued=()=>0){
 const schedule=()=>SUPPLY_SCHEDULE[Math.max(0,Math.min(SUPPLY_SCHEDULE.length-1,getRescued()))];
 let timer=null,flight=null;
 function dispose(){if(!flight)return;scene.remove(flight.g);flight.g.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()});flight=null}
 function reset(){dispose();timer=null}
 function makeDrone(player){
  const g=new T.Group();g.name='supply-drone';const rotors=[];
  const k=createModelKit().as('paint');
  k.box(1,.22,.66,'#dfe4e6',0,.02,0).box(.72,.14,.46,'#e58a35',0,.17,0).box(.3,.08,.3,'#2c333d',0,.27,0).tube(.05,.05,.05,'#ff6b4a',0,.33,0,{light:true}).ball(.12,'#1b2227',0,-.06,.36,{f:'gloss'}).ring(.1,.018,'#8b979c',0,-.06,.42,{f:'metal'}).ball(.04,'#9ff4d7',0,-.06,.475,{light:true});
  for(const s of [-1,1]){k.box(.03,.17,.05,'#c8302c',s*.506,.03,0).box(.032,.05,.17,'#c8302c',s*.506,.03,0).bar([s*.36,-.06,-.3],[s*.44,-.52,-.34],.022,'#505b60').bar([s*.36,-.06,.3],[s*.44,-.52,.34],.022,'#505b60').bar([s*.44,-.52,-.46],[s*.44,-.52,.46],.026,'#39424a')}
  // The load: an orange case in a net of straps.
  k.box(.54,.34,.46,'#d9772b',0,-.3,0).box(.56,.05,.48,'#8f4a1c',0,-.16,0).box(.07,.36,.48,'#2c333d',-.15,-.3,0).box(.07,.36,.48,'#2c333d',.15,-.3,0).print('救援物資',.4,.1,'#ffffff','#b3281f',0,-.31,.241);
  for(const x of [-.75,.75])for(const z of [-.52,.52]){
   k.bar([Math.sign(x)*.4,.06,Math.sign(z)*.24],[x,.08,z],.04,'#39424a',{f:'metal'}).tube(.085,.1,.15,'#59646a',x,.08,z,{f:'metal'}).ring(.37,.022,'#e58a35',x,.16,z,{rx:Math.PI/2}).tube(.03,.03,.03,z>0?'#7ff0c0':'#ff6b4a',x,-.02,z,{light:true});
   const r=createModelKit();for(const a of [0,Math.PI/2])r.box(.64,.014,.07,'#20262c',0,0,0,{ry:a,rx:.14});r.tube(.045,.045,.05,'#a9b4b8',0,.01,0,{f:'metal'});const rotor=r.build('rotor');rotor.position.set(x,.18,z);g.add(rotor);rotors.push(rotor);
  }
  g.add(k.build('drone-body'));
  g.position.copy(player).add(new T.Vector3(-4,5.2,6));scene.add(g);flight={g,rotors,time:0,dropped:false};onApproach();
 }
 function landing(player){for(let i=0;i<12;i++){const a=i*Math.PI/6,p=player.clone().add(new T.Vector3(Math.sin(a)*2.2,0,Math.cos(a)*2.2)),raw=p.clone();nav.resolve(p,.35);if(p.distanceTo(raw)<.4&&p.distanceTo(player)>1.35&&nav.lineClear(player,p,.15))return p}return nav.resolve(player.clone(),.35)}
 function update(dt,player,active=true){if(!active){dispose();return}if(!flight){timer??=schedule().first;timer-=dt;if(timer<=0)makeDrone(player);else return}const f=flight;f.time+=dt;for(const rotor of f.rotors)rotor.rotation.y+=dt*28;
  const dropPoint=landing(player),destination=dropPoint.clone().add(new T.Vector3(0,3.6,0));if(f.time<2.3)f.g.position.lerp(destination,1-Math.exp(-3*dt));else{f.g.position.y+=dt*2.5;f.g.position.z+=dt*2}
  if(!f.dropped&&f.time>=1.7){f.dropped=true;onDrop(dropPoint)}if(f.time>=4){dispose();timer=schedule().interval}
 }
 return{update,reset,get flying(){return !!flight}};
}
