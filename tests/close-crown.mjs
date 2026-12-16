import assert from 'node:assert/strict';
import {studioForm} from '../dist/studio-form.js';
import {renderer} from '../dist/render.js';
import {unit,len,sub,cross,dot,add,mul,clamp,mix} from '../dist/core.js';
import {indexCrown,slotGeometry,originalRows,createFrontier,updateFrontier,outsideCrownView,SLOT_COUNT,MAX_INDICES,MAX_VERTS,STRIDE} from '../dist/crown-continuity.js';

function breeze([x,y,z,f],t){
 const w=f*(Math.sin(t*1.27+y*.84+x*1.27+z*.73)+.44*Math.sin(t*2.09+z*3.73+x*2.3));
 return [x+.69*w,y-.12*w,z+.28*w]
}
function crossSegment(a,b,v,w,x){
 const u=sub(b,a),e1=sub(w,v),e2=sub(x,v),p=cross(u,e2),det=dot(e1,p);
 if(Math.abs(det)<1e-12)return false;
 const inv=1/det,tv=sub(a,v),s=dot(tv,p)*inv;
 if(s<=.00007||s>=.99993)return false;
 const q=cross(tv,e1),t=dot(u,q)*inv;
 if(t<=.00007||s+t>=.99993)return false;
 const f=dot(e2,q)*inv;
 return f>.00007&&f<.99993
}
function ownCross(A,B){
 if(A.ids.filter(k=>B.ids.includes(k)).length>1)return false;
 if([0,1,2].some(k=>A.max[k]<=B.min[k]||B.max[k]<=A.min[k]))return false;
 const [s,u]=[A.P,B.P];
 for(let k=0;k<3;k++)if(crossSegment(s[k],s[(k+1)%3],...u)||crossSegment(u[k],u[(k+1)%3],...s))return true;
 return false
}
function fit(S,t,h){
 return S.parents.map(L=>{
   const P=Array.from({length:L.vertices},(_,i)=>{
     const o=(L.vertexStart+i)*STRIDE,d=S.points,
      P=breeze(d.subarray(o+12,o+16),t),Q=breeze(d.subarray(o+16,o+20),t),
      V=breeze([...d.subarray(o+20,o+23),d[o+11]],t),f=d[o+28];
     return V.map((v,k)=>mix(mix(P[k],Q[k],f),v,h))
   });
   const faces=[];
   for(let j=L.faceStart;j<L.faceStart+L.count;j+=3){
     const ids=Array.from(S.indices.subarray(j,j+3),a=>a-L.vertexStart),pts=ids.map(i=>P[i]);
     faces.push({ids,P:pts,min:[0,1,2].map(k=>Math.min(...pts.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...pts.map(p=>p[k])))});
   }
   const root=P[0];let volume=0,minArea=Infinity,crossings=0;
   for(let j=0;j<faces.length;j++){
     const A=faces[j],[a,b,c]=A.P.map(p=>sub(p,root));minArea=Math.min(minArea,.5*len(cross(sub(b,a),sub(c,a))));volume+=dot(a,cross(b,c))/6;
     for(let k=j+1;k<faces.length;k++)if(ownCross(A,faces[k]))crossings++;
   }
   return {volume,minArea,crossings}
 })
}
function checkAssembly(c,g,s){
 const N=s.points.length/STRIDE,center=[g.x,g.y,g.z];
 for(let i=0;i<N;i++){
   const k=i*STRIDE,A=s.points;
   for(const [off,wind] of [[0,11],[12,15],[16,19],[20,11]]){
      const p=A.subarray(k+off,k+off+3);
      assert.ok(len(sub(p,center))+1.44*.755*A[k+wind]<=g.r+.00001,'wind and both shell endpoints must remain inside the bounded release sphere');
   }
 }
 assert.ok(s.indices.length<=MAX_INDICES&&N<=MAX_VERTS);
 assert.equal(s.indices.length,4*g.count);
 for(const p of s.parents){
   const n=p.vertexStart*STRIDE,o=p.leaf.source*4;assert.deepEqual(Array.from(s.points.subarray(n+20,n+23)),Array.from(c.source.subarray(o,o+3)));
   const edges=new Map();
   for(let j=p.faceStart;j<p.faceStart+p.count;j+=3){
     const t=s.indices.subarray(j,j+3);
     for(let k=0;k<3;k++){
       let a=t[k],b=t[(k+1)%3],delta=1;
       if(a>b){[a,b]=[b,a];delta=-1;}
       const h=a*10000+b,r=edges.get(h)??[0,0];r[0]++;r[1]+=delta;edges.set(h,r);
     }
   }
   for(const r of edges.values())assert.deepEqual(r,[2,0]);
 }
}
function target(g){
 const a=g.leaves[Math.floor(g.leaves.length*.52)];
 return [a.x,a.y,a.z];
}
const quick=process.argv.includes('--quick');
const outcomes=[];
for(const [seed,stage] of quick?[[2609,1]]:[[2609,1],[2746,.63],[46321,.2],[0,.88]]){
 const f=studioForm(0,seed,stage),c=indexCrown(f),D=createFrontier(c);
 assert.ok(c.total>=f.info.leaflets);
 assert.equal(c.groups.reduce((r,g)=>r+g.leaves.length,0),c.total);
 assert.equal(c.groups.flatMap(g=>g.leaves).reduce((r,g)=>r+(g.wide?8:7),0),c.source.length/4);
 let covered=0,selected=0,maxJump=0,maxSlots=0,released=0,minArea=Infinity,minVolume=Infinity,cases=0,invalid=0,originInvalid=0,peakTris=0;
 const failed=[],spot=quick?15:33,T=quick?[0,1.1,4.17]:[0,.81,1.92,3.34,5.42,7.71],M=quick?[0,.4,1]:[0,.21,.41,.63,.84,1];
 let time=0;
 for(let j=0;j<spot;j++){
   const g=c.groups[Math.floor((j+.28)*c.groups.length/spot)],s=slotGeometry(c,g,0);
   checkAssembly(c,g,s);
   for(const a of M)for(const t of T)for(const [i,v] of fit(s,t,a).entries()){
     minArea=Math.min(minArea,v.minArea);minVolume=Math.min(minVolume,v.volume);cases++;
     if(v.crossings||v.volume<=1e-11||v.minArea<=1e-10){
       if(!a)originInvalid++;
       invalid++;failed.push([g.id,i,a,t,v.crossings]);
     }
   }
   const center=target(g);let saw=false,phase=0,wasVisible=false;
   for(let t=0;t<130;t++){
     const a=t/129,d=.3+2.2*(.5+.5*Math.cos(a*Math.PI*2)),orbit=.61*Math.sin(a*Math.PI*2),
      eye=add(center,[d*Math.sin(orbit)*.84,d*.46,d*Math.cos(orbit)*.84]),
      F={eye,dir:unit(sub(center,eye)),time:time+=1/60,fov:.62,mode:0};
     updateFrontier(D,F,430,1,1.23,()=>{},()=>released++);
     const active=D.slots.filter(q=>q.group),w=active.find(q=>q.group===g)?.w??0;
     const visible=!outsideCrownView(g,F,1.23);
     if(t&&visible&&wasVisible)maxJump=Math.max(maxJump,Math.abs(phase-w));
     phase=w;wasVisible=visible;
     if(w>.74)saw=true;
     covered+=active.some(q=>q.group===g);
     maxSlots=Math.max(maxSlots,active.length);
     peakTris=Math.max(peakTris,active.reduce((r,s)=>r+s.group.count,0));
   }
   selected+=saw;
 }
 assert.ok(selected>=spot*.80,{selected,spot});
 assert.ok(maxJump<.15);
 assert.equal(maxSlots,SLOT_COUNT);
 assert.ok(released>0);
 const o={seed,stage,leaves:c.total,regions:c.groups.length,baseFaces:f.indices.length/3,visited:spot,selected,coverageSamples:covered,
   maxJump,maxSlots,released,peakNetTriangles:peakTris,cases,invalid,originInvalid,minArea,minVolume,
   failures:failed.slice(0,40)};
 outcomes.push(o);console.log(JSON.stringify(o));
}
const records=[];let fb=null,vao=null,n=0;
const g=new Proxy({}, {get:(_,k)=>{
 if(k==='getContextAttributes')return ()=>({stencil:true});
 if(k==='getError')return ()=>0;
 if(k==='checkFramebufferStatus')return ()=>'FRAMEBUFFER_COMPLETE';
 if(k==='getProgramParameter'||k==='getShaderParameter'||k==='getParameter')return ()=>true;
 if(k.toUpperCase()===k)return k;
 return (...a)=>{
   if(k==='bindFramebuffer')fb=a[1];
   if(k==='bindVertexArray')vao=a[0];
   if(k==='drawElements'||k==='bufferSubData'||k==='bufferData')records.push([k,a[0],a[1],a[2]?.byteLength??a[2],fb,vao]);
   return k.startsWith('create')||k==='getUniformLocation'?++n:null
 }
}});
const f=studioForm(0,2609,1),c=indexCrown(f),R=renderer({width:740,height:430,getContext:()=>g});
R.upload(f);assert.equal(R.closeLeafLedger.allLeaves,c.total);
const u0=R.closeLeafLedger.addedBufferBytes;assert.ok(u0<1270000);
const G=c.groups[878],at=target(G);
let maxDispatchMs=0,peakFrame=0;
for(let j=0;j<78;j++){
 const eye=add(at,[.27,.14,.32]);records.length=0;
 R.frame({eye,dir:unit(sub(at,eye)),fov:.63,time:j/60,mode:0,cut:4});
 const L=R.closeLeafLedger;
 maxDispatchMs=Math.max(maxDispatchMs,L.dispatchMs);peakFrame=Math.max(peakFrame,L.frameUploadBytes);
 assert.ok(L.maxFrameUploadBytes<119000);assert.ok(L.submittedTriangles<f.indices.length/3+8*577);
 const ops=records.filter(q=>q[0]==='drawElements');
 assert.ok(ops.length<=10&&ops.every(q=>!q[4]));
 assert.ok(!records.some(q=>q[0]==='bufferData'));
}
assert.ok(R.closeLeafLedger.transformedLeaves>12);
const e=add(at,[.27,.14,.32]);R.frame({eye:e,dir:unit(sub(at,e)),fov:.63,time:2,mode:3,cut:4});
assert.equal(R.closeLeafLedger.activeRegions,0);
for(const id of [7,8]){
 R.upload(studioForm(id,2609,1));assert.equal(R.closeLeafLedger,null);
}
console.log(JSON.stringify({rawAddedGPUBytes:u0,maxDispatchMs,peakFrame,validation:'WebGL API command fixture, no mobile timings'}));
assert.ok(outcomes.every(o=>o.invalid===0), 'No detected self crossings in tested blade wind/morph cases');
