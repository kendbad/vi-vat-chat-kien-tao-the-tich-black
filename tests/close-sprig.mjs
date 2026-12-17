// Geometry checks are against a fixed pre-change V17 reference, not a camera.
// To reconstruct the reference and compare every old leaf, see crown-reference.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {studioForm} from '../dist/studio-form.js';
import {CROWN_STRIDE as stride} from '../dist/crown-continuity.js';
import {closeEntry,CLOSE_EYE} from '../dist/close-sprig.js';

const hash=a=>createHash('sha256').update(a).digest('hex');
const ref=JSON.parse(readFileSync(new URL('hoang-v17-reference.json',import.meta.url)));
const close='?la-gan=1&goc=canh';
assert.deepEqual(closeEntry(close,0,2609,1).eye,CLOSE_EYE);
for(const args of [['',0,2609,1],[close,0,2746,1],[close,0,2609,.45],[close,6,2609,1]])
 assert.equal(closeEntry(...args),null);
assert.equal(stride,21);

import {bakeCrown,PACK,VERTICES} from '../dist/crown-surface.js';

// Inspect the actual packed GPU records, not a parallel "ideal" model.
// Axes D, B, N span the local organ; the wind deforms D only, affinely.
// The least two determinants below bound every gust between its extremes.
let leaves=0,smallestJacobian=Infinity,maxSocketGap=0,minWingWidth=Infinity;
for(const row of ref.trees){
 const f=studioForm(0,row.seed,row.stage),a=f.crown;
 assert.equal(a.length,row.total*stride);assert.ok(a.every(Number.isFinite));
 assert.equal(f.info.crownCount,row.total);assert.equal(f.info.leaflets+f.info.vineLeaflets,row.total);
 assert.equal(hash(f.data),row.data,'unchanged nonleaf data');assert.equal(hash(f.indices),row.indices);
 assert.equal(hash(f.lines),row.lines);
 assert.ok(f.lo.every((v,k)=>Math.abs(v-row.lo[k])<2e-6));
 assert.ok(f.hi.every((v,k)=>Math.abs(v-row.hi[k])<2e-6));
 for(let i=9;i<f.data.length;i+=12)assert.notEqual(f.data[i],8,'no duplicate leaf skins');
 const {vertices:V,indices:I,count}=bakeCrown(a),A=new Float32Array(V.buffer),M=new Int16Array(V.buffer);
 assert.equal(V.length,count*VERTICES*PACK);assert.equal(count,row.total);
 assert.equal(I.length,count*30);
 const points=new Set(),colors=new Set();
 for(let i=0,id=0;i<a.length;i+=stride,id++){
  leaves++;
  const width=Math.hypot(a[i+8],a[i+9],a[i+10]),height=Math.hypot(a[i+12],a[i+13],a[i+14]),
   L=Math.hypot(a[i+4],a[i+5],a[i+6]),p=a[i+7],K=a[i+11],T=a[i+15],W=a[i+19],r=a[i+20];
  assert.ok(p>.15&&p<.233&&K>.44&&K<1.64&&W>=0&&W<=1&&r>.002&&r<=.0601);
  points.add(K+':'+T);colors.add(a[i+16]+':'+a[i+17]);
  const u=a[i+9]*a[i+14]-a[i+10]*a[i+13],v=a[i+10]*a[i+12]-a[i+8]*a[i+14],w=a[i+8]*a[i+13]-a[i+9]*a[i+12];
  const j=(Math.abs(u*a[i+4]+v*a[i+5]+w*a[i+6])-Math.abs(.69*u-.12*v+.28*w)*1.44*a[i+3])/(L*width*height);
  smallestJacobian=Math.min(j,smallestJacobian);assert.ok(j>.66);
  const offset=id*VERTICES*PACK,jump=PACK/4;
  for(let m=0;m<30;m++)assert.equal(I[id*30+m],I[m]+id*VERTICES);
  for(let q=0;q<VERTICES;q++){
    const o=offset+q*PACK;
    for(let k=0;k<4;k++)assert.ok(Number.isFinite(A[o/4+k]));
    assert.ok(Math.abs(Math.hypot(M[o/2+8],M[o/2+9],M[o/2+10])-32767)<1);
    assert.equal(M[o/2+12],M[offset/2+12]);assert.equal(M[o/2+13],M[offset/2+13]);
    assert.ok(Math.abs(V[o+28]*2/255-a[i+16])<.004);
    assert.ok(Math.abs(V[o+29]/255-a[i+17])<.002);
    assert.ok(Math.abs(V[o+30]/255-a[i+18])<.002);
    assert.equal(V[o+34],q<4?1:0);
  }
  // The lamina base must be strictly inside the tapered petiole, including
  // displacement in wind (4th component). The two midpoints make its axis.
  const ratio=p/(p+.024),base=offset/4;
  assert.ok(ratio>0&&ratio<1);
  for(let k=0;k<4;k++){
   const o=base+k;
   const start=(A[o]+A[o+jump])/2,end=(A[o+2*jump]+A[o+3*jump])/2;
   assert.ok(Math.abs(start-(k===3?0:a[i+k]))<1e-6);
   assert.ok(Math.abs(A[o+6*jump]-(k===3?a[i+3]:a[i+k]+a[i+4+k]))<1e-6);
   const gap=Math.abs(A[o+4*jump]-((1-ratio)*start+ratio*end));
   maxSocketGap=Math.max(maxSocketGap,gap);
   assert.ok(gap<1e-6);
  }
  // Raised central ridge, positive transverse width at both quarters.
  let lift=0;
  for(let k=0;k<3;k++){
    lift+=(A[base+k+5*jump]-.5*(A[base+k+4*jump]+A[base+k+6*jump]))*a[i+12+k];
  }
  assert.ok(lift>.080*height**2);
  for(const q of [7,8]){
    let delta=0;
    for(let k=0;k<3;k++)delta+=(A[base+k+q*jump]-A[base+k+(q+2)*jump])*a[i+8+k];
    minWingWidth=Math.min(minWingWidth,delta/width**2);
    assert.ok(delta>1.56*width**2);
  }
 }
 assert.ok(points.size>row.total*.97&&colors.size>row.total*.70,'retain independent growth and pigment');
 const tri=f.indices.length/3+I.length/3;assert.ok(tri<row.originalTriangles);
 console.log({seed:row.seed,stage:row.stage,leaves:row.total,main:f.info.leaflets,vines:f.info.vineLeaflets,tri,old:row.originalTriangles,distinctBends:points.size,colors:colors.size});
}
console.log({leaves,smallestJacobian,maxSocketGap,minWingWidth});
