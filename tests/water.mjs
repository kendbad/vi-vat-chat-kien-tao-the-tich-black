import assert from 'node:assert/strict';
import {form} from '../dist/form.js';
import {Mesh,rng} from '../dist/core.js';
import {creek,probe,section,crossPoint,wetness,waterView,flowMeter,Z_MIN,Z_MAX} from '../dist/water.js';
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b);
for(const seed of [2609,2746,70023])for(const stage of [.2,.68,1]){
  const qs=[];
  for(let z=Z_MIN;z<Z_MAX;z+=(Z_MAX-Z_MIN)/413){
    const p=section(z,seed,stage),{area,discharge,speed}=flowMeter(z,seed,stage);
    assert.ok(Number.isFinite(area)&&area>0&&speed>0&&discharge>0);
    close(area*speed,discharge);qs.push(discharge);
    for(const side of [-1,1]){
      const q=crossPoint(z,side,p);
      close(q.y,p.water);
      close(probe(q.x,z,seed,stage).depth,0);
      const wet=crossPoint(z,.91*side,p),dry=crossPoint(z,1.09*side,p);
      assert.ok(wet.y<q.y&&dry.y>q.y,'both banks meet water');
    }
  }
  assert.ok(qs.every(q=>q===qs[0]));
  const gh=flowMeter(-7.75,seed,stage),pool=flowMeter(3.4,seed,stage);
  assert.ok(gh.speed>pool.speed*5 && pool.area>gh.area*5);
  assert.ok(section(-5.28,seed,stage).water-section(-4.81,seed,stage).water>1.31);
  for(let k=0;k<4;k++){
    const {eye}=waterView(seed,stage,k);
    assert.equal(wetness(eye,seed,stage)>.5,k===2,'water preset classification');
  }
}
const onlyWater=stage=>{const m=new Mesh(),water=creek(m,rng(2609),2609,stage);return {water,info:m.info};};
const f=form(7), f2=onlyWater(1), other=onlyWater(.65);
const data=f.water.data.subarray(0,f2.water.data.length),indices=f.water.indices.subarray(0,f2.water.indices.length),N=data.length/7;
const {gridRows,gridCols,bottomOffset,terrainCols}=f.info.hydraulics;
assert.equal(N,gridRows*gridCols);
assert.equal(indices.length,(gridRows-1)*(gridCols-1)*6);
assert.ok(data.every(Number.isFinite)&&indices.every(i=>i<N));
for(let i=0;i<data.length;i+=7){
  const [x,y,z,d,v,u]=data.subarray(i,i+7),p=probe(x,z);
  const k=i/7,j=Math.floor(k/gridCols),col=k%gridCols,wi=(j*terrainCols+col+bottomOffset)*12;
  close(f.data[wi],x);close(f.data[wi+2],z);close(y-f.data[wi+1],d,.00001);
  close(p.depth,d,.00001);close(y,p.water,.000005);assert.ok(v>0&&u>=-1&&u<=1);
}
assert.deepEqual({data,indices},f2.water);
assert.ok(other.info.hydraulics.volumeApprox<f.info.hydraulics.volumeApprox);
console.log('9 seed/stage pairs × 413 sections; Q consistency, banks, pool, cascade and presets: PASS');
console.log('Water topology, repeated seed, depth/bed consistency and lower-stage volume: PASS');
