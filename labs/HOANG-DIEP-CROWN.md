> Tài liệu lịch sử. Phần cận thay hình đã được thay thế trên nhánh thử; xem [quy tắc lá ổn định](HOANG-DIEP-ON-DINH.md).

# Hoàng Diệp: cận lá toàn tán, mẫu Cổ thụ độc lập

Nền công khai được dùng đối chứng: V16, `bea12780d505b9fe7e84f99bca935ea822f95378`. Bản một cành dùng để so nghiệm thu: `171c39bc1144c4ca51be9549a45b883cf67f7297`. Không đưa vào Suối Ngân, Yên Tức, Mạch Xuân hoặc cây tầng thấp.

## Phạm vi và đường thử

Mở hạng mục **Cổ thụ** trên chính build đã cài, dùng điều khiển nhìn/bay hiện có, rồi áp sát một cành bất kỳ từ mặt trên, cạnh hoặc phía dưới. Mỗi seed và mức tăng trưởng sinh một bảng lá riêng. Không cần bấm đổi chế độ để kích hoạt phần cận. Chế độ đặc tả màu và trung tính cho xem cận, chế độ mật độ/cắt cấu trúc vẫn dùng hình gốc. Link chẩn đoán `?la-gan=1&goc=canh` đưa thông số mặc định vào đúng điểm cận của bản thử trước, không đổi cảnh với seed khác. `?la-gan=0` tắt toàn bộ nâng cấp để đối chứng cục bộ; hai tham số này không có tác dụng trên V16 đang công khai.

## Phương pháp

- Không thay mô phỏng sinh trưởng, cây chủ, cổ rễ, cỏ, dáng/tỷ lệ và mật độ toàn tán. Giữ đổ bóng tĩnh gốc; phép thử không dựng lại bóng động riêng của các phiến đang biến dạng.
- Trình vẽ đọc toàn bộ lá trên cành và dây leo có mã mô 8 từ trạng thái đã sinh. Tọa độ dọc/ngang mỗi lá lấy theo cuống thật và sống lá. Tọa độ nén hai byte/đỉnh trên bộ đệm cũ cho vân mềm trong vật liệu, không decal hay mặt thứ hai. Ở xa dùng đúng shader và hình học V16.
- Backbone tinh chỉnh cho mọi vùng được tra bằng hướng camera, hình chiếu của phiến và vùng mềm trước khung; một vùng là tối đa 12 phiến liên tiếp từ cùng nhánh con hoặc dây leo. Bộ nhớ cố định 8 vùng (tối đa 96 lá đồng thời). 
- 10/12 mặt bề mặt → 40/48 trong vùng cận; vai bất đối xứng, mép và chóp cong, phần cuống không đổi điểm neo. Một vỏ kín, biến dạng liên tục từ hình gốc, cùng điểm nội suy gió từ mặt cha. Cành rời chỗ từ từ, không thay cả vỏ tại ngưỡng hình chiếu; chỉ thu hồi ngay khi quả cầu bao cả biên, gió và mức tinh chỉnh chắc chắn nằm ngoài khung. Dấu vân dùng cùng hệ tọa độ khi bắt đầu nội suy từ thô sang mịn. Phần xa vẫn là hình cũ, không nhân số mặt toàn bộ tán.
- Trích dữ liệu CPU chỉ cần vị trí/lực uốn và màu gốc, dựng lại pháp tuyến nguồn từ một trong hai topology bất biến, không giữ một bản sao đầy đủ của thế giới. Metadata phần thể tích 4.221.532 B ở seed mặc định, chưa gồm đối tượng JS để chỉ mục vùng. 
- Không chỉnh buffer tam giác gốc trong lúc bay. Chỉ vẽ các khoảng gốc không bị thay thế, sau đó vẽ một pool vỏ tinh chỉnh; không có hai vỏ đè nhau. Thay tối đa một vùng mới mỗi khung. Trần 9 đoạn gốc và 1 lượt tinh chỉnh. 
- Giới hạn lý thuyết: 8 × 12 × 3 × 12 = 3.456 mặt hình học thêm trong một thời điểm, không tăng khi đứng xa; số gửi GPU có thể nhiều hơn do ô rỗng suy biến trong slot đã dành. Thông số cục bộ ở bảng đo và JSON khác với tổng hình học nguồn.
- Cụm đông được ưu tiên theo tầm nhìn và kích thước, nên không phải tất cả lá trong một biển lá đều chạy độ chi tiết cao ngay lập tức; đổi hướng/áp sát để xem cụm khác. Không áp dụng đồng loạt 48 mặt cho 33 nghìn lá.

## Tái hiện chứng cứ

- `npm test` chạy bộ hồi quy ứng dụng và kiểm thử cận tán (không cần trình duyệt).
- `node tests/close-crown.mjs`: quét 4 seed/mức, 132 điểm áp sát phân bố, biến gió/mức nội suy, một vỏ kín và không phát hiện tự cắt theo sai số ghi trong mã; fixture WebGL đếm lệnh, không đo thời gian trên điện thoại.
- `node tests/crown-native.mjs <thư mục> on angles 740 440` rồi `python tests/near-native.py <thư mục>` để xem pipeline GLES3 thực. Dùng `off` làm đối chứng, `seed` cho 3 mức, `continuity` cho camera cố định và `path` cho tuyến lượn. `heritage` + `hot/off` để so cảnh cũ trước/sau thay hạng mục.
- Ảnh Linux/EGL llvmpipe không thay thế nghiệm thu Safari/iPhone, không suy FPS hoặc nhiệt máy. Mép lá cực cận vẫn có bậc mặt nhỏ; tự cắt lá khác/cành khác, cản camera và mức thâm nhập tán ở mọi góc không được chứng minh bởi kiểm riêng từng phiến. Vùng lá chồng tự nhiên không phải bằng chứng lỗi mesh.
