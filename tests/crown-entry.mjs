// Exercise the real index.html -> app.js -> grow.js worker -> renderer chain.
// Only the element host, event dispatch and WebGL command sink are adapters.
// A GLES replay is a geometry/shader check, not browser layout or phone FPS.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Worker as Thread} from 'node:worker_threads';

export async function bootEntry(g,calls,source,session={}){
 const releaseKey='vmm-terrain-room-habitat';
 const html=readFileSync(new URL('index.html',source),'utf8');
 const main=html.match(/<script src="([^"]+)" type="module"><\/script>/)[1];
 const elements=new Map(),store=new Map(),jobs=[],downloads=[];
 let nextFrame,ready;
 if(session.last)store.set(releaseKey,JSON.stringify(session));
 class Element{
  constructor(){this.hidden=false;this.children=[];this.value='0';this.attrs={};this.dataset={}}
  setAttribute(k,v){this.attrs[k]=String(v)}
  get lastElementChild(){return this.children.at(-1)}
  append(el){this.children.push(el)}
  getContext(type){assert.equal(type,'webgl2');return g}
  click(){if(this.download)downloads.push(this.href);else this.onclick()}
  setPointerCapture(){}
  scrollIntoView(){}
  addEventListener(){}
 }
 for(const [,tag,id] of html.matchAll(/(<[^>]*?\sid="([^"]+)"[^>]*>)/g)){
  const el=new Element();el.hidden=tag.includes('hidden');elements.set(id,el);
 }
 const $=k=>{assert.ok(elements.has(k),k);return elements.get(k)};
 $('loading').append(new Element());$('mode').selectedOptions=[{text:'Hình thái'}];
 const addEventListener=()=>{};
 class Bridge{
  constructor(url){
   assert.equal(url.href,new URL('grow.js',source).href);
   const bridge="import {parentPort} from 'node:worker_threads';"+
     "globalThis.self={postMessage:(msg,b)=>parentPort.postMessage(msg,b)};"+
     "await import("+JSON.stringify(url.href)+");"+
     "parentPort.on('message',data=>self.onmessage({data}));";
   this.w=new Thread(new URL('data:text/javascript,'+encodeURIComponent(bridge)));
  }
  postMessage(msg){
   jobs.push(msg.id);
   ready=new Promise((resolve,reject)=>{
    this.w.once('error',reject);
    this.w.once('message',data=>{
      try{this.onmessage({data});resolve()}catch(e){reject(e)}
    });
   });
   this.w.postMessage(msg);
  }
  terminate(){this.w.terminate()}
 }
 Object.assign(globalThis,{
  Worker:Bridge,matchMedia:()=>({matches:innerWidth<=500}),
  requestAnimationFrame:f=>{nextFrame=f},
  window:{addEventListener,sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}},
  document:{addEventListener,getElementById:$,createElement:()=>new Element(),body:{classList:{toggle(){}}}}
 });
 await import(new URL(main,source));await ready;
 const frame=(t,name)=>{
  if(!name)calls.push(['warm',[1],null]);
  nextFrame(t);assert.ok($('error').hidden,$('error').textContent);
  assert.ok($('loading').hidden);
  if(name)calls.push(['snapshot',[name],null]);else calls.push(['warm',[0],null]);
 };
 return {$,jobs,store,releaseKey,downloads,frame,wait:()=>ready};
}

export async function checkEntry(g,calls){
 const {$,jobs,downloads,frame,wait}=await bootEntry(g,calls,new URL('../dist/',import.meta.url));
 let t=1000;
 const c=$('field'),tick=name=>frame(t+=100,name),capture=async()=>{
   $('save').click();const data=await (await fetch(downloads.at(-1))).json();
   assert.equal(data.specimen,'Hoàng diệp');assert.equal(data.geometry.info.crownCount,data.closeLeaf.allLeaves);
   assert.equal(data.geometry.triangles,data.closeLeaf.submittedTriangles);
   assert.equal(data.closeLeaf.frameUploadBytes,0);
   return data;
 };
 assert.equal($('name').textContent,'Hoàng diệp');
 $('cut').value='56';tick('open');const first=await capture();
 assert.equal(first.closeLeaf.allLeaves,33222);assert.equal(first.view,'orbit');
 $('inspect').click();assert.ok(!$('panel').hidden);$('measure').click();
 tick('measure');assert.ok($('metrics').textContent.includes('Lá tán'));
 $('close').click();assert.ok($('panel').hidden);
 const ptr=(id,x,y=390)=>({pointerId:id,clientX:x,clientY:y});
 c.onpointerdown(ptr(1,189));c.onpointerdown(ptr(2,241));
 for(let i=1;i<=7;i++){
   c.onpointermove(ptr(1,189-i*19));c.onpointermove(ptr(2,241+i*19));
   if(i===3||i===7)tick('pinch-'+i);
 }
 c.onpointerup(ptr(2,374));c.onpointermove(ptr(1,127,347));c.onpointerup(ptr(1,127));
 tick('orbit');c.onwheel({deltaY:120,preventDefault(){}});tick('wheel');
 $('fly').click();tick('flight');assert.equal((await capture()).view,'flight');
 $('home').click();tick('home');
 for(const id of [1,2,3,4,0]){
  $('mode').value=String(id);$('mode').onchange();tick('mode-'+id);
 }
 $('change').click();await wait();tick('seed');
 assert.equal((await capture()).geometry.info.seed,2746);
 $('age').value='60';$('age').onchange();await wait();tick('growth');
 assert.equal((await capture()).geometry.info.stage,.6);
 $('restore').click();await wait();tick('restore');const restored=await capture();
 assert.deepEqual(restored.closeLeaf,first.closeLeaf);
 assert.deepEqual(jobs,[0,0,0,0]);
 console.log('Entry: true worker transfer, Hoàng Diệp, pinch, orbit, wheel, flight, modes, metrics, seed, growth, restore, JSON: PASS (host adapter, not a browser).');
}

// Real HTML entry and real Worker for known bookmarks, including deleted
// aliases. The comparison leg runs the exact V18 release without that URL.
export async function checkHabitatEntry(g,calls,source,{baseline=false,directWater=false}={}){
 const session={last:baseline?6:8,views:{
  6:{seed:925,stage:.45,preset:0},7:{seed:127,stage:.65,preset:2},
  ...(!baseline?{8:{seed:404,stage:.2,preset:3,yenOpen:false}}:{})
 }};
 const {$,jobs,store,releaseKey,frame,wait,downloads}=await bootEntry(g,calls,new URL(source),session);
 const report=async()=>{
  $('save').click();const data=await (await fetch(downloads.at(-1))).json();
  if(!baseline){
   assert.ok(!Object.hasOwn(data,'yenPreset'));
   assert.ok(!Object.hasOwn(data,'yenFlow'));
  }
  return data;
 };
 if(directWater){
  assert.equal($('name').textContent,'Suối Ngân');
  assert.equal($('waterViews').children[3].attrs['aria-pressed'],'true');
  frame(1000,'direct-water');
  const data=await report();
  assert.equal(data.geometry.info.seed,127);assert.equal(data.geometry.info.stage,.65);
  assert.equal(data.waterColorDepthPass,true);assert.deepEqual(jobs,[7]);
  console.log('Direct Suối Ngân bookmark and real worker/GLES command stream: PASS.');
  return;
 }
 assert.equal($('name').textContent,'Hoàng diệp');
 assert.equal($('samples').children.length,7);
 assert.equal($('habitatViews').hidden,true);
 frame(1000,'old-link-first-draw');
 const tree=await report();
 assert.equal(tree.geometry.info.seed,2609);assert.equal(tree.closeLeaf.allLeaves,33222);
 $('samples').children[6].click();await wait();
 assert.equal($('name').textContent,'Mạch xuân');assert.equal($('habitatViews').hidden,false);
 const names=['Mạch Xuân','Suối Ngân'];
 if(baseline&&readFileSync(new URL('index.html',source),'utf8').includes('id="yenViews"'))names.push('Yên Tức');
 assert.deepEqual($('habitatViews').children.map(b=>b.textContent),names);
 frame(1050,'habitat-first-draw');
 const spring=await report();
 assert.equal(spring.geometry.info.seed,925);assert.equal(spring.geometry.info.stage,.45);
 const migrated=JSON.parse(store.get(releaseKey));
 assert.equal(migrated.last,6);assert.deepEqual(Object.keys(migrated.views),['6','7']);
 $('habitatViews').children[1].click();await wait();
 assert.equal($('name').textContent,'Suối Ngân');assert.equal($('waterViews').hidden,false);
 assert.equal($('waterViews').children[2].attrs['aria-pressed'],'true');
 frame(1100,'water-first-draw');
 const water=await report();
 assert.equal(water.geometry.info.seed,127);assert.equal(water.geometry.info.stage,.65);
 assert.equal(water.waterColorDepthPass,true);
 $('waterViews').children[0].click();frame(1150,'water-whole-view');
 $('samples').children[0].click();await wait();frame(1200,'return-to-tree');
 assert.deepEqual(jobs,[0,6,7,0]);assert.equal((await report()).closeLeaf.allLeaves,33222);
 console.log('Old link, Cổ thụ → Mạch Xuân → Suối Ngân → Cổ thụ, seeds/camera/settings/three real meshes: PASS.');
}
