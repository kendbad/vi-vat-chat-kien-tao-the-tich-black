# Sinh cảnh: Suối Ngân nguyên bản

Bản gộp dùng **Suối Ngân nguyên bản V2** trong **Sinh cảnh → Suối Ngân**, cạnh **Mạch Xuân** không đổi. Không có lựa chọn Khe Vòng/Bãi Tích. Link cũ `/?mau=nuoc&dia-the=417` hoặc `862` vẫn mở Suối Ngân nguyên bản; thông số thử địa thế bị bỏ qua. Bốn góc, mức dòng, đổi hạt giống và Mẫu gốc là các điều khiển khảo sát của V2.

Nguồn nước, hình học và góc từ Sites V2 `91d4fff5ba3feedb179d362581be9d98a7ff1963`; màu/chương trình nước dùng shader của chính V2. Các mẫu khác và tạo hình lá Hoàng Diệp lấy từ V13 `277c07c647ea07e56927b92ee6eec98b72a270d4`.

Phần dưới là hồ sơ phòng cảnh thử đã lưu trong nguồn, **không còn là đường điều khiển của giao diện**.

---

## Phòng cảnh Suối Ngân

Phần thử này dựng hai địa thế bằng quy luật chung: **417 Khe Vòng** có khe hẹp, bậc đá và một vũng sâu; **862 Bãi Tích** có bờ thấp, hai bậc nông và một vực nước rộng lệch dòng. Không dùng V11 làm hình mẫu bắt buộc. V11 giữ nguyên trong nguồn tham chiếu riêng.

- Chọn **Sinh cảnh → Suối Ngân**. Trong **Khảo sát mẫu**, **Hạt giống địa thế** thay toàn bộ lòng, bờ, bậc và vũng. **Đổi chi tiết** thay các cụm thực vật, không đổi thân địa hình hay tuyến nước; **Mức dòng** vẫn là nút riêng.
- Cảnh **Mạch Xuân** vẫn là mẫu cũ; không dựng chung hai cảnh. Hạt giống chi tiết, mức và góc của mỗi cảnh được nhớ riêng trong phiên trình duyệt khi có quyền. Đường dẫn Suối Ngân vẫn là `/?mau=nuoc`; `&dia-the=862` chọn Bãi Tích.
- Cây và lau không phải danh sách cần lắp vào. Độ dốc, thổ nhưỡng, ánh sáng địa hình và tích tụ nước chảy mặt quyết định điểm đủ điều kiện mọc. Có thể không có dương xỉ/cây bụi ở điều kiện khô. Tăng mưa trong bài thử giữ nguyên lòng và lưới nước để kiểm riêng quan hệ đất/ẩm–sinh thái.
- Dòng nước luôn bám mặt cắt của lòng, nhưng tốc độ và lưu lượng chỉ ước tính từ tiết diện. Không có mô phỏng lũ, xói mòn theo thời gian hay phát sinh sông vô hạn. Các mặt ngoài là lát cắt địa hình của phòng cảnh, không phải chân trời thế giới.

`node tests/landscape.mjs` kiểm lưới khép, mép nước, camera lặn, hai seed địa thế, và sự độc lập chi tiết/mưa. `node tests/habitat-navigation.mjs` kiểm mối nối điều khiển ở viewport hẹp/rộng bằng DOM mô phỏng. Ảnh native GLES Linux không thay cho nghiệm thu iPhone hay trình duyệt thật.

