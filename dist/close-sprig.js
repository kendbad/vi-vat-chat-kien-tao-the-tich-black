
// Standalone Hoàng Diệp: a bounded 12-leaf comparison, exact V16 anchor.
// 1-to-4 subdivision of the source's actual closed anatomy, with one
// continuous surface and a correspondence down to its original wind phase.
import {add,sub,mul,mad,dot,cross,unit,len,smooth,clamp,mix,PI,sin} from './core.js';
export const CLOSE_START=583836,CLOSE_COUNT=390,CLOSE_STRIDE=29;
export const CLOSE_FOCUS=[-2.91238,5.75893,-1.80536],CLOSE_LEAF=.233;
export const CLOSE_EYE=[-2.81776,6.05084,-1.37046],CLOSE_LENS=.62;
export function closeEntry(search,id,seed,stage){
 const q=new URLSearchParams(search);
 if(q.get('la-gan')!=='1'||q.get('goc')!=='canh'||id!==0||seed!==2609||stage!==1)return null;
 return {eye:[...CLOSE_EYE],at:[...CLOSE_FOCUS],fov:CLOSE_LENS}
}
const FNV=1253359886,BASE_FACES=692008,BASE_VERTS=427705;
const avg=(v,w)=>v.map((x,k)=>(x+w[k])*.5),sym=(a,b)=>a<b?a*16+b:b*16+a;
export function guardedLeaves(f){
 if(!f||f.info?.seed!==2609||f.info.stage!==1||f.info.galleryLeafTissue!==true||
    f.data.length!==BASE_VERTS*12||f.indices.length!==BASE_FACES*3)return null;
 let h=0x811c9dc5;
 for(let i=CLOSE_START;i<CLOSE_START+CLOSE_COUNT;i++){
   const k=f.indices[i];if(f.data[k*12+9]!==8)return null;
   h=Math.imul(h^k,0x01000193);
 }
 if((h>>>0)!==FNV)return null;
 const groups=[];
 for(let i=CLOSE_START;i<CLOSE_START+CLOSE_COUNT;){
   const base=f.indices[i],wide=f.indices[i+2]-base===3;
   const count=wide?12:10,V=wide?8:7;
   const values=Array.from(f.indices.subarray(i,i+count*3),x=>x-base);
   if(values.length!==count*3||new Set(values).size!==V||values.some(k=>k<0||k>=V))return null;
   groups.push({base,wide,count,values});
   i+=count*3;
 }
 return groups.length===12?groups:null;
}
const p3=(v,k=0)=>v.slice(k,k+3);
const faceCross=(P,a,b,c)=>cross(sub(P[b],P[a]),sub(P[c],P[a]));
// Anatomical coordinates derive from each blade's physical centerline.
export function organUV(orig){
 const [root,A,B,C,R,T,L]=orig,axis=unit(sub(T,root)),L0=len(sub(T,root));
 const band=unit(mad(sub(R,L),axis,-dot(sub(R,L),axis))),span=.5*len(sub(R,L));
 return orig.map(p=>{
   const t=clamp(dot(sub(p,root),axis)/L0),u=dot(sub(p,root),band)/span;
   const lim=Math.max(.26,Math.pow(Math.max(0,4*t*(1-t)),.69));
   return [Math.round(255*(clamp(u/lim,-1.28,1.28)/2.56+.5)),Math.round(255*t)];
 });
}
export const decodeOrgan=([u,v])=>[(u/255-.5)*2.56,v/255];
const subdivisions=new Map();
function geometry(rows,leaf){
 const {base,wide,values}=leaf,orig=rows.map(x=>p3(x)), [root,A,B,C,R,T,L,S]=orig;
 const along=unit(sub(T,root)),length=len(sub(T,root)); // existing rooted stem-to-tip axis
 const across=unit(mad(sub(R,L),along,-dot(sub(R,L),along)));
 let up=unit(cross(along,across));
 const crest=wide?S:B;
 if(dot(sub(crest,wide?avg(R,L):avg(A,C)),up)<0)up=mul(up,-1);
 const span=len(sub(R,L))*.5,J=base%19/18;
 const at=(p)=>clamp(dot(sub(p,root),along)/length);
 const xv=(p)=>dot(sub(p,root),across)/span;
 const passA=[];
 for(let j=0;j<orig.length;j++){
   let p=[...orig[j]];
   if(j===1||j===3){p=mad(p,across,-.082*dot(sub(p,root),across));}
   if(j===4||j===6){
     const right=j===4?1:-1;
     // Place the two shoulders at unequal biological stations; the
     // mature blade has a belly and narrows progressively to the tip.
     const wanted=right>0?.486+.053*J:.520+.045*J;
     p=mad(mad(p,along,length*(wanted-at(p))*.67),up,span*(right>0?.028:.053)*(.63+J*.7));
   }
   if(j===5)p=mad(mad(p,up,span*(.079*(J-.45)-.035)),across,span*(J-.5)*.073);
   if(wide&&j===7)p=mad(p,up,span*(.031+.018*J));
   passA.push(p)
 }

 // Reallocate exactly four intermediate vertices from low-curvature
 // internal diagonals to the four blade margins. Far is still a partition
 // of the original triangles. Both sides share the exact same margins.
 const rims=new Map();
 for(const [route,sign] of [[[1,4,5],1],[[3,6,5],-1]]){
   const spline=(a,b,t,ix)=>{
     const na=passA[a],nb=passA[b],axisLen=length*(at(nb)-at(na));
     const proximal=ix===0,taper=ix===1;
     const tangentAtA=add(mul(along,axisLen*.83),add(mul(across,sign*span*(proximal?1.22:.02)),mul(up,span*.17)));
     const tangentAtB=add(mul(along,axisLen*.88),add(mul(across,-sign*span*(taper?1.43:.01)),mul(up,-span*.14)));
     const u=t*t, v=u*t;
     return add(add(mul(na,2*v-3*u+1),mul(nb,-2*v+3*u)),
       add(mul(tangentAtA,v-2*u+t),mul(tangentAtB,v-u)));
   };
   for(let j=0;j+1<route.length;j++){
     const a=route[j],b=route[j+1];rims.set(sym(a,b),{a,b,j,spline});
   }
 }
 const removed=new Set((wide?
    [[1,3],[2,3],[1,7],[3,7]]:[[1,3],[2,3],[1,6],[2,1]]).map(e=>sym(...e)));
 const recipe=subdivisions.get(wide),Out=recipe?.Out??orig.map((_,i)=>[i,i,.5]),
   near=[...passA],seams=new Map(),ind=recipe?.ind??[];
 function stow(a0,b0,r,k,rim){
     let p=passA[a0].map((x,i)=>mix(x,passA[b0][i],r)),t=at(p),x=xv(p);
     const neck=a0===0||b0===0;
     if(rim)p=rim.spline(rim.a,rim.b,a0===rim.a?r:1-r,rim.j);
     else if(neck){
       const axial=mad(root,along,length*t),offset=sub(p,axial);
       p=add(axial,mul(offset,.72+.16*J));
     }else{
       const isTop=wide?(a0===7||b0===7):(a0===2||b0===2),
        isUnder=wide?(a0===2||b0===2):k===sym(1,6)||k===sym(4,6),
        hall=sin(PI*t)*clamp(1-x*x);
       if(isTop){
         // Narrow blades have a proximal upper keel. Carry the keel far
         // enough towards the tip that a turning margin cannot fold under
         // its opposite cap in shear from the same section's wind.
         const apical=!wide?(b0===5?.092:.041):0;
         p=mad(p,up,span*(.098+.026*J+apical)*hall);
       }
       if(isUnder)p=mad(p,up,-span*(.070+.02*J+(!wide?.055:0))*hall);
       if(isTop||isUnder)p=mad(p,up,span*.042*sin(t*PI*1.6+J)*x);
     }
     return p;
 }
 if(recipe)for(let j=orig.length;j<Out.length;j++){
   const [a,b,r]=Out[j],k=sym(a,b);
   near.push(stow(a,b,r,k,rims.get(k)));
 }
 function edge(a,b){
   const k=sym(a,b);
   if(seams.has(k))return a<b?seams.get(k):[...seams.get(k)].reverse();
   const out=[],a0=Math.min(a,b),b0=Math.max(a,b),rim=rims.get(k);
   for(const r of rim?[1/3,2/3]:(removed.has(k)?[]:[.5])){
     out.push({i:Out.length,r,a:a0});Out.push([a0,b0,r]);near.push(stow(a0,b0,r,k,rim))
   }
   seams.set(k,out);
   return a<b?out:[...out].reverse()
 }
 function side(p,q,r){return (q.u-p.u)*(r.v-p.v)-(q.v-p.v)*(r.u-p.u)}
 if(!recipe)for(let i=0;i<values.length;i+=3){
   const vs=values.slice(i,i+3),uu=[0,1,0],vv=[0,0,1],poly=[];
   for(let z=0;z<3;z++){
     const n=(z+1)%3,a=vs[z],b=vs[n];
     poly.push({i:a,u:uu[z],v:vv[z]});
     for(const e of edge(a,b)){
       const r=e.a===a?e.r:1-e.r;
       poly.push({i:e.i,u:mix(uu[z],uu[n],r),v:mix(vv[z],vv[n],r)});
     }
   }
   // Triangulate each old face only within its 2D parent. Choosing
   // non-degenerate ears and preserving collinear boundary samples avoids
   // hidden cracks, floating faces and fake work at the zero endpoint.
   while(poly.length>3){
     let best=-1,err=-1,m=poly.length;
     for(let j=0;j<m;j++){
       const a=poly[(j+m-1)%m],b=poly[j],c=poly[(j+1)%m],area=side(a,b,c);
       if(area<1e-8)continue;
       if(poly.some(v=>v!==a&&v!==b&&v!==c&&side(a,b,v)>-1e-8&&side(b,c,v)>-1e-8&&side(c,a,v)>-1e-8))continue;
       const longest=Math.max((a.u-b.u)**2+(a.v-b.v)**2,(b.u-c.u)**2+(b.v-c.v)**2,(a.u-c.u)**2+(a.v-c.v)**2);
       if(area/longest>err){err=area/longest;best=j}
     }
     if(best<0)throw Error('Cận Hoàng Diệp: không thể phân tách mặt lá gốc.');
     ind.push(poly[(best+m-1)%m].i,poly[best].i,poly[(best+1)%m].i);poly.splice(best,1)
   }
   ind.push(...poly.map(v=>v.i));
 }
 if(!recipe)subdivisions.set(wide,{Out,ind});
 const normals=near.map(()=>[0,0,0]);
 for(let i=0;i<ind.length;i+=3){
   const [a,b,c]=ind.slice(i,i+3),n=faceCross(near,a,b,c),v=mul(n,1/Math.sqrt(len(n)||1));
   for(const j of [a,b,c])normals[j]=add(normals[j],v);
 }
 const points=Out.map(([a,b,w],j)=>{
   const aa=rows[a],bb=rows[b],src=aa.map((x,i)=>mix(x,bb[i],w)),P=near[j];
   let axis=at(P),u=xv(P);
   // The base and original shoulder stay real geometry. Local plant
   // coordinates are reserved for the fine color of the actual tissue.
   const lim=Math.max(.26,Math.pow(Math.max(0,4*axis*(1-axis)),.69));
   u=clamp(u/lim,-1.28,1.28);
   return [
    ...src,
    aa[0],aa[1],aa[2],aa[11],bb[0],bb[1],bb[2],bb[11],
    ...P,...unit(normals[j]),u,axis,w
   ];
 });
 return {points,ind,parents:Out,source:leaf};
}
export function buildContinuousSprig(f,groups=guardedLeaves(f),readRows=null){
 if(!groups)return null;
 const points=[],index=[],parts=[];
 for(const leaf of groups){
   const N=leaf.wide?8:7,read=k=>Array.from(f.data.subarray(12*k,12*k+12));
   const a=geometry(readRows?readRows(leaf):Array.from({length:N},(_,i)=>read(leaf.base+i)),leaf),
     vertexStart=points.length/CLOSE_STRIDE,faceStart=index.length;
   for(const P of a.points)points.push(...P);
   for(const j of a.ind)index.push(vertexStart+j);
   parts.push({leaf,vertexStart,vertices:a.points.length,faceStart,count:a.ind.length,parents:a.parents});
 }
 return {data:new Float32Array(points),indices:new Uint32Array(index),parts,start:groups[0]?.start??CLOSE_START,count:groups.reduce((n,p)=>n+p.count*3,0)};
}

export function closeFootprint({eye,fov},height,dpr=1){
 if(!eye||!(height>0&&fov>0&&fov<PI))return 0;
 const r=Math.max(.10,len(sub(eye,CLOSE_FOCUS)));
 return CLOSE_LEAF*height/(2*r*Math.tan(.5*fov)*Math.max(1,dpr));
}
export function closeAim(footprint){
 return smooth(62,204,footprint);
}
export function closeAdvance(state,F,h,dpr=1){
 if(!F.eye||(F.mode!==0&&F.mode!==1)){state.time=null;return state.weight=0}
 const aim=closeAim(closeFootprint(F,h,dpr)),t=F.time;
 const dt=state.time!==null&&t>=state.time?clamp(t-state.time,0,.05):0;
 state.time=t;
 const k=1-Math.exp(-8.71*dt);
 let v=mix(state.weight,aim,k);
 if(aim===0&&v<.0009)v=0;
 if(aim===1&&v>.9991)v=1;
 return state.weight=v
}

export function patchRectangle(f,light,size){
 let l=[Infinity,Infinity],r=[-Infinity,-Infinity],d=f.data;
 for(let i=0;i<d.length;i+=CLOSE_STRIDE){
   for(const o of [0,20])for(let k=0;k<2;k++){
     const p=.5+.5*(light[k]*d[i+o]+light[k+4]*d[i+o+1]+light[k+8]*d[i+o+2]+light[k+12]);
     l[k]=Math.min(l[k],p*size);r[k]=Math.max(r[k],p*size)
   }
 }
 l=l.map(x=>clamp(Math.floor(x)-4,0,size));r=r.map(x=>clamp(Math.ceil(x)+4,0,size));
 const [w,h]=r.map((x,k)=>x-l[k]);
 if(w<5||h<5||w>128||h>128)return null;
 return {x:l[0],y:l[1],w,h};
}

export function closeVertex(original){
 const at='out vec3 p,N,tint,state,lpos;';
 if(!original.includes(at))throw Error('Missing close blade vertex slot');
 return original.replace(at,`layout(location=4) in vec4 A0;
layout(location=5) in vec4 B0;
layout(location=6) in vec3 mature;
layout(location=7) in vec3 normalMature;
layout(location=8) in vec2 organ;
layout(location=9) in float parentWeight;
uniform float fine;
${at}
out vec2 veinCoord;
vec3 breeze(vec3 p0,float f){
 float w=sin(time*1.27+p0.y*.84+p0.x*1.27+p0.z*.73)+.44*sin(time*2.09+p0.z*3.73+p0.x*2.3);
 return vec3(.69,-.12,.28)*f*w;
}`).replace(/void main\(\)\{[\s\S]*$/,`void main(){
 vec3 coarse=position,target=mature;
 if(mode==0){
   coarse+=mix(breeze(A0.xyz,A0.w),breeze(B0.xyz,B0.w),parentWeight);
   target+=breeze(mature,attrs.z);
 }
 p=mix(coarse,target,fine);
 N=mix(normal,normalMature,fine);
 tint=color;state=attrs;veinCoord=organ;
 lpos=(light*vec4(p,1.)).xyz*.5+.5;
 gl_Position=vp*vec4(p,1.);
}`);
}

export function closeFragment(original){
 const key='    // Preserve the incident';
 if(!original.includes(key))throw Error('Missing gallery blade material slot');
 return original.replace('in vec3 p,N,tint,state,lpos;',
   'in vec3 p,N,tint,state,lpos;\nin vec2 veinCoord;\nuniform float fine;')
  .replace(key,`
    float tOrgan=clamp(veinCoord.y,0.,1.),sOrgan=abs(veinCoord.x);
    float roll=fwidth(veinCoord.x),field=fwidth(tOrgan),antialias=1.-smoothstep(.032,.11,max(roll,field*2.4));
    float axisWidth=mix(.057,.013,tOrgan);
    float veinAxis=(1.-smoothstep(axisWidth*.49,axisWidth+max(.006,roll),sOrgan))*(1.-.64*tOrgan);
    float path=(5.31+.39*state.y)*tOrgan-.76*sOrgan-.42*sOrgan*sOrgan+.097*veinCoord.x+.084*sin(11.*tOrgan+state.y*5.);
    float d=abs(fract(path+.5)-.5);
    float veins=(1.-smoothstep(.017,.036+min(.092,fwidth(path)*.67),d))
       *smoothstep(.029,.16,sOrgan)*(1.-smoothstep(.61,.91,sOrgan))*smoothstep(.14,.31,tOrgan)*(1.-smoothstep(.71,.92,tOrgan));
    float dose=antialias*fine*(.278*veinAxis+.082*veins);
    // Veins belong to the tissue's colour; no overlay mesh or hard decal.
    leaf=mix(leaf,leaf*vec3(1.23,1.27,.95)+vec3(.046,.050,.014),dose);
    ${key}`)
   .replace('vec3 env=hemi*mix(.492,.7,shadow)','vec3 env=hemi*(mix(.492,.7,shadow)+(.064+.025*(1.-shadow))*fine)')
   .replace('gloss*.043','gloss*mix(.043,.028,fine)')
   .replace('(.032+.061*bounce)','(mix(.032,.022,fine)+.061*bounce)');
}

