// A small, closed catchment. Model state has no dependency on view, device or wall clock.
// One cell: 1 m²; loose material and water: 128 units/m³; compact rock: twice as dense.
const N = 7, UNIT = 128, MAX_STEPS = 4096, MAX_EDITS = 256, TRACE = 32;
const SCHEMA = 'micro-catchment/1';
const at = (x, z) => z * N + x;
const inlet = at(3, 0), outlet = at(3, 6);
const sills = [at(2, 1), at(4, 1)], plots = { west: at(1, 3), east: at(5, 3) };
const sides = Object.keys(plots);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const int = (v, hi = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= hi;
function check(ok, label) { if (!ok) throw new RangeError(label); }
function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
function trace(s, kind, data) {
  if (s.history.length === TRACE) s.history.shift();
  s.history.push({tick:s.tick, kind, ...data});
}
function edit(s, kind, data) {
  check(s.edits.length < MAX_EDITS, 'edit log full; archive this experiment first');
  s.edits.push({tick:s.tick, kind, ...data});
  trace(s, kind, data);
}
const neighbors = Array.from({length:N*N}, (_, i) => {
  const x = i % N, z = Math.floor(i / N), near = [];
  for (let a = -1; a <= 1; ++a) for (let b = -1; b <= 1; ++b) {
    if ((a || b) && int(x+a,N-1) && int(z+b,N-1)) near.push(at(x+a,z+b));
  }
  return near;
});

// Total is never summed with its children. Residuals preserve exact subcell excavations.
// Uniform deposits fit a single scalar; the first remainder grains go in Morton order.
function grain(mass, k) { return Math.floor((mass + 3 - k) / 4); }
function quarter(c, k) {
  if (c.micro) return c.micro[k];
  if (!c.offsets) return grain(c.soil,k);
  const [a,b,d] = c.offsets;
  return grain(c.soil,k) + (k < 3 ? c.offsets[k] : -(a+b+d));
}
function resolution(c, fine) {
  if (fine && !c.micro) {
    c.micro = [0,1,2,3].map(k => quarter(c,k));
    delete c.offsets;
  } else if (!fine && c.micro) {
    const delta = [0,1,2].map(k => c.micro[k] - grain(c.soil,k));
    if (delta.some(Boolean)) c.offsets = delta;
    delete c.micro;
  }
}
function displace(c, k, q) {
  const compact = !c.micro;
  if (compact) resolution(c, true);
  c.micro[k] += q;
  c.soil += q;
  if (compact) resolution(c, false);
}
function edge(c, high) {
  let best = 0;
  for (let k = 1; k < 4; k++)
    if (high ? quarter(c,k) > quarter(c,best) : quarter(c,k) < quarter(c,best)) best = k;
  return best;
}
function ground(c) { return (c.rock + c.crystal)/2 + c.soil; }
function locate(x, z) {
  check(x >= 0 && x < N && z >= 0 && z < N && Number.isFinite(x) && Number.isFinite(z), 'outside catchment');
  return [at(Math.floor(x),Math.floor(z)), (Math.floor(x*2)&1) + 2*(Math.floor(z*2)&1)];
}

// Real volume interpolation: each microcolumn contributes the same integrated volume
// including the boundary (clamped half-cell). Collision and sections use one function.
function section(s,x,z) {
  locate(x,z);
  const u = x*2-.5, v = z*2-.5, i = Math.floor(u), j = Math.floor(v);
  let rock = 0, crust = 0, surface = 0, depth = 0;
  for (let a=0;a<2;a++) for (let b=0;b<2;b++) {
    const p = clamp(i+a,0,2*N-1), q = clamp(j+b,0,2*N-1);
    const w = (1-Math.abs(i+a-u))*(1-Math.abs(j+b-v))/UNIT;
    const c = s.cells[at(p>>1,q>>1)];
    rock += w*c.rock/2;
    crust += w*c.crystal/2;
    surface += w*4*quarter(c,(p&1)+2*(q&1));
    depth += w*c.water;
  }
  return {rock, crust:rock+crust, surface:rock+crust+surface, depth};
}
function genesis(seed) {
  check(int(seed,0xffffffff), 'seed must be uint32');
  // Condensed highland, paired cols and a shallow alluvial fan.  Head, not a stored route,
  // determines discharge. Material quantities set both erodibility and physical volume.
  const spine = [3,2,1,1,1,2,3];
  const beds = [570,412,300,146,140,68,16];
  const cells = neighbors.map((_, i) => {
    const x=i%N, z=Math.floor(i/N), variation=hash(seed+i);
    const distance=Math.min(Math.abs(x-spine[z]), Math.abs(6-x-spine[z]));
    const rock=2*(beds[z]+(distance ? 210+distance*85 : 0)+(variation%6));
    const soil=(i===sills[1] ? 302 : z===6 ? 8 : z>=3 ? 60 : 92) + ((variation>>>5)%5);
    return {rock,soil,crystal:0,water:0,load:0,flow:0,to:-1,moisture:0,
      qi:8+(variation%13),humus:24,deposit:0};
  });
  const plants={};
  for (const side of sides) {
    // Same lineage on each bank. Wet and dry phenotypes result from available water.
    plants[side]={nodes:[],litter:0,age:0,stress:0,generation:0,scar:0,next:1};
  }
  const s={schema:SCHEMA,seed,tick:0,cells,plants,well:640,sea:768,
    air:{vapour:0,cloud:0,rain:0,sun:0,temperature:8,wind:1},
    counters:{sunIn:0,heatOut:0,evaporation:0,condensation:0,rain:0,erosion:0,deposition:0,
      crystal:0,uptake:0,decay:0,senescence:0,regrowth:0},history:[],edits:[]};
  s.initial = budget(s);
  trace(s,'genesis',{mineral:s.initial.mineral,water:s.initial.water,qi:s.initial.qi});
  return s;
}

// Closed budgets: water, mineral, organic nutrient and qi. The only open budget
// is energy, with explicit sunlight input and unrecoverable heat exported.
function budget(s) {
  let water = s.well + s.sea + s.air.vapour + s.air.cloud, mineral = 0, organic = 0, qi = 0;
  let energy = s.air.vapour + s.counters.heatOut - s.counters.sunIn;
  for (const c of s.cells) {
    water += c.water + c.moisture;
    mineral += c.rock + c.crystal + c.soil + c.load;
    organic += c.humus;
    qi += c.qi + c.crystal/2;
    energy += c.crystal/2;
  }
  for (const p of Object.values(s.plants)) {
    const biomass = p.nodes.length+p.litter;
    organic += biomass; qi += biomass; energy += biomass;
  }
  return {mineral,water,organic,qi,energy};
}
function drift(s) {
  const delta = budget(s);
  for (const key in delta) delta[key] -= s.initial[key];
  return delta;
}

function weather(s) {
  const a=s.air, k=s.counters, hour=s.tick%24;
  a.sun=Math.max(0,12-2*Math.abs(hour-12));
  a.temperature=8+2*a.sun;
  // Offshore heating drives an onshore breeze; orographic cooling reduces vapour capacity.
  a.wind=1+Math.floor(a.sun/5);
  const lift=Math.floor(ground(s.cells[inlet])*a.wind/UNIT);
  const capacity=Math.max(0,20+2*a.temperature-lift);
  const light=4*a.sun;
  k.sunIn+=light;
  const evaporated=Math.min(s.sea,2*a.sun);
  s.sea-=evaporated; a.vapour+=evaporated; k.evaporation+=evaporated;
  const condensed=Math.max(0,a.vapour-capacity);
  a.vapour-=condensed; a.cloud+=condensed; k.condensation+=condensed; k.heatOut+=condensed;
  a.rain=a.cloud >= 16 ? 16 : 0;
  if (a.rain) {
    a.cloud-=a.rain; k.rain+=a.rain;
    const side=sides[hash(s.seed+s.tick)&1], bank=s.cells[plots[side]];
    const infiltrated=Math.min(1,12-bank.moisture);
    bank.moisture+=infiltrated;
    s.well+=a.rain-infiltrated;
    trace(s,'rain',{side,infiltrated});
  }
  return light-evaporated;
}
function runoff(s) {
  const {cells,counters:k}=s, discharge=Math.min(5,s.well);
  s.well-=discharge; cells[inlet].water+=discharge;
  // Read all free surface heads before moving anything, so a parcel cannot travel
  // several edges in one tick just because of cell ordering.
  const heads=cells.map(c=>ground(c)+c.water);
  for (let i=0;i<cells.length;i++) {
    const c=cells[i];
    c.flow=0; c.to=-1;
    if (!c.water && !c.load) continue;
    let drop=0;
    if (i===outlet) {
      c.flow=c.water;
    } else {
      for (const j of neighbors[i]) {
        const dh=heads[i]-heads[j];
        if (dh>drop) { c.to=j; drop=dh; }
      }
      c.flow=Math.min(c.water,Math.floor(drop/2),12);
    }
    const capacity=c.flow>=2 && drop>=42 ? Math.min(3,Math.floor(drop/45)) : 0;
    if (c.load>capacity) {
      const amount=c.load-capacity;
      for (let n=0;n<amount;n++) displace(c,edge(c,false),1);
      c.deposit+=amount; k.deposition+=amount;
      c.load-=amount;
    } else if (c.load<capacity && c.soil && (s.tick+i)%4===0) {
      displace(c,edge(c,true),-1); c.load++; k.erosion++;
    }
    c.sent = c.flow ? Math.floor(c.load*c.flow/c.water) : 0;
  }
  for (const c of cells) {
    if (!c.flow) continue;
    c.water-=c.flow; c.load-=c.sent;
    if (c.to<0) s.sea+=c.flow;
    else { const dst=cells[c.to]; dst.water+=c.flow; dst.load+=c.sent; }
  }
}

function grow(p,bank,wind,seed) {
  // A bud stores its parent and a local end point in cm. Dry stems branch less
  // and stay low; pruning changes both the chosen apex and the new growth direction.
  const wet=bank.moisture>=5, n=p.nodes.length;
  const lateral=n>2 && (n+p.scar)%(wet ? 3 : 5)===0;
  const parent=p.nodes[lateral ? Math.floor(n/2) : n-1];
  const sign=(hash(seed+p.next+p.scar)&1)?1:-1;
  const turn=(p.scar%2 ? -1:1)*sign;
  p.nodes.push({id:p.next++,from:parent?.id??0,wet,
    x:(parent?.x??0)+turn*(lateral?12:2)+wind,
    y:(parent?.y??0)+(lateral?4:wet?14:8),z:(parent?.z??0)+turn*(lateral?8:3)});
}
function biosphere(s,side,light) {
  const c=s.cells[plots[side]], p=s.plants[side], k=s.counters;
  const seep=Math.min(1,c.water,12-c.moisture);
  c.water-=seep; c.moisture+=seep;
  if (p.litter && s.tick%3===0) {
    p.litter--; c.qi++; c.humus++; k.heatOut++; k.decay++;
  }
  if (p.nodes.length) {
    p.age++;
    p.stress=c.moisture ? 0 : p.stress+1;
    if (p.age>=72 || p.stress>=24) {
      p.litter+=p.nodes.length; p.nodes=[]; p.age=0; p.stress=0; k.senescence++;
      trace(s,'senescence',{side,litter:p.litter});
    }
  }
  // Under energetic, saturated conditions two loose mineral units bind one qi
  // and one unit of light into a denser, non-erodible crust (one unit less volume).
  if (light && c.crystal<8 && c.moisture>=8 && c.soil>=2 && c.qi && s.air.sun>=10) {
    for (let n=0;n<2;n++) displace(c,edge(c,true),-1);
    c.crystal+=2; c.qi--; k.crystal+=2; light--;
  }
  if (light && c.moisture && s.tick%2===0 && s.air.sun>=4) {
    c.moisture--; s.air.vapour++; k.evaporation++; light--;
    if (light && c.humus && c.qi && p.nodes.length<18) {
      if (p.nodes.length===0) {
        if (p.generation) k.regrowth++;
        p.generation++;
        trace(s,'sprout',{side,generation:p.generation});
      }
      c.humus--; c.qi--; k.uptake++; light--;
      grow(p,c,s.air.wind,s.seed);
    }
  }
  return light;
}
function step(s) {
  s.tick++;
  let light=weather(s);
  runoff(s);
  for (const side of sides) light=biosphere(s,side,light);
  s.counters.heatOut+=light;
}

function report(s) {
  const snapshot={schema:SCHEMA,seed:s.seed,tick:s.tick,hour:s.tick%24,...s.air,
    totals:budget(s),drift:drift(s),counters:{...s.counters},reserve:{well:s.well,sea:s.sea},
    history:s.history.map(e=>({...e})),edits:s.edits.map(e=>({...e}))};
  for (const [i,side] of sides.entries()) {
    const c=s.cells[plots[side]], p=s.plants[side];
    snapshot[side]={height:ground(c)/UNIT,gate:ground(s.cells[sills[i]])/UNIT,
      flow:c.flow,depth:c.water/UNIT,moisture:c.moisture,sediment:c.deposit,
      suspended:c.load,crystal:c.crystal,humus:c.humus,qi:c.qi,
      biomass:p.nodes.length,branches:p.nodes.map(b=>({...b})),litter:p.litter,
      age:p.age,generation:p.generation,scars:p.scar};
  }
  return snapshot;
}
// Save integrity checks catch truncation and accidental edits; not an authentication mechanism.
function seal(body) {
  let h=2166136261;
  for (let i=0;i<body.length;i++) h=Math.imul(h^body.charCodeAt(i),16777619);
  return h>>>0;
}
function validate(s) {
  check(s?.schema===SCHEMA && int(s.tick,1e9) && int(s.seed,0xffffffff), 'unknown or invalid catchment');
  check(s.edits.length<=MAX_EDITS && s.history.length<=TRACE && s.cells.length===N*N,'invalid dimensions');
  for (const c of s.cells) {
    check([c.rock,c.soil,c.crystal,c.water,c.load,c.moisture,c.humus,c.qi,c.deposit].every(x=>int(x)) &&
      !(c.rock%2 || c.crystal%2) && c.moisture<=12,'invalid column');
    const split=[0,1,2,3].map(k=>quarter(c,k));
    check(split.every(x=>int(x)) && split.reduce((a,b)=>a+b,0)===c.soil,'invalid subcell mass');
  }
  for (const side of sides) {
    const p=s.plants[side];
    const seen=new Set([0]);
    for (const b of p.nodes) {
      check(seen.has(b.from) && !seen.has(b.id),'invalid plant graph');
      seen.add(b.id);
    }
    check(int(p.litter) && p.nodes.length<=18,'invalid plant');
  }
  check([s.sea,s.well,s.air.vapour,s.air.cloud,...Object.values(s.counters)].every(x=>int(x)),'invalid reserve');
  check(Object.values(drift(s)).every(x=>x===0),'unbalanced snapshot');
}
function api(s) {
  return Object.freeze({
    tick(n=1) {
      check(int(n,MAX_STEPS) && s.tick+n<=1e9,'invalid step count');
      for (let k=0;k<n;k++) step(s);
    },
    inspect:()=>report(s),
    save() {
      validate(s);
      const body=JSON.stringify(s);
      return JSON.stringify({checksum:seal(body),state:s});
    },
    surface:(x,z)=>section(s,x,z).surface,
    field(x,y,z) {
      check(Number.isFinite(y),'invalid elevation');
      const p=section(s,x,z);
      const phase=y<0 ? 'outside' : y<p.rock ? 'rock' : y<p.crust ? 'crystal' :
        y<p.surface ? 'soil' : y<p.surface+p.depth ? 'water' : 'air';
      return {...p,phase,density:phase==='rock'||phase==='crystal' ? 2 :
        phase==='soil'||phase==='water' ? 1 : 0,solid:p.surface-y};
    },
    cell(x,z) {
      const [i,k]=locate(x,z), c=s.cells[i];
      return {x:i%N,z:Math.floor(i/N),subcell:k,loose:quarter(c,k),total:c.soil,
        fine:!!c.micro,height:ground(c)/UNIT,water:c.water,load:c.load,deposit:c.deposit,
        moisture:c.moisture,flow:c.flow,to:c.to};
    },
    refine(x,z,fine=true) {
      check(typeof fine==='boolean','resolution flag');
      resolution(s.cells[locate(x,z)[0]],fine);
    },
    // User terrain changes are deliberately local experiments, not player permissions.
    transfer(from,to,amount) {
      const [i,k]=locate(...from), [j,h]=locate(...to);
      const a=s.cells[i], b=s.cells[j];
      check(i!==j || k!==h,'same subcell');
      check(int(amount,quarter(a,k)) && amount>0,'not enough loose material');
      edit(s,'transfer',{from:i,source:k,to:j,destination:h,amount});
      displace(a,k,-amount); displace(b,h,amount);
      return amount;
    },
    divert() {
      const [left,right]=sills.map(i=>s.cells[i]);
      const delta=ground(right)-ground(left);
      const [high,low]=delta>0 ? [right,left] : [left,right];
      const amount=Math.min(high.soil,Math.abs(delta));
      check(amount>0,'no movable sill');
      edit(s,'divert',{from:delta>0?'east':'west',amount});
      for (let n=0;n<amount;n++) {
        displace(high,edge(high,true),-1);
        displace(low,edge(low,false),1);
      }
      return amount;
    },
    prune(side='east') {
      check(sides.includes(side),'unknown bank');
      const p=s.plants[side], tip=p.nodes.at(-1);
      check(tip,'no live tip on this bank');
      edit(s,'prune',{side,id:tip.id});
      p.nodes.pop(); p.litter++; p.scar++;
      if (!p.nodes.length) { p.age=0; p.stress=0; }
      return tip.id;
    }
  });
}
export function createWorld(seed=1209) { return api(genesis(seed)); }
export function restoreWorld(json) {
  check(typeof json==='string' && json.length<131072,'invalid save size');
  const {checksum,state}=JSON.parse(json);
  check(seal(JSON.stringify(state))===checksum,'save checksum mismatch');
  validate(state);
  return api(state);
}
