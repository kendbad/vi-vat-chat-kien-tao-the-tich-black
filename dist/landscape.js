// A compact terrain room: a layout seed determines the landform and water
// course. Detail seed supplies only small foliage/stone variation. Rainfall
// changes eligibility, not the authored category list (there is none).
import {clamp,mix,smooth,fb,noise,curve,unit,sub,cross,dot,lerp,mul,add,axis,rng,ROCK,WOOD} from './core.js';
import {Volume} from './volume.js';
import {bladeData,bladeTuft,compoundFern,reedBlade} from './botany.js';

const G=(x,r)=>Math.exp(-((x/r)**2)), S=smooth, SUN=unit([.72,1,.55]);
const variants={
 417:{name:'Khe Vòng',min:-8.7,max:8.7,c:[-.35,-1.5,-2.02,.18,2.13,1.26,.08],
      pool:2.27,length:2.69,depth:2.05,spread:2.92,base:.86,upper:-4.62,
      drops:[[-6.65,.72,.24],[-3.40,.64,.68],[-2.66,.72,.49]],sideL:[3.35,-4.62,3.21,2.16],
      sideR:[2.17,-.59,3.83,1.96],wetness:.67,stone:[.245,.294,.259]},
 862:{name:'Bãi Tích',min:-8.0,max:9.25,c:[1.84,1.74,1.14,-.62,-2.12,-1.74,-.76],
      pool:.56,length:4.02,depth:1.63,spread:3.49,base:1.02,upper:-3.14,
      drops:[[-5.44,.93,.34],[-.76,1.12,.34]],sideL:[1.83,-4.17,3.43,3.09],
      sideR:[2.08,1.88,3.05,3.44],wetness:.57,stone:[.322,.289,.215]}
};
export const LAYOUTS=Object.entries(variants).map(([seed,s])=>({seed:+seed,name:s.name}));
const normalize=id=>Object.hasOwn(variants,id)?+id:417;
export function groundCover({soil,moisture,light,slope,run}){
 if(slope>1.33||soil<.22||light<.19)return 'bare';
 if(moisture>.646&&soil>.53&&light<.75&&slope<.87)return 'fern';
 if(moisture>.49&&(soil<.61||light<.62||run>.46))return 'moss';
 return moisture>.322&&soil>.38&&slope<1.12&&light>.44?'grass':'bare';
}
function profile(spec,z,id,stage){
 const c=curve(spec.c.map(x=>[x]),(z-spec.min)/(spec.max-spec.min))[0],
       throat=.24+.76*S(spec.min-.12,spec.min+1.82,z),
       confinement=spec.drops.reduce((a,[at,w,h])=>a+(.040+.161*h)*G(z-at,.81+w*.23),0),
       pool=G(z-spec.pool,spec.length), inlet=G(z+6.8,1.95), upper=G(z-spec.upper,2.16),
       level=.22+stage*.063+.011*(spec.max-z)+spec.drops.reduce((a,[at,w,h])=>a+h*(1-S(at-w*.49,at+w*.49,z)),0),
       w=(spec.base+spec.spread*pool+.46*inlet+.26*upper)*(.91+.09*stage)*(1-confinement)*throat,
       deepest=(.235+spec.depth*pool+.32*inlet+.33*upper)*(.68+.32*stage);
 return {c,pool,w,level,deepest,id,z,stage};
}
export function terrainProfile(id,z,stage=1){
 id=normalize(id);return profile(variants[id],z,id,stage)
}
function crossSection(spec,P,u){
 const {c,pool,w,level,deepest,id,z,stage}=P,side=u<0?-1:1,n=Math.abs(u),dry=Math.max(0,n-1),
       bank=side<0?spec.sideL:spec.sideR,[height,at,len,span]=bank,key=id*.012,
       fault=G(z-at,len),edge=w*(1+.105*Math.sin(1.35*z+key+side)+.072*noise(z*.92,side,key)),
       shoulder=(span+.31*G(z-spec.pool,2.86)+.37*noise(z*.53,key,side))*dry,
       x=c+side*(edge*Math.min(n,1)+shoulder),
       bowl=Math.max(0,1-n*n),alluvial=G(z-(spec.pool+.72),1.8)*G(u-.69,.30)*(id===862?.47:.21),
       // A real oblique scallop in the bed crest, not a rectangular sheet
       // painted white. It bends each steep section only inside its wetted
       // banks; ends of the cross-section retain an exact common waterline.
       crest=(.19*Math.sin(u*2.58+.41)+.088*Math.sin(u*8.38+key)+.11*u)*bowl,
       offset=spec.drops.reduce((a,[at,run,fall])=>{
          const f=Math.min(1,.35+.54*fall),lo=at-run*.49,hi=at+run*.49;
          return a+fall*(S(lo,hi,z)-S(lo,hi,z-crest*f));
       },0),
       water=level+offset,
       riffle=.17*fb(x*1.28,z*.83,key)*bowl,
       depth=Math.max(.012*bowl,(deepest*(.17*bowl+.83*bowl**(id===417?1.22:1.63)))-alluvial*bowl+riffle),
       fold=S(0,.36,dry), sideShear=.13*noise(x*1.81,z*.82,key+2.3),
       peak=.48+height*fault+.33*G(z-spec.pool,2.9), weft=.69+.24*fb(x*.96,z*.49,key)+.18*Math.sin(z*.72+side*1.17),
       end=S(spec.min-.03,spec.min+1.76,z)*(1-S(spec.max-1.48,spec.max+.03,z)),
       smoothRim=1-.72*S(.62,1,dry),
       dome=fold*(.39+.61*end)*smoothRim*peak*weft,
       slot=.36*G(z-(id===417?1.83:3.78)-side*dry*.6,.96)*fold*(1-.22*dry),
       springShelter=.71*G(z-(spec.min+.80),1.14)*S(.06,.42,dry)*(1-.62*S(.66,1,dry)),
       scour=id===417&&side>0?.39*G(z+3.13,.77)*S(.02,.38,dry)*(1-S(.71,1,dry)):0,
       layer=.19*fb(x*2.04,z*1.74,key+5.4)*fold+sideShear*S(.02,.51,dry)+springShelter-scour,
       rounded=.34*S(.68,1,dry)*(.5+.5*end),
       y=n<=1?water-depth:water+(.12+.37*dry)*dry+.24*(1-Math.exp(-7*dry))+dome-slot+layer-rounded,
       shoulderZ=z+.47*S(.58,1,dry)*((1-S(spec.min,spec.min+1.69,z))-S(spec.max-1.51,spec.max,z));
 return {x,y,z:shoulderZ,u,depth,water,stage,pool,bank:dry,side,fault,key,wet:n<1};
}
function p(spec,P,u){const q=crossSection(spec,P,u);return [q.x,q.y,q.z]}
function normal(spec,id,z,u,stage){
 const A=profile(spec,z-.021,id,stage),B=profile(spec,z+.021,id,stage),C=profile(spec,z,id,stage);
 return unit(cross(sub(p(spec,B,u),p(spec,A,u)),sub(p(spec,C,u+.009),p(spec,C,u-.009))));
}
function sectionAt(id,z,stage){
 id=normalize(id);const spec=variants[id],P=profile(spec,z,id,stage);
 return {spec,P,x:u=>crossSection(spec,P,u).x};
}
export function landscapeWetness(pos,id,stage=1){
 const [x,y,z]=pos,{spec,P,x:edge}=sectionAt(id,z,stage);
 if(z<spec.min||z>spec.max||x<edge(-1)||x>edge(1))return 0;
 let lo=-1,hi=1;
 for(let i=0;i<13;i++){const u=(lo+hi)*.5;if(edge(u)<x)lo=u;else hi=u}
 const q=crossSection(spec,P,(lo+hi)*.5);
 return y>q.y-.11?S(-.032,.075,q.water-y)*S(.004,.10,q.depth):0;
}
export function landscapeView(id,stage,preset){
 id=normalize(id);const spec=variants[id],P=z=>profile(spec,z,id,stage);
 if(preset===0)return {eye:[11.95,12.22,18.25],at:[.05,1.38,-.20]};
 if(preset===4)return {eye:[6.37,6.47,1.6],at:[P(-4.76).c,2.23,-5.2]};
 if(preset===3){
   const [z]=id===417?spec.drops[1]:spec.drops.at(-1),q=P(z);
   return {eye:[P(z+3.1).c+.31,P(z+3.1).level+.94,z+3.1],at:[q.c,q.level-.19,z]};
 }
 const z=spec.pool+(preset===1?3.25:1.6),q=P(z);
 return preset===1?{eye:[q.c-.40,q.level+.24,z],at:[P(-2.2).c,P(-2.2).level+.12,-2.2]}
                 :{eye:[q.c-.46,q.level-.61,z],at:[P(spec.pool-.95).c,P(spec.pool-.95).level-.36,spec.pool-.95]};
}
const STA=149, W=49, SIDE=23, N=W+2*SIDE;
function uAt(i){if(i<SIDE)return -2+i/SIDE;if(i>=SIDE+W)return 1+(i-W-SIDE+1)/SIDE;return (i-SIDE)*2/(W-1)-1}
function shade(spec,P,q,n){
 const light=Math.max(0,dot(n,SUN));let horizon=0;
 for(const [dx,dz,w] of [[.79,.53,.58],[-.83,-.41,.24],[-.25,-.97,.18]]){
   for(let t=.82;t<7;t+=.72){
     const z=q.z+dz*t,x=q.x+dx*t;
     if(z<spec.min||z>spec.max)break;
     const p=profile(spec,z,P.id,P.stage);
     let a=-2,b=2;
     if(x<crossSection(spec,p,a).x||x>crossSection(spec,p,b).x)continue;
     for(let k=0;k<8;k++){const u=(a+b)*.5;if(crossSection(spec,p,u).x<x)a=u;else b=u}
     if(crossSection(spec,p,(a+b)*.5).y>q.y+t*(w>.5?1:.37)+.14){horizon+=w;break}
   }
 }
 return clamp((.31+.69*light)*(.96-.76*horizon));
}
function foliage(m,a,r,kind,h){
 const fat=kind==='moss',base=kind==='fern'?[.18,.32,.132]:fat?[.236,.352,.157]:[.249,.349,.141];
 if(kind==='fern'){compoundFern(m,a,h,r,4);return}
 const leaves=[],n=fat?6:7;
 for(let i=0;i<n;i++){
   const t=h*(.42+.56*r()),q=mul(unit(axis(i*2.39996+r()*.86,(fat?.41:1.33)+r()*.97)),t);
   leaves.push(bladeData(a,q,t*(fat?.122:.078),mul(base,.76+.31*r()),r,t*.12))
 }
 bladeTuft(m,leaves);
}

function locateGround(spec,id,stage,x,z){
 const q=profile(spec,z,id,stage);
 if(x<crossSection(spec,q,-2).x||x>crossSection(spec,q,2).x)return null;
 let a=-2,b=2;
 for(let i=0;i<13;i++){const u=(a+b)*.5;if(crossSection(spec,q,u).x<x)a=u;else b=u}
 return crossSection(spec,q,(a+b)*.5).y;
}
// A small rooted woody canopy only where the ground can support it. The
// trunk, roots and lateral stems share one swept volume, not pasted cylinders.
function seepShrub(m,q,spec,id,seed,stage){
 const r=rng((seed^q.i*0x7ee9^q.j*0x4715)>>>0),h=.77+.59*q.soil+.19*r(),
       wetward=unit([q.n[0]-.07,.04,q.n[2]+.23]),
       origin=[q.x,q.y-.045,q.z],
       center=(t)=>add(add(origin,[0,h*t,0]),mul(wetward,h*.25*t*t));
 const branches=[],ends=[];
 branches.push(Array.from({length:5},(_,i)=>[...center(i/4),h*(.046-.035*i/4)]));
 for(let j=0;j<4;j++){
   const F=axis(j*2.39996+r()),p=add(origin,mul(F,h*.25)),y=locateGround(spec,id,stage,p[0],p[2]);
   if(y!==null)branches.push([[...center(.072),h*.025], [...origin,h*.030], [p[0],y-.031,p[2],h*.013]]);
 }
 for(let j=0;j<7;j++){
   const t=.30+j*.076,F=axis(j*2.39996+r()*.64),
         a=center(t),drift=h*(.30-.018*j)*(.83+.38*r()),
         b=add(add(a,mul(F,drift*.52)),[0,h*(.083+.10*r()),0]),
         c=add(add(b,mul(F,drift*.88)),[0,h*(.11+.11*r()),0]);
   branches.push([[...a,h*(.017+j*.0011)],[...b,h*.020],[...c,h*.013]]);
   ends.push({b,c,F});
 }
 const stations=branches.flat(),lo=[0,1,2].map(i=>Math.min(...stations.map(a=>a[i]))-.14),
       hi=[0,1,2].map(i=>Math.max(...stations.map(a=>a[i]))+.14);
 const shell=new Volume(lo,hi,.049);
 for(const branch of branches)shell.deposit(branch,.035,m);
 shell.extract(m,(p,n)=>[lerp([.108,.098,.068],[.278,.244,.149],clamp(.51+.37*fb(p[0]*7.14,p[1]*3.76,p[2]*6.86))),WOOD,.81]);
 for(const {b,c,F} of ends){
   for(let i=0;i<3;i++){
     const A=lerp(b,c,.33+.26*i),L=h*(.171+.104*r()),blades=[];
     for(let j=0;j<6;j++){
       const a=j*2.3999+i*.82+r()*.31,U=axis(a,.40+.63*r()),
             drift=mul(unit(add(mul(U,.79),mul(F,.21))),L*(.63+.48*r())),
             col=lerp([.096,.234,.131],[.358,.436,.166],r()*.78+.16);
       blades.push(bladeData(A,drift,L*(.126+.042*r()),col,r,h*.031));
     }
     bladeTuft(m,blades);
   }
 }
}

export function makeLandscape(m,id,seed,stage,{rain}={}){
 id=normalize(id);const spec=variants[id],Q=.29+.94*stage,
  rows=[],cells=[],rim=[],wetData=new Float32Array(STA*W*7),wetIndex=new Uint32Array((STA-1)*(W-1)*6),
  precipitation=clamp(rain??spec.wetness,.06,1),span=spec.max-spec.min;
 for(let j=0;j<STA;j++){
   const z=spec.min+span*j/(STA-1),P=profile(spec,z,id,stage),row=[];
   for(let i=0;i<N;i++){
      const u=uAt(i),q=crossSection(spec,P,u), n=normal(spec,id,z,u,stage),
         slope=Math.hypot(n[0],n[2])/Math.max(.095,n[1]),
         mineral=clamp(.54+.53*fb(q.x*.91,q.y*.63,z*.84+q.key)),
         runoff=precipitation*(.31+.42*(1-mineral));
      row.push({...q,n,slope,mineral,j,i,down:null,runoff,wet:q.depth>.018,index:-1});
   }
   rows.push(row);cells.push(...row);
 }
 let flux=0;
 for(const q of cells){
   if(q.wet)continue;
   let steep=.011;
   for(let l=-1;l<=1;l++)for(let k=-1;k<=1;k++){
      if(!l&&!k)continue;
      const a=rows[q.j+l]?.[q.i+k];if(!a)continue;
      const g=(q.y-a.y)/Math.max(.018,Math.hypot(q.x-a.x,q.z-a.z));
      if(g>steep){steep=g;q.down=a}
   }
 }
 for(const a of [...cells].sort((a,b)=>b.y-a.y))if(a.down){a.down.runoff+=a.runoff;if(a.down.wet)flux+=a.runoff}
 for(const q of cells){
   const s=q.slope,shale=clamp(.52+.36*Math.sin(q.y*4.11+q.x*.77+1.3*fb(q.x*.68,q.z*.76,q.key))),
       humus=clamp(.55+.39*(1-S(.41,1.20,s))+.12*q.pool-.44*q.mineral),
       wet=clamp(q.wet?.95:.13+.39*precipitation+.16*(1-S(.02,.72,q.bank))+.27*clamp(Math.log1p(q.runoff)/4)-.13*S(.59,1.32,s)+.09*q.pool),
       ground=lerp([.09,.121,.104],spec.stone,clamp(.71+.19*shale+.21*fb(q.x*1.76,q.y*2.26,q.z*1.83))),
       bed=lerp(ground,[.396,.36,.223],(q.wet?(.23+.43*q.pool):0)*(1-S(.19,2.45,q.depth))),
       dirt=lerp([.175,.193,.121],[.412,.345,.213],clamp(.54+.38*fb(q.x*2.34,q.y*2.11,q.z*1.82))),
       rock=lerp(bed,dirt,q.wet?.15+.35*q.pool:humus*.74),
       coat=wet*(q.wet?.21:.22)*(1-S(.29,1.56,s)),
       color=lerp(mul(rock,1-wet*.24),[.215,.321,.114],coat);
   q.index=m.vertex([q.x,q.y,q.z],q.n,color,ROCK,.82-.21*wet);
   q.soil=humus;q.moisture=wet;
 }
 for(let j=0;j<STA-1;j++)for(let i=0;i<N-1;i++){
   const a=rows[j],b=rows[j+1];m.quad(a[i].index,b[i].index,b[i+1].index,a[i+1].index);
 }
 // Closed pale sediment / dark shale cutaway. The exterior boundary follows
 // the actual plan's varying banks and exposed strata, not a rectangular slab.
 for(let j=0;j<STA;j++)rim.push(rows[j][0]);
 for(let i=1;i<N;i++)rim.push(rows.at(-1)[i]);
 for(let j=STA-2;j>=0;j--)rim.push(rows[j].at(-1));
 for(let i=N-2;i>=1;i--)rim.push(rows[0][i]);
 const skirts=[],floor=m.vertex([0,-3.0,.2],[0,-1,0],[.097,.108,.087],ROCK,.87);
 for(let i=0;i<rim.length;i++){
   const q=rim[i],before=rim[(i+rim.length-1)%rim.length],after=rim[(i+1)%rim.length],
       n=unit([before.z-after.z,-.29,after.x-before.x]),r=[q.index];
   for(const [h,k,c] of [[.31,.012,[.238,.233,.19]],[.61,.09,[.182,.183,.156]],[1,.19,[.102,.116,.103]]]){
     const t=fb(q.x*.79,q.z*.68,q.key),a=q.x*(1-k)+n[0]*(.048*t-.058)*h,
      y=mix(q.y,-3,h),z=q.z*(1-k)-n[2]*.031*h;
     r.push(m.vertex([a,y,z],n,mul(c,.86+.23*t),ROCK,.91));
   }
   skirts.push(r);
 }
 for(let i=0;i<skirts.length;i++){
   const a=skirts[i],b=skirts[(i+1)%skirts.length];
   for(let k=0;k<3;k++)m.quad(a[k],a[k+1],b[k+1],b[k]);
   m.tri(a[3],floor,b[3]);
 }
 const terrainTriangles=m.num/3,terrainVertices=m.xyz,coverage={bare:0,moss:0,grass:0,fern:0,reed:0,shrub:0},chosen={...coverage};
 for(let j=0;j<STA;j++){
    const row=rows[j],middle=row[SIDE+(W>>1)],z=middle.z;
    let area=0,conductance=0;
    const f=Array.from({length:W},(_,i)=>Math.sqrt(row[i+SIDE].depth+.006));
    for(let k=1;k<W;k++){
      const a=row[SIDE+k-1],b=row[SIDE+k],dx=(b.x-a.x)*.5;
      area+=(a.depth+b.depth)*dx;
      conductance+=(a.depth*f[k-1]+b.depth*f[k])*dx;
    }
    const prev=profile(spec,z-.024,id,stage),next=profile(spec,z+.024,id,stage),
         v=Math.min(4,Q/Math.max(.035,area)),angle=(next.c-prev.c)/.048;
    for(let k=0;k<W;k++){
       const q=row[k+SIDE],w=j*W+k, local=Q*f[k]/Math.max(.024,conductance);
       wetData.set([q.x,q.water,q.z,q.depth,Math.min(4,mix(v,local,.48)),q.u,angle],w*7);
       if(j&&k){const a=w-W-1;wetIndex.set([a,w-1,w,a,w,a+1],((j-1)*(W-1)+k-1)*6)}
    }
    if(j%7===0&&j<STA-1){
      const a=[middle.x,middle.water+.018,z],b=rows[j+1][SIDE+(W>>1)];
      m.line(a,[b.x,b.water+.02,b.z],clamp(v*.34+.28));
    }
 }
 const canopyPositions=[],woody=[];
 // Spacing is independent of detail seed. It chooses micro-scale components
 // and never the route, ridges, pools or the broad ecological zones.
 for(let j=4;j<STA-4;j+=3)for(let i=2;i<N-2;i+=3){
   const r=rng((seed^((j+23)*0x3747)^((i+7)*0x25da))>>>0);
   const q=rows[j+(r()<.47?1:0)][i+(r()<.46?1:0)],n=q.n,
       q0=profile(spec,q.z,id,stage),
       run=clamp(Math.log1p(q.runoff)/4),
       light=q.wet?.62:shade(spec,q0,q,n),
       kind=q.wet?(q.depth>.14&&q.depth<1.34&&q.slope<.69&&q.pool>.33?'reed':'bare'):
           groundCover({soil:q.soil,moisture:q.moisture,light,slope:q.slope,run});
   coverage[kind]++;
   if(!q.wet&&q.bank>.34&&q.bank<.81&&q.soil>.669&&q.moisture>.536&&q.moisture<.772
      &&light>.57&&light<.92&&q.slope<.57&&j>14&&j<STA-17){
     coverage.shrub++;
     const strength=q.soil*.49+light*.17+(1-q.slope)*.19+.09*fb(q.x*.53,q.z*.82,q.key);
     woody.push({...q,strength});
   }
   const colony=clamp(.54+.63*fb(q.x*.89,q.z*.66,q.key+2.73));
   if(kind==='bare'||m.num/3-terrainTriangles>22000||r()<.78-.35*colony-.16*run)continue;
   // Moisture and shelter produce colonies of distinguishable heights:
   // the lush pockets get larger rooted fronds while crest seams stay open.
   const f=kind==='fern'?.43+.59*q.soil+.24*r()
        :kind==='moss'?.12+.052*run:kind==='reed'?.265+.31*run:.19+.29*r()+.13*colony,
      pos=[q.x,q.y-.022,q.z];
   if(canopyPositions.some(p=>Math.hypot(p[0]-q.x,p[1]-q.z)<(kind==='fern'?.57:.20)))continue;
   if(kind==='reed'){
     for(let k=0;k<4;k++){
       const size=f*(.52+.48*r()),v=mul(unit(axis(k*2.416+r(),1.2+r()*.48)),size);
       reedBlade(m,pos,v,size,axis(k*2.4+.55,.014),[.17,.319,.147]);
     }
   }else foliage(m,pos,r,kind,f);
   chosen[kind]++;canopyPositions.push([q.x,q.z]);
 }
 const stands=[];
 for(const q of woody.sort((a,b)=>b.strength-a.strength)){
   if(stands.length>=3||q.strength<.64)break;
   if(stands.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<3.24))continue;
   stands.push(q);seepShrub(m,q,spec,id,seed,stage);chosen.shrub++;
 }
 const flowAt=z=>{const p=profile(spec,z,id,stage);let area=0,a=crossSection(spec,p,-1);for(let i=1;i<W;i++){const b=crossSection(spec,p,-1+2*i/(W-1));area+=(b.x-a.x)*(b.depth+a.depth)*.5;a=b};return {discharge:Q,speed:Q/Math.max(.032,area)}};
 const strongest=[...spec.drops].sort((a,b)=>b[2]-a[2])[0];
 m.info.hydraulics={model:'terrain sections, Q/A and slope-driven runoff proxy',upper:flowAt(spec.upper),pool:flowAt(spec.pool)};
 m.info.landscape={seed:id,name:spec.name,stage,detailSeed:seed,terrainTriangles,terrainVertices,
     cover:coverage,rendered:chosen,precipitation,drainToChannel:flux,
     poolAt:spec.pool,cascade:spec.drops.map(x=>({z:x[0],drop:x[2]})),
     depth:Math.max(...rows.map(r=>r.reduce((d,x)=>Math.max(d,x.depth),0))),
     bedProfile:rows.map((r,i)=>i%10===0?+r[SIDE+(W>>1)].y.toFixed(4):undefined).filter(x=>x!==undefined),
     wetVertices:wetData.length/7,wetTriangles:wetIndex.length/3};
 return {data:wetData,indices:wetIndex,style:{fallZ:strongest[0],fallGain:clamp((strongest[2]-.36)/.88),roomFlow:1}};
}

