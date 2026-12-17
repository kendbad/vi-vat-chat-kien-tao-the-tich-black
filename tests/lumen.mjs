import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {studioForm,studioSpecimens} from '../dist/studio-form.js';
import {lumenView,LUMEN,LUMEN_KEYS} from '../dist/lumen-growth.js';
import {CELLS,lumenFlow,DT} from '../dist/lumen-flow.js';
import {STRIDE,Mesh,rng} from '../dist/core.js';
import {renderer} from '../dist/render.js';
import {substrate} from '../dist/earth.js';

const hash=f=>createHash('sha256').update(f.data).update(f.indices).update(f.lines).update(f.lumen.scatter).digest('hex');
const close=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,'Expected '+a+' ≈ '+b);
function audit(f){
  const {first,indexStart,axes,vertices,grafts,triangles,roots,leaves}=f.info.cambium;
  const {indices:E,data:D,lines}=f;
  assert.equal(grafts,axes-1);
  assert.equal(triangles,vertices*2-4,'genus zero');
  assert.equal(f.lumen.terminals,axes-roots);
  assert.equal(f.info.anchors.length,roots);
  assert.equal(f.info.subsoil.drains.length,8);
  assert.equal(f.info.subsoil.drains.reduce((a,d)=>a+d.intakes,0),roots);
  assert.ok(roots>=8&&leaves>0&&grafts>200);
  assert.ok(E.length/3<780000,'geometry review budget');
  assert.ok(D.every(Number.isFinite)&&lines.every(Number.isFinite));
  assert.ok(f.lumen.scatter.every(Number.isFinite));
  assert.equal(f.lumen.scatter.length%5,0);
  const pairs=new Float64Array(3*triangles),parent=Int32Array.from({length:vertices},(_,i)=>i);
  function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
  let count=0;
  function edge(a,b){
    if(a<0||a>=vertices||b<0||b>=vertices||a===b)throw Error('invalid vertex index');
    const k=(Math.min(a,b)*vertices+Math.max(a,b))*2;
    pairs[count++]=k+(a<b?0:1);
    const x=find(a),y=find(b);
    if(x!==y)parent[x]=y;
  }
  for(let i=indexStart;i<E.length;i+=3){
    const a=E[i]-first,b=E[i+1]-first,c=E[i+2]-first;
    edge(a,b);edge(b,c);edge(c,a);
  }
  pairs.sort();
  for(let i=0;i<count;i+=2){
    if(pairs[i]%2||pairs[i]+1!==pairs[i+1]||pairs[i]===pairs[i+2])throw Error('unpaired or multiply used edge');
  }
  const leader=find(0);
  for(let j=0;j<vertices;j++){
    if(find(j)!==leader)throw Error('orphan geometry');
    const k=STRIDE*(j+first),normal=Math.hypot(D[k+3],D[k+4],D[k+5]);
    if(Math.abs(normal-1)>1e-5)throw Error('unnormalized or degenerate');
    if(!(D[k+11]<0&&-D[k+11]<=f.lumen.extent+.0001))throw Error('invalid station');
  }
  const bed=substrate(new Mesh(),rng(f.info.seed),4.98,1.64,f.info.seed%19,.92);
  for(const {junction} of f.info.subsoil.drains)assert.ok(bed.crust(...junction)<0);
  const ungrounded=f.info.anchors.filter(p=>bed.crust(...p)>0);
  assert.equal(ungrounded.length,0,'root tips above or outside bed: '+JSON.stringify(ungrounded));
  const before=hash(f);
  for(const aspect of [.452,1.6,2.1])for(const i of LUMEN_KEYS.keys()){
    const {eye,at}=lumenView(i,aspect,f);
    assert.ok(eye.every(Number.isFinite)&&at.every(Number.isFinite));
  }
  assert.equal(hash(f),before);
  console.log('Mạch cây',f.info.seed,f.info.stage,{axes,grafts,roots,leaves,triangles,total:E.length/3,sha256:before});
  return before;
}

function checkFlow(d){
  close(d.live[0],1);
  for(let i=1;i<CELLS;i++)assert.ok(d.live[i]<=d.live[i-1]&&d.live[i]>0);
  const m=lumenFlow(d,false),ledger=()=>m.ledger();
  for(const k of ['entry','trunk','tip'])close(ledger()[k],0);
  const first={},last={};
  for(let tick=0;tick<470;tick++){
    m.step(tick<210);
    const row=ledger();
    for(const k of ['entry','trunk','tip']){
      if(row[k]>0){if(first[k]===undefined)first[k]=tick;last[k]=tick;}
    }
    close(row.residual,0);assert.ok(row.reserve>=0&&row.retained>=0&&row.moving>=0);
  }
  close(ledger().moving,0);
  assert.ok(first.entry<first.trunk&&first.trunk<first.tip);
  assert.ok(last.entry<last.trunk&&last.trunk<last.tip);
  const mi=lumenFlow(d,false);
  mi.advance(0,true);mi.advance(3*DT,true);assert.equal(mi.ledger().tick,3);
  for(let j=0;j<2100;j++)m.step(j%377<299);
  close(ledger().residual,0);assert.ok(ledger().tip>0);
  console.log('Mở/ngắt mạch từ nghỉ: thời điểm có sáng đầu và cuối theo tick',first,last,'sai số',ledger().residual);
}

assert.equal(studioSpecimens[2],null);
assert.throws(()=>studioForm(2),RangeError);
assert.equal(studioSpecimens[LUMEN][1],'Thụ Mộc Phát Quang');
let digest;
for(const [seed,stage] of [[2609,1],[2746,.63],[2883,.2]]){
  const f=studioForm(LUMEN,seed,stage),h=audit(f);
  checkFlow(f.lumen);
  if(!digest){digest=h;reviewUpload(f);}
}
assert.equal(hash(studioForm(LUMEN,2609,1)),digest);
console.log('Thụ Mộc: surface closed, rooted, deterministic; source interruption travels root → leader → twig; conserved stock PASS.');


function reviewUpload(tree) {
  // Real renderer calls (no browser), count geometry transfers, point pass
  // and flow-only updates; verify switching back to an old model cleans up.
  const hit=Object.create(null),count=k=>hit[k]??0;
  let ref=0;
  const gl=new Proxy({}, {get:(_,k)=>{
    if(k==='getContextAttributes')return ()=>({stencil:true});
    if(k==='getError')return ()=>0;
    if(k==='checkFramebufferStatus')return ()=>'FRAMEBUFFER_COMPLETE';
    if(k==='getProgramParameter'||k==='getShaderParameter'||k==='getParameter')return ()=>true;
    if(k===k.toUpperCase())return k;
    return (...args)=>{
      hit[k]=count(k)+1;
      if(k==='drawArrays'&&args[0]==='POINTS')hit.points=count('points')+1;
      if(k==='texSubImage2D')assert.equal(args.at(-1).length,CELLS*4);
      if(k.startsWith('create')||k==='getUniformLocation')return {id:++ref};
    };
  }});
  const view=renderer({width:815,height:697,getContext:()=>gl});
  const f={eye:[0,5,21],dir:[0,0,-1],fov:.77,mode:0,time:0,lumenOpen:true,cut:4};
  const older=studioForm(1,2609,.35);
  view.upload(older);view.frame(f);
  assert.equal(count('points'),0);
  assert.equal(view.lumenLedger,null);
  view.upload(tree);view.frame(f);
  assert.ok(view.lumenLedger.moving>0);
  const geometry=count('bufferData');
  assert.equal(count('points'),1);
  for(let n=1;n<=29;n++)view.frame({...f,time:n*.25,lumenOpen:false});
  assert.equal(view.lumenLedger.moving,0);
  const mist=count('points');
  for(let mode=1;mode<=4;mode++)view.frame({...f,mode,time:7.25+.25*mode});
  assert.equal(count('points'),mist);
  assert.ok(view.lumenLedger.moving>0);
  assert.equal(count('bufferData'),geometry);
  assert.ok(count('texSubImage2D')>20);
  view.upload(older);view.frame({...f,time:9});
  assert.equal(view.lumenLedger,null);
  assert.equal(count('points'),mist);
  assert.ok(count('deleteVertexArray')&&count('deleteTexture')&&count('deleteBuffer'));
  view.upload(tree);view.frame({...f,time:10});
  assert.ok(view.lumenLedger.moving>0);
  assert.equal(count('points'),mist+1);
  console.log('Sinh cơ: Bích Tâm → Thụ Mộc → 5 modes → Bích Tâm → Thụ Mộc; no re-upload of mesh for closing/reopening source. PASS.');
}
