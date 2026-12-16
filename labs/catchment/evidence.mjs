// Re-run with: node evidence.mjs > evidence.json. Timings are observations, not thresholds.
import { performance } from 'node:perf_hooks';
import { createWorld, restoreWorld } from './matter.mjs';
function profile(value) {
  const s=value.inspect();
  const bank=({height,gate,flow,depth,moisture,sediment,biomass,crystal,qi,generation,branches})=>
    ({height,gate,flow,depth,moisture,sediment,biomass,crystal,qi,generation,
      wetNodes:branches.filter(b=>b.wet).length,connections:branches.map(b=>b.from)});
  return {tick:s.tick,west:bank(s.west),east:bank(s.east),counters:s.counters,
    totals:s.totals,drift:s.drift,edits:s.edits,snapshotBytes:Buffer.byteLength(value.save())};
}
function measure(reps,fn) {
  let sum=0;
  const run=()=>{
    const t=performance.now();
    for(let i=0;i<reps;i++) sum+=fn(i)||0;
    return (performance.now()-t)*1000/reps;
  };
  for(let i=0;i<8;i++) run();
  const a=Array.from({length:64},run).sort((a,b)=>a-b);
  if(!Number.isFinite(sum)) throw Error('invalid result');
  return {operationsPerBatch:reps,medianUs:a[31],p95Us:a[60]};
}
const control=createWorld(1209);
control.tick(24);
const before=profile(control),changed=restoreWorld(control.save());
changed.divert();
const excavated=profile(changed);
control.tick(24); changed.tick(24);
const untreated=profile(control), treated=profile(changed);
changed.prune();
const pruned=profile(changed);
changed.tick(288);
const recovered=profile(changed);
const save=changed.save();
const resumed=restoreWorld(save);
for(let i=0;i<3;i++){changed.tick(4096);resumed.tick(2000);resumed.tick(2096);}
const stable=changed.save()===resumed.save();
const trial=createWorld();
const costs={
  unit:'microseconds per operation; desktop Node, 8 warm-up + 64 timed batches; NOT device FPS',
  genesis:measure(20,i=>createWorld(i).cell(.5,.5).total),
  step:measure(120,()=>trial.tick(1)),
  collision:measure(1024,i=>trial.surface(i%7+.25,(i*3)%7+.25)),
  splitMerge:measure(1024,i=>{const x=i%7;trial.refine(x,0);trial.refine(x,0,false);}),
  save:measure(16,()=>trial.save().length),
  restore:measure(16,()=>restoreWorld(save).cell(.5,.5).total)
};
console.log(JSON.stringify({runtime:[process.version,process.platform,process.arch],seed:1209,
  before,excavated,untreated,treated,pruned,recovered,
  continued:{hours:12288,sameSave:stable,final:profile(changed)},costs},null,2));
