import {finishCrown} from './crown-continuity.js';
import {Mesh,rng,clamp} from './core.js';
import {elder} from './tree.js';
import {substrate,colony,crystals} from './earth.js';
import {creek} from './water.js';
import {expandHeadwater} from './headwater.js';
import {makeLandscape} from './landscape.js';
import {elderOnCreek} from './riparian.js';
import {rosette,fern} from './organs.js';
import {lamNang} from './lam-nang.js';
export const specimens=[
 ['Cổ thụ','Hoàng diệp','Vân gỗ liên thông','Lõi gỗ, rễ và chạc mọc theo mạng dẫn. Trích một bề mặt chung từ trường khoảng cách, không ghép các đoạn ống.'],
 ['Linh thảo','Bích tâm','Sinh trưởng phiến','Lá mọng xếp xoắn ốc. Hai mặt mở quanh gân cong, liền mép qua tiết diện thay đổi.'],
 ['Sinh cơ','Lam Nang','Nang mềm đáy nước','Những thoi nang dẹt mọc liền từ một thân bò bám đá. Gân đỡ nổi thật và các khe thông mở qua mô dày theo dòng nước. Xoay lên cao để thấy toàn cấu trúc.'],
 ['Địa khối','Khuyết sơn','Trầm tích phân tầng','Tích tụ, uốn lớp và phong hóa có chọn lọc. Đá mềm lùi vào, để lộ khe, vai đá và khoảng rỗng.'],
 ['Khoáng vật','Ngọc vũ','Kết tinh đa diện','Mỗi mầm kết tinh lớn theo các hướng có tốc độ khác nhau. Chỉ những mặt còn lại sau giao cắt mới xuất hiện.'],
 ['Đại vách','Vân bích','Trầm tích phân tầng','Mặt cắt của khối trầm tích dựng cao, có vòm xói ngầm. Mầm sống chọn khe đá theo độ ẩm và ánh sáng.'],
 ['Sinh cảnh','Mạch xuân','Cộng sinh bề mặt','Lá, hoa và khoáng chất cùng bám vào lớp đá. Độ ẩm, dinh dưỡng và ánh sáng phân vùng các quần thể.'],
 ['Nước','Suối Ngân','Lòng khe sống','Từ các bậc ghềnh, dòng nước mở vào vũng Lam Uyên. Hoàng Diệp bám trên vai bờ. Ở thượng nguồn, Lam Nang bám đá dưới vũng lặng; Bích Tâm mọc trên vai bờ dưới vách Vân Bích.']
];
export function form(id,seed=2609,stage=1,{layout,rain}={}){
  const t0=performance.now(),r=rng(seed),m=new Mesh();
  let b, water;stage=clamp(stage,.2,1);
  switch(id){
    case 0:
      b=substrate(m,r,5.19,1.82,3); elder(m,r,b,stage); colony(m,r,b,610,4.7,.73,false,true);break;
    case 1:
      b=substrate(m,r,1.26,.49,7,.24);
      rosette(m,b.surface(0,0),1.4,r,stage);colony(m,r,b,346,1.06,.19);break;
    case 2:
      b=substrate(m,r,2.53,.82,2,.56);
      // In the gallery this is a weathered river stone, not a dry lawn.
      // The attached headwater specimen uses its actual bed, not this stone.
      for(let i=0;i<m.xyz*12;i+=12){
        const a=m.data,k=.18+.54*(a[i+6]*.22+a[i+7]*.51+a[i+8]*.27);
        a[i+6]=.84*k;a[i+7]=.93*k;a[i+8]=k;
      }
      lamNang(m,b,r,stage);break;
    case 3:
      b=substrate(m,r,4.24,1.63,2,stage,'rock');colony(m,r,b,297,3.94,.58);break;
    case 4:
      b=substrate(m,r,3.21,.91,7,.5);crystals(m,r,b,stage);colony(m,r,b,254,2.6,.34);break;
    case 5:
      b=substrate(m,r,4.06,1.68,6,stage,'cliff');colony(m,r,b,1182,3.9,.7,true);break;
    case 6:
      b=substrate(m,r,3.99,1.32,7,.68);colony(m,r,b,2733,3.88,.54);
      for(let i=0;i<8;i++){
        const x=r()*5-2.5,z=r()*3-1.5,p=b.surface(x,z);
        if(p)rosette(m,p,.46+.53*r(),r,stage)
      }
      crystals(m,r,b,stage,45,.45,[1,-.43]);break;
    case 7:
      if(layout!==undefined&&layout!==null){water=makeLandscape(m,layout,seed,stage,{rain});break}
      water=creek(m,r,seed,stage);elderOnCreek(m,seed,stage);water=expandHeadwater(m,water,seed,stage).water;break;
    default:throw new RangeError('Unknown specimen');
  }
  const out=m.finish();out.info={...out.info,seed,stage,genMs:performance.now()-t0};
  if(water)out.water=water;
  if(id===0)finishCrown(m,out);
  return out;
}
