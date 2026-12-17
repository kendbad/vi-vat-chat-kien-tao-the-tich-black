# Chất lỏng · Suối Ngân

Mẫu thứ tám của Volumetric Form Lab. Không thay thế bảy hình mẫu trước. Mở `/?mau=nuoc`, chọn **Nước** ở dải mẫu, hoặc chọn **Vi vật chất → Chất lỏng**. Năm góc: Toàn lòng khe, Lướt ngấn nước, Dưới mặt nước, Ghềnh đá và Thượng nguồn. Vẫn xoay, tiến sát và chuyển sang Phi hành theo điều khiển của Form Lab. Không kết nối hoặc đọc tài nguyên của dự án trước.

## Điều gì có thật trong mẫu

- Một lòng khe sinh từ đường tim, bề rộng, độ sâu và mực nước theo vị trí. Lòng và mặt nước dùng chung bề rộng, mốc lấy mẫu XZ và đường chéo ô trên đoạn ướt; hạn chế hai phần nội suy cắt xuyên nhau ở ghềnh dốc. Nước đi liên tục từ thượng nguồn qua ghềnh, một bậc đổ 1,33 m, vũng sâu hơn và ra hạ lưu. Đây là mô hình hình học của một tuyến ngắn, không phải cả mạng sông.
- Sóng/gợn dịch chuyển lưới nước thật và lắng về 0 sát mép. Camera nhìn qua mặt nước dùng color/depth của chính đáy và vật cản đang dựng. Xấp xỉ phản chiếu từ các vật thể trên màn hình và bầu trời ngoài màn hình, hấp thụ màu theo đường đi xuyên nước, bọt thưa tập trung ở đoạn dốc và chân bậc. Chuyển sang vùng ngập có dải hòa thay cho chuyển xanh trên một khung hình. Chùm sáng gợn dưới nước là hiệu ứng quang học xấp xỉ, không phải mô phỏng photon.
- Lòng đá, đá cuội, boulder và cây ven bờ sinh độc lập từ địa hình. Màu nước không phải màu sơn lên đáy. **Khối mộc** ẩn nước để kiểm dáng lòng. **Mật độ tương đối** ở mẫu Nước đổi sang bản đồ độ sâu thật; khoảng 0–3 m. **Mạng cấu trúc** cho tim dòng và mũi tên nghiệm chứng. **Mặt cắt ngang** cắt phần đất đá, không tô một mặt cắt nước giả.
- Bảng **Khảo sát mẫu** cho thay mức dòng để dựng lại độ sâu/bề rộng và lưu lượng khảo sát. Giữ lưu lượng Q cố định trên tuyến ở một mức, tích phân diện tích A của mỗi mặt cắt, lấy v = Q/A. Ví dụ ở 100% Q = 1,30 m³/s, trong tiết diện đã chọn ghềnh khoảng 1,85 m/s, giữa vũng khoảng 0,09 m/s. Đây chỉ là kiểm chứng một chiều với tiết diện quy ước: không giải Navier–Stokes, không bảo toàn động lượng, không tự lấp trũng, không giải sóng từ vật thể chạm, không tự xói đá, không có biên thủy động học ngược dòng. Lưới nước ở đầu và đuôi là biên của mô hình nhỏ.
- `dist/water.js` là đáy, dòng, lưới và các phép dò; `dist/water-shaders.js` và `dist/water-gpu.js` riêng cho đồ họa. Hai texture cảnh và một lưới nước chỉ cấp phát vào mẫu Nước; thoát mẫu giải phóng tài nguyên phụ. Không đổi resolution mẫu theo FPS. Bản đồ bóng cũ không đúc nước; hiệu ứng khúc xạ bị giới hạn thông tin màn hình và bầu trời xấp xỉ.

## Thử nghiệm

```sh
npm test
d=$(mktemp -d)
for view in 0 1 2 3; do
  node tests/native.mjs "$d" 7 1180 800 0 1 0 1 0 auto 2609 "$view" 1
  python3 tests/native.py "$d" "nuoc-$view.png"
done
```

Bài test số tách 9 cặp hạt giống/mức dòng, 413 mặt cắt mỗi cặp, kiểm ngấn hai bờ, Q qua các mặt, tỷ lệ ghềnh/vũng, bậc nước, bốn mốc camera, thống kê thể tích khi đổi mức và 15.730 đỉnh lưới nước khớp độ sâu mảng đáy. Phát lại lệnh GLES Linux chỉ xác thực dữ liệu lưới, GLSL và kết quả khung hình. Chưa thay thế kiểm WebGL2 trong trình duyệt, iPhone Safari, FPS hay nháy trong một lượt tự lái.

Tham khảo phương pháp đọc khúc xạ từ ảnh cảnh trong [GPU Gems 2, Generic Refraction Simulation](https://developer.nvidia.com/gpugems/gpugems2/part-ii-shading-lighting-and-shadows/chapter-19-generic-refraction-simulation) và chuẩn bộ đệm trong [WebGL 2.0 của Khronos](https://registry.khronos.org/webgl/specs/latest/2.0/). Không chép shader hay tài nguyên.


## Đối chiếu địa hình Thượng nguồn trên nền V10

- `dist/headwater-course.js` mô tả vai đá hữu cơ bờ trái. Cùng một trường làm bờ cạn tiến vào, nông ở mép đá, giữ lạch sâu hơn về phía đối diện và tạo móng khô cho chân Vân Bích. Mực nước theo tuyến được giữ lại. Mặt cắt nước lấy từ địa hình đó và hướng hiển thị lấy từ trọng tâm dẫn nước theo độ sâu; không đắp đá lên lưới nước có tuyến cố định.
- Vách có cửa vào một hốc đá lùi sau đoạn ướt, không khoét thủng tới phông trời. Phần Ngọc Vũ áp vào mạch nông thật trên mặt đá, hạt chìm một phần. Đây là tích hợp cục bộ; không chỉnh mẫu Ngọc Vũ ở thư viện.
- Dưới gốc Hoàng Diệp, đá thấp của Mạch Xuân theo mặt nền lấy mẫu chính xác. Túi trầm tích bờ phải giữ một Bích Tâm trưởng thành có cụm hoa và một cây non; cả hai theo nền ẩm. Không dựng thêm đế.
- Ở vị trí mẫu d = 5,59 m, cùng seed 2609 và mức 100%, bật trường vai đá thu tiết diện từ 1,625 còn 1,293 m² và dịch trọng tâm dẫn nước khoảng 0,41 m. So sánh này tắt/bật cùng tham số trường trong mã thử; không phải đo vận tốc chất lỏng. Không mô phỏng xoáy, xói mòn, động lượng, nước dâng ngược hay dòng chảy qua thực vật.
- `node tests/course.mjs` đối chiếu sáu cặp seed/mức dòng và kiểm bảo toàn lưu lượng của mô hình xấp xỉ. Hạ lưu, các góc sẵn có và hình học ướt của vũng thượng nguồn được giữ. Đây là bài kiểm thượng nguồn lưu trữ. Mô sinh vật thủy sinh vẫn chỉ dùng cho thí nghiệm này; Suối Ngân công khai lấy tuyến V2 riêng, không dựng mô đó.
