// A new organism for the Sinh cơ tray. Instead of a leaf crown, bowed leaders
// send combs of fine, light-carrying shoots into the open air. Each ends in
// a folded, amber bract or a tapering winter tip on the same woody surface.
import {Mesh,mad,add,mul,sub,lerp,mix,len,unit,cross,axis,curve,cos,sin,PI,
        TAU,Y,rng,max,min,abs,clamp,noise,smooth} from './core.js';
import {substrate} from './earth.js';
import {shell} from './lumen-shell.js';
import {conduction} from './lumen-flow.js';

export const LUMEN=9;
export const LUMEN_PRESETS=['Toàn cây','Bệ rễ','Dưới tán','Cành tăm'];
export const LUMEN_KEYS=['toan','re','duoi','canh'];

const trunkPath=[
 [.14,-.43,-.11,1.28],[-.05,.66,.05,1.19],[.1,1.63,.14,.91],
 [-.26,2.96,.22,.75],[-.61,4.33,.14,.66],[-.20,5.52,.08,.55],
 [.57,6.7,-.18,.44],[.91,7.9,-.54,.35],[.57,9.18,-.64,.248],
 [.97,10.41,-.71,.17],[1.63,11.21,-1.08,.109],[2.67,11.88,-1.43,.07],[3.84,12.0,-1.15,.032]
];
// Fractions of the leader's growth cycle, then the directions of expansion.
// Gaps are intentional. The two very different lower arms leave an opening
// right through the crown. Back and front leaders keep these spaces parallax.
const shoulder=[
 [.302,.43,[-1.9,4.26,.2],[-2.96,4.62,.63],[-4.4,4.43,.4],[-6,4.86,-.16],[-7.32,5.51,-.36]],
 [.363,.45,[.57,4.78,.93],[2.1,5.29,1.28],[3.95,5.41,.86],[5.45,6.08,1.07],[7.43,6.82,.9]],
 [.38,.319,[-1.51,5.65,-1.51],[-1.48,6.41,-3.4],[-.91,7.09,-5.15],[-1.17,8.53,-6.46]],
 [.445,.448,[-1.07,6.9,.46],[-2.14,7.82,.27],[-3.7,8.18,-.45],[-5.06,8.91,-.68],[-6.8,9.16,-.27]],
 [.462,.316,[-.14,6.45,1.62],[-.76,7.58,2.94],[-2,7.83,4.31],[-2.93,8.49,5.64]],
 [.513,.287,[1.72,7.42,-1.83],[3.75,7.84,-2.65],[4.54,8.47,-4.14],[6.07,9.56,-4.81]],
 [.558,.325,[1.65,8.62,.73],[3.12,9.3,1.14],[4.25,9.37,1.89],[5.46,9.95,3.72]],
 [.605,.204,[.84,8.49,1.02],[1.37,9.76,2.82],[1.51,10.27,4.27]],
 [.645,.224,[-.44,9.83,-.66],[-1.89,10.54,-1.46],[-3.08,11.1,-2.67],[-4.6,11.07,-3.53]],
 [.727,.155,[.24,10.84,.42],[-.43,11.53,1.26],[-1.64,12.18,2.2]],
 [.818,.103,[1.59,11.6,-2.12],[1.24,12.64,-2.95],[.41,13.22,-3.41]]
];

function branchPattern(seed,growth,bed){
  const r=rng(seed),shift=()=>r()*2-1,age=clamp(growth,.2,1);
  const H=.54+.46*age,R=.60+.40*age,span=.45+.55*age;
  const skew=.48*shift(),lean=.48*shift();
  const twist=.094*shift(),cs=cos(twist),sn=sin(twist);
  const transform=([x,y,z])=>[(x*cs-z*sn)*span+skew*y/12,y*H,(z*cs+x*sn)*span+lean*y/12];
  const arm=(kind,guide,sides,segments,parent=null,at=0,phi=0,birth=0)=>{
    // Sample the same lineage for every developmental stage; children
    // appear in order without rerolling their parent's subsequent forks.
    const active=(!parent||parent.active)&&birth<=age;
    const node={kind,guide,sides,segments,at,phi,buds:[],active};
    if(parent&&active)parent.buds.push(node);
    return node;
  };
  const root=arm('trunk',trunkPath.map(([x,y,z,r])=>[...transform([x,y,z]),r*R]),68,106,null,0,r()*TAU);
  const on=(arm,t)=>curve(arm.guide,t).slice(0,3);
  const angle=(arm,t)=>unit(sub(on(arm,t+.015),on(arm,t-.015)));
  const feet=[],anchors=[];
  for(let i=0;i<8;i++){
    const at=.060+.062*r(),origin=on(root,at),a=TAU*(i+.12*shift())/8+.14;
    const bend=.25*shift(),spread=(3.02+.77*r())*R*(.92+.08*cos(2*a)),w=(.39+.185*r())*R;
    let reach=spread;
    const foot=axis(a+bend+.078*sin(7+i));
    // Draw the sinker back if a cavity would expose its feeding tip.
    while(reach>1.31){
      const [x,,z]=mul(foot,reach),top=bed.surface(x,z);
      if(top&&bed.crust(x,top[1]-.19*R,z)<-.03)break;
      reach*=.956;
    }
    const raw=[[...origin,w]];
    for(const [s,lift,factor] of [[.33,.39,.828],[.53,.158,.576],[.70,.067,.36],[.86,.012,.211],[1,-.19,.083]]){
      const [x,,z]=mul(axis(a+bend*s+.078*sin(7*s+i)),reach*s);
      const y=bed.surface(x,z)?.[1]??-.06;
      raw.push([x,y+lift*R,z,w*factor]);
    }
    feet.push(raw);
    arm('root',raw,24,24,root,at,a);
    anchors.push(raw.at(-1));
  }

  // Fine sinkers follow the actual soil profile. They are daughter roots,
  // not painted radial streaks. Return their tips into the same budget.
  const lateral=rng(seed+33017);
  for(const parent of root.buds.slice()){
    if(parent.kind!=='root')continue;
    const side=lateral()>.5?1:-1;
    for(let k=0;k<3;k++){
      const t=.35+.16*k+lateral()*.087,origin=on(parent,t);
      const next=on(parent,t+.09),a=Math.atan2(next[2]-origin[2],next[0]-origin[0])
        +(k%2?-1:1)*side*(.37+.7*lateral());
      const w=curve(parent.guide,t)[3]*(.193+.166*lateral());
      const L=(.97+.641*lateral())*R,bend=(lateral()-.5)*.664;
      const path=[[...origin,w]];
      for(let j=1;j<6;j++){
        const s=j/5,p=mad(origin,axis(a+bend*s+.169*sin(7*s)),L*s);
        const soil=bed.surface(p[0],p[2]);
        if(!soil)break;
        p[1]=mix(origin[1],soil[1],smooth(0,.71,s))+.036*sin(s*7.4)-.034*s-.084*s*s*s;
        path.push([...p,w*(1-.96*s)**.89]);
      }
      if(path.length===6&&bed.crust(...path[5])<-.022){arm('root',path,11,14,parent,t,a);feet.push(path);anchors.push(path.at(-1));}
    }
  }
  // A bract is not a duplicated leaf card. Its folded lobes, petiole,
  // neck, taper and cambium opening are part of the terminal shoot itself.
  const buds=new Map();
  function bract(twig,t,d,L,birth){
    const p=on(twig,t),u=unit(d),lift=mul(Y,(r()-.55)*L),f=mul(unit(cross(u,Y)),L*.22*shift());
    const rad=L*(.135+.081*r());
    const pts=[[0,.092],[.17,.102],[.38,.623],[.62,1],[.837,.58],[1,.019]].map(([s,w])=>
       [...mad(mad(mad(p,u,L*s),lift,s*s-.23*s),f,sin(PI*s)),w*rad]);
    // Competition for light: do not develop a folded bract inside
    // another bract's envelope. The growth stream is independent of culls.
    const phi=r()*TAU,roll=shift()*.62,gold=r();
    if(!twig.active||birth>age)return;
    const here=pts[3],cell=here.slice(0,3).map(x=>Math.floor(x/.49));
    const key=(x,y,z)=>x*1048576+y*1024+z,k=key(...cell);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
      const occupied=buds.get(k+key(dx,dy,dz));
      if(!occupied)continue;
      for(const [point,scale] of occupied)if(len(sub(here,point))<.439*(L+scale))return;
    }
    if(!buds.has(k))buds.set(k,[]);
    buds.get(k).push([here,L]);
    const a=arm('bract',pts,8,L>.323?10:8,twig,t,phi);a.roll=roll;a.gold=gold;
  }
  const tips=[];
  function plume(fan,t,D,L,order,birth){
    const p=on(fan,t),main=unit(D),side=unit(cross(main,Y)),sweep=shift()*.25,air=.78*r()-.515-(order<2?.19:.02);
    const w=min(curve(fan.guide,t)[3]*.71,L*(.013+.007*r()));
    const path=[[...p,w]];
    for(let j=1;j<=5;j++){
      const s=j/5,q=mad(mad(mad(p,main,L*s),Y,L*(s*s*air+.05*sin(5*s))),side,L*(s*s*sweep+.027*shift()));
      path.push([...q,w*(1-.89*s)**.75]);
    }
    const twig=arm('twig',path,5,L>.674?10:8,fan,t,r()*TAU,birth);
    const count=r()>.45?2:1;
    const bladeAge=(r()-.046)/.87;
    if(bladeAge<1){
      for(let j=0;j<count;j++){
        const a=.41+.322*j+.068*shift(),dt=angle(twig,a),s=j?-.91:.97;
        const dir=mad(mad(dt,side,s+.4*shift()),Y,.32*shift());
        bract(twig,a,dir,clamp(L*(.30+.31*r()),.138,.516),bladeAge);
      }
    }
    if(order<2&&twig.buds.length)tips.push({p:on(twig,.52),d:angle(twig,.52),count:twig.buds.length});
  }
  function fan(branch,t,D,L,index,birth){
    const p=on(branch,t),main=unit(D),normal=unit(cross(main,Y)),bend=.38*shift(),lift=.54*shift();
    const w=min(curve(branch.guide,t)[3]*.73,L*(.023+.013*r()));
    const path=[[...p,w]];
    for(let j=1;j<=5;j++){
      const s=j/5,q=mad(mad(mad(p,main,L*s),normal,L*(s*s*bend+.048*shift())),Y,L*(.06*sin(s*4.7)+s*s*lift));
      path.push([...q,w*(1-.87*s)**.91]);
    }
    const a=arm('spray',path,7,11,branch,t,r()*TAU,birth);
    const count=Math.round(3+4*r()),ph=r()*TAU;
    for(let j=0;j<count;j++){
      const k=.16+.72*(j+r()*.45)/count,from=angle(a,k),swing=ph+2.399*j+.48*shift();
      const dir=add(mul(from,.78+r()*.62),mad(mul(normal,.88*sin(swing)),Y,.63*cos(swing)+.2*shift()));
      plume(a,k,dir,L*(.48+.51*r())*(1-.33*k),index,((j+.5)/count-.43)/.57);
    }
  }
  function bough(armature,t,D,L,index,birth){
    const p=on(armature,t),main=unit(D),side=unit(cross(main,Y));
    const elbow=shift()*.26,glide=shift()*.14;
    const w=min(curve(armature.guide,t)[3]*.75,L*(.044+.023*r()));
    const guide=[[...p,w]];
    for(let j=1;j<=5;j++){
      const s=j/5,q=mad(mad(mad(p,main,L*s),side,L*(.052*shift()+s*s*elbow)),Y,L*(.079*sin(s*7.4)+s*s*glide));
      guide.push([...q,w*(1-.9*s)**1.19]);
    }
    const branch=arm('bough',guide,10,16,armature,t,r()*TAU,birth);
    const count=Math.round(3+3*r()),ph=r()*TAU;
    for(let j=0;j<count;j++){
      const k=.22+.681*(j+r()*.43)/count,from=angle(branch,k),swing=ph+j*2.4+.39*shift();
      const dir=add(mul(from,.67+.38*r()),mad(mul(side,1.09*sin(swing)),Y,.69*cos(swing)+.18));
      fan(branch,k,dir,L*(.34+.41*r())*(1-.21*k),index,((j+.5)/count-.51)/.49);
    }
  }
  function spray(leader,i){
    const trunk=i===-1,base=trunk?.80:.18;
    const count=trunk?5:(i<6?8:6);
    const ph=r()*TAU;
    for(let j=0;j<count;j++){
      const k=base+(.965-base)*(j+.19+.52*r())/count;
      const D=angle(leader,k),u=unit(cross(D,Y)),v=cross(u,D),roll=ph+j*2.4+.33*shift();
      const outward=unit([on(leader,k)[0],.02,on(leader,k)[2]]);
      const fall=i===0||i===1?.27:.063;
      const dir=mad(mad(mad(mul(D,.43+.27*r()),u,1.27*sin(roll)),v,.84*cos(roll)),Y,.23-fall);
      const L=(1.79+1.71*r())*(1-.344*k)*span*(i>7?.84:1);
      bough(leader,k,mad(dir,outward,.23),L,i,((j+.5)/count-.52)/.48);
    }
  }
  for(let i=0;i<shoulder.length;i++){
    const [t,w,...points]=shoulder[i],at=t+.006*shift(),start=on(root,at);
    const path=[[...start,w*R]];
    const bias=.42*shift(),rise=.5*shift();
    for(let j=0;j<points.length;j++){
      const s=(j+1)/points.length,p=transform(points[j]);
      path.push([p[0]+s*bias,p[1]+s*rise,p[2]+s*.72*shift(),
        R*w*(1-.89*s)**1.31]);
    }
    const a=arm('arm',path,i<6?26:18,29,root,at,r()*TAU);
    spray(a,i);
  }
  spray(root,-1);
  const candidates=tips.filter(({p,d,count})=>p[0]<-2.33*span&&count===2&&abs(d[2])<.76);
  const focus=(candidates.length?candidates:tips).sort((a,b)=>(b.p[2]-.45*b.p[0])-(a.p[2]-.45*a.p[0]))[0];
  return {root,feet,anchors,focus};
}

export function lumenForm(seed=2609,stage=1){
  const began=performance.now(),m=new Mesh();stage=clamp(stage,.2,1);
  const bed=substrate(m,rng(seed),4.98,1.64,seed%19,.92);
  // Faint reflected light is strongest next to a real buttress, not on all
  // moss. Negative w keeps the bed fixed in the standard depth prepass.
  const {root,feet,anchors,focus}=branchPattern(seed,stage,bed);
  const samples=feet.flatMap(g=>Array.from({length:14},(_,i)=>curve(g,i/13)));
  for(let k=0;k<m.xyz*12;k+=12){
    const D=m.data,x=D[k],y=D[k+1],z=D[k+2];
    let nearest=25;
    if(y>-.54)for(const [a,b,c,r] of samples){
      const d=max(0,(x-a)**2+(y-b)**2+(z-c)**2-r*r);
      if(d<nearest)nearest=d;
    }
    D[k+11]=-Math.exp(-nearest*1.78);
  }

  // Low beds of sporophytes emerge only on exposed, sheltered moss. The
  // colour temperature rises close to a charged primary/secondary root.
  const random=rng(seed+80247);
  const groundVertices=m.xyz;
  for(let i=0;i<1050;i++){
    const t=Math.floor(random()*groundVertices)*12,D=m.data;
    if(D[t+4]<.8||D[t+1]<-.37||D[t+1]>.54)continue;
    const base=[D[t],D[t+1]-.008,D[t+2]],bounce=-D[t+11];
    if(Math.hypot(base[0],base[2])<.82||bounce<.024&&random()<.64)continue;
    const humidity=bed.humidity(...base),density=clamp(.37+.95*humidity);
    if(random()>density)continue;
    const reach=.041+.09*random(),tilt=(random()-.5)*.23;
    for(let j=0;j<6;j++){
      const a=i+j*2.39996,dir=axis(a),tangent=axis(a+PI*.5);
      const p=mad(base,dir,.061*random()),h=reach*(.45+.7*random()),w=h*(.072+.144*random());
      const tint=lerp([.084,.16,.125],[.507,.533,.21],random()**2),start=m.xyz;
      for(let k=0;k<3;k++){
        const s=k*.5,height=h*(s-.14);
        const point=mad(mad(p,dir,h*(.16*s+.61*s*s)),Y,height+tilt*s*h);
        for(let l=0;l<3;l++){
          const b=TAU*l/3,N=mad(mul(tangent,sin(b)),dir,.56*cos(b));
          const P=mad(point,N,w*(k===1?1:k===2?.066:.5));
          m.vertex(P,unit(mad(N,Y,.35+s*.6)),mul(tint,.65+.53*s),3,.49,-bounce);
          if(k){
            const id=start+3*k;
            m.quad(id-3+l,id-3+(l+1)%3,id+(l+1)%3,id+l);
          }
        }
      }
      m.tri(start,start+2,start+1);m.tri(start+6,start+7,start+8);
    }
  }
  // Remove the old survey lines from the geological probe. Only the actual
  // vascular paths of this tree belong to its structural inspection view.
  m.lines.length=0;
  // The eight deep intakes split in the rock, below the surface. Fine
  // sinkers and the terminal of the same root have one shared junction.
  // Travel through the buried part is lumped into the first flow cells.
  const heart=[0,-.79,0],drains=[];
  for(const feeder of root.buds.filter(a=>a.kind==='root')){
    const tips=[feeder,...feeder.buds].map(a=>a.guide.at(-1).slice(0,3));
    const avg=mul(tips.reduce((s,p)=>add(s,p),[0,0,0]),1/tips.length);
    const junction=lerp(heart,avg,.69);
    junction[1]=min(-.42,junction[1]-.21,bed.surface(junction[0],junction[2])[1]-.246);
    const join=(start,end,weight)=>{
      let last=start;
      for(let i=1;i<=8;i++){
        const s=i/8,here=lerp(start,end,s);
        const [x,y,z]=here;
        const sway=Math.sin(Math.PI*s);
        here[1]-=sway*(.171+.078*noise(x,5,z));
        here[0]+=sway*.134*noise(y,7,z);
        here[2]+=sway*.189*noise(x,43,y);
        m.line(last,here,weight);last=here;
      }
    };
    join(heart,junction,1);
    for(const tip of tips)join(junction,tip,.77);
    drains.push({junction,intakes:tips.length});
  }
  const {ends,scatter}=shell(m,root),f=m.finish();
  f.lumen={...conduction(ends),scatter};
  const R=.60+.40*stage,H=.54+.46*stage;
  f.info={...f.info,seed,stage,subsoil:{heart,drains},anchors:anchors.map(p=>p.slice(0,3)),
    axisFocus:{crown:focus?.p??[2,6,4],R,H},
    genMs:performance.now()-began};
  return f;
}
export function lumenView(index,aspect,geo){
  const {lo,hi,info}=geo,{R,H,crown}=info.axisFocus;
  if(index===1)return {eye:mul([2.47,1.28,5.97],R),at:mul([-.24,1.43,.10],R)};
  if(index===2)return {eye:mul([-.41,2.14,4.59],H),at:mul([.12,6.89,.08],H)};
  if(index===3)return {eye:mad(crown,[-.679,.123,1.4],R),at:crown.slice()};
  const [w,h,d]=sub(hi,lo);
  const dist=.5/Math.tan(.77*.5)*max(h/.702,max(w,.89*d)/aspect/.909);
  const at=lerp(lo,hi,.5);at[1]-=(.018+.046*(1-smooth(.57,1.08,aspect)))*dist;
  return {eye:mad(at,unit([.098,.059,1]),dist),at};
}
