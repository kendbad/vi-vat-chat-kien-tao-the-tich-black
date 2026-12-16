import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {form} from '../dist/form.js';
import {landscapeView,landscapeWetness,terrainProfile} from '../dist/landscape.js';

const hash=x=>createHash('sha256').update(Buffer.from(x.buffer,x.byteOffset,x.byteLength)).digest('hex');
const physical=(f,n=6)=>Float32Array.from({length:f.info.landscape.terrainVertices*n},(_,i)=>f.data[Math.floor(i/n)*12+i%n]);
function verify(f,id) {
 const q=f.info.landscape,w=f.water;
 assert.equal(q.seed,id);
 assert.ok(f.data.every(Number.isFinite)&&w.data.every(Number.isFinite));
 assert.ok(f.indices.every(i=>i<f.data.length/12)&&w.indices.every(i=>i<w.data.length/7));
 assert.ok(f.info.fields?.every(x=>x.boundarySamples===0)??true,'clipped woody root volume');
 const edges=new Map();
 for(let j=0;j<q.terrainTriangles*3;j+=3)for(let k=0;k<3;k++){
   const a=f.indices[j+k],b=f.indices[j+(k+1)%3];
   assert.notEqual(a,b);
   const e=Math.min(a,b)*131072+Math.max(a,b),packed=edges.get(e)||0;
   edges.set(e,packed+16+(a<b?1:-1));
 }
 assert.ok(Array.from(edges.values()).every(x=>x===32),'unclosed or misoriented terrain');
 for(let row=0;row<149;row++)for(let i=0;i<49;i++){
   const k=(row*49+i)*7,a=(row*95+23+i)*12;
   assert.equal(w.data[k],f.data[a]);assert.equal(w.data[k+2],f.data[a+2]);
   assert.ok(Math.abs(w.data[k+1]-f.data[a+1]-w.data[k+3])<2e-6);
   assert.ok((i===0||i===48)?w.data[k+3]===0:w.data[k+3]>0);
   if(i)assert.ok(w.data[k]>w.data[k-7]);
 }
 const A=landscapeView(id,q.stage,0),B=landscapeView(id,q.stage,2);
 assert.equal(landscapeWetness(A.eye,id,q.stage),0);
 assert.ok(landscapeWetness(B.eye,id,q.stage)>.6);
 assert.ok((f.indices.length+w.indices.length)/3<90000,'terrain room budget');
}
if(process.argv[2]==='fixture'){
 const [id,seed,stage,rain,check]=process.argv.slice(3).map(Number);
 const f=form(7,seed,stage,{layout:id,rain:rain>=0?rain:undefined}),q=f.info.landscape;
 if(check)verify(f,id);
 console.log(JSON.stringify({...q,groundHash:hash(physical(f)),waterHash:hash(f.water.data),
  completeHash:hash(f.data),triangles:(f.indices.length+f.water.indices.length)/3}));
}else{
 const fixture=(id,seed=2609,stage=1,rain=-1,check=0)=>JSON.parse(execFileSync(process.execPath,
   ['--max-old-space-size=76',fileURLToPath(import.meta.url),'fixture',String(id),String(seed),String(stage),String(rain),String(check)],
   {encoding:'utf8'}));
 const a=fixture(417,2609,1,-1,1),b=fixture(862,2609,1,-1,1);
 assert.notEqual(a.groundHash,b.groundHash);
 assert.ok(Math.abs(a.depth-b.depth)>.18,'same pool depth despite different seed');
 assert.notDeepEqual(a.cascade,b.cascade);
 assert.ok(Math.abs(terrainProfile(417,2).c-terrainProfile(862,2).c)>2,'same channel bend');
 const detail=fixture(417,2746);
 assert.equal(a.groundHash,detail.groundHash,'detail seed changed terrain');
 assert.equal(a.waterHash,detail.waterHash,'detail seed changed water');
 assert.notEqual(a.completeHash,detail.completeHash,'detail seed did not vary rooted meshes');
 for(const id of [417,862]){
   const d=fixture(id,2609,1,.18),w=fixture(id,2609,1,.89);
   assert.equal(d.groundHash,w.groundHash,'rainfall changed terrain in a habitat comparison');
   assert.equal(d.waterHash,w.waterHash,'rainfall test changed the channel input');
   assert.ok(w.drainToChannel>d.drainToChannel);
   assert.ok(d.cover.bare>w.cover.bare&&w.cover.moss>d.cover.moss);
   assert.notDeepEqual(d.rendered,w.rendered,'no actual change of rooted organisms');
   console.log('Terrain seed',id,'same terrain + same stream under .18→.89 rain; bare/moss/grass/fern/shrub:',
      [d.cover.bare,d.cover.moss,d.cover.grass,d.cover.fern,d.cover.shrub].join('/'),'→',
      [w.cover.bare,w.cover.moss,w.cover.grass,w.cover.fern,w.cover.shrub].join('/'));
   fixture(id,2609,.24,-1,1);
 }
 console.log('Independent shapes:',a.triangles,b.triangles,'triangles; manifold terrain; coherent wet margins; detail/rain independent.');
}

