# Hoàng Diệp · một dáng lá cho cả tán

Đích kiểm là **Cổ thụ → Hoàng Diệp** riêng của Black. Đối chứng: nguồn Site V17 `266a7133990b8f51c0cd737fcd1e5fe56b2b2483`. Đây là nhánh nghiệm thu cục bộ, không phải bản công khai hoặc kết quả kiểm iPhone. Không ghép phiên bản cuống thử trước đó. Không sửa cây ven suối, các Sinh cảnh, đất, rêu, rễ, thân hay điều khiển.

## Sai khác cần giải quyết

V17 chỉ có 8 vùng × 12 lá cận cùng lúc. Khi đổi khung nhìn, vùng ưu tiên chuyển giữa các cụm. Nội suy thay vai và biên phiến 10/12 mặt bằng dáng khác 40/48 mặt nên cùng một lá có thể đổi dáng dù điểm bám không đổi. Đây không chỉ là hiệu ứng phối cảnh, rung gió hay vấn đề chiếu sáng. Đổi riêng cuống không khắc phục được nguyên nhân này.

Tham chiếu thị giác Thiên Dung V22: cuống ngắn màu nâu vàng, gân chính tiếp tục từ cuống, phiến buông cong và hai vai không đều. Không chép mã hay mẫu của White. Giữ tầng tán, nhiều sắc, cành nhỏ, góc mọc, đầu mút và số lá của Hoàng Diệp.

## Hình thái và hiển thị

1. `tree.js` truyền điểm mọc và bán kính cành thật vào `crown-continuity.js`, cho cả lá dây leo. Mỗi cơ quan có 21 số: gốc và độ uốn gió, trục tới chóp và chiều cuống, hai trục ngang/pháp và độ cong/xoắn, sắc tố và độ lệch vai, bán kính cuống. Thứ tự theo phát sinh, không theo camera.
2. `crown-surface.js` sinh khi đổi mẫu, hạt giống hoặc giai đoạn. Cuống thu theo kích thước cành; tâm gốc phiến nằm trong thể tích cuống kể cả lúc chuyển động. Hai cánh phiến dùng chung ba đỉnh giữa, nâng thật sống lá và tạo độ võng/xoắn trong 3D. Vai trái/phải có biên riêng theo tham số mọc. Mỗi lá 11 đỉnh, 10 tam giác: 4 cho cuống khép, 6 cho phiến gấp hai mặt. **Phiến là mặt cong nhìn được từ hai phía, không phải hai lớp vỏ riêng có bề dày kín**. Đây là thử hình thái, chưa phải lưới mô phỏng cắt mô. Không dùng mặt phẳng hướng camera, ảnh lá hoặc hai mô hình đè nhau.
3. Worker `grow.js` chuẩn bị mảng đỉnh 36 byte/đỉnh và chỉ mục trước khi chuyển quyền sở hữu qua UI. Đường dự phòng cũng dùng đúng một hàm tạo này. `crown-gpu.js` vẽ cả tán bằng một lệnh có chỉ mục. Chỉ ma trận, gió, ánh sáng và các tham số chế độ xem đổi lúc bay. Biên nội tại giống nhau trong màu và bóng. Bản đồ bóng tĩnh 1536² ở tư thế nghỉ như trước, không theo gió trực tiếp. Gân phụ và hạt mô giảm tương phản khi nhỏ hơn điểm ảnh, không chuyển dáng. Mặt khuất vẫn đổi sáng tự nhiên. Biên cực mảnh ở xa vẫn có thể lộ răng cưa hoặc mất mẫu ở ảnh một mẫu/điểm.
4. `?la-gan=1&goc=canh` chỉ đặt camera cho hạt 2609 ở 100%. `?la-gan=0` không còn đổi lớp hình. Phải chạy nguồn V17 tách riêng để đối chứng. Bảng đo và JSON dùng số mặt gửi thực, số đỉnh, số lá và dung lượng bộ đệm. Dữ liệu đo không phải toàn bộ RAM/GPU.

## Kiểm nghiệm và giới hạn

- Chạy từ thư mục gốc: `npm test` (Node 24; không cài gói); mở bằng `python3 -m http.server --bind 127.0.0.1 --directory dist 8000`. Trước khi đóng gói **ghi đúng commit nguồn đã duyệt vào bản sao** `dist/revision.js`; không lấy chuỗi từ tệp gốc làm bằng chứng bản đang chạy.
- Dựng lại phép so: `bash tests/crown-suite.sh /path/to/V17 /path/to/new-output` trên Linux với EGL/GLES 3 Mesa, Python 3.12, Pillow, NumPy và SciPy, cần khoảng 1,5 GiB tạm. Cảnh so phải dùng cùng hạt giống, góc, thời điểm và độ phân giải. Không dùng bộ kiểm để công bố FPS trên Safari.
- Bốn cặp (2609,100%), (2746,63%), (46321,24%), (0,88%): tổng 132.712 trạng thái lá. Điểm bám giống nguồn, độ lệch đỉnh chóp trong 0,000001 đơn vị thế giới trước đóng gói. Mã băm đỉnh và chỉ mục ngoài lá, đường cấu trúc giữ nguyên. Đo ở hạt mặc định: 32.760 lá trên cành và 462 lá dây leo, tổng 33.222. 348.272 tam giác khác + 332.220 lá = **680.492** mỗi lượt màu, so với **692.008** gốc chưa cộng phần tinh chỉnh cận. Không tăng số mặt khi tới gần. 425 tư thế ở 5 lá, dọc/ngang, không nạp lại dữ liệu hình khi chuyển camera.
- 173 cặp khung V17/bản thử, trong đó 103 khung di chuyển và 22 khung cố định. Khóa máy, gió, ánh sáng, chỉ quét tham số nội suy cũ 0→1 theo 20 bước: số điểm thay đổi trên 12/255 ở kênh bất kỳ tối đa 605/bước ở V17, 0 ở bản thử. Ba cảnh chuyển từ mẫu cây (Mạch Xuân, Suối Ngân, Yên Tức) trùng ảnh đối chứng ở góc kiểm. Thử đi và quay ngược quỹ đạo qua 21 góc, tiếp cận và lật qua cạnh lá số 2893 với cùng gió: cả 20 cặp trong tán và 20 cặp tách riêng trùng từng điểm. Kiểm riêng phép chiếu CPU theo đỉnh thật so với GLES: tối đa 1 điểm khác/ảnh và không lệch ra ngoài dung sai một điểm. Điều này không khẳng định mọi góc, mọi cuống dưới một điểm ảnh đều không nhấp nháy.
- 32 khung bổ sung từ hai đường vào HTML → app → Worker → renderer. Kiểm chụm, kéo, cuộn, phi hành, các chế độ, đo, hạt, tuổi và khôi phục qua bộ chuyển sự kiện Node rồi chạy lệnh trên GLES. Không phải bài đo trình duyệt: trình duyệt máy kiểm không cấp WebGL 2. **Safari/iPhone, MSAA thật, nhiệt sau 30 phút, độ ổn định viền khi di chuyển và duyệt mỹ thuật vẫn chưa xác nhận.**

## Giá phải trả và thử nghiệm đã loại

- Không dùng phiên bản giao tia với hai bề mặt kín: dáng mượt hơn, nhưng trung vị khoảng 151,4 ms so với 72,9 ms V17 trong lượt thử đầu. Tạo lại từng góc bằng shader cho mỗi lá: 82,1 ms. Bản hiện tại tính hình một lần ở Worker; không giữ đa mức hoặc chọn lại cụm.
- Đối chiếu cuối bằng Mesa GLES 3 llvmpipe LLVM 19.1.7 một luồng, 520×346, không MSAA. Phát cùng chuỗi lệnh từng khung, đợi hoàn tất, không ghi ảnh. Đo thứ tự ABBA BA (A V17, B bản thử), mỗi lượt 103 khung bỏ 3 đầu, mỗi bản còn 300 mẫu. P50/P95/P99: V17 72,55/138,56/164,93 ms; bản thử 58,89/127,83/158,10 ms. Mẫu chậm nhất tăng 228,28 → 245,64 ms. Chỉ là chi phí phát lại lệnh trên máy thử, không gồm xử lý sự kiện, sinh cây hoặc thời gian Worker.
- Tổng dung lượng hình học cấp bằng `bufferData` tăng 30.150.626 → 30.499.176 byte (+348.550 byte); số lần gọi `bufferSubData` trên quỹ đạo 103 khung giảm 170 → 0. Không tính bóng, kết cấu, đối tượng JS hay tổng bộ nhớ trên thiết bị.
- Việc tiếp theo: kiểm trình duyệt điện thoại với cả hai đường vào, mở rộng góc kiểm tán sát thân và mép tán ở gió động; chỉ sau đánh giá mới xem xét đưa mẫu qua cảnh khác.
