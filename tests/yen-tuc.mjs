import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {studioForm,studioSpecimens} from '../dist/studio-form.js';
import {YEN_CELLS,profileDecoding,YEN_PRESETS,yenView,yenFlow} from '../dist/yen-tuc.js';

const digest=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
function stageTo(dt,seconds,flow,source){
  flow.advance(0,source);
  const n=Math.round(seconds/dt);
  for(let i=1;i<=n;i++)flow.advance(i*seconds/n+1e-8,source);
}
assert.equal(studioSpecimens[8][1],'Yên Tức');
assert.equal(YEN_PRESETS.length,4);
assert.notDeepEqual(yenView(0,.45),yenView(0,1.4));
for(let i=0;i<3;i++)assert.notDeepEqual(yenView(i),yenView(i+1));
for(const [seed,stage] of [[2609,1],[2609,.2],[0,.63],[711,.43],[99990,.82]]){
 const first=studioForm(8,seed,stage),again=studioForm(8,seed,1),state=yenFlow(first.yen);
 const band=first.yen.profile.map(profileDecoding),initial=state.ledger();
 assert.equal(first.water,undefined);
 assert.ok(first.info.fields[0].boundarySamples===0,'clipped study volume');
 assert.equal(first.yen.profile.length,YEN_CELLS);
 assert.ok(band[15][2]<band[6][2]*.61&&band[15][2]<band[24][2]*.72,'waist not longitudinally distinct');
 assert.ok(first.indices.length/3<75000,'too many solids in a local exhibit');
 for(const [a,b] of [[first.data,again.data],[first.indices,again.indices],[first.lines,again.lines]])assert.equal(digest(a),digest(b),'Changing the source must not swap or recolor the stone.');
 assert.ok(first.data.every(Number.isFinite)&&first.indices.every(i=>i<first.data.length/12));
 assert.ok(initial.reserve<initial.stock&&initial.moving>8&&initial.retained>1&&initial.returned>1);
 assert.ok(Math.abs(initial.residual)<1e-9);
 for(let i=0;i<30;i++)state.step(false);
 const one=state.ledger();
 assert.ok(one.head<initial.head*.04&&one.tail>initial.tail*.70,'when cut, upstream should drain well before downstream');
 assert.equal(one.reserve,initial.reserve);assert.equal(one.released,initial.released);
 assert.ok(one.returned>initial.returned&&one.retained>initial.retained);
 assert.ok(Math.abs(one.residual)<1e-9);
 for(let i=0;i<240;i++)state.step(false);
 const drained=state.ledger();
 assert.ok(drained.moving<.001&&drained.retained>=one.retained,'the wave drains, the rock memory stays');
 for(let i=0;i<21;i++)state.step(true);
 const refill=state.ledger();
 assert.ok(refill.head>initial.head*.5&&refill.tail<.001&&refill.reserve<drained.reserve,'reopening must propagate downstream rather than fill everything');
 console.log('Yên Tức',seed,stage,first.indices.length/3,'tris; throat',band[15][2].toFixed(3),
  'start/toe after 1s',one.head.toFixed(5),one.tail.toFixed(3),'ledger residual',refill.residual);
}
const cfg=studioForm(8,2609,1).yen,a=yenFlow(cfg),b=yenFlow(cfg);
stageTo(1/30,2.5,a,false);stageTo(1/60,2.5,b,false);
assert.deepEqual(a.ledger(),b.ledger(),'fixed-time transport must not depend on display FPS');
