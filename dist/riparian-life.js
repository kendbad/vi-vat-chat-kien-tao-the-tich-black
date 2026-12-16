// Bounded Mạch Xuân-inspired riparian succession on the existing Suối Ngân
// bank. This adds only organisms and embedded small deposits; it never
// creates soil, moves water, changes the channel or touches the specimen.
import {LEAF,WOOD,ROCK,X,Y,PI,TAU,add,mad,mul,axis,unit,sub,cross,lerp,rng,clamp,mix,smooth,fb,noise,sin,cos} from './core.js';
import {growOrgan,flower} from './organs.js';
import {bladeData,bladeTuft,compoundFern} from './botany.js';
import {probe} from './water.js';

const CENTER=2.95, HEIGHT=1.81, MARGIN=.24, BUDGET=13200;
const S=(a,b,v)=>smooth(a,b,v);
// Relative to the old bank; the broken drift line is also the source of the
// local sediment/moss field on the shared shelf vertices.
const fragments=[
 [-.94,.65,.338,.129,.61],[-.57,.52,.190,.103,.92],[-.02,.76,.356,.118,-.27],
 [.38,.59,.130,.091,.43],[.81,.98,.293,.159,-.54],[1.27,.82,.197,.125,.97],
 [-.68,1.86,.241,.144,-.33],[.74,2.01,.245,.167,.21]];
export function riparianGround(base,p,n,d){
 const z=p[2],zone=influence(d,z),age=S(.23,.87,n[1]);
 if(zone<=.03||d<.25)return base;
 const noiseBed=fb(p[0]*1.22,p[1]*1.4,z*1.21),settle=S(.10,.74,zone)*S(.26,.52,d);
 let halo=0;
 for(const [off,v,A] of fragments){
   const k=(z-CENTER-off)/(A+.27),j=(d-v)/(A+.16);
   halo=Math.max(halo,Math.exp(-1.79*(k*k+j*j)));
 }
 const wetToe=(1-S(.54,1.44,d))*S(.46,.92,age),
   matte=lerp([.202,.216,.153],[.247,.277,.152],clamp(.51+.41*noiseBed)),
   mottled=lerp(matte,[.205,.282,.122],clamp(.19+.51*wetToe+.47*noiseBed));
 return lerp(base,mottled,clamp((halo*.44+.10*wetToe)*settle*(.67+.33*age)));
}
const centerD=z=>1.43+.19*sin((z-CENTER)*1.63)+.085*(z-CENTER);
function influence(d,z){
  const nz=(z-CENTER)/HEIGHT,nx=(d-centerD(z))/1.31;
  return 1-(nx*nx+nz*nz+.12*nx*nz);
}
export function habitatMask(x,z,{edgeX,width}){
  const d=edgeX(z)-x,w=width(z);
  return Number.isFinite(d)&&w>1.1&&d>.38&&d<w-MARGIN&&influence(d,z)>.27;
}

function inspect({surface,edgeX,width,anchor,seed,stage},x,z,reach=.10){
  const e=edgeX(z),d=e-x,w=width(z),core=influence(d,z),y=surface(x,z);
  if(!Number.isFinite(y)||!Number.isFinite(w)||core<=.05||d<reach+MARGIN||d>w-reach-MARGIN)return null;
  const gap=Math.hypot(x-anchor[0],(z-anchor[2])*1.07);
  if(gap<1.54+reach)return null;
  const yt=surface(x-.13,z),yb=surface(x+.13,z),yf=surface(x,z-.13),yr=surface(x,z+.13);
  if(![yt,yb,yf,yr].every(Number.isFinite))return null;
  const slope=Math.hypot(yt-yb,yf-yr)/.26, toe=surface(e-.082,z);
  if(!Number.isFinite(toe)||slope>1.45)return null;
  const {water}=probe(x,z,seed,stage),grain=fb(x*.78,.81,z*.97),
        height=Math.max(0,y-toe),chroma=clamp(.49+.61*grain),
        moisture=clamp(.92-.54*S(.42,2.63,d)-.17*S(.12,.81,height)-.14*S(.4,1.75,y-water)
              +.27*grain-.12*S(.34,1.26,slope)),
        shade=clamp(.25+.49*S(.91,2.41,d)+.19*S(4.9,2.4,gap)+.16*grain);
  return {x,y,z,d,core,slope,gap,moisture,shade,chroma};
}

function miniature(m,q,SZ,r,age,bloom){
  // A compact descendant of the existing Mạch Xuân / Bích Tâm organ:
  // spiral growth, teal longitudinal ribs and worn golden margins.
  const n=5+Math.floor(3*age),off=r()*TAU,turn=r()<.5?-1:1,base=[q.x,q.y-.021,q.z],
        green=lerp([.048,.198,.131],[.035,.19,.18],q.shade);
  for(let j=0;j<n;j++){
    const a=off+j*2.39996,f=axis(a),u=axis(a+PI/2),p=j/n,
          L=SZ*(.64+.45*r())*(.73+.27*age),lean=.86-.51*p,stretch=.32+.61*p;
    growOrgan(m,t=>mad(mad(mad(base,f,L*(lean*t+.161*sin(PI*t))),u,L*turn*t*t*(.065+.16*p)),
         Y,L*(stretch*t+.24*sin(PI*t)-.079*t*t*cos(t*TAU))),
      (t,c,s,a)=>{
        const b=sin(PI*t**1.05)**.68;
        return [.129*L*b*(1+.045*sin(18*t)),.022*L*b,
          L*b*(.052*c*c-.029*Math.exp(-63*c*c)+.036*sin(t*4)*c)];
      },8,8,u,(t,c,s)=>{
        const body=lerp(green,[.37,.62,.31],clamp(t+.093*sin(5*t)));
        return lerp(mul(body,1+.12*Math.exp(-75*c*c)),[.78,.62,.26],.68*Math.max(Math.abs(c)**12,t**8))
      },LEAF,.66,.016*L);
  }
  if(bloom){
    const tip=add(base,[.09*SZ,1.46*SZ,.08*SZ]);
    growOrgan(m,t=>mad(lerp(base,tip,t),axis(off),SZ*.16*sin(PI*t)),
      (t,c)=>{const R=SZ*(.021-.014*t);return [R,R,0]},4,5,X,
      t=>lerp([.18,.27,.092],[.38,.47,.21],t),WOOD,.74,0,true);
    flower(m,tip,SZ*.187,r,[.92,.66,.29],6);
  }
}

function pebbledShelf(m,q,A,B,H,r,turn,surface,groundColor){
  // A closed shale lens with a gently submerged, terrain-following rim.
  // A buried convex sphere leaves a shaded cut lip at its intersection;
  // approach actual soil with a zero-slope cap instead.
  const rails=9,radii=[1.04,.79,.53,.24],phase=r()*TAU,co=cos(turn),si=sin(turn),
        first=m.xyz,base=m.vertex([q.x,q.y-H*1.14,q.z],[0,-1,0],[.164,.184,.133],ROCK,.84);
  function at(rr,a){
    const facet=1+.13*sin(3*a+phase)+.070*cos(5*a+phase),
      ox=A*(rr*cos(a)*facet+.056*(1-rr)),oz=B*(rr*sin(a)*facet-.035*(1-rr)),
      x=q.x+co*ox-si*oz,z=q.z+si*ox+co*oz,
      sample=surface(x,z),bed=Number.isFinite(sample)?sample:q.y;
    const k=Math.max(0,1-rr*rr),
      warp=1+.18*sin(1.32*(x-q.x)/A+.63*cos((z-q.z)*3.15+phase))+.095*cos(2*a+phase)*rr;
    return [x,bed-.012+H*.73*k*k*warp,z];
  }
  function tint(p,n,rr){
    const [x,y,z]=p,soilY=surface(x,z),atten=.13+.07*fb(x*3.1,y*4.8,z*3.2),
      sediment=groundColor?.([x,Number.isFinite(soilY)?soilY:q.y,z],n,q.d+q.x-x)??[.23,.277,.142],
      slate=lerp([.253,.258,.192],[.337,.341,.261],clamp(.48+.24*sin(y*27+x*5.2)+atten)),
      matte=lerp(slate,[.212,.288,.122],clamp(.13+.58*q.moisture+.10*sin(z*13.5))),
      weight=(1-S(.57,1.01,rr))*.64;
    return lerp(sediment,matte,weight);
  }
  let prev=first+1;
  for(let j=0;j<radii.length;j++){
    const rr=radii[j],k0=m.xyz;
    for(let k=0;k<rails;k++){
      const a=k*TAU/rails,p=at(rr,a),n=unit(cross(sub(at(rr,a+.019),at(rr,a-.019)),sub(at(rr+.017,a),at(rr-.017,a))));
      m.vertex(p,n,tint(p,n,rr),ROCK,.81+.049*rr);
    }
    for(let i=0;i<rails;i++){
      const k=(i+1)%rails;
      if(j)m.quad(prev+i,k0+i,k0+k,prev+k);
      else m.tri(base,k0+i,k0+k);
    }
    prev=k0;
  }
  const p=at(0,phase),normal=unit(cross(sub(at(.035,PI*.5),at(.035,PI*1.5)),sub(at(.035,0),at(.035,PI)))),
        tip=m.vertex(p,normal,tint(p,normal,0),ROCK,.81);
  for(let i=0;i<rails;i++)m.tri(tip,prev+(i+1)%rails,prev+i);
}

function tuft(m,q,r,s,age,moss=false){
  const n=6,p=[q.x,q.y-(moss?.008:.021),q.z],leaves=[],
        c=moss?lerp([.144,.289,.092],[.329,.452,.154],q.moisture)
              :lerp([.129,.255,.107],[.31,.462,.146],q.moisture*.63+q.chroma*.34),
        phase=TAU*r();
  for(let j=0;j<n;j++){
    const L=s*(.42+.53*r())*(.69+.31*age),dir=axis(phase+j*2.39996+r()*.44,moss?.41+1.03*r():1.10+1.17*r());
    leaves.push(bladeData(p,mul(unit(dir),L),L*(moss?.096:.082),mul(c,.82+.32*r()),r,L*(moss?.063:.18)))
  }
  bladeTuft(m,leaves);
}
export function growRiparianHabitat(m,ctx){
 const {surface,edgeX,width,anchor,seed,stage,groundColor}=ctx,r=rng((seed^0x7245af91)>>>0),
       before=m.num,bv=m.xyz,age=clamp(ctx.growth??stage,.2,1),counts={rosettes:0,ferns:0,grass:0,moss:0,stones:0},
       ranges={x:[Infinity,-Infinity],z:[Infinity,-Infinity],d:[Infinity,-Infinity],moisture:[Infinity,-Infinity]},spots=[];
 const spent=()=> (m.num-before)/3,room=max=>spent()+max<=BUDGET;
 const at=(d,z,reach)=>inspect(ctx,edgeX(z)-d,z,reach);
 const near=(q,d=.24)=>spots.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<d);
 const reserve=q=>spots.push(q);
 const count=(q,key,n=1)=>{
    counts[key]+=n;
    for(const k in ranges){ranges[k][0]=Math.min(ranges[k][0],q[k]);ranges[k][1]=Math.max(ranges[k][1],q[k])}
 };
 // One crescent of bank-side fragments defines a pale sight line rather
 // than a raised rock wall. High foliage is offset into deeper soil pockets.
 for(const [off,u,R,H,bias] of fragments){
   const z=CENTER+off+(r()-.5)*.14,d=u+(r()-.5)*.08,q=at(d,z,R*.76);
   if(!q||!room(72))continue;
   pebbledShelf(m,q,R,R*(.55+.39*r()),H*(.84+.31*r()),r,bias+.39*r(),surface,groundColor);
   count(q,'stones');reserve(q);
 }
 // Four readable groups, rooted into distinct levels of that same slope.
 const colonies=[[-.68,1.34,.44,true],[-.23,1.82,.51,true],[.42,1.27,.44,false],[.72,1.76,.41,true],[-1.18,1.34,.29,false]];
 for(const [off,d0,H,bloom] of colonies){
    const z=CENTER+off+(r()-.5)*.12,d=d0+(r()-.5)*.12,q=at(d,z,H*.65);
    if(!q||q.core<.26||q.slope>1.08||near(q,.34)||!room(bloom?1280:900))continue;
    miniature(m,q,H*(.88+.22*r()),r,age,bloom);count(q,'rosettes');reserve(q);
 }
 for(const [off,d,H] of [[-.73,2.18,.49],[.19,2.24,.57],[.86,1.38,.46],[-.07,.98,.33]]){
    const q=at(d+(r()-.5)*.10,CENTER+off+(r()-.5)*.13,H*.52);
    if(!q||q.moisture<.19||q.core<.23||near(q,.27)||!room(800))continue;
    compoundFern(m,[q.x,q.y-.018,q.z],H*(.74+.26*age),r,6);count(q,'ferns');reserve(q);
 }
 // Seeded contact positions across the patch; leave gaps where it is steep,
 // where roots occupy room, or where the stone trace should stay readable.
 for(let i=0;i<126;i++){
    const z=CENTER+(r()-.5)*HEIGHT*2,d=centerD(z)+(r()-.5)*2.55,
      q=at(d,z,.13),p=r(),sizeK=r();
    if(!q||!room(48)||q.core<.16||q.slope>1.05||near(q,.158))continue;
    const drip=(1-S(.68,1.23,d))*S(.27,.72,q.core),moss=q.moisture>.34&&d<1.14&&p>.31+.17*(1-drip);
    if(moss){
      if(counts.moss>=23)continue;
      tuft(m,q,r,.036+.075*sizeK,age,true);count(q,'moss');
    }else{
      if(counts.grass>=54||p>.43+.51*q.core-.19*q.slope-.22*drip||d<.81&&sizeK>.37)continue;
      tuft(m,q,r,(.112+.34*sizeK)*(.65+.25*q.shade+.18*S(.92,1.83,d)),age);count(q,'grass');
    }
 }
 for(const k in ranges)if(!ranges[k].every(Number.isFinite))ranges[k]=null;
 return {counts,vertices:m.xyz-bv,triangles:spent(),bounds:ranges,centerZ:CENTER,budget:BUDGET};
}
