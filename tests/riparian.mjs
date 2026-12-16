// The enlarged bank joins the original mesh, but does not alter its hydrography.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import { Mesh, STRIDE, rng, WOOD } from '../dist/core.js';
import { creek, probe } from '../dist/water.js';
import { form } from '../dist/form.js';
const digest=x=>createHash('sha256').update(Buffer.from(x.buffer,x.byteOffset,x.byteLength)).digest('hex');
const stat=x=>({length:x.length,hash:digest(x)});
const cases=[[2609,1],[711,.54],[91973,.2]];
// A cold process per fixture verifies each full scene without retaining
// other fixtures' overallocated typed-array slabs on constrained runners.
if(process.argv[2]===undefined){
 for(const [seed,stage] of cases)execFileSync(process.execPath,['--expose-gc',fileURLToPath(import.meta.url),String(seed),String(stage)],{stdio:'inherit'});
}else{
 const seed=+process.argv[2],stage=+process.argv[3];
  function reference(){
    const original=new Mesh(),water=creek(original,rng(seed),seed,stage),base=original.finish();
    return {data:stat(base.data),indices:stat(base.indices),lines:stat(base.lines),
            water:{data:stat(water.data),indices:stat(water.indices)},hydraulic:base.info.hydraulics};
  }
  const base=reference();
  // Keep only sizes and digests while producing a second, larger mesh so
  // the comparison does not retain the original mesh's temporary slabs.
  globalThis.gc?.();
  const mesh=form(7,seed,stage),detail=mesh.info.riverElder,water=base.water;
  for(const k of ['data','indices','lines'])assert.equal(digest(mesh[k].subarray(0,base[k].length)),base[k].hash,'original '+k+' altered');
  for(const k of ['data','indices'])assert.equal(digest(mesh.water[k].subarray(0,water[k].length)),water[k].hash,'original fluid '+k+' altered');
  assert.deepEqual(mesh.info.hydraulics,base.hydraulic);
  assert.strictEqual(detail.original.vertices,base.data.length/STRIDE);
  assert.ok(mesh.data.every(Number.isFinite));
  assert.ok(mesh.indices.every(i=>i<mesh.data.length/STRIDE));
  assert.ok(detail.scale>=.94,'ancient tree miniaturized');
  const hab=detail.habitat;
  assert.ok(hab.counts.rosettes>=3&&hab.counts.grass>=15&&hab.counts.stones>=5,'distinct bank habitat was not generated');
  assert.ok(hab.triangles<=hab.budget&&hab.bounds.d[0]>.22&&hab.bounds.z[1]-hab.bounds.z[0]<4,'habitat scattered beyond its shelf');
  assert.ok(detail.tree.fields.every(f=>f.boundarySamples===0),'wood field cut');
  const allTriangles=(mesh.indices.length+mesh.water.indices.length)/3;
  const geomTotal=allTriangles-mesh.info.headwater.opaqueAdded-(mesh.water.indices.length-water.indices.length)/3;
  assert.ok(geomTotal<530000,'total stream geometry exceeds review budget');
  assert.strictEqual(detail.tree.leaves,78*5*4*7,'hydraulic slider changed the established crown');
  const j0=base.indices.length,j1=j0+detail.shelf.triangles*3,seam=new Set();
  for(let i=j0;i<j1;i++){
    const k=mesh.indices[i];
    if(k<detail.original.vertices){assert.equal(k%mesh.info.hydraulics.terrainCols,0,'bank shares a vertex other than original left rim');seam.add(k);}
  }
  assert.ok(seam.size>125,'expanded shoulder does not share the actual left bank');
  const bend=detail.original.vertices+detail.shelf.vertices,first=bend*STRIDE,last=(bend+detail.tree.vertices)*STRIDE;
  let belowWet=0;
  for(let i=first;i<last;i+=STRIDE){
    if(mesh.data[i+9]!==WOOD||mesh.data[i+1]>2.45)continue;
    const q=probe(mesh.data[i],mesh.data[i+2],seed,stage);
    if(q.wet&&mesh.data[i+1]<q.water+.04)belowWet++;
  }
  assert.equal(belowWet,0,'roots obstruct the original wet channel');
  console.log('Riparian scene',seed,stage,'unchanged original mesh & water,',seam.size,'shared rim vertices,',geomTotal,'total triangles; habitat',JSON.stringify(hab.counts));
}
