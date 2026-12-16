import {unit,dot,cross,sub,add,mul,mad,lerp,Y,STRIDE,rng,clamp,sCurve,mix} from './core.js';
import * as src from './paint.js';
import {crownRenderer} from './crown-gpu.js';
import {yenVolumeRenderer,yenSlateFragment} from './yen-tuc-gpu.js';
import {waterRenderer} from './water-gpu.js';
import {waterRenderer as originalWaterRenderer} from './suoi-ngan-v2-gpu.js';
export function mul4(a,b){
 const m=new Float32Array(16);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)m[4*i+j]=a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3];
 return m;
}
export function view(eye,dir){
 const z=mul(dir,-1),x=unit(cross(Y,z)),y=cross(z,x);
 return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
}
export function perspective(fov,aspect,near,far){
 const s=1/Math.tan(fov/2),k=1/(near-far);
 return [s/aspect,0,0,0,0,s,0,0,0,0,(near+far)*k,-1,0,0,2*near*far*k,0];
}
function volumeTexture(gl){
 const N=48,r=rng(765),data=new Uint8Array(N**3*4);
 for(let c=0;c<3;c++){
   const period=[7,13,21][c],values=Float32Array.from({length:period**3},r);
   function at(x,y,z){return values[(x%period)+period*((y%period)+period*(z%period))]}
   for(let i=0;i<N**3;i++){
     let x=i%N*period/N,y=Math.floor(i/N)%N*period/N,z=Math.floor(i/N/N)*period/N,
       u=sCurve(x%1),v=sCurve(y%1),w=sCurve(z%1);
     x|=0;y|=0;z|=0;
     const d=k=>mix(mix(at(x,y,k),at(x+1,y,k),u),mix(at(x,y+1,k),at(x+1,y+1,k),u),v);
     data[i*4+c]=255*mix(d(z),d(z+1),w);
   }
 }
 gl.activeTexture(gl.TEXTURE0);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,tex);
 gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,N,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
 gl.generateMipmap(gl.TEXTURE_3D);
}

// A thin-tissue material for tag 8 on the standalone crown. Other scenes
// retain the original GL program, and all other materials take its old path.
function hoangGalleryFrag(original){
  const marker='  vec3 c=tint;';
  if(!original.includes(marker))throw new Error('No crown material slot');
  return original.replace(marker,`
  if(k==8){
    vec3 planeN=normalize(N);
    float t=smoothstep(-.14,.14,dot(planeN,v));
    float s=dot(planeN,sun);
    float lit=mix(max(0.,-s),max(0.,s),t);
    float dim=mix(max(0.,s),max(0.,-s),t);
    float held=planeN.y*(2.*t-1.);
    float b=dot(planeN,normalize(vec3(-.68,.75,-.84)));
    float bounce=mix(max(0.,-b),max(0.,b),t);
    vec3 leaf=tint*(.86+.26*texture(grain,p*.91).g);
    float rib=smoothstep(.63,.71,state.y)*(1.-smoothstep(.711,.744,state.y));
    leaf=mix(leaf,leaf*vec3(1.105,1.058,1.026),rib*.71);

    // Preserve the incident-versus-occluded contrast, but carry a little
    // coloured diffuse light through the leaf even in a cast shadow.
    vec3 hemi=mix(vec3(.36,.29,.26),vec3(.72,.88,1.04),.5+.5*held);
    float shaded=1.-shadow;
    vec3 env=hemi*mix(.492,.7,shadow)+vec3(.060,.070,.10)
      +vec3(.029,.042,.029)*shaded;
    vec3 light=leaf*(env+vec3(1.02,.88,.64)*lit*shadow*.78+vec3(.29,.4,.46)*bounce*.6)
      +leaf*vec3(1.17,.91,.52)*dim*(.39+.12*shaded)*(.29+.71*shadow);
    float g=dot(planeN,normalize(sun+v));
    float gloss=pow(mix(max(-g,0.),max(g,0.),t),31.)*shadow;
    light+=vec3(1.,.89,.66)*gloss*.043;
    light+=rim*vec3(.77,.95,1.)*(.032+.061*bounce);
    float mist=clamp((length(p-eye)/radius-2.3)*.046,0.,.13);
    light=mix(light,vec3(.32,.43,.47),mist);
    outColor=vec4(light*(1.09-.12*light),1.);
    return;
  }
  vec3 c=tint;`);
}

export function renderer(canvas,{nearTrial=new URLSearchParams(globalThis.location?.search??'').get('la-gan')!=='0',inspectNear=false}={}){
 const g=canvas.getContext('webgl2',{alpha:false,antialias:true,stencil:true,preserveDrawingBuffer:false});
 if(!g)throw Error('Trình duyệt không mở được WebGL 2. Vui lòng kiểm tra tăng tốc đồ họa.');
 if(!g.getContextAttributes().stencil)throw Error('Thiết bị không hỗ trợ bộ đệm mặt cắt.');
 function program(vs,fs){
   const pr=g.createProgram();
   for(const [kind,source] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
     const s=g.createShader(kind);g.shaderSource(s,source);g.compileShader(s);
     if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
     g.attachShader(pr,s);g.deleteShader(s)
   }
   g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));
   const locations=new Map();
   return (args={})=>{
     g.useProgram(pr);
     for(const [k,v] of Object.entries(args)){
       if(!locations.has(k))locations.set(k,g.getUniformLocation(pr,k));
       const l=locations.get(k);
       if(l===null)continue;
       if(v.length===16)g.uniformMatrix4fv(l,false,v);
       else if(v.length===4)g.uniform4fv(l,v);
       else if(v.length===3)g.uniform3fv(l,v);
       else if(v.length===2)g.uniform2fv(l,v);
       else if(['mode','shadows','grain','opaqueColor','opaqueDepth','yenColor','yenDepth','yenFlux'].includes(k))g.uniform1i(l,v);
       else g.uniform1f(l,v);
     }
   }
 }
 const sky=program(src.backdropVertex,src.backdropFragment),paint=program(src.vertex,src.fragment),
 line=program(src.lineVertex,src.lineFragment),cap=program(src.cutVertex,src.cutFragment),
 closeDepthFragment='#version 300 es\nprecision highp float;in vec3 p;uniform float cut;void main(){if(p.y>cut) discard;}',
 depth=program(src.vertex,closeDepthFragment);
 volumeTexture(g);
 const shadowSize=1536,depthMap=g.createTexture();
 g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,depthMap);
 g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,shadowSize,shadowSize);
 for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])
   g.texParameteri(g.TEXTURE_2D,k,v);
 const fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);
 g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,depthMap,0);
 g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
 if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Không tạo được bản đồ bóng đổ.');
 g.bindFramebuffer(g.FRAMEBUFFER,null);
 const vao=g.createVertexArray(),vaoLine=g.createVertexArray();
 function buffer(vao,target){g.bindVertexArray(vao);const b=g.createBuffer();g.bindBuffer(target,b);return b}
 const vbo=buffer(vao,g.ARRAY_BUFFER),ibo=buffer(vao,g.ELEMENT_ARRAY_BUFFER);
 for(let i=0;i<4;i++){g.vertexAttribPointer(i,3,g.FLOAT,false,STRIDE*4,i*12);g.enableVertexAttribArray(i)}
 const lbo=buffer(vaoLine,g.ARRAY_BUFFER);g.vertexAttribPointer(0,4,g.FLOAT,false,16,0);g.enableVertexAttribArray(0);
 let light,radius=1,indices=0,nlines=0,sun=unit([.72,1,.55]),last=0,wet=null,wetActive=false;
 let galleryPaint=null,galleryActive=false,wetFactory=null;
 let yen=null,yenStone=null;
 let crown=null,crownActive=false;
 function geometry(){g.drawElements(g.TRIANGLES,indices,g.UNSIGNED_INT,0)}
 function initialShadow(){
   g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,shadowSize,shadowSize);
   g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.DEPTH_TEST);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.2,2.2);
   g.bindVertexArray(vao);depth({vp:light,mode:1,cut:1e5});geometry();
   g.disable(g.POLYGON_OFFSET_FILL);g.bindFramebuffer(g.FRAMEBUFFER,null);
 }
 function upload(f){
   if(crownActive)crown.dispose();
   crownActive=false;
   galleryActive=f.info?.galleryLeafTissue===true;
   if(galleryActive&&!galleryPaint)galleryPaint=program(src.vertex,hoangGalleryFrag(src.fragment));
   indices=f.indices.length;nlines=f.lines.length/4;
   g.bindVertexArray(vaoLine);g.bindBuffer(g.ARRAY_BUFFER,lbo);g.bufferData(g.ARRAY_BUFFER,f.lines,g.STATIC_DRAW);
   g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vbo);g.bufferData(g.ARRAY_BUFFER,f.data,g.STATIC_DRAW);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ibo);g.bufferData(g.ELEMENT_ARRAY_BUFFER,f.indices,g.STATIC_DRAW);
   const center=lerp(f.hi,f.lo,.5);
   radius=Math.max(...sub(f.hi,f.lo))*.5;
   const w=1/(1.37*radius),d=1/(1.79*radius);
   light=mul4([w,0,0,0,0,w,0,0,0,0,-d,0,0,0,0,1],view(center,mul(sun,-1)));
   initialShadow();
   if(nearTrial&&galleryActive){
    if(!crown)crown=crownRenderer(g,program,src.vertex,hoangGalleryFrag(src.fragment),vao);
    crown.upload(f);crownActive=true;
   }
   const err=g.getError();if(err)throw Error('WebGL/upload: '+err);
   if(f.yen){if(!yen)yen=yenVolumeRenderer(g,program);if(!yenStone)yenStone=program(src.vertex,yenSlateFragment(src.fragment));yen.upload(f.yen)}
   else if(yen){yen.dispose();yen=null}
   wetActive=Boolean(f.water);
   if(wetActive){
     const factory=f.info?.originalSuoi?originalWaterRenderer:waterRenderer;
     if(wet&&wetFactory!==factory){wet.dispose();wet=null}
     if(!wet){wet=factory(g,program);wetFactory=factory}
     wet.upload(f.water)
   }
   else if(wet){wet.dispose();wet=null}
   last=0;
 }
 function frame({eye,dir,fov,mode,cut,time,wetEye=0,yenOpen=true,diagnosticNear}){
   const w=canvas.width,h=canvas.height,aspect=w/h;
   const dpr=Math.min(2,globalThis.devicePixelRatio||1);
   if(crownActive)crown.advance({eye,dir,fov,mode,time},h,dpr,aspect,inspectNear?diagnosticNear:null);
   const fluid=wetActive&&(mode===0||mode===2);
   const air=Boolean(yen)&&(mode===0||mode===1||mode===2);
   if(yen)yen.advance(time,yenOpen);
   if(fluid)wet.begin(w,h);else if(air)yen.begin(w,h);
   g.viewport(0,0,w,h);g.clear(g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);
   g.bindVertexArray(null);g.disable(g.DEPTH_TEST);sky({aspect,time,grain:0});g.drawArrays(g.TRIANGLES,0,3);
   if(!indices)return;
   const nearPlane=radius*.0012,farPlane=radius*100;
   const vp=mul4(perspective(fov,aspect,nearPlane,farPlane),view(eye,dir));
   g.bindVertexArray(vao);
   if(mode===3&&eye[1]>cut){
     // Count crossings of the retained half-solid; odd parity gives the cut.
     g.enable(g.STENCIL_TEST);g.stencilFunc(g.ALWAYS,1,1);g.stencilOp(g.KEEP,g.KEEP,g.INVERT);
     g.colorMask(false,false,false,false);depth({vp,mode,cut});geometry();
     g.colorMask(true,true,true,true);g.stencilFunc(g.EQUAL,1,1);g.stencilOp(g.KEEP,g.KEEP,g.KEEP);
     g.enable(g.DEPTH_TEST);g.bindVertexArray(null);cap({vp,radius,cut});g.drawArrays(g.TRIANGLES,0,3);
     g.disable(g.STENCIL_TEST);g.bindVertexArray(vao);
   }
   const material={vp,light,radius,eye,sun,mode,time,cut,shadows:1,grain:0,wetEye,stream:wetActive?1:0};
   g.enable(g.DEPTH_TEST);
   if(!(crownActive&&(mode===0||mode===1)&&crown.draw(material,h,dpr,fov))){
     (yen?yenStone:galleryActive?galleryPaint:paint)(material);geometry();
   }
   if(fluid)wet.end({vp,sun,eye,fov,mode,time,wetEye,nearPlane,farPlane});
   else if(air)yen.end({eye,dir,sun,time,fov,mode,nearPlane,farPlane});
   if(mode===4){
     g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
     g.bindVertexArray(vaoLine);line({vp});g.drawArrays(g.LINES,0,nlines);g.disable(g.BLEND)
   }
   if(!last){last=1;const err=g.getError();if(err)throw Error('WebGL/draw: '+err)}
 }
 return {upload,frame,get fluidBuffer(){return wetActive},get yenLedger(){return yen?.ledger??null},get closeLeafLedger(){return crownActive?crown.ledger:null},samples:g.getParameter(g.SAMPLES),shadowSize,gl:g};
}

