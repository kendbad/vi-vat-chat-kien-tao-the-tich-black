import {STRIDE,clamp,mix,abs,min,max,floor,sqrt,unit,dot,lerp,add,mul,len,sub,curve} from './core.js';
const CORNERS=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
const EDGES=[];
for(let i=0;i<8;i++) for(let k of [1,2,4])if(!(i&k))EDGES.push([i,i+k]);
// Temporary volume around ONE specimen. Negative inside. Compact active cells for
// extraction, no global voxel grid, no per-channel draw calls.
export class Volume {
  constructor(lo,hi,step){
    this.lo=lo;this.h=step;
    const [nx,ny,nz]=hi.map((v,k)=>Math.ceil((v-lo[k])/step)+1);
    Object.assign(this,{nx,ny,nz,nxy:nx*ny});
    this.field=new Float32Array(nx*ny*nz).fill(2*step);
  }
  populate(fn){
    const {nx,ny,nz,h,lo,field}=this;
    let i=0;
    for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let l=0;l<nx;l++){
      field[i++]=fn(lo[0]+l*h,lo[1]+j*h,lo[2]+k*h);
    }
  }
  // Swept growth history: accumulate distance to the whole trajectory (not
  // joined end-caps), then smooth-min at bifurcations. A sparse working set
  // prevents blending a path with itself at every sample.
  deposit(nodes,blend,mesh){
    const {nx,ny,nz,nxy,h,lo,field}=this;
    if(!this.tmp)this.tmp=new Float32Array(field.length).fill(1000);
    const temp=this.tmp,changed=[];
    let a=nodes[0],n=(nodes.length-1)*4;
    for(let j=1;j<=n;j++){
      const b=curve(nodes,j/n),dr=b[3]-a[3];
      const D=max(a[3],b[3])+2*h+blend+.03;
      const x0=max(0,floor((min(a[0],b[0])-lo[0]-D)/h)),x1=min(nx-1,Math.ceil((max(a[0],b[0])-lo[0]+D)/h));
      const y0=max(0,floor((min(a[1],b[1])-lo[1]-D)/h)),y1=min(ny-1,Math.ceil((max(a[1],b[1])-lo[1]+D)/h));
      const z0=max(0,floor((min(a[2],b[2])-lo[2]-D)/h)),z1=min(nz-1,Math.ceil((max(a[2],b[2])-lo[2]+D)/h));
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],inv=1/(dx*dx+dy*dy+dz*dz+1e-9);
      for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++){
        const pz=lo[2]+z*h-a[2],py=lo[1]+y*h-a[1],yz=dy*py+dz*pz;
        let i=y*nx+z*nxy+x0;
        for(let x=x0;x<=x1;x++,i++){
          const px=lo[0]+x*h-a[0],t=clamp((dx*px+yz)*inv),
          rx=px-dx*t,ry=py-dy*t,rz=pz-dz*t;
          const d=sqrt(rx*rx+ry*ry+rz*rz)-(a[3]+dr*t);
          if(d<temp[i]){if(temp[i]===1000)changed.push(i);temp[i]=d}
        }
      }
      mesh.line(a,b,clamp((a[3]+b[3])*.48,.16,1));
      a=b;
    }
    for(const i of changed){
      const s=field[i],t=temp[i],w=max(0,blend-abs(s-t));
      field[i]=min(s,t)-w*w/(4*blend);
      temp[i]=1000;
    }
  }
  displace(fn){
    const {nx,nxy,h,lo,field}=this;
    for(let i=0;i<field.length;i++)if(field[i]<1.96*h)
      field[i]=fn(lo[0]+i%nx*h,lo[1]+floor(i% nxy/nx)*h,lo[2]+floor(i/nxy)*h,field[i]);
  }
  extract(mesh,material){
    const {nx,ny,nz,nxy,h,lo,field}=this;
    const start=performance.now(),i0=mesh.xyz,f0=mesh.num;
    const off=[0,1,nx,1+nx,nxy,nxy+1,nxy+nx,nxy+nx+1];
    const index=new Int32Array(nx*ny*nz),s=new Float32Array(8),neighbors=[1,nx,nxy];
    let occupied=0,seam=0;
    for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++){
      let i=z*nxy+y*nx;
      for(let x=0;x<nx-1;x++,i++){
        const first=field[i]<0;
        if(first){occupied++;if(x===0||y===0||z===0||x>=nx-2||y>=ny-2||z>=nz-2)seam++}
        if((field[i+1]<0)===first&&(field[i+nx]<0)===first&&(field[i+nxy]<0)===first&&
           (field[i+nx+1]<0)===first&&(field[i+nxy+1]<0)===first&&(field[i+nxy+nx]<0)===first&&(field[i+nxy+nx+1]<0)===first)continue;
        let cx=0,cy=0,cz=0,ne=0;
        for(let k=0;k<8;k++)s[k]=field[i+off[k]];
        for(const [a,b] of EDGES){
          if((s[a]<0)===(s[b]<0))continue;
          const u=s[a]/(s[a]-s[b]),p=CORNERS[a],q=CORNERS[b];
          cx+=mix(p[0],q[0],u);cy+=mix(p[1],q[1],u);cz+=mix(p[2],q[2],u);ne++;
        }
        const p=[lo[0]+(x+cx/ne)*h,lo[1]+(y+cy/ne)*h,lo[2]+(z+cz/ne)*h];
        const n=unit([s[1]-s[0]+s[3]-s[2]+s[5]-s[4]+s[7]-s[6],
          s[2]-s[0]+s[3]-s[1]+s[6]-s[4]+s[7]-s[5],s[4]-s[0]+s[5]-s[1]+s[6]-s[2]+s[7]-s[3]]);
        const [col,kind,density]=material(p,n);
        const a=mesh.vertex(p,n,col,kind,density);
        index[i]=a;
        for(let k=0;k<3;k++){
          if((s[1<<k]<0)===first)continue;
          if((x===0&&k!==0)||(y===0&&k!==1)||(z===0&&k!==2))continue;
          const u=neighbors[(k+1)%3],v=neighbors[(k+2)%3],
                b=index[i-u],c=index[i-u-v],d=index[i-v];
          if(first)mesh.quad(a,b,c,d);else mesh.quad(a,d,c,b);
        }
      }
    }
    if(!mesh.info.fields)mesh.info.fields=[];
    mesh.info.fields.push({cells:[nx,ny,nz],step:h,occupied,voxelVolume:occupied*h**3,
      boundarySamples:seam,vertices:mesh.xyz-i0,triangles:(mesh.num-f0)/3,extractMs:performance.now()-start});
  }
}

