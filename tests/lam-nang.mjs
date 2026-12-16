import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {form,specimens} from '../dist/form.js';
const cases=[[2609,.2],[2609,1],[711,.54],[91973,.2],[70023,1]];
if(process.argv[2]===undefined){
 assert.deepEqual(specimens[2].slice(0,2),['Sinh cơ','Lam Nang']);
 for(const [seed,level] of cases)execFileSync(process.execPath,[fileURLToPath(import.meta.url),seed+'',level+''],{stdio:'inherit'});
}else{
 const seed=+process.argv[2],level=+process.argv[3],f=form(2,seed,level),a=f.info.lamNang;
 assert.ok(a.organs>=3&&a.vents.length>=1&&a.vents.every(v=>v.open)&&a.contact.length>=3);
 assert.equal(f.info.fields[1].boundarySamples,0);
 assert.ok(f.data.every(Number.isFinite)&&f.indices.every(i=>i<f.data.length/12));
 const E=new Map(),N=a.vertices,O=a.firstVertex,P=Int32Array.from({length:N},(_,i)=>i);
 const find=v=>{while(v!==P[v])v=P[v];return v};
 let wrong=0;
 for(let i=0;i<f.indices.length;i+=3){
   const [a,b,c]=[f.indices[i]-O,f.indices[i+1]-O,f.indices[i+2]-O];
   if(a<0||a>=N)continue;
   if(b<0||c<0||b>=N||c>=N)wrong++;
   for(const [a0,b0] of [[a,b],[b,c],[c,a]]){
     const key=Math.min(a0,b0)*N+Math.max(a0,b0);E.set(key,(E.get(key)||0)+1);
     const x=find(a0),y=find(b0);if(x!==y)P[y]=x;
   }
 }
 assert.equal(wrong,0);
 assert.equal(new Set(P.map(find)).size,1,'disconnected tissue');
 assert.ok([...E.values()].every(n=>n===2),'nonmanifold rim');
 assert.ok(a.triangles<35000&&f.indices.length/3<105000);
 console.log('Lam Nang',seed,level,'one sealed tissue surface around open water vents,',a.organs,'organs,',a.triangles,'tris');
}
