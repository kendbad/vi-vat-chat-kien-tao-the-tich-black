import {noise,fb,sin,cos,max,min,abs,pow,sqrt,exp,atan2,TAU,PI,floor,add,sub,mul,mad,dot,len,cross,unit,Y,X,lerp,rng,axis,clamp,mix,smooth,curve,LEAF,PETAL,MOSS,WOOD,BLOOM,ROCK,GEM} from './core.js';
import {Volume} from './volume.js';
import {fern,rosette,flower,leaflet,tendril} from './organs.js';
import {bladeData} from './botany.js';
import {shadedGrass,layeredFern} from './understory.js';

// A directional deposit. Exposed height, moisture and softness all use the
// same warped lamination coordinate. Hard bands stand out, softer bands retreat.
export function horizon(x,z,k=0){
  return .15*sin(1.33*x+.44*z+k)+.17*sin(1.73*z+k)+.28*fb(.73*x,k,.73*z);
}
export function substrate(m,r,R=5,depth=1.8,key=0,weather=1,mode='bed'){
  const step=R/(mode==='cliff'?50:58),cliff=mode==='cliff',rock=mode==='rock',
    H=cliff?3.25*R:rock?1.11*R:0, Z=cliff?.59:.86,
    vol=new Volume([-R*1.42,-depth*1.6-.87,-R*1.36],[R*1.42,H*1.43+1.1,R*1.36],step);
  const layer=(x,y,z)=>y*1.93+.21*x+.39*sin(.7*x-1.35*z)+.43*noise(x*.37,y*.28,z*.42+key);
  const humidity=(x,y,z)=>clamp(.58+.38*fb(x*.48+key,y*.45,z*.51)+.19*cos(1.6*z+.3*x)-y*.018);
  const crust=(x,y,z)=>{
    const d=sqrt(x*x+z*z/(Z*Z));
    if(d>1.33*R)return d-R;
    const t=clamp(y/(H||1)),j=layer(x,y,z),w=sin(j*3.5),
          seams=(1-abs(sin(1.5*j)))**3, grain=fb(.88*x+key,.58*y,.89*z),
          plate=.065*w-.155*seams+.07*grain,
          fissure=max(0,.14-abs(sin(x*1.73+.198*y+.36*sin(z*1.2)+.32*grain)))*1.4,
          vein=fb(.53*x+key,y*.14,.59*z),h=horizon(x,z,key),
          factor=1+.16*vein-.095*t+.047*sin(j*1.2)-.12*max(0,t-.64),
          edge=d-R*factor-weather*(.49*vein+.13*grain+plate-fissure),
          base=-depth*(1.07-.68*pow(d/R,2))+.28*vein+.29*h;
    let cap=h;
    if(cliff||rock){
      const side=sin(x*.72-z*.91);
      cap+=H*(.78+.17*vein+.12*side+.095*sin(x*2.5+vein)+.045*grain-.24*(d/R)**4);
    }
    const loft=max(edge,base-y,y-cap);
    let hole=999;
    if(rock){
      const xx=x-.23*sin(z*1.35)-.16*R,dy=y-.44*H-.21*sin(x*1.1+z*.4);
      hole=sqrt(.56*xx*xx+dy*dy)-R*.2+grain*.29;
    }
    if(cliff) {
      const dx=x+R*.1+.34*sin(.7*z),dy=y-H*.21-.17*sin(x*2.17);
      hole=sqrt(dx*dx+dy*dy*.53)-R*.29+.36*grain;
    }
    return max(loft,-hole);
  };
  vol.populate(crust);
  vol.extract(m,(p,n)=>{
    const [x,y,z]=p,moist=humidity(...p),j=layer(...p),f=fb(x*2,y*2,z*2),
    fleck=.53+.15*cos(j*3.3)+.24*noise(.9*x,y*1.18,z*.87)+.24*f;
    const moss=clamp((moist-.31)*2.5+n[1]*.9+f*.7-.68)*smooth(-depth*.87,-.1,y);
    const ash=lerp([.12,.155,.17],[.55,.49,.39],clamp(fleck)),
          tint=lerp(ash,[.25+.12*f,.32+.16*f,.13+.08*f],moss);
    return [mul(tint,(.69+.31*smooth(-depth,.3,y))*(1-.12*moist)),ROCK,.73+.18*sin(j)]
  });
  // Probe real volume columns and face transition points, never the bounding box.
  function surface(x,z){
    let y=H*1.38+1;
    for(;y>=-depth;y-=step*1.5)if(crust(x,y,z)<0)break;
    if(y< -depth)return null;
    let a=y,b=y+step*1.5;
    for(let j=0;j<6;j++){let v=(a+b)*.5;if(crust(x,v,z)<0)a=v;else b=v}
    return [x,a,z];
  }
  function face(x,y){
    for(let z=R*.95;z>-R*.8;z-=step*.7)if(crust(x,y,z)<0)return [x,y,z];
    return null;
  }
  for(let j=0;j<(H?15:5);j++){
    let last=null;
    for(let i=-30;i<=30;i++){
      const x=i*R*.028,y=H?H*(j/16)-.19*sin(.66*x)-.15*x:-.19-j*depth*.14-.11*sin(.91*x);
      const p=[x,y,.18*R*sin(j*.39)];
      if(crust(...p)>0){last=null;continue}
      if(last)m.line(last,p,.36+.3*sin(y));last=p
    }
  }
  return {surface,humidity,face,crust};
}

// Kinetic polytope: clip each growing lattice facet by every competing plane.
// Unequal facet velocities and local depletion determine the surviving faces.
function nucleate(m,seed,dir,width,h,grain,r,tone){
  const n=unit(dir),u=unit(cross(n,X)),v=cross(n,u),planes=[],spin=r()*TAU;
  const a=add(seed,mul(n,h*.28));
  for(let j=0;j<6;j++){
    const b=spin+j*TAU/6,p=add(mul(u,cos(b)),mul(v,sin(b)));
    planes.push([p,width*(.86+.21*r())]);
    planes.push([unit(mad(p,n,.75+.24*r())),h*(.41+.074*r())+width*.17]);
    planes.push([unit(mad(p,n,-1.21)),h*.22+width*.55])
  }
  planes.push([n,h*(.647+.08*r())],[mul(n,-1),h*.35]);
  for(const [normal,d] of planes){
    const b=mul(normal,d),q=unit(cross(normal,abs(normal[0])<.9?X:Y)),s=cross(normal,q);
    let loop=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([k,j])=>mad(mad(b,q,k*h*3),s,j*h*3));
    for(const [other,H] of planes){
      if(other===normal||!loop.length)continue;
      let clipped=[];
      for(let j=0;j<loop.length;j++){
        const A=loop[j],B=loop[(j+1)%loop.length],fa=dot(A,other)-H,fb=dot(B,other)-H;
        if(fa<=0)clipped.push(A);
        if((fa<=0)!==(fb<=0))clipped.push(lerp(A,B,fa/(fa-fb)));
      }
      loop=clipped;
    }
    if(loop.length<3)continue;
    const first=m.xyz,shade=.9+.18*r();
    for(let j=0;j<loop.length;j++){
      const p=loop[j],t=clamp(dot(p,n)/h+.33);
      m.vertex(add(p,a),normal,mul(lerp([.044,.138,.126],tone,t**.7),shade),GEM,grain*(1-.3*t));
    }
    for(let j=1;j<loop.length-1;j++)m.tri(first,first+j,first+j+1);
  }
  m.line(seed,mad(a,n,h*.62),grain);
}
export function crystals(m,r,bed,stage=1,n=126,scale=1,center=[0,0]){
  let formed=0;
  for(let i=0;i<n;i++){
    let a=i*2.4+noise(i,1,3)*.32,rad=scale*(.14+sqrt(i/n)*2.6)*(.79+.26*r()),
        x=center[0]+rad*cos(a),z=center[1]+rad*sin(a)*.72,
        base=bed.surface(x,z);
    if(!base)continue;
    base[1]-=.12*scale;
    const tilt=rad/scale*.36+.18*r(),dir=add(mul(axis(a),tilt),[.14,1,-.09]),
      h=scale*(.38+2.27*exp(-.032*i))*(.52+.84*r())*(.43+.57*stage),
      width=h*(.13+.16*r()),chroma=.22+.74*r(),
      tint=r()<.17?[.98,.69,.34]:lerp([.17,.56,.51],[.63,.89,.77],chroma);
    nucleate(m,base,dir,width,h,.87,r,tint);formed++
  }
  m.info.nuclei=(m.info.nuclei||0)+formed;
}
export function colony(m,r,bed,amount,radius,scale,cliff=false,rootedBladeStudy=false){
  let grown=0;
  for(let i=0;i<amount;i++){
    const a=i*2.399963+1.2*r(),rad=radius*sqrt(r()),x=rad*cos(a),z=rad*.77*sin(a);
    const p=cliff&&i%2?bed.face(x,r()*radius*2.82):bed.surface(x,z);
    if(!p)continue;
    let moisture=bed.humidity(...p),light=.54+.28*sin(.92*x-.82*z)+.13*r(),
        nutrients=clamp(.58+.57*noise(x*.66,1,z*.99));
    if(moisture*nutrients+.24*light<.19+r()*.17)continue;
    grown++;
    const s=scale*(.46+.58*r())*(.36+.69*moisture+.27*nutrients),chance=r();
    p[1]-=.013*s;
    if(chance<.039&&light>.3){(rootedBladeStudy?layeredFern:fern)(m,p,s*(.74+r()*.8),r,7);continue}
    if(chance<.083&&light>.43){flower(m,p,s*.37,r,[1,.56,.19],6);continue}
    const col=lerp([.12,.23,.095],[.45,.55,.16],clamp(light*.65+r()*.36));
    const leaves=rootedBladeStudy?[]:null;
    for(let j=0;j<6;j++){
      const ph=a+j*2.4,l=s*(.13+.27*r()),d=mul(axis(ph,.87+r()*2.6),l*.61),tint=mul(col,.89+.34*r());
      if(leaves)leaves.push(bladeData(p,d,l*.097,tint,r,l*.12));
      else leaflet(m,p,d,l*.097,tint,r,LEAF,l*.12)
    }
    if(leaves)shadedGrass(m,leaves);
  }
  m.info.microColonies=(m.info.microColonies||0)+grown;
}
