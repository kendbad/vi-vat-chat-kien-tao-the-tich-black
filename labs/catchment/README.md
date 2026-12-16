# Vi vật chất · Lưu vực hai ngả

Bằng chứng độc lập cho một phần các mục 38–52, 70 và 75. **Không phải** cảnh đang hiển thị trong Form Lab, không phải nghiệm thu giai đoạn D. Mô hình nhỏ đủ để có đối chứng và kiểm toán. Không có renderer, nhập liệu, tài khoản, mạng, đồng hồ thật hay phụ thuộc bên ngoài.

## Chạy lại

Dùng Node.js 24; không cần cài gói hay build.

~~~sh
node --test
node evidence.mjs > evidence.json
~~~

`verification.txt` là lần chạy kiểm thử đã ghi nhận. `evidence.json` lưu trước/sau, nhánh không can thiệp, phục hồi, số dư và đo thời gian. Các phép tính trạng thái là tất định; thời gian đo thì không.

~~~js
import {createWorld, restoreWorld} from './matter.mjs';
const control = createWorld(1209);       // seed uint32
control.tick(24);
const changed = restoreWorld(control.save());
changed.divert();                        // chỉ chuyển đất, không chọn luồng nước
control.tick(24);
changed.tick(24);
console.log(control.inspect().east, changed.inspect().east);
const tip = changed.prune('east');
const json = changed.save();             // chuyển cho bộ lưu riêng của ứng dụng
const next = restoreWorld(json);
next.tick(3);                            // mùn và linh khí trở lại đất
~~~

## Đọc kết quả

Cùng bản lưu giờ 24, seed 1209. Một lần chuyển **217 đơn vị đất** từ ngưỡng đông sang tây. Xung lượng dòng được ghi ở bước trước, nên ngay sau khi đào, ngưỡng đã thấp nhưng nước chưa tới bãi bồi. Không hề có cờ “đi hướng đông”.

| Phép đo | Giờ 24 trước đào | Giờ 24 vừa đào | Giờ 48 đối chứng | Giờ 48 có đào |
|---|---:|---:|---:|---:|
| Cao độ ngưỡng đông (m) | 5,617 | 3,922 | 5,617 | 3,883 |
| Lưu lượng tây / đông (đơn vị mỗi giờ) | 5 / 0 | 5 / 0 | 5 / 0 | 0 / 5 |
| Độ cao bãi đông (m) | 1,641 | 1,641 | 1,641 | 1,742 |
| Lượng bồi tích lũy tại bãi đông | 0 | 0 | 0 | 16 |
| Nước trong đất bãi đông (tối đa 12) | 2 | 2 | 3 | 12 |
| Đốt sinh trưởng còn sống ở bãi đông | 1 | 1 | 5 | 6 |
| Trong đó đốt phát triển ở trạng thái ẩm | 0 | 0 | 0 | 5 |

69 seed kiểm tra đều đổi dòng, tăng bồi và độ ẩm, có hình thái ẩm khác đối chứng. **Không** phải seed nào cũng tăng số lượng đốt: linh khí hữu hạn có thể bị giữ trong lớp kết tinh. Tách ngọn ở giờ 48 đưa một đơn vị sinh khối sang mùn chưa phân hủy; giờ 51 hoàn trả dưỡng chất, linh khí và nhiệt. Trên nhánh này tới giờ 336 đã có 297 đơn vị xói mòn, 296 đơn vị bồi, một đơn vị còn trong dòng; 8 đợt suy tàn và 8 đợt tái sinh. Tiếp tục thêm 12.288 giờ theo hai lịch gọi khác nhau sau khôi phục cho JSON giống từng byte (9.297 byte tại giờ 12.624).

## Luật và phạm vi

- Mạng 7 × 7 cột, mỗi cột 1 m², trục x hướng đông, z xuôi dòng, miền [0,7) × [0,7), y hướng lên. Đây là đơn vị thử, chưa chốt tỷ lệ vị diện. Seed thay đổi lớp đá, trầm tích, lượng linh khí và nơi mưa thấm. Một khung địa mạo hai ngả được định hướng trước; không giả định mô phỏng đầy đủ thời kỳ khai thiên.
- Mỗi cột có đá nền, vỏ kết tinh, đất rời, nước mặt. Đất rời và nước 128 đơn vị/m³, đá và tinh thể 256. Đất rời có bốn ô con 0,5 × 0,5 m. Dạng gọn lưu tổng và ba sai khác nếu cần, dạng chi tiết lưu bốn lượng chính xác. Tổng không bao giờ cộng lần nữa với con. Nội suy song tuyến tính kẹp mép giữ tích phân thể tích. Va chạm nền đọc chính cao độ này, không lấy từ ảnh hay mesh. Chưa có hang, phần đua, hoặc va chạm 3D vật thể.
- Nguồn nước hữu hạn: mạch đầu dòng, cửa biển, đất, dòng chảy, hơi và mây. Ánh sáng đổi theo giờ; nhiệt và nâng khí qua địa hình chi phối sức chứa hơi. Hơi dư ngưng tụ; mây đủ nước mới mưa xuống đất và đầu nguồn. Các cột chọn điểm có chênh lệch mặt thoáng lớn nhất trong tám lân cận từ cùng ảnh trạng thái đầu bước. Mỗi giờ chỉ qua một cạnh, tối đa 12 đơn vị cho một cạnh nội bộ; không giải đầy đủ vận tốc chất lỏng. Dốc và lưu lượng chi phối xói, trầm tích theo nước rồi bồi ở chỗ dòng yếu. Bãi ẩm giữ đất thành tinh thể đặc hơn dưới nắng, cần hai đất, một linh khí và một năng lượng.
- Hai bãi có cùng quy tắc cây. Cây lấy nước đất, mùn, ánh sáng và linh khí. Mỗi đốt lưu mã cha và điểm cuối cục bộ theo cm. Độ ẩm thay đổi chiều dài lóng, tần suất phân nhánh và lịch sử hình thái; gió ảnh hưởng hướng. Cắt ngọn đưa sinh khối sang mùn chưa phân hủy, sẹo đổi ngọn kế tiếp. Cây suy tàn theo tuổi hoặc thiếu nước, sinh lại khi đủ điều kiện. Chưa có di truyền, tán lá 3D, mạng rễ hay quần thể xa.
- Một bước là một giờ mô phỏng. 0–4.096 bước mỗi lệnh, tối đa 10⁹ giờ cho thí nghiệm, không đọc FPS hoặc thời gian hệ thống. 18 đốt sống/cây, tối đa 4 lần kết tinh/bãi. Nhật ký chi tiết giữ 32 sự kiện mới nhất, bộ đếm tích lũy và trạng thái giữ hệ quả cũ; nhật ký thao tác giữ đủ 256 lệnh, sau đó từ chối thêm thay vì âm thầm bỏ lịch sử. Bản lưu JSON phiên bản `micro-catchment/1` có kiểm tra toàn vẹn không mật mã, không dùng làm xác thực. Bên gọi phải lưu JSON; mô-đun không tự ghi trình duyệt và không tự tính thời gian vắng mặt.

## Kiểm toán và API

`inspect()` trả bản sao dữ liệu, không giữ tham chiếu trạng thái. `flow` là lượng ra trong bước gần nhất; `sediment` là bồi tích lũy, `suspended` là lượng đang trôi, `depth` tính bằng m. `totals` và `drift` gồm:

| Sổ | Công thức | Mốc seed 1209 |
|---|---|---:|
| mineral | đá + tinh thể + đất rời + lơ lửng | 51.996 |
| water | mạch + biển + nước trên và trong đất + hơi + mây | 1.408 |
| organic | mùn + đốt sống + đốt tách | 1.176 |
| qi | tự do + mỗi hai tinh thể giữ một + đốt sống và tách | 698 |
| energy | hơi + mỗi hai tinh thể giữ một + đốt sống và tách + nhiệt thoát − thiên quang nhận | 0 |

Các sổ dùng số nguyên, sai số cho phép **0**. Năng lượng chỉ tính riêng miền nhiệt ẩn, kết tinh và sinh khối; không tính công người đào, động năng hay toàn bộ nhiệt động lực học. Cả năm sai lệch bằng 0 ở từng bước kiểm 336 giờ và khi kiểm dài sau tải lại.

- `surface(x,z)` trả độ cao mặt đất; `field(x,y,z)` trả các ranh giới đá, vỏ, đất, độ sâu nước, pha và mật độ tương đối. `solid` là cao độ trừ y, không phải khoảng cách Euclid. Miền mô hình có y ≥ 0.
- `cell(x,z)` đọc cột và ô con; `refine(x,z,true|false)` đổi lưu trữ tại cột, không đổi vật chất. `transfer([x,z],[x,z],n)` chuyển số nguyên dương đất rời, từ chối khi không đủ hoặc cùng ô con. `divert()` dời đất từ ngưỡng cao sang ngưỡng thấp. `prune('east'|'west')` cắt đốt chót. Đây là lệnh thử cục bộ, không quyết định quyền người chơi.
- 9/9 kiểm thử trên Node 24.24.0 Linux x64. Đo 64 lô sau 8 lô làm nóng: trung vị khoảng 4,57 µs/bước; 0,19 µs/truy vấn cao độ; 0,41 µs/tách và gộp; 116 µs/lưu; 118 µs/đọc lại. Đây là trung vị chi phí trung bình theo lô, **không phải** thời gian khung hình hoặc kết quả iPhone. Kết quả chi tiết nằm trong `evidence.json`.

**Bước sau khi vượt cổng tạo hình:** thử ghép một ô đất thật với trích xuất bề mặt, va chạm và mạng cành, kiểm cả trước/sau biến đổi. Chưa ghép vào toàn cảnh, chưa đo GPU, chưa nghiệm thu mobile, chưa mở rộng vùng hay hợp nhất vị diện.
