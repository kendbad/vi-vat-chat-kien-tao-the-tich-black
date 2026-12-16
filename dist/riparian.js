// A continuous shelf grown from Suối Ngân's left bank, not a carried tree pad.
import {Mesh,STRIDE,rng,clamp,mix,smooth,fb,noise,ROCK,WOOD,unit,cross,sub,lerp,Y,axis,mul} from './core.js';
import {probe} from './water.js';
import {elder} from './tree.js';
import {growRiparianHabitat,habitatMask,riparianGround} from './riparian-life.js';
import {bladeData,bladeTuft,compoundFern} from './botany.js';

const S=(a,b,x)=>smooth(a,b,x);
const shelfWidth=z=>7.48*S(-8.8,-4.85,z)*(1-S(2.7,7.7,z))
  *(.77+.16*Math.exp(-(((z+1.52)/3.85)**2))+.095*Math.sin(z*.91+.48)+.08*fb(1.64,z*.7,3.05));
const cols=24;
const defaultFit={z:-1.03,recess:3.22,yaw:.37,scale:.98};
function scan(n,test) {
  let a=0,b=n-1;
  while (b-a>1) {const j=(a+b)>>1;if(test(j))a=j;else b=j}
  return a;
}
// Interpolate the same two triangles baked by the creek; do not bind roots
// to an analytic approximation of a slope or to a separate foliage plane.
function surfaceSampler(m,shape) {
  const n=shape.gridRows, width=shape.terrainCols, z=Array.from({length:n},(_,j)=>m.pt(j*width)[2]);
  const index=(i,j)=>j*width+i,left=j=>m.pt(index(0,j)), y=(x,z0)=>{
    if(z0<z[0]||z0>z.at(-1))return NaN;
    const j=scan(n,k=>z[k]<=z0),v=(z0-z[j])/(z[j+1]-z[j]);
    const at=i=>mix(m.pt(index(i,j))[0],m.pt(index(i,j+1))[0],v);
    if(x<at(0)||x>at(width-1))return NaN;
    const i=scan(width,k=>at(k)<=x);
    return tri(x,v,m.pt(index(i,j)),m.pt(index(i+1,j)),m.pt(index(i+1,j+1)),m.pt(index(i,j+1)),true);
  };
  return {z,index,left,y};
}
function tri(x,v,a,b,c,d,plus){
  const jx=mix(a[0],c[0],v),jy=mix(a[1],c[1],v);
  if((x>=jx)===plus)return jy+(x-jx)*(b[1]-a[1])/((b[0]-a[0])||1);
  return jy+(x-jx)*(c[1]-d[1])/((c[0]-d[0])||1);
}
export function elderOnCreek(m,seed,stage,fit=defaultFit){
  const old=surfaceSampler(m,m.info.hydraulics), rows=[], i0=scan(old.z.length,j=>old.z[j]<-8.8),i1=scan(old.z.length,j=>old.z[j]<=7.7)+1;
  const W=(j)=>j===i0||j===i1?0:shelfWidth(old.z[j]);
  const edgeAt=z=>{
    const j=scan(old.z.length,i=>old.z[i]<=z),v=clamp((z-old.z[j])/(old.z[j+1]-old.z[j]));
    const a=old.left(j),b=old.left(j+1),c=m.pt(old.index(1,j)),d=m.pt(old.index(1,j+1));
    return {p:lerp(a,b,v),du:mix((a[1]-c[1])/(c[0]-a[0]),(b[1]-d[1])/(d[0]-b[0]),v)};
  };
  const shoulder=(d,z,p,bankSlope)=>{
    const x=p[0]-d,blend=S(0,.94,d),outer=S(.63,1,d/Math.max(.3,shelfWidth(z))),ridge=S(0,1.9,d)*(1-.37*S(5.2,7.3,d)),
      grain=fb(x*.46,.53,z*.63),broad=.29+.49*fb(.39*x,.54,z*.25)+.13*Math.sin(z*.65-.4),
      rise=.57*S(0,3.2,d)+ridge*(broad+.42*grain)-outer*(.82+.32*fb(x*.51,.73,z*.65));
    return p[1]+mix(d*bankSlope,d*bankSlope*Math.exp(-1.05*d)+rise,blend);
  };
  const pos=(d,z)=>{const {p,du}=edgeAt(z);return [p[0]-d,shoulder(d,z,p,du),z]};
  const color=(p,N,d)=>{
    const [x,y,z]=p,q=fb(x*.95,y*1.92,z*.91),old=S(.55,.92,N[1]),
      g=.64+clamp(.27*noise(x*3.3,y*.88,z*3.64),-.2,.33),
      warm=.56+.2*Math.sin(x*.42+z*.72)+q*.39,
      moss=clamp(.24+.82*q+.66*old-.13*S(2.8,5.8,d));
    return riparianGround([.27+.22*warm,.254+.25*warm,.191+.26*warm].map((x,i)=>mix(x*g,[.223,.326,.083][i],moss)),p,N,d);
  };
  const start=m.xyz,faces=m.num;
  for(let j=i0;j<=i1;j++){
    const z=old.z[j],w=W(j),row=[old.index(0,j)];
    if(w>.00001)for(let k=1;k<=cols;k++){
      const d=w*k/cols,p=pos(d,z);
      const n=unit(cross(sub(pos(d+.025,z),pos(Math.max(0,d-.025),z)),sub(pos(d,z+.025),pos(d,z-.025))));
      row.push(m.vertex(p,n,color(p,n,d),ROCK,.72+.07*(1-n[1])));
    } else for(let k=1;k<=cols;k++)row.push(row[0]);
    rows.push(row);
  }
  for(let j=0;j+1<rows.length;j++)for(let i=0;i<cols;i++){
    const [a,b,c,d]=[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]];
    if(a!==b)m.tri(a,b,c);
    if(c!==d)m.tri(a,c,d);
  }
  // The old side becomes interior to the shelf. Cap the newly exposed cut with
  // the same dark, weathered layers, tapering back into the original footprint.
  const rims=[];
  for(let j=i0;j<=i1;j++){
    const e=rows[j-i0][cols],p=m.pt(e),a=m.pt(old.index(0,j)),d=W(j),r=[e];
    for(const [i,f,k,tint] of [[.33,.15,0,[.20,.23,.17]],[.56,.58,.075,[.167,.178,.139]],[1,1,.30,[.112,.12,.088]]]){
      const x=p[0]*(1-k)+a[0]*k, bottom=a[0]*.71-d*.70,v=[mix(p[0]-.03*f,x,i),mix(p[1],-3.5,f),mix(p[2],p[2]*.831,f)];
      if(f===1)v[0]=bottom;
      const n=unit([-1,-.18-.78*f,0]);
      r.push(m.vertex(v,n,tint,ROCK,.82+.12*f));
    }
    r.push(m.vertex([a[0]*.71,-3.5,a[2]*.831],[0,-1,0],[.103,.108,.086],ROCK,.91));
    rims.push(r);
  }
  for(let j=0;j+1<rims.length;j++){
    const a=rims[j],b=rims[j+1];
    for(let k=0;k<4;k++){
      if(k!==3||j>0)m.tri(a[k],a[k+1],b[k+1]);
      if(k!==3||j+2<rims.length)m.tri(a[k],b[k+1],b[k]);
    }
  }
  const land = (x,z) => {
    const y=old.y(x,z);
    if(Number.isFinite(y))return y;
    if(z<old.z[i0]||z>old.z[i1])return NaN;
    const j=scan(old.z.length,i=>old.z[i]<=z),v=clamp((z-old.z[j])/(old.z[j+1]-old.z[j]));
    if(j<i0||j>=i1)return NaN;
    const a=rows[j-i0],b=rows[j+1-i0],at=i=>mix(m.pt(a[i])[0],m.pt(b[i])[0],v);
    if(x<at(cols)||x>at(0))return NaN;
    const i=scan(cols+1,k=>at(k)>=x);
    return tri(x,v,m.pt(a[i]),m.pt(a[i+1]),m.pt(b[i+1]),m.pt(b[i]),false);
  };
  const place=edgeAt(fit.z).p, ox=place[0]-fit.recess, oz=fit.z, oy=land(ox,oz)-.035;
  const a=Math.cos(fit.yaw),b=Math.sin(fit.yaw),g=fit.scale;
  const wx=(x,z)=>ox+g*(x*a-z*b),wz=(x,z)=>oz+g*(x*b+z*a);
  const rootProbe=(x,z,margin=.09)=>{
    const X=wx(x,z),Z=wz(x,z);
    if(Z<old.z[0]+.35||Z>old.z.at(-1)-.35||probe(X+margin,Z,seed,stage).u> -1.07)return null;
    const y=land(X,Z);
    return Number.isFinite(y)&&Number.isFinite(land(X-margin,Z))?[x,(y-oy)/g,z]:null;
  };
  const tr=new Mesh(),rt=rng((seed^0x1d451aa)>>>0);
  // This is an established adult; changing the water flow does not age it.
  elder(tr,rt,{surface:rootProbe},1,{
    compact:true,
    reach(src,ang,sway,len){
      let valid=.16;
      for(let i=1;i<=22;i++){
        const t=i/22,v=axis(ang+t*sway+.13*Math.sin(5*t)), S=(1-t)**3;
        const x=src[0]*S+v[0]*len*t,z=src[2]*S+v[2]*len*t;
        if(!rootProbe(x,z,.22-.12*t))break;
        valid=t;
      }
      return len*valid;
    }
  });
  const treeFirst=m.xyz, treeFace=m.num;
  for(let i=0;i<tr.xyz;i++){
    const j=i*STRIDE,d=tr.data,x=d[j],y=d[j+1],z=d[j+2],
      n=[a*d[j+3]-b*d[j+5],d[j+4],b*d[j+3]+a*d[j+5]];
    const c=[d[j+6],d[j+7],d[j+8]],low=1-S(.24,1.31,y);
    if(d[j+9]===WOOD&&low>0){c[0]*=1-.07*low;c[1]*=1+.07*low;c[2]*=1-.07*low}
    m.vertex([wx(x,z),oy+g*y,wz(x,z)],n,c,d[j+9],d[j+10],g*d[j+11]);
  }
  for(let j=0;j<tr.num;j+=3)m.tri(treeFirst+tr.idx[j],treeFirst+tr.idx[j+1],treeFirst+tr.idx[j+2]);
  for(let j=0;j<tr.lines.length;j+=8){
    const t=tr.lines;
    m.line([wx(t[j],t[j+2]),oy+g*t[j+1],wz(t[j],t[j+2])],[wx(t[j+4],t[j+6]),oy+g*t[j+5],wz(t[j+4],t[j+6])],t[j+3]);
  }
  // New vegetation grows only on the new soil, leaving the existing banks and
  // underwater flora untouched. The root flare has breathing room.
  const layout={edgeX:z=>edgeAt(z).p[0],width:shelfWidth};
  const r=rng((seed^0x536117)>>>0);
  let understory=0;
  for(let i=0;i<168;i++){
    const Z=mix(-7.95,6.85,r()),width=shelfWidth(Z),X=edgeAt(Z).p[0]-width*(.13+.77*r()),y=land(X,Z),
      gap=Math.hypot(X-ox,(Z-oz)*1.16),wet=fb(X*.59,.34,Z*.72);
    if(width<.8||gap<.86||!Number.isFinite(y)||habitatMask(X,Z,layout)||r()<.24-wet*.27)continue;
    const s=(.21+.41*r())*(.76+.32*wet),p=[X,y-.017,Z],c=lerp([.14,.28,.088],[.38,.46,.15],r());
    if(i%17===0&&gap>1.55)compoundFern(m,p,s*(.81+.35*r()),r,6);
    else {
      const tuft=[];
      for(let j=0;j<6;j++){const L=s*(.36+.61*r());tuft.push(bladeData(p,mul(unit(axis(j*2.4+r(),1.03+1.8*r())),L),L*.086,c,r,L*.15))}
      bladeTuft(m,tuft);
    }
    understory++;
  }
  const habitat=growRiparianHabitat(m,{...layout,surface:land,groundColor:color,anchor:[ox,oy,oz],seed,stage,growth:1});
  m.info.riverElder={name:'Hoàng Diệp',anchor:[ox,oy,oz],scale:g,yaw:fit.yaw,
    original:{vertices:start,triangles:faces/3},shelf:{vertices:treeFirst-start,triangles:(treeFace-faces)/3},
    tree:{vertices:tr.xyz,triangles:tr.num/3,leaves:tr.info.leaflets,fields:tr.info.fields,rootNetwork:tr.info.growthPaths},understory,habitat};
}
