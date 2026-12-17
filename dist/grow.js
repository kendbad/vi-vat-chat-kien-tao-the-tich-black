import {studioForm as form} from './studio-form.js';
import {bakeCrown} from './crown-surface.js';

self.onmessage=({data:{id,seed,age,key}})=>{
  try{
    const o=form(id,seed,age),buffers=[o.data.buffer,o.indices.buffer,o.lines.buffer];
    if(o.crown){
      const started=performance.now();
      o.crownMesh=bakeCrown(o.crown);
      o.info.crownBakeMs=performance.now()-started;
      delete o.crown;
      buffers.push(o.crownMesh.vertices.buffer,o.crownMesh.indices.buffer);
    }
    if(o.lumen)buffers.push(o.lumen.scatter.buffer,o.lumen.live.buffer);
    if(o.water)buffers.push(o.water.data.buffer,o.water.indices.buffer);
    self.postMessage({...o,key},buffers);
  }catch(e){self.postMessage({error:e.stack??''+e,key})}
};
