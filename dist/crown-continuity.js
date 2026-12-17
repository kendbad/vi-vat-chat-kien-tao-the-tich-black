// Hoàng Diệp • a single growth record per organ, not camera-selected mesh
// replacements. Five vectors and a stem radius. Positions remain in world units.
// The axes are affine: origin + t * D + x * B + z * N. t = 0 at the twig,
// t = 1 at the tip. t,x are also the intrinsic material coordinates.
import {add,mul,mad,cross,unit,len,sin,cos,TAU} from './core.js';
export const CROWN_STRIDE=21;
export function galleryLeaf(m,p,d,w,color,[a,b,c,f],hostRadius,vine=false){
  if(!m.crown){
    m.crown=new Float32Array(CROWN_STRIDE*34000);
    m.crownLength=0;m.vineLeaves=0;
  }
  if(m.crownLength===m.crown.length){
    const more=new Float32Array(m.crownLength*2);more.set(m.crown);m.crown=more;
  }
  const L=len(d),along=unit(d),side=unit(cross(along,[a*.42-.21,1,b*.38-.19])),
    rawUp=cross(side,along),turn=(c-.5)*1.36,
    up=add(mul(rawUp,cos(turn)),mul(side,sin(turn))),across=cross(along,up),
    neck=.153+.079*a,tilt=.30*(b-.5),topX=.096*sin(f*TAU+.3),
    bend=w>.051&&w/L>.189?-.18-.21*f:.078-.129*f,
    topZ=.074+(.47+.22*sin(a*TAU))*(1-neck)+tilt*topX+bend,
    D=mad(mad(d,across,w*topX),up,w*topZ),
    B=mul(across,w*(.805+.125*c)),N=mul(up,w);
  // Stem attachment, apex, dimensions, twist and colour are decided *once*
  // by growth. No camera position, allocation slot or time enters the seed.
  m.crown.set([
    p[0],p[1],p[2],.079*L,
    ...D,neck,...B,.45+1.18*f,...N,.62*(b-.5),
    ...color,.5*(a+c),
    // A tiny distal twig cannot support a broad cylindrical socket.
    // Radius is in the leaf's transverse units, limited by its own twig.
    Math.min(.047+.013*c,.519*hostRadius/w)
  ],m.crownLength);
  m.crownLength+=CROWN_STRIDE;
  if(vine)m.vineLeaves++;
}
export function finishCrown(m,out){
  if(!m.crown)return;
  out.crown=m.crown.slice(0,m.crownLength);
  out.info.vineLeaflets=m.vineLeaves;
  out.info.crownCount=out.crown.length/CROWN_STRIDE;
  if(out.info.crownCount!==out.info.leaflets+m.vineLeaves)throw Error('Hoàng Diệp: số phiến không khớp');
  // Include the mature tip and both shoulders in the default framing.
  const a=out.crown;
  for(let i=0;i<a.length;i+=CROWN_STRIDE)for(let j=0;j<3;j++){
    const u=i+j,A=a[u],D=a[u+4],B=a[u+8],N=a[u+12],s=A+.56*D+.21*N;
    out.lo[j]=Math.min(out.lo[j],A,A+D,s-Math.abs(B));
    out.hi[j]=Math.max(out.hi[j],A,A+D,s+Math.abs(B));
  }
}
