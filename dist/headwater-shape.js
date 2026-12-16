// The headwater pocket continues the actual last section of Suối Ngân.
// Analytic channel state is shared by mesh extraction and submerged probes.
import {clamp,mix,smooth,fb,noise,cross,unit} from './core.js';
import {shoulderAt,shorelineOffset,shoulderElevation} from './headwater-course.js';
export const HEAD_LENGTH=10.6, WATER_LENGTH=9.24;
const s=(a,b,k)=>smooth(a,b,k);
const g=(k,w)=>Math.exp(-((k/w)**2));
export function headwater(seed,stage,z0,section,crossPoint,{shoulder=1}={}){
 const p0=section(z0,seed,stage),p1=section(z0+.085,seed,stage),x0=p0.cx,
   course=d=>shoulderAt(d,seed,shoulder),
   x=(u,d,toe=course(d))=>{
     const a=crossPoint(z0,u,p0),b=crossPoint(z0+.085,u,p1),q=Math.abs(u),side=Math.sign(u)||1,
       turn=s(0,2.7,d)*(-.38*Math.sin(.61*d)+.22*Math.sin(.97*d+.19)),
       inlet=s(7.25,WATER_LENGTH,d), w=1+.47*g(d-3.46,1.82)*s(0,1.2,d)-.895*inlet,
       wetHalf=crossPoint(z0,side,p0).x-x0,
       wet=wetHalf*Math.min(1,q),land=a.x-x0-wet,
       shelf=(.57+.51*g(d-5.65,4.7))*s(0,2.6,d)*(q>1?(q-1)/.86:0);
     return x0+turn+(a.x-b.x)*d*Math.exp(-2.6*d)/.085+wet*w+land+side*shelf+shorelineOffset(u,toe);
   };
 const springs=d=>p0.water+.092*s(.0,.92,d)+.45*s(.8,8.45,d)
       +.066*Math.sin(.87*d)*s(0,1.35,d)*(1-s(6.5,9.2,d));
 function at(u,d) {
   const toe=course(d),X=x(u,d,toe),z=z0-d,n=Math.abs(u),side=Math.sign(u)||1,
      a=crossPoint(z0,u,p0),b=crossPoint(z0+.085,u,p1),
      water=springs(d),blend=s(0,1.15,d),crossShade=s(1.16,1.85,n),
      floorGate=1-s(WATER_LENGTH-.68,WATER_LENGTH+.13,d);
   let y;
   if(n<=1) {
     const rad=1-n*n,quiet=g(d-3.34,1.65)*s(0,1.18,d),
       bedDepth=Math.max(.013*rad,a.depth+rad*(1.11*quiet+.26*s(.4,5.6,d))
         +.067*rad*fb(X*1.2,-1.37,z*.96));
     y=water-mix(a.depth,bedDepth,floorGate*blend)*floorGate+
       (a.y-b.y-(a.water-b.water))*d*Math.exp(-2.6*d)/.085+
       (1-floorGate)*(.27+.10*Math.sin(1.8*X));
   }else{
     const bank=(n-1)/.86,lamina=.21*Math.sin((X*.43+d*.66)*1.72)+.19*fb(X*.58,d*.39,5.2),
       bedrock=.55+.57*s(1.53,4.2,d)+(side===1?.58*g(d-5.97,2.45):.26*g(d-4.16,2.12)),
       outer=bank*(bedrock+.37*lamina)*blend+.13*s(1.34,1.66,n)*s(4.35,8.4,d);
     y=water+(a.y-a.water)+(a.y-b.y-(a.water-b.water))*d*Math.exp(-2.55*d)/.085+outer;
     if(side>0) {
       const pocket=.46*g(d-2.19,.78)*g(X-x0-2.40,.68)*s(1.05,1.32,n);
       y=mix(y,water+.71+.082*d,pocket);
     }
   }
   // Eroded shoulder is the bed/shore itself, not a second sheet over it.
   // Clamp the submerged apron just below the waterline to retain a continuous
   // wet route; the direct barrier is the advancing dry rock margin.
   y+=n<=1?Math.min(Math.max(0,water-y)*.76,shoulderElevation(u,toe)):shoulderElevation(u,toe);
   const quiet=g(d-3.26,1.53),shade=clamp(.30+.42*s(2.0,6.1,d)+.17*(side<0?crossShade:0)+.15*noise(X*.87,.33,z*.47)),
     wet=n<1&&d<=WATER_LENGTH,depth=wet?Math.max(0,water-y):0,rock=wet||n>1.38||d>5.2,
     moisture=clamp(wet?1:.72-.24*crossShade+.14*quiet+.14*shade);
   return {x:X,y,z,u,d,water,depth,wet,dry:!wet,shade,moisture,rock};
 }
 function byPosition(X,z) {
   const d=z0-z;
   if(d<0||d>HEAD_LENGTH)return null;
   const min=-1.86,max=1.86;
   if(X<x(min,d)-.00001||X>x(max,d)+.00001)return null;
   let lo=min,hi=max;
   for(let i=0;i<19;i++){const u=(lo+hi)*.5;if(x(u,d)<X)lo=u;else hi=u}
   return at((lo+hi)*.5,d);
 }
 function normal(u,d){
   const a=at(u-.009,d),b=at(u+.009,d),c=at(u,d-.017),q=at(u,d+.017);
   return unit(cross([b.x-a.x,b.y-a.y,b.z-a.z],[q.x-c.x,q.y-c.y,q.z-c.z]));
 }
 return {z0,x0,at,byPosition,normal,springs,course};
}
