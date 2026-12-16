// Geometry of an upstream shelf and its weathered source wall, attached to
// shared old terrain and fluid vertices. No specimen bases are carried over.
import {STRIDE,ROCK,clamp,mix,smooth,fb,noise,lerp,unit,cross,sub,rng,axis,mul} from './core.js';
import {Volume} from './volume.js';
import {crystals} from './earth.js';
import {growBichPocket,bichSoilWeight} from './headwater-herbs.js';
import {plantSignatures} from './riparian-signatures.js';
import {bladeData,bladeTuft,compoundFern} from './botany.js';
import {section,crossPoint,Z_MIN} from './water.js';
import {headwater,HEAD_LENGTH,WATER_LENGTH} from './headwater-shape.js';
import {weatheredStratum,sectionTransport,veinMask,shoulderElevation} from './headwater-course.js';
const S=(a,b,t)=>smooth(a,b,t), G=(x,r)=>Math.exp(-((x/r)**2));
const lodeHeight=(arc,x,d,seed)=>{const q=arc.at(-1.36,d);return q.y+.04+.17*(x-q.x)+.078*Math.sin(7.7*d+seed*.032)};
const ROWS_WET=61, ROWS_DRY=11;
function sectionDepth(j) {
 return j<=ROWS_WET?WATER_LENGTH*j/ROWS_WET:mix(WATER_LENGTH,HEAD_LENGTH,(j-ROWS_WET)/ROWS_DRY);
}
function rockTint(p,n,key,wet=0,soil=0,weathered=false){
 const [x,y,z]=p,k=fb(x*1.05,y*.59,z*.77),
  j=weathered?weatheredStratum(x,y,z,key):y*1.96+.27*x+.45*Math.sin(.71*x-1.13*z)+.51*noise(x*.39,y*.3,z*.38+key),
  layer=.51+(.045+.036*fb(x*.46,y*.3,z*.46))*Math.cos(j*3.5+k*(weathered?3.9:1.7))+.097*Math.sin(j*.76+.27*x)+.21*noise(x*.99,y*1.26,z*.87)+.20*k,
  slab=lerp([.118,.151,.155],[.48,.452,.379],clamp(layer)),
  moss=clamp(.11+.76*n[1]+.58*soil+.48*k-.54*wet-.42);
 return lerp(mul(slab,1-.22*wet),[.218+.11*k,.32+.13*k,.118+.061*k],moss);
}
function wall(m,arc,seed){
 const {x0,z0}=arc,vol=new Volume([x0-7.61,1.25,z0-10.9],[x0+7.47,12.95,z0-3.05],.215);
 const sm=(a,b,k)=>{const w=Math.max(0,k-Math.abs(a-b));return Math.min(a,b)-w*w/(4*k);};
 const key=(seed%397)*.015,columns=new Map(),banks=new Map();
 function profile(X,z){
   let row=columns.get(z);if(!row)columns.set(z,row=new Map());
   if(!row.has(X))row.set(X,arc.byPosition(X,z));
   return row.get(X);
 }
 function layer(x,y,z){return weatheredStratum(x,y,z,key)}
 function block(x,y,d,cx,cd,rx,rz,H,tilt){
   const t=clamp((y-2.1)/H),
     grain=fb(x*.86+key,y*.53,d*.73),k=layer(x+x0,y,z0-d),
     joint=k+1.24*fb(.31*x,.4*y,.34*d),
     band=(.024+.035*noise(x*.45,d*.57,y*.39))*Math.cos(joint*4.2)-(.073+.093*grain)*(1-Math.abs(Math.sin(joint*1.47)))**3,
     cr=.17*Math.max(0,.19-Math.abs(Math.sin(1.58*x+.196*y+.64*Math.sin(d*1.46))))*1.6,
     yShift=.46*Math.sin(x*.66+.48*d)+.37*fb(x*.64,d*.89,key),
     px=(x-cx-tilt*t-.19*Math.sin(d*.86+t))/rx,pz=(d-cd-.24*Math.sin(1.66*x+1.25*t)+.32*t)/rz,
     r=Math.hypot(px,pz),edge=(r-(1.04-.315*t**1.31+.09*grain))*(rx*.63+rz*.37),
     shelf=2.31+.22*Math.sin(x*.89+d*.79)+.31*grain,
     cap=2.31+H*(.98-.38*r**2)+yShift+.17*Math.sin(2.08*x+.53*d);
   return Math.max(edge-band+cr-.15*grain,shelf-y,y-cap);
 }
 function sdf(X,y,z){
   const x=X-x0,d=z0-z;
   if(d<3.56||d>10.6)return Math.max(3.57-d,d-10.57)+.11;
   const left=block(x,y,d,-3.73,6.52,2.48,2.47,7.61,.64),
    rear=block(x,y,d,-1.83,8.62,2.86,1.89,9.1,-.81),
    right=block(x,y,d,3.20,7.98,2.82,1.72,5.89,1.39),
    foot=block(x,y,d,-4.52,5.19,2.08,1.88,3.16,.72),
    spur=block(x,y,d,4.1,5.92,1.27,1.54,3.43,.67),
    source=block(x,y,d,.61,9.88,2.24,1.20,4.44,-.57);
   const riverCut=profile(X,z),
    bank=banks.get(d)??arc.at(-1.46,d),bearing=arc.course(d),amount=bearing.impact,
    // The joint is buried behind an apron. The cliff must not ride upward
    // on top of that apron and expose a re-entrant horizontal bottom edge.
    bearingY=bank.y-shoulderElevation(-1.46,bearing),
    // The low buttress rises out of the same Khuyết Sơn shore. Its base extends
    // below the land profile, its broken ridge rolls into the tall cliff.
    px=(X-bank.x+1.20-.20*Math.sin(1.21*d))/(2.16+.52*amount),
    pz=(d-5.67+.14*Math.sin(x*1.74))/1.56,
    rad=Math.hypot(px,pz), detail=fb(X*.83,y*.51,z*.75),
    rise=(.83+.79*amount)*(1-.68*rad**2)+.34*detail+.17*Math.sin(.94*x-1.32*d),
    toe=Math.max((rad-1.04-.083*detail)*1.8,bearingY-.86-y,y-bearingY-rise),
    mass=sm(sm(sm(sm(left,foot,.65),rear,.87),sm(right,spur,.46),.72),sm(toe,source,.30),.56),
    // The feed disappears into the tapered cleft. Layers above it join as a
    // structural arch, with an offset shale toe and hard bands holding the lip.
    darkMouth=Math.hypot((x+.26+.18*Math.sin(1.61*d))/(.91+.067*Math.sin(.44*d)),(y-3.29+.07*x)/1.07)-1,
    // End the opening inside a recessed rock bay beyond the last wet
    // section, rather than cut a hole through the site that exposes sky.
    gate=Math.max(darkMouth*.64+.033*fb(x*3.8,y*2.4,d*3.43),(d-9.65+.096*Math.sin(2.6*x+1.9*y))*.82),
    channel=riverCut?.wet?Math.max(Math.abs(riverCut.u)-(.94+.095*amount),y-riverCut.water-.24)*.92:3;
   if(!banks.has(d))banks.set(d,bank);
   // Slight back-rake of the downstream face exposes a natural toe at low
   // height rather than a convex wall suspended over a green seam.
   const rake=3.58+.42*S(4.75,7.20,y)+.085*Math.sin(x*1.36+y*.44);
   return Math.max(mass,-Math.min(gate,channel),y-11.63,rake-d,d-(10.33+.15*Math.sin(x*.84)+.19*S(4.2,8.6,y)));
 }
 vol.populate(sdf);
 const start=m.num;let exposedVein=0;
 vol.extract(m,(p,n)=>{
   const d=z0-p[2],riverFoot=Math.abs(p[0]-arc.x0)<1.1&&p[1]<4.04,humidity=clamp(.49+(1-S(3.1,6.4,p[1]))*.31);
   const stratum=layer(...p),region=.67+.28*fb(p[0]*.77,p[1]*.62,p[2]*.55),
     base=rockTint(p,n,key,riverFoot?humidity:humidity*.45,.4*humidity,true),
     shade=(.99+.052*Math.sin(stratum*2.04)*region)*(1-.10*humidity*(1-Math.abs(n[1])));
   const q=d>2.98&&d<7.06&&p[1]<7.05?profile(p[0],p[2]):null,
         course=arc.course(d),
         run=S(4.69,4.93,d)*(1-S(6.36,6.64,d)),
         broken=S(.19,.56,.42+.63*noise(p[0]*2.28,d*4.82,key)),
         seam=q&&q.u<-.72&&run>0?run*(.39+.61*broken)*G(p[1]-lodeHeight(arc,p[0],d,seed),.172)
            *S(-.02,.65,n[0]*.76+n[2]*.49+.16*n[1]):0,
         support=q?.dry?Math.max(course.impact,course.landing)*(1-S(.06,.96,Math.max(0,p[1]-q.y)))*.83:0,
         bedrock=rockTint(p,n,key,.37,.11,true),
         natural=lerp(mul(base,shade),bedrock,support),
         grain=.565+.135*noise(p[0]*5.53,p[1]*6.23,p[2]*4.22);
   if(seam>.21)exposedVein++;
   return [lerp(natural,[grain,grain*.94,grain*.79],seam*.73),ROCK,.75+.10*Math.sin(stratum*1.7)-.21*seam];
 });
 // Follow the actual lode out toward the illuminated near face. Sampling
 // the highest Y would place these grains on the crown or bury them in rock.
 function surface(X,z){
   const d=z0-z,left=arc.at(-1.92,d).x;
   let outside=arc.at(-.41,d).x;
   const y=lodeHeight(arc,X,d,seed);
   for(let x=outside-.087;x>left;x-=.087){
     if(sdf(x,y,z)>0){outside=x;continue}
     let inside=x;
     for(let i=0;i<10;i++){
       const mid=(inside+outside)*.5;
       if(sdf(mid,y,z)>0)outside=mid;else inside=mid;
     }
     const q=arc.byPosition(inside,z);
     if(!q||y<q.y-.055)return null;
     return [inside-.011,y-.014,z];
   }
   return null;
 }
 return {triangles:(m.num-start)/3,field:m.info.fields.at(-1),exposedVein,surface};
}
export function expandHeadwater(m,oldWater,seed,stage){
 const arc=headwater(seed,stage,Z_MIN,section,crossPoint),
   {gridCols:wetCols,terrainCols:cols,bottomOffset:off}=m.info.hydraulics,
   rows=[Array.from({length:cols},(_,i)=>i)],
   wvertex=oldWater.data.length/7, Water=new Float32Array(oldWater.data.length+ROWS_WET*wetCols*7),
   WI=new Uint32Array(oldWater.indices.length+ROWS_WET*(wetCols-1)*6);
 Water.set(oldWater.data);WI.set(oldWater.indices);
 const start=m.num,startV=m.xyz,startLines=m.lines.length,ds=[0],lower=[Infinity,Infinity,Infinity],upper=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<startV;i++)for(let k=0;k<3;k++){const v=m.data[i*STRIDE+k];lower[k]=Math.min(lower[k],v);upper[k]=Math.max(upper[k],v);}
 const cameraSize=Math.max(...upper.map((x,k)=>x-lower[k]));
 const key=(seed%397)*.015;
 function uOf(i){return i<off?mix(-1.86,-1,i/off):i>=off+wetCols?mix(1,1.86,(i-off-wetCols+1)/off):-1+(i-off)*2/(wetCols-1)}
 for(let j=1;j<=ROWS_WET+ROWS_DRY;j++){
   const d=sectionDepth(j),line=[];ds.push(d);
   for(let i=0;i<cols;i++){
     const u=uOf(i),p=arc.at(u,d),n=arc.normal(u,d),w=.83*S(.002,.14,p.depth),
       bearing=arc.course(d),
       foot=Math.max(bearing.impact,u<-1?bearing.landing*S(1,1.09,-u):0)*(1-S(-1.16,-.94,u)),
       bedrock=rockTint([p.x,p.y,p.z],n,key,w,p.moisture*.61+.18*S(0,.9,Math.abs(u)-1)),
       weathered=rockTint([p.x,p.y,p.z],n,key,Math.max(w,.37*foot),.11,true),
       stone=lerp(bedrock,weathered,foot*.91),
       vein=veinMask(u,d,seed),texture=.41+.43*fb(p.x*2.72,p.y*3.61,p.z*3.84),
       sediment=bichSoilWeight({x:p.x,d,u,x0:arc.x0,normal:n}),
       silt=lerp([.191,.168,.113],[.261,.228,.162],clamp(.46+.38*fb(p.x*3.6,p.y*2.7,p.z*3.1))),
       c=lerp(lerp(stone,silt,.82*sediment),[texture*.99,texture*.94,texture*.81],vein*.84);
     line.push(m.vertex([p.x,p.y,p.z],n,c,ROCK,.72+.15*(1-n[1])-.22*vein));
   }
   const prev=rows.at(-1);
   for(let i=0;i+1<cols;i++)m.quad(prev[i],prev[i+1],line[i+1],line[i]);
   rows.push(line);
 }
 const discharge=.32+.98*stage, courseRows=[];
 const wetRow=d=>Array.from({length:wetCols},(_,i)=>arc.at(uOf(i+off),d));
 for(let j=1;j<=ROWS_WET;j++){
  const d=ds[j],Q=wetRow(d), influence=arc.course(d).impact,
     next=arc.at(0,d+.024),prev=arc.at(0,d-.024), meanTangent=(prev.x-next.x)/.048,
     {area,weights,conductance,center}=sectionTransport(Q);
  let jetTangent=meanTangent,pres=null,futs=null;
  if(influence>1e-6){
    pres=wetRow(d-.024);futs=wetRow(d+.024);
    jetTangent=(sectionTransport(pres).center-sectionTransport(futs).center)/.048;
    courseRows.push({d,width:Q.at(-1).x-Q[0].x,area,center,jetTangent});
  }
  for(let i=0;i<wetCols;i++){
   const q=Q[i],u=q.u,k=wvertex+(j-1)*wetCols+i,
     // Depth-weighted routing follows the geometric bypass. Match the input
     // discharge across each cross-section before render-only speed capping.
     uniform=discharge/Math.max(.036,area),
     local=discharge*weights[i]/Math.max(.008,conductance),
     tangent=pres?mix(meanTangent,mix((pres[i].x-futs[i].x)/.048,jetTangent,.71),influence):meanTangent,
     v=Math.min(4,mix(uniform,local,influence));
   Water.set([q.x,q.water,q.z,q.depth,v,u,tangent],7*k);
   if(i>0){
     const a=j===1?i-1:k-wetCols-1,b=a+1,c=k-1, f=oldWater.indices.length+((j-1)*(wetCols-1)+i-1)*6;
     WI.set([a,b,k,a,k,c],f);
   }
  }
 }
 // Close only the newly exposed upstream edge and the outside flares. Their
 // base joins the previous cutaway below the river, never a wall across water.
 const boundary=[];
 for(let j=0;j<rows.length;j++)boundary.push(rows[j][0]);
 for(let i=1;i<cols;i++)boundary.push(rows.at(-1)[i]);
 for(let j=rows.length-2;j>=0;j--)boundary.push(rows[j][cols-1]);
 const firstOldSkirt=m.info.hydraulics.gridRows*cols+1,joinAt=i=>firstOldSkirt+4*i,
   skirt=[];
 for(let j=0;j<boundary.length;j++){
   const i=boundary[j],[x,y,z]=m.pt(i),d=Z_MIN-z,w=clamp(d*.16),
     n=unit([x-arc.x0,-.37,-1.32*w-d*.18]);
   if(j===0||j+1===boundary.length){
     const anchor=joinAt(j===0?0:cols-1);
     skirt.push([i,anchor+1,anchor+2,anchor+3]);continue;
   }
   skirt.push([i,
     m.vertex([x*.982,y-.4,z*.991],n,[.194,.207,.169],ROCK,.83),
     m.vertex([x*.907,mix(y,-3.18,.57),z*.954],n,[.156,.169,.144],ROCK,.87),
     m.vertex([x*.71,-3.5,z*.831],n,[.107,.122,.095],ROCK,.91)]);
 }
 for(let j=0;j+1<skirt.length;j++)for(let i=0;i<3;i++)m.quad(skirt[j][i],skirt[j+1][i],skirt[j+1][i+1],skirt[j][i+1]);
 // Stitch the lower cutaway face to every original inlet-bottom vertex.
 // Its dark material is the old specimen cut, not an artificial dam.
 const rim=skirt.map(r=>r[3]);
 for(let i=cols-2;i>0;i--)rim.push(joinAt(i)+3);
 const xmid=arc.x0*.71,zmid=(Z_MIN-HEAD_LENGTH*.53)*.831,
   floor=m.vertex([xmid,-3.5,zmid],[0,-1,0],[.103,.108,.086],ROCK,.91);
 for(let i=0;i<rim.length;i++)m.tri(floor,rim[i],rim[(i+1)%rim.length]);
 const bankTris=(m.num-start)/3;
 function sample(X,z) {
   const depthIn=Z_MIN-z;if(depthIn<0||depthIn>HEAD_LENGTH)return null;
   let j=0,k=ds.length-1;
   while(k-j>1){const u=(j+k)>>1;if(ds[u]<=depthIn)j=u;else k=u}
   const v=clamp((depthIn-ds[j])/(ds[j+1]-ds[j])),a=rows[j],b=rows[j+1],fx=i=>mix(m.pt(a[i])[0],m.pt(b[i])[0],v);
   if(X<fx(0)||X>fx(cols-1))return null;
   let i=0,h=cols-1;
   while(h-i>1){const p=(i+h)>>1;if(fx(p)<=X)i=p;else h=p}
   const A=m.pt(a[i]),B=m.pt(a[i+1]),C=m.pt(b[i+1]),D=m.pt(b[i]),diag=lerp(A,C,v);
   const side=X>diag[0],F=side?B:D,G=side?A:C,
      grad=(F[1]-G[1])/((F[0]-G[0])||1),y=diag[1]+(X-diag[0])*grad,
      u=mix(uOf(i),uOf(i+1),clamp((X-fx(i))/(fx(i+1)-fx(i)))),
      analytic=arc.at(u,depthIn),normal=unit(cross(sub(side?B:C,A),sub(side?C:D,A)));
   return {...analytic,x:X,y,depth:analytic.wet?Math.max(0,analytic.water-y):0,normal};
 }
 const {surface:rockSurface,...walls}=wall(m,arc,seed);
 const r=rng((seed^0xc24e0181)>>>0),at=(side,d)=>arc.at(side,d);
 const bichLife=growBichPocket(m,{arc,sample,seed,stage,r,z0:Z_MIN}),bichTam=bichLife.count;
 // Low rock-anchored greenery, kept off the crest and aimed at soil bands.
 let colonized=0;
 for(let i=0;i<117;i++){
    const sign=i%2?1:-1,d=1.22+6.8*r(),u=sign*(1.035+.71*r()),p=at(u,d),probe=sample(p.x,p.z);
    if(!probe||probe.normal[1]<.47||r()<.29||i<28&&sign>0&&Math.abs(d-2.04)<1.05||
       sign<0&&Math.abs(d-3.6)<.83&&Math.abs(u)<1.58)continue;
    // Don't place foliage inside the steep wall footprint; the toe is rock.
    if(d>5.64&&Math.abs(u)>1.41)continue;
    const q=[p.x,probe.y-.019,p.z],s=.145+.37*r();
    if(i%19===0)compoundFern(m,q,s*.88,r,6);
    else{
      const leaves=[],color=lerp([.13,.23,.095],[.33,.43,.129],probe.moisture);
      for(let j=0;j<6;j++){const l=s*(.38+.52*r());leaves.push(bladeData(q,mul(unit(axis(j*2.4+r(),1.18+r()*1.66)),l),l*.076,color,r,l*.13))}
      bladeTuft(m,leaves);
    }
    colonized++;
 }
 // Ngọc Vũ in a weathered fracture: a few existing polytope growth grains
 // almost entirely within moist slate, not the free-standing gallery spikes.
 const veinFirst=m.xyz,veinFace=m.num,veinLines=m.lines.length;
 // Fine grains emerge along the existing element band rather than growing
 // prisms on a separate face. The band is part of the toe's original mesh.
 const veinRng=rng((seed^0x37e42cbb)>>>0),
    base={surface(x,z){
       const face=rockSurface(x,z);
       if(face)return face;
       const q=sample(x,z);return q?.dry?[x,q.y-.025,z]:null;
    }};
 for(const d of [5.14,5.47,5.89,6.12]){
   const vein=at(-1.49+.15*(d-5.65),d);
   crystals(m,veinRng,base,stage,2,.018,[vein.x,vein.z]);
 }
 const veins=m.info.nuclei??0;delete m.info.nuclei;
 for(let i=veinFirst;i<m.xyz;i++){
   const j=i*STRIDE;
   m.data[j+6]=mix(m.data[j+6],.49,.91);m.data[j+7]=mix(m.data[j+7],.47,.92);m.data[j+8]=mix(m.data[j+8],.39,.93);
   m.data[j+10]=.72;
 }
 const veinTriangles=(m.num-veinFace)/3,veinStriae=(m.lines.length-veinLines)/8;
 const life=plantSignatures(m,{sample,seed,stage,z0:Z_MIN,x0:arc.x0});
 // Preserve old inspector lines; the small buried lattices explain the grain.
 m.info.headwater={x0:arc.x0,z0:Z_MIN,length:HEAD_LENGTH,waterLength:WATER_LENGTH,
     before:{vertices:startV,triangles:start/3,waterVertices:wvertex,waterTriangles:oldWater.indices.length/3,lines:startLines},
     bed:{triangles:bankTris,seam:cols,skirtSeam:cols+4,rows:rows.length,waterSeam:wetCols,newWaterRows:ROWS_WET},
     walls,bichTam,bichLife,colonized,veins,veinTriangles,veinLines:veinStriae,courseRows,
     opaqueAdded:(m.num-start)/3,cameraSize,life};
 return {water:{data:Water,indices:WI},sample,x0:arc.x0,z0:Z_MIN};
}
