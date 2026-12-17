// Same rest pose, topology, petiole and local coordinates at every distance.
// A and B are the two edges of a tapered petiole, turned a quarter-turn;
// their tetrahedral hull surrounds the base of the curved lamina.
// The 6 triangles of the lamina meet at an elevated ridge; quadratic
// margins are clipped in its own coordinates in both depth and colour.
import {CROWN_STRIDE} from './crown-continuity.js';
export const VERTICES=11,PACK=36;
const tris=[
  0,1,2, 1,0,3, 0,2,3, 1,3,2,    // petiole
  4,7,5, 7,8,5, 8,6,5,            // right wing
  4,5,9, 9,5,10, 10,5,6           // left wing
];
const station=[0,0,0,0,0,.5,1,.25,.75,.25,.75];
const side=[1,-1,1,-1,0,0,0,1,1,-1,-1];
const quant=(a,s=255)=>Math.round(Math.max(0,Math.min(a,1))*s);
const phase=x=>Math.round(32767*(x/Math.PI-2*Math.round(x/(2*Math.PI))));
export function bakeCrown(a){
  const count=a.length/CROWN_STRIDE;
  const buffer=new ArrayBuffer(count*VERTICES*PACK),P=new Float32Array(buffer),
    N=new Int16Array(buffer),C=new Uint8Array(buffer),Q=new Int8Array(buffer);
  const indices=new Uint32Array(count*tris.length);
  let v=0,h=0,first=0;
  for(let j=0;j<a.length;j+=CROWN_STRIDE){
    const ax=a[j],ay=a[j+1],az=a[j+2],flex=a[j+3],
     dx=a[j+4],dy=a[j+5],dz=a[j+6],p=a[j+7],
     bx=a[j+8],by=a[j+9],bz=a[j+10],K=a[j+11],
     nx=a[j+12],ny=a[j+13],nz=a[j+14],twist=a[j+15],
     W=a[j+19],R=a[j+20],cup=.113+.134*(1-W),
     phaseA=phase((ax+dx)*1.27+(ay+dy)*.84+(az+dz)*.73),
     phaseB=phase((ax+dx)*2.3+(az+dz)*3.73),
     r=quant(a[j+16]/2),g=quant(a[j+17]),b=quant(a[j+18]),swatch=quant(W);
    for(let i=0;i<VERTICES;i++,v+=PACK){
      const s=side[i],u=station[i];
      let t,x,z,X,Y,Z;
      if(i<4){
        const collar=i<2,U=collar?.912:-.41,V=collar?.41:.912,
          rad=R*(collar?1.39:.885);
        t=collar?0:p+.024;
        x=s*rad*U;z=K*t*(1-t)+s*rad*V;
        X=s*(bx*U+nx*V)+nx*.09;
        Y=s*(by*U+ny*V)+ny*.09;
        Z=s*(bz*U+nz*V)+nz*.09;
      }else{
        t=p+(1-p)*u;
        const skew=(W-.5)*.22+(K-.83)*.39*(t-.5),q=1+s*skew;
        x=s*2/(q+Math.sqrt(q*q+4*(.06+.13*twist)));
        z=K*t*(1-t)+twist*(t-.5)*x-cup*x*x;
        if(i===5)z+=.057+.29*R;
        if(i===4)z=K*t*(1-p-.024);
        const dt=K*(1-2*t)+twist*x,ds=twist*(t-.5)-2*cup*x-.063*s,
          tx=dx+nx*dt,ty=dy+ny*dt,tz=dz+nz*dt,
          sx=bx+nx*ds,sy=by+ny*ds,sz=bz+nz*ds;
        X=sy*tz-sz*ty;Y=sz*tx-sx*tz;Z=sx*ty-sy*tx;
      }
      const l=32767/Math.sqrt(X*X+Y*Y+Z*Z);
      P[v/4]=ax+t*dx+x*bx+z*nx;
      P[v/4+1]=ay+t*dy+x*by+z*ny;
      P[v/4+2]=az+t*dz+x*bz+z*nz;
      P[v/4+3]=t*flex;
      N[v/2+8]=Math.round(X*l);N[v/2+9]=Math.round(Y*l);N[v/2+10]=Math.round(Z*l);
      N[v/2+11]=Math.round(K*16000);
      N[v/2+12]=phaseA;N[v/2+13]=phaseB;
      C[v+28]=r;C[v+29]=g;C[v+30]=b;C[v+31]=swatch;
      Q[v+32]=i<4?(i<2?-64:8):Math.round(64*u);
      Q[v+33]=i<4?0:s;
      Q[v+34]=i<4?1:0;
      Q[v+35]=Math.round(twist*400);
    }
    for(let k=0;k<tris.length;k++)indices[h++]=first+tris[k];
    first+=VERTICES;
  }
  return {vertices:C,indices,count};
}
