// Pure command/coordinate tests. No browser or physical touch is implied.
import {Camera} from '../dist/input.js';
import {len,sub} from '../dist/core.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
const root=new URL('../dist/',import.meta.url);
const html=fs.readFileSync(new URL('index.html',root),'utf8');
const app=fs.readFileSync(new URL('app.js',root),'utf8');
for(const [_,id] of app.matchAll(/\$\('([^']+)'\)/g)){
  assert.ok(html.includes('id="'+id+'"'),'missing control: '+id);
}
let files=new Set();
function visit(name){
  if(files.has(name))return;
  files.add(name);
  const text=fs.readFileSync(new URL(name,root),'utf8');
  for(const [,path] of text.matchAll(/['"](\.\/[^'"]+\.(?:js|css))['"]/g))visit(path)
}
visit('index.html');
assert.equal(files.size,41);
for(const file of ['growth','shell','flow','paint'])assert.ok(files.has('./lumen-'+file+'.js'));
assert.ok(files.has('./crown-surface.js'),'one static leaf baker is reachable from the app');
assert.ok(files.has('./crown-continuity.js')&&files.has('./crown-gpu.js'),'whole-crown gate modules are reachable from the user entry');
assert.ok(app.includes("new Camera(canvas,$('move'),$('look'))")&&app.includes('gpu=renderer(canvas)'),'default UI must activate the crown renderer without a diagnostic flag');
for(const sceneFile of ['yen-tuc.js','yen-tuc-gpu.js']){
  assert.ok(!files.has('./'+sceneFile)&&!fs.existsSync(new URL(sceneFile,root)),'archived scenery must not ship: '+sceneFile);
}
assert.ok(files.has("./understory.js"));
assert.ok(files.has('./headwater.js'));
assert.ok(files.has('./landscape.js'),'missing archived terrain room source');
assert.ok(files.has('./studio-form.js'),'missing active gallery routing');
assert.ok(files.has('./suoi-ngan-v2-water.js')&&files.has('./suoi-ngan-v2-shaders.js'),'missing archived V2 water path');
assert.ok(files.has('./habitat-state.js'),'missing independent habitat navigation state');
assert.ok(files.has('./headwater-herbs.js'),'missing rooted Bích Tâm adaptation');
assert.ok(files.has('./headwater-course.js'),'missing shared rocky shore and current field');
assert.ok(files.has('./lam-nang.js'),'missing the shared submerged module for archived upstream tests');
assert.ok(files.has('./riparian-life.js'),'missing attached habitat module');
assert.ok(files.has('./riparian.js'),'missing creek bank geometry module');
assert.ok(files.has('./botany.js'),'missing shared blade geometry module');
console.log('Static graph:',files.size,'files; required control bindings present');
for(const view of [[430,932],[932,430],[1280,800]]){
 [globalThis.innerWidth,globalThis.innerHeight]=view;
 const c=Object.create(Camera.prototype);
 c.keys={};c.sticks=[[0,0],[0,0]];
 c.home([-7,-2,-6],[7,12,6],0);
 const start=c.eye;
 c.switchFlight();assert.deepEqual(c.eye,start);
 const step=n=>{while(n-->0)c.advance(1/60)};
 step(60);
 assert.equal(len(sub(start,c.eye)),0);
 c.sticks[0]=[0,.16];step(60);const slow=len(c.vel);
 c.sticks[0]=[0,1];step(1);const pull=len(c.vel);step(60);
 assert.ok(slow>0&&slow<pull&&pull<len(c.vel)/5);
 c.sticks[0]=[0,0];step(150);
 assert.ok(len(c.vel)<1e-4);
 c.sticks[1]=[.65,.7];step(30);
 assert.ok(c.yaw<0&&c.pitch<0);
 const before=c.eye;c.switchFlight();assert.ok(len(sub(before,c.eye))<1e-8);
 c.zoom(.5);assert.equal(c.dist>0,true);
 console.log(view,'zero input, smooth takeoff/braking, steering, camera parity: PASS');
}
