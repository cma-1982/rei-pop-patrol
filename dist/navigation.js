// Small navigation grid. Collision and route finding use the same obstacle bounds.
export function createNavigator(obstacles,bound=23,cell=1,padding=.58){
 const count=Math.floor(bound*2/cell)+1,key=(x,z)=>z*count+x;
 const world=n=>n*cell-bound,grid=n=>Math.max(0,Math.min(count-1,Math.round((n+bound)/cell)));
 function free(x,z){if(x<0||z<0||x>=count||z>=count)return false;const px=world(x),pz=world(z);return !obstacles.some(o=>Math.abs(px-o.x)<=o.w/2+padding&&Math.abs(pz-o.z)<=o.d/2+padding)}
 function nearest(p){const x=grid(p.x),z=grid(p.z);if(free(x,z))return{x,z};for(let r=1;r<9;r++){for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.abs(dx)!==r&&Math.abs(dz)!==r)continue;if(free(x+dx,z+dz))return{x:x+dx,z:z+dz}}}return null}
 function lineClear(a,b){return !obstacles.some(o=>{let lo=0,hi=1;for(const axis of ['x','z']){const half=(axis==='x'?o.w:o.d)/2+padding,min=o[axis]-half,max=o[axis]+half,d=b[axis]-a[axis];if(Math.abs(d)<1e-8){if(a[axis]<min||a[axis]>max)return false}else{let t1=(min-a[axis])/d,t2=(max-a[axis])/d;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi)return false}}return true})}
 function findPath(a,b){const start=nearest(a),end=nearest(b);if(!start||!end)return[];const goal={x:world(end.x),z:world(end.z)};if(lineClear(a,goal))return[goal];const nodes=new Map(),open=[],endKey=key(end.x,end.z),startKey=key(start.x,start.z);
 const h=(x,z)=>Math.hypot(end.x-x,end.z-z),first={...start,g:0,f:h(start.x,start.z),parent:null,k:startKey};nodes.set(startKey,first);open.push(first);let limit=count*count;
 while(open.length&&limit--){let best=0;for(let i=1;i<open.length;i++)if(open[i].f<open[best].f)best=i;const n=open.splice(best,1)[0];if(n.closed)continue;n.closed=true;
 if(n.k===endKey){const result=[];let at=n;while(at.parent){result.push({x:world(at.x),z:world(at.z)});at=at.parent}result.reverse();const smooth=[];let anchor=a;for(let i=0;i<result.length;){let far=i;while(far+1<result.length&&lineClear(anchor,result[far+1]))far++;smooth.push(result[far]);anchor=result[far];i=far+1}return smooth.length?smooth:[goal]}
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;const x=n.x+dx,z=n.z+dz;if(!free(x,z)||(dx&&dz&&(!free(n.x+dx,n.z)||!free(n.x,n.z+dz))))continue;const k=key(x,z),cost=n.g+(dx&&dz?Math.SQRT2:1);let next=nodes.get(k);if(next?.closed||next&&next.g<=cost)continue;if(!next){next={x,z,k};nodes.set(k,next);open.push(next)}Object.assign(next,{g:cost,f:cost+h(x,z),parent:n});}}
 return[];
 }
 function resolve(p,r=.4){p.x=Math.max(-bound+r,Math.min(bound-r,p.x));p.z=Math.max(-bound+r,Math.min(bound-r,p.z));for(const o of obstacles){const cx=Math.max(o.x-o.w/2,Math.min(o.x+o.w/2,p.x)),cz=Math.max(o.z-o.d/2,Math.min(o.z+o.d/2,p.z)),dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>.0001){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}else{const distances=[{v:p.x-(o.x-o.w/2),axis:'x',edge:o.x-o.w/2-r},{v:o.x+o.w/2-p.x,axis:'x',edge:o.x+o.w/2+r},{v:p.z-(o.z-o.d/2),axis:'z',edge:o.z-o.d/2-r},{v:o.z+o.d/2-p.z,axis:'z',edge:o.z+o.d/2+r}];distances.sort((a,b)=>a.v-b.v);p[distances[0].axis]=distances[0].edge}}return p}
 return{findPath,lineClear,resolve};
}
