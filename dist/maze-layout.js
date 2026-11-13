// A different seeded street graph for each district. Each of three connected
// neighbourhoods is a four-by-five maze, joined by exactly one locked gate.
export function makeMaze(stage,variant=0){
 const cols=5,rows=12,size=14,x0=-28,z0=-18;
 let seed=(([7139,15251,29411][stage]||7139)^variant)>>>0;const rand=n=>{seed=(seed*1664525+1013904223)>>>0;return seed%n};
 const cell=(c,r)=>({x:x0+c*size,z:z0-r*size}),edge=(a,b)=>[a,b].sort((x,y)=>x-y).join(':');
 const id=(c,r)=>r*cols+c,links=new Set(),gateCols=Array.from({length:3},()=>rand(5));
 const starts=[2,gateCols[0],gateCols[1]];
 for(let section=0;section<3;section++){
  const seen=new Set(),stack=[id(starts[section],section*4)];seen.add(stack[0]);
  while(stack.length){const at=stack[stack.length-1],c=at%cols,r=Math.floor(at/cols),next=[];
   for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr;if(nc>=0&&nc<cols&&nr>=section*4&&nr<section*4+4&&!seen.has(id(nc,nr)))next.push(id(nc,nr))}
   if(!next.length){stack.pop();continue}const n=next[rand(next.length)];links.add(edge(at,n));seen.add(n);stack.push(n)
  }
 }
 const passages=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=id(c,r),p=cell(c,r);if(c<cols-1&&links.has(edge(a,id(c+1,r))))passages.push({x:p.x+size/2,z:p.z,axis:"x",row:r});if(r<rows-1&&links.has(edge(a,id(c,r+1))))passages.push({x:p.x,z:p.z-size/2,axis:"z",row:r})} const walls=[],gates=[],items=[],wall=(x,z,w,d)=>{const nearGate=gateCols.some((c,k)=>Math.abs(z-(-18-(k*4+3)*14-7))<18&&Math.abs(x-(x0+c*size))<18);const thick=nearGate||z>0?4.4:((Math.round(Math.abs(x)*3+Math.abs(z)*5)+stage+variant)%4===0?5.2:6.4);if(w<1&&d>1){w=thick;d+=thick-.7}else if(d<1&&w>1)d=thick;walls.push({x,z,w,d})};
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const p=cell(c,r),at=id(c,r);
  if(c===0)wall(p.x-size/2,p.z,.7,size+.7);
  if(c===cols-1||!links.has(edge(at,id(c+1,r))))wall(p.x+size/2,p.z,.7,size+.7);
  if(r===0&&c!==2)wall(p.x,p.z+size/2,size,.7);
  if(r%4!==3){if(!links.has(edge(at,id(c,r+1))))wall(p.x,p.z-size/2,size,.7)}
  else if(c!==gateCols[Math.floor(r/4)])wall(p.x,p.z-size/2,size,.7);
 }
 for(let k=0;k<3;k++){
  const r=k*4+3,c=gateCols[k],p=cell(c,r),gate={x:p.x,z:p.z-size/2,w:size,d:.8},gatePoint={x:p.x,z:gate.z+2.4};gates.push({...gate,gatePoint});
  const queue=[id(c,r)],distance=new Map([[queue[0],0]]);for(let j=0;j<queue.length;j++){const n=queue[j],nc=n%cols,nr=Math.floor(n/cols);for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const cc=nc+dc,rr=nr+dr,nn=id(cc,rr);if(cc>=0&&cc<cols&&rr>=k*4&&rr<k*4+4&&links.has(edge(n,nn))&&!distance.has(nn)){distance.set(nn,distance.get(n)+1);queue.push(nn)}}}
  const candidates=queue.filter(n=>{const q=cell(n%cols,Math.floor(n/cols));return n!==id(starts[k],k*4)&&Math.hypot(q.x-gatePoint.x,q.z-gatePoint.z)>=30}).sort((a,b)=>distance.get(b)-distance.get(a));const chosen=candidates[Math.min((stage+k)%3,candidates.length-1)];items.push({...cell(chosen%cols,Math.floor(chosen/cols)),pathCells:distance.get(chosen)});
 }
 // Sealed boss arena beyond the third gate.
 wall(-35,-191,.7,24);wall(35,-191,.7,24);wall(0,-203,70,.7);
 return{variant,walls,gates,items,passages,cell,gateCols,start:{x:0,z:21},survivor:cell([3,1,4][stage],1),exit:{x:gateCols[2]*size+x0,z:-191},bounds:{minX:-35,maxX:35,minZ:-203,maxZ:23}};
}
