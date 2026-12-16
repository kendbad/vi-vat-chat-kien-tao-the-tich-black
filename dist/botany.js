// V5 scoped studies: rooted blades and soft stems for Suối Ngân / Hoàng Diệp.
// The original palette, layout, root positions, seed draws and face budget stay.
// No texture card or shared/default specimen generator is changed.
import {X,Y,TAU,PI,add,sub,mul,mad,dot,len,cross,unit,lerp,axis,clamp,curve,min,max,sin,cos,LEAF,WOOD} from './core.js';
import {growOrgan} from './organs.js';

const triRail=[[1,-.33],[0,1],[-1,-.33]];
const ribbonRail=[[1,0],[.12,1],[-1,0],[-.43,-.80],[.43,-.84]];
const loft8Rail=[[1,.07],[0,1],[-1,-.11],[0,-1]];
function frame(dir,lateral,angle){
  let side=unit(mad(lateral,dir,-dot(dir,lateral)));
  if(len(side)<.5)side=unit(cross(dir,Math.abs(dir[1])<.8?Y:X));
  const top=cross(dir,side);
  side=mad(mul(side,cos(angle)),top,sin(angle));
  return [side,cross(dir,side)];
}
// Exactly the four PRNG draws of the V5 leaflet, in the original order.
export function bladeData(p,d,w,color,r,flex=.016){
 const dir=unit(d),side=unit(cross(dir,[r()*.42-.21,1,r()*.38-.19])),
       n=cross(side,dir),roll=(r()-.5)*1.4,
       up=mad(mul(n,cos(roll)),side,sin(roll)),rho=.45+r()*.13;
 return {p,d,w,color,flex,dir,up,roll,rho,L:len(d)};
}
function startEnd(m,p,q,a,b,color,rho,flex){
 const root=m.vertex(p,unit(sub(p,a)),mul(color,.68),LEAF,rho);
 const tip=m.vertex(q,unit(sub(q,b)),mul(color,1.08),LEAF,rho*.75,flex);
 return [root,tip];
}
function stitch(m,first,last,base,end,n){
 for(let k=0;k<n;k++){
  const q=(k+1)%n;
  m.tri(base,first+q,first+k);
  m.tri(last+k,last+q,end);
 }
}
function shell(m,path,side,roll,width,sections,rails,thickness,color,rho,flex){
 const [start,end]=startEnd(m,path(0),path(1),path(.02),path(.98),color,rho,flex),R=rails.length;
 let first=m.xyz,last=first;
 for(let j=0;j<sections.length;j++){
  const [t,b,h]=sections[j],p=path(t),dir=unit(sub(path(t+.018),path(t-.018))),
        [u,v]=frame(dir,side,roll*t*t),row=m.xyz;
  for(let k=0;k<R;k++){
   const [c,s]=rails[k],bleed=1+c*roll*.16,upper=s>0?1.07:s<0?.84:.99;
   const q=mad(mad(p,u,c*width*b*bleed),v,h*width*thickness*s);
   const N=unit(mad(mad(mul(u,c),v,s),dir,j===0?-.12:.12));
   m.vertex(q,N,mul(color,upper*(.90+.11*t)),LEAF,rho*(1-.17*t),flex*t*t);
  }
  if(j)for(let k=0;k<R;k++){const q=(k+1)%R;m.quad(last+k,last+q,row+q,row+k)}
  last=row;
 }
 stitch(m,first,last,start,end,R);
}
const drySections=[[.15,.19,1.30],[.53,.91,1]];
const dampSections=[[.155,.25,.99],[.37,.87,1.14],[.63,.78,.84],[.84,.39,.54]];
function lamina(m,a,faces=8){
 const {p,d,w,color,flex,dir,up,roll,rho,L}=a,tip=add(p,d),side=cross(up,dir),
       bend=min(w*1.25,L*.18),sway=roll*w*.91;
 const path=t=>{
  if(t<=0)return p;
  if(t>=1)return tip;
  const B=sin(PI*t);
  return mad(mad(mad(p,d,t),up,bend*B*(.53+.67*t)),side,sway*t*B);
 };
 if(faces===12){shell(m,path,side,roll*.85,w,drySections,triRail,.23,color,rho,flex);return}
 const [root,cap]=startEnd(m,p,tip,path(.03),path(.97),color,rho,flex),first=m.xyz;
 if(faces===4){
  // The two narrowest juvenile shoots balance the two larger curved blades.
  // A compact tetrahedral sheath is closed, not an alpha sliver.
  const w0=w*.64;
  for(let j=0;j<2;j++){
    const t=j?.48:.28,c=j?-1:1;
    const q=mad(mad(path(t),side,c*w0),up,w0*(j?.61:.44));
    m.vertex(q,unit(mad(mul(side,c),up,.58)),mul(color,j?.91:1.02),LEAF,rho,flex*t*t)
  }
  m.tri(root,first+1,first);m.tri(cap,first,first+1);
  m.tri(root,first,cap);m.tri(root,cap,first+1);return;
 }
 // Eight faces as before, but the left/right edges and raised midrib occupy
 // different stations, so the lamina does not read as a single cut diamond.
 const t0=[.31+roll*.065,.54,.54+roll*.065,.38],ws=[.93,1,.86,1],tone=[.96,1.10,.95,.80];
 for(let j=0;j<4;j++){
  const t=t0[j],[c,s]=loft8Rail[j],[u,v]=frame(dir,side,roll*t*.56);
  const q=mad(mad(path(t),u,c*w*ws[j]),v,s*w*.29);
  m.vertex(q,unit(mad(mul(u,c),v,s)),mul(color,tone[j]),LEAF,rho*(1-.16*t),flex*t*t)
 }
 stitch(m,first,first,root,cap,4);
}
export function bladeTuft(m,leaves){
 // Exchange, never add, faces within a tuft. Each plant still has 8n faces.
 const order=leaves.map((a,i)=>i).sort((i,j)=>leaves[j].L-leaves[i].L||i-j),
       extras=leaves.length>=12?3:2,fac=new Uint8Array(leaves.length).fill(8);
 for(let i=0;i<extras;i++){fac[order[i]]=12;fac[order[leaves.length-1-i]]=4}
 for(let i=0;i<leaves.length;i++)lamina(m,leaves[i],fac[i]);
}
export function reedBlade(m,p,d,L,spread,color){
 // Same endpoint and the original 40 triangles of one V5 aquatic tendril.
 // Section width and thickness are independent; taper and roll follow flow.
 const tip=mad(p,d,.99);tip[2]+=.22*L;
 const q=mad(p,d,.52);q[2]+=min(.09,.29*L);
 const path=t=>curve([p,q,tip],t);
 shell(m,path,spread,.66,L*.063,dampSections,ribbonRail,.29,color,.75,L*.042);
}
export function lowStem(m,p,tip,height){
 // Original 20 faces; spring around an arched petiole with unchanged endpoints.
 const bend=unit(cross(sub(tip,p),X));
 growOrgan(m,t=>mad(lerp(p,tip,t),bend,height*.085*sin(PI*t)),
   (t,c,s,a)=>{const r=height*(.027-.015*t)*(1+.058*sin(3*a+4*t));return [r,r*.88,0]},
   3,5,X,t=>mul([.31,.38,.11],.81+.23*t),WOOD,.75);
}
export function compoundFern(m,base,h,r,detail){
 const seed=TAU*r();
 for(let k=0;k<5;k++){
  const a=k*2.4+seed,dir=axis(a),side=axis(a+1.57),size=h*(.66+r()*.51),
        point=t=>mad(mad(base,dir,t*size*(1-k*.08)),Y,size*(t*(1.3+k*.13)-t*t));
  const nodes=Array.from({length:5},(_,j)=>[...point(j/4),size*(.018-j*.0039)]);
  const spine=t=>curve(nodes,t);
  const largePairs=min(3,detail),sections=9-largePairs;
  // Reassign each omitted 2x4 spine faces to two wider, closed basal pinnae.
  growOrgan(m,spine,(t,c,s,a)=>{
   const radius=spine(t)[3]*(1+.058*sin(3*a+4*t));return [radius,radius,0]
  },sections,4,X,t=>mul([.49,.56,.23],.81+.23*t),LEAF,.75,0);
  for(let j=1;j<=detail;j++){
   const t=.12+.85*j/detail,width=size*(1-t*t)*(.16+.03*r()),
         col=lerp([.07,.24,.19],[.63,.73,.23],t*(.56+.3*r()));
   // Attach to the exact straight chord of the rendered rachis, not the
   // nearby analytical curve. The tip still reaches its V5 location.
   const i=Math.floor(t*sections),root=lerp(spine(i/sections),spine((i+1)/sections),t*sections-i),origin=point(t);
   for(const s of [1,-1]){
    const v=mad(mad(mul(dir,width*.5),side,s*width),Y,width*(.42+.27*sin(t*4)));
    const d=sub(add(origin,v),root),w=min(size*(.036-.013*t),len(d)*.36);
    lamina(m,bladeData(root,d,w,col,r,min(h*.017,len(d)*0.3)),j<=largePairs?12:8)
   }
  }
 }
}
