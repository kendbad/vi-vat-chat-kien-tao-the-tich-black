import {sin,cos,max,min,abs,pow,sqrt,exp,TAU,PI,add,sub,mul,mad,dot,len,cross,unit,Y,X,lerp,rng,axis,clamp,curve,LEAF,PETAL,MOSS,WOOD,BLOOM} from './core.js';

// Transport the radial frame along a meristem. Section expansion follows
// independently varying longitudinal, transverse and dorsoventral growth.
export function growOrgan(m, path, profile, sections, sides, transverse, tint, kind, rho, bend=0, trace=false) {
  let p=path(0),q=path(1/sections),u=transverse;
  const base=m.vertex(p,unit(sub(p,q)),tint(0,0),kind,rho);
  let prev=base;
  for(let j=1;j<sections;j++){
    const t=j/sections,next=path((j+1)/sections),
      tangent=unit(sub(next,p));
    if(abs(dot(u,tangent))>.985)u=abs(tangent[1])<.96?Y:X;
    u=unit(mad(u,tangent,-dot(u,tangent)));
    const v=cross(tangent,u),first=m.xyz;
    if(trace)m.line(p,q,.8-t*.6);
    for(let i=0;i<sides;i++){
      const a=TAU*i/sides,c=cos(a),s=sin(a);
      const [w,h,rib,axial=0]=profile(t,c,s,a);
      const pos=mad(mad(mad(q,u,w*c),v,h*s+rib),tangent,axial);
      const n=unit(mad(mad(mul(u,c*h),v,s*w),tangent,h*(t*2-1)*.5));
      m.vertex(pos,n,tint(t,c,s),kind,rho*(1-.23*t),bend*t*t);
      const k=(i+1)%sides;
      if(j===1)m.tri(base,first+k,first+i);else m.quad(prev+i,prev+k,first+k,first+i);
    }
    p=q;q=next;prev=first;
  }
  const end=m.vertex(q,unit(sub(q,p)),tint(1,0),kind,.73*rho,bend);
  for(let i=0;i<sides;i++)m.tri(prev+i,prev+(i+1)%sides,end);
  if(trace)m.line(p,q,.2);
}
export function tendril(m,nodes,sides,color,kind=WOOD,flex=.005,trace=false) {
  growOrgan(m,t=>curve(nodes,t),(t,c,s,a)=>{
    const r=curve(nodes,t)[3]*(1+.058*sin(3*a+4*t));
    return [r,r,0]
  },(nodes.length-1)*2+1,sides,X,t=>mul(color,.81+.23*t),kind,.75,flex,trace);
}
// Tiny lanceolate leaves: four-vertex keel and closed underside, never sprites.
// The light-catching midrib changes curvature across each blade.
export function leaflet(m,p,d,w,color,r,kind=LEAF,flex=.016) {
  const dir=unit(d),side=unit(cross(dir,[r()*.42-.21,1,r()*.38-.19])),n=cross(side,dir),
        roll=(r()-.5)*1.4, up=add(mul(n,cos(roll)),mul(side,sin(roll))),across=cross(dir,up),
        mid=mad(mad(p,d,.44),up,w*.5),tip=add(p,d),
        rho=(kind===LEAF?.45:.35)+r()*.13;
  const a=m.vertex(p,up,mul(color,.68),kind,rho),
        b=m.vertex(mad(mid,across,w),unit(mad(up,across,.44)),color,kind,rho,flex*.53),
        c=m.vertex(mad(mid,up,w*.35),up,mul(color,1.16),kind,rho,flex*.5),
        e=m.vertex(mad(mid,across,-w),unit(mad(up,across,-.44)),color,kind,rho,flex*.55),
        f=m.vertex(mad(mid,up,-w*.28),mul(up,-1),mul(color,.77),kind,rho,flex*.5),
        g=m.vertex(tip,unit(mad(up,dir,.32)),mul(color,1.1),kind,rho*.75,flex);
  m.tri(a,c,b);m.tri(a,e,c);m.tri(a,f,e);m.tri(a,b,f);
  m.tri(g,b,c);m.tri(g,c,e);m.tri(g,e,f);m.tri(g,f,b);
}
// A flower's sepals spiral outwards as new whorls form at its centre.
export function flower(m,at,h,r,accent=[1,.56,.24],petals=7) {
  const off=r()*TAU;
  for(let j=0;j<petals;j++){
    const a=j*2.4+off,f=axis(a),u=axis(a+PI/2),age=1-j/petals;
    growOrgan(m,t=>mad(mad(at,f,h*age**.54*t**1.23),Y,h*t*(.52+.55*t-age*.85)),
      (t,c)=>[h*.39*sin(PI*t**1.4)**.6,h*.053*t,h*.11*c*c*t],5,6,u,
      t=>lerp([.76,.28,.1],accent,t**.48),PETAL,.39,.012*h);
  }
  for(let k=0;k<4;k++)leaflet(m,at,mul(axis(off+k*1.57,4+k*.32),h*.15),h*.072,[1,.86,.4],r,BLOOM,.005*h)
}
export function fern(m,base,h,r,detail=12) {
  const start=TAU*r();
  for(let k=0;k<5;k++){
    const a=k*2.4+start,dir=axis(a),side=axis(a+1.57),size=h*(.66+r()*.51),
      point=t=>mad(mad(base,dir,t*size*(1-k*.08)),Y,size*(t*(1.3+k*.13)-t*t));
    const nodes=Array.from({length:5},(_,j)=>[...point(j/4),size*(.018-j*.0039)]);
    tendril(m,nodes,4,[.49,.56,.23],LEAF,0);
    for(let j=1;j<=detail;j++){
      const t=.12+.85*j/detail,width=size*(1-t**2)*(.16+.03*r()),
        col=lerp([.07,.24,.19],[.63,.73,.23],t*(.56+.3*r()));
      for(const s of [1,-1]){
        const v=mad(mad(mul(dir,width*.5),side,s*width),Y,width*(.42+.27*sin(t*4)));
        leaflet(m,point(t),v,size*(.042-.017*t),col,r,LEAF,h*.017)
      }
    }
  }
}

export function rosette(m,base,S,r,age=1,trace=true,compact=false){
  // Tangential leaf production, with a transverse crease, keel, serration and
  // a turned lip. All laminae have two surfaces joined by thickened rims.
  const off=TAU*r(),turn=r()>.5?1:-1,n=compact?14:22;
  for(let j=0;j<Math.floor(age*n);j++){
    const a=off+j*2.39996,f=axis(a),u=axis(a+PI/2),p=j/n,
      L=(.72+.46*r())*S,lean=.84-.7*p,stretch=.42+.68*p,
      origin=mad(base,Y,S*.09*p),rib=.18+.1*r();
    growOrgan(m,t=>{
      const curl=t*t*turn*(.08+p*.16);
      return mad(mad(mad(origin,f,L*(lean*t+.155*sin(PI*t))),u,L*curl),Y,
        L*(stretch*t+.21*sin(PI*t)-.09*t*t*cos(t*TAU)));
    },(t,c,s,a)=>{
      const tip=sin(PI*t**1.02)**.82, width=.135*L*tip*(1+.042*sin(52*t));
      return [width,.024*L*tip*(1+.22*cos(8*a)),L*tip*(.051*c*c-.036*exp(-65*c*c)+.045*sin(4*t)*c)]
    },compact?14:24,compact?12:20,u,(t,c,s)=>{
      const body=lerp([.035,.19,.18],[.29,.64,.49],clamp(t+.1*sin(5*t)+j*.008));
      const rim=max(abs(c)**22,t**12),vein=.17*exp(-102*c*c)+.047*cos(c*33);
      return lerp(mul(body,1+vein),[.95,.68,.29],rim*.85)
    },LEAF,.66,.017*S,trace);
  }
  const stem=[base,mad(base,Y,.59*S),add(base,[.12*S,1.1*S,.06*S]),add(base,[-.04*S,1.58*S,.18*S])];
  tendril(m,stem.map((a,i)=>[...a,S*(.031-.005*i)]),10,[.34,.47,.21],LEAF,0,trace);
  for(let j=0;j<(compact?4:7);j++){
    const f=axis(off+2.4*j),p=curve(stem,.73+j*.045);
    flower(m,p,S*(.15-.013*j),r,[1,.74,.47],compact?7:10);
  }
}
export function aureole(m,r,age=1) {
  // Sinuous lamellar growth. Annular pleats bend and fork out of the stipe,
  // and channels are fed from its core. No discs, planes or repeated shells.
  const stem=[[0,-.06,0,.48],[-.35,.51,.02,.38],[.08,1.4,-.15,.29],
     [-.08,2,.17,.26],[.38,2.46,.11,.18],[.29,3,.02,.11],[.38,3.46,-.06,.028]];
  tendril(m,stem,26,[.46,.34,.2],LEAF,0,true);
  for(let k=0;k<Math.floor(25*age);k++){
    const birth=k/25,around=k*2.4,f=axis(around),u=axis(around+PI/2),origin=curve(stem,.075+.84*birth);
    const S=(1.98-1.15*birth)*(.81+.35*r()),curl=.34+.55*r(),droop=.3+.6*r();
    const path=t=>{
      let a=around+curl*t*t*1.3,reach=S*(sin(t*2.25)+.13*t);
      return mad(mad(origin,axis(a),reach),Y,S*(.47*t*t*t-.21*sin(4*t)+birth*.44*t));
    };
    growOrgan(m,path,(t,c,s,a)=>{
      const w=S*pow(sin(PI*t**1.55),.65),g=sin(13*c+sin(t*6)+k);
      return [w*.3*(1+.036*g),w*(.038+.057*exp(-9*c*c)),w*(.17*c*c-.069*g*t+.08*sin(a*2+t*3)),S*.037*cos(14*c)*t*t]
    },32,42,u,(t,c,s)=>{
      const rim=max(t**6,abs(c)**12),gold=.27*exp(-170*c*c);
      let body=lerp([.12,.085,.21],[.62,.16,.16],t+.19*sin(9*t)+.07*cos(c*42+t*3));
      return lerp(body,[1,.76,.39],clamp(.93*rim+gold));
    },PETAL,.51,.018,true);
    if(k%2===0){
      let p=path(.76);
      for(let j=0;j<5;j++){
        const L=(1.1+1.1*birth)*(.49+r()*.45),b=mad(p,u,(j-2)*.08);
        const guide=Array.from({length:9},(_,i)=>{let t=i/8;
          return [...mad(mad(mad(b,f,.4*t),Y,-t*L),axis(around+t*7+j),.065*t),.016-.011*t]});
        tendril(m,guide,6,[.9,.56,.24],BLOOM,.025,true);
        flower(m,guide.at(-1),.078,r,[1,.69,.19],5)
      }
    }
  }
}

