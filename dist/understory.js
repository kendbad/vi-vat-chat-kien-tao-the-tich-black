// Standalone Hoàng Diệp: low organs on existing rooted sites only.
// Tufts spend the same V11 faces; no new particles, cards, textures or taps.
import {LEAF,X,Y,TAU,PI,add,sub,mad,mul,dot,len,unit,cross,min,lerp,axis,curve,sin,cos} from './core.js';
import {growOrgan} from './organs.js';
import {bladeData} from './botany.js';

const grass={bow:.92,lateral:.26,width:1,fold:.25,soft:.84,stages:[.164,.515],
             neck:.205,broad:.94,mid:[.305,.518,.551,.411],wings:[.88,.84]},
  pinna={bow:.72,lateral:.41,width:1,fold:.17,soft:.49,stages:[.192,.568],
             neck:.145,broad:.91,mid:[.384,.566,.646,.458],wings:[.89,.72]},
  epiphyte={bow:1.13,lateral:.38,width:1.045,fold:.31,soft:.56,stages:[.23,.581],
             neck:.226,broad:.937,mid:[.367,.581,.631,.439],wings:[.947,.84]};
const rail3=[[1,-.30],[0,1],[-1,-.27]];
const rail4=[[1,.10],[0,1],[-1,-.095],[0,-1]];
function frame(d,side,turn){
 let u=unit(mad(side,d,-dot(side,d)));
 if(len(u)<.5)u=unit(cross(d,Math.abs(d[1])<.9?Y:X));
 const v=cross(d,u),r=mad(mul(u,cos(turn)),v,sin(turn));
 return [r,cross(d,r)];
}
function body(m,a,shape,n){
 const {p,d,dir,up,color,roll,rho,L}=a,side=cross(up,dir),
     w=min(a.w*shape.width,shape===pinna?L*.38:shape===grass?L*.147:L*.31),
     curveLift=min(w*shape.bow,L*.095),tip=add(p,d),flex=min(a.flex,L*.19),
     path=t=>{
       if(t<=0)return p;if(t>=1)return tip;
       const k=sin(PI*t),bend=curveLift*k*(.38+.68*t),
         curl=shape.lateral*roll*w*k*(.19+t);
       return mad(mad(mad(p,d,t),up,bend),side,curl)
     };
 const pts=[p,tip],approx=[unit(sub(p,path(.032))),unit(sub(tip,path(.967)))],
      tones=[.86,1.008],span=[0,1],indices=[];
 const emit=(point,axis,t,f)=>{pts.push(point);approx.push(axis);tones.push(f);span.push(t)};
 if(n===4){
   // Basal juvenile: two unequal depths above its guide, tied to the
   // same buried origin, so the visible edge is a narrow folded sheath.
   const t0=shape===grass?.293:.394,t1=shape===grass?.457:.568,
    varA=w*(shape===epiphyte?.58:.49),varB=varA*(.80-.12*roll);
   emit(mad(mad(path(t0),side,varA),up,w*.46),unit(mad(side,up,.57)),t0,1.035);
   emit(mad(mad(path(t1),side,-varB),up,w*.38),unit(mad(mul(side,-1),up,.47)),t1,.971);
   indices.push([0,3,2],[1,2,3],[0,2,1],[0,1,3]);
 }else{
   const rings=n===12?2:1,N=n===12?3:4,rows=[];
   for(let i=0;i<rings;i++){
     const first=pts.length;rows.push(first);
     for(let k=0;k<N;k++){
       const [W,T]=(rings===2?rail3:rail4)[k],
         t=rings===2?shape.stages[i]:shape.mid[k]+.028*W*roll,
         v=path(t),tan=unit(sub(path(t+.014),path(t-.014))),
         [u,uu]=frame(tan,side,shape.soft*roll*t*(.45+.55*t)),
         band=rings===2?(i===0?shape.neck:shape.broad):1,
         grip=rings===2&&i===0,
         thick=shape.fold*(grip?1.17:1),
         align=grip?.19:W>0?shape.wings[0]:shape.wings[1],
         lateral=w*W*band*(align+.057*W*roll),
         mantle=w*(T*thick+.067*W*W*(t-.37));
       const guide=unit(mad(mad(mul(u,W),uu,T),tan,grip?-.13:.063));
       // Geometry has the raised centre rail. Tint is only the slight
       // cuticle difference, not a painted-on vein or ambient mask.
       emit(mad(mad(v,u,lateral),uu,mantle),guide,t,
         (T>.5?1.067:T<-.5?.945:.993)*(grip?.965:1));
     }
   }
   const A=rows[0],B=rows[rings-1];
   for(let k=0;k<N;k++){
     const j=(k+1)%N;
     indices.push([0,A+j,A+k],[B+k,B+j,1]);
     if(rings===2)indices.push([A+k,A+j,B+j],[A+k,B+j,B+k]);
   }
 }
 // Smooth geometric shading: the same local sector normals produce the
 // diffuse response on the real shell in both natural and neutral modes.
 const N=pts.map(()=>[0,0,0]);
 for(const [i,j,k] of indices){
   const u=unit(cross(sub(pts[j],pts[i]),sub(pts[k],pts[i])));
   for(const v of [i,j,k])N[v]=add(N[v],u);
 }
 const first=m.xyz;
 for(let i=0;i<pts.length;i++){
   const n=unit(lerp(unit(N[i]),approx[i],i<=1?.21:.49)),t=span[i];
   m.vertex(pts[i],n,mul(color,tones[i]),LEAF,rho*(1-.25*t),flex*t*t);
 }
 for(const [i,j,k] of indices)m.tri(first+i,first+j,first+k);
}
function tuft(m,leaves,shape){
 // Keep the original distribution 12/8/4 so grazing angles do not trade
 // coverage for counts. Sorting is by the already generated lengths only.
 const rank=leaves.map((_,i)=>i).sort((a,b)=>leaves[b].L-leaves[a].L||a-b),
   big=leaves.length>=12?3:2,faces=new Uint8Array(leaves.length).fill(8);
 for(let i=0;i<big;i++){faces[rank[i]]=12;faces[rank.at(-1-i)]=4}
 for(let i=0;i<leaves.length;i++)body(m,leaves[i],shape,faces[i]);
}
export const shadedGrass=(m,a)=>tuft(m,a,grass);
export const woodyEpiphytes=(m,a)=>tuft(m,a,epiphyte);
export function layeredFern(m,base,h,r,detail){
 // Keep the actual curved rachis centre, original five fronds and paired
 // leaf locations. A longer lower lamina has a visible small petiolule;
 // the diminishing distal lamina bends rather than folding like paper.
 const seed=TAU*r();
 for(let k=0;k<5;k++){
   const a=k*2.4+seed,dir=axis(a),side=axis(a+1.57),size=h*(.66+r()*.51),
     point=t=>mad(mad(base,dir,t*size*(1-k*.08)),Y,size*(t*(1.3+k*.13)-t*t));
   const nodes=Array.from({length:5},(_,j)=>[...point(j/4),size*(.018-j*.0039)]);
   const spine=t=>curve(nodes,t),pairs=min(3,detail),sections=9-pairs;
   growOrgan(m,spine,(t,c,s,a)=>{const w=spine(t)[3]*(1+.058*sin(3*a+4*t));return [w,w,0]},
     sections,4,X,t=>mul([.49,.56,.23],.81+.23*t),LEAF,.75,0);
   for(let j=1;j<=detail;j++){
     const t=.12+.85*j/detail,width=size*(1-t*t)*(.16+.03*r()),
       col=lerp([.07,.24,.19],[.63,.73,.23],t*(.56+.3*r())),i=Math.floor(t*sections),
       root=lerp(spine(i/sections),spine((i+1)/sections),t*sections-i),origin=point(t);
     for(const s of [1,-1]){
       const ray=mad(mad(mul(dir,width*.5),side,s*width),Y,width*(.42+.27*sin(t*4))),
         d=sub(add(origin,ray),root),w=min(size*(.036-.013*t),len(d)*.36);
       body(m,bladeData(root,d,w,col,r,min(h*.017,len(d)*.30)),pinna,j<=pairs?12:8)
     }
   }
 }
}
