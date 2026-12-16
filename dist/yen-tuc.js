import {Mesh,rng,mix,clamp,smooth,noise,fb,atan2,cos,sin,exp,abs,max,min,lerp,mul,ROCK} from './core.js';
import {Volume} from './volume.js';

export const YEN_CELLS=33,YEN_START=-6.63,YEN_END=6.84,YEN_STEP=(YEN_END-YEN_START)/(YEN_CELLS-1);
export const YEN_PRESETS=['Toàn yên','Qua eo','Dưới cuộn','Rìa luồng'];
const PERCH=[
  [[2.95,7.25,14.12],[.17,2.07,.05]],
  [[-1.72,4.33,5.57],[-.47,2.61,.02]],
  [[4.42,1.86,5.31],[2.66,2.44,.41]],
  [[-2.77,3.48,1.63],[.28,2.75,.28]]
];
export function yenView(index=0,aspect=1.3){
  if(!PERCH[index])index=0;
  const [origin,target]=PERCH[index],at=target.slice();
  const scale=index===0?clamp(.96/aspect,1,1.59):1;
  return {eye:target.map((a,i)=>a+scale*(origin[i]-a)),at};
}
const bell=x=>exp(-x*x);
const splice=(a,b,k)=>min(a,b)-max(0,k-abs(a-b))**2/(4*k);

function relief(seed){
  const r=rng(seed),phase=(r()-.5)*.32,warp=(r()-.5)*.38,ver=27*r();
  const neck=x=>bell((x+.12)/1.26);
  const centerZ=x=>.19+.51*sin(.47*x+.41+phase)+.18*sin(.89*x+.84);
  const deck=x=>.01+.053*(x+4.0)+.96*bell((x+.40)/2.9)+.37*bell((x+4.95)/1.01);
  const pathAltitude=x=>deck(x)+1.51+.18*sin(.43*x+.22)+.15*neck(x);
  const corridor=x=>.82+.55*bell((x+3.7)/2.13)+.44*smooth(1.15,4.46,x)-.43*neck(x);
  function footprint(x,z){
    const u=(x+.53)/7.28,v=(z+.035*x)/3.80,a=atan2(v,u);
    return Math.hypot(u,v)/(1+.105*sin(3*a+.99)+.050*cos(5*a-1.43)+.048*sin(2*a+warp));
  }
  function lamination(x,y,z){
    return .78*y+.16*z+.108*x+.16*sin(.62*x-.89*z)+.15*noise(.42*x+ver,.29*y,.59*z);
  }
  const yBed=(x,z)=>deck(x)-.27+.16*sin(1.18*z-.65*x)+.28*fb(.61*x+ver,z*.47,3)+.075*sin(x*3.7+z*.88);
  function density(x,y,z){
    const rr=footprint(x,z);
    if(rr>1.24)return (rr-1)*3.76;
    const j=lamination(x,y,z),g=fb(.84*x+ver,.93*y,1.02*z),s=noise(2.16*x+warp,1.84*y,1.94*z),
      cracks=max(0,.21-abs(sin(1.33*x-.16*z+.25*y+g*.93))),
      shale=.047*sin(j*12.0+.94*g)+.069*sin(j*5.9)+.22*g+.085*s+.32*cracks,
      edge=(rr-1)*3.76-.12*noise(.81*x,.5*y+ver,.92*z),
      y0=-1.06-.59*(1-clamp(rr)**1.44)+.245*sin(.51*x+.62*z)+.24*g,
      ground=max(edge,y0-y,y-yBed(x,z));
    const ell=(a,b,c,rx,ry,rz)=>
      (Math.hypot((x-a)/rx,(y-b)/ry,(z-c)/rz)-1)*min(rx,ry,rz);
    // Two unequal, tilted shoulders form the pass; a broken low shoal extends
    // into the airy lee. There is no enclosing ceiling or a creek through it.
    const ax= -.85+.41*(y-1.5)+.19*sin(y*1.21),az=-2.30+.21*sin(.77*x+phase)-.16*(y-1.8),
      ridgeA=ell(ax,1.72,az,2.66,2.83,1.63)+shale+.14*sin(1.47*x+1.2*z+1.11*y),
      ridgeSpur=ell(-3.13,.96,-2.10+.15*x,2.52,1.70,1.36)+shale*.83,
      shoulderB=ell(.36-.25*(y-1.32),.74,1.91+.15*sin(x*.67),2.21,1.37,1.20)+shale,
      toe=ell(2.14,.57,1.75,2.91,.74,1.29)+shale*.87;
    const bankUnion=splice(splice(ridgeA,ridgeSpur,.46),splice(shoulderB,toe,.31),.24);
    const rock=max(edge+.042,y0-y,bankUnion);
    return splice(ground,rock,.22);
  }
  return {phase,warp,ver,neck,centerZ,deck,pathAltitude,corridor,lamination,density};
}
const range=(v,a,b)=>Math.round(255*clamp((v-a)/(b-a)));
function sectionProfile(terrain){
  return Array.from({length:YEN_CELLS},(_,i)=>{
    const x=YEN_START+YEN_STEP*i, y=terrain.pathAltitude(x),z=terrain.centerZ(x),w=terrain.corridor(x);
    return [range(y,.85,3.45),range(z,-1.25,1.25),range(w,.31,1.88)];
  });
}
export function profileDecoding([a,b,c]){
  return [.85+2.60*a/255,-1.25+2.50*b/255,.31+1.57*c/255];
}
export function yenForm(seed=2609,stage=1){
  const m=new Mesh(),t=relief(seed),growth=clamp(stage,.2,1),start=performance.now();
  const volume=new Volume([-9.10,-2.22,-4.96],[8.36,5.67,4.85],.118);
  volume.populate(t.density);
  volume.extract(m,(p,n)=>{
    const [x,y,z]=p,layer=t.lamination(x,y,z),f=fb(1.13*x,1.29*y+7,.99*z+t.ver),
      band=.5+.5*sin(6.3*layer+.37*f),seam=smooth(.13,.74,abs(sin(9.4*layer))),
      split=smooth(.14,.86,.58+.53*f+.23*band),dry=smooth(1.3,3.5,y);
    // Roofless, sunlit slate with light dry fracture ledges; no V15 rock,
    // cave, rinds or vegetation are reused.
    let tint=lerp([.104,.117,.124],[.379,.322,.286],split);
    tint=lerp(tint,[.338,.31,.281],.26*dry*max(n[1],0));
    tint=mul(tint,(.75+.22*band+.10*seam));
    return [tint,ROCK,.64+.23*band];
  });
  for(let i=1;i<YEN_CELLS;i++){
    const a=YEN_START+(i-1)*YEN_STEP,b=a+YEN_STEP;
    m.line([a,t.pathAltitude(a),t.centerZ(a)],[b,t.pathAltitude(b),t.centerZ(b)],clamp(.27+.52*t.neck(a)));
  }
  const f=m.finish();
  f.info={...f.info,seed,stage:growth,yenTuc:true,genMs:performance.now()-start};
  const profile=sectionProfile(t);
  f.yen={stage:growth,profile};
  return f;
}

export const YEN_DT=1/30;
const sum=a=>a.reduce((n,v)=>n+v,0);
export function yenFlow(descriptor){
  const stage=descriptor.stage,profile=descriptor.profile;
  const q=new Float64Array(YEN_CELLS),next=new Float64Array(YEN_CELLS),
    stored=new Float64Array(YEN_CELLS),eddy=new Float64Array(YEN_CELLS),narrow=profile.map(p=>profileDecoding(p)[2]),
    texture=new Uint8Array(YEN_CELLS*8);
  const stock=364,feed=.152+.108*stage;
  let reserve=stock,returned=0,released=0,tick=0,elapsed=0,previous=null;
  const step=(open=true)=>{
    if(open){
      const f=min(reserve,feed);reserve-=f;q[0]+=f;released+=f;
    }
    next.fill(0);
    for(let i=0;i<YEN_CELLS;i++){
      const x=YEN_START+YEN_STEP*i,w=narrow[i],circulation=eddy[i]*.092;
      q[i]+=circulation;eddy[i]-=circulation;
      const sinkRate=.0038+.0113*bell((x-2.84)/1.46),
        retain=min(q[i]*sinkRate,max(0,.33+.39*bell((x-3.25)/2.45)-stored[i])),
        loss=(q[i]-retain)*(.00155+.0024*smooth(2.0,6.73,x)),
        pre=q[i]-retain-loss,loop=pre*.067*bell((x-3.20)/1.82),here=pre-loop,
        advect=here*clamp(.30+.15*(.96/w),.38,.67),
        spread=here*.024;
      stored[i]+=retain;returned+=loss;eddy[i]+=loop;
      next[i]+=here-advect-spread;
      if(i+1<YEN_CELLS)next[i+1]+=advect;else returned+=advect;
      if(i>0)next[i-1]+=spread;else next[i]+=spread;
    }
    q.set(next);tick++;
  };
  // Preview opens after the first natural transit. This draws from the same
  // finite store; it is not an infinite preset density.
  for(let i=0;i<159;i++)step();
  const pack=()=>{
    for(let i=0;i<YEN_CELLS;i++){
      texture[i*4]=range(q[i],0,.75);
      texture[i*4+1]=profile[i][0];
      texture[i*4+2]=profile[i][1];
      texture[i*4+3]=profile[i][2];
      texture[(YEN_CELLS+i)*4]=range(eddy[i],0,.34);
      texture[(YEN_CELLS+i)*4+3]=255;
    }
    return texture;
  };
  return {step,pack,
    advance(now,open){
      if(previous===null){previous=now;return false}
      elapsed+=clamp(now-previous,0,.20);previous=now;
      let updated=false;
      while(elapsed>=YEN_DT){step(open);elapsed-=YEN_DT;updated=true}
      return updated;
    },
    sample:i=>q[i],
    ledger:()=>{
      const rotating=sum(eddy),moving=sum(q)+rotating,retained=sum(stored);
      return {stock,reserve,released,moving,retained,returned,tick,
        head:q[2],neck:q[15],lee:q[23],tail:q[30],rotating,
        residual:stock-(reserve+moving+retained+returned)};
    }
  };
}
