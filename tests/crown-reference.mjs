// Rebuild the independent pre-change fixture:
// node tests/crown-reference.mjs ../pristine-V17 > /tmp/hoang-v17-reference.json
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {studioForm} from '../dist/studio-form.js';
import {CROWN_STRIDE as stride} from '../dist/crown-continuity.js';
if(!process.argv[2])throw Error('Pass an unmodified V17 checkout to compare the original organs.');
const base=pathToFileURL(resolve(process.argv[2],'dist')+'/').href;
const {indexCrown}=await import(base+'crown-continuity.js');
const {studioForm:live}=await import(base+'studio-form.js');
const hash=a=>createHash('sha256').update(a).digest('hex');
const report={source:'266a7133990b8f51c0cd737fcd1e5fe56b2b2483',poses:{},trees:[]};
for(const [seed,stage]of [[2609,1],[2746,.63],[46321,.24],[0,.88]]){
 const f=live(0,seed,stage),c=indexCrown(f),n=studioForm(0,seed,stage);
 assert.equal(c.total,n.crown.length/stride);
 const targets={};
 for(const j of [488,729,1086,1367,1964,2211,2259,2401]){
   const group=c.groups[j],q=group.leaves[6]??group.leaves[0];
   targets[j]=[q.x,q.y,q.z];
 }
 if(seed===2609)report.originalGroup=c.groups.find(g=>g.start===583836).id;
 report.poses[seed]=targets;
 let maxStem=0,maxApex=0,maxPigment=0,maxFlex=0,id=0;
 const a=n.crown,old=f.data;
 for(const g of c.groups)for(const q of g.leaves){
   const j=q.base*12,i=id++*stride;
   for(let k=0;k<3;k++){
    maxStem=Math.max(maxStem,Math.abs(old[j+k]-a[i+k]));
    maxApex=Math.max(maxApex,Math.abs(old[j+60+k]-a[i+k]-a[i+4+k]));
    maxPigment=Math.max(maxPigment,Math.abs(old[j+6+k]/.76-a[i+16+k]));
   }
   maxFlex=Math.max(maxFlex,Math.abs(old[j+60+11]-a[i+3]));
 }
 // Remove V17 leaves, re-index the remaining timber, roots, soil & understory.
 const kept=new Float32Array(n.data.length),ix=new Uint32Array(n.indices.length),map=new Int32Array(f.data.length/12).fill(-1);
 let j=0,k=0;
 for(let i=0;i<old.length;i+=12)if(old[i+9]!==8){map[i/12]=j/12;kept.set(old.subarray(i,i+12),j);j+=12;}
 for(const v of f.indices)if(map[v]!==-1)ix[k++]=map[v];
 assert.equal(j,kept.length);assert.equal(k,ix.length);
 let drift=0;
 for(let i=0;i<kept.length;i++)drift=Math.max(drift,Math.abs(kept[i]-n.data[i]));
 const row={seed,stage,total:c.total,originalTriangles:f.indices.length/3,baseTriangles:ix.length/3,
   maxStem,maxApex,maxPigment,maxFlex,maxNonLeafDrift:drift,
   data:hash(kept),indices:hash(ix),lines:hash(f.lines),lo:f.lo,hi:f.hi};
 console.error(JSON.stringify(row));report.trees.push(row);
 assert.equal(hash(ix),hash(n.indices));assert.equal(hash(f.lines),hash(n.lines));
}
console.log(JSON.stringify(report,null,2));
