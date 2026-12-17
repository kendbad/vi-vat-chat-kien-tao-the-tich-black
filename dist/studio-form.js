// Only the active form browser uses this route. Later water studies remain
// in form.js for source archival and regression, never as selectable scenes.
import {Mesh,rng,clamp} from './core.js';
import {form,specimens} from './form.js';
import {LUMEN,lumenForm} from './lumen-growth.js';
import {creek} from './suoi-ngan-v2-water.js';

export const SUOI_NGAN_V2='91d4fff5ba3feedb179d362581be9d98a7ff1963';
export const studioSpecimens=[...specimens.slice(0,7),[
 'Nước','Suối Ngân','Lòng khe sống',
 'Từ các bậc ghềnh qua bãi đá lộ dưới nước cạn, dòng nước mở vào vũng Lam Uyên. Đổi góc để thấy cả đường bờ, mặt nước và đáy.'
]];
// Retired model IDs 2 and 8 are unused, including in legacy URLs.
export const studioMainSamples=[0,1,LUMEN,3,4,5,6];
studioSpecimens[LUMEN]=[
 'Sinh cơ','Thụ Mộc Phát Quang','Sinh cơ huyền ảo · Linh khí',
 'Linh khí đi từ rễ, theo thớ gỗ qua từng chạc rồi tới những bẹ hổ phách. Ngắt mạch để thấy ánh sáng rút dần từ gốc lên ngọn.'
];
export function studioForm(id,seed=2609,stage=1){
 if(id===LUMEN)return lumenForm(seed,stage);
 if(id!==7)return form(id,seed,stage);
 const start=performance.now(),r=rng(seed),m=new Mesh();
 stage=clamp(stage,.2,1);
 const water=creek(m,r,seed,stage);
 const f=m.finish();
 f.info={...f.info,seed,stage,genMs:performance.now()-start,originalSuoi:SUOI_NGAN_V2};
 f.water=water;
 return f;
}
