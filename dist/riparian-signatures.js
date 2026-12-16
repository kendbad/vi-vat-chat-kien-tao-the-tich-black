// Underwater Form Lab motif as one living instance. Terrain and water are
// queried only; no tank, standalone substrate, altered depth or second scene.
import {Mesh,STRIDE,clamp,rng,sin,cos} from './core.js';
import {lamNang} from './lam-nang.js';
const CAP=17000;
function liquid(p,margin=.12){
  return !!p&&p.dry===false&&Number.isFinite(p.y)&&Number.isFinite(p.water)&&p.water-p.y>=margin;
}
const sampleValue=(p,k,f)=>Number.isFinite(+p?.[k])?clamp(+p[k]):f;
function embed(m,sample,c,seed,s){
  const turn=.042,co=cos(turn),si=sin(turn),y0=c.y-.017,
    X=(x,z)=>c.x+s*(co*x+si*z),Z=(x,z)=>c.z+s*(co*z-si*x),
    at=(x,z)=>sample(X(x,z),Z(x,z)),r=rng((seed^0x2a01fa81)>>>0),
    world=(x,y,z)=>[X(x,z),y0+s*y,Z(x,z)],
    patch=new Mesh();
  const bed={
    surface(x,z){const p=at(x,z);return liquid(p,.085)?[x,(p.y-y0)/s,z]:null},
    humidity(x,_y,z){return sampleValue(at(x,z),'moisture',.91)}
  };
  const info=lamNang(patch,bed,r,.93,{roots:6,step:.0615});
  if(!info||info.organs<3||!info.vents.length||info.vents.some(v=>!v.open)||patch.num/3>CAP
      ||patch.info.fields[0].boundarySamples!==0)return null;
  // Verify every generated point against the real new pool at this tide.
  // Do not brute-spread cuttings into dry rock or expose a crown above water.
  let clearance=Infinity,height=-Infinity,contacts=0,maxGap=0;
  for(const q of info.contact){
    const [x,y,z]=world(...q),p=sample(x,z);
    if(!liquid(p,.085))return null;
    const gap=Math.abs(y-p.y);if(gap>.084)return null;
    maxGap=Math.max(maxGap,gap);contacts++;
  }
  for(let i=0;i<patch.xyz;i++){
    const k=i*STRIDE,v=world(patch.data[k],patch.data[k+1],patch.data[k+2]),p=sample(v[0],v[2]);
    if(!liquid(p,.08))return null;
    const d=p.water-v[1];if(d<.105)return null;
    clearance=Math.min(clearance,d);height=Math.max(height,v[1]-c.y);
  }
  if(contacts<3||height>.65)return null;
  const first=m.xyz;
  for(let i=0;i<patch.xyz;i++){
    const k=i*STRIDE,a=patch.data,n=[co*a[k+3]+si*a[k+5],a[k+4],co*a[k+5]-si*a[k+3]],
      tint=[a[k+6],a[k+7],a[k+8]];
    m.vertex(world(a[k],a[k+1],a[k+2]),n,tint,a[k+9],a[k+10],a[k+11]*s);
  }
  for(let j=0;j<patch.num;j+=3)m.tri(first+patch.idx[j],first+patch.idx[j+1],first+patch.idx[j+2]);
  for(let j=0;j<patch.lines.length;j+=8){
    const a=patch.lines;
    m.line(world(a[j],a[j+1],a[j+2]),world(a[j+4],a[j+5],a[j+6]),a[j+3]);
  }
  return {anchor:[c.x,c.y,c.z],depth:c.water-c.y,clearance,height,maxGap,contacts,scale:s,
    firstVertex:first,vertices:patch.xyz,triangles:patch.num/3,organs:info.organs,vents:info.vents.length};
}
export function plantSignatures(m,{sample,seed=2609,z0,x0}){
  const sites=[];
  for(const dz of [0,-.19,.19,-.38,.39])for(const dx of [.49,.34,.59,.20,.04,-.22]){
    const x=x0+dx,z=z0-3.35+dz,p=sample(x,z);
    if(!liquid(p,.79)||Number.isFinite(p.u)&&Math.abs(p.u)>.74)continue;
    if(p.normal&&p.normal[1]<.54)continue;
    const depth=p.water-p.y,rock=sampleValue(p,'rock',.6),shade=sampleValue(p,'shade',.43),
      rank=1-.41*Math.abs(depth-1.19)+.13*rock+.08*(1-shade)-.16*Math.hypot(dz,dx-.46);
    sites.push({...p,x,z,rank});
  }
  sites.sort((a,b)=>b.rank-a.rank);
  for(const scale of [.48,.415]){
    for(const q of sites.slice(0,4)){
      const plant=embed(m,sample,q,seed,scale);
      if(plant)return {lamNang:plant,triangles:plant.triangles,budget:CAP};
    }
  }
  return {lamNang:null,triangles:0,budget:CAP};
}
