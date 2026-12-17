import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {SUOI_NGAN_V2,studioForm} from '../dist/studio-form.js';
import {PRESET_NAMES,waterView,wetness} from '../dist/suoi-ngan-v2-water.js';
const fixtures=JSON.parse(readFileSync(new URL('./original-suoi-reference.json', import.meta.url),'utf8'));
const digest=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const source=name=>readFileSync(new URL('../dist/'+name,import.meta.url));
function blob(bytes){
 return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
}
assert.equal(SUOI_NGAN_V2,'91d4fff5ba3feedb179d362581be9d98a7ff1963');
assert.equal(blob(source('suoi-ngan-v2-water.js')),'231df39d4430952d1472dec1b8ca5ca375b0ddc0');
assert.equal(blob(source('suoi-ngan-v2-shaders.js')),'86ef2ac087b92f790bd0ca48d31df7c89fe0d0a6');
assert.equal(blob(Buffer.from(source('suoi-ngan-v2-gpu.js').toString().replace('./suoi-ngan-v2-shaders.js','./water-shaders.js'))),
             '59dd744e5d3899398a61bd110022fcd2f31a668b');
for(const a of fixtures){
 const [seed,stage]=a.case,f=studioForm(7,seed,stage);
 assert.equal(f.info.originalSuoi,SUOI_NGAN_V2);
 assert.ok(!f.info.lamNang&&!f.info.headwater,'the live V2 stream must not run archived headwater organisms');
 const actual={case:a.case,data:digest(f.data),indices:digest(f.indices),lines:digest(f.lines),lo:f.lo,hi:f.hi,triangles:f.indices.length/3,
  water:{data:digest(f.water.data),indices:digest(f.water.indices),triangles:f.water.indices.length/3,
         poses:PRESET_NAMES.map((_,i)=>waterView(seed,stage,i)),labels:PRESET_NAMES,hydraulics:f.info.hydraulics,
         wet:[.5,0,-.75].map(y=>wetness([-.4,y,5.1],seed,stage))}};
 assert.deepEqual(actual,a);
 console.log('Published V2 buffer/poses exact:',seed,stage,actual.triangles+actual.water.triangles,'total triangles');
}
