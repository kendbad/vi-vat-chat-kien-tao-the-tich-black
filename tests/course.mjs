import assert from 'node:assert/strict';
import {headwater} from '../dist/headwater-shape.js';
import {sectionTransport,veinMask} from '../dist/headwater-course.js';
import {Z_MIN,section,crossPoint} from '../dist/water.js';

const U=Array.from({length:65},(_,i)=>i/32-1);
const cases=[[2609,1],[711,.54],[91973,.2],[1,1],[5356,.67],[999993,.3]];
const wet=(arc,d)=>U.map(u=>arc.at(u,d));
for(const [seed,stage] of cases){
 const make=shoulder=>headwater(seed,stage,Z_MIN,section,crossPoint,{shoulder});
 const clean=make(0),outcrop=make(1),half=make(.5);
 let shifted=0,cuts=0,pocket=0;
 const Q=.32+.98*stage;
 for(let j=0;j<=208;j++){
   const d=j/24,A=wet(clean,d),B=wet(outcrop,d),H=wet(half,d);
   if(d<=4.36||d>=6.99){assert.deepEqual(A,B,'influence escaped geologic interval');pocket++;}
   for(let i=1;i<B.length;i++){
     assert.ok(B[i].x>B[i-1].x&&B[i].depth>=0,'wet cross-section folded');
     assert.ok(Math.abs(Math.max(0,B[i].water-B[i].y)-B[i].depth)<1e-9,'optical depth disconnected from bed');
   }
   if(d>=5.27&&d<=5.91){
     const a=sectionTransport(A),b=sectionTransport(B),h=sectionTransport(H);
     assert.ok(a.area>h.area&&h.area>b.area&&b.area>.43*a.area,'outcrop fails to constrain water or blocks the stream');
     assert.ok(b.center>h.center&&h.center>a.center,'transport not moved by wet rock margin');
     shifted=Math.max(shifted,b.center-a.center);cuts=Math.max(cuts,1-b.area/a.area);
     let integrated=0;
     for(let i=1;i<B.length;i++){
       const f=(j)=>Q*B[j].depth*b.weights[j]/b.conductance;
       integrated+=(f(i-1)+f(i))*.5*(B[i].x-B[i-1].x);
     }
     assert.ok(Math.abs(integrated-Q)<1e-10,'weighted approximation lost discharge');
     assert.ok(outcrop.at(-1.43,d).y>clean.at(-1.43,d).y+.24,'missing coupled dry shoulder');
   }
 }
 assert.ok(shifted>.20&&cuts>.12);
 assert.ok(pocket>=110);
 let visible=0;for(let i=0;i<160;i++){
  const d=4.90+i*.01;
  for(let j=0;j<30;j++)visible+=veinMask(-1.78+j*.02,d,seed)>.24;
 }
 assert.ok(visible>40,'no plausible exposed run of mineral in the shoulder');
 assert.equal(veinMask(-.6,5.62,seed),0);
 console.log('Course',seed,stage,'apron narrowed area',Math.round(100*cuts)+'%, transport offset',shifted.toFixed(3)+'m; protected routes exact');
}

