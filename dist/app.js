import {renderer} from './render.js';
import {Camera} from './input.js';
import {closeEntry} from './close-sprig.js';
import {studioForm as form,studioSpecimens as specimens} from './studio-form.js';
import {REVISION} from './revision.js';
import {wetness,waterView,PRESET_NAMES} from './suoi-ngan-v2-water.js';
import {LUMEN,lumenView,LUMEN_KEYS,LUMEN_PRESETS} from './lumen-growth.js';
import {habitatPreferences,isHabitatView} from './habitat-state.js';
const $=id=>document.getElementById(id),canvas=$('field'),pointer=matchMedia('(pointer:coarse)').matches;
let gpu,cam,worker,id=0,seed=2609,stage=1,active=0,geo,start=0,tick=0,first=null,measureStart=0,frames=[],wantFirst=false,preset=0;
let storage,lumenOpen=true,lifeId=2;
const inLife=i=>i===2||i===LUMEN;
try{storage=window.sessionStorage}catch{}
const roomState=habitatPreferences(storage,[]);
let ordinarySeed=2609;
const rememberRoom=()=>roomState.remember(id,{seed,stage,preset});
function restoreRoom(i){const s=roomState.load(i),n=i===7?PRESET_NAMES.length:1;seed=s.seed;stage=s.stage;preset=s.preset>=n?0:s.preset;}
function openSample(i){
  if(id===i){reset();return}
  rememberRoom();
  if(isHabitatView(i)){if(!isHabitatView(id))ordinarySeed=seed;restoreRoom(i);choose(i,true);return}
  if(isHabitatView(id))seed=ordinarySeed;stage=1;choose(i);
}
function error(reason){$('loading').hidden=true;$('error').hidden=false;$('error').textContent=reason?.message??String(reason)}
window.addEventListener('error',e=>error(e.error||e.message));
window.addEventListener('unhandledrejection',e=>error(e.reason));
const marks=[
 'M16 29v-8l-4-6m4 7 4-6m-9 11 5-4 6 4M6 19c-4-1-4-7 1-8Q6 6 12 6Q16 0 20 6Q27 5 26 12Q33 19 24 20H8',
 'M16 28Q7 25 4 12Q14 15 16 28Q17 17 28 11Q26 24 16 28M13 17Q10 11 16 3Q22 12 19 17M16 4v16',
 'M5 26c4-6 6-7 12-10 6-4 9-10 9-13-6 1-14 2-17 7-3 5-2 7-4 16m13-10c1 3 5 4 11 4-2-5-5-7-9-6m-9 7c4 1 7 3 7 7-5-1-8-3-9-6m-2 3-4 3m13-17q2-2 4-2m-6 6 4-2',
 'M3 25 8 12 16 5 23 8 29 23 20 27 3 25ZM9 13l8 2 6-7M17 15l3 11M6 20l8 1',
 'M14 26 9 9 14 2 20 9 17 27 14 26ZM9 9h10M14 3l1 6 1 17M12 24 4 19 3 12 9 15M18 24l4-9 6-3-1 8-9 6',
 'M3 27 8 18 10 6 18 3 22 10 25 9 29 26ZM8 19l6-4 4-12M14 15l-2 11M18 26l4-16M5 23l7-2',
 'M3 24q12-9 26 0M6 28q10-6 20 0M14 19Q12 11 4 10Q4 18 14 19ZM17 19Q17 8 26 5Q28 15 17 19ZM14 12Q11 9 14 4Q18 6 17 11',
 'M16 4Q11 12 10 16a6 6 0 1 0 12 0Q21 12 16 4ZM2 23q4-4 8 0M3 28q4-4 8 0t8 0 10 0M22 23q4-4 8 0'
];
function syncUI(){
  $('name').textContent=specimens[id][1];$('family').textContent=specimens[id][2];
  $('hint').textContent=pointer?'Kéo để xoay · Chụm hai ngón để tiến sát':'Kéo để xoay · Cuộn để tiến sát · Shift + kéo để di chuyển';
  $('desc').textContent=specimens[id][3];
  $('ageLabel').textContent=(id===7?'Mức dòng khảo sát':[3,5].includes(id)?'Độ phong hóa':id===4?'Mức kết tinh':'Mức phát triển')+' · '+Math.round(stage*100)+'%';
  $('age').value=stage*100;
  const inHabitat=isHabitatView(id),life=inLife(id);
  if(life)lifeId=id;
  [...$('samples').children].forEach(el=>{
    const sample=+el.dataset.specimen,group=sample===6;
    el.setAttribute('aria-pressed',group?inHabitat:sample===2?life:sample===id);
    if(sample===2)el.setAttribute('aria-expanded',life);
    if(group)el.setAttribute('aria-expanded',inHabitat);
  });
  $('lifeViews').hidden=!life;
  document.body.classList.toggle('life-active',life);
  document.body.classList.toggle('lumen-active',id===LUMEN);
  [...$('lifeViews').children].forEach(el=>el.setAttribute('aria-pressed',+el.dataset.specimen===id));
  $('lumenViews').hidden=id!==LUMEN||geo?.id!==LUMEN;
  [...$('lumenAngles').children].forEach((el,i)=>el.setAttribute('aria-pressed',i===preset));
  $('lumenSource').textContent=lumenOpen?'Ngắt mạch':'Mở mạch';
  $('lumenSource').setAttribute('aria-pressed',lumenOpen);
  $('habitatViews').hidden=!inHabitat;
  document.body.classList.toggle('habitat-active',inHabitat);
  [...$('habitatViews').children].forEach(el=>el.setAttribute('aria-pressed',+el.dataset.specimen===id));
  $('revision').textContent='Form Lab A · '+REVISION;
  $('waterViews').hidden=id!==7||geo?.id!==7;
  [...$('waterViews').children].forEach((el,i)=>el.setAttribute('aria-pressed',i===preset));
  $('info').hidden=cam.fly;$('fly').setAttribute('aria-pressed',cam.fly);
  $('move').hidden=$('look').hidden=!cam.fly;
}
function resize(){const d=Math.min(2,devicePixelRatio);canvas.width=Math.round(innerWidth*d);canvas.height=Math.round(innerHeight*d)}
function reset(){
  if(geo){
    cam.home(geo.lo,geo.hi,id);
    const close=closeEntry(location.search,id===geo.id?id:-1,geo.info.seed,geo.info.stage);
    if(close){cam.fov=close.fov;cam.pose(close.eye,close.at);}
    else if(id===LUMEN&&geo.id===LUMEN){
      const {eye,at}=lumenView(preset,innerWidth/innerHeight,geo);cam.pose(eye,at);
    }else if(id===7&&geo.id===7){
      const {eye,at}=waterView(geo.info.seed,geo.info.stage,preset);
      if(preset===0&&innerWidth/innerHeight<.88){
        const f=Math.min(1.62,Math.max(1.09,.945*innerHeight/innerWidth));
        for(let k=0;k<3;k++)eye[k]=at[k]+(eye[k]-at[k])*f;
      }
      cam.pose(eye,at);
    }
  }
  syncUI()
}
function useResult(f){
  if(f.key!==active)return;
  if(f.error){error(f.error);return}
  const t=performance.now();
  if(f.lumen)f.lumen.open=lumenOpen;
  gpu.upload(f);f.info.uploadSubmitMs=performance.now()-t;
  geo={id,lo:f.lo,hi:f.hi,info:f.info,triangles:gpu.closeLeafLedger?.submittedTriangles??(f.indices.length+(f.water?.indices.length??0))/3,
    vertices:f.data.length/12+(f.water?.data.length??0)/7+(gpu.closeLeafLedger?.leafVertices??0),
    bytes:(gpu.closeLeafLedger?.addedBufferBytes??0)+f.data.byteLength+f.indices.byteLength+f.lines.byteLength+(f.lumen?f.lumen.scatter.byteLength+f.lumen.live.byteLength:0)+(f.water?f.water.data.byteLength+f.water.indices.byteLength:0)};
  reset();mode();wantFirst=true;
}
function choose(i,keepPreset=false){
  if(id!==i&&!keepPreset)preset=0;id=i;rememberRoom();$('loading').hidden=false;$('error').hidden=true;start=performance.now();
  $('loading').lastElementChild.textContent='Đang sinh '+specimens[id][1].toLocaleLowerCase('vi')+'…';
  syncUI();
  const request={id,age:stage,seed,key:++active};
  if(worker)worker.terminate();
  const fallback=()=>setTimeout(()=>{if(request.key===active)useResult({...form(i,request.seed,request.age),key:request.key})},22);
  try{
    worker=new Worker(new URL('./grow.js',import.meta.url),{type:'module'});
    worker.onmessage=e=>{if(request.key!==active)return;worker.terminate();worker=null;useResult(e.data)};
    worker.onerror=e=>{e.preventDefault();if(request.key!==active)return;worker.terminate();worker=null;fallback()};
    worker.postMessage(request)
  }catch{fallback()}
}
function mode(){
  const i=+$('mode').value;
  $('slice').hidden=i!==3;$('legend').hidden=i===0;
  $('legend').textContent=(
    id===LUMEN?['','Bỏ vân gỗ, linh quang và ánh hắt để xem chạc và nếp bẹ.','Lam → ngọc → vàng: mật độ mô quy ước, không phải lượng linh khí.','Màu hổ phách đánh dấu mặt cắt của vỏ khép kín.','Đường dẫn từ rễ qua thân tới các bẹ ở đầu cành.'] :
    id===7?['','Ẩn mặt nước và vân vật liệu để xem lòng khe, bậc ghềnh và đá chìm.','Vàng cạn → ngọc → lam: độ sâu từ lòng khe tới mặt nước, tối đa khoảng 3 m.','Cắt ngang phần đặc; mặt nước ẩn trong chế độ này.','Vệt giữa lòng khe và mũi tên chỉ vận tốc tiết diện tương đối theo dòng hướng hạ lưu.']:
    ['','Không có vân, tông màu vật liệu, gió hay hiệu ứng không khí.','Lam → ngọc → vàng: mật độ quy ước theo lớp vật chất, không phải khối lượng riêng đo được.','Sắc hổ phách đánh dấu phần cắt qua thể tích kín. Hãy nhìn từ trên.','Đường dẫn tăng trưởng và các mạch lớp bên trong.'])[i];
  if(i===3)cam.pitch=Math.max(.44,cam.pitch);
  resetPerf()
}
function resetPerf(){frames=[];tick=0;measureStart=performance.now()}
function report(){
  const sorted=frames.slice().sort((a,b)=>a-b),p=n=>+(sorted[Math.max(0,Math.ceil(n*sorted.length)-1)]||0).toFixed(2),
    elapsed=frames.reduce((a,b)=>a+b,0),fps=elapsed?+(frames.length*1000/elapsed).toFixed(1):0;
  return {revision:REVISION,specimen:specimens[id][1],mode:$('mode').selectedOptions[0].text,view:cam.fly?'flight':'orbit',
    userAgent:navigator.userAgent,resolution:[canvas.width,canvas.height],dpr:devicePixelRatio,scale:canvas.width/innerWidth,
    msaa:gpu.samples,waterColorDepthPass:gpu.fluidBuffer&&[0,2].includes(+$('mode').value),waterPreset:id===7?PRESET_NAMES[preset]:null,shadowMap:gpu.shadowSize,firstDrawSubmittedMs:first,geometry:geo,
    ...(id===LUMEN?{lumen:{open:lumenOpen,preset:LUMEN_PRESETS[preset],flow:gpu.lumenLedger}}:{}),
    ...(gpu.closeLeafLedger?{closeLeaf:gpu.closeLeafLedger}:{}),
    measuredSeconds:+(elapsed/1e3).toFixed(2),frames:frames.length,fps,p50:p(.5),p95:p(.95),p99:p(.99),
    notes:'Active rAF intervals, not GPU time. No claim of hardware, temperature or Safari certification.'}
}
let lastUpdate=0;
function animate(t){
  const dt=tick?Math.max(0,t-tick):0;
  tick=t;
  if(geo&&!document.hidden){
    if(!wantFirst&&dt>0&&$('loading').hidden&&frames.length<240000)frames.push(dt);
    cam.advance(Math.min(.06,dt*.001));
    const eye=cam.eye,wetEye=geo.id===7?wetness(eye,geo.info.seed,geo.info.stage):0;
    gpu.frame({eye,wetEye,dir:cam.dir,fov:cam.fov,mode:+$('mode').value,time:t*.001,lumenOpen,cut:geo.lo[1]+(geo.hi[1]-geo.lo[1])*(+$('cut').value*.01)});
    if(wantFirst){
      first=+(performance.now()-start).toFixed(1);wantFirst=false;$('loading').hidden=true;resetPerf()
    }
    if($('loading').hidden&&!$('panel').hidden&&t-lastUpdate>850){
      lastUpdate=t;const p=report();
      $('metrics').textContent=[
        'Seed '+seed+' · '+p.resolution.join(' × '),
        p.geometry.triangles.toLocaleString('vi')+' tam giác · '+(geo.bytes/1048576).toFixed(1)+' MiB',
        ...(p.closeLeaf?['Lá tán '+p.closeLeaf.allLeaves.toLocaleString('vi')+' · Hình thái cố định',
          p.closeLeaf.leafTriangles.toLocaleString('vi')+' tam giác lá · 10/phiến']:[]),
        'Dựng hình đầu: '+first+' ms',
        p.measuredSeconds+' s · '+p.fps+' FPS',
        'P50 / P95 / P99 (ms)',
        p.p50+' / '+p.p95+' / '+p.p99,
        p.lumen?.flow?'Linh mạch '+p.lumen.flow.reserve.toFixed(2)+' · trong cây '+p.lumen.flow.moving.toFixed(2)+' · hồi lưu '+p.lumen.flow.retained.toFixed(2)+' (quy ước)':
        geo.info.hydraulics?'Q '+geo.info.hydraulics.upper.discharge.toFixed(2)+' m³/s · ghềnh '+geo.info.hydraulics.upper.speed.toFixed(2)+' / vũng '+geo.info.hydraulics.pool.speed.toFixed(2)+' m/s':''
      ].join('\n')
    }
  }else if(!geo)gpu.frame({time:t*.001});
  requestAnimationFrame(animate)
}
function init(){
  cam=new Camera(canvas,$('move'),$('look'));resize();gpu=renderer(canvas);
  specimens.forEach(([label,name],i)=>{
    if(i>=7)return;
    const el=document.createElement('button');
    el.type='button';el.dataset.specimen=i;
    el.setAttribute('aria-label',(i===2||i===6)?label:label+' · '+name);
    if(i===2)el.setAttribute('aria-controls','lifeViews');
    if(i===6)el.setAttribute('aria-controls','habitatViews');
    el.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+marks[i]+'"/></svg><span>' +label+'</span>';
    el.onclick=()=>{openSample(i===2?lifeId:i===6?(isHabitatView(id)?id:roomState.last()):i);el.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})};
    $('samples').append(el)
  });
  for(const i of [2,LUMEN]){
    const b=document.createElement('button');b.type='button';b.dataset.specimen=i;
    b.textContent=specimens[i][1];b.onclick=()=>openSample(i);$('lifeViews').append(b);
  }
  LUMEN_PRESETS.forEach((label,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.onclick=()=>{if(geo?.id!==LUMEN)return;preset=i;reset();mode();};
    $('lumenAngles').append(b);
  });
  $('lumenSource').onclick=()=>{if(id!==LUMEN)return;lumenOpen=!lumenOpen;syncUI();};
  for(const i of [6,7]){
    const b=document.createElement('button');b.type='button';b.dataset.specimen=i;
    b.textContent=i===6?'Mạch Xuân':specimens[i][1];b.onclick=()=>openSample(i);$('habitatViews').append(b);
  }
  PRESET_NAMES.forEach((label,i)=>{
    const b=document.createElement('button');b.textContent=label;
    b.onclick=()=>{if(geo?.id!==7)return;preset=i;rememberRoom();reset();mode();};
    $('waterViews').append(b);
  });
  window.addEventListener('resize',()=>{resize();if((id===7||id===LUMEN)&&preset===0&&!cam.fly)reset();resetPerf()});
  document.addEventListener('visibilitychange',()=>{tick=0});
  $('home').onclick=reset;
  $('fly').onclick=()=>{cam.switchFlight();syncUI();resetPerf()};
  function panel(show){$('panel').hidden=!show;$('inspect').setAttribute('aria-expanded',show)}
  $('inspect').onclick=()=>panel($('panel').hidden);
  $('close').onclick=()=>panel(false);
  $('mode').onchange=mode;
  $('age').onchange=()=>{stage=+$('age').value/100;choose(id)};
  $('change').onclick=()=>{seed=(seed+137)%99991;choose(id)};
  $('restore').onclick=()=>{seed=2609;stage=1;if(id===LUMEN)lumenOpen=true;choose(id)};
  $('measure').onclick=resetPerf;
  $('save').onclick=()=>{
    if(!geo||!$('loading').hidden)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'})),a=document.createElement('a');
    a.href=url;a.download='form-lab-'+REVISION+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
  };
  window.addEventListener('keydown',e=>{
    if(e.repeat||/select|input/i.test(e.target.tagName))return;
    if(e.code==='KeyF')$('fly').click();if(e.code==='KeyR')reset();if(e.code==='Escape')panel(false)
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();error('Mất kết nối đồ họa, đang khôi phục…')});
  canvas.addEventListener('webglcontextrestored',()=>{gpu=renderer(canvas);choose(id)});
  const q=new URLSearchParams(location.search);
  const water=q.get('mau')==='nuoc';
  if(q.get('mau')==='thu-moc'){
    preset=Math.max(0,LUMEN_KEYS.indexOf(q.get('goc')));
    lumenOpen=q.get('nguon')!=='dong';
    choose(LUMEN,true);$('samples').children[2].scrollIntoView({inline:'center',block:'nearest'});
  }else if(water){
    restoreRoom(7);
    if(q.has('goc'))preset=Math.max(0,['toan','luot','lan','ghenh'].indexOf(q.get('goc')));
    choose(7,true);$('samples').children[6].scrollIntoView({inline:'center',block:'nearest'});
  }else choose(0);
  requestAnimationFrame(animate)
}
try{init()}catch(e){error(e)}
