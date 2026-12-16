// Geometry kernels. Metric coordinates, Y up, right-handed; independent of renderer.
export const TAU=Math.PI*2, {sin,cos,sqrt,abs,pow,exp,atan2,max,min,PI,floor}=Math;
export const clamp=(n,a=0,b=1)=>max(a,min(b,n)), mix=(a,b,k)=>a+(b-a)*k,
sCurve=t=>t*t*(3-2*t), smooth=(a,b,n)=>sCurve(clamp((n-a)/(b-a))),
add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
mad=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],
lerp=(a,b,s)=>[mix(a[0],b[0],s),mix(a[1],b[1],s),mix(a[2],b[2],s)],
dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
len=a=>sqrt(dot(a,a)),unit=a=>mul(a,1/(len(a)||1)),
axis=(angle,y=0)=>[cos(angle),y,sin(angle)],Y=[0,1,0],X=[1,0,0];
export function rng(s){
  let n=s>>>0;
  return ()=>{n=(n+0x6d2b79f5)|0;let h=Math.imul(n^n>>>15,1|n);h=h+Math.imul(h^h>>>7,61|h)^h;return ((h^h>>>14)>>>0)/4294967296};
}
function hash(x,y,z){
  let h=Math.imul(x,0x59b3b)+Math.imul(y,0x3f35f)+Math.imul(z,0x63c77);
  h=Math.imul(h^h>>>15,0x6783b521);
  return ((h^h>>>16)>>>0)/2147483648-1;
}
export function noise(x,y,z){
  let i=floor(x),j=floor(y),k=floor(z),u=sCurve(x-i),v=sCurve(y-j),w=sCurve(z-k);
  return mix(mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v),
             mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),u),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),v),w);
}
export function fb(x,y,z) {
  return noise(x,y,z)*.62+noise(x*2.23+44,y*2.31,z*2.13)*.26+noise(x*5.13,y*5.52+35,z*4.8)*.12;
}
// Catmull-Rom guide, channels include the cross-section radius.
export function curve(nodes,t){
  const f=clamp(t)*(nodes.length-1),i=floor(f),w=f-i;
  const a=nodes[max(0,i-1)],b=nodes[i],c=nodes[min(i+1,nodes.length-1)],d=nodes[min(i+2,nodes.length-1)];
  return b.map((p,k)=>p+.5*w*(c[k]-a[k]+w*(2*a[k]-5*p+4*c[k]-d[k]+w*(3*p-3*c[k]+d[k]-a[k]))));
}
export const WOOD=1,LEAF=2,ROCK=3,GEM=4,PETAL=5,BLOOM=6,MOSS=7;
export const STRIDE=12;
export class Mesh {
  constructor(){
    this.data=new Float32Array(STRIDE*8192); this.xyz=0;
    this.idx=new Uint32Array(49152); this.num=0;
    this.info={};this.lines=[];
  }
  vertex(p,n,col,type,density=1,flex=0){
    if(this.xyz*STRIDE===this.data.length){
      const q=new Float32Array(this.data.length*2);q.set(this.data);this.data=q;
    }
    const a=this.data, i=this.xyz*STRIDE;
    a[i]=p[0];a[i+1]=p[1];a[i+2]=p[2];a[i+3]=n[0];a[i+4]=n[1];a[i+5]=n[2];
    a[i+6]=col[0];a[i+7]=col[1];a[i+8]=col[2];
    a[i+9]=type;a[i+10]=density;a[i+11]=flex;
    return this.xyz++;
  }
  // Mark real internal growth paths and deposit lines for structural inspection.
  line(a,b,amount=1){this.lines.push(a[0],a[1],a[2],amount,b[0],b[1],b[2],amount)}
  tri(a,b,c){
    if(this.num===this.idx.length){const q=new Uint32Array(this.idx.length*2);q.set(this.idx);this.idx=q}
    this.idx[this.num++]=a; this.idx[this.num++]=b; this.idx[this.num++]=c;
  }
  quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}
  pt(k){const i=k*STRIDE,a=this.data;return [a[i],a[i+1],a[i+2]]}
  finish(){
    const data=this.data.slice(0,this.xyz*STRIDE),indices=this.idx.slice(0,this.num),lines=new Float32Array(this.lines);
    let lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
    for(let i=0;i<data.length;i+=STRIDE)for(let j=0;j<3;j++){
      lo[j]=min(lo[j],data[i+j]);hi[j]=max(hi[j],data[i+j]);
    }
    return {data,indices,lines,lo,hi,info:this.info};
  }
}

