// Shared outcrop field for a left-bank Khuyết Sơn shoulder. This is a
// bounded analytic bed/rock model, not a fluid simulation. The same toe
// replaces the bank line, sculpts the bed and roots Vân Bích into the slope.
import {clamp,mix,smooth,noise,fb} from './core.js';
const S=smooth;
export function shoulderAt(d,seed,scale=1){
 const depth=(seed%271)*.019;
 const envelope=S(4.43,5.18,d)*(1-S(5.91,6.97,d));
 const profile=.82+.12*Math.cos((d-5.63)*2.81)+.045*noise(d*2.77,depth,.2);
 const impact=clamp(scale)*envelope*profile;
 const pinch=impact*(.55+.082*Math.sin(d*1.31+depth)),
       easing=impact*(.095+.026*Math.sin(d*2.12-depth));
 const landing=clamp(scale)*S(2.98,3.69,d)*(1-S(4.61,5.35,d))*(.81+.17*noise(d*1.8,depth,.41));
 return {impact,pinch,easing,depth,landing};
}
// Correct the margin at the rock's exposed contact; keep each outer boundary
// and the upstream pond fixed. Monotonic by construction over the wet span.
export function shorelineOffset(u,toe){
 const n=Math.abs(u);
 if(n>1)return (u<0?toe.pinch:toe.easing)*(1-S(1,1.86,n));
 const t=(1+u)*.5;
 return mix(toe.pinch,toe.easing,t);
}
export function shoulderElevation(u,toe){
 if(u<-1){
   const apron=S(1,1.44,-u)*(1-.15*S(1.63,1.86,-u));
   const bedding=.95+.05*Math.cos(u*8.9+toe.depth),
         // Weathered down-to-ground heel beneath the low overhang. It
         // begins on the dry side only and rolls into the wet stone line.
         heel=.72*toe.impact*S(1,1.073,-u)*(1-.17*S(1.22,1.63,-u))*bedding,
         lip=S(1.005,1.34,-u)*(1-.23*S(1.62,1.86,-u)),
         ramp=1.83*toe.landing*lip*(.90+.09*Math.sin(-u*5.64+toe.depth));
   return 1.54*toe.impact*apron*bedding+ramp+heel;
 }
 if(u>=1)return 0;
 // Announced continuation below water: shallow rock apron upstream of the
 // nose, a weaker scooped run on its lee/right, both vanishing at the banks.
 return toe.impact*Math.max(0,1-u*u)*(.37*(1-S(-.66,.14,u))-.084*S(-.12,.54,u));
}
const G=(x,r)=>Math.exp(-((x/r)**2));
export function veinMask(u,d,seed){
 if(u>-1.15||u<-1.79||d<4.91||d>6.42)return 0;
 const shift=(seed%199)*.036;
 const run=S(4.91,5.13,d)*(1-S(6.15,6.42,d)),
       seam=-1.49+.15*(d-5.65)+.038*Math.sin((d-5.1)*11.2+shift),
       fracture=.38+.62*noise(d*4.82,shift,.13),breaks=S(.17,.49,fracture);
 return clamp(run*breaks*(.86*G(u-seam,.058)+.21*G(u-seam-.119,.026)));
}
// A broad erratic bedrock fabric, bent through the transition instead of
// parallel stripes with the same strength across every stratum.
export function weatheredStratum(x,y,z,key){
 const flex=.62*Math.sin(x*.49-z*.63)+.23*Math.sin(x*1.37+z*.38)
           +.67*fb(x*.43,y*.29,z*.31+key);
 return y*1.68+.34*x+.14*z+flex;
}
export function sectionTransport(samples){
 let area=0, conductance=0, moment=0;
 const weights=samples.map(q=>Math.pow(Math.max(0,q.depth),.63));
 for(let i=1;i<samples.length;i++){
   const a=samples[i-1],b=samples[i],dx=b.x-a.x,
         ca=a.depth*weights[i-1],cb=b.depth*weights[i];
   area+=(a.depth+b.depth)*.5*dx;
   conductance+=(ca+cb)*.5*dx;
   moment+=(a.x*ca+b.x*cb)*.5*dx;
 }
 return {area,weights,conductance,center:conductance>1e-6?moment/conductance:samples[samples.length>>1].x};
}

