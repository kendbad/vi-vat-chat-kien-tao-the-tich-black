// Hoàng Diệp standalone. This is render-side metadata only: same state,
// shoots, leaves, original index order and shape outside the viewed organs.
import {clamp,dot,unit,sub,cross,len,smooth,mix,add,mul} from './core.js';
import {buildContinuousSprig,CLOSE_STRIDE,organUV,decodeOrgan} from './close-sprig.js';
export const SLOT_COUNT=8,LEAVES_PER_SLOT=12,MAX_VERTS=26*LEAVES_PER_SLOT,
  MAX_INDICES=48*LEAVES_PER_SLOT*3,STRIDE=CLOSE_STRIDE+3;
const narrow=[0,1,2,0,2,3,0,3,1,1,3,6,1,6,4,4,6,5,2,1,4,2,4,5,2,5,6,2,6,3],
  broad=[0,1,3,0,2,1,0,3,2,7,1,4,7,4,5,7,5,6,7,6,3,7,3,1,2,4,1,2,5,4,2,6,5,2,3,6];
const rows=(f,base,n)=>Array.from({length:n},(_,j)=>Array.from(f.data.subarray((base+j)*12,(base+j)*12+3)));
export function indexCrown(f){
 if(f.info?.galleryLeafTissue!==true)return null;
 const groups=[],a=f.indices,d=f.data,vertices=d.length/12,organ=new Uint8Array(vertices*2);
 let tagCount=0;
 for(let j=9;j<d.length;j+=12)if(d[j]===8)tagCount++;
 const source=new Float32Array(tagCount*4),rgb=new Float32Array(Math.ceil(tagCount/7)*3);
 let leaves=[],start=-1,end=-1,total=0,used=0;
 function finish(){
  if(!leaves.length)return;
  let x=0,y=0,z=0,L=0;
  for(const q of leaves){x+=q.x;y+=q.y;z+=q.z;L=Math.max(L,q.length)}
  const n=leaves.length;x/=n;y/=n;z/=n;
  let r=0;for(const q of leaves)r=Math.max(r,Math.hypot(x-q.x,y-q.y,z-q.z)+q.restRadius);
  groups.push({id:groups.length,leaves,start,count:end-start,x,y,z,r:r+.062,L});
  leaves=[];start=-1;end=-1;
 }
 for(let i=0;i<a.length;){
   const base=a[i];
   if(d[base*12+9]!==8){finish();i+=3;continue}
   const wide=a[i+2]-base===3,values=wide?broad:narrow,N=wide?8:7;
   if(base+N>vertices||i+values.length>a.length)throw Error('Thiếu phiến Hoàng Diệp.');
   for(let j=0;j<values.length;j++){
     const k=base+values[j];
     if(a[i+j]!==k||d[k*12+9]!==8)throw Error('Dữ liệu cuống và phiến Hoàng Diệp không khớp.');
   }
   const P=rows(f,base,N),UV=organUV(P);
   for(let j=0;j<N;j++){
     organ[(base+j)*2]=UV[j][0];organ[(base+j)*2+1]=UV[j][1];
     const q=(used+j)*4,v=(base+j)*12;
     source[q]=d[v];source[q+1]=d[v+1];source[q+2]=d[v+2];source[q+3]=d[v+11];
   }
   rgb.set(d.subarray(12*base+6,12*base+9),total*3);
   const mid=P[2].map((v,k)=>(v+P[5][k])*.5);
   leaves.push({base,wide,count:values.length/3,values,start:i,source:used,colour:total*3,
     x:mid[0],y:mid[1],z:mid[2],restRadius:Math.max(...P.map(q=>len(sub(q,mid)))),length:len(sub(P[5],P[0]))});used+=N;
   if(start<0)start=i;
   i+=values.length;end=i;total++;
   if(leaves.length===LEAVES_PER_SLOT)finish();
 }
 finish();
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const q of groups)for(const [i,v] of [q.x,q.y,q.z].entries()){
    lo[i]=Math.min(lo[i],v-q.r);hi[i]=Math.max(hi[i],v+q.r);
 }
 if(used!==tagCount)throw Error('Vật liệu lá Hoàng Diệp không nằm trong phiến.');
 return {groups,organ,source,rgb,total,lo,hi,cpuBytes:source.byteLength+rgb.byteLength};
}
const rho=[.75,.741,.71,.741,.392,.53,.411,.705],
  tint=[.76,.873,.928,.841,.971,1.006,.955,1.031],fr=Math.fround;
export function originalRows(map,q){
  const N=q.wide?8:7,P=[],F=[],n=[];
  for(let j=0;j<N;j++){
    const a=(q.source+j)*4,n0=map.source;
    P.push([n0[a],n0[a+1],n0[a+2]]);F.push(n0[a+3]);n.push([0,0,0]);
  }
  for(let j=0;j<q.values.length;j+=3){
     const a=q.values[j],b=q.values[j+1],c=q.values[j+2],
       k=cross(sub(P[b],P[a]),sub(P[c],P[a])),v=mul(k,1/Math.sqrt(len(k)||1));
     n[a]=add(n[a],v);n[b]=add(n[b],v);n[c]=add(n[c],v);
  }
  const c=Array.from(map.rgb.subarray(q.colour,q.colour+3),x=>x/tint[0]);
  return P.map((p,j)=>[...p,...unit(n[j]).map(fr),...mul(c,tint[j]).map(fr),8,fr(rho[j]),F[j]]);
}
export function slotGeometry(map,group,slot){
  const byId=new Map(group.leaves.map(q=>[q.base,originalRows(map,q)]));
  const a=buildContinuousSprig(null,group.leaves,q=>byId.get(q.base)),points=new Float32Array(a.data.length/CLOSE_STRIDE*STRIDE),id=slot*MAX_VERTS;
  let at=0;
  for(const p of a.parts){
   const UV=organUV(byId.get(p.leaf.base)).map(v=>decodeOrgan(v));
   for(const [i,[u,v,w]] of p.parents.entries()){
     const n=(p.vertexStart+i)*CLOSE_STRIDE;
     points.set(a.data.subarray(n,n+CLOSE_STRIDE),at);
     points[at+CLOSE_STRIDE]=mix(UV[u][0],UV[v][0],w);
     points[at+CLOSE_STRIDE+1]=mix(UV[u][1],UV[v][1],w);
     points[at+CLOSE_STRIDE+2]=slot;at+=STRIDE;
   }
  }
  if(points.length>MAX_VERTS*STRIDE||a.indices.length>MAX_INDICES)throw Error('Hoàng Diệp vượt ngân sách cục bộ.');
  return {points,indices:Uint32Array.from(a.indices,j=>j+id),count:a.indices.length,faces:a.indices.length/3,
    parents:a.parts,sourceTriangles:group.count/3};
}
export function createFrontier(map){
 return {map,t:null,viewT:-1000,slots:Array.from({length:SLOT_COUNT},(_,i)=>({i,group:null,w:0,target:0,age:0})),
    pending:[],lead:[],visible:0};
}
const low=61,high=197,entry=.021,end=.002, clock=1/32;
export function crownDistance(c,p){
  const {lo,hi}=c;
  return Math.hypot(Math.max(lo[0]-p[0],0,p[0]-hi[0]),Math.max(lo[1]-p[1],0,p[1]-hi[1]),Math.max(lo[2]-p[2],0,p[2]-hi[2]));
}
// Exact conservative sphere/frustum plane test with allowance for
// deformation and wind; only invisible shells may free their slot at once.
export function outsideCrownView(g,F,aspect){
 const d=F.dir,rx=unit(cross(d,[0,1,0])),ry=cross(rx,d),
  a=[g.x-F.eye[0],g.y-F.eye[1],g.z-F.eye[2]], z=dot(a,d),v=Math.tan(F.fov*.5),h=v*aspect;
 return z < -g.r || Math.abs(dot(a,rx))>h*z+g.r*Math.hypot(1,h) ||
   Math.abs(dot(a,ry))>v*z+g.r*Math.hypot(1,v);
}
function rank(S,F,h,dpr,aspect,force){
 const forcedGroup=force?.group;
 const K=S.map.groups,e=F.eye,d=F.dir, so=Math.tan(F.fov*.5),b=h/(2*so*Math.max(1,dpr)),
   u=unit(cross(d,[0,1,0])),v=cross(u,d), reach=.32*b/(low-4);
 const sorted=[];
 S.visible=0;
 if(forcedGroup===undefined&&crownDistance(S.map,e)>reach){
    S.lead=[];S.pending=[];return
 }
 for(let i=0;i<K.length;i++){
   const G=K[i];if(force?.exclusive&&G.id!==forcedGroup)continue;
   const x=G.x-e[0],y=G.y-e[1],z=G.z-e[2],range=Math.hypot(x,y,z);
   if(range>reach+G.r&&forcedGroup!==G.id)continue;
   const Z=x*d[0]+y*d[1]+z*d[2];
   if(Z< -G.r&&forcedGroup!==G.id)continue;
   const U=x*u[0]+y*u[1]+z*u[2],V=x*v[0]+y*v[1]+z*v[2];
   // A soft skirt precedes the screen edge so an incoming leaf already has
   // its shape on orbit. It also avoids abrupt off/on at grazing directions.
   const md=Math.max(.08,Z),rx=so*md*aspect,ry=so*md,
    border=Math.min(1-smooth(rx+G.r,rx+G.r+.31,Math.abs(U)),1-smooth(ry+G.r,ry+G.r+.31,Math.abs(V)));
   if(border<.005&&G.id!==forcedGroup)continue;
   let px=0,score=0;
   for(const q of G.leaves){
      const a=q.x-e[0],c=q.y-e[1],j=q.z-e[2],qz=a*d[0]+c*d[1]+j*d[2];
      if(qz<-.02)continue;
      const x0=a*u[0]+c*u[1]+j*u[2],y0=a*v[0]+c*v[1]+j*v[2],
        z0=Math.max(qz,.07),x1=so*z0*aspect,y1=so*z0,m=(q.length*.65+.107),
        visible=(1-smooth(x1+m*.42,x1+m,Math.abs(x0)))*(1-smooth(y1+m*.42,y1+m,Math.abs(y0)));
      if(visible<.004)continue;
      const r0=Math.max(.08,Math.hypot(a,c,j)),f=q.length*b/r0;
      px=Math.max(px,f*visible);
      const offset=(x0/Math.max(.05,x1))**2+(y0/Math.max(.05,y1))**2;
      score=Math.max(score,f**.81*visible/(1+3.2*offset));
   }
   const w=G.id===forcedGroup?1:Math.min(border,smooth(low,high,px));
   if(w<.003)continue;
   const kept=S.slots.some(s=>s.group===G);
   const item={group:G,w,score:G.id===forcedGroup?1e6:score*(kept?1.112:1)};
   S.visible++;
   let j=sorted.length;
   while(j>0&&sorted[j-1].score<item.score)j--;
   if(j<SLOT_COUNT){sorted.splice(j,0,item);if(sorted.length>SLOT_COUNT)sorted.pop()}
 }
 S.lead=sorted; S.pending=sorted.filter(q=>!S.slots.some(t=>t.group===q.group));
}
export function updateFrontier(S,F,h,dpr,aspect,assign,unassign,force=null){
 if(!F.eye)return;
 const active=F.mode===0||F.mode===1,t=F.time,
  dt=S.t!==null&&t>=S.t?clamp(t-S.t,0,.05):0;
 S.t=t;
 if(!active){
   for(const q of S.slots)if(q.group){unassign(q);q.group=null;q.w=0;q.target=0;}
   S.lead=[];S.pending=[];S.viewT=-1000;S.visible=0;return
 }
 if(t-S.viewT>=clock||S.viewT>t||force){rank(S,F,h,dpr,aspect,force);S.viewT=t;}
 // With eight fixed slots, a departing shape gracefully declines while it
 // still occupies a slot. No hard evictions or mask-at-zero mismatches.
 const step=1-Math.exp(-8.7*dt),outStep=1-Math.exp(-16.2*dt);
 for(const q of S.slots)if(q.group){
   const aim=S.lead.find(p=>p.group===q.group)?.w??0;
   if(aim===0&&outsideCrownView(q.group,F,aspect)){ // provably absent regardless of LOD
     unassign(q);q.group=null;q.w=0;q.target=0;continue;
   }
   q.target=aim;q.w+=clamp((aim-q.w)*(aim===0?outStep:step),-4.8*dt,4.8*dt);
   if(force&&q.group.id===force.group)q.w=clamp(force.weight);
   if(aim===0&&q.w<end){unassign(q);q.group=null;q.w=0;q.target=0;}
   else if(q.w>.999)q.w=1;
 }
 // Cap cold-buffer creation to one region per rendered frame. Recognizable
 // coarse material remains available even amid many simultaneous sprouts.
 const free=S.slots.find(q=>!q.group),next=S.pending.find(p=>p.w>entry&&!S.slots.some(q=>q.group===p.group));
 if(free&&next){
    free.group=next.group;free.w=0;free.target=next.w;free.age=t;
    if(force&&next.group.id===force.group)free.w=clamp(force.weight);
    assign(free)
 }
}
