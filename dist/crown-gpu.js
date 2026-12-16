import {closeVertex} from './close-sprig.js';
import {indexCrown,createFrontier,updateFrontier,slotGeometry,crownDistance,MAX_VERTS,MAX_INDICES,STRIDE,SLOT_COUNT} from './crown-continuity.js';

// Same thin-tissue lighting for all old and refined blades. At the
// replacement endpoint both have the source shape, colour and organ UV.
function tissueFragment(gallery,enhanced){
 const at='    // Preserve the incident';
 if(!gallery.includes(at))throw Error('Hoàng Diệp không có điểm nối chất lá.');
 return gallery
   .replace('in vec3 p,N,tint,state,lpos;',`in vec3 p,N,tint,state,lpos;
in vec2 veinCoord;
uniform float organPixels;
${enhanced?'flat in float fine;':'const float fine=0.;'}`)
   .replace(at,`
    float tOrgan=clamp(veinCoord.y,0.,1.),sOrgan=abs(veinCoord.x);
    float roll=fwidth(veinCoord.x),field=fwidth(tOrgan),fread=max(roll,field*1.9);
    float footprint=organPixels/max(.09,length(p-eye));
    float legible=smoothstep(43.,127.,footprint);
    float antialias=(1.-smoothstep(.035,.14,fread))*legible;
    float ribWidth=mix(.052,.013,tOrgan);
    float ribTissue=(1.-smoothstep(ribWidth*.55,ribWidth+max(.007,roll),sOrgan))*(1.-.68*tOrgan);
    float arcs=(5.31+.39*state.y)*tOrgan-.76*sOrgan-.42*sOrgan*sOrgan+.097*veinCoord.x+.084*sin(11.*tOrgan+state.y*5.);
    float distanceToVein=abs(fract(arcs+.5)-.5);
    float secondaryVein=(1.-smoothstep(.014,.036+min(.085,fwidth(arcs)*.65),distanceToVein))
      *smoothstep(.030,.16,sOrgan)*(1.-smoothstep(.61,.91,sOrgan))*smoothstep(.14,.33,tOrgan)*(1.-smoothstep(.74,.94,tOrgan));
    float venation=antialias*(.234*ribTissue+.080*secondaryVein);
    leaf=mix(leaf,leaf*vec3(1.19,1.24,.97)+vec3(.044,.050,.013),venation);
    float softening=legible*.26+fine*.74;
    ${at}`)
   .replace('vec3 env=hemi*mix(.492,.7,shadow)','vec3 env=hemi*(mix(.492,.7,shadow)+(.062+.023*(1.-shadow))*softening)')
   .replace('gloss*.043','gloss*mix(.043,.030,softening)')
   .replace('(.032+.061*bounce)','(mix(.032,.023,softening)+.061*bounce)');
}
function coarseVertex(src){
 return src.replace('out vec3 p,N,tint,state,lpos;',`
 layout(location=4) in vec2 tissue;
 out vec3 p,N,tint,state,lpos;
 out vec2 veinCoord;`).replace('N=normal;tint=color;state=attrs;',
      'N=normal;tint=color;state=attrs;veinCoord=vec2(tissue.x*2.56-1.28,tissue.y);');
}
function refinedVertex(src){
 return closeVertex(src).replace('uniform float fine;',`
layout(location=10) in vec2 sourceOrgan;
layout(location=11) in float leafSlot;
uniform vec4 crownA,crownB;
flat out float fine;`)
   .replace(' vec3 coarse=position,target=mature;',`
 int slot=int(round(leafSlot));fine=slot<4?crownA[slot]:crownB[slot-4];
 vec3 coarse=position,target=mature;`)
   .replace('veinCoord=organ;', 'veinCoord=mix(sourceOrgan,organ,fine);');
}
export function crownRenderer(gl,shader,originalVertex,galleryFragment,main){
 // Reused programs only, buffers belong to the particular seed/stage.
 const coarse=shader(coarseVertex(originalVertex),tissueFragment(galleryFragment,false));
 const local=shader(refinedVertex(originalVertex),tissueFragment(galleryFragment,true));
 const E=gl.ELEMENT_ARRAY_BUFFER,A=gl.ARRAY_BUFFER;
 const zeros=new Uint32Array(MAX_INDICES);
 let gpu=null,current=null,bytesFrame=0,peakTransfer=0,t=0;
 function dispose(){
   if(!gpu)return;
   gl.bindVertexArray(main);gl.disableVertexAttribArray(4);
   gl.deleteBuffer(gpu.uv);gl.deleteVertexArray(gpu.vao);gl.deleteBuffer(gpu.v);gl.deleteBuffer(gpu.e);
   current=null;gpu=null;bytesFrame=0;peakTransfer=0;
 }
 function upload(f){
   dispose();
   const c=indexCrown(f),uv=gl.createBuffer();
   // No extra coarse vertices. A two-byte tissue coordinate describes them.
   gl.bindVertexArray(main);gl.bindBuffer(A,uv);gl.bufferData(A,c.organ,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,2,gl.UNSIGNED_BYTE,true,2,0);
   const uvBytes=c.organ.byteLength;c.organ=null;
   const vao=gl.createVertexArray(),v=gl.createBuffer(),e=gl.createBuffer();
   gl.bindVertexArray(vao);gl.bindBuffer(A,v);gl.bufferData(A,SLOT_COUNT*MAX_VERTS*STRIDE*4,gl.DYNAMIC_DRAW);
   const attribs=[3,3,3,3,4,4,3,3,2,1,2,1];
   let ptr=0;
   attribs.forEach((n,k)=>{
     gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,STRIDE*4,ptr);
     ptr+=4*n;
   });
   gl.bindBuffer(E,e);gl.bufferData(E,SLOT_COUNT*MAX_INDICES*4,gl.DYNAMIC_DRAW);
   gl.bindVertexArray(main);
   gpu={uv,vao,v,e,count:f.indices.length,uvBytes,bytes:uvBytes+4*SLOT_COUNT*(MAX_VERTS*STRIDE+MAX_INDICES)};
   current=createFrontier(c);
 }
 function set(target,offset,a){
   gl.bufferSubData(target,offset,a);bytesFrame+=a.byteLength
 }
 function leave(q){
   gl.bindVertexArray(gpu.vao);gl.bindBuffer(E,gpu.e);set(E,q.i*MAX_INDICES*4,zeros);
   q.faces=0;q.sourceTriangles=0;
 }
 function enter(q){
   const c=slotGeometry(current.map,q.group,q.i);
   // Only the small refinement pool ever uploads on frames. The large
   // original index buffer remains immutable on desktop and mobile.
   gl.bindVertexArray(gpu.vao);gl.bindBuffer(A,gpu.v);
   set(A,q.i*MAX_VERTS*STRIDE*4,c.points);
   gl.bindBuffer(E,gpu.e);
   const inds=new Uint32Array(MAX_INDICES);inds.set(c.indices);
   set(E,q.i*MAX_INDICES*4,inds);
   q.faces=c.faces;q.sourceTriangles=c.sourceTriangles;
 }
 function advance(F,height,dpr,aspect,forced){
   bytesFrame=t=0;
   if(!current)return;
   const start=performance.now();
   updateFrontier(current,F,height,dpr,aspect,enter,leave,forced);
   t=performance.now()-start;
   peakTransfer=Math.max(peakTransfer,bytesFrame);
 }
 function draw(material,height,dpr,fov){
   if(!current)return false;
   const organPixels=.233*height/(2*Math.tan(fov*.5)*Math.max(1,dpr)),M={...material,organPixels};
   const slots=current.slots.filter(x=>x.group);
   // The approved whole-tree framing uses the original program, not
   // an extra per-pixel tissue path that is too far away to read.
   if(!slots.length&&organPixels/Math.max(.09,crownDistance(current.map,material.eye))<=43)return false;
   gl.bindVertexArray(main);coarse(M);
   if(!slots.length){gl.drawElements(gl.TRIANGLES,gpu.count,gl.UNSIGNED_INT,0);return true}
   const selected=slots.map(q=>q.group).sort((a,b)=>a.start-b.start);
   let j=0;
   for(const a of selected){
      if(a.start>j)gl.drawElements(gl.TRIANGLES,a.start-j,gl.UNSIGNED_INT,j*4);
      j=a.start+a.count;
   }
   if(j<gpu.count)gl.drawElements(gl.TRIANGLES,gpu.count-j,gl.UNSIGNED_INT,j*4);
   const weights=current.slots.map(q=>q.w);
   local({...M,crownA:weights.slice(0,4),crownB:weights.slice(4,8)});
   gl.bindVertexArray(gpu.vao);
   // One refinement draw regardless of cluster count; untouched slots
   // in this dynamic GL buffer contain index zero (degenerate, no surface).
   const maxIndex=Math.max(...slots.map(q=>(q.i+1)*MAX_INDICES));
   gl.drawElements(gl.TRIANGLES,maxIndex,gl.UNSIGNED_INT,0);
   gl.bindVertexArray(main);return true;
 }
 return {upload,advance,draw,dispose,get ledger(){
   if(!current)return null;
   const s=current.slots.filter(q=>q.group),coarse=s.reduce((r,q)=>r+q.sourceTriangles,0),
     fine=s.reduce((r,q)=>r+q.faces,0),submitted=s.length?(s.at(-1).i+1)*MAX_INDICES/3:0;
   return {allLeaves:current.map.total,regions:current.map.groups.length,visibleRegions:current.visible,
     activeRegions:s.length,phase:s.map(q=>[q.group.id,+q.w.toFixed(4)]),transformedLeaves:s.reduce((a,q)=>a+q.group.leaves.length,0),
     baseTriangles:gpu.count/3,newFaces:fine,removedCoarseFaces:coarse,
     visibleTopologyTriangles:gpu.count/3+fine-coarse,submittedTriangles:gpu.count/3+submitted-coarse,
     addedBufferBytes:gpu.bytes,cpuTissueBytes:current.map.cpuBytes,frameUploadBytes:bytesFrame,
     maxFrameUploadBytes:peakTransfer,dispatchMs:+t.toFixed(3),shadow:'exact original static shadow map'}
 }};
}
