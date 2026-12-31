import * as T from './vendor/three.module.js';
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
  function piece(w,h,d,color,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.72,emissive:color==='#fa963e'?color:'#000000',emissiveIntensity:.5}));m.position.set(x,y,z);g.add(m);return m}
  piece(1.05,.28,.75,'#697779',0,0,0);piece(.65,.12,.45,'#e58a35',0,.2,0);piece(.45,.24,.4,'#424b50',0,-.24,0);
  for(const x of [-.75,.75])for(const z of [-.52,.52]){piece(.75,.08,.08,'#505b60',x*.65,0,z);const rotor=piece(.66,.045,.09,'#8da2a2',x,.08,z);rotors.push(rotor)}
  g.position.copy(player).add(new T.Vector3(-4,5.2,6));scene.add(g);flight={g,rotors,time:0,dropped:false};onApproach();
 }
 function landing(player){for(let i=0;i<12;i++){const a=i*Math.PI/6,p=player.clone().add(new T.Vector3(Math.sin(a)*2.2,0,Math.cos(a)*2.2)),raw=p.clone();nav.resolve(p,.35);if(p.distanceTo(raw)<.4&&p.distanceTo(player)>1.35&&nav.lineClear(player,p,.15))return p}return nav.resolve(player.clone(),.35)}
 function update(dt,player,active=true){if(!active){dispose();return}if(!flight){timer??=schedule().first;timer-=dt;if(timer<=0)makeDrone(player);else return}const f=flight;f.time+=dt;for(const rotor of f.rotors)rotor.rotation.y+=dt*28;
  const dropPoint=landing(player),destination=dropPoint.clone().add(new T.Vector3(0,3.6,0));if(f.time<2.3)f.g.position.lerp(destination,1-Math.exp(-3*dt));else{f.g.position.y+=dt*2.5;f.g.position.z+=dt*2}
  if(!f.dropped&&f.time>=1.7){f.dropped=true;onDrop(dropPoint)}if(f.time>=4){dispose();timer=schedule().interval}
 }
 return{update,reset,get flying(){return !!flight}};
}
