
// Exact authored sprig over normal V16 scene buffers. The test validates
// continuously changing 3D geometry and GL commands, never phone FPS.
import assert from 'node:assert/strict';
import {studioForm} from '../dist/studio-form.js';
import {unit,len,sub,cross,dot,add,mul,clamp,mix} from '../dist/core.js';
import {buildContinuousSprig,guardedLeaves,closeAdvance,closeAim,closeFootprint,CLOSE_FOCUS,CLOSE_STRIDE,CLOSE_LEAF} from '../dist/close-sprig.js';
import {renderer} from '../dist/render.js';
const F=studioForm(0,2609,1),shape=buildContinuousSprig(F);
assert.equal(guardedLeaves(F).length,12);
assert.equal(shape.start,583836);assert.equal(shape.count/3,130);
assert.equal(shape.indices.length/3,520);assert.equal(shape.data.length/CLOSE_STRIDE,284);
assert.equal(shape.data.byteLength+shape.indices.byteLength,39184);
assert.equal(F.indices.length/3,692008);
assert.equal(guardedLeaves({...F,info:{...F.info,seed:2746}}),null);
assert.equal(guardedLeaves({...F,info:{...F.info,stage:.95}}),null);
assert.equal(guardedLeaves({...F,info:{...F.info,galleryLeafTissue:false}}),null);
const p=(i,s=0,n=3)=>Array.from(shape.data.subarray(i*CLOSE_STRIDE+s,i*CLOSE_STRIDE+s+n));
const src=(i,s=0,n=3)=>Array.from(F.data.subarray(i*12+s,i*12+s+n));
let nearShift=0;
const distance=(a,b)=>len(sub(a,b));
for(const L of shape.parts){
 const root=L.vertexStart;
 assert.equal(distance(p(root,20),src(L.leaf.base)),0,'actual petiole support point moved');
 assert.equal(distance(p(root,0),p(root,20)),0);
 for(let i=0;i<L.vertices;i++){
   const [a0,b0,w]=L.parents[i],a=L.leaf.base+a0,b=L.leaf.base+b0,x=p(root+i,0,12),A=src(a,0,12),B=src(b,0,12),
     far=A.map((v,k)=>mix(v,B[k],w));
   for(let k=0;k<12;k++)assert.ok(Math.abs(x[k]-far[k])<.00000026,'exact parent barycentric data');
   assert.deepEqual(p(root+i,12,4),[...src(a),src(a,11,1)[0]]);
   assert.deepEqual(p(root+i,16,4),[...src(b),src(b,11,1)[0]]);
   nearShift=Math.max(nearShift,distance(p(root+i,20),p(root+i,0)));
 }
 const links=new Map();
 for(let i=L.faceStart;i<L.faceStart+L.count;i+=3){
   const T=Array.from(shape.indices.subarray(i,i+3));
   for(let j=0;j<3;j++){
    let a=T[j],b=T[(j+1)%3],sign=1;
    if(a>b){[a,b]=[b,a];sign=-1;}
    const e=a*1000+b,v=links.get(e)??[0,0];v[0]++;v[1]+=sign;links.set(e,v);
   }
 }
 for(const v of links.values())assert.deepEqual(v,[2,0],'one oriented closed shell');
}
assert.ok(nearShift>.006&&nearShift<.037,'detail redistribution is physically bounded');

function h(q,t){
 const [x,y,z,w]=q;
 const bend=(Math.sin(t*1.27+y*.84+x*1.27+z*.73)+.44*Math.sin(t*2.09+z*3.73+x*2.3))*w;
 return [x+.69*bend,y-.12*bend,z+.28*bend]
}
function blended(i,t,m){
 const A=h(p(i,12,4),t),B=h(p(i,16,4),t),q=p(i,28,1)[0],low=A.map((x,i)=>mix(x,B[i],q)),
  high=h([...p(i,20),p(i,11,1)[0]],t);
 return low.map((x,k)=>mix(x,high[k],m))
}
function segHit(a,b,v,w,x){
 const u=sub(b,a),e1=sub(w,v),e2=sub(x,v),p=cross(u,e2),det=dot(e1,p);
 if(Math.abs(det)<1e-12)return false;
 const inv=1/det,tv=sub(a,v),s=dot(tv,p)*inv;
 if(s<=.00007||s>=.99993)return false;
 const q=cross(tv,e1),t=dot(u,q)*inv;
 if(t<=.00007||s+t>=.99993)return false;
 const f=dot(e2,q)*inv;
 return f>.00007&&f<.99993
}
let minVolume=Infinity,minArea=Infinity,crossings=0,cases=0;
const U=[0,.09,.21,.37,.53,.72,.89,1];
for(const t of [0,.81,1.92,3.34,5.42,7.71])
 for(const m of U){
  const P=Array.from({length:shape.data.length/CLOSE_STRIDE},(_,i)=>blended(i,t,m));
  const tris=Array.from({length:shape.indices.length/3},(_,i)=>Array.from(shape.indices.subarray(3*i,3*i+3)));
  for(const L of shape.parts){
   const a=L.faceStart/3,b=a+L.count/3,root=P[L.vertexStart];
   let vol=0;cases++;
   for(let i=a;i<b;i++){
    const [x,y,z]=tris[i].map(k=>sub(P[k],root));
    const area=.5*len(cross(sub(y,x),sub(z,x)));
    minArea=Math.min(area,minArea);vol+=dot(x,cross(y,z))/6;
    for(let j=i+1;j<b;j++){
     const A=tris[i],B=tris[j];
     if(A.filter(k=>B.includes(k)).length>1)continue;
     const s=A.map(k=>P[k]),u=B.map(k=>P[k]);
     if([0,1,2].some(k=>Math.max(...s.map(p=>p[k]))<=Math.min(...u.map(q=>q[k]))||
                          Math.max(...u.map(p=>p[k]))<=Math.min(...s.map(q=>q[k]))))continue;
     let ni=0;
     for(let k=0;k<3;k++)ni+=segHit(s[k],s[(k+1)%3],...u)||segHit(u[k],u[(k+1)%3],...s)?1:0;
     if(ni)crossings++;
    }
   }
   assert.ok(vol>1e-8,'positive leaf volume');
   minVolume=Math.min(vol,minVolume);
  }
 }
assert.ok(minArea>1e-10&&crossings===0,JSON.stringify({minArea,minVolume,crossings}));
console.log(JSON.stringify({leafWindBlendCases:cases, minArea,minVolume,crossings,nearShift,voices:'one closed continuous shell'}));

const state={time:null,weight:0},scenarios=[];
const FOV=.62,H=430,W=760,q=CLOSE_FOCUS,res=CLOSE_LEAF*H/(2*Math.tan(FOV*.5));
const lens=(foot,t,phase=0,mode=0)=>{
 const D=res/foot,e=[q[0]+Math.sin(phase)*D*.82,q[1]+D*.56,q[2]+Math.cos(phase)*D*.82];
 return {eye:e,dir:unit(sub(q,e)),time:t,fov:FOV,mode,cut:4}
};
let last=0,max=0,morphDiff=0;
for(let i=0;i<=160;i++){
 const k=i/160,foot=48+245*(.5-.5*Math.cos(2*Math.PI*k)),F=lens(foot,i/60,.37*Math.sin(k*2*Math.PI));
 const v=closeAdvance(state,F,H,1);
 morphDiff=Math.max(morphDiff,Math.abs(last-v));last=v;max=Math.max(max,v);
 scenarios.push(v);
}
assert.ok(max>.99&&morphDiff<.10&&scenarios.at(-1)<.018);
for(let i=0;i<34;i++)closeAdvance(state,lens(48,(161+i)/60),H,1);
assert.equal(state.weight,0,'returns to exact legacy after a short far hold');
assert.equal(closeAim(63)<.003,true);assert.equal(closeAim(205),1);
assert.equal(closeAdvance(state,lens(200,3,0,3),H,1),0);
console.log({pathSamples:scenarios.length,maxWeightStep:morphDiff,furthestExit:last});

