import {abs,axis,clamp,cos,fb,LEAF,lerp,mul,max,min,PETAL,sin,smooth,sqrt,TAU} from './core.js';
import {Volume} from './volume.js';

// Lam Nang is a low benthic organism. Inflated spindle-like lobes share an
// attached runner and are steered downstream. Thick lobes, longitudinal
// reinforced ribs and true vents are sculpted in one tissue field.
const S=(a,b,t)=>smooth(a,b,t);
const smoothMin=(a,b,k)=>{const q=max(0,k-abs(a-b));return min(a,b)-q*q/(4*k)};
function spindle(foot,len,width,loft,lean,turn,phase,vented){
  const sn=sin(turn),cs=cos(turn);
  function path(t){
    const bend=lean*(t*t-.1*sin(Math.PI*t)),rise=loft*(S(0,.55,t)*(.94-.31*t)+.23*sin(t*Math.PI));
    return [foot[0]+len*t*sn+bend*cs,foot[1]+.054+rise,foot[2]+len*t*cs-bend*sn]
  }
  function point(t,v=0){const P=path(t);return [P[0]+v*cs,P[1],P[2]-v*sn]}
  function shape(x,y,z,detail=false){
    const X=x-foot[0],Z=z-foot[2],along=sn*X+cs*Z,t=along/len;
    if(t<-.19||t>1.17)return max(-t-.11,t-1.04)*len;
    const h=clamp(t),P=path(h),cross=(x-P[0])*cs-(z-P[2])*sn,
      f=(max(.001,sin(Math.PI*(.077+.923*h))))**.72,
      w=width*(.19+.81*f)*(.975+.085*sin(8.1*h+phase));
    if(abs(cross)>1.31*width)return abs(cross)-width;
    const lateral=cross/w,
      railAngle=lateral*13.5+phase+.63*sin(Math.PI*3*h)+h*.8,
      ridge=(.5+.5*cos(railAngle))**3,
      dy=y-P[1] - (.082*lateral*lateral+.032*lateral*sin(phase+4*h))*loft,
      D=(.055+width*.22*f)*(1+.21*ridge*S(.14,.37,h));
    const bulk=max((sqrt(lateral*lateral+(dy/D)**2)-1)*D,(-.073-t)*len,(t-.999)*len);
    // Flow windows pass through the entire body, not an alpha mask. The
    // warp introduces a soft articulated edge instead of a drilled cylinder.
    let hole=10;
    if(vented){
      const k=(h-.565)/.137,l=(cross-.13*w-.068*width*sin(13*h+phase))/(width*.235);
      hole=(sqrt(k*k+l*l)-1)*width*.20+.012*width*sin(28*h+8*l);
      if(vented===2){
        const k1=(h-.707)/.079,l1=(cross+.37*w+.038*width*cos(10*h+phase))/(width*.155);
        hole=min(hole,(sqrt(k1*k1+l1*l1)-1)*width*.145);
      }
    }
    const d=max(bulk,-hole);
    return detail?{d,h,ridge,lateral,cut:-hole>bulk-.009,dorsal:dy>0}:d
  }
  function probeVent(){
    // The exact analytic center of the dominant flow-window depression.
    const h=.565,w=width*(.19+.81*(max(.001,sin(Math.PI*(.077+.923*h))))**.72)*
      (.975+.085*sin(8.1*h+phase));
    return point(h,.13*w+.068*width*sin(13*h+phase))
  }
  return {shape,point,probeVent,foot,len,width,vented};
}

// There are no closed voids in this geometry: all intended flow windows
// communicate with outside water. Only remove microscopically sealed bubbles.
function cleanSpecks(vol){
 const {field:F,nx,ny,nz,nxy}=vol,seen=new Uint8Array(F.length),todo=new Int32Array(F.length);
 let largest=[],drop=0;
 function traverse(i,dry){
   let a=0,b=1;todo[0]=i;seen[i]=1;
   const hit=k=>{if(!seen[k]&&(F[k]>=0)===dry){seen[k]=1;todo[b++]=k}};
   while(a<b){
     const z0=todo[a++],x=z0%nx,y=Math.floor(z0%nxy/nx),z=Math.floor(z0/nxy);
     if(x>0)hit(z0-1);if(x<nx-1)hit(z0+1);
     if(y>0)hit(z0-nx);if(y<ny-1)hit(z0+nx);
     if(z>0)hit(z0-nxy);if(z<nz-1)hit(z0+nxy);
   }
   return b;
 }
 function remove(g){for(const k of g)F[k]=max(.0015,-F[k]);drop+=g.length}
 for(let i=0;i<F.length;i++)if(F[i]<0&&!seen[i]){
   const n=traverse(i,false),part=todo.slice(0,n);
   if(n>largest.length){remove(largest);largest=part}else remove(part)
 }
 seen.fill(0);if(F[0]>=0)traverse(0,true);
 let bubbles=0;
 for(let i=0;i<F.length;i++)if(F[i]>=0&&!seen[i]){F[i]=-max(.0015,F[i]);bubbles++}
 return {drop,bubbles}
}

// Resolve a sign checker across a lattice face before surface extraction;
// the visual profile is kept to within a sampling cell.
function resolveFaces({field:F,nx,ny,nz,nxy}){
 const spans=[1,nx,nxy],pairs=[[0,1],[0,2],[1,2]],inside=i=>F[i]<0;
 const split=(i,a,b)=>inside(i)===inside(i+a+b)&&inside(i+a)===inside(i+b)&&inside(i)!==inside(i+a);
 let total=0;
 for(let pass=0;pass<7;pass++){
   let edits=0;
   for(let z=1;z<nz-2;z++)for(let y=1;y<ny-2;y++)for(let x=1,i=z*nxy+y*nx+1;x<nx-2;x++,i++){
     for(const [q,r] of pairs){
       const U=spans[q],V=spans[r];
       if(!split(i,U,V))continue;
       let best=-1,score=1e6;
       for(const j of [i,i+U,i+V,i+U+V]){
         const init=F[j],change=init<0?max(.0008,-init*.17):-max(.0008,init*.17);
         let delta=0;
         for(const [p,q] of pairs)for(let k=0;k<4;k++){
           const a=spans[p],b=spans[q],v=j-(k&1?a:0)-(k&2?b:0),old=split(v,a,b);
           F[j]=change;delta+=Number(split(v,a,b))-Number(old);F[j]=init;
         }
         const rank=delta+.48*clamp(abs(init)/.1);
         if(rank<score){best=j;score=rank}
       }
       if(score<(pass<5?0:.44)){
         F[best]=(F[best]<0?1:-1)*max(.0008,abs(F[best])*.17);edits++
       }
     }
   }
   total+=edits;if(!edits){if(pass>=5)break;pass=4}
 }
 return total
}
const nearest=(V,p)=>{
 const [x,y,z]=p.map((v,i)=>Math.round((v-V.lo[i])/V.h));
 if(x<0||x>=V.nx||y<0||y>=V.ny||z<0||z>=V.nz)return V.h;
 return V.field[x+y*V.nx+z*V.nxy]
};
export function lamNang(m,bed,r,age=1,fit=null){
 const p=bed.surface(0,0);
 if(!p)return null;
 const climate=clamp(bed.humidity(...p)),G=.55+.45*age,theta=(r()-.5)*.29,
   loft=(.74+.21*r())*(.87+.19*climate)*G,L=(1.71+.42*r())*G,
   make=(x,z,len,w,h,dir,vented)=>{
     const foot=bed.surface(x,z);
     if(!foot)return null;
     foot[1]=p[1]+.032+(foot[1]-p[1])*.38;
     return spindle(foot,L*len,w*G,loft*h,(r()-.5)*.36,theta+dir,r()*TAU,vented)
   };
 const body=[
   make(.018,.04,1.0,.568,1.0,.10,2),
   make(-.18,.055,.81,.395,.74,-.83,1),
   make(.19,-.022,.75,.366,.67,.81,0),
   make(-.11,-.09,.48,.247,.37,-1.68,0),
   make(.11,-.114,.43,.252,.32,1.66,0)
 ].filter(Boolean);
 if(body.length<3)return null;
 const tendons=[],contact=[];
 for(let k=0;k<(fit?.roots??8);k++){
   const count=fit?.roots??8,turn=k*TAU/count+.37*r(),L=(.33+.49*r())*(.78+.22*age),
      arch=[[p[0],p[1]+.066,p[2],.112]],lateral=.29*(r()-.5);
   for(let j=1;j<=6;j++){
     const t=j/6,a=turn+lateral*t,x=p[0]+L*t*cos(a),z=p[2]+L*t*sin(a),v=bed.surface(x,z);
     if(!v)break;
     const R=max(.043,.093*(1-.61*t));
     arch.push([v[0],v[1]+.45*R-.72*R*S(.71,1,t),v[2],R]);
   }
   if(arch.length>=3){tendons.push(arch);contact.push(arch.at(-1).slice(0,3))}
 }
 for(const b of body){
   const q=b.point(.13);
   tendons.push([[p[0],p[1]+.033,p[2],.159],[b.foot[0],b.foot[1]+.118,b.foot[2],.153],[q[0],q[1],q[2],.137]]);
 }
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 function span(p,r){for(let i=0;i<3;i++){lo[i]=min(lo[i],p[i]-r[i]);hi[i]=max(hi[i],p[i]+r[i])}}
 for(const b of body)for(let j=-1;j<=11;j++)span(b.point(j*.1),[b.width+.13,.39,b.width+.13]);
 for(const t of tendons)for(const q of t)span(q,[q[3]+.12,q[3]+.13,q[3]+.12]);
 const V=new Volume(lo,hi,fit?.step??.041);
 const field=(x,y,z)=>body.reduce((now,b)=>smoothMin(now,b.shape(x,y,z),.069),.15);
 V.populate(field);
 for(const a of tendons)V.deposit(a,.078,m);
 let joined=resolveFaces(V);
 const {drop,bubbles}=cleanSpecks(V);
 if(drop||bubbles)joined+=resolveFaces(V);
 const first=m.xyz,index0=m.num;
 V.extract(m,([x,y,z],n)=>{
    let mate=null;
    for(const b of body){const b0=b.shape(x,y,z,true);if(typeof b0==='object'&&(!mate||b0.d<mate.d))mate=b0}
    const knots=fb(x*4.4,y*5.4,z*3.6),weather=.58+.41*knots+.08*n[1];
    if(!mate||mate.h<.066)return [mul([.217,.308,.248],weather+.39),LEAF,.80];
    const vein=S(.34,.79,mate.ridge),sage=S(.31,1,mate.h),
      dark=mate.dorsal?[.082,.25,.222]:[.153,.322,.267],
      light=lerp([.309,.506,.402],[.48,.557,.371],sage*.47),
      accent=[.62,.515,.267],rim=clamp((abs(mate.lateral)-.66)*.61+(mate.cut?.32:0)+mate.h**8*.28);
    const col=lerp(lerp(dark,light,.31+.51*vein+.12*sage),accent,rim);
    return [mul(col,.84+.20*weather),mate.cut?PETAL:LEAF,.51+.33*vein]
 });
 for(const b of body){
   let prev=null;
   for(let i=1;i<=13;i++){
     const u=i/14,q=b.point(u,b.vented?-.47*b.width:0);
     if(nearest(V,q)<0){if(prev)m.line(prev,q,.57);prev=q}else prev=null
   }
 }
 return m.info.lamNang={firstVertex:first,vertices:m.xyz-first,triangles:(m.num-index0)/3,
   organs:body.length,contact,environment:climate,joined,droppedSamples:drop,sealedCells:bubbles,
   vents:body.filter(b=>b.vented).map(b=>({point:b.probeVent(),open:nearest(V,b.probeVent())>0}))};
}
