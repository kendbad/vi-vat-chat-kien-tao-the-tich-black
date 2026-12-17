import {CROWN_STRIDE} from '../dist/crown-continuity.js';
import {bakeCrown,PACK,VERTICES} from '../dist/crown-surface.js';
import {studioForm} from '../dist/studio-form.js';
import {renderer} from '../dist/render.js';
import {unit,sub,add} from '../dist/core.js';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// Capture the actual renderer's WebGL calls at each station, including frames
// with a deliberately different legacy diagnostic value. No simulated FPS.
const observed=[];let fb=null,vao=null,uid=0;
const g=new Proxy({}, {get:(_,k)=>{
 if(k==='getContextAttributes')return ()=>({stencil:true});
 if(k==='getError')return ()=>0;
 if(k==='checkFramebufferStatus')return ()=>'FRAMEBUFFER_COMPLETE';
 if(k==='getProgramParameter'||k==='getShaderParameter'||k==='getParameter')return ()=>true;
 if(k.toUpperCase()===k)return k;
 return (...args)=>{
   if(k==='bindFramebuffer')fb=args[1];
   if(k==='bindVertexArray')vao=args[0];
   if(k.startsWith('draw')||k.startsWith('buffer')||k.startsWith('delete')||k==='vertexAttribDivisor')
      observed.push({k,args,fb,vao});
   return k.startsWith('create')||k==='getUniformLocation'?++uid:null
 };
}});
const ops=k=>observed.filter(q=>q.k===k),snapshot=a=>createHash('sha256').update(a).digest('hex');
const f=studioForm(0,2609,1),canvas={width:740,height:430,getContext:()=>g},R=renderer(canvas),a=f.crown,hash=snapshot(a);
const baked=bakeCrown(a);
R.upload({...f,crownMesh:baked});
const count=a.length/CROWN_STRIDE;
const draws=()=>ops('drawElements').filter(q=>q.args[1]===count*30),shadow=draws();
assert.equal(count,33222);assert.equal(ops('bufferData').filter(q=>q.args[1]===baked.vertices).length,1);
const digest=snapshot(baked.vertices),ixDigest=snapshot(baked.indices);
assert.equal(shadow.length,1);assert.ok(shadow[0].fb);
assert.deepEqual(shadow[0].args,['TRIANGLES',30*count,'UNSIGNED_INT',0]);
assert.equal(R.closeLeafLedger.addedBufferBytes,count*(PACK*VERTICES+30*4));
assert.equal(R.closeLeafLedger.submittedTriangles,680492);
let poses=0;
for(const id of [0,2893,11294,24783,33221]){
 const p=Array.from(a.subarray(CROWN_STRIDE*id,CROWN_STRIDE*id+3));
 for(let j=0;j<=84;j++){
   const q=(j<42?j:84-j)/42,arc=4.6*q,r=.014+3.3*q**3;
   const eye=add(p,[r*Math.sin(arc),r*Math.cos(arc*.67),r*Math.cos(arc)]);
   if(j%2===0){canvas.width=430;canvas.height=826}else{canvas.width=826;canvas.height=430}
   observed.length=0;
   R.frame({eye,dir:unit(sub(p,eye)),fov:.63,time:j/60,mode:j%5,cut:p[1],diagnosticNear:{group:id,weight:q,exclusive:true}});
   poses++;
   const calls=draws();
   assert.equal(calls.length,1);assert.ok(!calls[0].fb);assert.equal(calls[0].vao,shadow[0].vao);
   assert.deepEqual(calls[0].args,shadow[0].args);
   assert.equal(ops('bufferSubData').length+ops('bufferData').length,0);
   assert.equal(R.closeLeafLedger.frameUploadBytes,0);
   assert.ok(ops('drawElements').every(q=>(q.args[1]===f.indices.length||q.vao===shadow[0].vao)&&!q.fb));
 }
}
assert.equal(snapshot(a),hash);assert.equal(snapshot(baked.vertices),digest);assert.equal(snapshot(baked.indices),ixDigest);
for(const id of [6,7,8]){
 observed.length=0;
 R.upload(studioForm(id,2609,1));assert.equal(R.closeLeafLedger,null);
 if(id===6){assert.ok(ops('deleteVertexArray').some(q=>q.args[0]===shadow[0].vao));assert.equal(ops('deleteBuffer').length,2)}
 assert.ok(!draws().some(q=>q.vao===shadow[0].vao));
}
R.upload(f);assert.equal(R.closeLeafLedger.allLeaves,count);assert.equal(snapshot(a),hash);
console.log({poses,leaves:count,shaderUploadsDuringMotion:0,trianglesPerColorPass:R.closeLeafLedger.submittedTriangles,validation:'WebGL API fixture, no mobile timings'});
