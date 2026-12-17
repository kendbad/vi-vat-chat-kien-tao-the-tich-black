import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [out,trial='on',suite='angles',Ws='670',Hs='430',official]=process.argv.slice(2),w=+Ws,h=+Hs;
const ed=(official?pathToFileURL(resolve(official,'dist')+'/').href:new URL('../dist/',import.meta.url).href);
const {renderer}=await import(ed+'render.js'),{studioForm}=await import(ed+'studio-form.js'),{sub,unit,lerp,add,mul}=await import(ed+'core.js');
const reference=JSON.parse(fs.readFileSync(new URL('./hoang-v17-reference.json',import.meta.url),'utf8'));
const {Camera}=await import(ed+'input.js');const calls=[];let refs=0,file=0;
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
const entrySuite=suite==='entry'||suite==='habitat-entry';
const R=entrySuite?null:renderer({width:w,height:h,getContext:()=>g},{inspectNear:true,nearTrial:trial!=='off'});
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
// Preserve the *original* V17 fixtures; deriving a camera from the current
// leaf centroid would make a visibly biased comparison when the form changes.
const tree=entrySuite?null:studioForm(0,2609,1),c={groups:reference.poses[2609]},G={id:reference.originalGroup},target=q=>q;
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
if(suite==='entry'){
 globalThis.location.search=trial==='close'?'?la-gan=1&goc=canh':'';
 const {checkEntry}=await import('./crown-entry.mjs');
 await checkEntry(g,calls);
}else if(suite==='habitat-entry'){
 const baseline=trial==='base'||trial==='water-base',directWater=trial==='water'||trial==='water-base';
 globalThis.location.search=directWater?'?mau=nuoc&goc=ghenh':baseline?'':'?mau='+trial+'&goc=cuon&nguon=dong';
 const {checkHabitatEntry}=await import('./crown-entry.mjs');
 await checkHabitatEntry(g,calls,ed,{baseline,directWater});
}else if(suite==='retrace'||suite==='isolated'){
 // Twig 2893: follow one fixed blade front, edge-on and underside, then
 // retrace from the other side. Identical pose and clock on the way back.
 const {CROWN_STRIDE}=await import(ed+'crown-continuity.js');
 const j=2893*CROWN_STRIDE,A=tree.crown,o=[...A.slice(j,j+3)],D=[...A.slice(j+4,j+7)],
 B=[...A.slice(j+8,j+11)],N=[...A.slice(j+12,j+15)];
 const p=add(add(o,mul(D,.52)),mul(N,.25*A[j+11]));
 if(suite==='isolated'){
   const dummy=new Float32Array(12);
   R.upload({...tree,data:dummy,indices:new Uint32Array([0,0,0]),lines:new Float32Array(0),crown:A.slice(j,j+CROWN_STRIDE)});
 }else R.upload(tree);
 for(let j=0;j<=40;j++){
   const i=j<20?j:40-j,s=i/20,theta=Math.PI*s,
   d=(suite==='isolated'?.53:.25)+(1-s)**2*1.3,
   v=add(mul(unit(N),Math.cos(theta)),mul(unit(B),Math.sin(theta))),
   eye=add(p,mul(v,d));
   pose('trace-'+String(j).padStart(2,'0'),eye,p,suite==='isolated'?1:0,null,.23);
 }
}else if(suite==='join'||suite==='macro'||suite==='join-portrait'){
 R.upload(tree);
 const shots=[
  ['pilot',above,focus,0],
  ['branch',[-2.825,5.845,-1.485],[-2.9645,5.6932,-1.762],0],
  ['underside',[-2.92,5.435,-2.07],[-2.9645,5.6932,-1.762],0],
  ['side',[-2.70,5.606,-1.588],[-2.9795,5.675,-1.746],0],
  ['clay-branch',[-2.825,5.845,-1.485],[-2.9645,5.6932,-1.762],1],
  ['clay-under',[-2.92,5.435,-2.07],[-2.9645,5.6932,-1.762],1],
  ['clay-side',[-2.70,5.606,-1.588],[-2.9795,5.675,-1.746],1],
  ['narrow',[-2.908,5.91,-1.454],[-2.941,5.602,-1.597],0],
  ['narrow-under',[-3.051,5.284,-1.74],[-2.961,5.612,-1.607],1],
  ['back-lit',[-3.199,5.499,-1.947],[-2.959,5.688,-1.754],0],
  ['back-clay',[-3.199,5.499,-1.947],[-2.959,5.688,-1.754],1],
  ['lateral',[-3.117,5.825,-1.526],[-2.976,5.693,-1.74],0],
  ['wide',[-2.725,5.963,-1.392],[-2.944,5.712,-1.786],0]
 ];
 const portrait=[
  ['spot-cuong',[-2.81,5.874,-1.427],[-2.976,5.670,-1.735],0],
  ['spot-cuong-clay',[-2.81,5.874,-1.427],[-2.976,5.670,-1.735],1],
  ['spot-duoi',[-3.221,5.481,-1.953],[-2.989,5.654,-1.721],0],
  ['spot-duoi-clay',[-3.221,5.481,-1.953],[-2.989,5.654,-1.721],1],
  ['spot-nghieng',[-2.665,5.593,-1.571],[-2.984,5.663,-1.728],0],
  ['spot-nghieng-clay',[-2.665,5.593,-1.571],[-2.984,5.663,-1.728],1]
 ];
 const targeted=[
  ['socket',[-2.930,5.805,-1.58],[-2.969,5.68,-1.74],0],
  ['clay-socket',[-2.930,5.805,-1.58],[-2.969,5.68,-1.74],1],
  ['clay-under-tight',[-2.961,5.507,-1.918],[-2.969,5.68,-1.74],1],
  ['under-tight',[-2.961,5.507,-1.918],[-2.969,5.68,-1.74],0],
  ['edge-on',[-2.795,5.649,-1.58],[-2.979,5.667,-1.743],1],
  ['edge-on-lit',[-2.795,5.649,-1.58],[-2.979,5.667,-1.743],0]
 ];
 for(const [name,eye,at,mode] of (suite==='macro'?targeted:suite==='join-portrait'?portrait:shots)){
  if(trial!=='off')prep(eye,at,mode,null,55);
  pose(name,eye,at,mode,null,time);
 }
}else if(suite==='heritage'){
 if(trial==='hot'){R.upload(tree);prep(above,focus,0,null,12);if(!R.closeLeafLedger.allLeaves)throw Error('No active crown context');}
 const {waterView,wetness}=await import(ed+'suoi-ngan-v2-water.js');
 for(const id of [6,7]){
  const a=studioForm(id,2609,1),cam=home(a,id);
  if(id===7){const v=waterView(a.info.seed,a.info.stage,2);cam.pose(v.eye,v.at)}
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
  // Match the original dwell time, even though there is no slot scheduler now.
  if(trial!=='off')prep(eye,at,mode,null,31);
  pose(name,eye,at,mode,null,8+seq.indexOf(seq.find(q=>q[0]===name)));
 }
}else if(suite==='continuity'){
 R.upload(tree);
 const H=G;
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
  const s=studioForm(0,seed,stage),map={groups:reference.poses[seed]},p=target(map.groups[729]),eye=add(p,[.215,.18,.31]);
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
const L=W.filter(x=>x.ledger);
if(entrySuite)console.log(JSON.stringify({suite,trial,rendered:calls.filter(c=>c[0]==='snapshot').length}));
else
console.log(JSON.stringify({suite,trial,frames:W.length,rendered:W.filter(x=>x.name).length,
  maxTris:Math.max(0,...L.map(x=>x.ledger.submittedTriangles??0)),allLeaves:L[0]?.ledger?.allLeaves}));
