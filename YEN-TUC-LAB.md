# Yên Tức · Sinh cảnh khảo sát

Cảnh mới từ V14, không dùng đất đá, hang, khí hoặc vật liệu hiển thị của bản V15. Mở **Sinh cảnh → Yên Tức**, hoặc `/?mau=yen-tuc`. Bốn góc (góc thứ tư đọc mép của luồng): `goc=toan|eo|cuon|trong`. Đường cũ `mau=linh-khi` mở Yên Tức, không mở lại hốc cũ.

Hai sườn đá có vòm trời mở, đặt khối khí làm chủ thể qua eo và cuộn sang vai khuất. Khối khí không dùng ảnh smoke, particle, bloom hay slab bán trong: một trường 3D hữu hạn có chiều dày và độ che khuất theo depth thật của đất đá. Màu và nếp bên trong là cách thể hiện giả tưởng, không phải mô phỏng màu của khí quyển.

Mỗi lần chọn mẫu tạo kho hữu hạn. Nút **Ngắt nguồn** không thay mesh hoặc góc máy: phần khí đã đi qua eo và đang cuộn còn đi, tản rồi mới mất. Có thể xem cùng một góc với **Mở nguồn**. `nguon=dong` đóng nguồn khi mở cảnh, vẫn thấy lượng đang lưu từ trạng thái khảo sát ban đầu rút dần. Thanh **Mức cấp nguồn** thay mức cấp của ca khảo sát; **Mẫu gốc** dựng lại ca chuẩn. Log tách kho còn, lượng đang lưu (gồm phần giữ tạm trong cuộn), lượng lắng và lượng trả ra. Các số là đơn vị quy ước; “đá giữ” là lượng thử, chưa dựng quá trình tăng lớp địa chất theo thời gian.

Chế độ **Khối mộc** vẫn giữ thể tích khí nhưng bỏ màu, **Mật độ** cho xem lõi và vành; **Mặt cắt ngang** khảo sát khối đá, không hiện thân khí. Mạng cấu trúc hiện trục tiết diện, không thay vai trò của cảnh thường. Hệ vận chuyển cố định 30 cập nhật/giây trên 33 tiết diện và một kho cuộn cục bộ, không phải CFD khí quyển toàn cảnh. Tích phân ánh sáng có cận tối đa 36 mẫu mỗi tia và dừng khi chạm hình học chắn.

Căn cứ: prompt gốc §4–5, §40–42, §45, §53, §72. [WMO: dòng khí và cuộn khuất sườn](https://cloudatlas.wmo.int/en/orographic-influence-on-the-leeward-side.html) và [NASA Glenn: đọc biên mật độ qua ánh sáng](https://www.grc.nasa.gov/www/k-12/airplane/tunvschlrn.html) chỉ là nguồn tham khảo hình/chuyển động, không phải tuyên bố linh khí có thật.

Bản khảo sát, không phải đánh giá hiệu năng trên Safari/iPhone.
