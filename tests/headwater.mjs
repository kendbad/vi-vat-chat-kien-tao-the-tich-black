import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {form} from '../dist/form.js';
import {PRESET_NAMES,waterView,wetness,Z_MIN,probe} from '../dist/water.js';
import {headwater} from '../dist/headwater-shape.js';
import {section,crossPoint} from '../dist/water.js';
const cases=[[2609,1],[711,.54],[91973,.2]];
if(process.argv[2]===undefined){
  assert.deepEqual(PRESET_NAMES,['Toàn lòng khe','Lướt ngấn nước','Dưới mặt nước','Ghềnh đá','Thượng nguồn']);
  for(const [s,q] of cases)execFileSync(process.execPath,[fileURLToPath(import.meta.url),String(s),String(q)],{stdio:'inherit'});
}else{
 const seed=+process.argv[2],stage=+process.argv[3],f=form(7,seed,stage),q=f.info.headwater;
 const {before,bed,walls,x0,z0}=q,dry=new Set(),wet=new Set(),skirt=new Set(),wold=q.before.waterTriangles*3,wverts=before.waterVertices;
 assert.ok(f.data.every(Number.isFinite)&&f.indices.every(x=>x<f.data.length/12));
 assert.ok(f.water.data.every(Number.isFinite)&&f.water.indices.every(x=>x<f.water.data.length/7));
 assert.ok((f.indices.length+f.water.indices.length)/3<=620000,'joined headwater budget');
 assert.equal(walls.field.boundarySamples,0,'cliff hits volume boundary');
 assert.ok(q.bichTam>=2&&q.veins>0,'bank type signature missing');
 const lp=q.life.lamNang;assert.ok(lp&&lp.vents>=2&&lp.contacts>=3,'aquatic tissue missing or detached');
 assert.ok(lp.height<.65&&lp.clearance>.104&&lp.maxGap<.084,'aquatic crown breaks water or lifts off wet bed');
 assert.ok(lp.anchor[2]<Z_MIN-2.45&&lp.depth>=.79&&q.life.triangles<=17000,'aquatic canopy left its target new pool');
 for(let j=before.triangles*3;j<(before.triangles+bed.triangles)*3;j++){
  const i=f.indices[j];if(i<bed.seam)dry.add(i);
  else if(i<before.vertices){
    const layer=i-(f.info.hydraulics.gridRows*bed.seam+1);
    assert.ok(layer>=1&&layer<(bed.seam*4)&&layer%4!==0,'tied to non-inlet terrain');skirt.add(i);
  }
 }
 for(let j=wold;j<f.water.indices.length;j++){
  const i=f.water.indices[j];if(i<wverts){assert.ok(i<bed.waterSeam,'tied to non-inlet water');wet.add(i)}
 }
 assert.equal(dry.size,bed.seam);assert.equal(wet.size,bed.waterSeam);assert.equal(skirt.size,bed.skirtSeam);
 const arc=headwater(seed,stage,Z_MIN,section,crossPoint);
 for(const u of [-.99,-.61,0,.61,.99]){
  const p=arc.at(u,0),a=crossPoint(Z_MIN,u,section(Z_MIN,seed,stage));
  assert.ok(Math.abs(p.x-a.x)<1e-6&&Math.abs(p.water-a.water)<1e-6&&Math.abs(p.y-a.y)<1e-6,'inlet gap');
 }
 for(let j=0;j<bed.newWaterRows;j++){
  let row=0;
  for(let k=0;k<bed.waterSeam;k++){
   const p=(wverts+j*bed.waterSeam+k)*7,d=f.water.data;
   const [x,y,z,depth]=d.subarray(p,p+4);
   const t=(before.vertices+j*bed.seam+f.info.hydraulics.bottomOffset+k)*12;
   if(depth>1e-4)assert.ok(Math.abs(y-f.data[t+1]-depth)<1e-5,'new water/bed interpolants disagree');
   assert.ok(Math.abs(x-f.data[t])<1e-5&&Math.abs(z-f.data[t+2])<1e-5,'new water/bed vertex mismatch');
   assert.ok(y>=row||k>0);row=y;
  }
 }
 const pos=probe(x0+.52,z0-3.35,seed,stage);
 assert.ok(pos.wet&&pos.depth>.72&&wetness([pos.x,pos.water-.28,pos.z],seed,stage)>.5,'added feeder not truly submersible');
 assert.ok(wetness(waterView(seed,stage,4).eye,seed,stage)<.5,'headwater viewpoint submerged');
 console.log('Headwater',seed,stage,'shared',dry.size,wet.size,'inlet vertices plus',skirt.size,'outer/underneath ties; old channel continues,',lp.contacts,'wet rock contacts,',lp.clearance.toFixed(3),'m crown clearance.');
}
