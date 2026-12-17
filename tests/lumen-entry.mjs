// Real gallery entry, Worker transfer and renderer under the same host used by
// the crown tests. Optional desktop GLES capture skips only intermediate draws.
// This is not browser, layout, frame-rate or device certification.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
import {bootEntry} from './crown-entry.mjs';
import {LUMEN,LUMEN_PRESETS} from '../dist/lumen-growth.js';

const [output='',view='all',W='430',H='932',age='100']=process.argv.slice(2);
const capture=Boolean(output),w=+W,h=+H,calls=[];
let serial=0,buffers=0;
function encode(a){
  if(ArrayBuffer.isView(a)){
    if(a.byteLength<=128)return Array.from(a);
    const file=++buffers;
    fs.writeFileSync(resolve(output,file+'.bin'),Buffer.from(a.buffer,a.byteOffset,a.byteLength));
    return {f:file};
  }
  return a;
}
const gl=new Proxy({}, {get:(_,k)=>{
  if(k==='getContextAttributes')return ()=>({stencil:true});
  if(k==='getError')return ()=>0;
  if(k==='checkFramebufferStatus')return ()=>'FRAMEBUFFER_COMPLETE';
  if(k==='getProgramParameter'||k==='getShaderParameter'||k==='getParameter')return ()=>true;
  if(k===k.toUpperCase())return k;
  return (...args)=>{
    const out=(k.startsWith('create')||k==='getUniformLocation')?{ref:++serial}:null;
    if(capture)calls.push([k,args.map(encode),out]);return out;
  };
}});
Object.assign(globalThis,{innerWidth:w,innerHeight:h,devicePixelRatio:1,
  location:{search:capture?'?mau=thu-moc':''}});
const {$,jobs,downloads,frame,wait}=await bootEntry(gl,calls,new URL('../dist/',import.meta.url));
let now=1000;
const tick=(dt=0,keep=false)=>{
  now+=dt;const i=calls.length;
  frame(now,'check');
  const op=calls.pop();
  assert.equal(op[0],'snapshot');
  if(capture&&!keep)calls.push(...calls.splice(i).filter(([op])=>!['drawElements','drawArrays'].includes(op)));
};
const report=async()=>{
  $('save').click();
  const url=downloads.at(-1),data=await (await fetch(url)).json();
  URL.revokeObjectURL(url);return data;
};
let old;
if(!capture){
  tick();old=await report();
  assert.equal(old.closeLeaf.allLeaves,33222);
  $('samples').children[2].click();await wait();tick();
  assert.equal((await report()).specimen,'Lam Nang');
  $('lifeViews').children[1].click();await wait();
}
assert.equal($('name').textContent,'Thụ Mộc Phát Quang');
assert.deepEqual($('lifeViews').children.map(b=>b.textContent),['Lam Nang','Thụ Mộc Phát Quang']);
assert.deepEqual($('habitatViews').children.map(b=>b.textContent),['Mạch Xuân','Suối Ngân']);
tick();
assert.equal(jobs.at(-1),LUMEN);
const first=await report();
assert.equal(first.geometry.info.subsoil.drains.length,8);
assert.equal(first.geometry.info.cambium.roots,32);
assert.ok(first.lumen.open&&first.lumen.flow.moving>0);
const choose=i=>$('lumenAngles').children[i].click();
const switchFor=seconds=>{
  $('lumenSource').click();
  const n=Math.ceil(seconds/.25);
  for(let i=0;i<n;i++)tick(1000*seconds/n);
};
const mode=i=>{$('mode').value=String(i);$('mode').onchange()};
if(capture){
  if(age!=='100'){$('age').value=age;$('age').onchange();await wait();tick()}
  const [pose,shader,seconds]=view.split(':').map(Number);
  choose(pose||0);mode(shader||0);
  $('cut').value='38';
  if(seconds>0)switchFor(seconds);
  tick(0,true);
  const {specimen,lumen,geometry}=await report();
  fs.writeFileSync(resolve(output,'commands.json'),JSON.stringify({calls,w,h}));
  console.log(JSON.stringify({specimen,triangles:geometry.triangles,preset:lumen.preset,
    shader:shader||0,secondsClosed:seconds||0,stock:lumen.flow.stock,moving:lumen.flow.moving,tip:lumen.flow.tip}));
}else{
  for(const [i,preset] of LUMEN_PRESETS.entries()){
    choose(i);tick(35);assert.equal((await report()).lumen.preset,preset);
  }
  $('fly').click();tick(96);assert.equal((await report()).view,'flight');
  $('home').click();tick(50);
  for(const i of [1,2,3,4,0]){mode(i);tick(50);}
  switchFor(3);const mid=(await report()).lumen.flow;
  assert.equal(mid.trunk,0);assert.ok(mid.tip>0);
  for(let i=0;i<18;i++)tick(250);
  assert.equal((await report()).lumen.flow.moving,0);
  switchFor(3);const rising=(await report()).lumen.flow;
  assert.ok(rising.trunk>0);assert.equal(rising.tip,0);
  assert.deepEqual(jobs,[0,2,LUMEN]);
  $('lifeViews').children[0].click();await wait();tick(100);
  assert.ok(!Object.hasOwn(await report(),'lumen'));
  $('samples').children[0].click();await wait();tick(100);
  const restored=await report();assert.deepEqual(restored.closeLeaf,old.closeLeaf);
  assert.equal(restored.specimen,'Hoàng diệp');
  assert.deepEqual(jobs,[0,2,LUMEN,2,0]);
  console.log('Real gallery Worker and renderer commands: Hoàng Diệp → Lam Nang → Thụ Mộc → close/reopen → Lam Nang → Hoàng Diệp PASS (no browser).');
}
