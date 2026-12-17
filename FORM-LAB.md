# Volumetric Micro-Matter · Khảo sát hình thái A

Thử nghiệm độc lập, chưa phải bản thiên địa hay gameplay Kình Vân. Bảy mẫu trong phòng quan sát là hình học ba chiều sinh tại chỗ. Không dùng ảnh nền, thư viện đồ họa, tài nguyên tải ngoài hoặc mã của các thế giới trước. Mục tiêu hiện tại: xem **dáng thật** ở nhiều góc, ngay cả khi mất màu và vân.

## Dùng thử

- Phục vụ nguyên thư mục `dist/` bằng máy chủ HTTP tĩnh; không cần npm install, bundler, token hoặc mạng bên ngoài. Ví dụ từ gốc checkout: `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`. Không mở file://. `dist/revision.js` chứa mã bản thử; ghi mã nguồn tương ứng khi đóng gói.
- Kéo để xoay; Shift + kéo để dời tâm, cuộn hoặc chụm hai ngón để tiến sát; nhấn đúp để đến gần điểm trên mặt phẳng qua tâm. Kéo hai ngón để dời tâm. Dải mẫu phía dưới cuộn ngang trên màn hẹp. Nút lấy nét hoặc R trả về góc ban đầu.
- **Phi hành** hoặc F: cần trái để tiến/lùi/dạt ngang, cần phải ngắm hướng. Bàn phím W/A/S/D + kéo, E lên, Q xuống, Shift trái tăng tốc. Thả cần để hãm. Đây là camera kiểm hình tự do có thể đi xuyên mẫu, không phải mô hình phương tiện có va chạm.
- Chọn **Sinh cơ** để mở thẳng **Thụ Mộc Phát Quang**.
- Mở **Sinh cảnh** để chọn **Mạch Xuân** hoặc **Suối Ngân**. Lựa chọn của từng cảnh được lưu riêng trong phiên.
- Nút ba lớp mở **Khảo sát mẫu**. Chọn Khối mộc, Mật độ tương đối, Mặt cắt ngang (kéo thanh và quan sát từ trên) hoặc Mạng cấu trúc. Đóng bảng để xem toàn khung. Đổi hạt giống, thử giai đoạn rồi quay lại Mẫu gốc (2609, 100%).
- Đo lại để bắt đầu một đoạn mới; Lưu log JSON tải xuống máy người chơi, không gửi dữ liệu đi đâu. Khoảng giữa các callback requestAnimationFrame khi đang hiển thị dùng để tính FPS và P50/P95/P99 (ms, nearest rank), tối đa 240.000 khoảng. Chuyển mẫu, mode, hướng màn hình hay đổi chế độ bay sẽ bắt đầu lượt mới. Thời gian đầu là từ khi yêu cầu sinh mẫu đến submit lệnh vẽ đầu, không phải thời gian GPU hoàn thành hoặc mạng tải trang. Dung lượng là tổng ba mảng hình học gửi sang GPU, không đại diện toàn bộ bộ nhớ GPU/RAM. WebGL2, depth/stencil, yêu cầu khử răng cưa; tỉ lệ = min(DPR, 2), không tự giảm theo FPS. Shadow 1536² lấy lúc nạp mỗi hình, không tái tạo theo gió.

## Phương pháp và dữ liệu

1. **Khung dẫn → trường vô hướng → mặt đồng mức.** `tree.js` thiết lập trục Cổ thụ, chạc, gân và rễ theo hướng mọc, độ vươn và vị trí mặt đất. `volume.js` tích lũy khoảng cách đến đường dẫn biến tiết diện, phối trơn nhánh giao nhau, tạo rãnh dọc và hốc; một đỉnh cho mỗi ô đổi dấu lấy từ trọng tâm giao điểm cạnh. Chỉ có lưới tạm cục bộ khi sinh, không lưu toàn thế giới. Rễ, thân và cành lớn chung một trường. Cành con, lá, dây buông và nền là các cấu trúc riêng, không tuyên bố toàn bộ sinh cảnh là một thể thống nhất.
2. **Tăng trưởng theo tiết diện.** `organs.js` tạo phiến hai mặt có bề dày, nếp gấp, mép, gân, độ cong dọc theo trục bằng vận chuyển khung ngang. Bích tâm và Chu la kiểm hai kiểu phát triển. Lá rất nhỏ dùng nêm kín sáu đỉnh, không phải ảnh phẳng hay sprite hướng camera.
3. **Giới hạn tăng trưởng tinh thể bằng nửa không gian.** `earth.js` tạo mầm, hướng và khoảng đẩy từng mặt rồi cắt đa giác lần lượt bởi các mặt cạnh tranh. Không có prefab tinh thể. Mô hình là hình học định hướng nghệ thuật, không phải giải cân bằng vật lý khoáng học.
4. **Lớp trầm tích biến dạng.** Địa khối và Đại vách cùng bộ trích mặt với cây nhưng hàm nguồn là tiếp xúc giữa lớp đá theo độ dốc, khe, độ phong hóa và khoảng rỗng. Mạch xuân phối hợp mẫu lá, khoáng và quần thể bám qua truy vấn mặt lớp, độ ẩm, dinh dưỡng, ánh sáng quy ước.

`form.js` điều phối, `grow.js` chạy Worker dạng module và chuyển quyền sở hữu mảng (dự phòng chạy trên luồng chính nếu không khởi tạo được worker), `core.js` toán và bộ đệm; `render.js`, `paint.js` dựng WebGL2/GLSL; `input.js` điều khiển; `app.js` nối giao diện và ghi log. Không đổi lưới theo khoảng cách trong cùng một mẫu. Độ phát triển/phong hóa là tham số **tái sinh hình**, không phải bằng chứng cây sống theo thời gian. Thí nghiệm lưu vực riêng chưa ghép vào bảy mẫu này.

Màu mật độ biểu thị hệ số tương đối quy ước theo loại vật chất và vị trí, không có đơn vị đo; không dùng để tuyên bố bảo toàn khối lượng. Mạng cấu trúc hiển thị đường sinh và lát dò lớp ở vùng nằm trong đá. Chế độ mộc tắt vân, màu mẫu, gió, độ bóng và tông hậu xử lý trên vật thể, vẫn dùng ánh sáng và bóng để đọc khối. Mặt cắt loại phần phía trên, dùng parity stencil của tam giác thật để tô mặt kín màu hổ phách khi mắt ở phía trên. Các thể đan xuyên có thể triệt tiêu parity cục bộ, đây không phải phép Boolean đa vật liệu.

## Kiểm tra có thể tái lập

Node.js 24, không cần dependency. Chạy tại gốc dự án:

```sh
node tests/form.mjs
node tests/connectivity.mjs
node tests/controls.mjs
```

Hình học: 7/7 mẫu gốc có dữ liệu hữu hạn, chỉ số trong miền, không thấy mẫu âm gần biên grid theo bộ đếm. Cổ thụ gốc 394.809 đỉnh, 614.048 tam giác kể cả nền và lá; 108 đường dẫn, 32.760 lá con của tán. Kiểm liên thông trên chỉ số lưới phần gỗ lớn: 46.491 đỉnh thuộc một thành phần ở seed 2609, mức 100%. Không suy rộng mọi seed và mọi mức: thử seed 2611 ở 50% thấy một mảnh phụ 8 đỉnh, cần điều tra khi đầu cành nhỏ hơn bước lấy mẫu. Kiểm điều khiển thuần toán tại ba tỉ lệ, không phải thao tác trên thiết bị.

Linux với Python 3, libEGL.so.1 và libGLESv2.so.2 (Mesa llvmpipe) có thể phát lại lệnh dựng bằng GLES3 ngoài màn hình, không cần mở trình duyệt:

```sh
d=$(mktemp -d)
for id in 0 1 3 4 5 6; do
  node tests/native.mjs "$d" "$id" 1180 800 && python3 tests/native.py "$d" "$id.png" || exit 1
done
for mode in 1 2 3 4; do
  node tests/native.mjs "$d" 0 1180 800 0 0.92 "$mode" && python3 tests/native.py "$d" "mode-$mode.png" || exit 1
done
echo "$d"
```

Tham số sau thư mục: id, rộng, cao, góc ngang cộng thêm (rad), hệ số khoảng cách, chế độ, mức phát triển (0.2–1), dời tâm đứng, pitch hoặc auto, seed. Chạy tuần tự vì dùng chung tệp đệm. Thử nghiệm Linux cho hình thật tại một mẫu điểm ảnh, không phải bằng chứng WebGL trình duyệt hoặc FPS Safari. Chưa nghiệm thu iPhone thật, cấp độ chi tiết di động, rung khi chuyển động, thao tác chạm thật, màu và thẩm mỹ. Lần đầu yêu cầu đọc trực tiếp pbuffer MSAA 4 mẫu trả lỗi; harness dùng pbuffer đơn mẫu, không thay đổi yêu cầu khử răng cưa của Site. Còn cần đánh giá lá nhỏ lốm đốm, mô típ lá lặp, chi phí tạo lưới và kích thước tạm của khối gỗ.

## Nền tảng tham khảo, không nhập mã

- [Gibson, Constrained elastic surface nets](https://merl.com/publications/TR99-24): ý tưởng đặt đỉnh trong ô giao mặt. Ở đây dùng giá trị liên tục và trọng tâm giao điểm, không triển khai tối ưu đàn hồi.
- [Runions, Lane & Prusinkiewicz, Modeling Trees with a Space Colonization Algorithm](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.html): tham khảo mạng dẫn cho hình thái cây. Hình hiện tại dẫn hướng có chủ đích, không phải mô phỏng cạnh tranh đầy đủ.
- [IUCr, CRYSP](https://journals.iucr.org/b/issues/2026/01/00/bal5003/): ý tưởng mặt phát triển có hướng; mô hình hình học riêng, không triển khai thuật toán chuyên ngành đầy đủ.


Mẫu Chất lỏng bổ sung: [Chất lỏng · Suối Ngân](WATER-LAB.md).

## Tơ Nham · Sinh cơ dạng sợi bám đá

Tơ Nham thay riêng Chu La trong ô **Sinh cơ**. Một thân trưởng thành nghiêng và hai chồi non mọc nối qua chung mạng rễ. Rễ lấy mặt và độ ẩm của lớp đá; các gờ dài, mép buồng và lòng ống thoát mở nằm trong trường thể tích của cùng một sinh cơ, không phải phiến lắp hoặc mặt vẽ. Khối mộc nhìn được lỗ mở khi xoay lên cao; Phi hành có thể vào lòng ống như kiểm hình mẫu thông thường. Seed đổi nhịp hướng/rễ, thanh Mức phát triển đổi thứ bậc và kích thước. Đây là khảo sát hình thái; không tuyên bố mô phỏng sự sống, mạch dinh dưỡng hay lan trưởng theo thời gian.

`dist/to-nham.js` tổng hợp ba tiết diện thể tích và các đường dẫn rễ vào một trường cục bộ, khử các mặt ô có dấu chéo trước khi tiết xuất. `node tests/to-nham.mjs` kiểm miền thể tích, ba lòng thoát, liên thông lưới và số mặt kề mỗi cạnh. Không thay các ô mẫu khác, renderer, điều khiển hoặc mã Suối Ngân.
