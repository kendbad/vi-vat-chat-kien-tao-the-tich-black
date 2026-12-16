import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createWorld, restoreWorld } from './matter.mjs';

const balanced = { mineral:0, water:0, organic:0, qi:0, energy:0 };
const copy = world => restoreWorld(world.save());
function fork(seed=1209) {
  const control=createWorld(seed);
  control.tick(24);
  const changed=copy(control);
  const amount=changed.divert();
  control.tick(24); changed.tick(24);
  return {control,changed,amount};
}
test('absolute step clock; identical seeds, unequal call schedules, no observational effects',()=>{
  const a=createWorld(), b=createWorld(1209);
  a.tick(336);
  for (let t=0;t<336;t++) {
    b.tick(); b.inspect(); b.field(4.25,1,1.25);
  }
  assert.equal(a.save(),b.save());
  const c=createWorld(1210);
  c.tick(336);
  assert.notEqual(a.inspect().totals.mineral,c.inspect().totals.mineral);
  const data=b.inspect();
  data.east.branches[0].x=1e8; data.history.splice(0); data.totals.qi=0;
  assert.equal(b.save(),a.save());
});
test('excavation changes density and collision immediately, with no hidden solids',()=>{
  const w=createWorld(), from=[4.25,1.25], to=[2.75,1.25];
  const hi=w.surface(...from), lo=w.surface(...to);
  assert.equal(w.field(from[0],hi-.25,from[1]).phase,'soil');
  assert.equal(w.field(to[0],lo+.25,to[1]).phase,'air');
  w.transfer(from,to,16);
  assert.equal(w.field(from[0],hi-.25,from[1]).phase,'air');
  assert.equal(w.field(to[0],lo+.25,to[1]).phase,'soil');
  assert.equal(w.surface(...from),hi-.5);
  assert.equal(w.surface(...to),lo+.5);
  assert.deepEqual(w.inspect().drift,balanced);
});
test('adaptive split and collapse preserve nonuniform edits and subsequent flow',()=>{
  const a=createWorld(), b=createWorld();
  const from=[4.25,1.25], to=[4.75,1.75];
  a.refine(...from);
  assert.equal(a.cell(...from).fine,true);
  for(const w of [a,b]) w.transfer(from,to,11);
  const p=copy(a);
  p.refine(...from,false);
  assert.equal(p.cell(...from).fine,false);
  for(let k=0;k<16;k++) {
    const z=1+(k+.5)/16;
    for(let i=0;i<16;i++) {
      const x=4+(i+.5)/16;
      assert.equal(p.surface(x,z),a.surface(x,z));
      assert.equal(p.surface(x,z),b.surface(x,z));
    }
  }
  for(const w of [a,b,p]) { w.tick(24); w.divert(); w.tick(72); }
  assert.deepEqual(a.inspect(),b.inspect());
  assert.deepEqual(p.inspect(),b.inspect());
  assert.deepEqual(a.inspect().drift,balanced);
});
test('same seeded checkpoint, only intervention is a mass transfer over the divide',()=>{
  const {control,changed,amount}=fork();
  const c=control.inspect(), d=changed.inspect();
  assert.equal(amount,217);
  assert.deepEqual([c.west.flow,c.east.flow,d.west.flow,d.east.flow],[5,0,0,5]);
  assert.deepEqual([c.east.sediment,c.east.moisture,c.east.biomass],[0,3,5]);
  assert.deepEqual([d.east.sediment,d.east.moisture,d.east.biomass],[16,12,6]);
  assert.ok(d.east.height>c.east.height);
  assert.equal(changed.surface(5.5,3.5),d.east.height);
  assert.equal(changed.field(5.5,d.east.height+.01,3.5).phase,'water');
  assert.equal(d.edits.length,1);
  assert.deepEqual(c.totals,d.totals);
});
test('control morphology differs on wet vs dry side across seed sweep, not just total size',()=>{
  for(const seed of [0,1,35,1209,0xffffffff,...Array.from({length:64},(_,i)=>100+i)]) {
    const {control,changed}=fork(seed);
    const c=control.inspect(), d=changed.inspect();
    assert.ok(c.west.flow>0 && c.east.flow===0 && d.west.flow===0 && d.east.flow>0);
    assert.ok(d.east.sediment>c.east.sediment && d.east.moisture>c.east.moisture);
    assert.ok(d.east.branches.some(x=>x.wet));
    assert.ok(c.east.branches.every(x=>!x.wet));
    assert.notDeepEqual(d.east.branches.map(b=>[b.from,b.y]),c.east.branches.map(b=>[b.from,b.y]));
    assert.deepEqual(d.drift,balanced);
  }
});
test('integrated mineral, air, water, tissue, bound qi and energy ledgers close each hour',()=>{
  const w=createWorld();
  for(let t=0;t<336;t++){
    if(t===24) w.divert();
    if(t===48) w.prune();
    w.tick();
    const d=w.inspect(), k=d.counters;
    let suspended=0;
    for(let x=0;x<7;x++) for(let z=0;z<7;z++) suspended+=w.cell(x,z).load;
    assert.equal(k.erosion,k.deposition+suspended);
    assert.equal(k.evaporation,k.condensation+d.vapour);
    assert.equal(k.condensation,k.rain+d.cloud);
    assert.equal(k.sunIn,k.heatOut+d.vapour+k.crystal/2+k.uptake-k.decay);
    assert.deepEqual(d.drift,balanced);
  }
  const d=w.inspect(),k=d.counters;
  for(const name of Object.keys(k)) assert.ok(k[name]>0,name);
  assert.ok(d.history.some(e=>e.kind==='rain'&&e.infiltrated===1));
  const crust=w.field(5.5,0,3.5);
  assert.equal(crust.crust-crust.rock,d.east.crystal/256);
  assert.equal(w.field(5.5,(crust.crust+crust.rock)/2,3.5).phase,'crystal');
});
test('a detached tip remains as litter, changes subsequent growth and returns humus and qi',()=>{
  const {changed:w}=fork(), control=copy(w), before=w.inspect().east;
  const removed=w.prune();
  const cut=w.inspect().east;
  assert.equal(cut.biomass,before.biomass-1);
  assert.equal(cut.litter,before.litter+1);
  assert.equal(cut.qi,before.qi);
  w.tick(3);
  const after=w.inspect().east;
  assert.equal(after.litter,before.litter);
  assert.equal(after.humus,before.humus+1);
  assert.equal(after.qi,before.qi+1);
  w.tick(15); control.tick(18);
  assert.ok(w.inspect().east.branches.every(b=>b.id!==removed));
  const next=w.inspect().east.branches.find(b=>b.id===removed+1);
  assert.notEqual(next.from,control.inspect().east.branches.find(b=>b.id===next.id).from);
  w.tick(144);
  assert.ok(w.inspect().east.generation>before.generation);
  assert.deepEqual(w.inspect().drift,balanced);
});
test('save/resume preserves history, changes, phenotypes and bounded telemetry over 12288 h',()=>{
  const {changed:w}=fork();
  w.prune();
  const saved=w.save(), p=restoreWorld(saved);
  assert.equal(saved,p.save());
  for(let i=0;i<3;i++) {
    w.tick(4096); p.tick(2000); p.tick(2096);
    assert.equal(p.save(),w.save());
    assert.deepEqual(p.inspect().drift,balanced);
    assert.ok(p.save().length<16384);
    assert.ok(p.inspect().history.length<=32);
    assert.deepEqual(p.inspect().edits.map(v=>v.kind),['divert','prune']);
  }
});
test('reject overflow/corrupt saves, invalid actions and excess simulation work without mutation',()=>{
  const w=createWorld(), saved=w.save();
  for(const act of [()=>w.prune(),()=>w.transfer([1,1],[1,1],1),
    ()=>w.transfer([0,0],[4,5],1e8),()=>w.transfer([2,2],[7,1],1),
    ()=>w.surface(NaN,2),()=>w.refine(-1,2),()=>w.tick(4097),
    ()=>w.tick(-1),()=>w.tick(1.5),()=>createWorld(-1),
    ()=>restoreWorld(saved.replace('1209','1210')),()=>restoreWorld('a'.repeat(131072))]){
    assert.throws(act);
    assert.equal(w.save(),saved);
  }
  for(let i=0;i<256;i++) w.divert();
  const full=w.save();
  assert.throws(()=>w.divert(),/edit log full/);
  assert.equal(w.save(),full);
  assert.equal(restoreWorld(full).save(),full);
  assert.deepEqual(w.inspect().drift,balanced);
});
