import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [out,trial='on',suite='angles',Ws='670',Hs='430',official]=process.argv.slice(2),w=+Ws,h=+Hs;
const ed=(official?pathToFileURL(resolve(official,'dist')+'/').href:new URL('../dist/',import.meta.url).href);
const {renderer}=await import(ed+'render.js'),{studioForm}=await import(ed+'studio-form.js'),{sub,unit,lerp,add,mul}=await import(ed+'core.js');
const {indexCrown}=await import('../dist/crown-continuity.js'),{Camera}=await import(ed+'input.js');
const calls=[];let refs=0,file=0;
function encode(a,k){
 if(ArrayBuffer.isView(a)&&(a.byteLength>128||['bufferData','bufferSubData'].includes(k))){
  const f=++file;fs.writeFileSync(resolve(out,f+'.bin'),Buffer.from(a.buffer,a.byteOffset,a.byteLength));return {f}
 }
 return ArrayBuffer.isView(a)?Array.from(a):a
}
const g=new Proxy({}, {get:(_,k)=>{
 if(k==='getContextAttributes')return ()=>({stencil:true});
 if(k==='getError')return ()=>0;
 if(k==='checkFramebufferStatus')return ()=>'FRAMEBUFFER_COMPLETE';
 if(k==='getProgramParameter'||k==='getShaderParameter'||k==='getParameter')return ()=>true;
 if(k.toUpperCase()===k)return k;
 return (...args)=>{
  const result=(k.startsWith('create')||k==='getUniformLocation')?{ref:++refs}:null;
  calls.push([k,args.map(a=>encode(a,k)),result]);return result
 }
}});
globalThis.innerWidth=w;globalThis.innerHeight=h;globalThis.devicePixelRatio=1;
globalThis.location={search:trial==='off'?'?la-gan=0':'?la-gan=1'};
const R=renderer({width:w,height:h,getContext:()=>g},{inspectNear:true,nearTrial:trial!=='off'});
const focus=[-2.91238,5.75893,-1.80536],above=[-2.81776,6.05084,-1.37046],below=[-2.81102,5.31943,-2.23925],
 detail=[-3.38405,5.99421,-1.16779],F=.62,W=[];
let time=0;
function frame(name,opts){
 if(!name)calls.push(['warm',[1],null]);
 R.frame(opts);
 if(!name)calls.push(['warm',[0],null]);
 if(name)calls.push(['snapshot',[name],null]);
 const led=R.closeLeafLedger??null;
 W.push({name,ledger:led,eye:opts.eye??null,time:opts.time});
}
const tree=studioForm(0,2609,1),c=indexCrown(tree),G=c.groups.find(q=>q.start===583836),target=q=>{
 const p=q.leaves[6]??q.leaves[0];return [p.x,p.y,p.z]
};
function pose(name,eye,at,mode=0,diagnosticNear=null,t=time){
 frame(name,{eye,dir:unit(sub(at,eye)),fov:F,mode,cut:4,time:t,diagnosticNear});
}
function home(f,id){
 const cam=Object.create(Camera.prototype);cam.home(f.lo,f.hi,id);return cam;
}
const seedstages=[[2609,1],[2746,.63],[46321,.24]];
function prep(eye,at,mode=0,force=null,N=34){
 for(let j=0;j<N;j++){time+=1/60;pose(null,eye,at,mode,force,time)}
}
if(suite==='heritage'){
 if(trial==='hot'){R.upload(tree);prep(above,focus,0,null,12);if(!R.closeLeafLedger.activeRegions)throw Error('No active crown context');}
 const {waterView,wetness}=await import(ed+'suoi-ngan-v2-water.js');
 const {yenView}=await import(ed+'yen-tuc.js');
 for(const id of [6,7,8]){
  const a=studioForm(id,2609,1),cam=home(a,id);
  if(id===7){const v=waterView(a.info.seed,a.info.stage,2);cam.pose(v.eye,v.at)}
  if(id===8){const v=yenView(0,w/h);cam.pose(v.eye,v.at)}
  R.upload(a);frame('scene-'+id,{eye:cam.eye,dir:cam.dir,fov:cam.fov,mode:0,cut:1.08,time:1.91,wetEye:id===7?wetness(cam.eye,2609,1):0});
 }
}else if(suite==='angles'){
 R.upload(tree);const far=home(tree,0);
 frame('far',{eye:far.eye,dir:far.dir,fov:far.fov,mode:0,cut:4,time:3.1});
 if(!G)throw Error('Unknown original close leaf region');
 const seq=[['low-pilot-face',above,focus],['low-pilot-under',below,focus],['low-pilot-clay',detail,focus,1]];
 for(const [j,phase] of [[488,.19],[1367,-.49],[2401,.93],[1964,.52],[2259,.23]]){
   const p=target(c.groups[j]),eye=add(p,[.20+phase*.11,.14,.36]);
   seq.push(['crown-'+j,eye,p]);seq.push(['crown-underside-'+j,add(p,[.27,-.29,-.16]),p,1]);
 }
 for(const [name,eye,at,mode=0] of seq){
  // Settle exactly the production scheduler, not a requested high level.
  if(trial!=='off')prep(eye,at,mode,null,31);
  pose(name,eye,at,mode,null,8+seq.indexOf(seq.find(q=>q[0]===name)));
 }
}else if(suite==='continuity'){
 R.upload(tree);
 const H=c.groups.find(x=>x.id===G.id);
 if(!H)throw Error('Unknown continuity region');
 const W=.233*h/(2*Math.tan(F*.5)),eye=add(focus,mul(unit(sub(above,focus)),W/146)),phase=.23;
 const force={group:H.id,weight:0,exclusive:true};
 pose('coarse',eye,focus,0,{...force,group:-1},phase);
 if(trial!=='off')prep(eye,focus,0,force,3);
 for(let j=0;j<=20;j++)
  pose('weight-'+String(j).padStart(2,'0'),eye,focus,0,{...force,weight:j/20},phase);
}else if(suite==='path'){
 R.upload(tree);
 const centers=[focus,target(c.groups[1086]),target(c.groups[2211])];
 for(let j=0;j<103;j++){
  const t=Math.min(1,j/99),seg=Math.min(2,Math.floor(t*3)),phase=t*3-seg,
   p=lerp(centers[seg],centers[seg+1]??focus,phase**7),a=.5+.5*Math.cos(t*Math.PI*6),
   d=.38+1.65*a,arc=t*2.17,eye=add(p,[d*Math.sin(arc)*.74,d*(.53-.2*seg),d*Math.cos(arc)*.94]);
  pose('motion-'+String(j).padStart(3,'0'),eye,p,0,null,.4+j/32);
 }
}else if(suite==='seed'){
 for(const [seed,stage]of seedstages){
  const s=studioForm(0,seed,stage),map=indexCrown(s),p=target(map.groups[729]),eye=add(p,[.215,.18,.31]);
  R.upload(s);
  if(trial!=='off')prep(eye,p,0,null,36);
  pose('leaf-'+seed+'-top',eye,p,0,null,time);
  const n=add(p,[.13,-.25,-.26]);
  if(trial!=='off')prep(n,p,1,null,36);
  pose('leaf-'+seed+'-below',n,p,1,null,time);
 }
}
fs.writeFileSync(resolve(out,'commands.json'),JSON.stringify({calls,w,h}));
fs.writeFileSync(resolve(out,'ledger.json'),JSON.stringify(W,null,2));
const L=W.filter(x=>x.ledger),at=L.find(x=>x.ledger.activeRegions>0)||null;
console.log(JSON.stringify({suite,trial,frames:W.length,rendered:W.filter(x=>x.name).length,peak:Math.max(0,...L.map(x=>x.ledger.activeRegions)),maxTris:Math.max(0,...L.map(x=>x.ledger.submittedTriangles)),firstActive:at}));
