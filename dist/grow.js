import {studioForm as form} from './studio-form.js';
self.onmessage=({data:{id,seed,age,key}})=>{
  try{const o=form(id,seed,age),buffers=[o.data.buffer,o.indices.buffer,o.lines.buffer];if(o.water)buffers.push(o.water.data.buffer,o.water.indices.buffer);self.postMessage({...o,key},buffers)}
  catch(e){self.postMessage({error:e.stack??''+e,key})}
}
