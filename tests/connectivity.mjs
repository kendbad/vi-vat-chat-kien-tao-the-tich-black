import assert from 'node:assert/strict';
import {form} from '../dist/form.js';
// Disjoint-set connectivity of the extracted wood shell, not just guide paths.
// This test deliberately excludes seedbed, secondary buds, tendrils and leaves.
const forest=f=>{
const b=f.info.fields[0], w=f.info.fields[1], N=w.vertices;
const P=Uint32Array.from({length:N},(_,i)=>i);
function find(i){while(P[i]!==i)i=P[i]=P[P[i]];return i}
const a=b.vertices;
for(let j=b.triangles*3;j<(b.triangles+w.triangles)*3;j+=3){
 const v=f.indices[j]-a,y=f.indices[j+1]-a,z=f.indices[j+2]-a;
 if(v<0||v>=N||y<0||y>=N||z<0||z>=N)throw Error('field index');
 P[find(v)]=find(y);P[find(z)]=find(y);
}
let all={};for(let i=0;i<N;i++){let p=find(i);all[p]=(all[p]||0)+1}
return Object.values(all).sort((a,b)=>b-a)
}
const f=form(0),shell=f.info.fields[1];
const sorted=forest(f);
console.log('Woody surface components for seed 2609 at 100%:', sorted);
assert.deepEqual(sorted,[shell.vertices]);
assert.ok(f.info.fields.every(field=>field.boundarySamples===0));
