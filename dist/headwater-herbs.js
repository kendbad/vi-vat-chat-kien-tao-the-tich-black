// Bích Tâm's headwater family, not three differently scaled gallery copies.
// Place the juveniles and grown plants on the actual shared shelf triangles.
import {LEAF,WOOD,X,Y,PI,TAU,add,mad,mul,axis,unit,dot,sub,lerp,mix,clamp,smooth,noise,rng,sin,cos} from './core.js';
import {growOrgan,flower} from './organs.js';

const s=(a,b,v)=>smooth(a,b,v);
const g=(v,w)=>Math.exp(-((v/w)**2));
const ADULT=[2.39,2.14], JUVENILE=[2.05,1.55];
const OLD=[[2.36,2.05,.88],[2.71,2.55,.58],[2.11,1.67,.47]];
export function bichSoilWeight({x,d,u,x0,normal}){
  // A damp fine-sediment tongue laid down on the same triangles. The uneven
  // end points mirror the pockets used by the two living forms, not discs.
  const q=x-x0+.24*(d-2.04),jitter=.92+.14*noise(x*9.2,d*8.3,.45),
        body=1.01*g(q-2.40,.53)*g(d-2.11,.49)+.56*g(q-1.99,.42)*g(d-1.58,.35);
  if(u<=1)return 0;
  return Math.min(.73,body*s(1.04,1.23,u)*s(.37,.76,normal[1])*jitter);
}

function locate(sample,x0,z0,aim,already){
  const out=[];
  for(const [dx,dz] of [[0,0],[.07,-.09],[.12,.07],[-.13,-.05],[-.06,.13],[-.19,.14],[.20,-.12],[.11,.25],[-.20,-.23]]){
    const x=x0+aim[0]+dx,z=z0-aim[1]-dz,p=sample(x,z);
    if(!p?.dry||p.y<p.water+.10||p.normal[1]<.43||already&&Math.hypot(x-already.x,z-already.z)<.51)continue;
    out.push({...p,x,z,score:.48*p.moisture+.47*p.normal[1]-.58*Math.hypot(dx,dz)});
  }
  return out.sort((a,b)=>b.score-a.score)[0];
}
function foliage(m,q,sample,r,juvenile,stage){
  const moisture=clamp(q.moisture),S=(juvenile?.195:.505)*(.93+.13*moisture)*(.94+.06*stage),
    root=[q.x,q.y-.025,q.z],base=mad(root,Y,S*.024),downslope=unit([q.normal[0],0,q.normal[2]]),
    lee=unit(mad([-.88,0,.26],downslope,.63)),start=Math.atan2(lee[2],lee[0])+(r()-.5)*.38,
    n=juvenile?5:11,leafFirst=m.xyz;
  for(let j=0;j<n;j++){
    const a=start+j*2.39996,f=axis(a),lat=axis(a+PI/2),frac=j/(n-1),air=.5+.5*dot(f,lee),
      L=S*(.67+.35*r())*(.79+.26*air+.09*frac),
      flare=(juvenile?.36:.48)+air*(juvenile?.15:.31)-.21*frac,
      uplift=(juvenile?.66:.40)+.64*frac+.11*(1-air),
      drift=(r()>.45?1:-1)*(.082+.136*frac),
      seam=mad(base,Y,S*(.02+.048*frac)),cache=new Map();
    const path=t=>{
      if(cache.has(t))return cache.get(t);
      const xz=mad(mad(mad(seam,f,L*(flare*t+.18*sin(t*PI))),lat,L*drift*t*t),lee,L*.114*t*t),
        projected=sample(xz[0],xz[2]), minY=(projected?.y??q.y)+(juvenile?.014:.018),
        lift=L*(uplift*t+.223*sin(t*PI)-.11*t*t*cos(t*TAU));
      const y=seam[1]+lift;
      xz[1]=mix(y,Math.max(y,minY),s(.06,.47,t));
      cache.set(t,xz);
      return xz;
    };
    const tipGreen=juvenile?[.31,.62,.446]:[.281,.548,.401],
      throat=juvenile?[.052,.207,.171]:[.035,.161,.146],
      rim=juvenile?[.688,.622,.28]:[.831,.631,.283];
    growOrgan(m,path,(t,c,v,a)=>{
      const w=sin(PI*t**1.02)**.85,tissue=L*w,
        grain=.017*tissue*sin(t*36+frac*3);
      return [tissue*(juvenile?.121:.138)*(1+.024*sin(41*t)),tissue*(juvenile?.030:.024),
        tissue*(.063*c*c-.033*Math.exp(-70*c*c)+.031*sin(t*4+frac)*c)+grain]
    },juvenile?9:13,juvenile?8:12,lat,(t,c,v=0)=>{
      const palette=lerp(throat,tipGreen,clamp(t+.12*sin(5*t)));
      return lerp(mul(palette,1+.126*Math.exp(-110*c*c)-.088*v*v*(v<0?1:0)),
        rim,(juvenile?.48:.71)*Math.max(t**10,Math.abs(c)**15))
    },LEAF,.68,.011*L,true);
  }
  if(!juvenile){
    // Same olive/gold accent, but only the grown plant carries one curved
    // inflorescence with buds progressively smaller toward its tip.
    const stem=t=>mad(mad(root,Y,S*1.58*t),lee,S*t*t*(.43+.11*sin(t*PI)));
    growOrgan(m,stem,t=>[S*(.025-.018*t),S*(.024-.018*t),0],
      8,8,X,t=>lerp([.163,.225,.096],[.389,.468,.256],t),WOOD,.76,0,true);
    for(const [t,k] of [[.74,.104],[.834,.128],[.918,.121],[.983,.088]]){
      flower(m,stem(t),S*k,r,[.878,.66,.398],6);
    }
  }
  let top=-Infinity;
  for(let j=leafFirst;j<m.xyz;j++)top=Math.max(top,m.data[j*12+1]);
  return {role:juvenile?'juvenile':'adult',anchor:[q.x,q.y,q.z],normal:q.normal,tipLean:lee,
          moisture,flower:!juvenile,leaves:n,height:top-q.y};
}

export function growBichPocket(m,{arc,sample,seed,stage,r,z0}){
  // Preserve every unrelated headwater flora decision. V10 spent two draws
  // before each compact rosette, two per leaf, and 17 per flower (four).
  let legacyDraws=0;
  for(const [X,d,age] of OLD){
    const p=sample(arc.x0+X,z0-d);
    if(!p||!p.dry||p.normal[1]<.43||p.y<p.water+.065)continue;
    legacyDraws+=2+2*Math.floor(age*14)+4*17;
  }
  for(let i=0;i<legacyDraws;i++)r();
  const k=rng((seed^0xa47812d6)>>>0),a=locate(sample,arc.x0,z0,ADULT,null),b=locate(sample,arc.x0,z0,JUVENILE,a),
    plants=[],firstV=m.xyz,first=m.num;
  if(a)plants.push(foliage(m,a,sample,k,false,stage));
  if(b)plants.push(foliage(m,b,sample,k,true,stage));
  return {count:plants.length,plants,firstV,vertices:m.xyz-firstV,triangles:(m.num-first)/3,legacyDraws};
}
