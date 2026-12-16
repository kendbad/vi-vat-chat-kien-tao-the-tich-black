# Vi vật chất · Kiến tạo thể tích (Black)

Nguồn chính thức của bản **V17** cho mẫu 3D thời gian thực Volumetric Micro-Matter. Nguồn Sites đã nghiệm thu: `266a7133990b8f51c0cd737fcd1e5fe56b2b2483`. Repo này lưu ảnh chụp mã của bản đó để tiếp tục phát triển, không mang theo lịch sử các bản thử đã loại.

[Bản V17 đang nghiệm thu](https://volumetric-micro-matter.welcomingladybird8.chatgpt.site/) là Site công khai hiện hữu. GitHub dùng để tiếp quản mã; cập nhật repo không phải lệnh xuất bản Site.

## Chạy từ checkout sạch

Không có dependency cần tải, không cần bundler và không cần khóa API. Cần trình duyệt hỗ trợ WebGL 2; Node.js 24 để chạy kiểm tra; Python 3 để phục vụ HTTP tại máy.

```sh
npm test
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Mở `http://127.0.0.1:8000/`, chọn Cổ thụ rồi kéo hoặc phi hành để quan sát từng tầng lá. Không mở `dist/index.html` trực tiếp qua `file://`, vì trình duyệt cần nạp module qua HTTP. Đầu ra tĩnh để phát hành nằm sẵn ở `dist/`; mã phát sinh địa hình, sinh thái và giao diện cũng ở đó.

## Tiếp quản và phát hành

- `dist/studio-form.js` là tuyến hạng mục đang hoạt động; `dist/form.js` cùng các module hình thái sinh trạng thái và hình học. `dist/render.js` dựng cảnh; `dist/app.js` nối thao tác, Worker và đo kiểm.
- [Tán Hoàng Diệp V17](labs/HOANG-DIEP-CROWN.md), [Suối Ngân](WATER-LAB.md), [Yên Tức](YEN-TUC-LAB.md) và [mô tả phương pháp ban đầu](FORM-LAB.md) ghi các quy luật, công cụ và giới hạn đã biết. `npm test` chạy 14 nhóm kiểm tra mà không mở trình duyệt.
- Khi có bản mới đã được duyệt, lấy đúng commit GitHub đã kiểm, phục vụ và kiểm lại `dist/`, rồi đưa **chỉ** thư mục đó lên đích tĩnh đã được chủ dự án xác nhận. Ghi commit nguồn, phiên bản và URL đã chạy. Nếu cần dấu mã nguồn trong giao diện, đặt `dist/revision.js` trong gói phát hành theo commit đã kiểm, không lấy đó làm cam kết đổi mã nghệ thuật.
- Repo này không có workflow tự phát hành, không mang khóa truy cập và không mang manifest trỏ về ID Site cũ. Không nối lại đích cũ, bật GitHub Pages hoặc Cloudflare tự động nếu chưa được yêu cầu.

## Việc còn mở

Đã kiểm bộ kiểm tự động và ảnh/đường camera bằng Linux EGL, không quy ra 60 FPS hoặc nghiệm thu iPhone thật. Cần đo Safari iPhone 15 Pro Max theo tuyến lặp, cả sau khi máy nóng. Ở cận cực sát trong tán ken lá vẫn có thể thấy vài mặt hình học; mật độ, thân và dáng toàn cây được giữ nguyên. Không coi hạng mục thử nghiệm này là hệ tu tiên hay thế giới hoàn chỉnh.
