// Aggregate the open conduits by their arrival distance. A cross-section
// carries a share of the entering packet until it reaches its own outlet.
// Only a scalar front and the distribution of terminal lengths are stored;
// branches with the same travel time share a concentration, not new matter.
import {min,max,clamp,cos,TAU} from './core.js';

export const CELLS=160,DT=1/24;
export function conduction(ends){
  const extent=ends.reduce((a,e)=>max(a,e[0]),0),delivered=new Float64Array(CELLS);
  for(const [q,share] of ends){
    const i=Math.round((CELLS-1)*q/extent);
    delivered[i]+=share;
  }
  const live=new Float64Array(CELLS);
  for(let i=CELLS-1,q=0;i>=0;i--){q+=delivered[i];live[i]=q;}
  return {extent,live,terminals:ends.length};
}
export function lumenFlow({live,extent},open=true){
  const q=new Float64Array(CELLS),pixels=new Uint8Array(CELLS*4);
  const stock=48;
  let reserve=stock,retained=0,tick=0,previous=null,elapsed=0,discharged=0;
  // Material returns to the root reserve through the substrate on a slower
  // time scale. No infinite source. Omit the pre-roll for a cold start.
  function step(on){
    retained+=q[CELLS-1];
    for(let i=CELLS-1;i>0;i--){
      const before=q[i-1],after=live[i-1]?before*live[i]/live[i-1]:0;
      q[i]=after;retained+=before-after;
    }
    const returned=retained*.016;
    reserve+=returned;retained-=returned;
    const pulse=.5+.5*cos(TAU*tick/92),beat=.5+.5*cos(TAU*tick/92+1.72);
    const input=on?min(reserve,.113+.19*pulse**4+.066*beat**11):0;
    q[0]=input;reserve-=input;discharged+=input;tick++;
  }
  if(open)for(let i=0;i<CELLS+19;i++)step(true);
  function sample(i){return live[i]>0?q[i]/live[i]:0;}
  return {step,sample,extent,
    advance(now,on){
      if(previous===null)previous=now;
      elapsed+=clamp(now-previous,0,.25);previous=now;
      let changed=false;
      while(elapsed>=DT){step(on);elapsed-=DT;changed=true;}
      return changed;
    },
    pack(){
      for(let i=0;i<CELLS;i++){
        pixels[4*i]=Math.round(255*clamp(sample(i)/.31));
        pixels[4*i+3]=255;
      }
      return pixels;
    },
    ledger(){
      const moving=q.reduce((a,b)=>a+b,0);
      return {stock,reserve,moving,retained,discharged,tick,entry:sample(2),
        trunk:sample(Math.round(7/extent*(CELLS-1))),tip:sample(CELLS-5),
        residual:stock-reserve-moving-retained};
    }};
}
