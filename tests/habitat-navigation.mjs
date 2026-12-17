// Logical browser-free wiring tests; no CSS layout, touch or iPhone claim.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {habitatPreferences} from '../dist/habitat-state.js';
import {waterView,PRESET_NAMES} from '../dist/suoi-ngan-v2-water.js';
import {studioForm,studioSpecimens} from '../dist/studio-form.js';

const dist=new URL('../dist/',import.meta.url);
let app=readFileSync(new URL('app.js',dist),'utf8')
 .replace(/import {renderer}[^\n]+\n/,'')
 .replace(/import {Camera}[^\n]+\n/,'')
 .replace(/from '(\.\/[^']+)'/g,(_m,p)=>"from '"+new URL(p,dist).href+"'")
 .replace("new URL('./grow.js',import.meta.url)","new URL('test://grow')")
 .replaceAll('new Camera','new globalThis.MockCamera')
 .replace('gpu=renderer(canvas)','gpu=globalThis.mockRenderer(canvas)')
 .replace('gpu=renderer(canvas);','gpu=globalThis.mockRenderer(canvas);');
const initial=readFileSync(new URL('index.html',dist),'utf8');
assert.ok(initial.includes('id="habitatViews"'));
assert.doesNotMatch(initial, /terrainField|terrainSeed|Khe Vòng|Bãi Tích|yenViews|yenControls|yenSource|Yên Tức|lifeViews|Lam Nang/);
const css=readFileSync(new URL('style.css',dist),'utf8');
assert.match(css,/#habitatViews button\{[^}]+min-height:44px/);
assert.match(css,/#habitatViews\[hidden\]\{display:none\}/);

class Element {
 constructor(){this.children=[];this.dataset={};this.hidden=false;this.attrs={};this.value='0'};
 setAttribute(key,value){this.attrs[key]=String(value)}
 append(el){this.children.push(el)}
 get lastElementChild(){return this.children.at(-1)}
 addEventListener(){}
 scrollIntoView(){}
}
function storage(){
 const map=new Map();
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
}
const prefs=habitatPreferences(storage(),[417,862]);
assert.equal(prefs.last(),6);
assert.deepEqual(prefs.load(7),{seed:2609,stage:1,preset:0,layout:417});
prefs.remember(6,{seed:52,stage:.45,preset:0,layout:417});
prefs.remember(7,{seed:83,stage:.65,preset:3,layout:862});
assert.deepEqual(prefs.load(6),{seed:52,stage:.45,preset:0,layout:417});
assert.deepEqual(prefs.load(7),{seed:83,stage:.65,preset:3,layout:862});
assert.equal(prefs.last(),7);

let count=0;
async function fixture(width,height,search,session){
 const e=new Map(),requested=[],poses=[],draws=[];let queuedFrame;
 const element=id=>{if(!e.has(id))e.set(id,new Element());return e.get(id)};
 for(const [,tag,id] of initial.matchAll(/(<[^>]*?\sid="([^"]+)"[^>]*>)/g))element(id).hidden=tag.includes("hidden");
 element('loading').append(new Element());
 let currentClass=false;
 Object.assign(globalThis,{document:{getElementById:element,createElement:()=>new Element(),addEventListener(){},body:{classList:{toggle(k,v){if(k==='habitat-active')currentClass=v}}}},
    window:{addEventListener(){},sessionStorage:session},location:{search},devicePixelRatio:1,
    innerWidth:width,innerHeight:height,matchMedia:()=>({matches:width<500}),requestAnimationFrame:fn=>{queuedFrame=fn},
    MockCamera:class {
      constructor(){this.fly=false;this.pitch=.56}
      advance(){}
      home(){}
      pose(eye,at){poses.push({eye:[...eye],at:[...at]})}
    },
    mockRenderer:()=>({upload(){},frame(args){draws.push(args)},samples:0}),Worker:class {
       postMessage(req){requested.push(req);queueMicrotask(()=>{
         this.onmessage({data:{key:req.key,data:new Float32Array(12),indices:new Uint32Array(3),lines:new Float32Array(0),
            lo:[-5,-2,-6],hi:[6,4,6],info:{seed:req.seed,stage:req.age,axisFocus:{R:1,H:1,crown:[-4,5,2]}}}});
       })}
       terminate(){}
    }
 });
 await import('data:text/javascript;base64,'+Buffer.from(app+'\n// case '+(++count)).toString('base64'));
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 await flush();
 return {e:element,requested,poses,draws,render:t=>queuedFrame(t),flush,currentClass:()=>currentClass};
}
const shared=storage(),portrait=await fixture(430,932,'?mau=nuoc&dia-the=862&goc=lan',shared);
let {e,requested,poses,flush,currentClass}=portrait;
assert.equal(requested.at(-1).id,7);
assert.equal(Object.hasOwn(requested.at(-1),'layout'),false);
assert.equal(e('samples').children.length,7);
assert.equal(e('samples').children[6].attrs['aria-controls'],'habitatViews');
assert.equal(e('samples').children[6].attrs['aria-expanded'],'true');
assert.deepEqual(e('habitatViews').children.map(x=>x.textContent),['Mạch Xuân','Suối Ngân']);
assert.equal(e('habitatViews').children[1].attrs['aria-pressed'],'true');
assert.equal(e('habitatViews').hidden,false);assert.equal(currentClass(),true);
assert.deepEqual(poses.at(-1),waterView(2609,1,2));
assert.deepEqual(e('waterViews').children.map(x=>x.textContent),PRESET_NAMES);

e('age').value='55';e('age').onchange();await flush();
e('change').onclick();await flush();
assert.equal(requested.at(-1).seed,2746);
e('habitatViews').children[0].onclick();await flush();
assert.equal(requested.at(-1).id,6);
assert.equal(Object.hasOwn(requested.at(-1),'layout'),false);
assert.equal(requested.at(-1).seed,2609);
e('age').value='45';e('age').onchange();await flush();
e('change').onclick();await flush();
e('change').onclick();await flush();
e('habitatViews').children[1].onclick();await flush();
assert.equal(requested.at(-1).seed,2746);
assert.equal(Object.hasOwn(requested.at(-1),'layout'),false);
assert.equal(requested.at(-1).age,.55);
assert.deepEqual(poses.at(-1),waterView(2746,.55,2));
e('habitatViews').children[0].onclick();await flush();
assert.equal(requested.at(-1).seed,2883);
assert.equal(requested.at(-1).age,.45);
e('samples').children[1].onclick();await flush();
assert.equal(e('habitatViews').hidden,true);

const desktop=await fixture(1280,800,'',shared);
e=desktop.e;requested=desktop.requested;flush=desktop.flush;
e('samples').children[6].onclick();await flush();
assert.equal(requested.at(-1).id,6);
assert.equal(requested.at(-1).seed,2883);
assert.equal(requested.at(-1).age,.45);
e('habitatViews').children[1].onclick();await flush();
assert.equal(requested.at(-1).id,7);
assert.equal(Object.hasOwn(requested.at(-1),'layout'),false);
assert.equal(requested.at(-1).seed,2746);
assert.equal(requested.at(-1).age,.55);
e('restore').onclick();await flush();
assert.equal(requested.at(-1).seed,2609);
assert.equal(requested.at(-1).age,1);
const oldFirst=await fixture(1280,800,'?mau=nuoc&dia-the=417&goc=thuong',storage());
assert.equal(oldFirst.requested.at(-1).id,7);
assert.equal(Object.hasOwn(oldFirst.requested.at(-1),'layout'),false);
assert.deepEqual(oldFirst.poses.at(-1),waterView(2609,1,0));
assert.deepEqual(oldFirst.e('waterViews').children.map(x=>x.textContent),PRESET_NAMES);
console.log('Sinh cảnh wiring 430×932 and 1280×800: V2 four views; old 417/862 URLs ignore rejected layout; Mạch Xuân separate; original reset PASS (browser-free).');


// Old bookmarks and room state predate this version. Neither the deprecated
// query nor a legacy id 8 in sessionStorage may expose a half-loaded room.
const storageKey='vmm-terrain-room-habitat';
const legacyState={last:8,views:{
  6:{seed:925,stage:.45,preset:0},
  7:{seed:127,stage:.65,preset:2},
  8:{seed:404,stage:.2,preset:3,yenOpen:false}
}};
assert.equal(studioSpecimens.filter(Boolean).length,8);
assert.equal(studioSpecimens[8],undefined);
assert.throws(()=>studioForm(8),RangeError);
for(const [w,h] of [[320,780],[430,932],[932,430],[1280,800]]){
 for(const oldName of ['yen-tuc','linh-khi']){
  const session=storage();session.setItem(storageKey,JSON.stringify(legacyState));
  const y=await fixture(w,h,'?mau='+oldName+'&goc=cuon&nguon=dong',session);
  assert.equal(y.e('name').textContent,'Hoàng diệp');
  assert.equal(y.requested.length,1);
  assert.equal(y.requested[0].id,0);
  assert.equal(y.requested[0].seed,2609);
  assert.ok(y.e('habitatViews').hidden&&y.e('waterViews').hidden&&y.e('error').hidden);
  y.render(1000);assert.equal(y.draws.length,1);
  assert.ok(!Object.hasOwn(y.draws[0],'yenOpen'));
  assert.ok(y.e('loading').hidden,'old deep link must open a completed ordinary view');
  y.e('samples').children[6].onclick();await y.flush();
  assert.deepEqual(y.e('habitatViews').children.map(b=>b.textContent),['Mạch Xuân','Suối Ngân']);
  assert.equal(y.requested.at(-1).id,6);
  assert.equal(y.requested.at(-1).seed,925);
  assert.equal(y.requested.at(-1).age,.45);
  const migr=JSON.parse(session.getItem(storageKey));
  assert.equal(migr.last,6);
  assert.deepEqual(Object.keys(migr.views),['6','7']);
  assert.equal(migr.views[7].seed,127);
  y.e('habitatViews').children[1].onclick();await y.flush();
  assert.equal(y.requested.at(-1).id,7);
  assert.equal(y.requested.at(-1).seed,127);
  assert.equal(y.requested.at(-1).age,.65);
  assert.deepEqual(y.poses.at(-1),waterView(127,.65,2));
 }
}
console.log('Retired links fall back to Cổ thụ; legacy room selection safely opens Mạch Xuân; supported room settings remain (8 route/viewport combinations).');

const closeSearch=await fixture(430,932,'?la-gan=1&goc=canh',storage());
assert.equal(closeSearch.requested.at(-1).id,0);
assert.deepEqual(closeSearch.poses.at(-1),{eye:[-2.81776,6.05084,-1.37046],at:[-2.91238,5.75893,-1.80536]});
const standardClose=await fixture(430,932,'?goc=canh',storage());
assert.equal(standardClose.requested.at(-1).id,0);
assert.equal(standardClose.poses.length,0);
console.log('Private close-review link selects the same crown and its actual twig pose; ordinary entrance unchanged PASS.');

for(const [width,height] of [[320,700],[430,932],[932,430],[1280,800]]){
  const f=await fixture(width,height,'',storage()),e=f.e;
  const main=e('samples').children;
  assert.equal(main.length,7);
  assert.deepEqual(main.map(b=>+b.dataset.specimen),[0,1,9,3,4,5,6]);
  assert.equal(f.requested.at(-1).id,0);
  main[2].onclick();await f.flush();
  assert.equal(f.requested.at(-1).id,9);
  assert.equal(main[2].attrs['aria-controls'],undefined);
  assert.equal(main[2].attrs['aria-pressed'],'true');
  assert.equal(e('name').textContent,'Thụ Mộc Phát Quang');
  assert.equal(e('lumenViews').hidden,false);
  assert.equal(e('waterViews').hidden,true);
  assert.equal(e('habitatViews').hidden,true);
  const meshes=f.requested.length,angles=e('lumenAngles').children;
  assert.equal(angles.length,4);
  for(let i=0;i<4;i++){
    angles[i].onclick();
    assert.equal(angles[i].attrs['aria-pressed'],'true');
    assert.equal(f.requested.length,meshes);
  }
  f.render(5);assert.equal(f.draws.at(-1).lumenOpen,true);
  const poses=f.poses.length;
  e('lumenSource').onclick();f.render(10);
  assert.equal(e('lumenSource').textContent,'Mở mạch');
  assert.equal(f.poses.length,poses);assert.equal(f.requested.length,meshes);
  assert.equal(f.draws.at(-1).lumenOpen,false);
  for(let mode=0;mode<5;mode++){
    e('mode').value=String(mode);e('mode').onchange();f.render(12+mode);
    assert.equal(f.draws.at(-1).mode,mode);
    assert.equal(f.requested.length,meshes);
  }
  e('change').onclick();await f.flush();
  assert.equal(f.requested.at(-1).seed,2746);
  e('age').value='45';e('age').onchange();await f.flush();
  assert.equal(f.requested.at(-1).age,.45);
  e('restore').onclick();await f.flush();f.render(30);
  assert.equal(f.requested.at(-1).age,1);
  assert.equal(f.requested.at(-1).seed,2609);
  assert.equal(f.draws.at(-1).lumenOpen,true);
  main[6].onclick();await f.flush();
  assert.equal(e('lumenViews').hidden,true);
  main[2].onclick();await f.flush();
  assert.equal(f.requested.at(-1).id,9);
  const direct=await fixture(width,height,'?mau=thu-moc&goc=duoi&nguon=dong',storage());
  direct.render(50);
  assert.equal(direct.requested.at(-1).id,9);
  assert.equal(direct.e('lumenAngles').children[2].attrs['aria-pressed'],'true');
  assert.equal(direct.draws.at(-1).lumenOpen,false);
  for(const alias of ['lam-nang','lamnang','Lam%20Nang','sinh-co','2']){
    const retired=await fixture(width,height,'?mau='+alias+'&goc=duoi&nguon=dong',storage());
    retired.render(50);
    assert.deepEqual(retired.requested.map(a=>a.id),[9],'retired model never enters the Worker');
    assert.equal(retired.e('name').textContent,'Thụ Mộc Phát Quang');
    assert.ok(retired.e('loading').hidden&&retired.e('error').hidden);
    assert.equal(retired.e('lumenAngles').children[0].attrs['aria-pressed'],'true');
    assert.equal(retired.draws.at(-1).lumenOpen,true);
  }
}
console.log('Sinh cơ → Thụ Mộc entry, four viewpoints, five modes, deep link, original seed and source without rebuild: PASS (browser-free).');
