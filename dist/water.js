import {rng,clamp,mix,smooth,noise,fb,mad,mul,unit,axis,cross,len,ROCK,LEAF,WOOD,Y,TAU} from './core.js';
import {flower} from './organs.js';
import {headwater,HEAD_LENGTH} from './headwater-shape.js';
import {bladeData,bladeTuft,reedBlade,lowStem,compoundFern} from './botany.js';

export const Z_MIN=-11.6,Z_MAX=11.8, WATER=8;
export const PRESET_NAMES=['Toàn lòng khe','Lướt ngấn nước','Dưới mặt nước','Ghềnh đá','Thượng nguồn'];
const gauss=(x,w)=>Math.exp(-(x*x)/(w*w)),s=(a,b,x)=>smooth(a,b,x);
const frac=x=>x-Math.floor(x);
// Analytic wet cross-sections; no dependence on renderer, camera, or clock.
export function section(z,seed=2609,stage=1){
  const a=frac(seed*.01697)*2-1;
  const cx=.84+1.79*Math.sin(z*.227+.6+a*.2)-.53*Math.sin(z*.51+a*.42);
  const pool=gauss(z-3.03,4.43),enter=gauss(z+9.6,2.15);
  const w=(.95+3.68*pool+.66*enter-.26*gauss(z+5.3,1.3))*(.79+.21*stage)*(1-.105*gauss(z+5.05,.28));
  const water=.22+.056*(Z_MAX-z)/(Z_MAX-Z_MIN)
    +.24*(1-s(-9.72,-8.6,z))+.44*(1-s(-7.2,-6.1,z))+1.33*(1-s(-5.28,-4.81,z))
    +.095*stage;
  const deepest=(.27+2.59*pool+.44*enter+.11*gauss(z+4.9,1.13))*(.57+.43*stage);
  return {cx,w,water,deepest,pool,enter,seed:a};
}
// u is a lateral coordinate across the stream, -1..1 between actual banks.
// Curvature, bars and rock grooves influence bathymetry without shifting topology.
export function edge(z,p,side){
  return p.w*(1+.088*noise(z*.85,side*3.6,p.seed)+.044*Math.sin(2.3*z+3.2*side));
}
export function crossPoint(z,u,p){
  const sign=u<0?-1:1,a=Math.abs(u);
  const x=p.cx+sign*(edge(z,p,sign)*Math.min(a,1)+bankSpan(z,p,sign)*Math.max(0,a-1));
  const radial=(1-a*a);
  const bars=fb(x*.78,1.3,z*.74+p.seed)*.39+.061*Math.sin(x*3.2-z*2.3);
  const shelf=s(.58,.91,a),deep=p.deepest*(radial*.19+Math.max(0,radial)**1.62*.81);
  const shape=Math.max(Math.max(0,radial)*.036,deep+Math.max(radial,0)*bars*(.45+.55*shelf));
  const dry=Math.max(0,a-1);
  const near=1-s(0,.162,dry),wide=s(.05,.74,dry);
  const arch1=gauss(z+7.65,2.46),arch2=gauss(z-.12,3.3),arch3=gauss(z-7.57,2.29);
  const crest=sign<0?.67+2.03*arch1+1.21*arch2+.19*arch3:.39+2.07*arch1+.32*arch2+.47*arch3;
  const ridge=1.02+.38*fb(x*.31,.1,z*.42)+.11*Math.sin(x*.8+z*1.03)+.27*noise(x*.66,z*.59,1);
  const terraces=.28*Math.sin(wide*12.5+noise(x*.39,z*.36,p.seed)*3.3+z*.3);
  const roll=1-.65*s(1.56,1.86,a);
  const sculpt=Math.max(.08,crest*ridge+terraces)*wide*roll
    +dry*.43+(.13+.089*noise(x*1.54,.37,z*1.5))*Math.sin(dry*Math.PI*.6)
    +.19*(1-Math.exp(-4.5*dry))+.10*near*dry;
  const notch=(.085*Math.cos(3.8*u+.69)+.028*Math.sin(10.7*u-.88)+.016*Math.sin(17.62*u+p.seed))*Math.max(0,1-u*u);
  const surface=p.water+1.33*(s(-5.28,-4.81,z)-s(-5.28,-4.81,z-notch));
  const elevation=a<1?surface-shape:surface+sculpt;
  return {x,y:elevation,z,water:surface,depth:Math.max(0,surface-elevation),u,wet:a<1};
}
function bankSpan(z,p,side){
  return (2.10+.91*gauss(z+5.1,3.8)+.91*gauss(z-6.86,4.4)-.54*p.pool)
       *(1+.13*Math.sin(z*.72+side*.71)+.077*noise(z*.73,side,1));
}
const headProbeCache=new Map();
export function probe(x,z,seed=2609,stage=1){
  if(z<Z_MIN&&z>=Z_MIN-HEAD_LENGTH){
    const key=seed+'/'+stage;
    let ext=headProbeCache.get(key);
    if(!ext){ext=headwater(seed,stage,Z_MIN,section,crossPoint);headProbeCache.set(key,ext);if(headProbeCache.size>5)headProbeCache.delete(headProbeCache.keys().next().value);}
    const q=ext.byPosition(x,z);if(q)return q;
  }
  const p=section(z,seed,stage),dx=x-p.cx,side=dx<0?-1:1,e=edge(z,p,side);
  const u=side*(Math.abs(dx)<=e?Math.abs(dx)/e:1+(Math.abs(dx)-e)/bankSpan(z,p,side));
  const pt=crossPoint(z,u,p);
  return {...pt,wet:pt.wet&&z>=Z_MIN&&z<=Z_MAX,pool:p.pool};
}
export function wetness(pos,seed=2609,stage=1){
  const q=probe(pos[0],pos[2],seed,stage);
  if(!q.wet||pos[1]<q.y-.11)return 0;
  return s(-.032,.075,q.water-pos[1])*s(.004,.10,q.depth);
}
export const submerged=(pos,seed,stage)=>wetness(pos,seed,stage)>.5;
function getView(seed,stage,preset){
  if(preset===0)return {eye:[10.8,19.1,28.05],at:[-1.7,3.15,-.75]};
  if(preset===4){
    const {cx,water}=section(Z_MIN,seed,stage);
    return {eye:[cx+5.65,water+5.58,Z_MIN+6.05],at:[cx-.09,water+3.58,Z_MIN-4.75]};
  }
  if(preset===1){
    const z=8.76,p=section(z,seed,stage);
    return {eye:[p.cx-.30*p.w,p.water+.23,z],at:[.14,section(-4.4,seed,stage).water+.41,-4.4]};
  }
  if(preset===2){
    const z=5.81,p=section(z,seed,stage);
    return {eye:[p.cx-1.18,p.water- .93,z],at:[p.cx-.58,p.water-.38,-1.2]};
  }
  const z=-1.51,p=section(z,seed,stage),fall=section(-5.09,seed,stage);
  return {eye:[p.cx+.04,p.water+.89,z],at:[fall.cx,fall.water-.045,-5.09]};
}
export const waterView=getView;

// 1-D controlled test: fixed flux through each cross-section, with
// A estimated from the same bottom and edge samples as the visible channel.
export function flowMeter(z,seed=2609,stage=1){
 const p=section(z,seed,stage),n=48;
 let prev=crossPoint(z,-1,p),area=0;
 for(let i=1;i<=n;i++){
   const pt=crossPoint(z,-1+i*2/n,p);
   area+=(prev.depth+pt.depth)*.5*(pt.x-prev.x);
   prev=pt;
 }
 const discharge= .32+.98*stage;
 return {area,discharge,speed:discharge/Math.max(.000001,area)};
}

function rockShape(m,r,pos,rx,ry,rz,wet,angle){
 const n=11+Math.floor(rx*5),kN=9,base=m.xyz,phase=TAU*r(),
       sideA=Math.cos(angle),sideB=Math.sin(angle),
       tilt=[(r()-.5)*.54,(r()-.5)*.46];
 const rockPoint=(k,j)=>{
   let phi=-Math.PI*.5+Math.PI*k/kN,a=j*TAU/n,
       q=Math.cos(phi),v=Math.sin(phi);
   const local=.99+.15*Math.sin(a*3.0+phase)*q+.069*Math.sin(a*5+v*4+phase)+.063*noise(a*1.83,v*4,phase);
   let t=q**.71*local,sx=t*Math.cos(a),sz=t*Math.sin(a);
   let groove=.19*Math.sin(v*10+sx*1.8+sz*.45)+.035*Math.sin(sx*15+v*7),g=1+groove*(q*.38);
   sx=sx*g+tilt[0]*v;
   sz=sz*g+tilt[1]*v;
   return [pos[0]+rx*sx*sideA-rz*sz*sideB,
     pos[1]+ry*(v+.11*q*Math.sin(2*a+phase)),
     pos[2]+rx*sx*sideB+rz*sz*sideA]
 };
 const hue=r();
 for(let k=0;k<=kN;k++)for(let j=0;j<n;j++){
   const p=rockPoint(k,j),di=rockPoint(k,j+1),dk=rockPoint(Math.min(k+1,kN),j),dm=rockPoint(Math.max(k-1,0),j);
   let N=unit(cross(dk.map((x,i)=>x-dm[i]),di.map((x,i)=>x-p[i])));
   if(len(N)<.05)N=[0,k===0?-1:1,0];
   let spall=clamp(.52+.34*fb(p[0]*3,p[1]*4.8,p[2]*3)+.11*Math.sin(p[1]*11+p[0]*.7+phase));
   let dry=1-wet, cap=s(.18,.72,N[1])*(dry*.6+.4), color=[
      (.20+.30*spall+hue*.035)*(1-.25*wet),
      (.21+.28*spall+hue*.037)*(1-.17*wet),
      (.19+.23*spall+hue*.06)*(1-.13*wet)
   ];
   if(cap)color=color.map((x,i)=>mix(x,[.225,.344,.144][i],cap*.45));
   m.vertex(p,N,color,ROCK,.78)
 }
 for(let k=0;k<kN;k++)for(let j=0;j<n;j++){
   let a=base+k*n+j,b=base+k*n+(j+1)%n;
   m.quad(a,a+n,b+n,b)
 }
}
export function creek(m,r,seed,stage){
 // All wet bed and surface cells share the same exact XZ vertices and
 // diagonals. This prevents two independent interpolants cutting through
 // each other on a steep cascade even though their sampled data agree.
 const NuW=64,bankCols=28,Nu=NuW+2*bankCols,reach=1.86,start=m.xyz;
 const zs=Array.from({length:215},(_,i)=>mix(Z_MIN,Z_MAX,i/214));
 for(let j=0;j<27;j++)zs.push(mix(-5.71,-4.39,j/26));
 zs.sort((a,b)=>a-b);
 const Nz=zs.length-1,NzW=Nz,
       ring=(Nu+1),pAt=(t,z)=>crossPoint(z,t,section(z,seed,stage)),
       us=Array.from({length:Nu+1},(_,i)=>i<bankCols?mix(-reach,-1,i/bankCols):
         i>bankCols+NuW?mix(1,reach,(i-bankCols-NuW)/bankCols):-1+(i-bankCols)*2/NuW),
       normals=(u,z)=>{
         const pb=pAt(u-.003,z),pa=pAt(u+.003,z),pc=pAt(u,z-.037),pd=pAt(u,z+.037);
         return unit(cross([pd.x-pc.x,pd.y-pc.y,pd.z-pc.z],[pa.x-pb.x,pa.y-pb.y,pa.z-pb.z]));
       };
 for(let j=0;j<=Nz;j++){
   const z=zs[j],prof=section(z,seed,stage);
   for(let i=0;i<=Nu;i++){
     const u=us[i],{x,y,depth}=crossPoint(z,u,prof),n=normals(u,z);
     const q=fb(x*.95,y*1.92,z*.91),warm=.56+.2*Math.sin(x*.42+z*.72)+q*.39,
       grain=.64+mClamp(.27*noise(x*3.3,y*.88,z*3.64),-.2,.33),
       bank=Math.max(0,Math.abs(u)-1),dry=s(.003,.54,bank),old=s(.55,.92,n[1]);
     // Exposed rock shoulders and sediment in the water are rendered with the
     // same surface shader; color is only a material change, not water.
     const tin0=depth>.015?
       [.28+.23*warm,.303+.196*warm,.235+.19*warm]:
       [.27+.22*warm,.254+.25*warm,.191+.26*warm];
     const moss=clamp((.38+.69*q+.71*old)*dry-.23);
     const c=tin0.map((c,k)=>mix(c*grain*(1-.24*(1-dry)),[.223,.326,.083][k],moss));
     m.vertex([x,y,z],n,c,ROCK,.58+.21*grain+.19*(1-n[1]))
   }
 }
 function bedID(i,j){return start+j*ring+i}
 for(let j=0;j<Nz;j++)for(let i=0;i<Nu;i++){
  const a=bedID(i,j);m.quad(a,a+ring,a+ring+1,a+1)
 }
 // Close the specimen's external sides and dark bottom (not the wet perimeter).
 const rim=[];
 for(let i=0;i<=Nu;i++)rim.push(bedID(i,0));
 for(let j=1;j<=Nz;j++)rim.push(bedID(Nu,j));
 for(let i=Nu-1;i>=0;i--)rim.push(bedID(i,Nz));
 for(let j=Nz-1;j>0;j--)rim.push(bedID(0,j));
 const bottom=m.vertex([0,-3.50,0],[0,-1,0],[.10,.11,.085],ROCK,.85),shellBase=m.xyz;
 for(const j of rim){
   const p=m.pt(j),n=unit([p[0]*.88,0,p[2]*.95]);
   m.vertex(p,n,[.22,.23,.18],ROCK,.86);
   m.vertex([p[0]*.982,p[1]-.4,p[2]*.991],unit([n[0],-.35,n[2]]),[.22,.22,.17],ROCK,.88);
   m.vertex([p[0]*.907,mix(p[1],-3.18,.57),p[2]*.954],unit([n[0],-.63,n[2]]),[.17,.17,.14],ROCK,.88);
   m.vertex([p[0]*.71,-3.5,p[2]*.831],unit([n[0],-1.25,n[2]]),[.13,.13,.105],ROCK,.88)
 }
 for(let i=0;i<rim.length;i++){
   const a=shellBase+i*4,b=shellBase+(i+1)%rim.length*4;
   for(let k=0;k<3;k++)m.quad(a+k,b+k,b+k+1,a+k+1);
   m.tri(bottom,a+3,b+3);
 }
 let rocks=0,plants=0;
 for(let i=0;i<398;i++){
   const z=mix(Z_MIN+.45,Z_MAX-.57,r()),prof=section(z,seed,stage),side=r()>.47?1:-1,
       onLand=i>218,
       u=onLand?side*(1.018+.52*r()):side*(.045+.943*(1-r()**1.31)),
       p=crossPoint(z,u,prof),a=Math.abs(u),
       ed=s(.12,.96,a),scree=.49+.33*fb(p.x*.64,p.y*.77,p.z*.32),
       Rad=(.027+r()**3*(onLand?.39:.19))*(.63+ed*.64)*(1+scree*.44);
   if(i<125&&scree<.32)continue;
   rockShape(m,r,[p.x,p.y-Rad*(onLand?.17:.33),p.z],Rad*(.93+.58*r()),
      Rad*(.33+.58*r())*(onLand?1.05:.87),Rad*(.74+.72*r()),p.depth>.01?.74+.26*r():ed*.25,r()*TAU);
   rocks++;
 }
 // Site-authored water worn ribs and a few partly submerged boulders.
 const landforms=[[-1.06,-8.2,.87,.67,.76],[-.88,-6.0,.45,.33,.50],
   [1.09,-6.68,.82,.69,.76],[1.08,-3.67,.75,.40,.77],
   [-.82,.12,.66,.51,.81],[.77,4.83,1.01,.64,.85],[-.85,8.87,.77,.46,.67],
   [.96,9.91,.69,.47,.76],[-.83,5.45,.69,.49,.81],[-1.13,-5.27,.42,.27,.41],
   [1.13,-5.14,.41,.29,.49],[.32,-7.92,.48,.39,.66],[.12,3.25,.67,.32,.63]];
 for(const [u,z,R,H,D] of landforms){
   const q=crossPoint(z,u,section(z,seed,stage)),b=q.y-H*.29;
   rockShape(m,r,[q.x,b,z],R,H,D,q.depth>.18?.88:.22,r()*TAU);rocks++;
 }
 // Vegetation concentrated where silt and moisture coincide. Underwater leaves
 // are long rooted ribbons: no animals, bubbles only in the rendering later.
 for(let i=0;i<1042;i++){
   const z=mix(Z_MIN+.35,Z_MAX-.42,r()), side=r()>.5?1:-1;
   const prof=section(z,seed,stage),u=side*(.61+1.17*r()),p=crossPoint(z,u,prof);
   const waterRank=1-s(.12,1.43,p.depth),landRank=1-s(.16,.77,Math.abs(u)-1);
   const claim=.52+.65*fb(p.x*.73,p.y*.78,p.z*.69)+.09*Math.sin(p.z*1.7+p.x*.96);
   if(claim*r() < (p.depth>.02?.35*.99:.22)||r()>(p.depth>.02?waterRank*.56:landRank*.85+.13))continue;
   const pos=[p.x,p.y-.018,p.z],sub=p.depth>.025,
       height=(.12+.44*r())*(.69+(sub?waterRank*.14:landRank*.8)),color=sub?[.17,.34,.17]:[.245,.39,.103];
   plants++;
   if(r()<.17&&!sub){compoundFern(m,pos,height*(1+r()*.82),r,6);continue}
   const leaves=[];
   for(let k=0;k<(sub?5:8);k++){
     const L=height*(.43+r()*.85),d=axis(k*2.4+r(),1.5+r()*(sub?2.8:1.1)),v=mul(unit(d),L);
     if(sub)reedBlade(m,pos,v,L,axis(k*2.4+Math.PI*.54,.05),color);
     else leaves.push(bladeData(pos,v,L*.087,mul(color,.83+r()*.48),r,L*.38));
   }
   if(!sub)bladeTuft(m,leaves);
   if(!sub&&r()<.074){
     const tip=mad(pos,[.04,1,.21],height*.91);
     lowStem(m,pos,tip,height);
     flower(m,tip,height*.146,r,[.91,.64,.31],6)
   }
 }
 let tail=null,waterVolume=0;
 const V=new Float32Array((NzW+1)*(NuW+1)*7),I=new Uint32Array(NzW*NuW*6);
 let out=0,face=0,lastArea=null;
 for(let j=0;j<=NzW;j++){
   const z=zs[j],p=section(z,seed,stage),
       {area,discharge,speed}=flowMeter(z,seed,stage),
       across=section(z+.025,seed,stage).cx-section(z-.025,seed,stage).cx;
   if(lastArea!==null)waterVolume+=(z-zs[j-1])*(lastArea+area)*.5;
   lastArea=area;
   for(let i=0;i<=NuW;i++){
     const u=-1+i*2/NuW,q=crossPoint(z,u,p);
     V.set([q.x,q.water,z,q.depth,Math.min(4,speed),u,across/.05],out);out+=7;
     if(j&&i){
        const b=j*(NuW+1)+i,a=b-NuW-2;I.set([a,b-1,b,a,b,a+1],face);face+=6;
     }
   }
   if(j%6===0){
     const c=[p.cx,p.water-.02,z];
     if(tail)m.line(tail,c,clamp(speed*.42+.25));
     tail=c;
     if(j%24===0){
       const L=clamp(speed*1.7,.15,1.08),end=mad(c,[across/.05,0,1],L);
       m.line(c,end,.75);m.line(end,mad(end,[.17,0,-.32],L),.62);m.line(end,mad(end,[-.17,0,-.32],L),.62);
     }
   }
 }
 m.info.hydraulics={model:'analytic cross-sections, fixed flux: Q=A*v',stage,
   volumeApprox:waterVolume,upper:flowMeter(-7.75,seed,stage),pool:flowMeter(3.4,seed,stage),plants,rocks,
   gridRows:NzW+1,gridCols:NuW+1,bottomOffset:bankCols,terrainCols:Nu+1,waterTriangles:I.length/3};
 return {data:V,indices:I};
}
const mClamp=(x,a,b)=>Math.max(a,Math.min(x,b));
