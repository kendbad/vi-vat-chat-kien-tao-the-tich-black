import {backdropVertex} from './paint.js';
import {surfaceVertex,surfaceFragment,resolvedFragment} from './water-shaders.js';

// Lazy allocated for the water sample only. Two additional textures sized to
// fit drawing resolution; no color/depth readback, unbounded history or
// dependency on a specific mobile GPU.
export function waterRenderer(g,compile){
 const lake=compile(surfaceVertex,surfaceFragment),
       resolve=compile(backdropVertex,resolvedFragment),
       vao=g.createVertexArray(),vbo=g.createBuffer(),ibo=g.createBuffer(),
       fb=g.createFramebuffer(),color=g.createTexture(),depth=g.createTexture();
 let N=0,W=0,H=0,fall={fallZ:-5.04,fallGain:1,roomFlow:0};
 g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vbo);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ibo);
 g.vertexAttribPointer(0,3,g.FLOAT,false,28,0);g.enableVertexAttribArray(0);
 g.vertexAttribPointer(1,3,g.FLOAT,false,28,12);g.enableVertexAttribArray(1);
 g.vertexAttribPointer(2,1,g.FLOAT,false,28,24);g.enableVertexAttribArray(2);
 function size(w,h){
  W=w;H=h;g.bindFramebuffer(g.FRAMEBUFFER,fb);
  function attach(unit,tex,format,source,type,slot,filter){
    g.activeTexture(unit);g.bindTexture(g.TEXTURE_2D,tex);
    g.texImage2D(g.TEXTURE_2D,0,format,w,h,0,source,type,null);
    for(const [x,y] of [[g.TEXTURE_MIN_FILTER,filter],[g.TEXTURE_MAG_FILTER,filter],
      [g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])
      g.texParameteri(g.TEXTURE_2D,x,y);
    g.framebufferTexture2D(g.FRAMEBUFFER,slot,g.TEXTURE_2D,tex,0);
  }
  attach(g.TEXTURE2,color,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,g.COLOR_ATTACHMENT0,g.LINEAR);
  attach(g.TEXTURE3,depth,g.DEPTH_COMPONENT24,g.DEPTH_COMPONENT,g.UNSIGNED_INT,g.DEPTH_ATTACHMENT,g.NEAREST);
  g.drawBuffers([g.COLOR_ATTACHMENT0]);g.readBuffer(g.COLOR_ATTACHMENT0);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)
     throw Error('Không tạo được bộ đệm khúc xạ cho mẫu Nước.');
 }
 function begin(w,h){
   if(W!==w||H!==h)size(w,h);
   else g.bindFramebuffer(g.FRAMEBUFFER,fb);
 }
 function end(args){
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.DEPTH_TEST);g.bindVertexArray(null);
   const input={opaqueColor:2,opaqueDepth:3,nearPlane:args.nearPlane,farPlane:args.farPlane,wetEye:args.wetEye};
   resolve({...input,aspect:W/H,viewScale:Math.tan(.5*args.fov)});
   g.drawArrays(g.TRIANGLES,0,3);
   g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.DEPTH_TEST);
   g.bindVertexArray(vao);lake({...input,screen:[W,H],...args,...fall,grain:0});
   g.drawElements(g.TRIANGLES,N,g.UNSIGNED_INT,0);
 }
 function upload(water){
   fall=water.style??{fallZ:-5.04,fallGain:1,roomFlow:0};
   g.bindVertexArray(vao);
   g.bindBuffer(g.ARRAY_BUFFER,vbo);g.bufferData(g.ARRAY_BUFFER,water.data,g.STATIC_DRAW);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ibo);g.bufferData(g.ELEMENT_ARRAY_BUFFER,water.indices,g.STATIC_DRAW);
   N=water.indices.length;
 }
 function dispose(){
   g.deleteVertexArray(vao);g.deleteBuffer(vbo);g.deleteBuffer(ibo);
   g.deleteFramebuffer(fb);g.deleteTexture(color);g.deleteTexture(depth);
 }
 // The caller keeps this allocation while travelling between samples; state is
 // bounded by one current sample and one attachment of each kind.
 return {upload,begin,end,dispose};
}

