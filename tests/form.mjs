import {form,specimens} from '../dist/form.js';
import {bakeCrown,VERTICES} from '../dist/crown-surface.js';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
// Each full specimen uses a fresh process so TypedArray slabs are reclaimed
// before creating another similarly large mesh. Same inputs and assertions.
if(process.argv[2]===undefined){
 assert.throws(()=>form(2),RangeError);
 for(const [id,specimen] of specimens.entries())if(specimen)execFileSync(process.execPath,[fileURLToPath(import.meta.url),String(id)],{stdio:'inherit'});
}else{
 const id=+process.argv[2];
 const f=form(id),v=f.data.length/12;
 const crown=f.crown?bakeCrown(f.crown):null;
 const extra=crown?crown.count*VERTICES:0;
 if(crown)assert.ok(crown.indices.every(x=>x<extra));
 assert.ok(f.data.every(Number.isFinite)&&f.lines.every(Number.isFinite));
 assert.ok(f.indices.every(x=>x<v));
 assert.ok(f.data.length%12===0 && f.indices.length%3===0 && f.lines.length%8===0);
 console.log(id,specimens[id][1],{vertices:v+extra,triangles:(f.indices.length+(crown?.indices.length??0))/3,ms:Math.round(f.info.genMs),bounds:[f.lo,f.hi].map(p=>p.map(x=>+x.toFixed(2))),boundaries:f.info.fields?.map(x=>x.boundarySamples),bytes:f.data.byteLength+f.indices.byteLength+f.lines.byteLength+(crown?crown.vertices.byteLength+crown.indices.byteLength:0)});
}
