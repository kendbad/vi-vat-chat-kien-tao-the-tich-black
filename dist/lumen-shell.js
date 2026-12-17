// Living cambium. Each fork opens a window in its parent lattice, then the
// daughter grows directly from that boundary. No overlapping endcaps, cut
// decals or separate bark mesh. Work in local metres, including the shoots.
import {add,sub,mad,mul,mix,lerp,dot,len,cross,unit,Y,X,sin,cos,
        TAU,clamp,smooth,max,min,abs,curve,STRIDE} from './core.js';

const advance=(n,d)=>unit(mad(n,d,-dot(n,d)));
const center=(m,ix)=>mul(ix.reduce((p,i)=>add(p,m.pt(i)),[0,0,0]),1/ix.length);
const dist=(a,b)=>len(sub(a,b));
const turn=(u,v,t)=>mad(mul(u,cos(t)),v,sin(t));
const mod=(n,m)=>(n+m)%m;

function zip(m,a,b){
  let i=0,j=0;
  while(i<a.length||j<b.length){
    const x=a[i%a.length],y=b[j%b.length];
    if((i+1)*b.length<=(j+1)*a.length)m.tri(x,a[++i%a.length],y);
    else m.tri(x,b[++j%b.length],y);
  }
}

// A transport frame avoids a π-flip where the climbing axes inflect.
// Replace just the hidden child core by an outward-curving collar, with
// derivative matching the free shoot at its first exposed growth sample.
function fromRim(a,port){
  const path=a.guide,points=path.map(p=>p.slice());
  if(!port)return points;
  const {p,out,radius}=port,target=points[1],offset=sub(p,points[0]);
  if(a.kind==='bract'){
    // Carry the whole embryonic blade to the actual opening. Bending the
    // petiole alone would expose an elbow wherever a fork moved a little.
    return points.map(q=>[...add(q,offset),q[3]]);
  }
  const reach=dist(target,points[0]);
  const nudge=clamp(radius*(a.kind==='root'?.24:.54)/max(.002,reach),.12,.89);
  points[0]=[...p,points[0][3]];
  const extent=a.kind==='root'?radius*.102+a.guide[0][3]*.194:radius*.33+a.guide[0][3]*.45;
  for(let i=1;i<min(points.length,4);i++){
    let q=mad(points[i],offset,nudge**i*(1-i*.18));
    const away=dot(sub(q,p),out),want=extent*(1-i*.18);
    if(away<want)q=mad(q,out,(want-away)*(4-i)/3);
    points[i]=[...q,points[i][3]];
  }
  return points;
}

// Select disjoint openings. Keep as much as possible of the requested
// cambium cross-section; never drop a shoot because another opened first.
function openings(a,rows,n,segments){
  const grid=new Uint8Array(segments*n);
  let holes=[];
  for(const shoot of a.buds.slice().sort((a,b)=>b.guide[0][3]-a.guide[0][3])){
    const target=clamp(shoot.at*segments,1,segments-1);
    const i=Math.round(target),row=rows[i],out=unit(sub(shoot.guide[1],shoot.guide[0]));
    const r=shoot.guide[0][3],long=dist(rows[i+1].p,rows[i-1].p)*.5;
    let h=clamp(Math.round(1.93*r/max(.001,long)),1,Math.floor(segments*.22)+1);
    let w=clamp(Math.round(Math.asin(min(.92,r*.98/row.r))*n/Math.PI),1,Math.ceil(n*.36));
    const theta=Math.atan2(dot(row.v,out),dot(row.u,out));
    const aim=n*(theta/TAU+1)%n;
    let choice=null;
    for(;;){
      let cost=Infinity;
      for(let y=1;y+h<=segments-1;y++){
        const dy=(y+h*.5-target)/segments;
        if(abs(dy)>.22&&w+h>2)continue;
        for(let x=0;x<n;x++){
          const gap=abs(x+w*.5-aim)/n,dx=min(gap,1-gap);
          const diff=dy*dy*8+dx*dx;
          if(diff>=cost)continue;
          let good=true;
          for(let j=y;j<y+h&&good;j++)for(let k=x;k<x+w;k++){
            if(grid[j*n+k%n]){good=false;break}
          }
          if(good){cost=diff;choice={x,y,w,h,shoot}}
        }
      }
      if(choice)break;
      if(w===1&&h===1)throw Error('No room in branching lattice');
      if(w>1)w--;if(h>1)h--;
    }
    const {x,y}=choice;
    for(let j=y-1;j<=y+h;j++)for(let k=x-1;k<=x+w;k++){
      const index=j*n+mod(k,n);
      if(j>=y&&j<y+h&&k>=x&&k<x+w)grid[index]=1;
      else if(!grid[index])grid[index]=2;
    }
    holes.push(choice);
  }
  return {holes,grid};
}

// The removed interiors never enter the final mesh. Smooth branch collars
// in object space; preserve all untouched flute, valley and bud samples.

// Broad buttresses weather into the stem over several rows. A compact
// weighted one-ring relaxation also removes the perfectly square rim of a
// small cambium opening. Weights fall to zero before reaching free tips.
function fair(m,pins,indexStart){
  const depth=new Uint8Array(m.xyz),D=m.data,E=m.idx;
  for(const i of pins)depth[i]=1;
  const maxDepth=6;
  for(let pass=1;pass<maxDepth;pass++){
    for(let j=indexStart;j<m.num;j+=3){
      const a=E[j],b=E[j+1],c=E[j+2];
      if(depth[a]===pass||depth[b]===pass||depth[c]===pass){
        if(!depth[a])depth[a]=pass+1;
        if(!depth[b])depth[b]=pass+1;
        if(!depth[c])depth[c]=pass+1;
      }
    }
  }
  // Only thick collars influence many rows. Small buds never shrink away.
  const A=new Float32Array(m.xyz*4),fibre=new Float32Array(m.xyz*4),weight=new Float32Array(m.xyz),active=[];
  for(let i=0;i<m.xyz;i++){
    if(!depth[i])continue;
    const big=smooth(.037,.509,D[i*STRIDE+9]-9);
    const k=max(0,1-(depth[i]-1)/(1.63+4.33*big));
    if(k>0){weight[i]=k*(.115+.499*big);active.push(i)}
  }
  for(let iter=0;iter<11;iter++){
    for(let j=indexStart;j<m.num;j+=3){
      const a=E[j],b=E[j+1],c=E[j+2];
      for(let l=0;l<3;l++){
        const i=l===0?a:l===1?b:c;
        if(!weight[i]||(iter>3&&weight[i]<.116))continue;
        const k=(l===0?b:l===1?c:a)*STRIDE,t=i*4;
        A[t]+=D[k];A[t+1]+=D[k+1];A[t+2]+=D[k+2];A[t+3]++;
        // A daughter turns away from the trunk, so its azimuth and
        // transport coordinates do not initially agree across a joint.
        // Diffuse them on the joined surface alongside the shoulder.
        if(weight[i]>.116&&iter<6){
          fibre[t]+=D[k+6];fibre[t+1]+=D[k+7];
          fibre[t+2]+=D[k+9];fibre[t+3]+=D[k+11];
        }
      }
    }
    for(let j=0;j<active.length;j++){
      const i=active[j],t=i*4,n=A[t+3];
      if(!n)continue;
      for(let c=0;c<3;c++){
        const u=i*STRIDE+c;
        D[u]+=weight[i]*(A[t+c]/n-D[u]);A[t+c]=0;
      }
      if(weight[i]>.116&&iter<6){
        const strength=.84*smooth(.116,.436,weight[i]);
        for(let c=0;c<4;c++){
          const u=i*STRIDE+(c<2?6+c:c===2?9:11);
          D[u]+=strength*(fibre[t+c]/n-D[u]);fibre[t+c]=0;
        }
      }
      A[t+3]=0;
    }
  }
}
export function shell(m,trunk){
  const scatter=[];
  const first=m.xyz,indexStart=m.num,pins=new Set(),ends=[];
  let axes=0,stems=0,leaves=0,roots=0,grafts=0,maxDepth=0;
  function grow(a,port=null,depth=0,allocation=1){
    const {sides:n,segments:J,kind,phi}=a,root=kind==='root',leaf=kind==='bract';
    axes++;maxDepth=max(maxDepth,depth);
    if(root)roots++;else if(leaf)leaves++;else stems++;
    const points=fromRim(a,port),rows=[];
    let length=0,u;
    for(let i=0;i<=J;i++){
      const t=i/J,pt=curve(points,t),p=pt.slice(0,3),r=max(.00054,pt[3]);
      const d=unit(sub(curve(points,t+.0007),curve(points,t-.0007)));
      if(!i){
        if(port)u=advance(sub(m.pt(port.ring[0]),p),d);
        if(!u||len(u)<.98)u=advance(abs(d[1])>.85?X:Y,d);
      }else{
        u=advance(u,d);
        if(len(u)<.98)u=advance(abs(d[1])>.85?X:Y,d);
        length+=dist(rows.at(-1).p,p);
      }
      const v=cross(d,u),spin=leaf?a.roll*t+.21*sin(t*5.2):0;
      rows.push({p,u:turn(u,v,spin),v:turn(v,mul(u,-1),spin),d,r,t,length,ring:[]});
    }
    const q0=port?port.q:4.1;
    const {holes,grid}=openings(a,rows,n,J);
    const isOpen=(i,j)=>i>=0&&i<J&&grid[i*n+mod(j,n)]===1;
    for(let i=0;i<=J;i++){
      const row=rows[i],{p,r,u,v,t}=row;
      // A root feeds the collar in reverse. Each descendant inherits the
      // actual parent station. The scalar is an arrival distance, not y.
      const q=row.q=root?mix(q0,1.47,row.length/length):q0+row.length;
      if(i)m.line(rows[i-1].p,p,clamp(.19+Math.sqrt(r)*.85));
      if(!i&&port)m.line(port.mid,p,clamp(.19+Math.sqrt(r)*.85));
      for(let j=0;j<n;j++){
        if(isOpen(i,j)&&isOpen(i,j-1)&&isOpen(i-1,j)&&isOpen(i-1,j-1)){
          row.ring.push(-1);continue;
        }
        const rad=j*TAU/n,s=sin(rad),c=cos(rad);
        const az=rad+phi+.175*sin(row.length*1.31+phi)+.108*row.length+
             .067*sin(rad*3+row.length*1.79+phi)+.03*cos(4*row.length+2*rad+phi);
        let pos;
        if(leaf){
          const fold=.102+(.197+.133*t)*Math.abs(s)+.047*sin(t*6+phi)*c;
          pos=mad(mad(p,u,r*c*(1+.084*sin(3*rad+t*4+phi)+.034*sin(11*t+phi))),v,
             r*(s*fold+.4*c*c-.156+.24*c*t-.13*cos(2*rad+t*5+phi)*sin(t*3.14)));
        }else{
          const old=smooth(.05,.44,r),buttress=kind==='trunk'?1-smooth(.22,2.83,p[1]):0;
          const scallop=1+(.039+.042*old)*sin(az*3+.9)+(.019+.051*old+.115*buttress)*sin(az*7)
             +.045*old*sin(az*13+.55*sin(4*az))+old*.024*cos(az*21+t*5.4)+.028*old*sin(az*5+row.length*4.3);
          const vertical=root?1.22-.19*t:.96+.047*cos(3.2*t+phi);
          pos=mad(mad(p,u,r*scallop*c),v,r*scallop*s*vertical);
        }
        const rho=leaf?.43-.21*t:.51+.43*smooth(0,.97,Math.sqrt(r));
        const terminal=leaf?smooth(0,.49,t)*(.63+.28*a.gold):0;
        // Two periodic local coordinates stay continuous around the seam.
        // Store travel in the otherwise-unused, negative wind channel.
        row.ring.push(m.vertex(pos,[0,0,0],[leaf?c:cos(az),leaf?s:sin(az),terminal],9+min(2,r),rho,-max(.00001,q)));
      }
    }
    for(let i=0;i<J;i++)for(let j=0;j<n;j++){
      if(isOpen(i,j))continue;
      const k=(j+1)%n,a=rows[i].ring,b=rows[i+1].ring;
      m.quad(a[j],a[k],b[k],b[j]);
    }
    function cap(row,base){
      const {p,d,r,ring,q}=row;
      const k=m.vertex(mad(p,d,(base?-.28:.88)*r),[0,0,0],[1,0,leaf?.72:0],9+r,leaf?.22:base?.9:.47,-max(.00001,q));
      for(let j=0;j<n;j++){
        const ix=(j+1)%n;
        if(base)m.tri(k,ring[ix],ring[j]);else m.tri(k,ring[j],ring[ix]);
      }
    }
    if(port){
      const rim=port.ring,start=rows[0],delta=dist(start.p,rows[1].p);
      const move=min(max(start.r*.53,port.radius*.11),delta*.62);
      // Rounded shoulders emerge from a shared rim, never a hidden cap.
      const forward=unit(mad(start.d,port.out,.74));
      start.ring.forEach((v,j)=>{
        const side=mad(m.pt(v),forward,move);
        m.data.set(side,v*STRIDE);pins.add(v);
      });
      rim.forEach(i=>pins.add(i));zip(m,rim,start.ring);grafts++;
    }else cap(rows[0],true);
    cap(rows[J],false);
    const outlet=holes.reduce((s,h)=>s+(h.shoot.kind==='root'?0:h.shoot.guide[0][3]**1.65),0);
    const tip=max(a.guide.at(-1)[3],.008)**1.65;
    if(leaf||kind==='spray'){
      const {p,q}=rows[leaf?J-1:J];
      scatter.push(...p,q,leaf?.52+.27*a.gold:1.36);
    }
    if(!root)ends.push([rows[J].q,allocation*tip/(outlet+tip)]);
    for(const {x,y,w,h,shoot} of holes){
      const ring=[];
      for(let j=0;j<w;j++)ring.push(rows[y].ring[(x+j)%n]);
      for(let i=0;i<h;i++)ring.push(rows[y+i].ring[(x+w)%n]);
      for(let j=w;j>0;j--)ring.push(rows[y+h].ring[(x+j)%n]);
      for(let i=h;i>0;i--)ring.push(rows[y+i].ring[x]);
      const p=center(m,ring),mid=lerp(rows[y].p,rows[y+h].p,.5),out=unit(sub(p,mid));
      const q=mix(rows[y].q,rows[y+h].q,.5),radius=dist(p,mid);
      grow(shoot,{ring,p,out,mid,q,radius},depth+1,shoot.kind==='root'?0:allocation*shoot.guide[0][3]**1.65/(outlet+tip));
    }
  }
  grow(trunk);
  const E=m.idx;
  fair(m,pins,indexStart);
  // One shared shading normal on each side of a fork, including the rim.
  const D=m.data;
  for(let i=indexStart;i<m.num;i+=3){
    const a=E[i],b=E[i+1],c=E[i+2],p=m.pt(a);
    const N=cross(sub(m.pt(b),p),sub(m.pt(c),p));
    for(const k of [a,b,c]){
      const j=k*STRIDE+3;D[j]+=N[0];D[j+1]+=N[1];D[j+2]+=N[2];
    }
  }
  for(let i=first*STRIDE;i<m.xyz*STRIDE;i+=STRIDE){
    const l=Math.hypot(D[i+3],D[i+4],D[i+5])||1;
    D[i+3]/=l;D[i+4]/=l;D[i+5]/=l;
  }
  m.info.cambium={axes,stems,leaves,roots,grafts,maxDepth,first,indexStart,vertices:m.xyz-first,triangles:(m.num-indexStart)/3};
  return {ends,scatter:new Float32Array(scatter)};
}
