import {noise,fb,sin,cos,max,min,abs,pow,sqrt,exp,atan2,TAU,PI,floor,add,sub,mul,mad,dot,len,cross,unit,Y,X,lerp,rng,axis,clamp,mix,smooth,curve,LEAF,PETAL,MOSS,WOOD,BLOOM,ROCK,GEM} from './core.js';
import {Volume} from './volume.js';
import {fern,flower,leaflet,tendril} from './organs.js';
import {bladeData,bladeTuft,compoundFern} from './botany.js';
import {woodyEpiphytes,layeredFern} from './understory.js';

// One measured tapered skin. A fork uses a small aperture inside a parent
// face, rather than a separate root cap planted at its axis. This is budget
// neutral: the frame adds six triangles, the fused child spends six fewer.
function girdle(m,a,b){
  let i=0,j=0;
  while(i<a.length||j<b.length){
    const x=a[i%a.length],y=b[j%b.length];
    if((i+1)*b.length<=(j+1)*a.length){m.tri(x,a[(i+1)%a.length],y);i++}
    else {m.tri(x,b[(j+1)%b.length],y);j++}
  }
}
function stemSkin(m,path,radius,sections,portPlans,color,foot=null){
  const pos=t=>path(t),
    direction=t=>unit(sub(pos(min(1,t+.008)),pos(max(0,t-.008)))),
    started=pos(0),rings=[],faces=[],middles=[];
  let side=X,d0=direction(0);
  if(foot){
    const f=sub(m.pt(foot[0]),started);side=unit(mad(f,d0,-dot(f,d0)));
  }
  for(const [t,N] of sections){
    const p=pos(t),d=direction(t);
    if(abs(dot(side,d))>.982||len(side)<.75)side=abs(dot(d,Y))<.91?Y:X;
    side=unit(mad(side,d,-dot(side,d)));
    const up=cross(d,side),ring=[],R=radius(t);
    for(let j=0;j<N;j++){
      const a=j*TAU/N,c=cos(a),s=sin(a),r=R*(1+.052*sin(a*3+t*7));
      const q=mad(mad(p,side,c*r),up,s*r*(.93+.06*sin(3*t)));
      ring.push(m.vertex(q,unit(mad(mad(mul(side,c),up,s),d,.094+.061*t)),
        mul(color,.861+.214*t+.033*sin(a*2+t)),WOOD,.762-.114*t));
    }
    rings.push(ring);middles.push(mul(ring.reduce((sum,i)=>add(sum,m.pt(i)),[0,0,0]),1/N));
  }
  const a0=rings[0],tip=rings.at(-1),d1=direction(1),
    tail=m.vertex(mad(pos(1),d1,radius(1)*.53),d1,mul(color,1.081),WOOD,.55);
  if(foot)girdle(m,foot,a0);
  else{
    const k=m.vertex(started,mul(d0,-1),mul(color,.81),WOOD,.8);
    for(let j=0;j<a0.length;j++)m.tri(k,a0[(j+1)%a0.length],a0[j]);
  }
  const at=t=>{
    if(t<=sections[0][0])return lerp(started,middles[0],t/sections[0][0]);
    let j=1;while(j<sections.length-1&&t>sections[j][0])j++;
    return lerp(middles[j-1],middles[j],clamp((t-sections[j-1][0])/(sections[j][0]-sections[j-1][0])));
  };
  for(let i=0;i<rings.length-1;i++){
    const a=rings[i],b=rings[i+1];
    if(a.length!==b.length){girdle(m,a,b);continue;}
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length,ids=[a[j],a[k],b[k],b[j]],
        points=ids.map(i=>m.pt(i)),center=mul(points.reduce((s,p)=>add(s,p),[0,0,0]),.25),
        t=(sections[i][0]+sections[i+1][0])*.5,root=at(t),out=unit(sub(center,root));
      faces.push({ids,points,center,root,out,t,
        minT:sections[i][0],maxT:sections[i+1][0],used:null});
    }
  }
  // Assign real holes to nearby faces, not to one shared endpoint. A frame
  // always remains between adjacent apertures, even on the same axial band.
  const allocated=portPlans.map(plan=>{
    let chosen=null,score=Infinity;
    for(const f of faces){
      if(f.used)continue;
      const target=unit(sub(plan.seek,f.root)),quality=7.7*abs(f.t-plan.t)+1.17*(1-dot(f.out,target));
      if(quality<score){score=quality;chosen=f;}
    }
    if(!chosen)throw new RangeError('No cambium aperture for shoot');
    chosen.used=plan;return chosen;
  });
  function corner(f,u,v){
    const {points:[a,b,c,d]}=f;
    return u>=v?add(add(mul(a,1-u),mul(b,u-v)),mul(c,v)):
      add(add(mul(a,1-v),mul(c,u)),mul(d,v-u));
  }
  for(const f of faces){
    const [a,b,c,d]=f.ids,plan=f.used;
    if(!plan){m.quad(a,b,c,d);continue;}
    const P=f.points, angleWidth=(len(sub(P[1],P[0]))+len(sub(P[2],P[3])))*.5,
      step=(len(sub(P[3],P[0]))+len(sub(P[2],P[1])))*.5,
      w=clamp(plan.radius*.86/max(.004,angleWidth),.115,.392),
      h=clamp(plan.radius*.92/max(.009,step),.105,.372),
      v=clamp((plan.t-f.minT)/(f.maxT-f.minT),.113+h,.887-h);
    const rim=[[.5-w,v-h],[.5+w,v-h],[.5+w,v+h],[.5-w,v+h]].map(([u,k])=>
      m.vertex(corner(f,u,k),unit(mad(f.out,direction(f.t),.151)),mul(color,.91+.18*f.t),WOOD,.725));
    for(let j=0;j<4;j++){const k=(j+1)%4;m.quad(f.ids[j],f.ids[k],rim[k],rim[j]);}
    const p=mul(rim.reduce((s,i)=>add(s,m.pt(i)),[0,0,0]),.25),t=mix(f.minT,f.maxT,v),base=at(t);
    f.hole={rim,p,out:unit(sub(p,base)),axis:direction(t),base,parentR:radius(t)};
  }
  for(let j=0;j<tip.length;j++)m.tri(tail,tip[j],tip[(j+1)%tip.length]);
  return {ports:allocated.map(f=>f.hole),at};
}

function growFrom(guide,port,settle=.52){
  const P=port.p,Q=curve(guide,settle).slice(0,3),towards=unit(sub(Q,P)),
    oldTangent=unit(sub(curve(guide,settle+.008),curve(guide,settle-.008))),
    emerging=unit(mad(towards,port.out,clamp(.66-dot(towards,port.out),.24,.79))),
    reach=len(sub(Q,P));
  return t=>{
    let p;
    if(t>=settle)p=curve(guide,t).slice(0,3);
    else{
      const u=t/settle,z=u*u,h=z*u;
      p=add(add(mul(P,1+2*h-3*z),mul(Q,3*z-2*h)),
        add(mul(emerging,reach*(u-2*z+h)*.815),mul(oldTangent,reach*(h-z)*1.21)));
    }
    const v=sub(p,port.base),side=mad(v,port.axis,-dot(v,port.axis)),s=len(side),
      shift=clamp(port.parentR*1.02+curve(guide,t)[3]*.63-s,0,.048)*
        smooth(.014,.13,t)*(1-smooth(.43,.67,t));
    return mad(p,s>.0003&&dot(side,port.out)>.0?unit(side):port.out,shift);
  };
}

// Six vertices, eight triangles: spend the existing shoulders at different
// stations along the rib. The offset top/bottom samples enclose matter over the
// same footprint. The tapered base sits inside its real supporting twig.
function leafStandard(m,p,d,w,color,rnd){
  const [f,g,q,j]=rnd,v=unit(d),side=unit(cross(v,[f*.42-.21,1,g*.38-.19])),
    n=cross(side,v),roll=(q-.5)*1.4,up=add(mul(n,cos(roll)),mul(side,sin(roll))),
    across=cross(v,up),phase=(j-.5)*3.1,tw=(g-.5)*.37,
    shoulder=.403+.109*sin(phase+1.02),heel=.591-.085*sin(phase+1.14),
    c=.493+.082*(j-.5),neckBend=.24+.3*f,
    bend=t=>w*(neckBend*sin(PI*t)-.259*t*t+.116*sin(phase+t*5.4)*sin(PI*t)),
    swing=t=>w*(.126*sin(phase)*sin(PI*t)+.151*t*t*sin(phase*.5+t*3)),
    P=(t,x,y)=>mad(mad(mad(p,d,t),across,w*x+swing(t)),up,bend(t)+w*y),
    pos=[
      p,
      P(shoulder,.91+.203*(g-.5),tw+.115*sin(phase)),
      P(c,.083*sin(phase),.231+.090*(f-.5)),
      P(heel,-.925+.242*(f-.5),-tw-.081*sin(phase)),
      P(c,.083*sin(phase),-.171-.047*g),
      P(1,0,.062*sin(phase))
    ],
    rho=.45+.13*j,
    tints=[.649,.925,1.092,.955,.814,1.031],flex=[0,.013,.014,.014,.014,.03],
    ns=Array.from({length:6},()=>[0,0,0]),
    ix=[[2,0,1],[2,1,5],[2,5,3],[2,3,0],[4,1,0],[4,5,1],[4,3,5],[4,0,3]];
  for(const [a,b,c] of ix){
    const N=cross(sub(pos[b],pos[a]),sub(pos[c],pos[a]));
    ns[a]=add(ns[a],N);ns[b]=add(ns[b],N);ns[c]=add(ns[c],N);
  }
  const head=m.xyz;
  for(let i=0;i<6;i++)m.vertex(pos[i],unit(ns[i]),mul(color,tints[i]),LEAF,rho*(i===5?.75:1),flex[i]);
  for(const [a,b,c] of ix)m.tri(head+a,head+b,head+c);
}


// Five perimeter samples and one rib replace the old four-sided diamond.
// The small convex envelope chooses a closed eight-face skin for this blade's
// own twist, underfold and left/right imbalance. No photo or alpha leaf.
const bladeFaces=[],rimNormals=new Float64Array(18);
for(let a=0;a<4;a++)for(let b=a+1;b<5;b++)for(let c=b+1;c<6;c++)bladeFaces.push([a,b,c]);
function hoangBlade(m,p,d,w,color,rnd){
  const [f,g,q,j]=rnd,v=unit(d),side=unit(cross(v,[f*.42-.21,1,g*.38-.19])),n=cross(side,v),
    roll=(q-.5)*1.4,up=add(mul(n,cos(roll)),mul(side,sin(roll))),across=cross(v,up),
    turn=(j-.5)*3.2,hand=f<.5?1:-1,flute=.20+.24*g,twist=.37*(f-.5);
  const foil=(t,x,h)=>{
    const swing=w*.178*sin(turn+.7)*sin(t*PI),curvature=w*(flute*sin(t*PI)-.23*t*t+.105*sin(PI*t*2+turn)*sin(PI*t)),
      sy=curvature+w*(h+twist*x*t+.062*sin(5.1*t+turn)*x*x);
    return mad(mad(mad(p,d,t),across,w*x*hand+swing),up,sy);
  };
  const t0=.299+.071*f,t1=.544+.063*q,t2=.452+.123*g,rib=.492+.097*(j-.5),
    pos=[p,foil(t0,.679+.146*g,-.08+.09*q),foil(t1,.847+.114*q,.081*sin(turn)),
         foil(1,0,.118*(.5-g)),foil(t2,-.901-.085*f,.078+.107*(g-.5)),
         foil(rib,.089*sin(turn*1.19),.299+.117*f)],
    shades=[.659,.904,1.023,1.055,.934,1.097],times=[0,t0,t1,1,t2,rib],
    faces=[];
  rimNormals.fill(0);
  for(const [a,b,c] of bladeFaces){
    const P=pos[a],Q=pos[b],R=pos[c], ux=Q[0]-P[0],uy=Q[1]-P[1],uz=Q[2]-P[2],
      vx=R[0]-P[0],vy=R[1]-P[1],vz=R[2]-P[2],
      nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    let posSide=false,negSide=false;
    for(let k=0;k<6;k++)if(k!==a&&k!==b&&k!==c){
      const T=pos[k],z=nx*(T[0]-P[0])+ny*(T[1]-P[1])+nz*(T[2]-P[2]);
      if(z>1e-13)posSide=true;
      if(z< -1e-13)negSide=true;
    }
    if(posSide===negSide)continue;
    const k=posSide?-1:1;
    rimNormals[a*3]+=nx*k;rimNormals[a*3+1]+=ny*k;rimNormals[a*3+2]+=nz*k;
    rimNormals[b*3]+=nx*k;rimNormals[b*3+1]+=ny*k;rimNormals[b*3+2]+=nz*k;
    rimNormals[c*3]+=nx*k;rimNormals[c*3+1]+=ny*k;rimNormals[c*3+2]+=nz*k;
    faces.push(posSide?[a,c,b]:[a,b,c]);
  }
  if(faces.length!==8){leafStandard(m,p,d,w,color,rnd);return;}
  const root=m.xyz,rho=.45+.13*j;
  for(let i=0;i<6;i++)m.vertex(pos[i],unit(rimNormals.subarray(i*3,i*3+3)),mul(color,shades[i]),LEAF,rho*(i===3?.75:1),.03*times[i]*times[i]);
  for(const [a,b,c] of faces)m.tri(root+a,root+b,root+c);
}


// Standalone Hoàng Diệp: genuine joined petiole and a curved blade. This
// crown path is never used by the streamside specimen.
function galleryLeaf(m,p,d,w,color,rnd){
  // Broad, mature blades carry a second fold; the narrower shoots keep one.
  // This is decided from the blade itself, never its camera or distance.
  const length=len(d);
  const form=w>.051 && w/length>.189 ? 12 : 10;
  const [a,b,c,f]=rnd,along=unit(d),side=unit(cross(along,[a*.42-.21,1,b*.38-.19])),
    rawUp=cross(side,along),turn=(c-.5)*1.36,
    up=add(mul(rawUp,cos(turn)),mul(side,sin(turn))),across=cross(along,up),
    neck=.153+.079*a,neckW=.102+.063*b,shift=.14*sin(f*TAU),
    slope=.47+.22*sin(a*TAU),tilt=.30*(b-.5),
    y=(t,x)=>.074+slope*(t-neck)+tilt*x,
    local=(t,x,deviation=0)=>mad(mad(mad(p,d,t),across,w*x),up,w*(y(t,x)+deviation)),
    wingR=.398+.103*b,wingL=.516+.109*f,
    rSide=.849+.173*c,lSide=-.864-.148*a,
    topT=1,topX=.096*sin(f*TAU+.3),
    // The 10-face form has a rising, lightly recurved tip. Two near
    // shoulders and the 12-face fold can bend it further and keep a
    // positive body thickness guaranteed at their real shared ridge.
    bend=form===12 ? -.18-.21*f : .078-.129*f,
    R=local(wingR,rSide),L=local(wingL,lSide),T=local(topT,topX,bend);
  let P,I,dense,tint,time;
  // Domain order is proximal before both shoulder samples. The margin
  // vertices and petiole belly are on a common plane until the R-L fold.
  const A=local(neck,neckW),B=local(neck,shift*neckW,.173+.056*c),
    C=local(neck,-neckW*(.91+.17*f)),
    S=mad(lerp(R,L,.439+.092*a),up,w*(.193+.081*b));
  P=[p,A,B,C,R,T,L];
  I=[[0,1,2],[0,2,3],[0,3,1],[1,3,6],[1,6,4],[4,6,5]];
  if(form===12){
    // A slanted petiole ring puts its third corner on the lower keel.
    // The two skins now curve apart from the neck into the blade without
    // a material-only bottom plane or an extra decorative triangle.
    P[2]=local(neck+.063+.023*f,shift*neckW,-.172-.042*b);
    P.push(S);
    I=[[0,1,3],[0,2,1],[0,3,2],
       [7,1,4],[7,4,5],[7,5,6],[7,6,3],[7,3,1],
       [2,4,1],[2,5,4],[2,6,5],[2,3,6]];
  }else I.push([2,1,4],[2,4,5],[2,5,6],[2,6,3]);
  dense=[.75,.741,.71,.741,.392,.53,.411,.705];
  tint=[.76,.873,.928,.841,.971,1.006,.955,1.031];
  time=[0,neck,form===12?neck+.063+.023*f:neck,neck,wingR,1,wingL,(wingR+wingL)*.5];
  const flex=.079*length,normal=Array.from({length:P.length},()=>[0,0,0]);
  for(const [i,j,k] of I){
    const n=cross(sub(P[j],P[i]),sub(P[k],P[i])),q=mul(n,1/sqrt(len(n)||1));
    normal[i]=add(normal[i],q);normal[j]=add(normal[j],q);normal[k]=add(normal[k],q);
  }
  const base=m.xyz;
  for(let i=0;i<P.length;i++){
    // Fewer, carefully shaped surfaces, not a second floating vein decal.
    m.vertex(P[i],unit(normal[i]),mul(color,tint[i]),8,dense[i],flex*time[i]);
  }
  for(const [a,b,c] of I)m.tri(base+a,base+b,base+c);
}

function planPhyllome(base,dir,span,key,light,r){
  const side=unit(cross(dir,Y)),end=mad(base,dir,span),s=mul(Y,.24*span),
    nodes=[[...base.slice(0,3),.039],[...mad(lerp(base,end,.38),s,-.24),.03],[...mad(lerp(base,end,.73),side,span*.09),.02],[...mad(end,s,1),.007]],
    autumn=key>.77||(light>.67&&key>.38),
    warm=autumn?lerp([.63,.245,.055],[.92,.62,.13],r()):lerp([.13,.36,.17],[.51,.60,.17],r()),twigs=[];
  for(let j=0;j<7;j++){
    const f=.19+.122*j,p=curve(nodes,f),splay=j%2?1:-1,
      v=unit(mad(mad(dir,side,splay*(.65+1.1*r())),Y,r()*.9-.39)),
      L=(.38+.56*r())*(1-.44*f),tip=mad(p,v,L),
      twig=[[...p.slice(0,3),.017],[...mad(lerp(p,tip,.57),Y,.053),.011],[...mad(tip,Y,.086),.0035]],
      branchTint=mul(warm,(.87+.26*r())*(.69+.47*light)),leaves=[];
    for(let i=0;i<12;i++){
      const t=.03+i*.087,d=unit(mad(mad(v,axis(i*2.4+f),1.03),Y,.74*r()-.28)),
        L=(.14+.17*r())*(1-.29*t),col=mul(branchTint,.86+.34*r()),W=L*(.16+.1*r());
      leaves.push({t,d:mul(d,L),W,col,rnd:[r(),r(),r(),r()]});
    }
    twigs.push({t:f,seek:curve(twig,.54),radius:twig[0][3],guide:twig,leaves});
  }
  return {nodes,twigs};
}
const riparianShootIndices=[0,2,4,6],riparianLeafIndices=[0,2,4,5,7,9,11];
const sectionLead=[.119,.286,.449,.626,.811,1].map(t=>[t,5]),
  sectionBranch=[.127,.328,.556,.785,1].map(t=>[t,5]),
  sectionTwig=[[.116,4],[.472,4],[1,3]];
function growShoot(m,shoot,plans,grow,noLeaves=false,compact=false,gallery=false){
  if(gallery)m.info.galleryLeafTissue=true;
  const shootsOf=p=>compact?riparianShootIndices.map(i=>p.twigs[i]):p.twigs,
    {stem,tip}=shoot,distal=plans[2],q0=curve(stem,.976),
    leaderDelta=sub(tip,q0),
    leader=t=>t<.205?curve(stem,.814+.186*t/.205):
      mad(curve(distal.nodes,(t-.205)/.795),leaderDelta,.49*sin(PI*clamp((t-.205)/.295))),
    radius=t=>t<.205?.033+.02*smooth(.062,.205,t):
      curve(distal.nodes,(t-.205)/.795)[3]+.014*(1-smooth(.205,.477,t)),
    sideIds=[0,4,1,3],
    sides=sideIds.map((id,j)=>({t:[.299,.412,.518,.603][j],seek:curve(plans[id].nodes,.52),radius:.027})),
    top=shootsOf(distal).map(p=>({...p,t:.205+.795*p.t})),
    lead=stemSkin(m,leader,radius,sectionLead,[...sides,...top],[.281,.213,.131]);
  function giveLeaves(plant,foot){
    const path=growFrom(plant.guide,foot,.49),
      k=min(1,.767*foot.parentR/plant.guide[0][3]),
      stem=stemSkin(m,path,t=>curve(plant.guide,t)[3]*k*(.698+.302*smooth(.083,.51,t)),
        sectionTwig,[],[.335,.283,.144],foot.rim);
    if(!noLeaves)for(let i=0;i<plant.leaves.length;i++){
      if(compact&&!riparianLeafIndices.includes(i))continue;
      const x=plant.leaves[i],k=compact?1.12:1;
      if(gallery)galleryLeaf(m,stem.at(x.t),x.d,x.W,x.col,x.rnd);
      else hoangBlade(m,stem.at(x.t),mul(x.d,k),x.W*k,x.col,x.rnd);
    }
  }
  for(let j=0;j<sides.length;j++){
    const plan=plans[sideIds[j]],foot=lead.ports[j],path=growFrom(plan.nodes,foot,.483),
      k=min(1,.844*foot.parentR/plan.nodes[0][3]),
      twigs=shootsOf(plan),host=stemSkin(m,path,t=>k*curve(plan.nodes,t)[3],sectionBranch,twigs,[.285,.219,.131],foot.rim);
    for(let i=0;i<twigs.length;i++)giveLeaves(twigs[i],host.ports[i]);
  }
  for(let j=0;j<top.length;j++)giveLeaves(top[j],lead.ports[sides.length+j]);
}

// An authored long-term growth field. Lateral extension follows light;
// the crown leans across the young leeward side. Each volume guide retains
// its own radius history; the guide is never displayed in the beauty view.
export function elder(m,r,bed,stage,habitat=null){
  const trunk=[[0,-.69,0,1.03],[.04,.42,.09,1.05],[-.34,1.64,.04,.88],[-.93,2.76,-.2,.74],
   [-.86,3.67,-.34,.67],[.14,4.96,-.36,.55],[.46,5.96,-.13,.445],[.27,6.77,.07,.34],[.72,7.71,.27,.27],
   [1.26,8.67,.22,.198],[1.13,9.27,.05,.135],[.82,9.83,-.17,.06]];
  const paths=[trunk],shoots=[],grow=.68+.32*stage;
  const terminals=[
    [.292, 3.37, 4.24,1.36,-.26], [.306,-4.88,4.94,.96,-.18],
    [.373,-3.04,5.28,-3.56,.52],[.429,4.92,6.42,-2.13,-.12],
    [.51,-3.48,6.95,2.15,.18],[.534,3.97,7.23,3.1,-.24],[.546,-.23,7.43,-4.16,.31],
    [.622,-3.11,8.95,-1.55,-.13],[.673,3.59,8.42,-1.81,-.18],[.72,.54,9.25,2.93,.1],
    [.76,-1.47,9.33,1.28,.04],[.797,3.2,9.76,.91,.08],[.838,-.17,10.14,-1.76,.04]
  ];
  for(let k=0;k<terminals.length;k++){
    const [t,x,y,z,weep]=terminals[k],from=curve(trunk,t),to=lerp(from,[x,y,z],grow),
      side=unit(cross(Y,sub(to,from))),reach=len(sub(to,from)),bias=r()>.5?1:-1;
    const guide=[];
    for(let j=0;j<=6;j++){
      const s=j/6,v=mad(mad(lerp(from,to,s),side,bias*reach*(.12*sin(s*4.3)+.03*sin(s*12.7))),
        Y,reach*(-.106*sin(s*PI)+.062*sin(s*2*PI)+s*weep*.28));
      guide.push([...v,.079+(.316-.016*k)*(1-s)**.94]);
    }
    paths.push(guide);
    for(let h=0;h<5;h++){
      const s=.34+.14*h,p=curve(guide,s),dv=unit(sub(to,from)),spread=h%2?1:-1,
        d=unit(mad(mad(dv,side,spread*(.68+.96*r())),Y,r()*.95-.22));
      const l=(1.28+.91*r())*(1-h*.098)*grow;
      const tip=mad(p,d,l),g=[p.slice(0,3),mad(mad(p,d,.37*l),Y,.023*l),
        mad(mad(p,d,.74*l),side,.16*spread),mad(tip,Y,.32)];
      paths.push(g.map((q,j)=>[...q,(.136-.005*h)*(1-j*.241)+.034]));
      shoots.push({tip:g[3],d,region:k,stem:g});
    }
    shoots.push({tip:guide.at(-1),d:unit(sub(to,from)),region:k,stem:guide})
  }
  // Buttresses emerge at different heights and seek the actual depositional
  // surface. Their guides are merged into the parent field before meshing.
  for(let i=0;i<14;i++){
    const angle=i*2.39996,naturalReach=2.39+1.94*r(),birth=.151+r()*.118,
      src=curve(trunk,birth),sway=(r()-.5)*.88,thick=.27+.25*r(),g=[],
      reach=habitat?.reach(src,angle,sway,naturalReach)??naturalReach;
    for(let j=0;j<=8;j++){
      const s=j/8,v=mad(mul(src,(1-s)**3),axis(angle+s*sway+.13*sin(5*s)),reach*s);
      const soil=bed.surface(v[0],v[2]);let ground=soil?soil[1]:-.42;
      v[1]=mix(src[1],ground+.075+.12*sin(s*11+angle),1-(1-s)**3)-.32*s**5;
      g.push([...v,thick*(1-s)**1.2+.072]);
    }
    paths.push(g);
    if(i%2===0){
      const p=g[4],f=axis(angle+.68),h=mad(p,f,1.21);
      const sampled=bed.surface(h[0],h[2]);
      if(!habitat||sampled)paths.push([[...p.slice(0,3),.18],[...mad(p,f,.48),.14],[h[0],(sampled?.[1]??0)-.16,h[2],.07]])
    }
  }
  // Longitudinal twisting flutes develop where the main stem is loaded.
  for(let k=0;k<8;k++){
    paths.push(Array.from({length:10},(_,i)=>{
      const t=.066+i*.047,p=curve(trunk,t),f=axis(k*TAU/8+t*6.2+.13*sin(t*18+k));
      return [...mad(p,f,p[3]*(.81+.1*sin(8*t+k))),p[3]*(.235+.052*cos(k+t*12))];
    }))
  }
  const limits=[0,1,2].map(j=>paths.flatMap(ns=>ns.map(p=>[p[j]-p[3],p[j]+p[3]])));
  const lo=limits.map(a=>min(...a.map(b=>b[0]))-.5),hi=limits.map(a=>max(...a.map(b=>b[1]))+.5);
  const V=new Volume(lo,hi,habitat?.compact ? .101 : .083);
  for(let i=0;i<paths.length;i++){
    const g=paths[i];
    V.deposit(g,i===0?.1:clamp(g[0][3]*.73,.084,.43),m);
  }
  V.displace((x,y,z,d)=>{
    let t=clamp((y+.74)/13.13),a=curve(trunk,t);
    const theta=atan2(z-a[2],x-a[0]),v=fb(2.7*x,.73*y,2.7*z),
     ridges=.047*sin(theta*13+t*19+v*2)*smooth(4.57,1.44,y);
    const hollow=sqrt(((x+.63+.12*sin(y*3))*.98)**2+((y-1.81)*.57)**2+((z-.78)*.68)**2)-.44+.066*v;
    return max(-hollow,d+.035*v+ridges);
  });
  V.extract(m,(p,n)=>{
    const [x,y,z]=p,q=fb(x*3,.92*y,z*3),k=fb(.81*x,.9*y,.81*z),
    moss=clamp(.19+.4*n[1]+.4*q+.54*k+.36*smooth(3,.3,y)-.24),
    base=lerp([.118,.079,.065],[.492,.342,.202],clamp(.48+.56*q+.25*k));
    return [lerp(base,[.23,.35,.11],moss),WOOD,clamp(.88-.042*y+.1*k)];
  });
  V.tmp=null;
  let leaves=0;
  for(const shoot of shoots){
    const {tip,d,region}=shoot;
    const a=atan2(d[2],d[0]),key=.13+.59*r()+.14*sin(region*2.22),light=clamp((tip[1]-2.5)/8.25),plans=[];
    for(let j=0;j<5;j++){
      const v=unit(axis(a+(j-2)*1.14,.024+r()*.66)),span=(.86+r()*.71)*grow,autumn=key+.16*r();
      plans.push(planPhyllome(tip,v,span,autumn,light,r));
    }
    growShoot(m,shoot,plans,grow,false,habitat?.compact,habitat===null);leaves+=habitat?.compact?140:420;
    if(region<10&&r()<.34){
      const L=.82+r()*1.96;
      const vine=Array.from({length:12},(_,j)=>{
        const t=j/11,v=mad(mad(tip,Y,-t*L),axis(6*t+region),.11*sin(6*t));
        return [...v,.022-.017*t]});
      tendril(m,vine,5,[.32,.39,.15],LEAF,0,true);
      for(let j=0;j<22;j++){
        const p=curve(vine,j/23),d=mul(axis(j*2.4,-.97),.095),col=[.51,.63,.18];
        if(habitat===null)galleryLeaf(m,p,d,.020,col,[r(),r(),r(),r()]);
        else leaflet(m,p,d,.028,col,r);
      }
    }
  }
  m.info.growthPaths=paths.length;m.info.leaflets=leaves;
  // Stipitate fungi and epiphytes sample the actual outside of the trunk.
  const {nx,nxy,ny,nz,h,field}=V;
  for(let j=0;j<(habitat?.compact?42:110);j++){
    const y=.16+r()*5.21,x=curve(trunk,(y+.64)/13)[0]+(r()-.5)*1.6;
    const ix=Math.floor((x-lo[0])/h),iy=Math.floor((y-lo[1])/h);
    let k=nz-1;while(k>0&&field[ix+nx*iy+nxy*k]>0)k--;
    if(!k)continue;
    const p=[x,y,lo[2]+k*h];
    if(j%6===0)(habitat===null?layeredFern:compoundFern)(m,p,.23+.32*r(),r,7);else{
      const leaves=[];
      for(let i=0;i<12;i++)leaves.push(bladeData(p,mul(axis(i*2.399,.16+r()),.078+.13*r()),.03,[.34,.48,.13],r));
      (habitat===null?woodyEpiphytes:bladeTuft)(m,leaves);
    }
  }
}
