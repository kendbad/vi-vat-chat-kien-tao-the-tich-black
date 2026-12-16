// Only the active form browser uses this route. Later water studies remain
// in form.js for source archival and regression, never as selectable scenes.
import {Mesh,rng,clamp} from './core.js';
import {form,specimens} from './form.js';
import {creek} from './suoi-ngan-v2-water.js';
import {yenForm} from './yen-tuc.js';

export const SUOI_NGAN_V2='91d4fff5ba3feedb179d362581be9d98a7ff1963';
export const studioSpecimens=[...specimens.slice(0,7),[
 'Nước','Suối Ngân','Lòng khe sống',
 'Từ các bậc ghềnh qua bãi đá lộ dưới nước cạn, dòng nước mở vào vũng Lam Uyên. Đổi góc để thấy cả đường bờ, mặt nước và đáy.'
],[
 'Yên Tức','Yên Tức','Linh khí vượt yên núi',
 'Khối linh khí thắt lại giữa hai vai đá, mở thành nếp cuộn bên khuất gió. Ngắt nguồn rồi quan sát: phía trước hụt trước, phần khí đã đi qua vẫn tiếp tục chuyển động.'
]];
export function studioForm(id,seed=2609,stage=1){
 if(id===8)return yenForm(seed,stage);
 if(id!==7)return form(id,seed,stage);
 const start=performance.now(),r=rng(seed),m=new Mesh();
 stage=clamp(stage,.2,1);
 const water=creek(m,r,seed,stage);
 const f=m.finish();
 f.info={...f.info,seed,stage,genMs:performance.now()-start,originalSuoi:SUOI_NGAN_V2};
 f.water=water;
 return f;
}
