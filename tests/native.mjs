// Offscreen validation: record the exact renderer command stream using an
// inert WebGL-shaped collector, then replay GLSL + mesh data with native GLES.
// This never starts or controls a browser. It is not browser/device evidence.
import fs from 'node:fs';
import {renderer} from '../dist/render.js';
import {Camera} from '../dist/input.js';
import {form} from '../dist/form.js';
import {waterView,wetness} from '../dist/water.js';
const [dir,id='0',W='1180',H='800',angle='0',zoom='1',mode='0',stage='1',y='0',pitch='auto',seed='2609',preset='0',clock='1']=process.argv.slice(2);
const calls=[],loc={},w=+W,h=+H;
let n=0,file=0;
const encode=x=>{if(ArrayBuffer.isView(x)&&x.byteLength>128){
  const f=++file;fs.writeFileSync(dir+'/'+f+'.bin',Buffer.from(x.buffer,x.byteOffset,x.byteLength));return {f}
}return ArrayBuffer.isView(x)?Array.from(x):x};
const g=new Proxy({}, {get:(_,k)=>{
 if(k==='getContextAttributes')return ()=>({stencil:true});
 if(k==='getError')return ()=>0;
 if(k==='checkFramebufferStatus')return ()=>'FRAMEBUFFER_COMPLETE';
 if(k==='getProgramParameter'||k==='getShaderParameter'||k==='getParameter')return ()=>true;
 if(k.toUpperCase()===k)return k;
 return (...args)=>{
   const result=(k.startsWith('create')||k==='getUniformLocation')?{ref:++n}:null;
   calls.push([k,args.map(encode),result]);return result
 }
}});
const app=renderer({width:w,height:h,getContext:()=>g});
app.frame({time:0}); // loading pass must work before a camera or mesh exists
const f=form(+id,+seed,+stage);
globalThis.innerWidth=w;globalThis.innerHeight=h;
const cam=Object.create(Camera.prototype);
cam.home(f.lo,f.hi,+id);if(+id===7){const q=waterView(+seed,+stage,+preset);cam.pose(q.eye,q.at)}cam.yaw+=+angle;cam.dist*=+zoom;cam.at[1]+=+y;
if(pitch!=='auto')cam.pitch=+pitch;
if(+mode===3)cam.pitch=.6;
app.upload(f);app.frame({eye:cam.eye,dir:cam.dir,fov:cam.fov,mode:+mode,time:+clock,wetEye:+id===7?wetness(cam.eye,+seed,+stage):0,cut:f.lo[1]+(f.hi[1]-f.lo[1])*.38});
fs.writeFileSync(dir+'/commands.json',JSON.stringify({calls,w,h}));
