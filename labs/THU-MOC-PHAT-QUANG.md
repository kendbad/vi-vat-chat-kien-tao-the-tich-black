# Thụ Mộc Phát Quang · Sinh cơ huyền ảo

**Bản thử hình thái Lab A.** Thêm lựa chọn thứ hai trong Sinh cơ, không thay Lam Nang, không tạo Site mới. Cây có thân nghiêng nặng, hai tay thấp mở lệch, hõm sáng giữa các tầng và các bẹ hổ phách mỏng ở cành tăm. Học cách ánh sáng đi qua từng tầng thân và ló giữa các khe của cây từ ảnh tham chiếu của chủ dự án. Không đưa ảnh, hình gốc hay tài nguyên của trò chơi khác vào sản phẩm.

## Mở mẫu

- Vào **Sinh cơ → Thụ Mộc Phát Quang**, hoặc thêm `?mau=thu-moc` vào đường dẫn của Form Lab.
- Góc chụp: `&goc=toan`, `&goc=re`, `&goc=duoi`, `&goc=canh`. Các nút chỉ thay tư thế quan sát, không thay hình cây. Vẫn dùng được xoay, chụm, phi hành, các chế độ khảo sát, đổi seed và thanh mức phát triển.
- **Ngắt mạch**: xem ánh rút từ gốc qua các chạc lên đầu cành. **Mở mạch**: gốc sáng trước, ngọn sáng sau. Hoặc `&nguon=dong` để mở thẳng khi cây không nhận dòng. Dùng chế độ tự nhiên để quan sát ánh. So sánh chế độ bỏ vật liệu, mật độ, mặt cắt và mạng cấu trúc để xem hình thể riêng. Mật độ là chỉ số mô quy ước, không phải lượng khí.
- Mẫu gốc 2609, mức 100%, mạch mở. Thuộc nhóm 2, mã mẫu 9. Không dùng lại mã 8 của cảnh đã bỏ. Phiên cũ còn nhớ 8 trong Sinh cảnh phải tiếp tục về Mạch Xuân, chỉ còn Mạch Xuân và Suối Ngân ở nhóm đó. Không thay nền, hình thái hay điều khiển lá của Hoàng Diệp.

## Từ mô thành hình

Phạm vi: mục 18–22 và Lab A mục 72 trong đề bài Kiến tạo thể tích từ vi vật chất. Đây là một sinh cơ riêng, không phải đổi màu đại cổ thụ hoặc tạo vườn.

1. `dist/lumen-growth.js`: địa hình thể tích của phòng mẫu được truy vấn trực tiếp ở mỗi chân rễ. Mạch ngầm chia tám nhánh, mỗi nhánh dẫn tới rễ lớn và các rễ hút nhỏ. Rêu nhận ánh hắt ở gần chân rễ, không tự phát sáng. Chồi phát triển theo hướng và cấp; mầm chen nhau không cùng chiếm một khoảng sáng. Mỗi mức phát triển dựng lại từ cùng thứ tự dòng dõi, có ngưỡng phát nhánh chứ không phải phóng to cả vật. Bốn góc nhìn được tính theo tỉ lệ hình và chồi thật.
2. `dist/lumen-shell.js`: khung cục bộ bám đường sinh trưởng; tiết diện có thớ nổi, rãnh xoắn, bạnh gốc và nếp bẹ. Mỗi chạc mở một vành trên vỏ mẹ; vỏ con nối ngay trên vòng cạnh đó, không có nắp nội bộ. Làm dịu vai chạc theo bề dày mô, tính lại pháp tuyến chung sau khi nối. Lượt đầu còn đường nối thớ ở vai cành; bản sau truyền khung thớ và khoảng dẫn trên các vòng đỉnh kề vai trong 6 bước. Thử 11 bước đã làm bệt vùng này. Trục cấu trúc được gửi riêng, không thay thế mô rắn.
3. `dist/lumen-flow.js`: 48 đơn vị linh khí quy ước trong vòng kín. Từ kho vào dòng, chia theo tiết diện hiệu dụng của nhánh, tới mô đầu mút, giữ lại rồi trả về kho. Mỗi bước 1/24 giây mô phỏng. Gom các ống theo khoảng đường truyền, 160 khoảng từ kho đến đầu xa nhất. Nồng độ chung ở cùng khoảng truyền, không giải chất lưu riêng từng rễ, không có hạt sinh vô hạn. Trạm gốc rễ nằm sau phần mạch ngầm. Mở mặc định nạp trước một lượt để có ánh khi vào cảnh; ngắt không xóa lượng đang ở trên cây. Không tự bù thời gian ngoài phiên. Xuất JSON có `lumen.flow`: `reserve + moving + retained = stock`; `discharged` là tổng lượng từng đi qua, không cộng thêm lần nữa.
4. `dist/lumen-paint.js`: chỉ chế độ tự nhiên của mẫu này nạp vật liệu riêng. Các trạm dẫn đã gắn lên đỉnh vỏ được lấy mẫu từ dải lưu lượng 160×1. Rãnh, khe gỗ và gân bẹ nhận ánh từ trạm tương ứng. Lớp tán xạ nhỏ tại vị trí chồi thực kiểm độ sâu; không phủ vòng sáng lên màn hình. Bỏ vật liệu đi qua đường dựng trung tính chung, không thay lưới.
5. `dist/grow.js` chuyển các mảng số qua Worker. Khi mạch thay đổi chỉ cập nhật 640 byte texture, không gửi lại hình cây; rời cây thu hồi bộ đệm điểm và texture. Không chuyển mức lưới theo khoảng nhìn.

## Kiểm lại

- `npm test` trên checkout sạch. Riêng `node tests/lumen.mjs` kiểm các cạnh có đúng hai mặt ngược chiều, tính liên thông và Euler, chân rễ ở dưới nền, pháp tuyến, tính tái lập, bảo toàn dòng, thứ tự trễ khi ngắt/mở và thu hồi bộ đệm. Mẫu 2609 / 100%: 32 đầu rễ, 4.473 nối chạc và bẹ, 2.094 bẹ; 648.186 tam giác cây và 736.814 tam giác cả nền. Đếm theo lưới, không nhân số lượt vẽ bóng. Hạn mức 780.000 trong bài kiểm chỉ dành cho các cấu hình được kiểm, không phải cam kết mọi seed.
- `node tests/habitat-navigation.mjs`: kiểm điều hướng bằng phần tử mô phỏng ở 320×700, 430×932, 932×430 và 1280×800. `node tests/lumen-entry.mjs`: khởi động theo thẻ script thật trong index, chạy app, Worker và lệnh renderer, kiểm các nút mẫu, góc nhìn, phi hành, ngắt/mở và JSON. Phần tử và WebGL dùng bộ tiếp nhận lệnh trên Node, không phải Safari.
- Ghi ảnh cảnh bằng OpenGL ES 3 trên Linux có Mesa EGL, thư viện GLESv2 và Python 3. Đây là khung từ chính hình học và shader; không có lớp giao diện HTML.

```sh
D=$(mktemp -d)
node tests/lumen-entry.mjs "$D" 0:0:3 1344 1078
GLES_SAMPLES=4 python3 tests/native.py "$D" tree.png
```

Cú pháp `góc:chế_độ:số_giây_sau_ngắt`: góc 0–3 như trên; chế độ 0 tự nhiên, 1 bỏ vật liệu, 2 mật độ, 3 mặt cắt, 4 cấu trúc. Đổi `0:0:3` thành `0`, `1`, `2`, `3`, `0:1`, `0:4`, `0:0:7` để đối chiếu. Nếu GPU không cấp MSAA 4 mẫu, bỏ biến môi trường và ghi rõ. Các khung trung gian vẫn cập nhật điều khiển và dòng, chỉ lược lượt vẽ không dùng đến.

## Giới hạn và điều cần duyệt

- Hình thái khảo sát, chưa là mô phỏng diễn thế, sinh trưởng theo lịch, phá mô hay trao đổi với cả thế giới. Đồ thị mạch dưới đất được tổng hợp vào các trạm chung. Trả khí qua nền là mô hình tổng hợp. Chưa có tương tác tỉa cây.
- Kín cạnh và liên thông không chứng minh không thể có chỗ nhánh giao nhau trong mọi seed, hoặc viền cành tăm luôn ổn ở dưới một pixel. Có một nếp ngang ngắn trên rễ bạnh phía trái khi nhìn sát; các cạnh bẹ khi phóng thật sát vẫn là lưới hữu hạn. Thay đổi mẫu, seed, tuổi hoặc quay lại mẫu sẽ khởi tạo lại dòng, không lưu lịch sử.
- Đã xem xét hình thể, không xác nhận giao diện Safari hay nghiệm thu phần cứng iPhone. Không có kết luận về FPS. Cần chủ dự án duyệt thẩm mỹ, nhất là bẹ cận và cảm giác ánh qua các chạc. Không tự phát hành.
