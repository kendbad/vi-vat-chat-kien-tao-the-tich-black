# Vi vật chất · Kiến tạo thể tích (Black)

Nguồn chính thức của bản **V20** cho mẫu 3D thời gian thực Volumetric Micro-Matter. Bản này thêm **Thụ Mộc Phát Quang** trong Sinh cơ, cạnh Lam Nang; không đưa Yên Tức trở lại. Mã ứng dụng đã kiểm: `9ae58dcf6b07b65722bfa718adee3f09295265ef`. Commit gói Sites: `5b8f4a10149beab841be6cc3ee0c31918017f941`.

[Site nghiệm thu công khai](https://volumetric-micro-matter.welcomingladybird8.chatgpt.site/) dùng một địa chỉ cố định. GitHub dùng để tiếp quản mã; cập nhật repo không phải lệnh xuất bản Site.

## Chạy từ checkout sạch

Không có dependency cần tải, không cần bundler và không cần khóa API. Cần trình duyệt hỗ trợ WebGL 2; Node.js 24 để chạy kiểm tra; Python 3 để phục vụ HTTP tại máy.

```sh
npm test
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Mở `http://127.0.0.1:8000/`, chọn Cổ thụ rồi kéo hoặc phi hành để quan sát từng tầng lá. Không mở `dist/index.html` trực tiếp qua `file://`, vì trình duyệt cần nạp module qua HTTP. Đầu ra tĩnh để phát hành nằm sẵn ở `dist/`; mã phát sinh địa hình, sinh thái và giao diện cũng ở đó.

## Tiếp quản và phát hành

- `dist/studio-form.js` là tuyến hạng mục đang hoạt động; `dist/form.js` cùng các module hình thái sinh trạng thái và hình học. `dist/render.js` dựng cảnh; `dist/app.js` nối thao tác, Worker và đo kiểm.
- [Ổn định toàn tán Hoàng Diệp](labs/HOANG-DIEP-ON-DINH.md), [Suối Ngân](WATER-LAB.md), [Thụ Mộc Phát Quang](labs/THU-MOC-PHAT-QUANG.md) và [mô tả phương pháp ban đầu](FORM-LAB.md) ghi các quy luật, công cụ và giới hạn đã biết. `npm test` chạy 15 nhóm kiểm tra mà không mở trình duyệt.
- Khi có bản mới đã được duyệt, lấy đúng commit GitHub đã kiểm, phục vụ và kiểm lại `dist/`, rồi đưa **chỉ** thư mục đó lên đích tĩnh đã được chủ dự án xác nhận. Ghi commit nguồn, phiên bản và URL đã chạy. Nếu cần dấu mã nguồn trong giao diện, đặt `dist/revision.js` trong gói phát hành theo commit đã kiểm, không lấy đó làm cam kết đổi mã nghệ thuật.
- Repo này không có workflow tự phát hành, không mang khóa truy cập và không mang manifest trỏ về ID Site cũ. Không nối lại đích cũ, bật GitHub Pages hoặc Cloudflare tự động nếu chưa được yêu cầu.

## Việc còn mở

Đã kiểm bộ kiểm tự động và ảnh/đường camera bằng Linux EGL, không quy ra 60 FPS hoặc nghiệm thu iPhone thật. Nghiệm thu máy thật do chủ dự án thực hiện: chụm ra xa rồi trở lại cùng lá, xoay qua cạnh xuống mặt dưới. Ở cận cực sát trong tán ken lá vẫn có thể thấy vài mặt hình học; mật độ, thân và dáng toàn cây được giữ nguyên. Không coi hạng mục thử nghiệm này là hệ tu tiên hay thế giới hoàn chỉnh.
