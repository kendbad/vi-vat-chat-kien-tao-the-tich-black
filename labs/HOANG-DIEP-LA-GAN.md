> Tài liệu lịch sử. Phần cận thay hình đã được thay thế trên nhánh thử; xem [quy tắc lá ổn định](HOANG-DIEP-ON-DINH.md).

# Hoàng Diệp · cận lá liên tục · thử nghiệm trên V16

Nguồn chính xác: `bea12780d505b9fe7e84f99bca935ea822f95378`.
Không phát hành. Đây chỉ là 12 lá của **một cành** trong mẫu Cổ thụ độc lập, seed 2609, phát triển 100%; không phải hệ LOD áp cho cả tán.

- Khi tắt thử nghiệm, không gửi lưới, texture hay chương trình phụ vào GPU. Hoàng Diệp bình thường, Yên Tức, Suối Ngân, các mẫu khác không đổi dữ liệu.
- Dải gốc 130 mặt thành một vỏ kín 520 mặt. Phân bố điểm mới ưu tiên đường viền ở vai, thân phiến, ngọn và cuống. Gốc cuống không dịch. Khi xa, đầu hình học mới là phân tách đúng mặt gốc, nội suy cùng gió, màu và pháp tuyến. Chỉ hiện một vỏ mỗi khung.
- Mức chi tiết tăng/giảm liên tục theo kích thước chiếu, không đổi theo hướng trái/phải. Không làm tối lá hay dày tán để che điểm chuyển. Gân nhỏ chỉ đổi sắc độ mô, không sử dụng thẻ hình hay lưới gân thứ hai.
- Tán gốc: 692.008 mặt. Khi cành đang có chi tiết: 692.398 mặt (+390). Buffer cành 39.184 byte thêm một lần; texture D24 cục bộ 46×63. Chỉ xây lại ô bóng cành và tối đa 520 mặt tối trong khung đổi mức. Không dựng lại bản đồ bóng toàn tán hay upload hình học từng khung.
- Với camera cố định (ngưỡng tham chiếu 143 px, 710×430), 21 ảnh từ 0→1 có bước lớn nhất 0,193% số pixel lệch hơn 12 mức RGB. Mức 0 bị cưỡng ép vẽ vỏ chia có một pixel biên lệch >12 ở mỗi góc mặt trên/dưới; nhìn xa bình thường khớp từng pixel với lưới gốc. Phần hình thật thay đổi dần khi tiến sát, không tuyên bố mọi pixel hay mọi quỹ đạo bất biến.
- Dáng cành tự nhiên hơn trước và thấy được cuống/gân nhẹ; lá khác giữ nguyên, mép vẫn hữu hạn độ phân giải khi dí sát. Chưa có chấp nhận mỹ thuật của người dùng và chưa kiểm Safari/iPhone thật.

## Duyệt nội bộ
Phục vụ `dist/` ở môi trường thử được phép. Mở `?la-gan=1&goc=canh` để đến đúng cành. Thay tốc độ zoom và xoay dưới tán; bỏ hai tham số để trở lại cách mở bình thường. Các seed/mức phát triển khác không có bản cận thử nghiệm. Chế độ mộc vẫn soi được khối phiến, các chế độ khảo sát sâu nhẹ giữ nguyên.

```sh
npm test
mkdir -p /tmp/la-gan-anh /tmp/la-gan-qua-nguong /tmp/la-gan-hanh-trinh
node tests/near-native.mjs /tmp/la-gan-anh on angles 625 422
python tests/near-native.py /tmp/la-gan-anh
node tests/near-native.mjs /tmp/la-gan-qua-nguong on fixed 710 430
python tests/near-native.py /tmp/la-gan-qua-nguong
node tests/near-native.mjs /tmp/la-gan-hanh-trinh on path 520 346
python tests/near-native.py /tmp/la-gan-hanh-trinh
```

Dùng `off` để chụp đúng góc lưới gốc. Chế độ `heritage` chụp Mạch Xuân, Suối Ngân và Yên Tức; đối chứng `off heritage 360 318 <checkout-V16>` với `hot heritage 360 318` để kiểm sau khi mở cành cận. Các hình/clip là renderer thật qua GLES/llvmpipe trên Linux; không phải ảnh AI, thao tác tay hay số FPS thực trên iPhone.


Bản thử cành duy nhất được lưu riêng tại `171c39bc1144c4ca51be9549a45b883cf67f7297`. Trên nhánh mới triển khai toàn tán, xem `HOANG-DIEP-CROWN.md` và `tests/crown-native.mjs`; harness độc lập cũ không còn nằm trong mã hoạt động.
