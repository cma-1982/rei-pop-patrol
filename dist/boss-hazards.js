import * as T from './vendor/three.module.js';
// Attacks that live on the ground after a boss has released them: marked strikes, a ring to jump over,
// rolling tyres and sticky web. Every one shows where it will land before it can hurt.
const COLORS={stripe:'#f2ead2',feather:'#ff9a55',shell:'#ff8a4a',parcel:'#ffd05a'};
export function createBossHazards(scene,nav,{hit=()=>{},stick=()=>{},sound=()=>{},burst=()=>{}}={}){
 const items=[];
 const glow=(geometry,color,opacity)=>{const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));return m};
 const flat=(m,y)=>{m.rotation.x=-Math.PI/2;m.position.y=y;return m};
 function add(item,position){item.root.position.copy(position).setY(0);item.age=0;scene.add(item.root);items.push(item);return item}
 function drop(item){const i=items.indexOf(item);if(i>=0)items.splice(i,1);item.root.removeFromParent();item.root.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}
 const near=(item,p)=>Math.hypot(p.x-item.root.position.x,p.z-item.root.position.z);
 function body(kind,radius){
  if(kind==='stripe'){const g=new T.Group();for(const [x,z,h] of [[0,0,1.9],[.5,.2,1.2],[-.45,.3,1.35],[.15,-.5,1.1]]){const m=new T.Mesh(new T.ConeGeometry(.26,h,5),new T.MeshStandardMaterial({color:z?'#56585f':COLORS.stripe,roughness:.9,flatShading:true}));m.position.set(x*radius,h/2,z*radius);g.add(m)}return g}
  if(kind==='parcel'){const g=new T.Group();for(const [w,h,d,c] of [[.62,.5,.62,'#b98a55'],[.64,.1,.64,'#d8442f'],[.1,.52,.64,'#d8442f']])g.add(new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.9})));return g}
  const m=new T.Mesh(kind==='feather'?new T.ConeGeometry(.2,1.7,4):new T.SphereGeometry(.38,10,8),new T.MeshBasicMaterial({color:COLORS[kind]}));if(kind==='feather')m.rotation.x=Math.PI;return m;
 }
 // A circle fills up, then something comes down (or up) inside it.
 function strike(position,{radius=1.5,delay=1,damage=10,kind='shell',text='予告円の外へ。'}={}){
  if(!nav.lineClear(position,position,0))return null;
  const root=new T.Group(),color=COLORS[kind],ring=flat(glow(new T.RingGeometry(radius-.07,radius,36),color,.85),.06),fill=flat(glow(new T.CircleGeometry(radius,28),color,.28),.045),thing=body(kind,radius);
  fill.scale.setScalar(.01);thing.visible=false;root.add(ring,fill,thing);return add({type:'strike',root,radius,delay,damage,kind,text,ring,fill,thing,done:false},position);
 }
 // A low wall of steam or shaken ground that runs outward; a jump clears it.
 function wave(position,{max=9,speed=7,damage=10,color='#ffe0b0',text='衝撃波が命中。ジャンプで越えられます。'}={}){
  const root=new T.Group(),wall=glow(new T.CylinderGeometry(1,1,.55,40,1,true),color,.55),foot=flat(glow(new T.RingGeometry(.9,1,40),color,.7),.05);wall.position.y=.28;root.add(wall,foot);
  return add({type:'wave',root,wall,foot,max,speed,damage,text,radius:.6,hit:false},position);
 }
 function tyre(position,direction,{speed=8.5,damage=10,life=2.6,text='転がるタイヤが命中。横へよけるか、ジャンプで越えます。'}={}){
  const root=new T.Group(),wheel=new T.Group();wheel.position.y=.62;root.add(wheel);root.rotation.y=Math.atan2(-direction.x,-direction.z);
  for(const [r,w,c] of [[.62,.36,'#1d2328'],[.34,.38,'#9fb0b2'],[.14,.4,'#4a5258']]){const m=new T.Mesh(new T.CylinderGeometry(r,r,w,14),new T.MeshStandardMaterial({color:c,roughness:.85,flatShading:true}));m.rotation.z=Math.PI/2;wheel.add(m)}
  for(let i=0;i<4;i++){const bar=new T.Mesh(new T.BoxGeometry(.4,.1,.5),new T.MeshStandardMaterial({color:'#e6b83c'}));bar.position.set(0,Math.cos(i*Math.PI/2)*.42,Math.sin(i*Math.PI/2)*.42);bar.scale.z=.3;wheel.add(bar)}
  return add({type:'tyre',root,wheel,direction:direction.clone(),speed,damage,life,text,hit:false},position);
 }
 function web(position,{radius=2.1,life=6}={}){
  if(!nav.lineClear(position,position,0))return null;
  const root=new T.Group(),points=[],at=(i,r)=>{const a=i*Math.PI/5;return new T.Vector3(Math.cos(a)*r*(1+.1*Math.sin(i*2.3)),.07,Math.sin(a)*r)};
  for(let i=0;i<10;i++){points.push(new T.Vector3(0,.09,0),at(i,radius));for(const r of [.3,.55,.8,.97])points.push(at(i,radius*r),at(i+1,radius*r))}
  root.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:'#f2f4ee',transparent:true,opacity:.9})),flat(glow(new T.CircleGeometry(radius,24),'#dfe8e6',.2),.04));
  return add({type:'web',root,radius,life},position);
 }
 function update(dt,player,jump){
  for(const item of [...items]){
   item.age+=dt;const distance=near(item,player),open=()=>nav.lineClear(item.root.position,player,0);
   if(item.type==='strike'){
    const t=item.age/item.delay;
    if(!item.done){
     item.fill.scale.setScalar(Math.max(.01,Math.min(1,t)));item.ring.material.opacity=.6+.3*Math.sin(item.age*18);
     if(item.kind!=='stripe'){const fall=Math.max(0,item.delay-item.age)/.55;item.thing.visible=fall<1;item.thing.position.y=.3+fall*9;item.thing.rotation.y+=dt*6}
     if(t<1)continue;
     item.done=true;item.ring.visible=item.fill.visible=false;item.end=item.age+.45;item.thing.visible=item.kind==='stripe';
     burst(item.root.position.clone().setY(.4),{stripe:'c9c6bc',feather:'ffb070',shell:'ff9a55',parcel:'ffd05a'}[item.kind],10);sound(item.kind==='shell'||item.kind==='parcel'?'missile_boom':'hammer_impact',item.root.position);
     if(distance<item.radius&&jump<1&&open())hit(item.damage,item.text,item.root.position.clone());
    }else{item.thing.position.y=-2*Math.max(0,1-(item.end-item.age)/.3);if(item.age>=item.end)drop(item)}
   }else if(item.type==='wave'){
    item.radius+=item.speed*dt;const fade=Math.max(0,1-item.radius/item.max);item.wall.scale.set(item.radius,1,item.radius);item.foot.scale.setScalar(item.radius);item.wall.material.opacity=.15+.5*fade;item.foot.material.opacity=.2+.6*fade;
    if(!item.hit&&Math.abs(distance-item.radius)<.5){if(jump<.45&&open()){item.hit=true;hit(item.damage,item.text,item.root.position.clone())}}
    if(item.radius>=item.max)drop(item);
   }else if(item.type==='tyre'){
    const before=item.root.position.clone();item.root.position.addScaledVector(item.direction,item.speed*dt);item.wheel.rotation.x-=item.speed*dt/.62;const wanted=item.root.position.clone();nav.resolve(item.root.position,.5);
    if(!item.hit&&near(item,player)<1.05&&jump<.95){item.hit=true;hit(item.damage,item.text,before)}
    if(item.hit||item.age>item.life||wanted.distanceTo(item.root.position)>item.speed*dt*.6){burst(item.root.position.clone().setY(.6),'8d9698',12);sound('metal_hit',item.root.position);drop(item)}
   }else{
    item.root.children[0].material.opacity=.9*Math.min(1,(item.life-item.age)/.8);if(distance<item.radius&&jump<.3)stick(.35);if(item.age>=item.life)drop(item);
   }
  }
 }
 return{strike,wave,tyre,web,update,reset(){for(const item of [...items])drop(item)},get items(){return items}};
}
