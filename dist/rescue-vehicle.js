import * as T from './vendor/three.module.js';
// Armoured rescue vehicle, matching the grey body, orange trim and medical cross in the travel illustration.
export function createRescueVehicle(){
 const g=new T.Group();g.name='rescue-vehicle';
 const mats=new Map();function mat(color,glow=false){const key=color+glow;if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness:.85,emissive:glow?color:'#000000',emissiveIntensity:glow?.7:0}));return mats.get(key)}
 function box(w,h,d,color,x,y,z,glow=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color,glow));m.position.set(x,y,z);g.add(m);return m}
 function wheel(x,z){const tire=new T.Mesh(new T.CylinderGeometry(.55,.55,.35,16),mat('#252a31'));tire.rotation.x=Math.PI/2;tire.position.set(x,.55,z);g.add(tire);const hub=new T.Mesh(new T.CylinderGeometry(.31,.31,.37,16),mat('#d58236'));hub.rotation.x=Math.PI/2;hub.position.set(x,.55,z);g.add(hub);const inner=new T.Mesh(new T.CylinderGeometry(.20,.20,.39,16),mat('#606870'));inner.rotation.x=Math.PI/2;inner.position.set(x,.55,z);g.add(inner)}
 box(5.8,.75,1.9,'#545d63',0,.85,0);box(3.25,.95,1.75,'#777a78',-1.05,1.65,0);box(1.75,.8,1.68,'#686e72',1.55,1.55,0);box(1.3,.33,1.85,'#4b5156',2.3,1.15,0);
 for(const z of [-.96,.96]){box(5.5,.11,.04,'#e88b35',0,1.05,z);box(1.25,.62,.06,'#343e48',1.3,1.76,z);box(.09,.65,.075,'#bbc5c4',1.32,1.76,z);box(.86,.7,.06,'#d77b2e',-.95,1.65,z);box(.58,.15,.08,'#e8e8d9',-.95,1.65,z);box(.15,.51,.08,'#e8e8d9',-.95,1.65,z);box(1.08,.32,.1,'#d98029',-2.05,1.88,z);box(.16,.38,.12,'#353a40',-2.4,1.88,z);box(.16,.38,.12,'#353a40',-1.7,1.88,z);for(const x of [-1.8,1.8])wheel(x,z)}
 box(2.1,.14,1.8,'#343b44',-.8,2.23,0);const ring=new T.Mesh(new T.CylinderGeometry(.68,.74,.18,20),mat('#414952'));ring.position.set(-.8,2.38,0);g.add(ring);box(.65,.13,.32,'#ef9838',-2.2,2.35,0,true);for(const z of [-.58,.58])box(.14,.28,.35,'#ffcb75',2.92,.99,z,true);box(.18,.36,1.8,'#313943',3.02,.7,0);box(.12,.65,1.65,'#30383e',-2.95,1.2,0);
 for(let n=0;n<6;n++){const mark=box(.3,.018,.08,'#505151',-2.2+n*.82,1.24,n%2?.48:-.48);mark.rotation.y=.3}return g
}
